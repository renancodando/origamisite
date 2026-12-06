import { brand } from '../config/brand.js';
import { business } from '../config/business.js';
import { brands } from '../data/brands.js';
import { faq } from '../data/faq.js';
import { products } from '../data/products.js';
import { reviews } from '../data/reviews.js';
import { services } from '../data/services.js';
import {
    ContentRepository,
    isText,
    safeAssetUrl,
    safeExternalUrl,
    validateProduct,
    validateUniqueIds,
} from './content-repository.js';
import { isPhoneNumber } from './whatsapp.js';

function validateTextFields(entry, fields) {
    for (const [field, maximum] of Object.entries(fields)) {
        if (!isText(entry[field], maximum)) throw new TypeError(`Campo inválido: ${field}.`);
    }
}

export function validateBrand(branding) {
    validateTextFields(branding, {
        name: 120,
        shortName: 120,
        slogan: 180,
        description: 450,
        logoAlt: 180,
    });
    if (!['procedural', 'svg', 'image', 'file'].includes(branding.logoMode)) {
        throw new TypeError('Modo de logotipo inválido.');
    }
    if (branding.logoMode !== 'procedural' && !safeAssetUrl(branding.logoSrc)) {
        throw new TypeError('Arquivo de logotipo inválido.');
    }
    if (
        typeof branding.aspectRatio !== 'number' ||
        !Number.isFinite(branding.aspectRatio) ||
        branding.aspectRatio <= 0
    ) {
        throw new TypeError('Proporção de logotipo inválida.');
    }
    if (branding.favicon != null && !safeAssetUrl(branding.favicon))
        throw new TypeError('Arquivo de favicon inválido.');
}

export function validateBusiness(company) {
    if (company.whatsapp != null && !isPhoneNumber(company.whatsapp)) {
        throw new TypeError('O WhatsApp deve usar um telefone no formato E.164.');
    }
    for (const key of ['mapUrl', 'domain']) {
        if (company[key] != null && !safeExternalUrl(company[key])) {
            throw new TypeError(`URL comercial inválida: ${key}.`);
        }
    }
    for (const field of [
        'hours',
        'address',
        'email',
        'warranty',
        'pieces',
        'serviceOptions',
        'history',
    ]) {
        if (company[field] != null && !isText(company[field], 1800)) {
            throw new TypeError(`Campo comercial inválido: ${field}.`);
        }
    }
}

export class LocalContentRepository extends ContentRepository {
    constructor(data = {}) {
        super();
        this.brand = data.brand ?? brand;
        this.business = data.business ?? business;
        this.products = data.products ?? products;
        this.services = data.services ?? services;
        this.brands = data.brands ?? brands;
        this.reviews = data.reviews ?? reviews;
        this.faq = data.faq ?? faq;
        this.products.forEach(validateProduct);
        for (const collection of [
            this.products,
            this.services,
            this.reviews,
            this.faq,
            this.brands,
        ]) {
            validateUniqueIds(collection);
        }
        validateUniqueIds(this.products, 'slug');
        validateBrand(this.brand);
        validateBusiness(this.business);
        for (const service of this.services) {
            validateTextFields(service, {
                name: 160,
                description: 350,
                symptoms: 900,
                details: 900,
                icon: 40,
            });
        }
        for (const review of this.reviews) {
            validateTextFields(review, { quote: 1100, author: 160 });
            if (
                review.rating != null &&
                (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5)
            ) {
                throw new TypeError(`Avaliação inválida: ${review.id}.`);
            }
        }
        for (const item of this.faq) validateTextFields(item, { question: 200, answer: 1100 });
        for (const supportedBrand of this.brands) validateTextFields(supportedBrand, { name: 100 });
        this.activeProducts = this.products
            .filter((product) => product.active)
            .sort((a, b) => a.order - b.order);
        this.productIndex = new Map(this.activeProducts.map((product) => [product.id, product]));
    }

    listProducts() {
        return this.activeProducts;
    }
    getProduct(id) {
        return this.productIndex.get(id) ?? null;
    }
    listServices() {
        return this.services;
    }
    listBrands() {
        return this.brands;
    }
    listReviews() {
        return this.reviews;
    }
    listFaq() {
        return this.faq;
    }
    getBrand() {
        return this.brand;
    }
    getBusiness() {
        return this.business;
    }
}

export const repository = new LocalContentRepository();
