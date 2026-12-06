// RNCWEB | OrigamiSite
import {
    escapeHtml,
    filterProducts,
    formatPrice,
    safeAssetUrl,
} from '../adapters/content-repository.js';
import { whatsappUrl } from '../adapters/whatsapp.js';
import { renderScene } from '../assets/geometry/lower-scenes.js';
import { icon } from '../components/icons.js';
import { chapter } from './shared.js';

const pageSize = 6;
const categories = [
    ['novos', 'Novos'],
    ['seminovos', 'Seminovos'],
    ['acessorios', 'Acessórios'],
];
const stockLabels = {
    available: 'Disponível',
    unavailable: 'Indisponível',
    'on-request': 'Sob consulta',
};
const sortOptions = [
    ['featured', 'Destaques'],
    ['name', 'Nome (A–Z)'],
    ['price-asc', 'Menor preço'],
    ['price-desc', 'Maior preço'],
];

const phone = `
    <path class="product-side" d="m76 25 61-11 9 6 24 91-8 10-64 15-8-8L67 39Z"/>
    <path class="product-edge" d="m76 25 61-11 9 6 24 91-8 10-64 15-8-8L67 39Z"/>
    <path class="product-paper" d="m74 29 63-12 7 7 23 84-7 10-63 14-7-7-21-85Z"/>
    <path class="product-deep" d="m78 33 57-11 6 5 21 78-5 8-58 12-6-5-19-80Z"/>
    <path class="product-blue" d="m78 33 28 30-32-23Zm28 30 53 34-16 16-29-17Z"/>
    <path class="product-mid" d="m78 33 57-11-29 41Zm28 30 8 33-21 24Z"/>
    <path class="product-light" d="m135 22 6 5 18 70-53-34Zm8 91 14 0-58 12 15-29Z"/>
    <path class="product-blue" d="m93 120 13-57 8 33-15 29Zm47-6 19-17 3 8-5 8Z"/>
    <path class="product-edge" d="m100 29 19-4 2 3-18 4Z m21 91 16-4"/>`;
const headphones = `
    <path class="product-gold-shadow" d="m65 93 1-32 14-26 28-17 27-1 29 14 15 25 4 37-12 4-4-36-11-21-22-11-23 2-18 14-14 25 1 24Z"/>
    <path class="product-paper" d="M66 61 80 35l28-17 27-1 29 14-8 9-22-11-23 2-18 14-14 25Z"/>
    <path class="product-gold" d="m80 35 28-17 3 13-18 14Zm55-18 29 14-8 9-22-11Zm44 39 4 37-12 4-4-36Z"/>
    <path class="product-light" d="m61 83 12-7 15 7 4 20-12 19-17-1-9-9 1-20Zm108-4 15 2 10 11 1 20-9 9-17-1-10-13 2-18Z"/>
    <path class="product-gold" d="m73 76 15 7 4 20-12 19-3-15Zm96 3 15 2-8 10-7 29-10-13 2-18Z"/>
    <path class="product-paper" d="m54 112 1-20 8-9 10-7 4 31-14 14Zm122-21 8-10 10 11 1 20-9 9-10-7Z"/>
    <path class="product-gold-shadow" d="m63 121 17 1-3-15Zm113-7 10 7-17-1Z"/>`;
const charger = `
    <path class="product-deep" d="m126 45 17-20 6-1 2 8-14 21Zm15 6 17-20 7-1 2 8-15 23Z"/>
    <path class="product-paper" d="m69 63 44-25 41 23-45 25Z"/>
    <path class="product-gold" d="m69 63 40 23 0 44-40-22Z"/>
    <path class="product-gold-shadow" d="m109 86 45-25v43l-45 26Z"/>
    <path class="product-light" d="m69 63 44-25-4 48Zm0 45V63l40 67Z"/>
    <path class="product-deep" d="m119 96 22-13v7l-22 13Z"/>`;
const cable = `
    <path class="product-crease-outline" d="m95 90 0-18 11-14 20-9 21 1 17 10 8 19-5 19-18 14-35 5-31-8-16-17 0-19 14-19 21-10 41-5 27 4 16 11 1 16"/>
    <path class="product-cable-fill" d="m95 90 0-18 11-14 20-9 21 1 17 10 8 19-5 19-18 14-35 5-31-8-16-17 0-19 14-19 21-10 41-5 27 4 16 11 1 16"/>
    <path class="product-blue" d="m85 88 20-1 5 6-2 17-21 1-4-6Z m89-24 19-3 7 7 0 15-22 3-4-5Z"/>
    <path class="product-paper" d="m88 109 17-1 1 9-18 1Zm91-24 18-2 0 12-17 2Z"/>`;
