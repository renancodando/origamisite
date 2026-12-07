// RNCWEB | Percepção e rotas do grou
import { limitar } from './voo.js';

const TEXTO =
    'h1, h2, h3, h4, p, label, blockquote, address, .chapter-number, .hero-demo-label, .overview-models span, .overview-models strong, .hero-benefits li';
const CONTROLES = 'a, button, input, select, textarea, summary, [role=button]';
const APOIOS =
    '.service-sheet, .process-face, .benefit-list > li, .product-card, .origami-scene, .scene-facade, .overview-heading, .overview-cards, .overview-strip';
const MARCOS = [
    // Pontos de contato sobre duas flores, as pontas das montanhas e a borda da base.
    [126, 46],
    [223, 139],
    [569, 286],
    [1035, 284],
    [1299, 277],
];

function aberto(elemento) {
    return !elemento.closest(
        '[hidden], [inert], [aria-hidden=true], [data-face]:not([data-aberta])',
    );
}

function area(rect, borda = 0) {
    return {
        l: rect.left - borda,
        r: rect.right + borda,
        t: rect.top - borda,
        b: rect.bottom + borda,
    };
}

function dentro(x, y, r, raio = 0) {
    return x > r.l - raio && x < r.r + raio && y > r.t - raio && y < r.b + raio;
}

function linhaLivre(a, b, espaco, raio, compacta) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (raio * 0.51 + 5)));
    for (let i = 1; i <= passos; i += 1) {
        const t = i / passos;
        const x = a.x + dx * t;
        const y = a.y + dy * t;
        if (espaco.some((r) => dentro(x, y, r, compacta ? raio * 0.47 : raio * 0.73))) return false;
    }
    return true;
}

