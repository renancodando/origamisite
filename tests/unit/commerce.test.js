import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    filterProducts,
    formatPrice,
    safeAssetUrl,
    validateProduct,
} from '../../src/adapters/content-repository.js';
import { LocalContentRepository, repository } from '../../src/adapters/local-repository.js';
import { whatsappUrl } from '../../src/adapters/whatsapp.js';
import { features, getChapters } from '../../src/config/features.js';
import { renderSections } from '../../src/sections/index.js';

const [sample] = repository.listProducts();

function fixture(id, fields = {}) {
    return { ...sample, id, slug: id, featured: false, ...fields };
}

test('valida catálogo e aceita fotos futuras com dimensões e descrição', () => {
    const valid = fixture('modelo-teste', {
        images: [
            { src: '/assets/products/teste.webp', width: 800, height: 600, alt: 'Vista frontal' },
        ],
    });
    assert.equal(validateProduct(valid), valid);
    assert.throws(() => validateProduct({ ...valid, priceCents: -1, id: 4 }), /id, priceCents/);
    assert.throws(
        () => validateProduct({ ...valid, images: [{ ...valid.images[0], alt: '' }] }),
        /images/,
    );
    assert.equal(safeAssetUrl('data:image/png;base64,abc'), null);
    assert.equal(safeAssetUrl('javascript:alert(1)'), null);
    assert.equal(safeAssetUrl('//exemplo.invalid/produto.png'), null);
    assert.equal(safeAssetUrl('/assets/products/teste.webp'), '/assets/products/teste.webp');
});

test('rejeita IDs e slugs duplicados antes de fornecer o catálogo', () => {
    assert.throws(() => new LocalContentRepository({ products: [sample, sample] }), /repetido/);
    assert.throws(
        () => new LocalContentRepository({ products: [sample, { ...sample, id: 'grupo' }] }),
        /slug/,
    );
});

test('busca sem diacríticos, combina filtros e mantém itens sem preço no fim da ordenação', () => {
    const entries = [
        fixture('um', {
            name: 'Órbita Orientação',
            priceCents: 100000,
            stockStatus: 'available',
            order: 0,
        }),
        fixture('dois', {
            name: 'Órbita Papel',
            priceCents: 175000,
            stockStatus: 'available',
            order: 1,
        }),
        fixture('sem-preco', { name: 'Órbita Marfim', order: 2 }),
        fixture('inativo', { name: 'Órbita Diamante', active: false }),
    ];
    assert.deepEqual(
        filterProducts(entries, {
            query: 'orbita',
            category: 'novos',
            minPriceCents: 95000,
            maxPriceCents: 125000,
            stockStatus: 'available',
            sort: 'price-desc',
        }).map(({ id }) => id),
        ['um'],
    );
    assert.deepEqual(
        filterProducts(entries, { sort: 'price-desc' }).map(({ id }) => id),
        ['dois', 'um', 'sem-preco'],
    );
    assert.deepEqual(filterProducts(entries, { query: '<raster>' }), []);
    assert.match(formatPrice(10990), /R\$\s*109,90/u);
    assert.equal(formatPrice(null), null);
});

test('aceita catálogos vazios e pagina 120 produtos na primeira resposta estática', () => {
    const empty = new LocalContentRepository({ products: [] });
    assert.match(renderSections(empty), /Nenhum produto encontrado/);
    const large = new LocalContentRepository({
        products: Array.from({ length: 120 }, (_, index) =>
            fixture(`produto-${index}`, { name: `Produto ${index}`, order: index }),
        ),
    });
    const html = renderSections(large);
    assert.equal(large.listProducts().length, 120);
    assert.equal(large.getProduct('produto-119').name, 'Produto 119');
    assert.equal([...html.matchAll(/data-product-id=/gu)].length, 6);
    assert.match(html, /Página 1 de 20/);
});

test('registro recalcula as seções e remove a vitrine quando desativada', () => {
    const flags = { ...features, loja: false, faq: false, diagnostico: false };
    const chapters = getChapters(flags);
    assert.equal(chapters.length, 7);
    assert.equal(chapters[3].id, 'sobre');
    assert.deepEqual(chapters.find(({ id }) => id === 'servicos').subchapters, []);
    const html = renderSections(repository, flags);
    assert.doesNotMatch(html, /id="(?:loja|catalogo|pre-diagnostico|faq)"/u);
    assert.match(html, /data-chapter="sobre"/u);
});

test('nome longo, logotipo alternativo e texto da empresa passam pelo adaptador', () => {
    const customized = new LocalContentRepository({
        brand: {
            ...repository.getBrand(),
            name: 'Oficina Papel & Circuito',
            shortName: 'Oficina Papel',
            logoMode: 'image',
            logoSrc: '/assets/clientes/papel.webp',
            aspectRatio: 3.4,
        },
        business: {
            ...repository.getBusiness(),
            history:
                '<História autorizada> da equipe, com a descrição da experiência de atendimento.',
        },
    });
    const html = renderSections(customized);
    assert.match(html, /Loja Oficina Papel &amp; Circuito/);
    assert.match(html, /&lt;História autorizada&gt;/);
    assert.doesNotMatch(html, /<História autorizada>/);
});

test('WhatsApp exige contato E.164 e preserva conteúdo codificado no parâmetro text', () => {
    const message = 'Troca de tela & orçamento?\nModelo É';
    const url = new URL(whatsappUrl('+5511999999999', message));
    assert.equal(url.origin, 'https://wa.me');
    assert.equal(url.pathname, '/5511999999999');
    assert.equal(url.searchParams.get('text'), message);
    assert.equal(whatsappUrl(null, message), null);
    assert.equal(whatsappUrl('5511999999999', message), null);
    assert.throws(
        () => new LocalContentRepository({ business: { whatsapp: '11999999999' } }),
        /E\.164/u,
    );
});
