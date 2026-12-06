import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { renderSite, renderMetadata } from './src/site.js';
import { business } from './src/config/business.js';
import { escapeHtml } from './src/components/html.js';

function heroArtwork() {
    try {
        return readFileSync(new URL('./src/assets/geometry/hero.svg', import.meta.url), 'utf8');
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return '';
    }
}

export default defineConfig({
    base: './',
    plugins: [
        {
            name: 'origamisite-html',
            generateBundle() {
                if (!business.domain) return;
                const domain = new URL(business.domain).href;
                this.emitFile({
                    type: 'asset',
                    fileName: 'sitemap.xml',
                    source: `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escapeHtml(domain)}</loc></url></urlset>`,
                });
            },
            transformIndexHtml: {
                order: 'pre',
                handler(html) {
                    return html
                        .replace('<!-- metadata -->', () => renderMetadata())
                        .replace('<!-- site -->', () => renderSite(heroArtwork()));
                },
            },
        },
    ],
    server: { host: '0.0.0.0', allowedHosts: ['.preview.chatgpt.site'] },
    preview: { host: '0.0.0.0', allowedHosts: ['.preview.chatgpt.site'] },
});