function criarGrade() {
    const menor = new Float32Array(36 * 28);
    const anterior = new Int16Array(menor.length);
    const vistos = new Uint8Array(menor.length);
    const bloqueados = new Uint8Array(menor.length);
    const abertos = [];
    let c = 1;
    let l = 1;
    let dx = 1;
    let dy = 1;
    let cima = 0;
    let peso = 0;
    let caixas = [];
    const x = (i) => ((i % c) + 0.5) * dx;
    const y = (i) => cima + (Math.floor(i / c) + 0.5) * dy;
    const indice = (p) =>
        limitar(Math.floor(p.x / dx), 0, c - 1) +
        limitar(Math.floor((p.y - cima) / dy), 0, l - 1) * c;

    function reconstruir(ambiente, regioes) {
        caixas = regioes;
        cima = ambiente.topo + ambiente.raio * 0.5;
        peso = ambiente.raio;
        c = limitar(Math.ceil(ambiente.largura / 39), 9, 36);
        l = limitar(Math.ceil((ambiente.altura - cima) / 39), 7, 28);
        dx = ambiente.largura / c;
        dy = Math.max(1, (ambiente.altura - cima - 9) / l);
        for (let i = 0; i < c * l; i += 1) {
            const px = x(i);
            const py = y(i);
            bloqueados[i] = Number(
                px < peso * 0.63 ||
                    px > ambiente.largura - peso * 0.63 ||
                    caixas.some((rect) => dentro(px, py, rect, peso * 0.62)),
            );
        }
    }

    function livre(i) {
        return !bloqueados[i];
    }

    function proximo(p, limite = 5) {
        const ideal = indice(p);
        if (livre(ideal)) return ideal;
        let menorDist = Infinity;
        let perto = -1;
        for (let i = 0; i < c * l; i += 1) {
            if (!livre(i)) continue;
            const dist = Math.hypot(x(i) - p.x, y(i) - p.y);
            if (dist < menorDist && dist <= limite * Math.max(dx, dy)) {
                menorDist = dist;
                perto = i;
            }
        }
        return perto;
    }

    function rota(origem, destino) {
        if (linhaLivre(origem, destino, caixas, peso, true)) return [destino];
        const a = proximo(origem);
        const b = proximo(destino, 3);
        if (a < 0 || b < 0) return null;
        menor.fill(Infinity);
        anterior.fill(-1);
        vistos.fill(0);
        abertos.length = 0;
        menor[a] = 0;
        abertos.push(a);
        const tx = x(b);
        const ty = y(b);
        let etapas = 0;
        while (abertos.length && etapas < menor.length) {
            etapas += 1;
            let melhor = 0;
            let valor = Infinity;
            for (let i = 0; i < abertos.length; i += 1) {
                const id = abertos[i];
                const nota = menor[id] + Math.hypot(x(id) - tx, y(id) - ty);
                if (nota < valor) {
                    valor = nota;
                    melhor = i;
                }
            }
            const atual = abertos[melhor];
            abertos[melhor] = abertos.at(-1);
            abertos.pop();
            if (vistos[atual]) continue;
            vistos[atual] = 1;
            if (atual === b) {
                const caminho = [destino];
                for (let p = b; p !== a && p >= 0; p = anterior[p])
                    caminho.push({ x: x(p), y: y(p) });
                caminho.reverse();
                const suavizado = [];
                let ultimo = origem;
                while (caminho.length) {
                    let salto = caminho.length - 1;
                    while (salto > 0 && !linhaLivre(ultimo, caminho[salto], caixas, peso, true))
                        salto -= 1;
                    ultimo = caminho[salto];
                    suavizado.push(ultimo);
                    caminho.splice(0, salto + 1);
                }
                return suavizado;
            }
            const px = atual % c;
            const py = Math.floor(atual / c);
            for (let oy = -1; oy <= 1; oy += 1)
                for (let ox = -1; ox <= 1; ox += 1) {
                    const nx = px + ox;
                    const ny = py + oy;
                    if (nx < 0 || nx >= c || ny < 0 || ny >= l) continue;
                    const id = ny * c + nx;
                    if (
                        !livre(id) ||
                        vistos[id] ||
                        (ox && oy && (!livre(atual + ox) || !livre(atual + oy * c)))
                    )
                        continue;
                    const nova = menor[atual] + Math.hypot(ox * dx, oy * dy);
                    if (nova >= menor[id]) continue;
                    menor[id] = nova;
                    anterior[id] = atual;
                    abertos.push(id);
                }
        }
        return null;
    }

    return { reconstruir, rota, x, y, livre, total: () => c * l };
}

