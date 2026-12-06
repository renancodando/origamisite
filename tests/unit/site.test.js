import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assetUrl, escapeHtml } from '../../src/components/html.js';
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
