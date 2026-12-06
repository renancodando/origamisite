import { escapeHtml } from '../adapters/content-repository.js';
import { icon } from '../components/icons.js';
import { content, processSteps } from '../config/content.js';
import { chapter, heading } from './shared.js';

export function renderProcess(number) {
    return chapter(
        'processo',
        `${heading('processo', content.process.title, content.process.summary)}
        <ol class="process-list">${processSteps
            .map(
                (step) => `<li class="process-face" data-process-stage="${step.id}">
            <div class="process-emblem">${icon(step.icon)}</div>
            <h3>${escapeHtml(step.title)}</h3>
            <p>${escapeHtml(step.description)}</p>
        </li>`,
            )
            .join('')}</ol>`,
        number,
        'process-chapter',
    );
}