const protector = `
    <path class="product-gold-shadow" d="m78 35 61-14 46 79-65 27-14-4-39-74Z"/>
    <path class="product-paper" d="m70 42 65-17 42 74-67 26Z"/>
    <path class="product-light" d="m70 42 65-17-21 42Zm44 25 63 32-67 26Z"/>
    <path class="product-fold-line" d="m70 42 44 25 63 32 M135 25l-21 42-4 58 M103 39l18-4 2 3-18 5Z"/>
    <path class="product-blue" d="m144 29 33 70-36-19Z"/>
    <path class="product-mid" d="m144 29-3 51 21-29Z"/>`;
const caseShape = `
    <path class="product-deep" d="m83 36 57-16 10 4 29 79-7 12-63 20-12-5-29-80Z"/>
    <path class="product-blue" d="m83 36 57-16 10 4 29 79-7 12-63 20-12-5-29-80Z"/>
    <path class="product-mid" d="m83 36 57-16-14 63-29 47-29-80Z"/>
    <path class="product-light" d="m83 36 43 47-29 47-29-80Z"/>
    <path class="product-fold-line" d="m140 20-14 63 53 20-7 12-63 20 17-52-58-33"/>
    <path class="product-deep" d="m81 46 27-7 8 4 6 19-5 7-27 7-6-5-7-18Z"/>
    <path class="product-paper" d="m85 48 20-5 5 3 5 15-3 4-21 6-5-4-5-15Z"/>
    <path class="product-blue" d="m85 48 20-5-6 13 16 5-24 10-10-19Z"/>`;

const geometry = {
    phone,
    headphones,
    charger,
    cable,
    'screen-protector': protector,
    case: caseShape,
};

function paperProduct(type) {
    const artwork = Object.hasOwn(geometry, type) ? geometry[type] : geometry.phone;
    const platform = `
        <path class="product-shadow" d="m32 128 59-29 71-1 51 23-41 24-97 1Z"/>
        <path class="product-gold-shadow" d="m39 126 49-23 69-1 47 20-37 20-87 3Z"/>
        <path class="product-platform" d="m39 126 49-23 69-1 47 20-37 13-87 6Z"/>
        <path class="product-paper" d="m39 126 49-23 16 26-24 12Zm65 3 53-27 47 20-37 13Z"/>
        <path class="product-light" d="m88 103 69-1-53 27Z"/>`;
    return `
        <svg class="product-origami" viewBox="0 0 245 148" aria-hidden="true" focusable="false">
            ${platform}${artwork}
        </svg>`;
}

function productImages(product) {
    return (product.images ?? []).filter(
        ({ src, width, height, alt }) =>
            Boolean(safeAssetUrl(src)) &&
            Number.isInteger(width) &&
            width > 0 &&
            Number.isInteger(height) &&
            height > 0 &&
            typeof alt === 'string' &&
            alt.trim(),
    );
}

function productPicture(image) {
    if (!image) return '';
    const url = safeAssetUrl(image.src);
    return `<img src="${escapeHtml(url)}" srcset="${escapeHtml(url.replaceAll(',', '%2C'))} ${image.width}w" sizes="(max-width: 560px) 90vw, 36vw" alt="${escapeHtml(image.alt)}" width="${image.width}" height="${image.height}" loading="lazy" decoding="async" data-product-photo />`;
}

function productVisual(product, gallery = false) {
    const images = productImages(product);
    const buttons = images.map((image, index) => {
        const label = image.variant ?? `Foto ${index + 1}`;
        return `<button type="button" data-image-index="${index}" aria-pressed="${index === 0}" aria-label="${escapeHtml(label)}">${index + 1}</button>`;
    });
    return `
        <div class="product-visual">
            <div class="product-visual-frame">
                ${paperProduct(product.geometryType)}
                <div class="product-photo-slot" data-photo-slot>${productPicture(images[0])}</div>
            </div>
            ${gallery && images.length > 1 ? `<div class="product-gallery-controls" aria-label="Fotos do produto">${buttons.join('')}</div>` : ''}
        </div>`;
}

