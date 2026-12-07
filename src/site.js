// RNCWEB | OrigamiSite
import { repository as defaultRepository } from './adapters/local-repository.js';
import { brandLogoUrl } from './components/brand-art.js';
import { themeStyle } from './config/theme.js';
import { assetUrl, escapeHtml } from './components/html.js';
import { icon, logoMark } from './components/icons.js';
import { paperLink, renderHero } from './sections/hero-shell.js';

import { features, getChapters } from './config/features.js';
import { renderSections } from './sections/index.js';
import { renderOverview } from './sections/overview.js';

function navigation(items, faces = false) {
    return items
        .map(
            ({ id, label }, index) =>
                `<a href="#${id}" data-nav="${id}"${faces ? ` data-face="nav-${index + 1}"` : ''}>${label}</a>`,
        )
        .join('');
}

function header(items, brand) {
    const logoUrl = brandLogoUrl(brand);
    const mark = logoUrl
        ? `<img class="logo-mark custom-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brand.logoAlt)}" style="--logo-aspect:${Number(brand.aspectRatio) || 1}">`
        : logoMark();
    return `<header class="site-header" data-face="cabecalho">
        <div class="header-inner">
            <a class="brand" href="#inicio" aria-label="${escapeHtml(brand.name)} — Início" data-face="marca">${mark.replace(/^<(\w+)/, '<$1 data-face="marca-logo"')}<span data-face="marca-nome">${escapeHtml(brand.shortName)}</span></a>
            <nav class="desktop-nav" aria-label="Navegação principal">${navigation(items, true)}</nav>
            <div class="header-actions">
                ${paperLink('Solicitar Orçamento', '#contato', { iconName: 'whatsapp', face: 'cabecalho-cta' })}
                <button class="menu-toggle" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="site-menu" data-face="menu">${icon('menu')}</button>
            </div>
        </div>
        <nav class="site-menu" id="site-menu" aria-label="Menu de navegação" hidden>${navigation(items)}</nav>
    </header>`;
}

function ruler(items) {
    return `<nav class="journey" aria-label="Progresso da transformação" data-face="regua" style="--etapas: ${items.length}">
        <p class="journey-count" data-face="regua-contador"><span data-journey-current>01</span>/<span>${String(items.length).padStart(2, '0')}</span></p>
        <ol data-face="regua-trilho">${items.map(({ id, label }) => `<li><a href="#${id}" data-nav="${id}" aria-label="${label}"></a></li>`).join('')}</ol>
        <span data-face="regua-dica">Role para<br />explorar</span>${icon('mouse').replace('<svg', '<svg data-face="regua-mouse"')}
    </nav>`;
}

export function renderMetadata(repository = defaultRepository) {
    const brand = repository.getBrand();
    const business = repository.getBusiness();
    const title = `${brand.name} | Assistência técnica`;
    const canonical = business.domain
        ? `<link rel="canonical" href="${escapeHtml(business.domain)}" />`
        : '';
    return `<title>${escapeHtml(title)}</title>
        <meta name="description" content="${escapeHtml(brand.description)}" />
        <meta property="og:title" content="${escapeHtml(title)}" />
        <meta property="og:description" content="${escapeHtml(brand.description)}" />
        <meta property="og:type" content="website" />
        ${canonical}
        <link rel="icon" href="${escapeHtml(assetUrl(brand.favicon) || '/favicon.svg')}" />`;
}

export function renderSite(
    artwork,
    { repository = defaultRepository, flags = features, tokens } = {},
) {
    const chapters = getChapters(flags);
    const brand = repository.getBrand();
    return `<div class="site" style='${escapeHtml(themeStyle(tokens))}'>
        <a class="skip-link" href="#conteudo">Ir para o conteúdo</a>
        ${header(chapters.slice(0, -1), brand)}
        ${ruler(chapters)}
        <main id="conteudo" tabindex="-1">
            ${renderHero({ artwork, brand })}
            ${renderSections(repository, flags)}
            ${renderOverview(renderHero({ overview: true, artwork, brand }), { repository, flags })}
        </main>
        <footer class="site-footer"><a href="#inicio">Voltar ao início</a><span>${escapeHtml(brand.name)} · Demonstração</span></footer>
    </div>`;
}
