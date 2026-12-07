import { faixa, suave } from '../animations/timeline.js';
import { matrizDeDobra } from './escultura.js';
import { criarAmbiente } from './passaro/ambiente.js';
import { criarVoo, limitar } from './passaro/voo.js';

const NS = 'http://www.w3.org/2000/svg';
const PE = [1060, 110];
const LARGURA_MODELO = 214;
const FOCO = 1500;
const AMBIENTE = 0.66;
const norma = Math.hypot(-0.55, -0.74, 0.77);
const LUZ = [-0.55 / norma, -0.74 / norma, 0.77 / norma];

// ossos: dobra de nascimento (unidades do SVG da hero) e janela em u da hero
const OSSOS = {
    corpo: { pai: null, a: [1026, 100], b: [1094, 108], nasce: [0.45, 0.53] },
    cauda: { pai: 'corpo', a: [1026, 101], b: [989, 83], nasce: [0.48, 0.56] },
    pescoco: { pai: 'corpo', a: [1094, 95], b: [1108, 92], nasce: [0.52, 0.6] },
    cabeca: { pai: 'pescoco', a: [1128, 33], b: [1123, 50], nasce: [0.56, 0.64] },
    'asa-raiz': { pai: 'corpo', a: [1080, 88], b: [1094, 95], nasce: [0.6, 0.68] },
    'asa-ponta': { pai: 'asa-raiz', a: [1061, 32], b: [1090, 60], nasce: [0.65, 0.74] },
};
const EIXO_ASA = { origem: [1080, 88, 0], direcao: unitario3([14, 7, 0]) };
const EIXO_PONTA = { origem: [1061, 32, 0], direcao: unitario3([29, 28, 0]) };
const JUNTA_PESCOCO = [1100, 93];
const JUNTA_CABECA = [1128, 36];
const JUNTA_CAUDA = [1026, 95];

function unitario3([x, y, z]) {
    const n = Math.hypot(x, y, z) || 1;
    return [x / n, y / n, z / n];
}

function girarEixo(p, { origem, direcao: k }, angulo) {
    const v = [p[0] - origem[0], p[1] - origem[1], p[2] - origem[2]];
    const c = Math.cos(angulo);
    const s = Math.sin(angulo);
    const kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
    const cruz = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]];
    return [0, 1, 2].map((i) => origem[i] + v[i] * c + cruz[i] * s + k[i] * kv * (1 - c));
}

function girarPlano(p, [cx, cy], angulo) {
    const c = Math.cos(angulo);
    const s = Math.sin(angulo);
    const x = p[0] - cx;
    const y = p[1] - cy;
    return [cx + x * c - y * s, cy + x * s + y * c, p[2]];
}

function lerPontos(d, desloca = [0, 0]) {
    const tokens = d.match(/[mlzMLZ]|-?\d*\.?\d+/g) ?? [];
    const caminhos = [];
    let atual = [0, 0];
    let relativo = true;
    let novo = false;
    for (let i = 0; i < tokens.length;) {
        const t = tokens[i];
        if (/[mM]/.test(t)) {
            relativo = t === 'm';
            novo = true;
            i += 1;
            continue;
        }
        if (/[lL]/.test(t)) {
            relativo = t === 'l';
            i += 1;
            continue;
        }
        if (/[zZ]/.test(t)) {
            i += 1;
            continue;
        }
        const x = Number(t);
        const y = Number(tokens[i + 1]);
        i += 2;
        atual = relativo ? [atual[0] + x, atual[1] + y] : [x, y];
        if (novo) caminhos.push([]);
        novo = false;
        caminhos.at(-1).push([atual[0] + desloca[0], atual[1] + desloca[1], 0]);
    }
    return caminhos;
}

function pousoNoSvg(svg) {
    const matriz = svg?.getScreenCTM();
    if (!matriz) return null;
    return {
        x: matriz.a * PE[0] + matriz.c * PE[1] + matriz.e,
        y: matriz.b * PE[0] + matriz.d * PE[1] + matriz.f,
        largura: LARGURA_MODELO * Math.hypot(matriz.a, matriz.b),
        rumo: 0,
    };
}

