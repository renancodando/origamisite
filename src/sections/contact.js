import { escapeHtml } from '../adapters/content-repository.js';
import { whatsappUrl } from '../adapters/whatsapp.js';
import { icon } from '../components/icons.js';
import { content } from '../config/content.js';
import {
    actionLink,
    chapter,
    clearContactResult,
    heading,
    renderContactResult,
    showContactResult,
    validTextFields,
} from './shared.js';

export function renderContact(repository, number, visual = '') {
    const business = repository.getBusiness();
    const serviceOptions = repository
        .listServices()
        .map(({ id, name }) => `<option value="${id}">${escapeHtml(name)}</option>`);
    const direct = whatsappUrl(business.whatsapp);
    return chapter(
        'contato',
        `<div class="chapter-with-scene">
            <div>
                ${heading('contato', content.contact.title, content.contact.summary)}
                ${business.address ? `<address>${escapeHtml(business.address)}</address>` : ''}
                ${business.hours ? `<p>${escapeHtml(business.hours)}</p>` : ''}
                ${business.mapUrl ? actionLink(business.mapUrl, 'Ver localização', 'map', true) : ''}
                ${direct ? actionLink(direct, 'Abrir WhatsApp direto', 'whatsapp') : '<p class="demo-note">Modo demonstração</p>'}
            </div>
            ${visual}
        </div>
        <form class="contact-form" id="formulario-contato" method="dialog">
            <label>Nome (opcional) <input autocomplete="name" name="name" maxlength="100"></label>
            <label>Aparelho ou modelo <input autocomplete="off" name="model" required maxlength="120"></label>
            <label class="full-field"><span id="contato-servico-label">Serviço</span>
                <select name="service" aria-labelledby="contato-servico-label" required>
                    <option value="">Selecione</option>
                    ${serviceOptions.join('')}
                    <option value="_orientacao">Quero orientação</option>
                </select>
            </label>
            <label class="full-field">Descreva o problema <textarea name="problem" rows="4" required maxlength="900"></textarea></label>
            <div class="form-buttons full-field"><button class="chapter-action" type="submit">Preparar mensagem ${icon('whatsapp')}</button></div>
            ${renderContactResult()}
        </form>`,
        number,
        'contact-chapter',
    );
}

export function mountContact(root, repository) {
    const form = root.querySelector('#formulario-contato');
    if (!form) return;
    form.addEventListener('input', (event) => {
        event.target.setCustomValidity('');
        clearContactResult(form);
    });
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!validTextFields(form, ['model', 'problem'])) return;
        const data = new FormData(form);
        const contactName = String(data.get('name')).trim();
        const model = String(data.get('model')).trim();
        const problem = String(data.get('problem')).trim();
        const service = form.elements.namedItem('service').selectedOptions[0].textContent;
        const message = [
            'Olá, LucasCellBH! Gostaria de solicitar um orçamento.',
            contactName ? `Nome: ${contactName}` : '',
            `Aparelho: ${model}`,
            `Serviço: ${service}`,
            `Descrição: ${problem}`,
        ]
            .filter(Boolean)
            .join('\n');
        showContactResult(form, repository.getBusiness(), message);
    });
    root.querySelectorAll('[data-service-id] .chapter-action').forEach((link) => {
        link.addEventListener('click', () => {
            const id = link.closest('[data-service-id]').dataset.serviceId;
            form.elements.namedItem('service').value = id;
            clearContactResult(form);
        });
    });
}
