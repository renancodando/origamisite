import { expect, test } from '@playwright/test';
import { TRILHO_DA_HEROI } from '../../src/animations/timeline.js';
import { openSite, scrollTo } from './support.js';

const { formacao: FORMACAO, leitura: LEITURA } = TRILHO_DA_HEROI;
const ARVORE = /^(arvore|galho|raminho)-/;
const TELEFONE = /^(telefone|tela)-/;

async function medirTrilho(page) {
    await scrollTo(page, 0);
    return page.evaluate(() => {
        const topo = (elemento) => {
            let y = 0;
            for (let no = elemento; no; no = no.offsetParent) y += no.offsetTop;
            return y;
        };
        const cabecalho = document.querySelector('.site-header').offsetHeight;
        const heroi = document.querySelector('#inicio');
        const maximo = Math.max(0, document.documentElement.scrollHeight - innerHeight);
        return {
            y0: Math.max(0, topo(heroi) - cabecalho),
            trecho: Math.max(1, heroi.offsetHeight - heroi.querySelector('.hero-pin').offsetHeight),
            maximo,
            capitulos: [...document.querySelectorAll('main > [data-chapter]')]
                .filter((capitulo) => capitulo.id !== 'inicio')
                .map((capitulo) => ({
                    id: capitulo.dataset.chapter,
                    y: Math.max(0, Math.min(maximo, Math.round(topo(capitulo) - cabecalho))),
                })),
        };
    });
}

// u da formação ou da desmontagem em pixels de rolagem; o +1 garante u = 1 depois do arredondamento
const naFormacao = ({ y0, trecho }, u) => Math.round(y0 + trecho * FORMACAO * u) + (u >= 1 ? 1 : 0);
const naSaida = ({ y0, trecho }, u) =>
    Math.round(y0 + trecho * (FORMACAO + LEITURA + (1 - FORMACAO - LEITURA) * u));

async function lerHeroi(page) {
    return page.evaluate(() => {
        const estado = (elemento, fechada) =>
            elemento.hasAttribute('data-aberta') ? 'aberta' : fechada ? 'fechada' : 'dobrando';
        const partes = [...document.querySelectorAll('#inicio [data-parte]')];
        const faces = document.querySelectorAll(
            ':is(.site-header, .journey)[data-face], :is(.site-header, .journey, #inicio) [data-face]',
        );
        const passaro = document.querySelector('svg.passaro');
        const ossos = [...(passaro?.querySelectorAll('polygon, circle') ?? [])];
        return {
            folhas: partes.filter(
                (parte) =>
                    /^folha-\d+$/.test(parte.dataset.parte) && parte.hasAttribute('data-visivel'),
            ).length,
            partes: Object.fromEntries(
                partes.map((parte) => [
                    parte.dataset.parte,
                    estado(parte, !parte.hasAttribute('data-visivel')),
                ]),
            ),
            faces: Object.fromEntries(
                [...faces].map((face) => [
                    face.dataset.face,
                    estado(face, face.style.opacity === '0'),
                ]),
            ),
            passaro: {
                etapa: passaro?.dataset.etapa,
                ancora: passaro?.dataset.ancora,
                visiveis: ossos.filter((osso) => osso.getAttribute('visibility') !== 'hidden')
                    .length,
                total: ossos.length,
            },
        };
    });
}

const doGrupo = (partes, grupo) => Object.entries(partes).filter(([id]) => grupo.test(id));

// tudo o que a rolagem escreve no DOM; o pássaro entra pela caixa efetiva porque pousado ele só translada
async function retrato(page) {
    return page.evaluate(() => {
        const passaro = document.querySelector('svg.passaro');
        let caixa = null;
        for (const forma of passaro?.querySelectorAll('polygon, circle') ?? []) {
            if (forma.getAttribute('visibility') === 'hidden') continue;
            const r = forma.getBoundingClientRect();
            if (!r.width && !r.height) continue;
            caixa = caixa
                ? [
                      Math.min(caixa[0], r.left),
                      Math.min(caixa[1], r.top),
                      Math.max(caixa[2], r.right),
                      Math.max(caixa[3], r.bottom),
                  ]
                : [r.left, r.top, r.right, r.bottom];
        }
        const { from, to, pose, progress } = document.querySelector('.paper-stage').dataset;
        return {
            palco: [from, to, pose, progress].join('|'),
            folha: document.querySelector('.folha').style.transform,
            faces: [...document.querySelectorAll('[data-face]')].map((face) =>
                [
                    face.dataset.face,
                    face.style.transform,
                    face.style.opacity,
                    face.style.filter,
                    face.hasAttribute('data-aberta'),
                ].join('|'),
            ),
            partes: [...document.querySelectorAll('[data-parte]')].map((parte) =>
                [
                    parte.dataset.parte,
                    parte.getAttribute('transform'),
                    parte.getAttribute('visibility'),
                ].join('|'),
            ),
            passaro: { etapa: passaro?.dataset.etapa, ancora: passaro?.dataset.ancora, caixa },
        };
    });
}

