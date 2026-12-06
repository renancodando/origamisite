// RNCWEB | OrigamiSite
import { brand } from './config/brand.js';
import { themeStyle } from './config/theme.js';
import { assetUrl, escapeHtml } from './components/html.js';
import { icon, logoMark } from './components/icons.js';
import { paperLink, renderHero } from './sections/hero-shell.js';

const chapters = [
    { id: 'inicio', label: 'Início' },
    { id: 'servicos', label: 'Serviços' },
    { id: 'processo', label: 'Processo' },
    { id: 'loja', label: 'Loja' },
    { id: 'sobre', label: 'Sobre' },
    { id: 'avaliacoes', label: 'Avaliações' },
    { id: 'contato', label: 'Contato' },
    { id: 'transformacao', label: 'Transformação' },
];

function navigation(items) {
    return items.map(({ id, label }) => `<a href="#${id}" data-nav="${id}">${label}</a>`).join('');
}

function header(items) {
    const logoUrl = brand.logoMode !== 'procedural' && assetUrl(brand.logoSrc);
    const mark = logoUrl
        ? `<img class="logo-mark custom-logo" src="${escapeHtml(logoUrl)}" alt="${escapeHtml(brand.logoAlt)}" style="--logo-aspect:${Number(brand.aspectRatio) || 1}">`
        : logoMark();
    return `<header class="site-header">
        <div class="header-inner">
            <a class="brand" href="#inicio" aria-label="${escapeHtml(brand.name)} — Início">${mark}<span>${escapeHtml(brand.shortName)}</span></a>
            <nav class="desktop-nav" aria-label="Navegação principal">${navigation(items)}</nav>
            <div class="header-actions">
                ${paperLink('Solicitar Orçamento', '#contato', { iconName: 'whatsapp' })}
                <button class="menu-toggle" type="button" aria-label="Abrir menu" aria-expanded="false" aria-controls="site-menu">${icon('menu')}</button>
            </div>
        </div>
        <nav class="site-menu" id="site-menu" aria-label="Menu de navegação" hidden>${navigation(items)}</nav>
    </header>`;
}

function ruler(items) {
    return `<nav class="journey" aria-label="Progresso da transformação">
        <p class="journey-count"><span data-journey-current>01</span>/<span>${String(items.length).padStart(2, '0')}</span></p>
        <ol>${items.map(({ id, label }) => `<li><a href="#${id}" data-nav="${id}" aria-label="${label}"></a></li>`).join('')}</ol>
        <span>Role para<br />explorar</span>${icon('mouse')}
    </nav>`;
}

export function renderMetadata() {
    const title = `${brand.name} | Assistência técnica`;
    return `<title>${escapeHtml(title)}</title>
        <meta name="description" content="${escapeHtml(brand.description)}" />
        <meta property="og:title" content="${escapeHtml(title)}" />
        <meta property="og:description" content="${escapeHtml(brand.description)}" />
        <meta property="og:type" content="website" />
        <link rel="icon" href="${escapeHtml(assetUrl(brand.favicon) || '/favicon.svg')}" />`;
}

function baseContent() {
    return `<section id="servicos" class="chapter base-chapter" data-chapter="servicos"><h2>Serviços</h2>
        <ul><li>Troca de tela</li><li>Troca de bateria</li><li>Reparo de placa</li><li>Conectores</li><li>Outros serviços</li></ul></section>
        <section id="processo" class="chapter base-chapter" data-chapter="processo"><h2>Nosso Processo</h2>
        <ol><li>Diagnóstico</li><li>Orçamento</li><li>Reparo</li><li>Testes</li><li>Entrega</li></ol></section>
        <section id="loja" class="chapter base-chapter" data-chapter="loja"><h2>Loja ${escapeHtml(brand.shortName)}</h2><p>Celulares, acessórios e peças.</p></section>
        <section id="sobre" class="chapter base-chapter" data-chapter="sobre"><h2>Sobre Nós</h2><p>${escapeHtml(brand.description)}</p></section>
        <section id="avaliacoes" class="chapter base-chapter" data-chapter="avaliacoes"><h2>Avaliações</h2><p>Seção demonstrativa.</p></section>
        <section id="contato" class="chapter base-chapter" data-chapter="contato"><h2>Contato</h2>
        <p>Site demonstrativo. Os dados de atendimento ainda não estão configurados.</p></section>
        <section id="transformacao" class="chapter base-chapter" data-chapter="transformacao"><h2>Transformação da Página</h2><a href="#inicio">Voltar ao início</a></section>`;
}

export function renderSite(artwork) {
    return `<div class="site" style='${escapeHtml(themeStyle())}'>
        <a class="skip-link" href="#conteudo">Ir para o conteúdo</a>
        ${header(chapters.slice(0, -1))}
        <div class="paper-stage" aria-hidden="true"><canvas class="paper-engine"></canvas></div>
        ${ruler(chapters)}
        <main id="conteudo" tabindex="-1">
            ${renderHero({ artwork })}
            ${baseContent()}
        </main>
        <footer class="site-footer"><a href="#inicio">Voltar ao início</a><span>${escapeHtml(brand.name)} · Demonstração</span></footer>
    </div>`;
}
