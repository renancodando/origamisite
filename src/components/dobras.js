import { faixa, suave } from '../animations/timeline.js';

const norma = Math.hypot(-0.55, -0.74, 0.77);
const LUZ = [-0.55 / norma, -0.74 / norma, 0.77 / norma];
const AMBIENTE = 0.7;
const REPOUSO = AMBIENTE + (1 - AMBIENTE) * LUZ[2];
// fechada fica a meio grau do perfil: a caixa nunca zera e o elemento segue localizável e focável
const FECHADA = 89.5;
const CONTROLE = 'a, button, summary, [role="button"]';

const janela = (dobra, fase, saida, extra = {}) => ({ dobra, fase, saida, ...extra });

// coreografia da hero em u local: [início, fim] da formação e da desmontagem
export const COREOGRAFIA = {
    cabecalho: janela('baixo', [0.12, 0.2]),
    marca: janela('esquerda', [0.15, 0.22]),
    'marca-logo': janela('baixo', [0.17, 0.24]),
    'marca-nome': janela('esquerda', [0.19, 0.25], null, { pele: true }),
    'cabecalho-cta': janela('direita', [0.18, 0.24]),
    'cabecalho-cta-icone': janela('baixo', [0.21, 0.26]),
    'cabecalho-cta-rotulo': janela('baixo', [0.22, 0.27]),
    menu: janela('baixo', [0.2, 0.27]),
    regua: janela('esquerda', [0.13, 0.21]),
    'regua-contador': janela('baixo', [0.17, 0.23], null, { pele: true }),
    'regua-trilho': janela('cima', [0.18, 0.25]),
    'regua-dica': janela('baixo', [0.2, 0.26], null, { pele: true }),
    'regua-mouse': janela('baixo', [0.21, 0.27]),
    sobretitulo: janela('baixo', [0.2, 0.28], [0.74, 0.82], { pele: true }),
    'titulo-1': janela('baixo', [0.55, 0.64], [0.7, 0.8], { pele: true }),
    'titulo-2': janela('baixo', [0.59, 0.68], [0.67, 0.77], { pele: true }),
    'titulo-3': janela('baixo', [0.63, 0.72], [0.64, 0.74], { pele: true }),
    titulo: janela('baixo', [0.55, 0.72], [0.64, 0.8], { pele: true }),
    descricao: janela('cima', [0.66, 0.76], [0.6, 0.7], { pele: true }),
    cta: janela('esquerda', [0.7, 0.78], [0.58, 0.7]),
    'cta-icone': janela('baixo', [0.75, 0.81], [0.56, 0.62]),
    'cta-rotulo': janela('baixo', [0.77, 0.85], [0.55, 0.62]),
    'cta-seta': janela('esquerda', [0.81, 0.87], [0.54, 0.6]),
    'servicos-botao': janela('esquerda', [0.76, 0.83], [0.55, 0.66]),
    'servicos-botao-rotulo': janela('baixo', [0.8, 0.86], [0.52, 0.6]),
    'servicos-botao-seta': janela('esquerda', [0.83, 0.88], [0.5, 0.58]),
    'rotulo-demo': janela('cima', [0.9, 0.97], [0.44, 0.52], { pele: true }),
};
for (let i = 0; i < 12; i += 1) {
    COREOGRAFIA[`nav-${i + 1}`] = janela('baixo', [0.17 + i * 0.012, 0.23 + i * 0.012], null, {
        pele: true,
    });
}
for (let i = 0; i < 4; i += 1) {
    const a = 0.68 + i * 0.06;
    const s = 0.45 + (3 - i) * 0.04;
    COREOGRAFIA[`beneficio-${i + 1}`] = janela('direita', [a, a + 0.1], [s, s + 0.11]);
    COREOGRAFIA[`beneficio-${i + 1}-icone`] = janela('baixo', [a + 0.04, a + 0.09], [s, s + 0.06]);
    COREOGRAFIA[`beneficio-${i + 1}-rotulo`] = janela('baixo', [a + 0.05, a + 0.1], [s, s + 0.07]);
}