async function pixelsDiferentes(page, primeira, segunda) {
    return page.evaluate(
        async ([a, b]) => {
            const abrir = async (base64) =>
                createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
            const [x, y] = await Promise.all([abrir(a), abrir(b)]);
            const tela = new OffscreenCanvas(x.width, x.height);
            const contexto = tela.getContext('2d', { willReadFrequently: true });
            const ler = (imagem) => {
                contexto.clearRect(0, 0, x.width, x.height);
                contexto.drawImage(imagem, 0, 0);
                return contexto.getImageData(0, 0, x.width, x.height).data;
            };
            const [p, q] = [ler(x), ler(y)];
            let diferentes = 0;
            for (let i = 0; i < p.length; i += 4) {
                const delta = Math.max(
                    Math.abs(p[i] - q[i]),
                    Math.abs(p[i + 1] - q[i + 1]),
                    Math.abs(p[i + 2] - q[i + 2]),
                );
                if (delta > 16) diferentes += 1;
            }
            return diferentes;
        },
        [primeira.toString('base64'), segunda.toString('base64')],
    );
}

test('A01–A04: abre só com a folha branca, sem relógio, e o primeiro pixel de rolagem já dobra', async ({
    page,
}) => {
    await openSite(page);
    const trilho = await medirTrilho(page);
    expect(trilho.y0).toBeLessThanOrEqual(1);

    const inicial = await lerHeroi(page);
    expect(Object.entries(inicial.faces).filter(([, estado]) => estado !== 'fechada')).toEqual([]);
    expect(Object.values(inicial.partes).every((estado) => estado === 'fechada')).toBe(true);
    expect(inicial.passaro.total).toBeGreaterThan(0);
    expect(inicial.passaro.visiveis).toBe(0);

    const palco = await page.evaluate(() => {
        const { x, y, width, height } = document.querySelector('.folha').getBoundingClientRect();
        const fundo = getComputedStyle(document.documentElement).backgroundColor;
        return { x, y, width, height, largura: innerWidth, altura: innerHeight, fundo };
    });
    expect(Math.abs(palco.x + palco.width / 2 - palco.largura / 2)).toBeLessThanOrEqual(2);
    expect(palco.y).toBeGreaterThanOrEqual(0);
    expect(palco.y + palco.height).toBeLessThanOrEqual(palco.altura);
    expect(palco.width).toBeLessThan(palco.largura);
    expect(Math.min(...palco.fundo.match(/\d+/g).slice(0, 3).map(Number))).toBeGreaterThan(200);

    // nada muda sozinho, nem quando o motor WebGL chega; a borda da folha pode variar uns níveis de serrilhado
    const parado = await retrato(page);
    const antes = await page.screenshot();
    await page.waitForFunction(
        () => ['ready', 'fallback'].includes(document.querySelector('.paper-stage').dataset.engine),
        null,
        { timeout: 15000 },
    );
    await page.waitForTimeout(2500);
    expect(await retrato(page)).toEqual(parado);
    expect(await pixelsDiferentes(page, antes, await page.screenshot())).toBe(0);

    await scrollTo(page, trilho.y0 + 6);
    const movido = await retrato(page);
    expect(Number(movido.palco.split('|')[2])).toBeGreaterThan(0);
    expect(movido.folha).not.toBe(parado.folha);
});

test('A03: sem o módulo JavaScript o HTML crítico entrega o conteúdo sem a folha', async ({
    page,
}) => {
    await page.route('**/*.js', (rota) => rota.abort());
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/\bdobras\b/);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('h1')).toHaveCSS('opacity', '1');
    await expect(page.locator("header a[href='#contato']").first()).toBeVisible();
});

