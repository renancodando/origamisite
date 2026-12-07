// RNCWEB | Contrato do grou autônomo
import { expect, test } from '@playwright/test';
import { disableWebGL, openSite, readPose, scrollTo } from './support.js';

async function formar(page) {
    const altura = await page.evaluate(() => {
        const hero = document.querySelector('#inicio');
        // a formação só começa depois do trecho em que a carta com a marca abre
        const capa = hero.querySelector('.capa-trilho')?.offsetHeight ?? 0;
        const trecho = hero.offsetHeight - hero.querySelector('.hero-pin').offsetHeight - capa;
        return capa + Math.ceil(trecho * 0.6) + 1;
    });
    await scrollTo(page, altura);
    return altura;
}

async function semente(page, semente) {
    await page.addInitScript((valor) => {
        const gerar = Crypto.prototype.getRandomValues;
        Crypto.prototype.getRandomValues = function (vetor) {
            if (vetor instanceof Uint32Array && vetor.length === 1) {
                vetor[0] = valor;
                return vetor;
            }
            return gerar.call(this, vetor);
        };
    }, semente);
}

for (const viewport of [
    { width: 1536, height: 864 },
    { width: 390, height: 844 },
]) {
    test.describe(`grou em ${viewport.width} × ${viewport.height}`, () => {
        test.use({ viewport });
        test('nasce, voa sem interação e volta a dobrar sem mover as outras poses', async ({
            page,
        }) => {
            test.setTimeout(50000);
            await disableWebGL(page);
            await semente(page, 347);
            await openSite(page);
            const grou = page.locator('svg.passaro');
            await expect(grou).toHaveAttribute('data-autonomo', 'false');
            await expect(grou.locator('polygon:not([visibility=hidden])')).toHaveCount(0);
            await formar(page);
            await expect(grou).toHaveAttribute('data-autonomo', 'true');
            const antes = await grou.getAttribute('data-posicao');
            const pose = await readPose(page);
            await expect
                .poll(() => grou.getAttribute('data-posicao'), { timeout: 22000 })
                .not.toBe(antes);
            expect(await readPose(page)).toEqual(pose);
            await expect(grou).toHaveCSS('pointer-events', 'none');
            const orcamento = page.locator('.header-actions a').first();
            await expect(orcamento).toBeVisible();
            await orcamento.click();
            await expect(page).toHaveURL(/#contato$/);
            await expect(grou).toHaveAttribute('data-autonomo', 'true');
            await page.setViewportSize({ width: viewport.height, height: viewport.width });
            await expect.poll(() => page.evaluate(() => innerWidth)).toBe(viewport.height);
            await page.evaluate(
                () =>
                    new Promise((resolve) =>
                        requestAnimationFrame(() =>
                            requestAnimationFrame(() => requestAnimationFrame(resolve)),
                        ),
                    ),
            );
            await expect(grou).toHaveAttribute('data-posicao', /^-?\d+.\d,-?\d+.\d$/);
            await scrollTo(page, 0);
            await expect(grou).toHaveAttribute('data-autonomo', 'false', { timeout: 6500 });
            await expect(grou.locator('polygon:not([visibility=hidden])')).toHaveCount(0, {
                timeout: 6500,
            });
            expect(
                await page.evaluate(() => document.documentElement.scrollWidth),
            ).toBeLessThanOrEqual(await page.evaluate(() => innerWidth + 1));
        });
    });
}

test('movimento reduzido deixa a arte estática e a camada autônoma suspensa', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSite(page);
    await expect(page.locator('.passaro-camada')).toBeHidden();
    await expect(page.locator('#inicio [data-grou]')).toBeVisible();
});

test('o rig WebGL renderiza, mantém uma cena e recupera o contexto', async ({
    page,
    browserName,
}) => {
    test.skip(browserName !== 'chromium', 'Ensaio WebGL instrumentado em Chromium.');
    test.setTimeout(70000);
    const erros = [];
    page.on('pageerror', (erro) => erros.push(erro.message));
    page.on('console', (evento) => {
        if (evento.type() === 'error') erros.push(evento.text());
    });
    await semente(page, 811);
    await openSite(page);
    const grou = page.locator('svg.passaro');
    const canvas = page.locator('canvas.passaro-gpu');
    await formar(page);
    await expect(grou).toHaveAttribute('data-renderizador', 'webgl', { timeout: 20000 });
    await expect(canvas).toHaveAttribute('data-triangulos', '238', { timeout: 15000 });
    await expect(canvas).toHaveCount(1);
    const marcador = await canvas.getAttribute('data-geometrias');
    const perda = await canvas.evaluate((el) => {
        const extensao = el.getContext('webgl2').getExtension('WEBGL_lose_context');
        if (!extensao) return false;
        extensao.loseContext();
        setTimeout(() => extensao.restoreContext(), 1800);
        return true;
    });
    if (perda) {
        await expect(grou).toHaveAttribute('data-renderizador', 'svg', { timeout: 14000 });
        await expect(grou).toHaveAttribute('data-renderizador', 'webgl', { timeout: 20000 });
    }
    await expect(canvas).toHaveAttribute('data-geometrias', marcador);
    await expect(grou).toHaveAttribute('data-autonomo', 'true');
    expect(erros).toEqual([]);
});
