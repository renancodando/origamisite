import { faixa, suave } from '../animations/timeline.js';
import { matrizDeDobra } from './escultura.js';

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

function catmullRom(pontos, u) {
    const segmentos = pontos.length - 1;
    const escala = Math.min(segmentos - 1e-9, Math.max(0, u * segmentos));
    const i = Math.floor(escala);
    const t = escala - i;
    const p0 = pontos[Math.max(0, i - 1)];
    const p1 = pontos[i];
    const p2 = pontos[i + 1];
    const p3 = pontos[Math.min(segmentos, i + 2)];
    const ponto = [];
    const tangente = [];
    for (let k = 0; k < 3; k += 1) {
        const a = 2 * p1[k];
        const b = p2[k] - p0[k];
        const c = 2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k];
        const e = -p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k];
        ponto.push(0.5 * (a + b * t + c * t * t + e * t * t * t));
        tangente.push(0.5 * (b + 2 * c * t + 3 * e * t * t));
    }
    return [ponto, tangente];
}

const misturar = (a, b, t) => a + (b - a) * t;
// direita fica perto de 0 e esquerda perto de -π: qualquer virada passa pelas costas, nunca pula
const desdobrar = (angulo) => (angulo > Math.PI / 2 ? angulo - 2 * Math.PI : angulo);

// o grou é plano: de costas vira um palito, então o rumo segue o voo com no máximo ~47° de profundidade
function rumoDoVoo(de, para, dx, [vx, , vz], decolagem, aproximacao, largura) {
    const lado = Math.abs(dx) > largura * 0.12 ? Math.sign(dx) : Math.cos(de.rumo) >= 0 ? 1 : -1;
    const plano = Math.hypot(vx, vz) || 1;
    const frente = lado * Math.max(lado * vx, 0.55 * plano);
    const voando = desdobrar(Math.atan2(0.6 * vz, frente));
    const virada = misturar(desdobrar(de.rumo), voando, decolagem);
    return misturar(virada, desdobrar(para.rumo), aproximacao);
}