function productMeta(product) {
    const stock = stockLabels[product.stockStatus];
    return [product.condition, product.storage, stock].filter(Boolean).map(escapeHtml).join(' · ');
}

function productCard(product) {
    return `
        <article class="product-card" data-product-id="${escapeHtml(product.id)}">
            ${productVisual(product)}
            <div class="product-card-content">
                ${product.demo ? '<p class="product-demo">Demonstração</p>' : ''}
                <h3>${escapeHtml(product.name)}</h3>
                ${productMeta(product) ? `<p class="product-meta">${productMeta(product)}</p>` : ''}
                ${product.description ? `<p class="product-description">${escapeHtml(product.description)}</p>` : ''}
                ${product.priceCents !== null && product.priceCents !== undefined ? `<p class="product-price">${escapeHtml(formatPrice(product.priceCents))}</p>` : ''}
                ${product.installmentText ? `<p class="product-installments">${escapeHtml(product.installmentText)}</p>` : ''}
                <button class="store-text-button" type="button" data-open-product="${escapeHtml(product.id)}" aria-label="Ver detalhes de ${escapeHtml(product.name)}">Ver detalhes ${icon('arrow')}</button>
            </div>
        </article>`;
}

function optionList(values) {
    return values
        .map(
            ([value, label]) =>
                `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`,
        )
        .join('');
}

function facetValues(products, field) {
    return [...new Set(products.map((product) => product[field]).filter(Boolean))]
        .sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true }))
        .map((value) => [value, value]);
}

function facet(products, field, label, prompt) {
    const values = facetValues(products, field);
    if (!values.length) return '';
    const options =
        field === 'stockStatus'
            ? values.map(([value]) => [value, stockLabels[value] ?? value])
            : values;
    return `<label>${label}<select name="${field}"><option value="">${prompt}</option>${optionList(options)}</select></label>`;
}

function filterForm(products) {
    const categoryButtons = [['', 'Todos'], ...categories].map(
        ([value, label]) =>
            `<button type="button" data-category="${value}" ${value === 'acessorios' ? 'id="acessorios"' : ''} aria-pressed="${value === ''}">${label}</button>`,
    );
    const priced = products.some((product) => Number.isInteger(product.priceCents));
    const sorting = priced ? sortOptions : sortOptions.slice(0, 2);
    return `
        <form class="store-filters" data-store-filters role="search" aria-label="Filtros do catálogo">
            <div class="store-categories" role="group" aria-label="Categoria">${categoryButtons.join('')}</div>
            <input type="hidden" name="category" />
            <div class="store-filter-fields">
                <label class="store-filter-search">Buscar por nome ou modelo<input name="query" type="search" placeholder="Buscar produto" maxlength="100" /></label>
                ${facet(products, 'brand', 'Marca', 'Todas')}
                ${facet(products, 'storage', 'Armazenamento', 'Todos')}
                ${facet(products, 'condition', 'Condição', 'Todas')}
                ${facet(products, 'stockStatus', 'Disponibilidade', 'Todas')}
                <label>Ordenar por<select name="sort">${optionList(sorting)}</select></label>
                ${priced ? '<label>Preço mínimo (R$)<input name="minPrice" type="number" min="0" step="0.01" inputmode="decimal" /></label><label>Preço máximo (R$)<input name="maxPrice" type="number" min="0" step="0.01" inputmode="decimal" /></label>' : ''}
            </div>
            <button class="store-text-button" type="reset">Limpar filtros</button>
        </form>`;
}

function productResults(products, page = 1) {
    if (!products.length) {
        return '<p class="store-empty">Nenhum produto encontrado. Experimente ajustar os filtros.</p>';
    }
    const start = (page - 1) * pageSize;
    return products
        .slice(start, start + pageSize)
        .map(productCard)
        .join('');
}

function pagination(productCount, page) {
    const count = Math.ceil(productCount / pageSize);
    if (count < 2) return '';
    return `
        <nav class="store-pagination" aria-label="Páginas do catálogo">
            <button type="button" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>Página anterior</button>
            <span>Página ${page} de ${count}</span>
            <button type="button" data-page="${page + 1}" ${page >= count ? 'disabled' : ''}>Próxima página</button>
        </nav>`;
}

function productCount(count) {
    return count === 1 ? '1 produto' : `${count} produtos`;
}