test('A05–A08: a hero se constrói na ordem do contrato e a árvore cresce em hierarquia', async ({
    page,
}) => {
    await openSite(page);
    const trilho = await medirTrilho(page);
    const em = async (u) => {
        await scrollTo(page, naFormacao(trilho, u));
        return lerHeroi(page);
    };

    const vincos = await em(0.1);
    expect(Object.values(vincos.faces).every((estado) => estado === 'fechada')).toBe(true);

    const cabecalho = await em(0.3);
    expect(cabecalho.faces.cabecalho).toBe('aberta');
    expect(cabecalho.faces['titulo-1']).toBe('fechada');
    expect(cabecalho.passaro.visiveis).toBe(0);

    const antesDoTelefone = await em(0.26);
    expect(
        doGrupo(antesDoTelefone.partes, TELEFONE).every(([, estado]) => estado === 'fechada'),
    ).toBe(true);
    const telefone = await em(0.49);
    expect(doGrupo(telefone.partes, TELEFONE).every(([, estado]) => estado === 'aberta')).toBe(
        true,
    );

    // capturas a 0, 25, 50, 75 e 100% da janela da árvore (32–68%) mostram quantidades diferentes de folhas
    const folhas = [];
    for (const u of [0.32, 0.41, 0.5, 0.59, 0.68]) folhas.push((await em(u)).folhas);
    expect(folhas[0]).toBe(0);
    expect(folhas.at(-1)).toBe(6);
    for (let i = 1; i < folhas.length; i += 1) expect(folhas[i]).toBeGreaterThan(folhas[i - 1]);

    const tronco = await em(0.4);
    expect(tronco.partes['arvore-tronco']).toBe('aberta');
    expect(tronco.folhas).toBeGreaterThan(0);

    const nascendo = await em(0.6);
    expect(nascendo.passaro.etapa).toBe('nascendo');
    expect(nascendo.passaro.visiveis).toBeGreaterThan(0);
    expect(nascendo.faces.cta).toBe('fechada');

    const acao = await em(0.9);
    expect(acao.faces.cta).toBe('aberta');
    expect(acao.faces['beneficio-4']).not.toBe('aberta');

    const pronta = await em(1);
    expect(Object.entries(pronta.faces).filter(([, estado]) => estado !== 'aberta')).toEqual([]);
    expect(Object.values(pronta.partes).every((estado) => estado === 'aberta')).toBe(true);
    expect(pronta.passaro).toMatchObject({ etapa: 'repouso', ancora: 'inicio' });
    expect(pronta.passaro.visiveis).toBeGreaterThan(0);
});

test('a desmontagem segue pássaro, folhas, galhos, tronco, telefone e textos sem deixar resto', async ({
    page,
}) => {
    await openSite(page);
    const trilho = await medirTrilho(page);
    const em = async (u) => {
        await scrollTo(page, naSaida(trilho, u));
        return lerHeroi(page);
    };

    const decolando = await em(0.05);
    expect(decolando.passaro.etapa).toBe('decolando');
    expect(decolando.folhas).toBe(6);

    const semFolhas = await em(0.3);
    expect(semFolhas.passaro.etapa).toBe('voando');
    expect(semFolhas.folhas).toBe(0);
    expect(doGrupo(semFolhas.partes, TELEFONE).every(([, estado]) => estado === 'aberta')).toBe(
        true,
    );

    const semArvore = await em(0.47);
    expect(doGrupo(semArvore.partes, ARVORE).every(([, estado]) => estado === 'fechada')).toBe(
        true,
    );
    expect(semArvore.partes['telefone-corpo']).toBe('aberta');
    expect(semArvore.faces['beneficio-1']).toBe('aberta');

    const semTelefone = await em(0.62);
    expect(doGrupo(semTelefone.partes, TELEFONE).every(([, estado]) => estado === 'fechada')).toBe(
        true,
    );
    expect(semTelefone.faces['titulo-1']).toBe('aberta');
    expect(semTelefone.faces['beneficio-4']).toBe('fechada');

    const vazia = await em(1);
    const heroi = Object.entries(vazia.faces).filter(
        ([id]) => !/^(cabecalho|marca|menu|nav-|regua)/.test(id),
    );
    expect(heroi.filter(([, estado]) => estado !== 'fechada')).toEqual([]);
    expect(Object.values(vazia.partes).every((estado) => estado === 'fechada')).toBe(true);
    expect(vazia.faces.cabecalho).toBe('aberta');
    expect(vazia.passaro.etapa).toBe('voando');
});

