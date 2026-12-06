import { escapeHtml } from '../adapters/content-repository.js';
import { icon } from '../components/icons.js';
import { renderFaq } from './faq.js';
import { chapter, heading } from './shared.js';

function renderReview(review, index) {
    const stars =
        Number.isInteger(review.rating) && review.rating > 0 && review.rating <= 5
            ? review.rating
            : 0;
    return `<figure class="review-face local-fold" data-review${index === 0 ? '' : ' hidden'}>
        ${review.demo ? '<figcaption class="demo-note">Depoimento demonstrativo</figcaption>' : ''}
        ${stars ? `<div class="review-stars"${review.demo ? ' aria-hidden="true"' : ` aria-label="${stars} de 5 estrelas"`}>${icon('star').repeat(stars)}</div>` : ''}
        <blockquote><p>${escapeHtml(review.quote)}</p></blockquote>
        <p class="review-author">${escapeHtml(review.author)}</p>
    </figure>`;
}

export function renderReviews(repository, number, flags) {
    const showReviews = flags.avaliacoes !== false;
    const entries = repository.listReviews();
    return chapter(
        'avaliacoes',
        `${
            showReviews
                ? `${heading('avaliacoes', 'Avaliações')}
        <div class="review-fold" aria-live="polite">
            ${entries.map(renderReview).join('') || '<p>Ainda não há avaliações publicadas.</p>'}
        </div>
        ${
            entries.length > 1
                ? `<div class="review-controls" aria-label="Navegar pelos depoimentos">
            <button type="button" data-review-direction="-1" aria-label="Depoimento anterior">${icon('arrow')}</button>
            <button type="button" data-review-direction="1" aria-label="Próximo depoimento">${icon('arrow')}</button>
        </div>`
                : ''
        }`
                : ''
        }
        ${flags.faq !== false ? renderFaq(repository, !showReviews) : ''}`,
        number,
        'reviews-chapter',
    );
}

export function mountReviews(root) {
    const entries = [...root.querySelectorAll('[data-review]')];
    let index = 0;
    root.querySelectorAll('[data-review-direction]').forEach((button) => {
        button.addEventListener('click', () => {
            entries[index].hidden = true;
            index =
                (index + Number(button.dataset.reviewDirection) + entries.length) % entries.length;
            entries[index].hidden = false;
        });
    });
}
