import { escapeHtml } from '../adapters/content-repository.js';
import { icon } from '../components/icons.js';
import { content } from '../config/content.js';
import { actionLink, chapter, heading } from './shared.js';

export function renderAbout(repository, number, visual = '') {
    const { history } = repository.getBusiness();
    const brand = repository.getBrand();
    return chapter(
        'sobre',
        `<div class="chapter-with-scene">
            <div>
                ${heading('sobre', content.about.title, content.about.summary)}
                <p>${escapeHtml(history ?? content.about.description.replaceAll('RNCWEB', brand.name))}</p>
                ${actionLink('#diferenciais', `Conheça a ${brand.shortName ?? brand.name}`)}
            </div>
            ${visual}
        </div>
        <h3 id="diferenciais">Diferenciais</h3>
        <ul class="benefit-list">${content.about.benefits
            .map(
                (benefit) => `<li>
            ${icon(benefit.icon)} <h4>${escapeHtml(benefit.title)}</h4>
            <p>${escapeHtml(benefit.description)}</p>
        </li>`,
            )
            .join('')}</ul>`,
        number,
        'about-chapter',
    );
}
