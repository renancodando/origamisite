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

// projeção oblíqua antiga: o rig do pássaro ainda dobra os ossos por ela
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

export function matrizDeDobra({ a, b, d }, q) {
    const direcao = unitario(d ?? [b[0] - a[0], b[1] - a[1]]);
    return valores({ a, d: direcao, n: [-direcao[1], direcao[0]] }, q);
}

// ── papel: cada parte é uma folha facetada; as facetas são abas rígidas presas por vincos ──

const RAD = Math.PI / 180;
const NORMA_DA_LUZ = Math.hypot(0.55, 0.74, 0.77);
const LUZ = [-0.55 / NORMA_DA_LUZ, -0.74 / NORMA_DA_LUZ, 0.77 / NORMA_DA_LUZ];
const AMBIENTE = 0.74;
const DIFUSA = 0.26;
const REPOUSO = AMBIENTE + DIFUSA * LUZ[2];
// câmera a distância finita: a aba que vem na direção de quem olha cresce, a que se afasta encolhe.
// ~1,5 largura da arte é o olho de quem está na frente da tela; perto disso virava grande-angular
const FOCO = 1.5625;
// cada camada dobrada fica uma espessura acima da anterior; sem isso as abas empilhadas brigavam pela frente
const ESPESSURA = 0.7 / 1536;
// fração da janela da parte em que a faceta-base se levanta antes das outras abrirem
const PE = 0.3;
const VERSO = [248, 244, 237];
const TOLERANCIA = 1.6;
const FICHA = /[MLHVCSQTAZmlhvcsqtaz]|-?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;
const IDENTIDADE = Object.freeze([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]);

function lerCaminho(d) {
    const fichas = d.match(FICHA) ?? [];
    const segmentos = [];
    let i = 0;
    let comando = '';
    let x = 0;
    let y = 0;
    let x0 = 0;
    let y0 = 0;
    let invalido = false;
    const numero = () => {
        const valor = Number(fichas[i++]);
        if (Number.isNaN(valor)) invalido = true;
        return valor;
    };
    while (i < fichas.length) {
        const novo = /[a-z]/i.test(fichas[i]);
        if (novo) comando = fichas[i++];
        else if (!comando) return null;
        const relativo = comando === comando.toLowerCase();
        const tipo = comando.toUpperCase();
        const ox = relativo ? x : 0;
        const oy = relativo ? y : 0;
        if (tipo === 'Z') {
            if (!novo) return null;
            segmentos.push({ c: 'Z', p: [] });
            x = x0;
            y = y0;
            continue;
        }
        if (tipo === 'M') {
            x = ox + numero();
            y = oy + numero();
            x0 = x;
            y0 = y;
            segmentos.push({ c: 'M', p: [x, y] });
            comando = relativo ? 'l' : 'L';
        } else if (tipo === 'L') {
            x = ox + numero();
            y = oy + numero();
            segmentos.push({ c: 'L', p: [x, y] });
        } else if (tipo === 'H') {
            x = ox + numero();
            segmentos.push({ c: 'L', p: [x, y] });
        } else if (tipo === 'V') {
            y = oy + numero();
            segmentos.push({ c: 'L', p: [x, y] });
        } else if (tipo === 'Q' || tipo === 'C') {
            const p = [];
            for (let k = 0; k < (tipo === 'Q' ? 2 : 3); k += 1)
                p.push(ox + numero(), oy + numero());
            [x, y] = p.slice(-2);
            segmentos.push({ c: tipo, p });
        } else return null;
    }
    return invalido ? null : segmentos;
}

// vértices sobre a curva, por subcaminho: são eles que definem os vincos
function contornos(segmentos) {
    const lista = [];
    for (const { c, p } of segmentos) {
        if (c === 'M') lista.push([p]);
        else if (c !== 'Z') lista.at(-1)?.push(p.slice(-2));
    }
    return lista.filter((contorno) => contorno.length > 1);
}

function distanciaAoSegmento([px, py], [ax, ay], [bx, by]) {
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(
        0,
        Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)),
    );
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

function arestas(contornosDaFaceta) {
    return contornosDaFaceta.flatMap((contorno) =>
        contorno.map((ponto, k) => [ponto, contorno[(k + 1) % contorno.length]]),
    );
}

