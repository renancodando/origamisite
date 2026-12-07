import { faixa, suave } from '../animations/timeline.js';

const norma = Math.hypot(0.22, 0.76, 1);
// luz alta, de cima e um pouco da esquerda: a mesma que o drop-shadow dos cartões (2px 7px) já desenhava
export const LUZ = [-0.22 / norma, -0.76 / norma, 1 / norma];
export const AMBIENTE = 0.7;
export const REPOUSO = AMBIENTE + (1 - AMBIENTE) * LUZ[2];
// no chão, cada px de altura empurra a sombra para longe da luz
const QUEDA_X = -LUZ[0] / LUZ[2];
const QUEDA_Y = -LUZ[1] / LUZ[2];
const ESPESSURA = 0.9;
const SOBREPOSICAO = 0.32;
// o drop-shadow próprio do cartão passa da caixa: sem folga o recorte cortava a sombra dele
const FOLGA = 24;
const COSTURA = 0.5;
const PELE = (14 * Math.PI) / 180;
// data-* que o CSS usa para pintar; o resto é gancho de JS e não pode aparecer duas vezes na página
const ESTILO = new Set([
    'data-verso',
    'data-step',
    'data-photo-ready',
    'data-catalog-list',
    'data-hero-fold',
]);
const SOLTOS = new Set(['id', 'name', 'for', 'autofocus', 'tabindex', 'accesskey']);
const FORMULARIO = 'input, select, textarea, button, fieldset, output, object';

export const brilho = (x, y, z) =>
    (AMBIENTE + (1 - AMBIENTE) * Math.max(0, x * LUZ[0] + y * LUZ[1] + z * LUZ[2])) / REPOUSO;
const px = (valor) => `${valor.toFixed(2)}px`;

// tira comprida dobra no comprimento, a partir do começo da leitura; cartão dobra para o lado declarado
export function planejar(dobra, largura, altura) {
    if (largura < 8 || altura < 8 || Math.max(largura, altura) < 20) return null;
    let eixo = dobra === 'esquerda' || dobra === 'direita' ? 'x' : 'y';
    let fim = dobra === 'direita' || dobra === 'baixo';
    if (eixo === 'y' && largura > 2.2 * altura) [eixo, fim] = ['x', false];
    else if (eixo === 'x' && altura > 2.2 * largura) [eixo, fim] = ['y', false];
    const comprimento = eixo === 'x' ? largura : altura;
    // número par de painéis: fechada, a camada de cima mostra o verso liso
    const n = comprimento >= 240 ? 4 : 2;
    return { eixo, fim, n, passo: comprimento / n, comprimento, largura, altura };
}

// sanfona: o painel 0 fica no papel; cada vinco abre de 180° a 0° levando o resto da pilha.
// O painel k leva a coordenada de repouso u (ao longo do eixo) para U = a·u + tu e Z = b·u + tz.
export function posar(plano, q) {
    const { n, passo, comprimento, fim } = plano;
    const vincos = n - 1;
    const janela = 1 / (vincos - (vincos - 1) * SOBREPOSICAO);
    const avanco = janela * (1 - SOBREPOSICAO);
    const paineis = [];
    let w = passo;
    let z = 0;
    let theta = 0;
    let dobraMaior = 0;
    let ativo = -1;
    for (let k = 1; k <= vincos; k += 1) {
        const inicio = (k - 1) * avanco;
        const abertura = suave(faixa(q, inicio, inicio + janela));
        const phi = Math.PI * (1 - abertura);
        dobraMaior = Math.max(dobraMaior, phi);
        if (ativo < 0 && abertura > 0 && abertura < 1) ativo = k;
        // vale e montanha alternados; a espessura afasta a filha da mãe pelo lado em que ela deita
        const sinal = k % 2 ? 1 : -1;
        const meio = Math.sin(phi / 2);
        const folga = sinal * ESPESSURA * meio * meio;
        w -= Math.sin(theta) * folga;
        z += Math.cos(theta) * folga;
        theta += sinal * phi;
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const tw = w - k * passo * c;
        const tz = z - k * passo * s;
        paineis.push(
            fim
                ? { k, a: c, b: -s, tu: comprimento * (1 - c) - tw, tz: comprimento * s + tz }
                : { k, a: c, b: s, tu: tw, tz },
        );
        paineis[paineis.length - 1].profundidade = z + 0.5 * passo * s;
        w += passo * c;
        z += passo * s;
    }
    return { paineis, dobraMaior, ativo };
}

