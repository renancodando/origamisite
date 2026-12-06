/* RNCWEB | OrigamiSite */

import { repository as defaultRepository } from '../adapters/local-repository.js';
import { renderScene } from '../assets/geometry/lower-scenes.js';
import { renderOverviewRelief } from '../assets/geometry/overview-relief.js';
import { escapeHtml } from '../components/html.js';
import { icon } from '../components/icons.js';
import { content, processSteps } from '../config/content.js';
import { features, getChapters } from '../config/features.js';
import { paperLink } from './hero-shell.js';

const transformations = [
    { id: 'entry', target: 'inicio', label: 'Entrada', note: '(folha inicial)' },
    { id: 'identity', target: 'inicio', label: 'Dobra e formação', note: 'da identidade' },
    { id: 'expansion', target: 'servicos', label: 'Expansão', note: 'das seções' },
    {
        id: 'content',
        target: 'processo',
        label: 'Revelação de conteúdo',
        note: '(serviços, processo, loja…)',
    },
    {
        id: 'navigation',
        target: 'contato',
        label: 'Navegação entre seções',
        note: '(transformação contínua)',
    },
    { id: 'final', target: 'transformacao', label: 'Página completa', note: '(estrutura final)' },
];

function heading(id, title, number, summary, glyph = '') {
    return `<div class="overview-heading">
        <span class="overview-number" aria-hidden="true">${number}</span>
        <div><h3><a href="#${id}">${escapeHtml(title)}${glyph ? icon(glyph, 'overview-heading-arrow') : ''}</a></h3>
            ${summary ? `<p>${escapeHtml(summary)}</p>` : ''}
        </div>
    </div>`;
}

function compactStrip(id, copy, number, entries) {
    return `<div class="overview-strip overview-strip--${id}">
        ${heading(id, copy.title, number, copy.summary, 'chevron')}
        <ul class="overview-strip-links" style="--overview-count:${Math.max(1, entries.length)}">
            ${entries.map((entry) => `<li><a href="#${id}">${icon(entry.icon)}<span>${escapeHtml(entry.name ?? entry.title)}</span></a></li>`).join('')}
        </ul>
    </div>`;
}

function shop(brand, number) {
    return `<div class="overview-card overview-card--shop">
        ${heading('loja', `Loja ${brand.shortName}`, number, 'Celulares, acessórios e peças.')}
        ${paperLink('Ver Produtos', '#loja', { trailing: 'arrow' })}
        ${renderScene('shop')}
    </div>`;
}

function about(brand, number) {
    return `<div class="overview-card overview-card--about">
        ${heading('sobre', content.about.title, number, content.about.summary)}
        ${paperLink(`Conheça a ${escapeHtml(brand.shortName)}`, '#sobre')}
        ${renderScene('about', '', brand)}
    </div>`;
}

function reviews(repository, number, flags) {
    const review = flags.avaliacoes && repository.listReviews()[0];
    return `<div class="overview-card overview-card--reviews">
        ${heading('avaliacoes', flags.avaliacoes ? 'Avaliações' : 'Perguntas frequentes', number, '')}
        ${
            review
                ? `<div class="overview-quote">
            ${review.rating === 5 ? renderScene('reviews') : ''}
            <blockquote><p>“${escapeHtml(review.quote)}”</p><cite>— ${escapeHtml(review.author?.split(' · ')[0])}</cite></blockquote>
            ${review.demo ? '<small>Exemplo ilustrativo</small>' : ''}
        </div>`
                : ''
        }
    </div>`;
}

function contact(number) {
    return `<div class="overview-card overview-card--contact">
        ${heading('contato', content.contact.title, number, content.contact.summary)}
        ${paperLink('Entrar em Contato', '#contato', { iconName: 'whatsapp' })}
    </div>`;
}

function gallery(number, brand) {
    return `<div class="overview-gallery">
        <div class="overview-heading"><span class="overview-number" aria-hidden="true">${number}</span>
            <div><h2 id="transformacao-titulo">Transformação<br />da Página</h2>
                <p>Veja como o site se constrói em tempo real.</p>
            </div>
        </div>
        <ol class="overview-models">${transformations
            .map(
                ({ id, target, label, note }, index) => `<li>
            <a href="#${target}"${id === 'identity' ? ' data-overview-pose="identity"' : ''}>
                ${renderScene(id, '', brand)}<strong>${label}</strong><span>${note}</span>
            </a>
            ${index < transformations.length - 1 ? icon('arrow', 'overview-model-arrow') : ''}
        </li>`,
            )
            .join('')}</ol>
    </div>`;
}

export function renderOverview(
    heroMarkup = '',
    { repository = defaultRepository, flags = features } = {},
) {
    const numbers = new Map(
        getChapters(flags).map(({ id }, index) => [id, String(index + 1).padStart(2, '0')]),
    );
    return `<section id="transformacao" class="chapter overview" data-chapter="transformacao" aria-labelledby="transformacao-titulo">
        ${heroMarkup}
        <div class="overview-folds${flags.loja ? '' : ' overview-folds--without-shop'}" data-fold-panel>
            ${renderOverviewRelief()}
            ${compactStrip('servicos', content.services, numbers.get('servicos'), repository.listServices())}
            ${compactStrip('processo', content.process, numbers.get('processo'), processSteps)}
            <div class="overview-cards" style="--overview-panels:${[flags.loja, true, flags.avaliacoes || flags.faq, true].filter(Boolean).length}">
                ${flags.loja ? shop(repository.getBrand(), numbers.get('loja')) : ''}
                ${about(repository.getBrand(), numbers.get('sobre'))}
                ${flags.avaliacoes || flags.faq ? reviews(repository, numbers.get('avaliacoes'), flags) : ''}
                ${contact(numbers.get('contato'))}
            </div>
            ${gallery(numbers.get('transformacao'), repository.getBrand())}
        </div>
    </section>`;
}