export function renderStore(repository, number = 4) {
    const products = filterProducts(repository.listProducts());
    const { name } = repository.getBrand();
    const body = `
        <div class="store-heading">
            <div class="chapter-heading">
                <h2 id="loja-titulo">Loja ${escapeHtml(name)}</h2>
                <p>Celulares, acessórios e peças.</p>
                <a class="store-primary-button" href="#catalogo">Ver produtos ${icon('arrow')}</a>
            </div>
            ${renderScene('shop', 'store-vitrine')}
        </div>
        <div id="catalogo" class="store-catalog" tabindex="-1" aria-labelledby="catalogo-titulo">
            <div data-catalog-list>
                <h3 id="catalogo-titulo">Produtos</h3>
                ${filterForm(products)}
                <p class="store-result-count" data-product-count role="status">${productCount(products.length)}</p>
                <div class="product-grid" data-product-grid>${productResults(products)}</div>
                <div data-product-pagination>${pagination(products.length, 1)}</div>
            </div>
            <section class="product-details" data-product-details aria-labelledby="produto-titulo" hidden></section>
        </div>`;
    return chapter('loja', body, number, 'store-chapter');
}

function parsePrice(value) {
    return value === null || value === '' || !Number.isFinite(Number(value))
        ? null
        : Math.round(Number(value) * 100);
}

function readFilters(form) {
    const data = new FormData(form);
    return {
        query: data.get('query'),
        category: data.get('category'),
        brand: data.get('brand') ?? '',
        storage: data.get('storage') ?? '',
        condition: data.get('condition') ?? '',
        stockStatus: data.get('stockStatus') ?? '',
        minPriceCents: parsePrice(data.get('minPrice')),
        maxPriceCents: parsePrice(data.get('maxPrice')),
        sort: data.get('sort'),
    };
}

function consultation(product, business, variant) {
    const variantLine = variant ? `\nVariante: ${variant}` : '';
    const formatted =
        product.priceCents === null || product.priceCents === undefined
            ? ''
            : formatPrice(product.priceCents);
    const priceLine = formatted ? `\nPreço cadastrado: ${formatted}` : '';
    const message = `Olá! Gostaria de consultar o produto ${product.name}.${variantLine}${priceLine}\nPodem me informar as condições de atendimento?`;
    return whatsappUrl(business.whatsapp, message);
}

function consultationMarkup(url) {
    return url
        ? `<a class="store-primary-button" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${icon('whatsapp')} Consultar pelo WhatsApp</a>`
        : '<p class="store-contact-note">Catálogo demonstrativo. O número de WhatsApp ainda não foi configurado.</p>';
}

