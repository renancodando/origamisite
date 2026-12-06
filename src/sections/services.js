import { escapeHtml } from '../adapters/content-repository.js';
import { icon } from '../components/icons.js';
import { content } from '../config/content.js';
import { renderDiagnosis } from './diagnosis.js';
import { actionLink, chapter, closeDetails, heading } from './shared.js';

function renderService(service) {
    return `<article class="service-sheet" data-service-id="${service.id}">
        <details id="servico-${service.id}">
            <summary class="service-face" data-service-toggle aria-expanded="false" aria-controls="servico-painel-${service.id}">
                ${icon(service.icon)}
                <span><strong>${escapeHtml(service.name)}</strong><span>${escapeHtml(service.description)}</span></span>
                ${icon('plus', 'disclosure-icon')}
            </summary>
            <div class="service-panel local-fold" id="servico-painel-${service.id}">
                <div><h3>Sintomas</h3><p>${escapeHtml(service.symptoms)}</p></div>
                <div><h3>O serviço</h3><p>${escapeHtml(service.details)}</p></div>
                <div><h3>Orçamento</h3><p>Conte o que está acontecendo e informe o modelo do aparelho.</p>
                    ${actionLink('#contato', 'Consultar orçamento')}
                </div>
                <button class="text-action" type="button" data-close-service>Fechar detalhes</button>
            </div>
        </details>
    </article>`;
}

export function renderServices(repository, number, flags) {
    const brands = repository.listBrands();
    const serviceList = repository.listServices();
    return chapter(
        'servicos',
        `${heading('servicos', content.services.title, content.services.summary)}
        <div class="service-list">${
            serviceList.map(renderService).join('') ||
            '<p>Os serviços disponíveis serão informados no atendimento.</p>'
        }</div>
        ${brands.length ? `<p class="service-brands">Marcas atendidas ${brands.map((brand) => escapeHtml(brand.name)).join(', ')}</p>` : ''}
        ${flags.diagnostico !== false ? renderDiagnosis() : ''}`,
        number,
        'services-chapter',
    );
}

export function mountServices(root) {
    const services = [...root.querySelectorAll('.service-sheet > details')];
    for (const details of services) {
        details
            .querySelector('[data-close-service]')
            .addEventListener('click', () => closeDetails(details));
        details.addEventListener('keydown', (event) => {
            if (details.open && event.key === 'Escape') closeDetails(details);
        });
        details.addEventListener('toggle', () => {
            details.querySelector('summary').setAttribute('aria-expanded', String(details.open));
            if (!details.open) return;
            for (const other of services) {
                if (other !== details) other.open = false;
            }
        });
    }
}