// pousos: onde os pés tocam um apoio já formado
function pousoNoTitulo(capitulo, viewport, cabecalho) {
    const titulo = capitulo.querySelector('h2');
    if (!titulo) return null;
    const intervalo = document.createRange();
    intervalo.selectNodeContents(titulo);
    const texto = intervalo.getBoundingClientRect();
    const largura = Math.min(150, Math.max(84, viewport.largura * 0.085));
    const folga = 0.5 * largura + 18;
    if (texto.width && viewport.largura - texto.right > largura + 36) {
        return {
            x: texto.right + folga,
            y: texto.bottom - texto.height * 0.16,
            largura,
            rumo: Math.PI,
        };
    }
    // título ocupa a linha inteira: pousa ao lado do número, medido pelo texto e não pelo bloco
    intervalo.selectNodeContents(capitulo.querySelector('.chapter-number') ?? titulo);
    const caixa = intervalo.getBoundingClientRect();
    const menor = Math.min(largura, 96);
    return {
        x: Math.min(caixa.right + 0.5 * menor + 14, viewport.largura - 0.5 * menor - 8),
        y: Math.max(caixa.bottom, cabecalho + menor * 0.62),
        largura: menor,
        rumo: Math.PI,
    };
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

export function criarPassaro(raiz) {
    const grou = raiz.querySelector('#inicio [data-grou]');
    const reduzido = matchMedia('(prefers-reduced-motion: reduce)');
    if (!grou) return { medir() {}, pintar() {}, estado: () => null };

    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'passaro');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.dataset.passaro = 'grou';
    raiz.append(svg);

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

    const pousos = new Map();
    let viewport = { largura: innerWidth, altura: innerHeight };
    let fixo = { y0: 0, trecho: 0 };
    let topo = 0;
    let ultimo = null;
    let ultimaForma = '';
    let origem = [0, 0];

    function medir({ cabecalho, viewport: vp, medida, capitulos }) {
        viewport = vp;
        topo = cabecalho;
        ultimaForma = '';
        if (!medida) return;
        fixo = medida;
        const html = document.documentElement;
        html.classList.add('medindo');
        const y = scrollY;
        const heroi = raiz.querySelector('#inicio');
        const pino = heroi.querySelector('.hero-pin');
        const noHeroi = pousoNoSvg(heroi.querySelector('.hero-art svg'));
        if (noHeroi) {
            noHeroi.y += cabecalho - pino.getBoundingClientRect().top;
            noHeroi.preso = true;
            pousos.set('inicio', noHeroi);
        }
        for (const capitulo of capitulos) {
            const id = capitulo.dataset.chapter;
            if (id === 'inicio') continue;
            const pouso =
                id === 'transformacao'
                    ? pousoNoSvg(capitulo.querySelector('.hero-compact .hero-art svg'))
                    : pousoNoTitulo(capitulo, viewport, cabecalho);
            if (!pouso) continue;
            pouso.y += y;
            pousos.set(id, pouso);
        }
        html.classList.remove('medindo');
    }

    function naTela(id, y) {
        const pouso = pousos.get(id) ?? pousos.get('inicio');
        if (!pouso) return null;
        if (pouso.preso) {
            const solto = Math.max(0, y - (fixo.y0 + fixo.trecho));
            return { ...pouso, y: pouso.y - solto };
        }
        return { ...pouso, y: pouso.y - y };
    }

    function fasesDo(stops, frame) {
        const de = stops.find((stop) => stop.id === frame.from);
        const para = stops.find((stop) => stop.id === frame.to);
        const comprimento = Math.max(1, (para?.y ?? 0) - (de?.y ?? 0));
        if (frame.from === 'inicio') {
            const inicio = fixo.y0 + fixo.formacao + fixo.leitura;
            const t0 = faixa(inicio, de.y, para.y);
            const t1 = faixa(inicio + fixo.saida * 0.2, de.y, para.y);
            return { de, para, comprimento, t: [t0, Math.max(t1, t0 + 0.02), 0.8, 0.95] };
        }
        return { de, para, comprimento, t: [0.08, 0.2, 0.8, 0.95] };
    }

    function pose({ stops, frame, uForma, y }) {
        const base = {
            nascer: 1,
            x: 0,
            y: 0,
            z: 0,
            largura: LARGURA_MODELO,
            rumo: 0,
            arfagem: 0,
            amplitude: 0,
            fase: 0,
            pousado: 1,
            etapa: 'repouso',
            ancora: frame.from === 'entrada' ? 'inicio' : frame.from,
        };
        if (frame.from === 'entrada' || frame.from === frame.to) {
            const id = frame.from === 'entrada' ? 'inicio' : frame.to;
            const aqui = naTela(id, y);
            if (!aqui) return null;
            return {
                ...base,
                ...aqui,
                chao: aqui,
                ancora: id,
                nascer: frame.from === 'entrada' ? uForma : 1,
                etapa: frame.from === 'entrada' && uForma < 0.75 ? 'nascendo' : 'repouso',
            };
        }
        const { de, comprimento, t: limites } = fasesDo(stops, frame);
        const [t0, t1, t2, t3] = limites;
        const t = frame.t;
        if (t < t0) {
            const partida = naTela(frame.from, y);
            return { ...base, ...partida, chao: partida };
        }
        if (t >= t3) {
            const chegada = naTela(frame.to, y);
            return {
                ...base,
                ...chegada,
                chao: chegada,
                ancora: frame.to,
                etapa: t < 1 ? 'pousando' : 'repouso',
            };
        }
        const yInicio = de.y + comprimento * t0;
        const yFim = de.y + comprimento * t3;
        const a = naTela(frame.from, yInicio);
        const b = naTela(frame.to, yFim);
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const h = viewport.altura;
        // três segmentos: arqueia e afunda, cruza no fundo, volta à frente; x nunca anda para trás.
        // apoios colados no cabeçalho não deixam subir, então o arco mergulha para dentro da página
        const arco = Math.min(a.y, b.y) - topo > 0.3 * h ? -1 : 1;
        const dentro = (valor) => Math.min(h * 0.82, Math.max(topo + h * 0.1, valor));
        const controle = [
            [a.x, a.y, 0],
            [a.x + dx * 0.3, dentro(a.y + dy * 0.3 + arco * 0.22 * h), -720],
            [a.x + dx * 0.72, dentro(a.y + dy * 0.72 + arco * 0.12 * h), -360],
            [b.x, b.y, 0],
        ];
        const voo = faixa(t, t0, t3);
        const u = voo * voo * (3 - 2 * voo);
        const [ponto, tangente] = catmullRom(controle, u);
        const decolagem = suave(faixa(t, t0, t1));
        const aproximacao = suave(faixa(t, t2, t3));
        const envelope = Math.min(decolagem, 1 - suave(faixa(t, t2 + (t3 - t2) * 0.5, t3)));
        const meio = t < (t1 + t2) / 2;
        const subida = Math.atan2(tangente[1], Math.hypot(tangente[0], tangente[2]) + 1e-6);
        return {
            ...base,
            x: ponto[0],
            y: ponto[1],
            z: ponto[2],
            largura: misturar(a.largura, b.largura, u),
            rumo: rumoDoVoo(a, b, dx, tangente, decolagem, aproximacao, viewport.largura),
            arfagem: Math.max(-0.35, Math.min(0.3, subida * 0.55)) * envelope,
            amplitude: envelope,
            fase: 2 * Math.PI * 5 * voo,
            pousado: 1 - envelope,
            chao: naTela(meio ? frame.from : frame.to, y),
            etapa: t < t1 ? 'decolando' : t < t2 ? 'voando' : 'aproximando',
            ancora: meio ? frame.from : frame.to,
        };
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
        const batida =
            160 * (Math.PI / 180) * estado.amplitude * (0.5 - 0.5 * Math.cos(estado.fase));
        const atraso = 26 * (Math.PI / 180) * estado.amplitude * Math.sin(estado.fase - 1.1);
        if (poligono.osso === 'asa-ponta') ponto = girarEixo(ponto, EIXO_PONTA, sinal * atraso);
        if (poligono.osso.startsWith('asa')) ponto = girarEixo(ponto, EIXO_ASA, sinal * batida);
        const aceno = estado.amplitude * Math.sin(estado.fase);
        if (poligono.osso === 'cabeca' || poligono.osso === 'pescoco') {
            ponto = girarPlano(ponto, JUNTA_PESCOCO, (-4 * aceno * Math.PI) / 180);
            if (poligono.osso === 'cabeca')
                ponto = girarPlano(ponto, JUNTA_CABECA, (6 * aceno * Math.PI) / 180);
        }
        if (poligono.osso === 'cauda')
            ponto = girarPlano(ponto, JUNTA_CAUDA, (5 * aceno * Math.PI) / 180);
        // a sombra fica no apoio enquanto o corpo sobe
        const sombra = poligono.osso === 'sombra';
        const lugar = sombra ? (estado.chao ?? estado) : estado;
        const escala = lugar.largura / LARGURA_MODELO;
        let x = (ponto[0] - PE[0]) * escala;
        let y = (ponto[1] - PE[1]) * escala;
        let z = ponto[2] * escala;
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

    function pintar(contexto) {
        if (reduzido.matches || contexto.reduzido) {
            svg.style.display = 'none';
            return;
        }
        svg.style.display = '';
        const estado = pose(contexto);
        ultimo = estado;
        if (!estado) return;
        svg.dataset.etapa = estado.etapa;
        svg.dataset.ancora = estado.ancora;
        // pousado e plano (z = 0) a projeção vira identidade: se só o apoio andou, basta transladar a camada
        const chao = estado.chao ?? estado;
        const forma = [
            estado.nascer,
            estado.rumo,
            estado.arfagem,
            estado.amplitude,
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
        if (forma === ultimaForma && estado.z === 0 && estado.amplitude === 0) {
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
            if (svg.children[indice] !== item.el)
                svg.insertBefore(item.el, svg.children[indice] ?? null);
        });
    }

    return {
        medir,
        pintar,
        estado: () => ultimo,
        pousos,
    };
}
// RNCWEB · pássaro articulado
