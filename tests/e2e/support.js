import { expect } from '@playwright/test';

export const chapterIds = [
    'inicio',
    'servicos',
    'processo',
    'loja',
    'sobre',
    'avaliacoes',
    'contato',
    'transformacao',
];

export async function openSite(page, hash = '') {
    await page.goto(`/${hash}`);
    await page.evaluate(() => document.fonts.ready);
}

export async function scrollTo(page, y) {
    await page.evaluate(async (top) => {
        window.scrollTo({ top, behavior: 'instant' });
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }, y);
}

export async function chapterStops(page) {
    return page.evaluate((ids) => {
        const root = document.documentElement;
        const maximum = root.scrollHeight - window.innerHeight;
        const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
        return ids.map((id) => {
            const section = document.getElementById(id);
            const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
            return Math.round(
                Math.min(
                    maximum,
                    Math.max(0, section.getBoundingClientRect().top + scrollY - margin - padding),
                ),
            );
        });
    }, chapterIds);
}

export async function readPose(page) {
    return page.locator('.paper-stage').evaluate((stage) => {
        const { from, to, pose, progress } = stage.dataset;
        return { from, to, pose: Number(pose), progress: Number(progress) };
    });
}

export async function expectPageFits(page) {
    const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
    }));
    expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport + 1);
}

export async function disableWebGL(page) {
    await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...options) {
            if (String(type).includes('webgl')) return null;
            return getContext.call(this, type, ...options);
        };
    });
}
