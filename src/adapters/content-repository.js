import { assetUrl } from '../components/html.js';

export { escapeHtml } from '../components/html.js';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const categoryIds = new Set(['novos', 'seminovos', 'acessorios']);
const geometryTypes = new Set([
    'phone',
    'headphones',
    'charger',
    'cable',
    'screen-protector',
    'case',
]);
const stockStatuses = new Set(['available', 'unavailable', 'on-request']);
const semanticId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

export function safeExternalUrl(value) {
    return typeof value === 'string' && /^https:\/\//u.test(value) ? assetUrl(value) : null;
}

export const safeAssetUrl = assetUrl;

export function formatPrice(priceCents) {
    return Number.isSafeInteger(priceCents) && priceCents >= 0
        ? currency.format(priceCents / 100)
        : null;
}

function normalize(value) {
    return String(value ?? '')
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase()
        .trim();
}

export function filterProducts(products, filters = {}) {
    const query = normalize(filters.query);
    const facets = ['category', 'brand', 'storage', 'condition', 'stockStatus'];
    const minimum = Number.isSafeInteger(filters.minPriceCents) ? filters.minPriceCents : null;
    const maximum = Number.isSafeInteger(filters.maxPriceCents) ? filters.maxPriceCents : null;
    const visible = products.filter((product) => {
        if (!product.active) return false;
        if (
            query &&
            !normalize(`${product.name} ${product.brand} ${product.model}`).includes(query)
        )
            return false;
        if (facets.some((facet) => filters[facet] && product[facet] !== filters[facet]))
            return false;
        if (minimum === null && maximum === null) return true;
        return (
            product.priceCents !== null &&
            (minimum === null || product.priceCents >= minimum) &&
            (maximum === null || product.priceCents <= maximum)
        );
    });
    const byOrder = (a, b) => Number(b.featured) - Number(a.featured) || a.order - b.order;
    const byPrice = (direction) => (a, b) => {
        if (a.priceCents === null) return b.priceCents === null ? byOrder(a, b) : 1;
        if (b.priceCents === null) return -1;
        return direction * (a.priceCents - b.priceCents) || byOrder(a, b);
    };
    const comparators = {
        name: (a, b) => a.name.localeCompare(b.name, 'pt-BR'),
        'price-asc': byPrice(1),
        'price-desc': byPrice(-1),
    };
    return visible.sort(
        Object.hasOwn(comparators, filters.sort) ? comparators[filters.sort] : byOrder,
    );
}

export function isText(value, maximum = 1000) {
    return typeof value === 'string' && value.trim().length > 0 && value.length <= maximum;
}

function optional(value, predicate) {
    return value === null || predicate(value);
}

function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isImage(image) {
    return (
        isRecord(image) &&
        Boolean(safeAssetUrl(image.src)) &&
        isText(image.alt, 200) &&
        ['width', 'height'].every((key) => Number.isSafeInteger(image[key]) && image[key] > 0) &&
        (image.variant === undefined || isText(image.variant, 100))
    );
}

export function validateProduct(product) {
    if (!isRecord(product)) throw new TypeError('Produto deve ser um objeto.');
    const validations = {
        id: typeof product.id === 'string' && semanticId.test(product.id),
        slug: typeof product.slug === 'string' && semanticId.test(product.slug),
        category: categoryIds.has(product.category),
        name: isText(product.name, 160),
        brand: isText(product.brand, 100),
        model: isText(product.model, 120),
        condition: isText(product.condition, 100),
        storage: optional(product.storage, (value) => isText(value, 80)),
        colors: Array.isArray(product.colors) && product.colors.every((value) => isText(value, 80)),
        description: isText(product.description, 1500),
        specifications:
            isRecord(product.specifications) &&
            Object.entries(product.specifications).every(
                ([key, value]) => isText(key, 120) && isText(value, 300),
            ),
        priceCents: optional(
            product.priceCents,
            (value) => Number.isSafeInteger(value) && value >= 0,
        ),
        installmentText: optional(product.installmentText, (value) => isText(value, 250)),
        stockStatus: optional(product.stockStatus, (value) => stockStatuses.has(value)),
        images: Array.isArray(product.images) && product.images.every(isImage),
        geometryType: geometryTypes.has(product.geometryType),
        featured: typeof product.featured === 'boolean',
        active: typeof product.active === 'boolean',
        order: Number.isSafeInteger(product.order) && product.order >= 0,
        demo: product.demo === undefined || typeof product.demo === 'boolean',
    };
    const invalid = Object.keys(validations).filter((key) => !validations[key]);
    if (invalid.length)
        throw new TypeError(
            `Produto ${product.id ?? ''}: campos inválidos: ${invalid.join(', ')}.`,
        );
    return product;
}

export function validateUniqueIds(entries, field = 'id') {
    const seen = new Set();
    for (const entry of entries) {
        const value = entry[field];
        if (typeof value !== 'string' || !semanticId.test(value) || seen.has(value)) {
            throw new TypeError(`Identificador inválido ou repetido (${field}): ${value}.`);
        }
        seen.add(value);
    }
}

export class ContentRepository {
    listProducts() {
        throw new Error('Implemente listProducts().');
    }
    getProduct() {
        throw new Error('Implemente getProduct().');
    }
    listServices() {
        throw new Error('Implemente listServices().');
    }
    listBrands() {
        throw new Error('Implemente listBrands().');
    }
    listReviews() {
        throw new Error('Implemente listReviews().');
    }
    listFaq() {
        throw new Error('Implemente listFaq().');
    }
    getBrand() {
        throw new Error('Implemente getBrand().');
    }
    getBusiness() {
        throw new Error('Implemente getBusiness().');
    }
}
