import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { renderSite, renderMetadata } from './src/site.js';

function heroArtwork() {
    try {
        return readFileSync(new URL('./src/assets/geometry/hero.svg', import.meta.url), 'utf8');
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return '';
    }
}

export default defineConfig({
    plugins: [
        {
            name: 'origamisite-html',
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