const naBorda = (ponto, bordas) =>
    bordas.some(([a, b]) => distanciaAoSegmento(ponto, a, b) <= TOLERANCIA);

function dentro([px, py], contornosDaFaceta) {
    let impar = false;
    for (const contorno of contornosDaFaceta) {
        for (let i = 0, j = contorno.length - 1; i < contorno.length; j = i, i += 1) {
            const [xi, yi] = contorno[i];
            const [xj, yj] = contorno[j];
            if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
                impar = !impar;
        }
    }
    return impar;
}

function caixa(elemento) {
    try {
        const { x, y, width, height } = elemento.getBBox();
        return [
            [x, y],
            [x + width, y],
            [x + width, y + height],
            [x, y + height],
        ];
    } catch {
        return null;
    }
}

const centroide = (pontos) => [
    pontos.reduce((soma, [x]) => soma + x, 0) / pontos.length,
    pontos.reduce((soma, [, y]) => soma + y, 0) / pontos.length,
];

// vinco: reta por a com direção d; a aba fica do lado de n e gira para a frente (+z)
function vinco(a, d, alvo) {
    let n = [-d[1], d[0]];
    if (alvo && n[0] * (alvo[0] - a[0]) + n[1] * (alvo[1] - a[1]) < 0) n = [-n[0], -n[1]];
    return { a, d, n, sinal: d[0] * n[1] - d[1] * n[0] >= 0 ? 1 : -1 };
}

// rotação rígida em torno do vinco (Rodrigues com eixo no plano) mais a espessura da camada
function girar({ a, d, sinal }, graus, espessura) {
    const fi = sinal * graus * RAD;
    const c = Math.cos(fi);
    const s = Math.sin(fi);
    const [ux, uy] = d;
    const r00 = c + (1 - c) * ux * ux;
    const r01 = (1 - c) * ux * uy;
    const r11 = c + (1 - c) * uy * uy;
    const meia = Math.sin((graus * RAD) / 2);
    return [
        r00,
        r01,
        s * uy,
        r01,
        r11,
        -s * ux,
        -s * uy,
        s * ux,
        c,
        a[0] - (r00 * a[0] + r01 * a[1]),
        a[1] - (r01 * a[0] + r11 * a[1]),
        -(-s * uy * a[0] + s * ux * a[1]) + espessura * meia * meia,
    ];
}

function compor(p, l) {
    const m = new Array(12);
    for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j < 3; j += 1)
            m[i * 3 + j] = p[i * 3] * l[j] + p[i * 3 + 1] * l[3 + j] + p[i * 3 + 2] * l[6 + j];
        m[9 + i] = p[i * 3] * l[9] + p[i * 3 + 1] * l[10] + p[i * 3 + 2] * l[11] + p[9 + i];
    }
    return m;
}

const aplicar3d = (m, [x, y]) => [
    m[0] * x + m[1] * y + m[9],
    m[3] * x + m[4] * y + m[10],
    m[6] * x + m[7] * y + m[11],
];

const fixo = (valor) => Math.round(valor * 100) / 100;

function tomDoVerso(brilho) {
    return `rgb(${VERSO.map((canal) => Math.round(Math.min(255, canal * brilho))).join(' ')})`;
}

function brilhoDe(normal) {
    const lambert = Math.max(0, normal[0] * LUZ[0] + normal[1] * LUZ[1] + normal[2] * LUZ[2]);
    return (AMBIENTE + DIFUSA * lambert) / REPOUSO;
}

function lerCor(texto) {
    const hex = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(texto ?? '');
    if (hex) {
        const h = hex[1].length === 3 ? hex[1].replace(/./g, '$&$&') : hex[1];
        return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    }
    const srgb = /^color\(srgb ([^)]+)\)$/
        .exec(texto ?? '')?.[1]
        .split(/[\s/]+/)
        .map(Number);
    if (srgb?.length >= 3 && srgb.slice(0, 3).every(Number.isFinite))
        return srgb.slice(0, 3).map((canal) => Math.round(canal * 255));
    const canais = /^rgba?\(([^)]+)\)$/
        .exec(texto ?? '')?.[1]
        .split(/[\s,/]+/)
        .map(Number);
    return canais?.length >= 3 && canais.slice(0, 3).every(Number.isFinite)
        ? canais.slice(0, 3)
        : null;
}