export function criarAmbiente(raiz, recorte) {
    const grade = criarGrade();
    const intervalo = document.createRange();
    const apoioPorId = new Map();
    const elementos = new WeakMap();
    let serial = 0;
    let importantes = [];
    let proximos = [];
    let apoios = [];
    let limites = [];
    let secoes = [];
    let caixas = [];
    let protecao = [];
    let assinatura = '';

    const ambiente = {
        largura: 1,
        altura: 1,
        topo: 0,
        raio: 20,
        tamanho: 50,
        revisao: 0,
        alvos: [],
        pousos: [],
        origem: null,
        apoio: (id) => apoioPorId.get(id),
        rota: grade.rota,
        evitar(x, y, vx, vy, saida, voltar) {
            const margem = ambiente.raio;
            const antecipadoX = x + vx * 0.23;
            const antecipadoY = y + vy * 0.23;
            const forcar = (d) => limitar(d / margem, 0, 2) * 530;
            let fx = forcar(margem - antecipadoX) - forcar(antecipadoX - ambiente.largura + margem);
            let fy =
                forcar(ambiente.topo + margem - antecipadoY) -
                forcar(antecipadoY - ambiente.altura + margem);
            saida.id = null;
            for (const r of caixas) {
                if (!dentro(antecipadoX, antecipadoY, r, margem * 0.76)) continue;
                if (voltar && dentro(voltar.x, voltar.y, r, margem * 0.76)) continue;
                const cx = limitar(antecipadoX, r.l, r.r);
                const cy = limitar(antecipadoY, r.t, r.b);
                let dx = antecipadoX - cx;
                let dy = antecipadoY - cy;
                let d = Math.hypot(dx, dy);
                if (d < 0.05) {
                    const lados = [
                        antecipadoX - r.l,
                        r.r - antecipadoX,
                        antecipadoY - r.t,
                        r.b - antecipadoY,
                    ];
                    const lado = lados.indexOf(Math.min(...lados));
                    dx = lado === 0 ? -1 : lado === 1 ? 1 : 0;
                    dy = lado === 2 ? -1 : lado === 3 ? 1 : 0;
                    d = 1;
                }
                const empurrao = forcar(margem - d);
                fx += (dx / d) * empurrao;
                fy += (dy / d) * empurrao;
                saida.id = r.id;
            }
            saida.x = limitar(fx, -690, 690);
            saida.y = limitar(fy, -690, 690);
        },
    };

    function medir({ cabecalho, viewport, capitulos }) {
        ambiente.largura = viewport.largura;
        ambiente.altura = viewport.altura;
        ambiente.topo = cabecalho;
        ambiente.tamanho = limitar(Math.min(ambiente.largura, ambiente.altura) * 0.112, 36, 100);
        ambiente.raio = ambiente.tamanho * 0.48;
        limites = [...raiz.querySelectorAll('.site-header, .site-menu, .journey')];
        secoes = (capitulos ?? []).map((capitulo) => ({
            raiz: capitulo,
            id: capitulo.dataset.chapter,
            texto: [...capitulo.querySelectorAll(TEXTO)],
            interativos: [...capitulo.querySelectorAll(CONTROLES)],
            apoios: [...capitulo.querySelectorAll(APOIOS)],
        }));
        assinatura = '';
    }

    function adicionarCaixa(elemento, rect, margem, lista) {
        if (
            rect.width < 3 ||
            rect.height < 3 ||
            rect.bottom < ambiente.topo - 25 ||
            rect.top > ambiente.altura + 25 ||
            rect.right < 0 ||
            rect.left > ambiente.largura
        )
            return;
        if (!elementos.has(elemento)) elementos.set(elemento, ++serial);
        const c = area(rect, margem);
        c.id = elementos.get(elemento);
        lista.push(c);
    }

    function pontoSeguro(p, folga = 0.63) {
        const r = ambiente.raio * folga;
        return (
            p.x > r &&
            p.x < ambiente.largura - r &&
            p.y > ambiente.topo + r &&
            p.y < ambiente.altura - r &&
            !caixas.some((rect) => dentro(p.x, p.y, rect, r))
        );
    }

    function quadro() {
        importantes = [];
        proximos = [];
        apoios = [];
        for (const limite of limites) {
            if (!limite.hidden)
                adicionarCaixa(limite, limite.getBoundingClientRect(), 3, importantes);
        }
        for (const secao of secoes) {
            const cap = secao.raiz.getBoundingClientRect();
            if (cap.bottom < ambiente.topo || cap.top > ambiente.altura) continue;
            for (const no of secao.texto) {
                if (!aberto(no)) continue;
                intervalo.selectNodeContents(no);
                const faixa = intervalo.getBoundingClientRect();
                adicionarCaixa(no, faixa, 5, importantes);
            }
            for (const no of secao.interativos)
                if (aberto(no)) adicionarCaixa(no, no.getBoundingClientRect(), 4, importantes);
            for (const no of secao.apoios) {
                const rect = no.getBoundingClientRect();
                if (
                    rect.width < 16 ||
                    rect.height < 8 ||
                    rect.bottom < ambiente.topo ||
                    rect.top >= ambiente.altura
                )
                    continue;
                const osso = no.closest('[data-face]');
                if (osso && !osso.hasAttribute('data-aberta')) {
                    adicionarCaixa(no, rect, 1, proximos);
                    continue;
                }
                if (!elementos.has(no)) elementos.set(no, ++serial);
                for (const percentual of [0.21, 0.74]) {
                    apoios.push({
                        id: `${secao.id}-${elementos.get(no)}-${percentual}`,
                        x: rect.left + rect.width * percentual,
                        y: rect.top - ambiente.raio * 0.59,
                        superficie: rect.top,
                        rumo: percentual < 0.5 ? 0 : Math.PI,
                        apoio: true,
                        interesse: 0.28,
                    });
                }
            }
            if (secao.id === 'inicio' || secao.id === 'transformacao') {
                const svg = secao.raiz.querySelector('.hero-art svg');
                const matriz = svg?.getScreenCTM();
                if (matriz && (secao.id === 'inicio' || aberto(svg.parentElement.parentElement))) {
                    for (const [i, [x, y]] of MARCOS.entries()) {
                        const superficie = matriz.b * x + matriz.d * y + matriz.f;
                        apoios.push({
                            id: `${secao.id}-papel-${i}`,
                            x: matriz.a * x + matriz.c * y + matriz.e,
                            y: superficie - ambiente.raio * 0.58,
                            superficie,
                            apoio: true,
                            rumo: i % 2 ? Math.PI : 0,
                            interesse: 0.7,
                        });
                    }
                }
            }
        }
        caixas = [...importantes, ...proximos];
        protecao = importantes;
        const r = ambiente.raio;
        const atual = caixas
            .map((c) =>
                [
                    c.id,
                    Math.round(c.l / 8),
                    Math.round(c.t / 8),
                    Math.round(c.r / 8),
                    Math.round(c.b / 8),
                ].join(','),
            )
            .join('|');
        if (atual !== assinatura) {
            assinatura = atual;
            ambiente.revisao += 1;
            grade.reconstruir(ambiente, caixas);
            ambiente.alvos = [];
            for (let i = 0; i < grade.total(); i += 1) {
                if (i % 3 !== 0 || !grade.livre(i)) continue;
                ambiente.alvos.push({
                    id: `ar-${i}`,
                    x: grade.x(i),
                    y: grade.y(i),
                    interesse: 0.18,
                });
            }
        }
        ambiente.pousos = [];
        apoioPorId.clear();
        if (ambiente.origem && pontoSeguro(ambiente.origem, 0.44)) apoios.unshift(ambiente.origem);
        for (const apoio of apoios) {
            if (!pontoSeguro(apoio, 0.49)) continue;
            if (
                ambiente.pousos.some(
                    (outro) => Math.hypot(outro.x - apoio.x, outro.y - apoio.y) < r * 1.35,
                )
            )
                continue;
            ambiente.pousos.push(apoio);
            apoioPorId.set(apoio.id, apoio);
        }
        if (recorte)
            recorte.setAttribute(
                'd',
                espacoVisivel(protecao, ambiente.largura, ambiente.altura, ambiente.topo),
            );
    }

    return { ambiente, medir, quadro };
}

// Decompõe as regiões livres em faixas disjuntas. A união não deixa aberturas entre máscaras sobrepostas.
export function espacoVisivel(caixas, largura, altura, topo) {
    const cortes = [
        ...new Set([
            topo,
            altura,
            ...caixas.flatMap((c) => [
                limitar(Math.floor(c.t), topo, altura),
                limitar(Math.ceil(c.b), topo, altura),
            ]),
        ]),
    ].sort((a, b) => a - b);
    const caminho = [];
    for (let i = 1; i < cortes.length; i += 1) {
        const t = cortes[i - 1],
            b = cortes[i];
        const ativos = caixas.filter((c) => c.t < b && c.b > t).sort((a, b) => a.l - b.l);
        let x = 0;
        for (const c of ativos) {
            const inicio = limitar(Math.floor(c.l), 0, largura);
            if (inicio > x) caminho.push(`M${x},${t}H${inicio}V${b}H${x}Z`);
            x = Math.max(x, limitar(Math.ceil(c.r), 0, largura));
        }
        if (x < largura) caminho.push(`M${x},${t}H${largura}V${b}H${x}Z`);
    }
    return caminho.join('');
}
