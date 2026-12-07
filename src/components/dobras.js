import { faixa, suave } from '../animations/timeline.js';
import { brilho, criarSanfona } from './paineis.js';

const CONTROLE = 'a, button, summary, [role="button"]';
// o motor só assenta a folha da hero em u = 0,16: antes disso as faces estão dobradas dentro dela
const FOLHA_PRONTA = 0.16;
export const NOSSO = '[data-dobra-clone], dobra-verso, dobra-sombra';

const janela = (dobra, fase, saida, extra = {}) => ({ dobra, fase, saida, ...extra });

// coreografia da hero em u local: [início, fim] da formação e da desmontagem
export const COREOGRAFIA = {
    cabecalho: janela('baixo', [0.17, 0.25]),
    marca: janela('esquerda', [0.15, 0.22]),
    'marca-logo': janela('baixo', [0.17, 0.24]),
    'marca-nome': janela('esquerda', [0.19, 0.25], null, { pele: true }),
    'cabecalho-cta': janela('direita', [0.18, 0.24]),
    'cabecalho-cta-icone': janela('baixo', [0.21, 0.26]),
    'cabecalho-cta-rotulo': janela('baixo', [0.22, 0.27]),
    menu: janela('baixo', [0.2, 0.27]),
    regua: janela('esquerda', [0.18, 0.26]),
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
    ['rodape', '.site-footer > *', 'baixo', { pele: true }],
];