const tingir = (cor, brilho) =>
    `rgb(${cor.map((canal) => Math.min(255, Math.round(canal * brilho))).join(' ')})`;

const ehIdentidade = (m) =>
    m === IDENTIDADE || m.every((v, i) => Math.abs(v - IDENTIDADE[i]) < 1e-9);

function classificar(elemento) {
    const fill = elemento.getAttribute('fill') ?? '';
    if (fill.includes('hero-contact')) return 'sombra';
    if (fill === 'none' || elemento.hasAttribute('opacity')) return 'decalque';
    return 'faceta';
}

function lerPoligono(texto) {
    const numeros = (texto ?? '')
        .trim()
        .split(/[\s,]+/)
        .map(Number);
    if (numeros.length < 6 || numeros.length % 2 || !numeros.every(Number.isFinite)) return null;
    const segmentos = [];
    for (let k = 0; k < numeros.length; k += 2)
        segmentos.push({ c: k ? 'L' : 'M', p: [numeros[k], numeros[k + 1]] });
    segmentos.push({ c: 'Z', p: [] });
    return segmentos;
}

function prepararFaceta(elemento, ordem) {
    const poligono = elemento.tagName === 'polygon';
    const segmentos = poligono
        ? lerPoligono(elemento.getAttribute('points'))
        : elemento.tagName === 'path'
          ? lerCaminho(elemento.getAttribute('d'))
          : null;
    const pontos = segmentos ? contornos(segmentos) : [caixa(elemento)].filter(Boolean);
    if (!pontos.length) return null;
    return {
        el: elemento,
        ordem,
        tipo: classificar(elemento),
        segmentos,
        poligono,
        contornos: pontos,
        bordas: arestas(pontos),
        limites: limitesDe(pontos.flat()),
        centro: centroide(pontos.flat()),
        original: {
            d: elemento.getAttribute('d'),
            points: elemento.getAttribute('points'),
            fill: elemento.getAttribute('fill'),
            transform: elemento.getAttribute('transform'),
        },
        pai: -1,
        vinco: null,
        janela: [0, 1],
        m: IDENTIDADE,
        assentada: true,
        filtro: '',
    };
}