export function criarPassaro(raiz, solicitarQuadro, opcoes = {}) {
    const grou = raiz.querySelector('#inicio [data-grou]');
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
    if (!grou) return { medir() {}, pintar() {}, avancar() {} };

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'passaro');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.dataset.passaro = 'grou';
    svg.dataset.autonomo = 'false';
    svg.dataset.renderizador = 'svg';
    const camada = document.createElement('div');
    camada.className = 'passaro-camada';
    camada.setAttribute('aria-hidden', 'true');
    camada.append(svg);
    raiz.append(camada);
    const definicoes = document.createElementNS(NS, 'defs');
    const mascara = document.createElementNS(NS, 'clipPath');
    mascara.id = 'passaro-espaco-livre';
    const recorte = document.createElementNS(NS, 'path');
    mascara.append(recorte);
    definicoes.append(mascara);
    svg.append(definicoes);
    const sensor = criarAmbiente(raiz, recorte);
    const { ambiente } = sensor;

    const grupos = new Map();
    const poligonos = [];
    const grupo = (nome) => {
        if (!grupos.has(nome)) {
            const g = document.createElementNS(NS, 'g');
            g.dataset.osso = nome;
            grupos.set(nome, { el: g, nome, ordem: grupos.size, z: 0 });
            svg.append(g);
        }
        return grupos.get(nome);
    };
    const ordemInicial = ['sombra', 'asa-longe', 'asa', 'cauda', 'corpo', 'pescoco', 'cabeca'];
    ordemInicial.forEach(grupo);

    function adicionar(elemento, osso, lado) {
        const fill = elemento.getAttribute('fill');
        const stroke = elemento.getAttribute('stroke');
        if (elemento.tagName === 'circle') {
            const circulo = document.createElementNS(NS, 'circle');
            circulo.setAttribute('fill', fill);
            const centro = [
                Number(elemento.getAttribute('cx')),
                Number(elemento.getAttribute('cy')),
                0,
            ];
            grupo('cabeca').el.append(circulo);
            poligonos.push({
                el: circulo,
                osso: 'cabeca',
                grupo: 'cabeca',
                lado,
                pontos: [centro],
                raio: Number(elemento.getAttribute('r')),
            });
            return;
        }
        const desloca = /translate\(([-\d.]+)\s+([-\d.]+)\)/.exec(
            elemento.getAttribute('transform') ?? '',
        );
        const caminhos = lerPontos(
            elemento.getAttribute('d'),
            desloca ? [Number(desloca[1]), Number(desloca[2])] : [0, 0],
        );
        const aberto = elemento.getAttribute('fill') === 'none';
        caminhos.forEach((pontos, indice) => {
            const forma = document.createElementNS(NS, aberto ? 'polyline' : 'polygon');
            for (const nome of ['fill', 'stroke', 'stroke-width', 'stroke-opacity', 'opacity']) {
                const valor = elemento.getAttribute(nome);
                if (valor !== null) forma.setAttribute(nome, valor);
            }
            if (!stroke && !aberto) forma.setAttribute('stroke', 'none');
            const alvo =
                osso === 'vinco'
                    ? indice < 2
                        ? lado
                            ? 'asa-longe'
                            : 'asa'
                        : 'cabeca'
                    : osso.startsWith('asa')
                      ? lado
                          ? 'asa-longe'
                          : 'asa'
                      : osso;
            grupo(alvo).el.append(forma);
            const area = pontos.reduce((soma, p, i) => {
                const q = pontos[(i + 1) % pontos.length];
                return soma + p[0] * q[1] - q[0] * p[1];
            }, 0);
            const sombra = aberto ? null : document.createElementNS(NS, 'polygon');
            if (sombra) {
                sombra.setAttribute('fill-opacity', '0');
                grupo(alvo).el.append(sombra);
            }
            poligonos.push({
                el: forma,
                luz: sombra,
                osso: osso === 'vinco' ? (indice < 2 ? 'asa-raiz' : 'cabeca') : osso,
                grupo: alvo,
                lado,
                pontos,
                sentido: Math.sign(area) || 1,
            });
        });
    }

    for (const elemento of grou.querySelectorAll('[data-osso]'))
        adicionar(elemento, elemento.dataset.osso, 0);
    for (const elemento of grou.querySelectorAll('[data-osso^="asa"]'))
        adicionar(elemento, elemento.dataset.osso, 1);

    const heroi = raiz.querySelector('#inicio .hero-art svg');
    const cursor = { x: 0, y: 0 };
    let viewport = { largura: innerWidth, altura: innerHeight };
    let ultimo = null;
    let ultimaForma = '';
    let origem = [0, 0];
    let voo = null;
    let memoriaDaVisita = null;
    let contexto = null;
    let ultimoQuadro = 0;
    let ultimaPintura = 0;
    let ultimaLeitura = 0;
    let medirAmbiente = true;
    let larguraVoo = 0;
    let apontou = false;
    let aoChao = null;
    let seloVoo = null;
    let lidoEm = -1;
    let yDaUltimaLeitura = -Infinity;
    let estadoAtivo = false;
    let retornar = 0;
    let encerrado = false;
    let renderer = null;
    let moduloSolicitado = false;
    let primeiroQuadroGPU = 0;
    let ultimasMetricas = 0;
    const canvas = document.createElement('canvas');
    canvas.className = 'passaro-gpu';
    canvas.hidden = true;
    // sombra do voo na página: a luz vem do alto à esquerda, então quanto mais longe da página, mais ela escorrega e esfuma
    const sombraNaPagina = document.createElement('div');
    sombraNaPagina.className = 'passaro-sombra';
    camada.prepend(sombraNaPagina);
    camada.append(canvas);

    function pintarSombra(corpo, largura, voltando) {
        if (corpo.pouso || voltando) {
            sombraNaPagina.style.opacity = '0';
            return;
        }
        const longe = corpo.z;
        const ex = largura * (0.9 + 0.35 * Math.abs(Math.cos(corpo.rumo))) * (1 + longe * 0.7);
        const ey = largura * (0.3 + 0.3 * Math.abs(Math.sin(corpo.inclinacao))) * (1 + longe * 0.7);
        const x = corpo.x + largura * (0.12 + longe * 1.1);
        const y = corpo.y + largura * (0.5 + longe * 1.5);
        sombraNaPagina.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(ex / 100).toFixed(3)},${(ey / 100).toFixed(3)})`;
        sombraNaPagina.style.opacity = (0.34 * (1 - longe * 0.65)).toFixed(3);
    }

    function carregar3D() {
        if (moduloSolicitado) return;
        moduloSolicitado = true;
        let suporte;
        try {
            suporte = canvas.getContext('webgl2', {
                alpha: true,
                antialias: true,
                powerPreference: 'low-power',
                depth: true,
            });
        } catch {
            return;
        }
        if (!suporte) return;
        import('./passaro/renderizador.js')
            .then(({ criarRenderizadorPassaro }) => {
                if (encerrado) {
                    canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
                    return;
                }
                renderer = criarRenderizadorPassaro(canvas);
            })
            .catch(() => {
                renderer = null;
            });
    }

    function esconder3D() {
        canvas.hidden = true;
        primeiroQuadroGPU = 0;
        svg.style.opacity = '';
        svg.dataset.renderizador = 'svg';
    }

    function desenhar3D(corpo, largura, agora, mistura = (agora - primeiroQuadroGPU) / 200) {
        if (!renderer) return 0;
        try {
            if (!renderer.pintar(corpo, largura)) {
                esconder3D();
                return 0;
            }
        } catch {
            renderer.dispose();
            renderer = null;
            esconder3D();
            return 0;
        }
        if (!primeiroQuadroGPU) {
            primeiroQuadroGPU = agora;
            mistura = 0.03;
        }
        canvas.hidden = false;
        const mix = limitar(mistura, 0.03, 1);
        canvas.style.opacity = mix.toFixed(3);
        svg.style.opacity = (1 - mix).toFixed(3);
        svg.dataset.renderizador = 'webgl';
        if (agora - ultimasMetricas > 800) {
            ultimasMetricas = agora;
            const { desenhos, chamadas, triangulos, geometrias, px, qualidade } =
                renderer.metricas();
            canvas.dataset.desenhos = desenhos;
            canvas.dataset.chamadas = chamadas;
            canvas.dataset.triangulos = triangulos;
            canvas.dataset.geometrias = geometrias;
            canvas.dataset.resolucao = px;
            canvas.dataset.qualidade = qualidade;
        }
        return mix;
    }

    function apontar(evento) {
        if (evento.pointerType === 'touch') return;
        apontou = true;
        cursor.x = evento.clientX;
        cursor.y = evento.clientY;
    }

    function sair(evento) {
        if (!evento.relatedTarget) apontou = false;
    }

    addEventListener('pointermove', apontar, { passive: true });
    addEventListener('pointerout', sair, { passive: true });

    function medir(dados) {
        const { largura, altura, topo } = ambiente;
        viewport = dados.viewport;
        sensor.medir(dados);
        if (voo && (largura !== ambiente.largura || altura !== ambiente.altura)) {
            voo.redimensionar({ largura, altura, topo }, ambiente);
            yDaUltimaLeitura = -Infinity;
        }
        medirAmbiente = true;
        ultimaForma = '';
    }

    function ancora() {
        const selo = pousoNoSvg(heroi);
        if (!selo) return null;
        return {
            id: 'inicio-grou',
            apoio: true,
            rumo: 0,
            x: selo.x,
            y: selo.y - selo.largura * 0.29,
            largura: selo.largura,
            superficie: selo.y,
        };
    }

    function estadoDeFormacao(u) {
        const base = pousoNoSvg(heroi);
        if (!base) return null;
        return {
            ...base,
            z: 0,
            nascer: u,
            arfagem: 0,
            asa: 0,
            ponta: 0,
            cabeca: 0,
            pescoco: 0,
            cauda: 0,
            corpo: 0,
            pousado: 1,
            chao: base,
            etapa: u < 0.75 ? 'nascendo' : 'repouso',
            ancora: 'inicio',
        };
    }

    function suspender() {
        voo = null;
        estadoAtivo = false;
        ultimoQuadro = 0;
        retornar = 0;
        camada.style.clipPath = '';
        svg.dataset.autonomo = 'false';
        esconder3D();
    }

    function dispose() {
        encerrado = true;
        suspender();
        removeEventListener('pointermove', apontar);
        removeEventListener('pointerout', sair);
        removeEventListener('pagehide', sairDaPagina);
        document.removeEventListener('visibilitychange', alternarVisibilidade);
        if (renderer) renderer.dispose();
        camada.remove();
    }

    function sairDaPagina(evento) {
        if (!evento.persisted) dispose();
        else ultimoQuadro = 0;
    }

    function alternarVisibilidade() {
        ultimoQuadro = 0;
        if (document.hidden) apontou = false;
    }

    addEventListener('pagehide', sairDaPagina);
    document.addEventListener('visibilitychange', alternarVisibilidade);

    function atualizarAmbiente(agora, selo) {
        if (selo && contexto.uSaida < 0.21) ambiente.origem = selo;
        else ambiente.origem = null;
        const salto = Math.abs(contexto.y - yDaUltimaLeitura) > viewport.altura * 0.22;
        if (!salto && agora - ultimaLeitura < (medirAmbiente ? 110 : 900)) return;
        sensor.quadro();
        medirAmbiente = false;
        ultimaLeitura = agora;
        yDaUltimaLeitura = contexto.y;
    }

    function avancar(agora, forcar = false) {
        if (encerrado || !estadoAtivo || document.hidden) {
            ultimoQuadro = 0;
            return;
        }
        const voltando = contexto.uForma < 0.995;
        const selo = voltando && contexto.uForma < 0.28 ? aoChao : (seloVoo ?? aoChao);
        if (!voltando && selo && contexto.uSaida < 0.15) aoChao = selo;
        atualizarAmbiente(agora, selo);
        if (!voo) {
            if (!ambiente.revisao) sensor.quadro();
            const visivel =
                selo &&
                ambiente.origem === selo &&
                selo.x > 0 &&
                selo.x < viewport.largura &&
                selo.y > ambiente.topo &&
                selo.y < viewport.altura;
            const ponto = visivel ? selo : (ambiente.pousos[0] ?? ambiente.alvos[0]);
            if (!ponto) {
                solicitarQuadro();
                return;
            }
            if (visivel) ambiente.origem = selo;
            if (memoriaDaVisita) memoriaDaVisita.retomar(ponto);
            else memoriaDaVisita = criarVoo({ origem: ponto, semente: opcoes.semente });
            voo = memoriaDaVisita;
            larguraVoo = visivel ? selo.largura : ambiente.tamanho;
            carregar3D();
        }
        const passo = ultimoQuadro ? (agora - ultimoQuadro) / 1000 : 0;
        ultimoQuadro = agora;
        const volta = voltando && selo ? selo : null;
        if (voltando && !retornar) retornar = agora;
        if (!voltando) retornar = 0;
        const corpo = voo.avancar(passo, ambiente, apontou ? cursor : null, volta);
        if (voltando && (!corpo.autonomia || agora - retornar > 2800)) {
            suspender();
            desenhar(estadoDeFormacao(contexto.uForma));
            return;
        }
        if (forcar || agora - ultimaPintura > (renderer?.intervalo ?? 32)) {
            ultimaPintura = agora;
            const q = voltando ? limitar(1 - (agora - retornar) / 780) : 1;
            const folha =
                corpo.pouso?.id === 'inicio-grou' ? corpo.pouso.largura : ambiente.tamanho;
            larguraVoo += (folha - larguraVoo) * 0.12;
            // perto de quem olha o grou cresce; rente à página volta ao tamanho do papel
            const largura = larguraVoo * (1 + corpo.z * 0.55);
            const chao = corpo.pouso ?? { x: corpo.x, y: corpo.y + largura * 0.64 };
            // só rente à página ele passa atrás do texto; mais perto de quem olha, está na frente de tudo
            const risco = corpo.z < 0.45 && ambiente.oclusao(corpo.x, corpo.y, largura * 0.65);
            camada.style.clipPath = risco ? 'url(#passaro-espaco-livre)' : '';
            svg.dataset.autonomo = String(!voltando);
            const ancoraId = corpo.pouso?.id ?? contexto.frame.from;
            const estado = {
                ...corpo,
                x: corpo.x,
                y: corpo.y + largura * 0.29,
                z: 0,
                largura,
                nascer: voltando ? Math.min(1, Math.max(contexto.uForma, 0.38 + q * 0.62)) : 1,
                asa: corpo.asa * 0.84,
                rumo: corpo.rumo,
                arfagem: corpo.arfagem,
                chao: { x: chao.x, y: chao.superficie ?? chao.y, largura, rumo: corpo.rumo },
                pousado: corpo.pouso ? 1 : 0,
                etapa: corpo.estado,
                ancora: ancoraId === 'inicio-grou' ? 'inicio' : ancoraId,
            };
            pintarSombra(corpo, largura, voltando);
            if (voltando && (agora - retornar > 190 || estado.nascer < 0.85)) esconder3D();
            const mix = voltando
                ? primeiroQuadroGPU
                    ? desenhar3D(corpo, largura, agora, 1 - (agora - retornar) / 190)
                    : 0
                : desenhar3D(corpo, largura, agora);
            if (mix < 1) desenhar(estado);
            else atualizarAtributos(estado);
        }
        solicitarQuadro();
    }

    // leitura do quadro antes de qualquer escrita: depois que as dobras mexem no DOM,
    // getScreenCTM e getBoundingClientRect do sensor forçavam um layout síncrono por quadro
    function ler(atual, agora) {
        if (encerrado || document.hidden || reduzido.matches || atual.reduzido) return;
        contexto = atual;
        medirAmbiente = true;
        if (!voo && atual.uForma < 0.995) return;
        seloVoo = ancora();
        lidoEm = agora;
        const selo = atual.uForma < 0.28 ? aoChao : (seloVoo ?? aoChao);
        atualizarAmbiente(agora, selo);
    }

    function pintar(atual, agora = performance.now()) {
        if (encerrado) return;
        contexto = atual;
        if (reduzido.matches || atual.reduzido) {
            suspender();
            camada.hidden = true;
            return;
        }
        camada.hidden = false;
        medirAmbiente = true;
        estadoAtivo = Boolean(voo) || atual.uForma >= 0.995;
        if (estadoAtivo) {
            if (lidoEm !== agora) seloVoo = ancora();
            avancar(agora, true);
        } else desenhar(estadoDeFormacao(atual.uForma));
    }

    function articular(p, poligono, estado, qOssos) {
        let ponto = p;
        for (let osso = poligono.osso; osso; osso = OSSOS[osso]?.pai) {
            const q = qOssos[osso] ?? 1;
            if (q < 1 && OSSOS[osso]) {
                const [m00, m10, m01, m11, e, f] = matrizDeDobra(OSSOS[osso], q);
                ponto = [
                    m00 * ponto[0] + m01 * ponto[1] + e,
                    m10 * ponto[0] + m11 * ponto[1] + f,
                    ponto[2],
                ];
            }
        }
        const sinal = poligono.lado ? 1 : -1;
        if (poligono.osso === 'asa-ponta')
            ponto = girarEixo(ponto, EIXO_PONTA, sinal * estado.ponta);
        if (poligono.osso.startsWith('asa'))
            ponto = girarEixo(
                ponto,
                EIXO_ASA,
                sinal * estado.asa + poligono.lado * 0.1 * Number(Boolean(voo)),
            );
        if (poligono.osso === 'cabeca' || poligono.osso === 'pescoco') {
            ponto = girarPlano(ponto, JUNTA_PESCOCO, estado.pescoco);
            if (poligono.osso === 'cabeca') ponto = girarPlano(ponto, JUNTA_CABECA, estado.cabeca);
        }
        if (poligono.osso === 'cauda') ponto = girarPlano(ponto, JUNTA_CAUDA, estado.cauda);
        // a sombra fica no apoio enquanto o corpo sobe
        const sombra = poligono.osso === 'sombra';
        const lugar = sombra ? (estado.chao ?? estado) : estado;
        const escala = lugar.largura / LARGURA_MODELO;
        let x = (ponto[0] - PE[0]) * escala;
        let y = (ponto[1] - PE[1]) * escala;
        let z = ponto[2] * escala;
        // rolagem em torno do eixo do corpo antes da arfagem e da guinada
        const rolagem = sombra ? 0 : (estado.inclinacao ?? 0);
        if (rolagem) {
            const ci = Math.cos(rolagem);
            const si = Math.sin(rolagem);
            [y, z] = [y * ci + z * si, -y * si + z * ci];
        }
        const arfagem = sombra ? 0 : estado.arfagem;
        const ca = Math.cos(arfagem);
        const sa = Math.sin(arfagem);
        [x, y] = [x * ca - y * sa, x * sa + y * ca];
        const cr = Math.cos(lugar.rumo);
        const sr = Math.sin(lugar.rumo);
        [x, z] = [x * cr - z * sr, x * sr + z * cr];
        return [lugar.x + x, lugar.y + y, (sombra ? 0 : estado.z) + z];
    }

    function projetar([x, y, z]) {
        const cx = viewport.largura / 2;
        const cy = viewport.altura / 2;
        const s = FOCO / (FOCO - z);
        return [cx + (x - cx) * s, cy + (y - cy) * s];
    }

    function atualizarAtributos(estado) {
        ultimo = estado;
        svg.dataset.etapa = estado.etapa;
        svg.dataset.posicao = `${estado.x.toFixed(1)},${estado.y.toFixed(1)}`;
        svg.dataset.ancora = estado.ancora;
    }

    function desenhar(estado) {
        if (!estado) return;
        atualizarAtributos(estado);
        // pousado e plano (z = 0) a projeção vira identidade: se só o apoio andou, basta transladar a camada
        const chao = estado.chao ?? estado;
        const forma = [
            estado.nascer,
            estado.rumo,
            estado.arfagem,
            estado.asa,
            estado.ponta,
            estado.cabeca,
            estado.cauda,
            estado.pescoco,
            estado.largura,
            estado.z,
            estado.pousado,
            chao.x - estado.x,
            chao.y - estado.y,
            chao.rumo,
            chao.largura,
        ]
            .map((valor) => Math.round(valor * 1e4))
            .join();
        if (forma === ultimaForma && estado.z === 0 && estado.asa === 0) {
            svg.style.transform = `translate(${estado.x - origem[0]}px, ${estado.y - origem[1]}px)`;
            return;
        }
        ultimaForma = forma;
        origem = [estado.x, estado.y];
        svg.style.transform = '';
        const qOssos = {};
        for (const [osso, { nasce }] of Object.entries(OSSOS))
            qOssos[osso] = suave(faixa(estado.nascer, ...nasce));
        const profundidade = new Map();
        for (const poligono of poligonos) {
            const visivel =
                poligono.osso === 'sombra'
                    ? estado.pousado > 0.02 && qOssos.corpo > 0.98
                    : (qOssos[poligono.osso] ?? 1) > 0;
            if (!visivel) {
                poligono.el.setAttribute('visibility', 'hidden');
                poligono.luz?.setAttribute('visibility', 'hidden');
                continue;
            }
            poligono.el.removeAttribute('visibility');
            poligono.luz?.removeAttribute('visibility');
            const pontos3 = poligono.pontos.map((p) => articular(p, poligono, estado, qOssos));
            const tela = pontos3.map(projetar);
            if (poligono.raio) {
                const [cx, cy] = tela[0];
                poligono.el.setAttribute('cx', cx.toFixed(2));
                poligono.el.setAttribute('cy', cy.toFixed(2));
                poligono.el.setAttribute(
                    'r',
                    ((poligono.raio * estado.largura) / LARGURA_MODELO).toFixed(2),
                );
                continue;
            }
            const lista = tela.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
            poligono.el.setAttribute('points', lista);
            if (poligono.osso === 'sombra')
                poligono.el.setAttribute('opacity', (0.11 * estado.pousado).toFixed(3));
            const soma = profundidade.get(poligono.grupo) ?? [0, 0];
            soma[0] += pontos3.reduce((total, p) => total + p[2], 0) / pontos3.length;
            soma[1] += 1;
            profundidade.set(poligono.grupo, soma);
            if (!poligono.luz || pontos3.length < 3) continue;
            const [p0, p1, p2] = pontos3;
            const u = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
            const v = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
            const n = unitario3([
                u[1] * v[2] - u[2] * v[1],
                u[2] * v[0] - u[0] * v[2],
                u[0] * v[1] - u[1] * v[0],
            ]).map((c) => c * -poligono.sentido);
            const lambert = Math.abs(n[0] * LUZ[0] + n[1] * LUZ[1] + n[2] * LUZ[2]);
            const brilho =
                (AMBIENTE + (1 - AMBIENTE) * lambert) / (AMBIENTE + (1 - AMBIENTE) * LUZ[2]);
            const verso = (n[2] < 0 ? 0.08 : 0) + (poligono.lado ? 0.16 : 0);
            const escuro = Math.max(0, 1 - brilho) * 0.9 + verso;
            const claro = Math.max(0, brilho - 1) * 0.7;
            poligono.luz.setAttribute('points', lista);
            poligono.luz.setAttribute('fill', escuro >= claro ? '#2a1d12' : '#fffaf0');
            poligono.luz.setAttribute(
                'fill-opacity',
                Math.min(0.55, Math.max(escuro, claro)).toFixed(3),
            );
        }
        const ordem = [...grupos.values()].sort((a, b) => {
            const za = profundidade.get(a.nome);
            const zb = profundidade.get(b.nome);
            const da = za ? za[0] / za[1] : 0;
            const db = zb ? zb[0] / zb[1] : 0;
            return Math.abs(da - db) > 2 ? da - db : a.ordem - b.ordem;
        });
        ordem.forEach((item, indice) => {
            if (svg.children[indice + 1] !== item.el)
                svg.insertBefore(item.el, svg.children[indice + 1] ?? null);
        });
    }

    return {
        medir,
        ler,
        pintar,
        estado: () => ultimo,
        avancar,
        dispose,
    };
}
// RNCWEB · pássaro articulado
