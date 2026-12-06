// RNCWEB | OrigamiSite
import { repository as localRepository } from '../adapters/local-repository.js';
import { renderScene } from '../assets/geometry/lower-scenes.js';
import { features, getChapters } from '../config/features.js';
import { renderAbout } from './about.js';
import { mountContact, renderContact } from './contact.js';
import { mountDiagnosis } from './diagnosis.js';
import { mountFaq } from './faq.js';
import { renderProcess } from './process.js';
import { mountReviews, renderReviews } from './reviews.js';
import { mountServices, renderServices } from './services.js';
import { mountStore, renderStore } from './store.js';

export function renderSections(repository = localRepository, flags = features) {
    const renderers = {
        servicos: (number) => renderServices(repository, number, flags),
        processo: renderProcess,
        loja: (number) => renderStore(repository, number),
        sobre: (number) =>
            renderAbout(repository, number, renderScene('about', '', repository.getBrand())),
        avaliacoes: (number) => renderReviews(repository, number, flags),
        contato: (number) => renderContact(repository, number, renderScene('contact')),
    };
    return getChapters(flags)
        .map(({ id }, index) => renderers[id]?.(index + 1) ?? '')
        .join('');
}

export function mountSections(root, repository = localRepository) {
    mountServices(root);
    mountDiagnosis(root, repository.getBusiness());
    mountStore(root, repository);
    mountReviews(root);
    mountFaq(root);
    mountContact(root, repository);
}
