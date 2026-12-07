import { faixa, suave } from '../animations/timeline.js';

// dobradiça em unidades do viewBox: a = ponto fixo, d = direção (ou b = segundo ponto)
const DOBRADICAS = {
    montanhas: { a: [754, 316], d: [1, 0] },
    'base-fundo': { a: [751, 314], d: [1, 0] },
    base: { a: [755, 318], d: [1, 0] },
    fita: { a: [805, 205], d: [1, 0] },
    'fita-frente': { a: [805, 205], d: [1, 0] },
    'telefone-corpo': { a: [687, 258], b: [836, 278] },
    'telefone-borda': { a: [929, 16], b: [839, 253] },
    'tela-1': { a: [781, 19], d: [0.982, -0.187] },
    'tela-2': { a: [801, 96], d: [0.982, -0.187] },
    'tela-3': { a: [798, 182], d: [0.982, -0.187] },
    'telefone-marca': { a: [780, 200], d: [1, 0] },
    'arvore-base': { a: [147, 300], d: [1, 0] },
    'arvore-tronco': { a: [120, 300], d: [1, -0.05] },
    'arvore-copa': { a: [109, 190], b: [130, 201] },
    'arvore-guia': { a: [143, 84], b: [153, 84] },
    'galho-direito-alto': { a: [150, 116], junta: true },
    'raminho-direito-alto': { a: [175, 70], junta: true },
    'galho-esquerdo-alto': { a: [118, 150], junta: true },
    'galho-direito': { a: [127, 165], junta: true },
    'raminho-direito': { a: [160, 160], junta: true },
    'galho-esquerdo': { a: [100, 195], junta: true },
};

// [formação em u, desmontagem em u]
const FASES = {
    base: [
        [0.04, 0.16],
        [0.8, 0.92],
    ],
    'base-fundo': [
        [0.07, 0.19],
        [0.76, 0.88],
    ],
    montanhas: [
        [0.08, 0.24],
        [0.72, 0.86],
    ],
    'telefone-corpo': [
        [0.27, 0.36],
        [0.5, 0.58],
    ],
    'telefone-borda': [
        [0.32, 0.4],
        [0.46, 0.53],
    ],
    'tela-1': [
        [0.34, 0.41],
        [0.43, 0.5],
    ],
    'tela-2': [
        [0.37, 0.44],
        [0.4, 0.47],
    ],
    'tela-3': [
        [0.4, 0.48],
        [0.37, 0.44],
    ],
    'telefone-marca': [
        [0.42, 0.48],
        [0.34, 0.4],
    ],
    fita: [
        [0.36, 0.5],
        [0.42, 0.52],
    ],
    'fita-frente': [
        [0.42, 0.56],
        [0.38, 0.48],
    ],
    'arvore-base': [
        [0.32, 0.36],
        [0.38, 0.45],
    ],
    'arvore-tronco': [
        [0.33, 0.39],
        [0.33, 0.42],
    ],
    'galho-esquerdo': [
        [0.35, 0.4],
        [0.25, 0.34],
    ],
    'arvore-copa': [
        [0.37, 0.43],
        [0.29, 0.38],
    ],
    'arvore-guia': [
        [0.41, 0.47],
        [0.27, 0.36],
    ],
    'galho-esquerdo-alto': [
        [0.42, 0.48],
        [0.25, 0.34],
    ],
    'galho-direito': [
        [0.44, 0.5],
        [0.25, 0.34],
    ],
    'galho-direito-alto': [
        [0.45, 0.51],
        [0.25, 0.34],
    ],
    'raminho-direito-alto': [
        [0.5, 0.55],
        [0.22, 0.3],
    ],
    'raminho-direito': [
        [0.53, 0.58],
        [0.22, 0.3],
    ],
};
// ordem de nascimento das folhas: cada uma depois do próprio galho
const FOLHAS = { 3: 0.39, 1: 0.46, 2: 0.48, 4: 0.51, 5: 0.56, 6: 0.6 };
// na saída o pássaro decola primeiro (0–0,2) e as folhas fecham na ordem inversa do nascimento
const SAIDA_DAS_FOLHAS = Object.keys(FOLHAS).sort((a, b) => FOLHAS[b] - FOLHAS[a]);
for (const [folha, inicio] of Object.entries(FOLHAS)) {
    const recuo = 0.022 * SAIDA_DAS_FOLHAS.indexOf(folha);
    FASES[`folha-${folha}`] = [
        [inicio, inicio + 0.05],
        [0.09 + recuo, 0.15 + recuo],
    ];
    const metade = [
        [inicio + 0.015, inicio + 0.065],
        [0.07 + recuo, 0.13 + recuo],
    ];
    FASES[`folha-${folha}-a`] = metade;
    FASES[`folha-${folha}-b`] = metade;
}

