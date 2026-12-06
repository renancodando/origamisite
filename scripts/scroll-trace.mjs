import os from 'node:os';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium } from 'playwright';

const executablePath = process.env.ORIGAMI_CHROMIUM || '/usr/bin/chromium';

const baseURL = process.argv[2] ?? 'http://127.0.0.1:3000/';
const outputPath = resolve(process.argv[3] ?? 'artifacts/scroll-trace.json');
const duration = Number(process.env.ORIGAMI_TRACE_DURATION_MS ?? 8000);
const profiles = [
    { name: 'desktop', viewport: { width: 1536, height: 864 }, cpuRate: 1, deviceScaleFactor: 1 },
    {
        name: 'mobile',
        viewport: { width: 390, height: 844 },
        cpuRate: 4,
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
    },
];
const args = ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'];
const browser = await chromium.launch({ executablePath, args });
const results = [];

try {
    for (const { name, cpuRate, ...options } of profiles) {
        const context = await browser.newContext({ ...options, reducedMotion: 'no-preference' });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (entry) => {
            if (entry.type() === 'error') errors.push(entry.text());
        });
        const session = await context.newCDPSession(page);
        await session.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
        await page.goto(baseURL, { waitUntil: 'networkidle' });
        await page.evaluate(async () => document.fonts.ready.then(() => undefined));
        await page.evaluate(() => scrollTo({ top: 24, behavior: 'instant' }));
        await page.waitForFunction(() =>
            [...document.querySelectorAll('canvas')].some((canvas) => canvas.width !== 300),
        );
        const trace = await page.evaluate(
            async ({ duration }) => {
                const canvas = document.querySelector('canvas');
                const context = canvas.getContext('webgl2');
                const debug = context?.getExtension('WEBGL_debug_renderer_info');
                const longTasks = [];
                const observer = new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        longTasks.push({ start: entry.startTime, duration: entry.duration });
                    }
                });
                observer.observe({ entryTypes: ['longtask'] });
                window.scrollTo({ top: 0, behavior: 'instant' });
                await new Promise((resolve) => requestAnimationFrame(resolve));
                const elementCountBefore = document.getElementsByTagName('*').length;
                const extent = document.documentElement.scrollHeight - window.innerHeight;
                const samples = [];
                let started;
                let previous;
                await new Promise((resolve) => {
                    function move(now) {
                        if (started === undefined) started = now;
                        if (previous !== undefined) samples.push(now - previous);
                        previous = now;
                        const ratio = Math.min(1, (now - started) / duration);
                        const scroll = ratio <= 0.5 ? ratio * 2 : (1 - ratio) * 2;
                        window.scrollTo({ top: extent * scroll, behavior: 'instant' });
                        if (ratio === 1) resolve();
                        else requestAnimationFrame(move);
                    }
                    requestAnimationFrame(move);
                });
                await new Promise((resolve) => setTimeout(resolve, 100));
                observer.disconnect();
                const elapsed = previous - started;
                const intervals = samples.toSorted((a, b) => a - b);
                const count = intervals.length;
                const nth = (p) => intervals[Math.min(count - 1, Math.ceil(count * p) - 1)];
                const measuredLongTasks = longTasks.filter(
                    ({ start }) => start >= started && start <= previous,
                );
                return {
                    elapsedMs: elapsed,
                    nativeScrollExtent: extent,
                    finalScrollY: window.scrollY,
                    drawingBuffer: [canvas.width, canvas.height],
                    canvasVisibility: getComputedStyle(canvas).visibility,
                    renderer: debug ? context.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
                    elementCountBefore,
                    elementCountAfter: document.getElementsByTagName('*').length,
                    frameIntervals: {
                        count,
                        p50Ms: nth(0.5),
                        p95Ms: nth(0.95),
                        maxMs: intervals.at(-1),
                        averageFps: (count * 1000) / elapsed,
                    },
                    frameIntervalsAbove33Ms: samples.filter((ms) => ms > 33.4).length,
                    estimatedMissed60FpsIntervals: samples.reduce(
                        (sum, ms) => sum + Math.max(0, Math.round(ms / (1000 / 60)) - 1),
                        0,
                    ),
                    longTasks: measuredLongTasks.map(({ start, duration }) => ({
                        startMs: start - started,
                        durationMs: duration,
                    })),
                    intervalsMs: samples,
                };
            },
            { duration },
        );
        console.log(
            JSON.stringify({
                name,
                cpuRate,
                frameIntervals: trace.frameIntervals,
                longTasks: trace.longTasks.length,
                errors,
            }),
        );
        results.push({ name, cpuRate, ...options, trace, errors });
        await context.close();
    }
} finally {
    await browser.close();
}

await mkdir(dirname(outputPath), { recursive: true });
await writeFile(
    outputPath,
    JSON.stringify(
        {
            baseURL,
            durationTargetMs: duration,
            browser: browser.version(),
            environment: {
                os: `${os.platform()} ${os.release()}`,
                cpu: os.cpus()[0]?.model,
                logicalCpus: os.cpus().length,
                arguments: args,
                renderingMode:
                    'Headless Chromium with software ANGLE SwiftShader. Mobile device emulation and CDP CPU throttle, not a physical device.',
            },
            results,
        },
        null,
        2,
    ),
);