function faixaDoPainel({ passo, comprimento, fim }, k) {
    const u0 = fim ? comprimento - (k + 1) * passo : k * passo;
    return [u0, u0 + passo];
}

function lerPoligono(valor, largura, altura) {
    const corpo = /^polygon\((.*)\)$/.exec(valor ?? '');
    const medida = (texto, total) =>
        texto.endsWith('%') ? (parseFloat(texto) / 100) * total : parseFloat(texto);
    if (!corpo)
        return [
            [0, 0],
            [largura, 0],
            [largura, altura],
            [0, altura],
        ];
    return corpo[1]
        .replace(/^\s*(nonzero|evenodd)\s*,/, '')
        .split(',')
        .map((par) => {
            const [x, y] = par.trim().split(/\s+/);
            return [medida(x, largura), medida(y, altura)];
        });
}

// Sutherland–Hodgman contra as duas bordas da faixa: o verso e a sombra têm o contorno do papel
function recortar(poligono, eixo, de, ate) {
    const i = eixo === 'x' ? 0 : 1;
    let pontos = poligono;
    for (const [limite, lado] of [
        [de, 1],
        [ate, -1],
    ]) {
        const saida = [];
        pontos.forEach((ponto, j) => {
            const antes = pontos[(j + pontos.length - 1) % pontos.length];
            const dentro = (ponto[i] - limite) * lado >= 0;
            if (dentro !== (antes[i] - limite) * lado >= 0) {
                const t = (limite - antes[i]) / (ponto[i] - antes[i]);
                saida.push([
                    antes[0] + (ponto[0] - antes[0]) * t,
                    antes[1] + (ponto[1] - antes[1]) * t,
                ]);
            }
            if (dentro) saida.push(ponto);
        });
        pontos = saida;
    }
    return pontos.length > 2
        ? `polygon(${pontos.map(([x, y]) => `${px(x)} ${px(y)}`).join(', ')})`
        : 'inset(50%)';
}

function matriz(eixo, { a, b, tu, tz }) {
    const [ca, cb] = [a.toFixed(5), b.toFixed(5)];
    const nb = (-b).toFixed(5);
    return eixo === 'x'
        ? `matrix3d(${ca},0,${cb},0,0,1,0,0,${nb},0,${ca},0,${tu.toFixed(3)},0,${tz.toFixed(3)},1)`
        : `matrix3d(1,0,0,0,0,${ca},${cb},0,0,${nb},${ca},0,0,${tu.toFixed(3)},${tz.toFixed(3)},1)`;
}

// entrelinha apertada deixa acento e descendente fora da caixa: a pele cresce até cobrir as letras
function sobras(elemento, altura) {
    const alcance = document.createRange();
    alcance.selectNodeContents(elemento);
    const texto = alcance.getBoundingClientRect();
    if (!texto.height) return [0, 0];
    const borda = elemento.getBoundingClientRect();
    const limite = (valor) => Math.min(20, altura, Math.max(0, Math.ceil(valor)));
    return [limite(borda.top - texto.top), limite(texto.bottom - borda.bottom)];
}

// cópia muda: mesma tag e classes, para o CSS pintar igual, sem nada que o JS ou o formulário enxerguem
function copiar(elemento) {
    const copia = elemento.cloneNode(true);
    for (const no of [copia, ...copia.querySelectorAll('*')]) {
        for (const { name } of [...no.attributes]) {
            if (SOLTOS.has(name) || (name.startsWith('data-') && !ESTILO.has(name)))
                no.removeAttribute(name);
        }
        if (no.matches(FORMULARIO)) no.setAttribute('form', 'dobra-sem-formulario');
    }
    copia.setAttribute('data-dobra-clone', '');
    copia.setAttribute('aria-hidden', 'true');
    copia.inert = true;
    return copia;
}

function peca(nome) {
    const elemento = document.createElement(nome);
    elemento.setAttribute('aria-hidden', 'true');
    elemento.append(document.createElement('i'));
    return elemento;
}

// escreve só o que mudou: com dezenas de painéis por quadro, reescrever igual ainda invalida estilo
function escrever(alvo, propriedade, valor) {
    if (alvo.valores[propriedade] === valor) return;
    alvo.valores[propriedade] = valor;
    alvo.el.style[propriedade] = valor;
}