const OBLIQUO = [0.36, -0.93];
const PROFUNDIDADE = 0.5;

const unitario = ([x, y]) => {
    const n = Math.hypot(x, y) || 1;
    return [x / n, y / n];
};

function colocacao(grupo) {
    const texto = grupo?.getAttribute('transform') ?? '';
    const desloca = /translate\(\s*([-\d.]+)[\s,]+([-\d.]+)\s*\)/.exec(texto);
    const gira = /rotate\(\s*([-\d.]+)/.exec(texto);
    const angulo = ((gira ? Number(gira[1]) : 0) * Math.PI) / 180;
    return {
        a: desloca ? [Number(desloca[1]), Number(desloca[2])] : [0, 0],
        d: [Math.cos(angulo), Math.sin(angulo)],
    };
}

function dobradica(elemento, id) {
    if (/^folha-\d+-[ab]$/.test(id)) return { a: [0, 0], d: [0, 1] };
    if (/^folha-\d+$/.test(id)) return colocacao(elemento.firstElementChild);
    return DOBRADICAS[id];
}

function centro(elemento) {
    try {
        const caixa = elemento.getBBox();
        return [caixa.x + caixa.width / 2, caixa.y + caixa.height / 2];
    } catch {
        return null;
    }
}

function montarParte(elemento) {
    const id = elemento.dataset.parte;
    const regra = dobradica(elemento, id);
    const fases = FASES[id];
    if (!regra || !fases) return null;
    const meio = centro(elemento);
    let d;
    if (regra.junta && meio) {
        const [x, y] = unitario([meio[0] - regra.a[0], meio[1] - regra.a[1]]);
        d = [-y, x];
    } else d = unitario(regra.d ?? [regra.b[0] - regra.a[0], regra.b[1] - regra.a[1]]);
    let n = [-d[1], d[0]];
    if (meio && n[0] * (meio[0] - regra.a[0]) + n[1] * (meio[1] - regra.a[1]) < 0)
        n = [-n[0], -n[1]];
    if (/^folha-\d+-a$/.test(id)) n = [-1, 0];
    if (/^folha-\d+-b$/.test(id)) n = [1, 0];
    return { el: elemento, id, a: regra.a, d, n, fase: fases[0], saida: fases[1], q: -1 };
}

function valores({ a, d, n }, q) {
    const teta = (Math.PI / 2) * (1 - q);
    const c = Math.cos(teta);
    const s = PROFUNDIDADE * Math.sin(teta) * c;
    const m00 = d[0] * d[0] + c * n[0] * n[0] + s * OBLIQUO[0] * n[0];
    const m01 = d[0] * d[1] + c * n[0] * n[1] + s * OBLIQUO[0] * n[1];
    const m10 = d[1] * d[0] + c * n[1] * n[0] + s * OBLIQUO[1] * n[0];
    const m11 = d[1] * d[1] + c * n[1] * n[1] + s * OBLIQUO[1] * n[1];
    return [m00, m10, m01, m11, a[0] - (m00 * a[0] + m01 * a[1]), a[1] - (m10 * a[0] + m11 * a[1])];
}

const matriz = (parte, q) =>
    valores(parte, q)
        .map((valor) => Number(valor.toFixed(5)))
        .join(' ');

export function matrizDeDobra({ a, b, d }, q) {
    const direcao = unitario(d ?? [b[0] - a[0], b[1] - a[1]]);
    return valores({ a, d: direcao, n: [-direcao[1], direcao[0]] }, q);
}

export function criarEscultura(svg) {
    const partes = svg
        ? [...svg.querySelectorAll('[data-parte]')].map(montarParte).filter(Boolean)
        : [];

    function pintar({ uForma, uSaida, reduzido }) {
        for (const parte of partes) {
            let q = 1;
            if (!reduzido) {
                q =
                    uSaida > 0
                        ? 1 - suave(faixa(uSaida, ...parte.saida))
                        : suave(faixa(uForma, ...parte.fase));
            }
            if (Math.abs(q - parte.q) < 1e-4) continue;
            parte.q = q;
            if (q >= 1) parte.el.removeAttribute('transform');
            else parte.el.setAttribute('transform', `matrix(${matriz(parte, q)})`);
            parte.el.toggleAttribute('data-aberta', q >= 1);
            parte.el.toggleAttribute('data-visivel', q > 0);
            if (q > 0) parte.el.removeAttribute('visibility');
            else parte.el.setAttribute('visibility', 'hidden');
        }
    }

    return { partes, pintar };
}
// RNCWEB · escultura dobrada por dobradiças
