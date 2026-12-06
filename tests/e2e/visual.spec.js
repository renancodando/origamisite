import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { expect, test } from '@playwright/test';
import { chapterIds, chapterStops, openSite, readPose, scrollTo } from './support.js';

const fractions = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
const captureDirectory = process.env.ORIGAMI_CAPTURE_DIR;

test('captura o panorama e as dobras nos dois sentidos', async ({ page, browserName }) => {
    test.skip(!captureDirectory, 'Defina ORIGAMI_CAPTURE_DIR para gerar evidências visuais.');
    test.setTimeout(480000);
    const output = resolve(captureDirectory);
    await mkdir(output, { recursive: true });

    await page.addInitScript(() => {
        window.origamiMeasurements = {};
        for (const type of ['largest-contentful-paint', 'layout-shift', 'longtask']) {
            if (!PerformanceObserver.supportedEntryTypes.includes(type)) {
                continue;
            }
            new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const metrics = (window.origamiMeasurements[type] ??= []);
                for (const entry of entries) {
                    metrics.push({
                        startTime: entry.startTime,
                        duration: entry.duration,
                        value: entry.value,
                        hadRecentInput: entry.hadRecentInput,
                    });
                }
            }).observe({ type, buffered: true });
        }
    });

    await page.setViewportSize({ width: 1536, height: 864 });
    await openSite(page);
    await expect(page.locator('.paper-stage')).toHaveAttribute('data-pose', /\d/);
    const stops = await chapterStops(page);
    const entryEnd = await page.evaluate(
        (next) => Math.max(1, Math.min(innerHeight * 0.63, next * 0.65)),
        stops[1],
    );
    stops.splice(1, 0, entryEnd);
    const visualChapters = ['entrada', ...chapterIds];
    const manifest = [];

    async function capture(filename, y) {
        await scrollTo(page, y);
        await page.waitForTimeout(180);
        await page.screenshot({ path: join(output, filename), animations: 'disabled' });
        manifest.push({
            filename,
            y: await page.evaluate(() => scrollY),
            ...(await readPose(page)),
        });
    }

    if (process.env.ORIGAMI_CAPTURE_TRANSITIONS !== '0') {
        for (const direction of ['ida', 'volta']) {
            const indexes = visualChapters.slice(0, -1).map((_, index) => index);
            if (direction === 'volta') {
                indexes.reverse();
            }
            for (const index of indexes) {
                const steps = direction === 'ida' ? fractions : [...fractions].reverse();
                for (const fraction of steps) {
                    const from = visualChapters[index];
                    const to = visualChapters[index + 1];
                    const percent = String(Math.round(fraction * 100)).padStart(3, '0');
                    const y = Math.round(
                        stops[index] + (stops[index + 1] - stops[index]) * fraction,
                    );
                    await capture(`${direction}-${from}-${to}-${percent}.png`, y);
                }
            }
        }
    }

    await capture('desktop-1536x864.png', stops.at(-1));
    const lab = await page.evaluate(() => ({
        userAgent: navigator.userAgent,
        dpr: devicePixelRatio,
        entries: performance.getEntriesByType('resource').map((entry) => ({
            file: new URL(entry.name).pathname,
            transfer: entry.transferSize,
            encoded: entry.encodedBodySize,
            duration: entry.duration,
            type: entry.initiatorType,
        })),
        metrics: window.origamiMeasurements,
    }));

    await page.setViewportSize({ width: 390, height: 844 });
    await openSite(page, '#transformacao');
    await capture('mobile-390x844.png', await page.evaluate(() => scrollY));

    await writeFile(
        join(output, 'capturas.json'),
        JSON.stringify({ browserName, viewport: [1536, 864], lab, manifest }, null, 2) + '\n',
    );
});
