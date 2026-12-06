import { escapeHtml } from '../adapters/content-repository.js';
import { icon } from '../components/icons.js';
import { closeDetails } from './shared.js';

export function renderFaq(repository, standalone = false) {
    const faq = repository.listFaq();
    const business = repository.getBusiness();
    const title = standalone ? 'h2' : 'h3';
    const titleId = standalone ? 'avaliacoes-titulo' : 'faq-titulo';
    return `<div id="faq" class="faq-list" aria-labelledby="${titleId}">
        <${title} id="${titleId}">Perguntas frequentes</${title}>
        ${
            faq
                .map(
                    (item) => `<details class="accordion-face">
            <summary><span>${escapeHtml(item.question)}</span>${icon('plus', 'disclosure-icon')}</summary>
            <div class="local-fold"><p>${escapeHtml(business[item.businessField] ?? item.answer)}</p></div>
        </details>`,
                )
                .join('') || '<p>Envie sua dúvida pelo formulário de contato.</p>'
        }
    </div>`;
}

export function mountFaq(root) {
    root.querySelectorAll('#faq details').forEach((details) => {
        details.addEventListener('keydown', (event) => {
            if (details.open && event.key === 'Escape') closeDetails(details);
        });
    });
}