export function marcarFluxo(raiz) {
    for (const [nome, seletor, dobra, { pele = false, sensor = false } = {}] of FACES_EM_FLUXO) {
        raiz.querySelectorAll(seletor).forEach((elemento, indice) => {
            if (
                elemento.hasAttribute('data-face') ||
                elemento.closest('#inicio') ||
                elemento.closest('[data-dobra-clone]')
            )
                return;
            const capitulo = elemento.closest('[data-chapter]')?.dataset.chapter ?? 'rodape';
            const irmaos = elemento.parentElement
                ? [...elemento.parentElement.children].filter((irmao) => !irmao.matches(NOSSO))
                : [];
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

// ícone e rótulo de controle são abas presas por baixo do papel: giram de trás para a frente,
// e enquanto o verso encara a tela o próprio papel as esconde (backface), sem truque de opacidade
const ATRAS = {
    baixo: (t) => `rotateX(${t}deg)`,
    cima: (t) => `rotateX(${-t}deg)`,
    esquerda: (t) => `rotateY(${t}deg)`,
    direita: (t) => `rotateY(${-t}deg)`,
};
const NORMAL = {
    baixo: (s, c) => [0, -s, c],
    cima: (s, c) => [0, s, c],
    esquerda: (s, c) => [s, 0, c],
    direita: (s, c) => [-s, 0, c],
};

function luzDaAba(dobra, graus) {
    const r = (graus * Math.PI) / 180;
    return brilho(...NORMAL[dobra](Math.sin(r), Math.cos(r)));
}

// o botão é a própria embalagem: fechado, a folha da direita deita sobre a esquerda com o verso para cima
function dobrarSuperficie(painel, q) {
    const giro = -180 * (1 - suave(q));
    if (giro === 0) {
        painel.style.removeProperty('--giro');
        painel.style.filter = '';
        painel.removeAttribute('data-verso');
        return;
    }
    const r = (giro * Math.PI) / 180;
    const verso = giro < -90;
    const lado = verso ? -1 : 1;
    painel.style.setProperty('--giro', `${giro.toFixed(2)}deg`);
    painel.style.filter = `brightness(${brilho(lado * Math.sin(r), 0, lado * Math.cos(r)).toFixed(3)})`;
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

const deslocar = ([a, b], d) => {
    const fim = Math.min(1, Math.max(0.02, b + d));
    const inicio = Math.min(Math.max(0, a + d), fim - 0.02);
    return [inicio, fim];
};

function transparente(cor) {
    return cor === 'transparent' || /\/\s*0\)$|,\s*0\)$/.test(cor);
}

// RNCWEB
export function criarFaces(raiz, { heroi }) {
    const faces = [];
    const porElemento = new Map();
    let chave = '';

    function configurar(elemento) {
        const id = elemento.dataset.face;
        const tabela = COREOGRAFIA[id];
        const naHeroi = heroi.contains(elemento);
        const fixa = !naHeroi && elemento.closest('.site-header, .journey');
        const svg = !(elemento instanceof HTMLElement);
        const painel = elemento.querySelector(':scope > .painel-direito');
        // papel que pertence a um controle vira aba do controle; o resto dobra em painéis
        const modelo = painel
            ? 'botao'
            : svg || elemento.parentElement?.closest(CONTROLE)
              ? 'aba'
              : 'sanfona';
        if (tabela && (naHeroi || fixa)) {
            const [a, b] = tabela.fase;
            return {
                tipo: naHeroi ? 'heroi' : 'fixa',
                dobra: tabela.dobra,
                fase: tabela.fase,
                saida: tabela.saida ?? [1 - b, 1 - a],
                pele: Boolean(tabela.pele),
                modelo,
                painel,
            };
        }
        return {
            tipo: 'fluxo',
            dobra: elemento.dataset.dobra ?? 'baixo',
            pele: elemento.hasAttribute('data-pele'),
            sensor: elemento.hasAttribute('data-sensor'),
            modelo,
            painel,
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
        face.sanfona?.medir();
    }

    function registrar(elemento) {
        if (porElemento.has(elemento)) return porElemento.get(elemento);
        const config = configurar(elemento);
        const estilo = getComputedStyle(elemento);
        const antes = getComputedStyle(elemento, '::before');
        const face = {
            el: elemento,
            id: elemento.dataset.face,
            ...config,
            base: estilo.transform === 'none' ? '' : estilo.transform,
            filtroBase: estilo.filter === 'none' ? '' : estilo.filter,
            // texto solto na página vira tira de papel enquanto dobra; cartão já tem o próprio papel
            peleAuto:
                ['none', 'normal'].includes(antes.content) &&
                transparente(estilo.backgroundColor) &&
                estilo.backgroundImage === 'none',
            pai: null,
            filhos: [],
            profundidade: 0,
            q: -1,
            dobraAtual: '',
            presente: true,
            aberta: null,
            forcada: false,
            encadeada: false,
            controle: elemento.matches(CONTROLE),
        };
        if (face.modelo === 'sanfona') face.sanfona = criarSanfona(face);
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

    // filha não se mexe com a mãe dobrando: os painéis da mãe levam a filha impressa, parada.
    // Então a janela da filha começa quando a da mãe termina e a desmontagem fecha a filha antes.
    function encadear() {
        for (const face of faces) {
            if (face.encadeada || face.tipo === 'fluxo') continue;
            face.encadeada = true;
            const filhos = face.filhos.filter((filho) => filho.tipo === face.tipo);
            if (!filhos.length) continue;
            const atraso = Math.max(0, face.fase[1] - Math.min(...filhos.map((f) => f.fase[0])));
            const adianto =
                face.tipo === 'heroi'
                    ? Math.max(0, Math.max(...filhos.map((f) => f.saida[1])) - face.saida[0])
                    : 0;
            for (const filho of filhos) {
                filho.fase = deslocar(filho.fase, atraso);
                filho.saida = deslocar(filho.saida, -adianto);
            }
        }
    }

    function varrer() {
        for (const elemento of raiz.querySelectorAll('[data-face]')) registrar(elemento);
        for (let i = faces.length - 1; i >= 0; i -= 1) {
            if (faces[i].el.isConnected) continue;
            const [face] = faces.splice(i, 1);
            face.sanfona?.desmontar();
            porElemento.delete(face.el);
            if (face.pai) face.pai.filhos = face.pai.filhos.filter((filho) => filho !== face);
        }
        encadear();
        chave = '';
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
        chave = '';
    }

    // janelas do fluxo em pixels de rolagem; a filha entra depois da mãe assentar e sai antes dela fechar,
    // e perto do fim da página a mãe cede parte da janela para a filha caber antes do máximo
    function calcularJanelas({ altura, cabecalho, maximo }) {
        for (const face of faces) {
            if (face.tipo !== 'fluxo' || !face.visivel) continue;
            const banda = Math.min(0.3 * altura, Math.max(0.12 * altura, face.altura));
            let fim = Math.min(face.topo - altura + face.atraso + banda, maximo);
            let inicio = fim - banda;
            const bandaSaida = Math.max(1, Math.min(face.altura, 0.3 * altura));
            let saida = face.topo + face.altura - cabecalho - bandaSaida;
            const mae = face.pai?.tipo === 'fluxo' && face.pai.visivel ? face.pai : null;
            if (mae && inicio < mae.entrada[1]) {
                inicio = mae.entrada[1];
                fim = Math.min(maximo, Math.max(fim, inicio + banda));
                if (fim - inicio < banda * 0.4) {
                    mae.entrada[1] = Math.min(
                        mae.entrada[1],
                        mae.entrada[0] + (fim - mae.entrada[0]) * 0.62,
                    );
                    inicio = mae.entrada[1];
                }
                inicio = Math.min(inicio, fim - 1);
            }
            if (mae) saida = Math.min(saida, mae.saida[0] - bandaSaida);
            face.entrada = [inicio, fim];
            face.saida = [saida, saida + bandaSaida];
        }
    }

    function qDeFluxo(face, { y }) {
        if (!face.visivel) return [1, face.dobra];
        const entrada = faixa(y, ...face.entrada);
        const saida = 1 - faixa(y, ...face.saida);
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

    function dobrarAba(face, q, dobra) {
        const estilo = face.el.style;
        if (q >= 1) {
            estilo.transform = '';
            estilo.filter = '';
            estilo.backfaceVisibility = '';
            if (face.pele) estilo.backgroundColor = '';
            return;
        }
        const graus = 180 * (1 - q);
        const [px, py] = pivo(face, dobra);
        estilo.backfaceVisibility = 'hidden';
        estilo.transform = `${face.base} translate(${px}px, ${py}px) perspective(${face.perspectiva}px) ${ATRAS[dobra](graus.toFixed(3))} translate(${-px}px, ${-py}px)`;
        estilo.filter =
            graus < 90
                ? `${face.filtroBase} brightness(${luzDaAba(dobra, graus).toFixed(3)})`.trim()
                : '';
        if (face.pele) {
            const cobertura = Math.min(100, (graus / 12) * 100);
            estilo.backgroundColor = `color-mix(in srgb, var(--paper-front) ${cobertura.toFixed(1)}%, transparent)`;
        }
    }

    function aplicar(face, q, dobra, presente) {
        // igualdade exata: com tolerância a pose passava a depender do caminho da rolagem
        if (q === face.q && dobra === face.dobraAtual && presente === face.presente) return;
        face.q = q;
        face.dobraAtual = dobra;
        face.presente = presente;
        face.el.toggleAttribute('data-fechada', q <= 0);
        if (face.sensor) return;
        face.el.toggleAttribute('data-dobrando', q < 1);
        if (face.sanfona?.pintar(q, presente)) return;
        if (face.modelo === 'botao') dobrarSuperficie(face.painel, q);
        else dobrarAba(face, q, dobra);
        // fora da folha (antes de ela assentar) a face ainda está dentro do papel dobrado
        face.el.style.clipPath = presente || q >= 1 ? '' : 'inset(50%)';
    }

    function pintar(estado) {
        const novaChave = `${estado.altura}|${estado.cabecalho}|${estado.maximo}`;
        if (novaChave !== chave) {
            chave = novaChave;
            calcularJanelas(estado);
        }
        const pronta = estado.uForma >= FOLHA_PRONTA;
        for (const face of faces) {
            let q;
            let dobra = face.dobra;
            let presente = true;
            if (estado.reduzido || face.forcada) q = 1;
            else if (face.tipo === 'heroi') {
                q =
                    estado.uSaida > 0
                        ? 1 - suave(faixa(estado.uSaida, ...face.saida))
                        : suave(faixa(estado.uForma, ...face.fase));
                presente = pronta;
            } else if (face.tipo === 'fixa') {
                q = suave(faixa(estado.uForma, ...face.fase));
                presente = pronta;
            } else if (face.sensor) q = qDeSensor(face, estado);
            else [q, dobra] = qDeFluxo(face, estado);
            aplicar(face, q, dobra, presente || q >= 1);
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
