import { expect, test } from '@playwright/test';
import {
    chapterIds,
    chapterStops,
    disableWebGL,
    expectPageFits,
    openSite,
    readPose,
    scrollTo,
} from './support.js';

test('o HTML inicial oferece a navegação e o conteúdo sem JavaScript', async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    try {
        const page = await context.newPage();
        await page.goto('/');
        await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(page.getByRole('heading', { level: 1 })).toContainText(/tecnologia/i);
        for (const id of chapterIds) {
            await expect(page.locator(`#${id}`)).toBeAttached();
        }
        await expect(page.locator("header a[href='#contato']").first()).toBeVisible();
    } finally {
        await context.close();
    }
});

test('uma única folha para durante a rolagem e reproduz a pose ao voltar', async ({ page }) => {
    test.setTimeout(90000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openSite(page);
    const stage = page.locator('.paper-stage');
    await expect(stage).toHaveAttribute('data-pose', /\d/);
    const [start, end] = await chapterStops(page);
    const at = (fraction) => Math.round(start + (end - start) * fraction);
    const canvas = stage.locator('canvas');
    await expect(canvas).toHaveCount(1);
    await canvas.evaluate((node) => {
        node.dataset.sessionMarker = 'mesma-folha';
    });

    for (const fraction of [0.1, 0.25, 0.5, 0.75, 0.9]) {
        await scrollTo(page, at(fraction));
        const pose = await readPose(page);
        expect(Number.isFinite(pose.pose)).toBe(true);
        expect(pose.progress).toBeGreaterThan(0);
        if (fraction === 0.5) {
            await page.waitForTimeout(2000);
            expect(await readPose(page)).toEqual(pose);
        }
        await scrollTo(page, at(fraction - 0.1));
        expect((await readPose(page)).progress).toBeLessThan(pose.progress);
        await scrollTo(page, at(fraction));
        expect(await readPose(page)).toEqual(pose);
    }

    for (let cycle = 0; cycle < 10; cycle += 1) {
        await scrollTo(page, at(0.9));
        await scrollTo(page, at(0.1));
    }
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute('data-session-marker', 'mesma-folha');
    expect(errors).toEqual([]);
});

test('todos os capítulos aceitam acesso direto e o teclado mantém rolagem nativa', async ({
    page,
}) => {
    await disableWebGL(page);
    for (const id of chapterIds) {
        await openSite(page, `#${id}`);
        await expect(page).toHaveURL(new RegExp(`#${id}$`));
        await expect(page.locator(`#${id}`)).toBeInViewport();
    }

    await page.goto('/?teste=teclado');
    await page.bringToFront();
    await page.locator('#inicio .folha').click({ position: { x: 12, y: 12 } });
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
    await page.keyboard.press('PageDown');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.keyboard.press('End');
    await expect
        .poll(() =>
            page.evaluate(() =>
                Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY),
            ),
        )
        .toBeLessThanOrEqual(2);
    await page.keyboard.press('Home');
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
});

const viewports = [
    [320, 568],
    [360, 640],
    [375, 667],
    [390, 844],
    [414, 896],
    [430, 932],
    [768, 1024],
    [820, 1180],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1536, 864],
    [1920, 1080],
    [2560, 1080],
];

test('a matriz responsiva cabe na viewport durante leitura e dobra', async ({ page }) => {
    test.setTimeout(300000);
    await disableWebGL(page);
    await openSite(page);

    for (const [width, height] of viewports) {
        await test.step(`${width} × ${height}`, async () => {
            await page.setViewportSize({ width, height });
            await scrollTo(page, 0);
            const stops = await chapterStops(page);
            expect(stops.at(-1)).toBeGreaterThan(stops[0]);

            const samples = stops.flatMap((start, index) => [
                start,
                Math.round((start + (stops[index + 1] ?? start)) / 2),
            ]);
            const overflow = await page.evaluate(async (positions) => {
                const root = document.documentElement;
                const failures = [];
                for (const top of positions) {
                    scrollTo({ top, behavior: 'instant' });
                    await new Promise((resolve) =>
                        requestAnimationFrame(() => requestAnimationFrame(resolve)),
                    );
                    if (root.scrollWidth > root.clientWidth + 1) {
                        failures.push({
                            top,
                            content: root.scrollWidth,
                            viewport: root.clientWidth,
                        });
                    }
                }
                return failures;
            }, samples);
            expect(overflow).toEqual([]);

            if (width === 390) {
                await page.setViewportSize({ width: height, height: width });
                await expectPageFits(page);
            }
        });
    }
});

test('movimento reduzido preserva conteúdo, navegação e orçamento', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openSite(page, '#contato');
    await expect(page.locator('#contato')).toBeInViewport();
    await expect(page.locator('#contato form:not([data-dobra-clone])')).toBeVisible();
    await expect(
        page.locator(
            '#contato form:not([data-dobra-clone]) button[type=submit]:not([data-dobra-clone])',
        ),
    ).toBeEnabled();
    await expectPageFits(page);
});

test('o fallback continua navegável quando WebGL2 está indisponível', async ({ page }) => {
    await disableWebGL(page);

    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openSite(page, '#servicos');
    await expect(page.locator('#servicos')).toBeInViewport();
    await expect(page.locator('#servicos [data-service-toggle]').first()).toBeEnabled();
    await expectPageFits(page);
    expect(errors).toEqual([]);
});
// RNCWEB
