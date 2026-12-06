import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { assetUrl, escapeHtml } from '../../src/components/html.js';
import { LocalContentRepository } from '../../src/adapters/local-repository.js';
import { brand as defaultBrand } from '../../src/config/brand.js';
import { features } from '../../src/config/features.js';
import { theme } from '../../src/config/theme.js';
import { renderMetadata, renderSite } from '../../src/site.js';

test('sanitiza referências a ativos e escapa conteúdo textual', () => {
    assert.equal(assetUrl('/assets/logo.svg'), '/assets/logo.svg');
    assert.equal(assetUrl('https://example.com/logo.svg'), 'https://example.com/logo.svg');
    for (const unsafe of [
        '//example.com/logo.svg',
        'javascript:alert(1)',
        '/\\example.com/image',
        '/x y',
    ]) {
        assert.equal(assetUrl(unsafe), null);
    }
    assert.equal(
        escapeHtml('<script>"a"&</script>'),
        '&lt;script&gt;&quot;a&quot;&amp;&lt;/script&gt;',
    );
});

test('entrega conteúdo e navegação no HTML inicial', () => {
    const html = renderSite('');
    assert.match(renderMetadata(), /<title>RNCWEB/);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    for (const id of [
        'inicio',
        'servicos',
        'processo',
        'loja',
        'sobre',
        'avaliacoes',
        'contato',
        'transformacao',
    ]) {
        assert.ok(html.includes(`id="${id}"`), id);
        assert.ok(html.includes(`href="#${id}"`), id);
    }
});

test('reaplica tema, logotipo e capítulos ao gerar o site para outra marca', () => {
    const brand = {
        ...defaultBrand,
        name: 'Assistência Técnica Aurora',
        shortName: 'Assistência Aurora',
        logoMode: 'file',
        logoSrc: '/assets/logo-autorizado.svg',
        logoAlt: 'Aurora',
        aspectRatio: 3,
    };
    const repository = new LocalContentRepository({ brand, products: [] });
    const tokens = { ...theme, primary: '#72133b', paperBack: '#4a386d' };
    const artwork = readFileSync(
        new URL('../../src/assets/geometry/hero.svg', import.meta.url),
        'utf8',
    );
    const html = renderSite(artwork, { repository, flags: { ...features, loja: false }, tokens });
    assert.match(html, /--primary:#72133b/);
    assert.match(html, /--paper-back:#4a386d/);
    assert.match(html, /Assistência Aurora/);
    assert.match(renderMetadata(repository), /Assistência Técnica Aurora/);
    assert.equal([...html.matchAll(/<image href="\/assets\/logo-autorizado\.svg"/g)].length, 5);
    assert.doesNotMatch(html, /\bid="loja"|href="#loja"/);
});