// faces dos capítulos: nascem da folha ao entrar e voltam a ela ao sair
export const FACES_EM_FLUXO = [
    ['numero', '.chapter-number', 'baixo'],
    ['titulo', '.chapter-heading > h2', 'baixo', { pele: true }],
    ['subtitulo', '.chapter-heading > p', 'cima', { pele: true }],
    ['texto', '.chapter-with-scene > div > p:not([class])', 'cima', { pele: true }],
    ['secao', '.chapter-intro > h3, [data-catalog-list] > h3', 'baixo', { pele: true }],
    ['servico', '.service-sheet', 'alternar'],
    ['marcas', '.service-brands', 'baixo', { pele: true }],
    ['acao', '.chapter-action, .text-action, .store-primary-button', 'esquerda'],
    ['diagnostico', '.accordion-face.diagnosis', 'baixo'],
    ['etapa', '.process-face', 'alternar'],
    ['emblema', '.process-emblem', 'baixo'],
    ['vitrine', '.store-vitrine', 'baixo'],
    ['filtros', '.store-filters', 'baixo'],
    ['contagem', '.store-result-count', 'baixo', { pele: true }],
    ['produto', '.product-card', 'alternar'],
    ['paginacao', '.store-pagination', 'baixo'],
    ['nota', '.store-contact-note, .demo-note', 'cima', { pele: true }],
    ['diferencial', '.benefit-list > li', 'alternar'],
    // a cena não gira inteira: cada escultura levanta e abre pelo núcleo de facetas, guiada por esta face
    ['cena', '.chapter-with-scene .origami-scene', 'baixo', { sensor: true }],
    ['avaliacao', '.review-face', 'alternar'],
    ['controles', '.review-controls', 'baixo'],
    ['pergunta', '.faq-list > *', 'baixo'],
    ['campo', '.contact-form > *', 'baixo'],
    ['panorama-titulo', '.overview-heading', 'baixo', { pele: true }],
    ['faixa', '.overview-strip-links > li', 'alternar'],
    ['cartao', '.overview-card', 'alternar'],
    ['galeria', '.overview-gallery', 'baixo'],
    ['modelos', '.overview-models', 'baixo'],
    ['panorama-copia', '.hero-compact .hero-copy > *', 'baixo', { pele: true }],
    ['panorama-beneficio', '.hero-compact .hero-benefits > li', 'direita'],
    ['panorama-arte', '.hero-compact .hero-art', 'baixo', { sensor: true }],
    ['panorama-rotulo', '.hero-compact .hero-demo-label', 'cima', { pele: true }],
    ['rodape', '.site-footer > *', 'baixo', { pele: true }],
];

export function marcarFluxo(raiz) {
    for (const [nome, seletor, dobra, { pele = false, sensor = false } = {}] of FACES_EM_FLUXO) {
        raiz.querySelectorAll(seletor).forEach((elemento, indice) => {
            if (elemento.hasAttribute('data-face') || elemento.closest('#inicio')) return;
            const capitulo = elemento.closest('[data-chapter]')?.dataset.chapter ?? 'rodape';
            const irmaos = elemento.parentElement ? [...elemento.parentElement.children] : [];
            elemento.dataset.face = `${capitulo}-${nome}-${indice + 1}`;
            elemento.dataset.dobra =
                dobra === 'alternar'
                    ? irmaos.indexOf(elemento) % 2
                        ? 'direita'
                        : 'esquerda'
                    : dobra;
            if (pele) elemento.dataset.pele = '';
            if (sensor) elemento.dataset.sensor = '';
        });
    }
}

const ROTACAO = {
    baixo: (t) => `rotateX(${-t}deg)`,
    cima: (t) => `rotateX(${t}deg)`,
    esquerda: (t) => `rotateY(${-t}deg)`,
    direita: (t) => `rotateY(${t}deg)`,
};
const NORMAL = {
    baixo: (s, c) => [0, s, c],
    cima: (s, c) => [0, -s, c],
    esquerda: (s, c) => [-s, 0, c],
    direita: (s, c) => [s, 0, c],
};

function luzDaFace(dobra, graus) {
    const r = (graus * Math.PI) / 180;
    const [x, y, z] = NORMAL[dobra](Math.sin(r), Math.cos(r));
    const lambert = Math.max(0, x * LUZ[0] + y * LUZ[1] + z * LUZ[2]);
    return (AMBIENTE + (1 - AMBIENTE) * lambert) / REPOUSO;
}

// a folha da direita do botão abre depois que ele levantou: passa pelo perfil e assenta com a tinta para cima
function dobrarSuperficie(painel, q) {
    const giro = -180 * (1 - suave(faixa(q, 0.4, 1)));
    if (giro === 0) {
        painel.style.removeProperty('--giro');
        painel.style.filter = '';
        painel.removeAttribute('data-verso');
        return;
    }
    const r = (giro * Math.PI) / 180;
    const verso = giro < -90;
    const lado = verso ? -1 : 1;
    const lambert = Math.max(0, lado * (Math.sin(r) * LUZ[0] + Math.cos(r) * LUZ[2]));
    painel.style.setProperty('--giro', `${giro.toFixed(2)}deg`);
    painel.style.filter = `brightness(${((AMBIENTE + (1 - AMBIENTE) * lambert) / REPOUSO).toFixed(3)})`;
    painel.toggleAttribute('data-verso', verso);
}