test('a mesma rolagem devolve a mesma pose depois de 10 ciclos de ida e volta', async ({
    page,
}) => {
    test.setTimeout(120000);
    await openSite(page);
    const trilho = await medirTrilho(page);
    const [servicos, processo, loja] = trilho.capitulos;
    const posicoes = [
        naFormacao(trilho, 0.2),
        naFormacao(trilho, 0.5),
        naFormacao(trilho, 0.8),
        naFormacao(trilho, 1),
        naSaida(trilho, 0.1),
        naSaida(trilho, 0.5),
        naSaida(trilho, 1),
        servicos.y,
        Math.round((servicos.y + processo.y) / 2),
        processo.y,
        Math.round(processo.y + (loja.y - processo.y) * 0.9),
        trilho.maximo,
    ];
    const originais = [];
    for (const y of posicoes) {
        await scrollTo(page, y);
        originais.push(await retrato(page));
    }
    for (let ciclo = 0; ciclo < 10; ciclo += 1) {
        await scrollTo(page, trilho.maximo);
        await scrollTo(page, 0);
        await scrollTo(page, posicoes[(ciclo * 7) % posicoes.length] + 3);
    }
    for (const [i, y] of posicoes.entries()) {
        await scrollTo(page, y);
        const { passaro, ...resto } = await retrato(page);
        const { passaro: original, ...esperado } = originais[i];
        expect(resto, `pose em y=${y}`).toEqual(esperado);
        expect(passaro.etapa).toBe(original.etapa);
        expect(passaro.ancora).toBe(original.ancora);
        expect(Boolean(passaro.caixa)).toBe(Boolean(original.caixa));
        passaro.caixa?.forEach((valor, eixo) =>
            expect(Math.abs(valor - original.caixa[eixo])).toBeLessThanOrEqual(0.5),
        );
    }
});

for (const tela of [
    { width: 1536, height: 864 },
    { width: 390, height: 844 },
]) {
    test.describe(`pássaro em ${tela.width}x${tela.height}`, () => {
        test.use({ viewport: tela });

        test('pousa formado em cada parada, sem cobrir texto, e voa entre elas', async ({
            page,
        }) => {
            test.setTimeout(90000);
            await openSite(page);
            const trilho = await medirTrilho(page);
            const paradas = [{ id: 'inicio', y: naFormacao(trilho, 1) }, ...trilho.capitulos];
            for (const [i, { id, y }] of paradas.entries()) {
                const proxima = paradas[i + 1];
                if (proxima && proxima.y <= y) continue;
                await scrollTo(page, y);
                const pouso = await page.evaluate(() => {
                    const passaro = document.querySelector('svg.passaro');
                    let caixa = null;
                    for (const forma of passaro.querySelectorAll('polygon, circle')) {
                        if (forma.getAttribute('visibility') === 'hidden') continue;
                        if (forma.closest('[data-osso="sombra"]')) continue;
                        const r = forma.getBoundingClientRect();
                        if (!r.width && !r.height) continue;
                        caixa = caixa
                            ? [
                                  Math.min(caixa[0], r.left),
                                  Math.min(caixa[1], r.top),
                                  Math.max(caixa[2], r.right),
                                  Math.max(caixa[3], r.bottom),
                              ]
                            : [r.left, r.top, r.right, r.bottom];
                    }
                    const fechadas = [...document.querySelectorAll('[data-face]')].filter(
                        (face) => face.style.opacity === '0',
                    );
                    const cobertos = [];
                    const andar = document.createTreeWalker(
                        document.querySelector('main'),
                        NodeFilter.SHOW_TEXT,
                    );
                    for (let no = andar.nextNode(); caixa && no; no = andar.nextNode()) {
                        const pai = no.parentElement;
                        if (!no.textContent.trim()) continue;
                        if (
                            pai.closest(
                                'svg, [aria-hidden="true"], details:not([open]) > :not(summary)',
                            ) ||
                            fechadas.some((face) => face.contains(pai))
                        )
                            continue;
                        const estilo = getComputedStyle(pai);
                        if (estilo.visibility === 'hidden' || Number(estilo.opacity) === 0)
                            continue;
                        const intervalo = document.createRange();
                        intervalo.selectNodeContents(no);
                        for (const r of intervalo.getClientRects()) {
                            const x = Math.min(r.right, caixa[2]) - Math.max(r.left, caixa[0]);
                            const y = Math.min(r.bottom, caixa[3]) - Math.max(r.top, caixa[1]);
                            if (x > 2 && y > 2) cobertos.push(no.textContent.trim().slice(0, 30));
                        }
                    }
                    return {
                        etapa: passaro.dataset.etapa,
                        ancora: passaro.dataset.ancora,
                        caixa,
                        largura: innerWidth,
                        altura: innerHeight,
                        cobertos,
                    };
                });
                expect(pouso, `parada ${id}`).toMatchObject({ etapa: 'repouso', ancora: id });
                expect(pouso.caixa, `parada ${id}`).not.toBeNull();
                expect(pouso.caixa[0]).toBeGreaterThanOrEqual(0);
                expect(pouso.caixa[1]).toBeGreaterThanOrEqual(0);
                expect(pouso.caixa[2]).toBeLessThanOrEqual(pouso.largura);
                expect(pouso.caixa[3]).toBeLessThanOrEqual(pouso.altura);
                expect(pouso.cobertos, `parada ${id}`).toEqual([]);

                if (!proxima) continue;
                const meio = i === 0 ? naSaida(trilho, 1) : Math.round((y + proxima.y) / 2);
                await scrollTo(page, meio);
                const voo = await page.locator('svg.passaro').getAttribute('data-etapa');
                expect(voo, `de ${id} para ${proxima.id}`).toBe('voando');
            }
        });
    });
}

