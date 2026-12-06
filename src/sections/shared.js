import { escapeHtml } from '../adapters/content-repository.js';
import { whatsappUrl } from '../adapters/whatsapp.js';
import { icon } from '../components/icons.js';

export function chapter(id, body, number, className = '') {
    const label = String(number).padStart(2, '0');
    return `<section id="${id}" class="chapter commerce-chapter ${className}" data-chapter="${id}" aria-labelledby="${id}-titulo">
        <div class="chapter-inner" data-fold-panel>
            <div class="chapter-intro">
                <span class="chapter-number" aria-hidden="true">${label}</span>
                ${body}
            </div>
        </div>
    </section>`;
}

export function heading(id, title, description) {
    return `<div class="chapter-heading">
        <h2 id="${id}-titulo">${escapeHtml(title)}</h2>
        ${description ? `<p>${escapeHtml(description)}</p>` : ''}
    </div>`;
}

export function actionLink(destination, label, glyph = 'arrow', alternate = false) {
    return `<a class="chapter-action${alternate ? ' chapter-action-secondary' : ''}" href="${escapeHtml(destination)}">${escapeHtml(label)} ${icon(glyph)}</a>`;
}

export function renderContactResult() {
    return `<div class="form-output">
        <p role="status" tabindex="-1"></p>
        <a class="chapter-action" data-whatsapp-open target="_blank" rel="noopener noreferrer" hidden>
            Abrir WhatsApp ${icon('whatsapp')}
        </a>
    </div>`;
}

export function clearContactResult(form) {
    form.querySelector('.form-output [role=status]').textContent = '';
    const link = form.querySelector('[data-whatsapp-open]');
    link.hidden = true;
    link.removeAttribute('href');
}

export function validTextFields(form, required) {
    for (const field of required) {
        const input = form.elements.namedItem(field);
        if (!input.value.trim()) {
            input.setCustomValidity('Preencha este campo.');
            input.reportValidity();
            return false;
        }
    }
    return true;
}

export function showContactResult(form, business, message) {
    const status = form.querySelector('.form-output [role=status]');
    const link = form.querySelector('[data-whatsapp-open]');
    const url = whatsappUrl(business.whatsapp, message);
    link.hidden = !url;
    if (url) link.href = url;
    else link.removeAttribute('href');
    status.textContent = url
        ? 'Mensagem preparada. Abra o WhatsApp para revisar e enviar.'
        : 'Modo demonstração. O WhatsApp ainda não está configurado e nenhum dado foi enviado.';
    status.focus();
}

export function closeDetails(details) {
    details.open = false;
    details.querySelector('summary').focus({ preventScroll: true });
}