function pivo(face, dobra) {
    const [w, h] = face.tamanho;
    const [ox, oy] = face.origem;
    if (dobra === 'baixo') return [w / 2 - ox, h - oy];
    if (dobra === 'cima') return [w / 2 - ox, -oy];
    if (dobra === 'esquerda') return [-ox, h / 2 - oy];
    return [w - ox, h / 2 - oy];
}

function topoNoDocumento(elemento) {
    let y = 0;
    for (let no = elemento; no; no = no.offsetParent) y += no.offsetTop;
    return y;
}

function esquerdaNoDocumento(elemento) {
    let x = 0;
    for (let no = elemento; no; no = no.offsetParent) x += no.offsetLeft;
    return x;
}

// RNCWEB
export function criarFaces(raiz, { heroi }) {
    const faces = [];
    const porElemento = new Map();

    function configurar(elemento) {
        const id = elemento.dataset.face;
        const tabela = COREOGRAFIA[id];
        const naHeroi = heroi.contains(elemento);
        const fixa = !naHeroi && elemento.closest('.site-header, .journey');
        if (tabela && (naHeroi || fixa)) {
            const [a, b] = tabela.fase;
            return {
                tipo: naHeroi ? 'heroi' : 'fixa',
                dobra: tabela.dobra,
                fase: tabela.fase,
                saida: tabela.saida ?? [1 - b, 1 - a],
                pele: Boolean(tabela.pele),
            };
        }
        return {
            tipo: 'fluxo',
            dobra: elemento.dataset.dobra ?? 'baixo',
            pele: elemento.hasAttribute('data-pele'),
            sensor: elemento.hasAttribute('data-sensor'),
        };
    }

    function medirFace(face) {
        const { el } = face;
        const estilo = getComputedStyle(el);
        const svg = !('offsetWidth' in el);
        let largura = el.offsetWidth;
        let altura = el.offsetHeight;
        let caixa;
        if (svg) {
            caixa = el.getBoundingClientRect();
            largura = caixa.width;
            altura = caixa.height;
        }
        face.tamanho = [largura, altura];
        face.origem = estilo.transformOrigin.split(' ').map(parseFloat);
        face.perspectiva = Math.max(640, 2.4 * Math.max(largura, altura));
        if (face.tipo === 'fluxo') {
            face.visivel = svg ? caixa.height > 0 : el.offsetParent !== null;
            face.topo = !face.visivel ? 0 : svg ? caixa.top + scrollY : topoNoDocumento(el);
            face.altura = altura;
            face.x = !face.visivel ? 0 : svg ? caixa.left + scrollX : esquerdaNoDocumento(el);
        }
    }

    function registrar(elemento) {
        if (porElemento.has(elemento)) return porElemento.get(elemento);
        const config = configurar(elemento);
        const estilo = getComputedStyle(elemento);
        const face = {
            el: elemento,
            id: elemento.dataset.face,
            ...config,
            base: estilo.transform === 'none' ? '' : estilo.transform,
            filtroBase: estilo.filter === 'none' ? '' : estilo.filter,
            pai: null,
            filhos: [],
            profundidade: 0,
            q: -1,
            dobraAtual: '',
            aberta: null,
            forcada: false,
            controle: elemento.matches(CONTROLE),
            painel: elemento.querySelector(':scope > .painel-direito'),
        };
        const acima = elemento.parentElement?.closest('[data-face]');
        if (acima) {
            face.pai = registrar(acima);
            face.pai.filhos.push(face);
            face.profundidade = face.pai.profundidade + 1;
        }
        porElemento.set(elemento, face);
        faces.push(face);
        return face;
    }

    function varrer() {
        for (const elemento of raiz.querySelectorAll('[data-face]')) registrar(elemento);
        for (let i = faces.length - 1; i >= 0; i -= 1) {
            if (faces[i].el.isConnected) continue;
            const [face] = faces.splice(i, 1);
            porElemento.delete(face.el);
            if (face.pai) face.pai.filhos = face.pai.filhos.filter((filho) => filho !== face);
        }
    }

    function medir(viewport) {
        // svg só se mede pela caixa na tela: com o pai dobrado e a folha em escala, a dobradiça mudava conforme a rolagem
        const html = document.documentElement;
        html.classList.add('medindo');
        for (const face of faces) {
            medirFace(face);
            // a transformação guardada leva a dobradiça da medida anterior: sem isso a face parada ficava com ela
            face.q = -1;
        }
        html.classList.remove('medindo');
        for (const face of faces) {
            if (face.tipo !== 'fluxo') continue;
            face.atraso =
                face.profundidade * 0.045 * viewport.altura +
                (face.x / Math.max(1, viewport.largura)) * 0.05 * viewport.altura;
        }
    }

    function qDeFluxo(face, { y, altura, cabecalho, maximo }) {
        if (!face.visivel) return [1, face.dobra];
        const banda = Math.min(0.3 * altura, Math.max(0.12 * altura, face.altura));
        const fim = Math.min(face.topo - altura + face.atraso + banda, maximo);
        const entrada = faixa(y, fim - banda, fim);
        const bandaSaida = Math.max(1, Math.min(face.altura, 0.3 * altura));
        const inicioSaida = face.topo + face.altura - cabecalho - bandaSaida;
        const saida = 1 - faixa(y, inicioSaida, inicioSaida + bandaSaida);
        return entrada <= saida ? [suave(entrada), face.dobra] : [suave(saida), 'cima'];
    }

    // a cena só vale vista: abre com o centro dela entre 85% e 45% da altura da tela,
    // senão as esculturas abriam ainda escondidas abaixo da dobra
    function qDeSensor(face, { y, altura, cabecalho, maximo }) {
        if (!face.visivel) return 1;
        const centro = face.topo + face.altura / 2;
        const fim = Math.min(centro - altura * 0.45, maximo);
        const entrada = faixa(y, Math.min(centro - altura * 0.85, fim - 1), fim);
        const bandaSaida = Math.max(1, Math.min(face.altura, 0.3 * altura));
        const inicioSaida = face.topo + face.altura - cabecalho - bandaSaida;
        const saida = 1 - faixa(y, inicioSaida, inicioSaida + bandaSaida);
        return suave(Math.min(entrada, saida));
    }

    function aplicar(face, q, dobra) {
        // igualdade exata: com tolerância a pose passava a depender do caminho da rolagem
        if (q === face.q && dobra === face.dobraAtual) return;
        face.q = q;
        face.dobraAtual = dobra;
        if (face.painel) dobrarSuperficie(face.painel, q);
        if (face.sensor) return;
        const estilo = face.el.style;
        if (q >= 1) {
            estilo.transform = '';
            estilo.opacity = '';
            estilo.filter = '';
            if (face.pele) estilo.backgroundColor = '';
            face.el.removeAttribute('data-dobrando');
            return;
        }
        const graus = FECHADA * (1 - q);
        const [px, py] = pivo(face, dobra);
        estilo.transform = `${face.base} translate(${px}px, ${py}px) perspective(${face.perspectiva}px) ${ROTACAO[dobra](graus.toFixed(3))} translate(${-px}px, ${-py}px)`;
        estilo.opacity = q <= 0 ? '0' : '';
        estilo.filter =
            q > 0 ? `${face.filtroBase} brightness(${luzDaFace(dobra, graus).toFixed(3)})` : '';
        if (face.pele) {
            const cobertura = Math.min(100, (graus / 12) * 100);
            estilo.backgroundColor =
                q > 0
                    ? `color-mix(in srgb, var(--paper-front) ${cobertura.toFixed(1)}%, transparent)`
                    : '';
        }
        face.el.setAttribute('data-dobrando', '');
    }

    function pintar(estado) {
        for (const face of faces) {
            let q;
            let dobra = face.dobra;
            if (estado.reduzido || face.forcada) q = 1;
            else if (face.tipo === 'heroi') {
                q =
                    estado.uSaida > 0
                        ? 1 - suave(faixa(estado.uSaida, ...face.saida))
                        : suave(faixa(estado.uForma, ...face.fase));
            } else if (face.tipo === 'fixa') q = suave(faixa(estado.uForma, ...face.fase));
            else if (face.sensor) q = qDeSensor(face, estado);
            else [q, dobra] = qDeFluxo(face, estado);
            aplicar(face, q, dobra);
        }
        for (let i = faces.length - 1; i >= 0; i -= 1) {
            const face = faces[i];
            // um controle só aceita toque com todas as partes formadas; um contêiner, assim que ele mesmo forma
            const aberta =
                face.q >= 1 && (!face.controle || face.filhos.every((filho) => filho.aberta));
            if (aberta === face.aberta) continue;
            face.aberta = aberta;
            face.el.toggleAttribute('data-aberta', aberta);
        }
    }

    function cadeia(elemento) {
        const lista = [];
        for (let no = elemento?.closest('[data-face]'); no;) {
            const face = porElemento.get(no);
            if (!face) break;
            lista.push(face);
            no = no.parentElement?.closest('[data-face]');
        }
        return lista;
    }

    varrer();
    return { faces, varrer, medir, pintar, cadeia, topoNoDocumento };
}
