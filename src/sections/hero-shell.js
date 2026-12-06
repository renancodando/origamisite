// RNCWEB | OrigamiSite
import { brand as defaultBrand } from '../config/brand.js';
import { brandFace } from '../components/brand-art.js';
import { escapeHtml } from '../components/html.js';
import { icon } from '../components/icons.js';
import { renderPaperRelief } from '../components/paper-relief.js';

const benefits = [
    ['bolt', 'Reparo rápido'],
    ['shield', 'Garantia'],
    ['diamond', 'Peças originais'],
    ['headset', 'Atendimento especializado'],
];

function headline(brand) {
    if (brand.slogan !== 'Tecnologia em novas dobras.') return escapeHtml(brand.slogan);
    return ['Tecnologia', 'em novas', 'dobras.']
        .map(
            (text, index) => `<span class="hero-title-line" style="--line:${index}">${text}</span>`,
        )
        .join('');
}

function scopeArtwork(markup, prefix) {
    const ids = [...markup.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    const scoped = new Set(ids);
    return markup
        .replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}-${id}"`)
        .replace(/url\(#([\w.-]+)\)/g, (match, id) =>
            scoped.has(id) ? `url(#${prefix}-${id})` : match,
        )
        .replace(/\bhref="#([\w.-]+)"/g, (match, id) =>
            scoped.has(id) ? `href="#${prefix}-${id}"` : match,
        );
}

export function paperLink(label, href, { iconName = '', trailing = '', secondary = false } = {}) {
    return `<a class="paper-button ${secondary ? 'paper-button-light' : ''}" href="${href}">
        ${iconName ? icon(iconName) : ''}<span>${label}</span>${trailing ? icon(trailing) : ''}
    </a>`;
}

export function renderHero({ overview = false, artwork = '', brand = defaultBrand } = {}) {
    const heading = overview ? 'h3' : 'h1';
    const mark = brandFace(brand, { x: 2, y: 4, width: 65, height: 77 });
    const sculpture = mark
        ? artwork.replace(
              '<use href="#hero-mark" transform="matrix(1.11 -.04 -.29 1.19 778 83)"/>',
              () => `<g transform="matrix(1.11 -.04 -.29 1.19 778 83)">${mark}</g>`,
          )
        : artwork;
    const introduction = `<div class="hero-copy">
        <p class="hero-eyebrow">Assistência técnica</p>
        <${heading} class="hero-title" tabindex="-1" aria-label="${escapeHtml(brand.slogan)}">${headline(brand)}</${heading}>
        <p class="hero-description">${escapeHtml(brand.description)}</p>
        <div class="hero-actions">
            ${paperLink('Pedir Orçamento', '#contato', { iconName: 'whatsapp', trailing: 'arrow' })}
            ${paperLink('Conhecer Serviços', '#servicos', { trailing: 'arrow', secondary: true })}
        </div>
    </div>`;
    const contents = `<div class="hero-visual">
        ${renderPaperRelief(overview ? 'map-paper' : 'main-paper')}
        <div class="hero-art" aria-hidden="true">${scopeArtwork(overview ? sculpture : sculpture.replace('xMidYMax', 'xMidYMid'), overview ? 'map' : 'main')}</div>
        ${introduction}
        <ul class="hero-benefits" aria-label="Diferenciais apresentados na demonstração">
            ${benefits.map(([symbol, label]) => `<li>${icon(symbol)}<span>${label}</span></li>`).join('')}
        </ul>
        <small class="hero-demo-label">Diferenciais ilustrativos</small>
    </div>`;
    if (overview) return `<div class="hero hero-compact">${contents}</div>`;
    return `<section id="inicio" class="hero chapter" data-chapter="inicio">
        <div class="hero-pin">${contents}</div>
    </section>`;
}