// RNCWEB · dobradura em painéis das faces do DOM
export function criarSanfona(face) {
    let plano = null;
    let caixa;
    let poligono;
    let verso = '';
    let base = 0;
    let desfoque = 2;
    let pele = false;
    let acima = 0;
    let abaixo = 0;
    const versos = [];
    const copias = [];
    let sombra = null;
    let estado = '';
    let forma = '';
    let lugar = '';
    let pendente = '';

    const embrulhar = (el) => ({ el, valores: {} });
    const ancora = embrulhar(face.el);

    // a cópia ocupa a caixa da face (senão o texto quebrava diferente); verso e sombra ocupam o papel todo
    function posicionar(alvo, papel = false) {
        const estilo = alvo.el.style;
        estilo.position = caixa.fixa ? 'fixed' : 'absolute';
        estilo.left = px(caixa.x);
        estilo.top = px(papel ? caixa.y - acima : caixa.y);
        estilo.width = px(caixa.w);
        estilo.height = px(papel ? caixa.h + acima + abaixo : caixa.h);
        estilo.margin = '0';
        estilo.transformOrigin = '0 0';
        estilo.pointerEvents = 'none';
        return alvo;
    }

    function inserir(alvo) {
        face.el.after(alvo.el);
        return alvo;
    }

    function verso_(k) {
        if (!versos[k]) {
            const alvo = posicionar(embrulhar(peca('dobra-verso')), true);
            const [u0, u1] = faixaDoPainel(plano, k);
            alvo.el.firstChild.style.clipPath = recortar(poligono, plano.eixo, u0, u1);
            alvo.el.style.setProperty('--verso', verso);
            versos[k] = inserir(alvo);
        }
        return versos[k];
    }

    function sombra_() {
        if (!sombra) sombra = inserir(posicionar(embrulhar(peca('dobra-sombra')), true));
        return sombra;
    }

    function copia_(k) {
        if (!copias[k]) {
            const alvo = posicionar(embrulhar(copiar(face.el)));
            const estilo = alvo.el.style;
            estilo.boxSizing = 'border-box';
            estilo.gridArea = 'auto';
            estilo.maxWidth = 'none';
            estilo.maxHeight = 'none';
            estilo.minWidth = '0';
            estilo.minHeight = '0';
            estilo.transition = 'none';
            estilo.opacity = '';
            estilo.backfaceVisibility = '';
            const [u0, u1] = faixaDoPainel(plano, k);
            estilo.clipPath = recorteRetangular(u0, u1);
            copias[k] = inserir(alvo);
        }
        return copias[k];
    }

    // recorte da faixa com folga do lado de fora e meia costura por dentro: sem ela o vinco aberto
    // mostrava um fio do fundo entre dois painéis
    function recorteRetangular(u0, u1) {
        const [tamanho, desvio] = plano.eixo === 'x' ? [caixa.w, 0] : [caixa.h, acima];
        const antes = u0 <= 0.01 ? -FOLGA : u0 - desvio - COSTURA;
        const depois = u1 >= plano.comprimento - 0.01 ? -FOLGA : tamanho - (u1 - desvio) - COSTURA;
        return plano.eixo === 'x'
            ? `inset(${-FOLGA}px ${px(depois)} ${-FOLGA}px ${px(antes)})`
            : `inset(${px(antes)} ${-FOLGA}px ${px(depois)} ${-FOLGA}px)`;
    }

    function largar(lista) {
        for (const alvo of lista.splice(0)) alvo?.el.remove();
    }

    function desmontar() {
        pendente = '';
        largar(copias);
        largar(versos);
        sombra?.el.remove();
        sombra = null;
        estado = '';
    }

    // medir só lê: desmontar ou mover painel aqui forçava um layout por face. A pintura acerta depois
    function medir() {
        const { el } = face;
        if (!('offsetWidth' in el)) {
            plano = null;
            return;
        }
        const estilo = getComputedStyle(el);
        const antes = getComputedStyle(el, '::before');
        const [w, h] = [el.offsetWidth, el.offsetHeight];
        const fixa = estilo.position === 'fixed' || estilo.position === 'sticky';
        if (fixa) {
            const r = el.getBoundingClientRect();
            caixa = { x: r.left, y: r.top, w, h, fixa };
        } else caixa = { x: el.offsetLeft, y: el.offsetTop, w, h, fixa };
        const papel = !['none', 'normal'].includes(antes.content);
        pele = face.pele || face.peleAuto;
        [acima, abaixo] = pele && !papel ? sobras(el, h) : [0, 0];
        const alto = h + acima + abaixo;
        plano = face.visivel === false ? null : planejar(face.dobra, w, alto);
        poligono = lerPoligono(papel ? antes.clipPath : '', w, alto);
        verso = estilo.getPropertyValue('--verso').trim();
        const z = parseInt(estilo.zIndex, 10);
        base = Number.isFinite(z) ? z : 0;
        desfoque = plano ? Math.min(6, Math.max(1.5, plano.passo * 0.035)) : 2;
        const novaForma = plano ? `${plano.eixo}|${plano.fim}|${plano.n}` : '';
        const novoLugar = [
            caixa.x,
            caixa.y,
            w,
            h,
            fixa,
            acima,
            abaixo,
            verso,
            poligono.join(';'),
        ].join('|');
        if (novaForma !== forma) pendente = 'desmontar';
        else if (novoLugar !== lugar && !pendente) pendente = 'mover';
        [forma, lugar] = [novaForma, novoLugar];
    }

    // mesma sanfona noutro lugar: reaproveita os painéis, recriar tudo a cada resize custava ~50 ms
    function mover() {
        versos.forEach((alvo, k) => {
            if (!alvo) return;
            posicionar(alvo, true);
            alvo.el.firstChild.style.clipPath = recortar(
                poligono,
                plano.eixo,
                ...faixaDoPainel(plano, k),
            );
            alvo.el.style.setProperty('--verso', verso);
        });
        if (sombra) {
            posicionar(sombra, true);
            sombra.recorte = '';
        }
        copias.forEach((alvo, k) => {
            if (alvo)
                posicionar(alvo).el.style.clipPath = recorteRetangular(...faixaDoPainel(plano, k));
        });
    }

    function acertar() {
        if (pendente === 'desmontar') desmontar();
        else if (pendente === 'mover') mover();
        pendente = '';
    }

    function pintarPele(alvo, cobertura) {
        if (!pele) return;
        const cor =
            cobertura > 0
                ? `color-mix(in srgb, var(--paper-front) ${(cobertura * 100).toFixed(1)}%, transparent)`
                : '';
        escrever(alvo, 'backgroundColor', cor);
        // fundo não passa da caixa: duas cópias dela, deslocadas para cima e para baixo, fecham a pele
        escrever(
            alvo,
            'boxShadow',
            cor && (acima || abaixo)
                ? `0 ${px(-acima)} 0 0 ${cor}, 0 ${px(abaixo)} 0 0 ${cor}`
                : '',
        );
    }

    function repousar() {
        if (estado === 'repouso') return;
        estado = 'repouso';
        escrever(ancora, 'clipPath', '');
        pintarPele(ancora, 0);
        largar(copias);
        for (const alvo of versos) if (alvo) escrever(alvo, 'display', 'none');
        if (sombra) escrever(sombra, 'display', 'none');
    }

    function sumir() {
        if (estado === 'ausente') return;
        estado = 'ausente';
        escrever(ancora, 'clipPath', 'inset(50%)');
        largar(copias);
        for (const alvo of versos) if (alvo) escrever(alvo, 'display', 'none');
        if (sombra) escrever(sombra, 'display', 'none');
    }

    // a sombra do grupo que está subindo cai no papel pela direção da luz, como projeção paralela
    function projetar(painel, k, opacidade, borrao) {
        const alvo = sombra_();
        const { a, b, tu, tz } = painel;
        const [u0, u1] = faixaDoPainel(plano, k);
        const recorte = recortar(poligono, plano.eixo, u0, u1);
        if (alvo.recorte !== recorte) {
            alvo.recorte = recorte;
            alvo.el.firstChild.style.clipPath = recorte;
        }
        const m =
            plano.eixo === 'x'
                ? [a + b * QUEDA_X, b * QUEDA_Y, 0, 1, tu + tz * QUEDA_X, tz * QUEDA_Y]
                : [1, 0, b * QUEDA_X, a + b * QUEDA_Y, tz * QUEDA_X, tu + tz * QUEDA_Y];
        escrever(alvo, 'display', '');
        escrever(alvo, 'transform', `matrix(${m.map((v) => v.toFixed(4)).join(',')})`);
        escrever(alvo, 'opacity', opacidade.toFixed(3));
        escrever(alvo, 'filter', borrao > 0 ? `blur(${borrao}px)` : '');
        // subindo, a sombra mexe a cada quadro: em camada própria o compositor move e desfoca sem repintar
        escrever(alvo, 'willChange', borrao > 0 ? 'transform, opacity, filter' : '');
        return alvo;
    }

    function pintar(q, presente) {
        acertar();
        if (!plano) {
            // sem plano quem pinta a face é a aba de dobras.js: o que guardei dela deixa de valer
            ancora.valores = {};
            return false;
        }
        if (q >= 1) {
            repousar();
            return true;
        }
        if (!presente) {
            sumir();
            return true;
        }
        estado = q <= 0 ? 'fechada' : 'dobrando';
        const { eixo, passo } = plano;
        escrever(ancora, 'clipPath', recorteRetangular(...faixaDoPainel(plano, 0)));
        const { paineis, dobraMaior, ativo } = posar(plano, q);
        pintarPele(ancora, Math.min(1, dobraMaior / PELE));
        const [cx, cy] = [caixa.w / 2, (caixa.h + acima + abaixo) / 2];
        const perspectiva = `translate(${px(cx)}, ${px(cy)}) perspective(${face.perspectiva}px) translate(${px(-cx)}, ${px(-cy)})`;
        // o plano da dobra começa `acima` px antes da caixa onde a cópia mora
        const [entra, sai] = acima
            ? [`translate(0px, ${px(-acima)}) `, ` translate(0px, ${px(acima)})`]
            : ['', ''];
        const ordem = [];
        for (const painel of paineis) {
            const { k, a, b } = painel;
            const frente = a > 0;
            // fechada, as camadas de frente para cima ficam imprensadas: só os versos aparecem
            if (q <= 0 && frente) {
                if (versos[k]) escrever(versos[k], 'display', 'none');
                continue;
            }
            const [nx, ny] = eixo === 'x' ? [-b, 0] : [0, -b];
            // deitado no papel o painel é 2D: um pacote fechado não precisa de camada 3D no compositor
            const transformacao =
                Math.abs(b) < 1e-6
                    ? eixo === 'x'
                        ? `matrix(${a.toFixed(5)},0,0,1,${painel.tu.toFixed(3)},0)`
                        : `matrix(1,0,0,${a.toFixed(5)},0,${painel.tu.toFixed(3)})`
                    : `${perspectiva} ${matriz(eixo, painel)}`;
            const lado = frente ? 1 : -1;
            const luz = brilho(nx * lado, ny * lado, a * lado).toFixed(3);
            if (frente) {
                const alvo = copia_(k);
                escrever(alvo, 'display', '');
                escrever(alvo, 'transform', `${entra}${transformacao}${sai}`);
                escrever(alvo, 'filter', `${face.filtroBase} brightness(${luz})`.trim());
                pintarPele(alvo, Math.min(1, dobraMaior / PELE));
                if (versos[k]) escrever(versos[k], 'display', 'none');
                ordem.push([painel.profundidade, alvo, k]);
            } else {
                const alvo = verso_(k);
                escrever(alvo, 'display', '');
                escrever(alvo, 'transform', transformacao);
                escrever(alvo, 'filter', `brightness(${luz})`);
                if (copias[k]) escrever(copias[k], 'display', 'none');
                ordem.push([painel.profundidade, alvo, k]);
            }
        }
        // a sombra entra logo abaixo do painel que sobe; fechada, abaixo de toda a pilha
        const k = ativo > 0 ? ativo : plano.n - 1;
        const painel = paineis[k - 1];
        const [a0, a1] = faixaDoPainel(plano, k);
        // perto do papel a sombra é escura e dura; subindo, cresce a penumbra e ela clareia
        const alto = Math.max(painel.b * a0 + painel.tz, painel.b * a1 + painel.tz, 0) / passo;
        const opacidade =
            (0.4 * suave(Math.min(1, alto / 0.1))) / (1 + 1.5 * alto) +
            0.14 * Math.min(1, dobraMaior / (0.25 * Math.PI));
        // o pacote fechado encosta no papel: sombra de contato nítida, sem filtro de desfoque para pintar
        const borrao = q <= 0 ? 0 : Math.min(16, Math.round(desfoque * (1 + 3 * alto)));
        const alvoSombra = projetar(painel, k, opacidade, borrao);
        ordem.sort((x, y) => x[0] - y[0] || x[2] - y[2]);
        const posicao = ativo > 0 ? ordem.findIndex(([, , j]) => j === ativo) : 0;
        ordem.splice(Math.max(0, posicao), 0, [0, alvoSombra, 0]);
        ordem.forEach(([, alvo], i) => escrever(alvo, 'zIndex', String(base + 1 + i)));
        if (q <= 0) largar(copias);
        return true;
    }

    return { medir, pintar, desmontar };
}