function detailsMarkup(product, business) {
    const fields = new Map([
        ...Object.entries(product.specifications ?? {}),
        ['Marca', product.brand],
        ['Modelo', product.model],
        ['Condição', product.condition],
        ['Armazenamento', product.storage],
        ['Disponibilidade', stockLabels[product.stockStatus]],
    ]);
    const facts = [...fields].filter(([, value]) => Boolean(value));
    const colors = product.colors ?? [];
    const amount =
        product.priceCents === null || product.priceCents === undefined
            ? ''
            : formatPrice(product.priceCents);
    return `
        <button type="button" class="store-text-button product-details-return" data-back-to-products>Voltar aos produtos</button>
        <div class="product-details-body">
            ${productVisual(product, true)}
            <div class="product-details-copy">
                ${product.demo ? '<p class="product-demo">Produto demonstrativo</p>' : ''}
                <h3 id="produto-titulo" tabindex="-1">${escapeHtml(product.name)}</h3>
                ${product.description ? `<p>${escapeHtml(product.description)}</p>` : ''}
                ${facts.length ? `<dl>${facts.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>` : ''}
                ${colors.length ? `<label class="product-variants">Variante<select data-product-variant>${optionList(colors.map((color) => [color, color]))}</select></label>` : ''}
                ${amount ? `<p class="product-price">${escapeHtml(amount)}</p>` : ''}
                ${product.installmentText ? `<p class="product-installments">${escapeHtml(product.installmentText)}</p>` : ''}
                <div class="product-consultation" data-product-consultation>${consultationMarkup(consultation(product, business, colors[0]))}</div>
            </div>
        </div>`;
}

function bindImageFallback(container) {
    for (const image of container.querySelectorAll('[data-product-photo]')) {
        const hidePhoto = () => image.remove();
        const revealPhoto = () => image.setAttribute('data-photo-ready', '');
        if (image.complete) {
            if (image.naturalWidth) revealPhoto();
            else hidePhoto();
        } else {
            image.addEventListener('error', hidePhoto, { once: true });
            image.addEventListener('load', revealPhoto, { once: true });
        }
    }
}

export function mountStore(root, repository) {
    const chapter = root.querySelector('.store-chapter');
    if (!chapter || chapter.dataset.mounted) return;
    chapter.dataset.mounted = 'true';
    const form = chapter.querySelector('[data-store-filters]');
    const grid = chapter.querySelector('[data-product-grid]');
    const pages = chapter.querySelector('[data-product-pagination]');
    const resultCount = chapter.querySelector('[data-product-count]');
    const details = chapter.querySelector('[data-product-details]');
    const list = chapter.querySelector('[data-catalog-list]');
    const catalog = chapter.querySelector('#catalogo');
    const products = repository.listProducts();
    const business = repository.getBusiness();
    let result = filterProducts(products);
    let currentPage = 1;
    let selected = null;
    let origin = null;
    let originScroll = 0;

    function updateResults() {
        grid.innerHTML = productResults(result, currentPage);
        pages.innerHTML = pagination(result.length, currentPage);
        resultCount.textContent = productCount(result.length);
        bindImageFallback(grid);
    }

    function applyFilters() {
        result = filterProducts(products, readFilters(form));
        currentPage = 1;
        updateResults();
    }

    function selectCategory(value) {
        form.elements.namedItem('category').value = value;
        for (const button of form.querySelectorAll('[data-category]')) {
            button.setAttribute('aria-pressed', String(button.dataset.category === value));
        }
        applyFilters();
    }

    function showDetails(button) {
        selected = repository.getProduct(button.dataset.openProduct);
        if (!selected) return;
        origin = button;
        originScroll = window.scrollY;
        details.innerHTML = detailsMarkup(selected, business);
        list.hidden = true;
        details.hidden = false;
        bindImageFallback(details);
        details.querySelector('h3').focus({ preventScroll: true });
        details.scrollIntoView({ block: 'start' });
    }

    function closeDetails() {
        details.hidden = true;
        details.replaceChildren();
        list.hidden = false;
        window.scrollTo({ top: originScroll, behavior: 'instant' });
        if (origin?.isConnected) origin.focus({ preventScroll: true });
        selected = null;
        origin = null;
    }

    function showImage(index) {
        const image = productImages(selected)[index];
        if (!image) return;
        const slot = details.querySelector('[data-photo-slot]');
        slot.innerHTML = productPicture(image);
        bindImageFallback(slot);
        for (const button of details.querySelectorAll('[data-image-index]')) {
            button.setAttribute(
                'aria-pressed',
                String(Number(button.dataset.imageIndex) === index),
            );
        }
    }

    form.addEventListener('input', applyFilters);
    form.addEventListener('submit', (event) => event.preventDefault());
    form.addEventListener('reset', () => requestAnimationFrame(() => selectCategory('')));
    bindImageFallback(grid);
    if (window.location.hash === '#acessorios') selectCategory('acessorios');
    window.addEventListener('hashchange', () => {
        if (window.location.hash === '#acessorios') {
            if (selected) closeDetails();
            selectCategory('acessorios');
            form.querySelector('#acessorios').scrollIntoView({ block: 'start' });
        }
    });
    chapter.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button || button.disabled) return;
        if (button.hasAttribute('data-category')) selectCategory(button.dataset.category);
        if (button.hasAttribute('data-open-product')) showDetails(button);
        if (button.hasAttribute('data-back-to-products')) closeDetails();
        if (selected && button.hasAttribute('data-image-index')) {
            showImage(Number(button.dataset.imageIndex));
        }
        if (button.hasAttribute('data-page')) {
            currentPage = Number(button.dataset.page);
            updateResults();
            catalog.focus({ preventScroll: true });
            catalog.scrollIntoView({ block: 'start' });
        }
    });
    chapter.addEventListener('change', (event) => {
        if (!selected || !event.target.hasAttribute('data-product-variant')) return;
        const variant = event.target.value;
        const index = productImages(selected).findIndex((image) => image.variant === variant);
        if (index !== -1) showImage(index);
        details.querySelector('[data-product-consultation]').innerHTML = consultationMarkup(
            consultation(selected, business, variant),
        );
    });
    chapter.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && selected) closeDetails();
    });
}
