// RNCWEB | OrigamiSite
import { brand as defaultBrand } from '../config/brand.js';
import { brandFace, brandLogoUrl } from '../components/brand-art.js';
import { escapeHtml } from '../components/html.js';
import { icon, logoMark } from '../components/icons.js';
import { renderPaperRelief } from '../components/paper-relief.js';

const benefits = [
    ['bolt', 'Reparo rápido'],
    ['shield', 'Garantia'],
    ['diamond', 'Peças originais'],
    ['headset', 'Atendimento especializado'],
];

function headline(brand, faces) {
    if (brand.slogan !== 'Tecnologia em novas dobras.') return escapeHtml(brand.slogan);
    return ['Tecnologia', 'em novas', 'dobras.']
        .map(
            (text, index) =>
                `<span class="hero-title-line"${faces ? ` data-face="titulo-${index + 1}"` : ''}>${text}</span>`,
        )
        .join('');
}

const marcarFace = (markup, face) =>
    face ? markup.replace(/^<(\w+)/, `<$1 data-face="${face}"`) : markup;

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

// a marca vai impressa no verso da aba de fora: é ela que encara quem chega com a carta fechada
function capa(brand) {
    const logo = brandLogoUrl(brand);
    const marca = logo
        ? `<img class="capa-marca" src="${escapeHtml(logo)}" alt="" style="--logo-aspect:${Number(brand.aspectRatio) || 1}">`
        : logoMark().replace('class="logo-mark"', 'class="capa-marca"');
    return `<div class="capa" aria-hidden="true">
                <div class="capa-chao"></div>
                <div class="capa-miolo"></div>
                <div class="capa-aba" data-aba="base"><div class="capa-lado"></div><div class="capa-lado capa-verso"></div></div>
                <div class="capa-sombra"></div>
                <div class="capa-aba" data-aba="topo"><div class="capa-lado"></div><div class="capa-lado capa-verso"><p class="capa-logo">${marca}<span>${escapeHtml(brand.shortName)}</span></p></div></div>
            </div>`;
}

export function paperLink(
    label,
    href,
    { iconName = '', trailing = '', secondary = false, face = '' } = {},
) {
    const parte = (nome) => face && `${face}-${nome}`;
    return marcarFace(
        `<a class="paper-button ${secondary ? 'paper-button-light' : ''}" href="${href}">
        <span class="alvo-de-toque" aria-hidden="true"></span><span class="painel painel-esquerdo" aria-hidden="true"></span><span class="painel painel-direito" aria-hidden="true"></span>${iconName ? marcarFace(icon(iconName), parte('icone')) : ''}${marcarFace(`<span>${label}</span>`, parte('rotulo'))}${trailing ? marcarFace(icon(trailing), parte('seta')) : ''}
    </a>`,
        face,
    );
}

export function renderHero({ overview = false, artwork = '', brand = defaultBrand } = {}) {
    const heading = overview ? 'h3' : 'h1';
    const faces = !overview;
    const face = (id) => (faces ? ` data-face="${id}"` : '');
    const mark = brandFace(brand, { x: 2, y: 4, width: 65, height: 77 });
    const sculpture = mark
        ? artwork.replace(
              '<use href="#hero-mark" transform="matrix(1.11 -.04 -.29 1.19 778 83)"/>',
              () => `<g transform="matrix(1.11 -.04 -.29 1.19 778 83)">${mark}</g>`,
          )
        : artwork;
    const slogan = brand.slogan === 'Tecnologia em novas dobras.';
    const introduction = `<div class="hero-copy">
        <p class="hero-eyebrow"${face('sobretitulo')}>Assistência técnica</p>
        <${heading} class="hero-title" tabindex="-1" aria-label="${escapeHtml(brand.slogan)}"${slogan ? '' : face('titulo')}>${headline(brand, faces)}</${heading}>
        <p class="hero-description"${face('descricao')}>${escapeHtml(brand.description)}</p>
        <div class="hero-actions">
            ${paperLink('Pedir Orçamento', '#contato', { iconName: 'whatsapp', trailing: 'arrow', face: faces && 'cta' })}
            ${paperLink('Conhecer Serviços', '#servicos', { trailing: 'arrow', secondary: true, face: faces && 'servicos-botao' })}
        </div>
    </div>`;
    const contents = `<div class="hero-visual">
        ${renderPaperRelief(overview ? 'map-paper' : 'main-paper')}
        <div class="hero-art" aria-hidden="true">${scopeArtwork(overview ? sculpture : sculpture.replace('xMidYMax', 'xMidYMid'), overview ? 'map' : 'main')}</div>
        ${introduction}
        <ul class="hero-benefits" aria-label="Diferenciais apresentados na demonstração">
            ${benefits
                .map(
                    ([symbol, label], index) =>
                        `<li${face(`beneficio-${index + 1}`)}>${marcarFace(icon(symbol), faces && `beneficio-${index + 1}-icone`)}<span${face(`beneficio-${index + 1}-rotulo`)}>${label}</span></li>`,
                )
                .join('')}
        </ul>
        <small class="hero-demo-label"${face('rotulo-demo')}>Diferenciais ilustrativos</small>
    </div>`;
    if (overview) return `<div class="hero hero-compact">${contents}</div>`;
    return `<section id="inicio" class="hero chapter" data-chapter="inicio">
        <span class="capa-trilho" aria-hidden="true"></span>
        <div class="hero-pin">
            <div class="folha">
                <div class="paper-stage" aria-hidden="true"><canvas class="paper-engine"></canvas></div>
                ${contents}
            </div>
            ${capa(brand)}
        </div>
    </section>`;
}
