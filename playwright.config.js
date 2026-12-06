import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const baseURL = process.env.ORIGAMI_BASE_URL || 'http://127.0.0.1:4173';
const systemChromium = process.env.ORIGAMI_CHROMIUM || '/usr/bin/chromium';
const browserProjects = [
    {
        name: 'chromium',
        use: {
            ...devices['Desktop Chrome'],
            launchOptions: {
                executablePath: existsSync(systemChromium) ? systemChromium : undefined,
                args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
            },
        },
    },
];

if (process.env.ORIGAMI_ALL_BROWSERS === '1') {
    browserProjects.push(
        { name: 'firefox', use: devices['Desktop Firefox'] },
        { name: 'webkit', use: devices['Desktop Safari'] },
    );
}

export default defineConfig({
    testDir: './tests/e2e',
    fullyParallel: true,
    workers: 2,
    timeout: 30000,
    reporter: 'list',
    use: { baseURL, trace: process.env.ORIGAMI_TRACES === '1' ? 'retain-on-failure' : 'off' },
    projects: browserProjects,
    webServer: process.env.ORIGAMI_BASE_URL
        ? undefined
        : {
              command:
                  'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --bypass-lock',
              url: baseURL,
              reuseExistingServer: true,
              timeout: 60000,
          },
});