test('um controle ainda não formado não recebe toque e o foco o forma antes de usar', async ({
    page,
}) => {
    await openSite(page);
    const trilho = await medirTrilho(page);
    const cta = page.locator('#inicio .hero-actions .paper-button').first();
    const tocado = () =>
        cta.evaluate((link) => {
            const { left, top, width, height } = link.getBoundingClientRect();
            return link.contains(document.elementFromPoint(left + width / 2, top + height / 2));
        });

    await scrollTo(page, naFormacao(trilho, 0.6));
    await expect(cta).not.toHaveAttribute('data-aberta', '');
    expect(await tocado()).toBe(false);

    await cta.focus();
    await expect(cta).toHaveAttribute('data-aberta', '');
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(naFormacao(trilho, 0.6));
    expect(await tocado()).toBe(true);
});

test.describe('alvos de toque', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

    test('todo controle visível oferece pelo menos 44 px de toque', async ({ page }) => {
        test.setTimeout(60000);
        await openSite(page);
        const pequenos = await page.evaluate(async () => {
            const quadro = () =>
                new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
            const lista = [];
            const alvos = document.querySelectorAll(
                'a[href], button, summary, input, select, textarea, [role="button"]',
            );
            for (const alvo of alvos) {
                if (!alvo.getClientRects().length) continue;
                if (!alvo.closest('.site-header, .journey')) {
                    alvo.scrollIntoView({ block: 'center' });
                    await quadro();
                }
                const r = alvo.getBoundingClientRect();
                const [cx, cy] = [r.left + r.width / 2, r.top + r.height / 2];
                const meu = (x, y) => alvo.contains(document.elementFromPoint(x, y));
                // fora de cena agora (verso de cartão, etapa escondida): não é alvo neste estado
                if (!r.width || !r.height || !meu(cx, cy)) continue;
                const estender = (dx, dy) => {
                    let n = 0;
                    while (n < 60 && meu(cx + dx * (n + 1), cy + dy * (n + 1))) n += 1;
                    return n;
                };
                const largura = estender(-1, 0) + estender(1, 0) + 1;
                const altura = estender(0, -1) + estender(0, 1) + 1;
                if (largura < 44 || altura < 44)
                    lista.push(`${alvo.textContent.trim().slice(0, 24)} ${largura}x${altura}`);
            }
            return lista;
        });
        expect(pequenos).toEqual([]);
    });
});
// RNCWEB · contrato da experiência