function limitesDe(pontos) {
    const xs = pontos.map(([x]) => x);
    const ys = pontos.map(([, y]) => y);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function arestaComum(aba, vizinha) {
    // caixas que nem se encostam não dividem aresta: poupa as distâncias de cada par de bordas
    const [a, b] = [aba.limites, vizinha.limites];
    if (
        a[0] > b[2] + TOLERANCIA ||
        b[0] > a[2] + TOLERANCIA ||
        a[1] > b[3] + TOLERANCIA ||
        b[1] > a[3] + TOLERANCIA
    )
        return null;
    let melhor = null;
    for (const [u, v] of aba.bordas) {
        const comprimento = Math.hypot(v[0] - u[0], v[1] - u[1]);
        if (comprimento < 2 || (melhor && comprimento <= melhor.comprimento)) continue;
        if (naBorda(u, vizinha.bordas) && naBorda(v, vizinha.bordas))
            melhor = { u, v, comprimento };
    }
    return melhor;
}

function prender(faceta, pai, u, v) {
    faceta.pai = pai;
    faceta.vinco = vinco(u, unitario([v[0] - u[0], v[1] - u[1]]), faceta.centro);
}

// a árvore de vincos cresce da base para fora, em anéis: cada aba se prende à vizinha mais perto da base
// e só abre quando a aba onde está dobrada já assentou; com abas abrindo sobre abas ainda girando,
// a corrente virava um braço solto voando longe do desenho
function montarArvore(facetas, raiz) {
    const total = facetas.length;
    const nivel = facetas.map((_, k) => (k === raiz ? 0 : -1));
    const sequencia = total ? [raiz] : [];
    let i = 0;
    while (sequencia.length < total) {
        if (i === sequencia.length) {
            // ilha sem aresta em comum: prende pela borda mais perto da aba montada mais próxima
            let ilha = null;
            for (let k = 0; k < total; k += 1) {
                if (nivel[k] >= 0) continue;
                for (const p of sequencia) {
                    const distancia = Math.hypot(
                        facetas[p].centro[0] - facetas[k].centro[0],
                        facetas[p].centro[1] - facetas[k].centro[1],
                    );
                    if (!ilha || distancia < ilha.distancia) ilha = { k, p, distancia };
                }
            }
            const alvo = facetas[ilha.p].centro;
            const [u, v] = facetas[ilha.k].bordas.reduce((perto, borda) =>
                distanciaAoSegmento(alvo, ...borda) < distanciaAoSegmento(alvo, ...perto)
                    ? borda
                    : perto,
            );
            prender(facetas[ilha.k], ilha.p, u, v);
            nivel[ilha.k] = nivel[ilha.p] + 1;
            sequencia.push(ilha.k);
            continue;
        }
        const p = sequencia[i];
        i += 1;
        for (let k = 0; k < total; k += 1) {
            if (nivel[k] >= 0) continue;
            const comum = arestaComum(facetas[k], facetas[p]);
            if (!comum) continue;
            prender(facetas[k], p, comum.u, comum.v);
            nivel[k] = nivel[p] + 1;
            sequencia.push(k);
        }
    }
    const niveis = Math.max(0, ...nivel);
    const passo = (1 - PE) / Math.max(1, niveis);
    for (let anel = 1; anel <= niveis; anel += 1) {
        const irmas = sequencia.filter((k) => nivel[k] === anel);
        irmas.forEach((k, ordem) => {
            const atraso = irmas.length > 1 ? (0.3 * passo * ordem) / (irmas.length - 1) : 0;
            const inicio = PE + (anel - 1) * passo + atraso;
            facetas[k].janela = [inicio, inicio + 0.7 * passo];
        });
    }
    return sequencia;
}

function dobradicaDaParte(elemento, id) {
    // cena dos capítulos: a escultura levanta da linha do chão, a base da própria caixa
    if (id === 'cena') {
        const cantos = caixa(elemento);
        if (!cantos) return null;
        const xs = cantos.map(([x]) => x);
        return {
            a: [(Math.min(...xs) + Math.max(...xs)) / 2, Math.max(...cantos.map(([, y]) => y))],
            d: [1, 0],
        };
    }
    if (/^folha-\d+-[ab]$/.test(id)) return { a: [0, 0], d: [0, 1] };
    if (/^folha-\d+$/.test(id)) return colocacao(elemento.firstElementChild);
    return DOBRADICAS[id];
}

// barato: só o que o pintar precisa para achar o q; a geometria vem depois, em montarParte
function descobrirParte(elemento) {
    const id = elemento.dataset.parte;
    const propria = elemento.dataset.fase?.split(' ').map(Number);
    const fases =
        FASES[id] ??
        (propria?.length === 2 && propria.every(Number.isFinite)
            ? [propria, [1 - propria[1], 1 - propria[0]]]
            : null);
    if (!fases || !(id === 'cena' || /^folha-\d+/.test(id) || DOBRADICAS[id])) return null;
    return {
        el: elemento,
        id,
        fase: fases[0],
        saida: fases[1],
        q: -1,
        mudou: false,
        pai: null,
        presa: null,
        montada: false,
        valida: false,
    };
}

function montarParte(elemento, id) {
    const regra = dobradicaDaParte(elemento, id);
    if (!regra) return null;
    const filhos = [...elemento.children];
    const preparadas = filhos
        .filter((filho) => filho.tagName !== 'g' && filho.tagName !== 'defs')
        .map((filho) => prepararFaceta(filho, filhos.indexOf(filho)))
        .filter(Boolean);
    const facetas = preparadas.filter((item) => item.tipo === 'faceta');
    const decalques = preparadas.filter((item) => item.tipo === 'decalque');
    const sombras = preparadas.filter((item) => item.tipo === 'sombra');
    // parte sem faceta própria (a folha inteira) dobra como um bloco só, pelo próprio grupo
    const bloco = !facetas.length;
    const meio = bloco
        ? centroide(caixa(elemento) ?? [[0, 0]])
        : centroide(facetas.flatMap((faceta) => faceta.contornos.flat()));
    let d = regra.d ?? (regra.b ? [regra.b[0] - regra.a[0], regra.b[1] - regra.a[1]] : [1, 0]);
    if (regra.junta) {
        const [x, y] = unitario([meio[0] - regra.a[0], meio[1] - regra.a[1]]);
        d = [-y, x];
    }
    const base = vinco(regra.a, unitario(d), meio);
    if (/^folha-\d+-a$/.test(id)) Object.assign(base, vinco(regra.a, [0, 1], [-1, 0]));
    if (/^folha-\d+-b$/.test(id)) Object.assign(base, vinco(regra.a, [0, 1], [1, 0]));
    // a raiz é a aba na própria dobradiça da parte: a tira abre para os dois lados a partir dali,
    // em vez de ficar sanfonada numa ponta do desenho
    const raiz = facetas.reduce(
        (melhor, faceta, k) => {
            const distancia = dentro(regra.a, faceta.contornos)
                ? 0
                : Math.hypot(faceta.centro[0] - regra.a[0], faceta.centro[1] - regra.a[1]);
            return distancia < melhor.distancia ? { k, distancia } : melhor;
        },
        { k: 0, distancia: Infinity },
    ).k;
    const sequencia = montarArvore(facetas, raiz);
    for (const decalque of decalques) {
        const dono = facetas.findLast((faceta) => dentro(decalque.centro, faceta.contornos));
        decalque.dono = dono ?? facetas[0];
    }
    const grupo = elemento.parentElement?.closest('g[transform]:not([data-parte])');
    const envolve = elemento.parentElement?.closest('[data-parte]');
    const local = Boolean(grupo && (!envolve || envolve.contains(grupo)));
    return {
        bloco,
        meio,
        local,
        vinco: base,
        filhos,
        facetas,
        sequencia,
        decalques,
        sombras,
        ordemAtual: filhos,
        chavesDeOrigem: new Map(filhos.map((filho, i) => [filho, i])),
        m: IDENTIDADE,
    };
}
// RNCWEB · escultura dobrada faceta por faceta

export function criarEscultura(svg) {
    const partes = svg
        ? [...svg.querySelectorAll('[data-parte]')].map(descobrirParte).filter(Boolean)
        : [];
    const caixaDaArte = svg?.viewBox?.baseVal;
    const olho = caixaDaArte?.width
        ? [caixaDaArte.x + caixaDaArte.width / 2, caixaDaArte.y + caixaDaArte.height / 2]
        : [0, 0];
    const largura = caixaDaArte?.width || 1536;
    const foco = FOCO * largura;
    const espessura = ESPESSURA * largura;
    const porElemento = new Map(partes.map((parte) => [parte.el, parte]));
    for (const parte of partes)
        parte.pai = porElemento.get(parte.el.parentElement?.closest('[data-parte]')) ?? null;

    // a luz da frente vai direto no fill: filter por faceta abria uma superfície de pintura para cada uma
    const defs = svg?.querySelector('defs') ?? svg;
    const paletas = new Map();
    function paleta(id) {
        if (paletas.has(id)) return paletas.get(id);
        const original = svg.getElementById(id);
        let fonte = original;
        for (let passos = 0; fonte && !fonte.querySelector('stop') && passos < 4; passos += 1) {
            const ref = fonte.getAttribute('href') ?? fonte.getAttribute('xlink:href');
            fonte = ref?.startsWith('#') ? svg.getElementById(ref.slice(1)) : null;
        }
        const paradas = [...(fonte?.querySelectorAll('stop') ?? [])].map((stop) => {
            const estilo = getComputedStyle(stop);
            return {
                offset: stop.getAttribute('offset') ?? '0',
                cor: lerCor(estilo.stopColor),
                opacidade: estilo.stopOpacity,
            };
        });
        const dado =
            paradas.length && paradas.every(({ cor }) => cor) ? { original, paradas } : null;
        paletas.set(id, dado);
        return dado;
    }
    // a geometria só é lida quando a parte vai se mexer ou no ócio, e lê sem escrever no DOM:
    // montar as treze cenas facetadas na carga era o que mais pesava no primeiro quadro
    function montar(parte) {
        if (parte.montada) return parte.valida;
        parte.montada = true;
        if (parte.pai && !montar(parte.pai)) parte.pai = null;
        const geometria = montarParte(parte.el, parte.id);
        if (!geometria) {
            for (const nome of ['visibility', 'data-visivel', 'data-aberta'])
                parte.el.removeAttribute(nome);
            return false;
        }
        Object.assign(parte, geometria);
        parte.valida = true;
        // a sub-parte nasce presa à aba da parte de cima que contém o seu vinco
        if (parte.pai && !parte.local && !parte.pai.bloco) {
            const ponto = parte.vinco.a;
            parte.presa =
                parte.pai.facetas.findLast((faceta) => dentro(ponto, faceta.contornos)) ??
                parte.pai.facetas.reduce(
                    (perto, faceta) =>
                        Math.hypot(faceta.centro[0] - ponto[0], faceta.centro[1] - ponto[1]) <
                        Math.hypot(perto.centro[0] - ponto[0], perto.centro[1] - ponto[1])
                            ? faceta
                            : perto,
                    parte.pai.facetas[0],
                );
        }
        for (const faceta of parte.facetas) {
            const ref = /^url\(#([^)]+)\)$/.exec(faceta.original.fill ?? '')?.[1];
            // color-mix das cenas só vira número depois de resolvido pelo navegador
            const cor =
                lerCor(faceta.original.fill) ??
                (ref ? null : lerCor(getComputedStyle(faceta.el).fill));
            faceta.tinta =
                ref && paleta(ref)
                    ? { gradiente: paleta(ref), id: `${ref}-luz-${parte.id}-${faceta.ordem}` }
                    : cor && { cor };
        }
        return true;
    }

    // sem prazo (safari não tem requestIdleCallback) monta uma parte por chamada
    function aquecer(prazo) {
        for (const parte of partes) {
            if (parte.montada) continue;
            montar(parte);
            if (!(prazo?.timeRemaining() > 4)) return partes.every((outra) => outra.montada);
        }
        return true;
    }

    function pintura(faceta, brilho) {
        const { tinta } = faceta;
        if (tinta.cor) return tingir(tinta.cor, brilho);
        if (!tinta.clone) {
            const clone = tinta.gradiente.original.cloneNode(false);
            clone.id = tinta.id;
            tinta.paradas = tinta.gradiente.paradas.map(({ offset, opacidade }) => {
                const stop = document.createElementNS(svg.namespaceURI, 'stop');
                stop.setAttribute('offset', offset);
                if (opacidade !== '1') stop.setAttribute('stop-opacity', opacidade);
                return clone.appendChild(stop);
            });
            defs.append(clone);
            tinta.clone = clone;
        }
        const nivel = Math.round(brilho * 400);
        if (nivel !== tinta.nivel) {
            tinta.nivel = nivel;
            tinta.gradiente.paradas.forEach(({ cor }, i) =>
                tinta.paradas[i].setAttribute('stop-color', tingir(cor, brilho)),
            );
        }
        return `url(#${tinta.id})`;
    }

    function caminho(segmentos, m, perspectiva, comoPontos) {
        let texto = '';
        for (const { c, p } of segmentos) {
            if (!comoPontos) texto += c;
            for (let k = 0; k < p.length; k += 2) {
                const x = p[k];
                const y = p[k + 1];
                let px = m[0] * x + m[1] * y + m[9];
                let py = m[3] * x + m[4] * y + m[10];
                if (perspectiva) {
                    const f = foco / (foco - (m[6] * x + m[7] * y + m[11]));
                    px = olho[0] + (px - olho[0]) * f;
                    py = olho[1] + (py - olho[1]) * f;
                }
                texto += comoPontos
                    ? `${texto ? ' ' : ''}${fixo(px)},${fixo(py)}`
                    : `${k ? ' ' : ''}${fixo(px)} ${fixo(py)}`;
            }
        }
        return texto;
    }

    function afim(m, centro, perspectiva) {
        const [, , z] = aplicar3d(m, centro);
        const k = perspectiva ? foco / (foco - z) : 1;
        const ox = perspectiva ? olho[0] : 0;
        const oy = perspectiva ? olho[1] : 0;
        return [m[0] * k, m[3] * k, m[1] * k, m[4] * k, ox + (m[9] - ox) * k, oy + (m[10] - oy) * k]
            .map((valor) => Number(valor.toFixed(4)))
            .join(' ');
    }

    function encara(m, centro, perspectiva) {
        const normal = [m[2], m[5], m[8]];
        const [x, y, z] = aplicar3d(m, centro);
        const vista = perspectiva ? [olho[0] - x, olho[1] - y, foco - z] : [0, 0, 1];
        const frente = normal[0] * vista[0] + normal[1] * vista[1] + normal[2] * vista[2] >= 0;
        return { frente, brilho: brilhoDe(frente ? normal : normal.map((v) => -v)) };
    }

    function desenhar(item, m, perspectiva, { frente, brilho }) {
        const { el, segmentos, original } = item;
        // plana no lugar de origem é o próprio desenho: não reescreve caminho nenhum
        if (ehIdentidade(m)) {
            if (!item.assentada) repousar(item);
            return;
        }
        item.assentada = false;
        if (segmentos)
            el.setAttribute(
                item.poligono ? 'points' : 'd',
                caminho(segmentos, m, perspectiva, item.poligono),
            );
        else el.setAttribute('transform', `matrix(${afim(m, item.centro, perspectiva)})`);
        if (item.tipo === 'decalque') {
            if (frente) el.removeAttribute('visibility');
            else el.setAttribute('visibility', 'hidden');
            return;
        }
        const neutra = Math.abs(brilho - 1) <= 0.004;
        let filtro = '';
        // o verso é papel liso; a frente impressa só recebe a luz do ângulo
        if (segmentos) {
            const fill = !frente
                ? tomDoVerso(brilho)
                : neutra || !item.tinta
                  ? original.fill
                  : pintura(item, brilho);
            if (fill === null) el.removeAttribute('fill');
            else el.setAttribute('fill', fill);
            if (frente && !neutra && !item.tinta) filtro = `brightness(${brilho.toFixed(3)})`;
        } else if (!frente)
            filtro = `brightness(0) invert(0.96) sepia(0.12) brightness(${brilho.toFixed(3)})`;
        else if (!neutra) filtro = `brightness(${brilho.toFixed(3)})`;
        if (filtro !== item.filtro) el.style.filter = item.filtro = filtro;
    }

    function repousar(item) {
        const { el, original } = item;
        for (const nome of ['d', 'points', 'fill', 'transform']) {
            if (original[nome] === null) el.removeAttribute(nome);
            else if (original[nome] !== undefined) el.setAttribute(nome, original[nome]);
        }
        if (item.filtro) el.style.filter = item.filtro = '';
        if (item.tipo === 'decalque') el.removeAttribute('visibility');
        item.assentada = true;
    }

    function ordenar(parte, chaves) {
        const desejada = [...parte.filhos].sort(
            (a, b) => (chaves.get(a) ?? 0) - (chaves.get(b) ?? 0),
        );
        if (desejada.every((filho, i) => filho === parte.ordemAtual[i])) return;
        // só sai do lugar quem mudou de camada: tirar e repor o grupo todo refazia o layout de cada filho
        let seguinte = null;
        for (let i = desejada.length - 1; i >= 0; i -= 1) {
            const filho = desejada[i];
            if (filho.nextElementSibling !== seguinte) parte.el.insertBefore(filho, seguinte);
            seguinte = filho;
        }
        parte.ordemAtual = desejada;
    }

    function poseDaParte(parte, q, perspectiva) {
        const base = parte.presa ? parte.presa.m : IDENTIDADE;
        const raiz = parte.facetas.length > 1 ? suave(faixa(q, 0, PE)) : q;
        parte.m = compor(base, girar(parte.vinco, 90 * (1 - raiz), 0));
        for (const sombra of parte.sombras) sombra.el.style.opacity = q >= 1 ? '' : raiz.toFixed(3);
        if (parte.bloco) {
            const luz = encara(parte.m, parte.meio, perspectiva);
            parte.el.setAttribute(
                'transform',
                `matrix(${afim(parte.m, parte.vinco.a, perspectiva)})`,
            );
            parte.el.style.filter =
                Math.abs(luz.brilho - 1) > 0.004 ? `brightness(${luz.brilho.toFixed(3)})` : '';
            return;
        }
        const chaves = new Map(parte.chavesDeOrigem);
        let emPe = true;
        for (const k of parte.sequencia) {
            const faceta = parte.facetas[k];
            if (faceta.pai < 0) faceta.m = parte.m;
            else {
                const aberta = suave(faixa(q, ...faceta.janela));
                faceta.m = compor(
                    parte.facetas[faceta.pai].m,
                    girar(faceta.vinco, 180 * (1 - aberta), espessura),
                );
            }
            const plana = ehIdentidade(faceta.m);
            desenhar(
                faceta,
                faceta.m,
                perspectiva,
                plana ? {} : encara(faceta.m, faceta.centro, perspectiva),
            );
            if (!(q >= 1 || (raiz >= 1 && plana))) {
                emPe = false;
                // quem está fora do plano fica na frente, na ordem da profundidade real
                chaves.set(faceta.el, 1e6 + aplicar3d(faceta.m, faceta.centro)[2] * 1e3 + k * 1e-3);
            }
        }
        for (const decalque of parte.decalques) {
            const { m } = decalque.dono;
            desenhar(
                decalque,
                m,
                perspectiva,
                ehIdentidade(m) ? {} : encara(m, decalque.dono.centro, perspectiva),
            );
            const chave = chaves.get(decalque.dono.el);
            if (chave >= 1e6) chaves.set(decalque.el, chave + 1e-4);
        }
        ordenar(parte, emPe ? parte.chavesDeOrigem : chaves);
    }

    function repouso(parte) {
        parte.m = IDENTIDADE;
        parte.el.removeAttribute('transform');
        parte.el.style.filter = '';
        for (const item of [...parte.facetas, ...parte.decalques]) {
            item.m = IDENTIDADE;
            if (!item.assentada) repousar(item);
        }
        for (const sombra of parte.sombras) sombra.el.style.opacity = '';
        ordenar(parte, parte.chavesDeOrigem);
    }

    // sombra de contato da cena: cresce com a escultura levantando do chão; com tudo plano ela nem existe
    const sombrasDoChao = svg
        ? [...svg.querySelectorAll('[data-sombra]')].map((el) => ({
              el,
              opacidade: Number(el.getAttribute('opacity') ?? 1),
          }))
        : [];
    let chaoAtual = -1;

    function pintar({ uForma, uSaida, reduzido }) {
        const chao = reduzido ? 1 : suave(faixa(uSaida > 0 ? 1 - uSaida : uForma, 0, PE));
        if (chao !== chaoAtual) {
            chaoAtual = chao;
            for (const { el, opacidade } of sombrasDoChao)
                el.style.opacity = chao >= 1 ? '' : (opacidade * chao).toFixed(3);
        }
        for (const parte of partes) {
            if (parte.montada && !parte.valida) continue;
            let q = 1;
            if (!reduzido) {
                q =
                    uSaida > 0
                        ? 1 - suave(faixa(uSaida, ...parte.saida))
                        : suave(faixa(uForma, ...parte.fase));
            }
            if (q > 0 && (q < 1 || parte.pai?.q < 1) && !montar(parte)) continue;
            parte.mudou = q !== parte.q || Boolean(parte.presa && parte.pai?.mudou);
            if (!parte.mudou) continue;
            parte.q = q;
            // fechada ou em repouso a parte volta ao desenho original: escondida, não guarda pose de antes
            if (q <= 0 || (q >= 1 && !(parte.presa && parte.pai.q < 1))) {
                if (parte.montada) repouso(parte);
            } else poseDaParte(parte, q, !parte.local);
            parte.el.toggleAttribute('data-aberta', q >= 1);
            parte.el.toggleAttribute('data-visivel', q > 0);
            if (q > 0) parte.el.removeAttribute('visibility');
            else parte.el.setAttribute('visibility', 'hidden');
        }
    }

    return { partes, pintar, aquecer };
}

// exposto para os testes de rigidez: dobrar nunca estica nem encolhe o papel
export const geometriaDoPapel = Object.freeze({
    lerCaminho,
    contornos,
    vinco,
    girar,
    compor,
    aplicar3d,
});
