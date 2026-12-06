import { icon } from '../components/icons.js';
import {
    clearContactResult,
    renderContactResult,
    showContactResult,
    validTextFields,
} from './shared.js';

export function renderDiagnosis() {
    return `<details id="pre-diagnostico" class="accordion-face diagnosis">
        <summary><span>${icon('diagnosis')} Iniciar pré-diagnóstico</span>${icon('plus', 'disclosure-icon')}</summary>
        <div class="local-fold">
            <p>As respostas ajudam a preparar o atendimento. A avaliação técnica é feita por um profissional.</p>
            <form data-diagnosis method="dialog">
                <p class="step-counter" role="status" data-step-counter>Etapa 1 de 4</p>
                <fieldset data-step>
                    <legend>Seu aparelho</legend>
                    <label>Tipo de aparelho
                        <select name="device" required>
                            <option value="">Selecione</option>
                            <option>Celular</option><option>Tablet</option><option>Outro</option>
                        </select>
                    </label>
                    <label>Marca e modelo <input name="model" autocomplete="off" required maxlength="100"></label>
                </fieldset>
                <fieldset data-step hidden disabled>
                    <legend>O que aconteceu?</legend>
                    <label>Sintoma principal <textarea name="symptom" required maxlength="600" rows="3"></textarea></label>
                </fieldset>
                <fieldset data-step hidden disabled>
                    <legend>Quando você precisa de atendimento?</legend>
                    <label>Urgência
                        <select name="urgency" required>
                            <option value="">Selecione</option>
                            <option>Assim que possível</option>
                            <option>Nos próximos dias</option>
                            <option>Sem urgência</option>
                        </select>
                    </label>
                </fieldset>
                <fieldset data-step hidden disabled>
                    <legend>Resumo para atendimento</legend>
                    <dl class="diagnosis-summary">
                        <dt>Aparelho</dt><dd data-summary="device"></dd>
                        <dt>Marca e modelo</dt><dd data-summary="model"></dd>
                        <dt>Sintoma</dt><dd data-summary="symptom"></dd>
                        <dt>Urgência</dt><dd data-summary="urgency"></dd>
                    </dl>
                </fieldset>
                <div class="form-buttons">
                    <button type="button" class="chapter-action chapter-action-secondary" data-previous-step hidden>Voltar</button>
                    <button type="submit" class="chapter-action" data-next-step>Continuar</button>
                </div>
                ${renderContactResult()}
            </form>
        </div>
    </details>`;
}

export function mountDiagnosis(root, business) {
    const form = root.querySelector('[data-diagnosis]');
    if (!form) return;
    const steps = [...form.querySelectorAll('[data-step]')];
    const previous = form.querySelector('[data-previous-step]');
    const next = form.querySelector('[data-next-step]');
    const counter = form.querySelector('[data-step-counter]');
    const fields = ['device', 'model', 'symptom', 'urgency'];
    const read = (field) => form.elements.namedItem(field).value.trim();
    let step = 0;

    function goTo(index) {
        step = index;
        steps.forEach((fieldset, position) => {
            fieldset.hidden = position !== step;
            fieldset.disabled = fieldset.hidden;
        });
        const last = step === steps.length - 1;
        previous.hidden = step === 0;
        next.textContent = last ? 'Preparar mensagem' : 'Continuar';
        counter.textContent = `Etapa ${step + 1} de ${steps.length}`;
        if (last) {
            for (const field of fields) {
                form.querySelector(`[data-summary="${field}"]`).textContent = read(field);
            }
        } else {
            clearContactResult(form);
        }
        (steps[step].querySelector('input,select,textarea') ?? next).focus({ preventScroll: true });
    }

    form.addEventListener('input', (event) => event.target.setCustomValidity(''));
    previous.addEventListener('click', () => goTo(step - 1));
    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (step < steps.length - 1) {
            const textFields = step === 0 ? ['model'] : step === 1 ? ['symptom'] : [];
            if (!validTextFields(form, textFields)) return;
            goTo(step + 1);
            return;
        }
        showContactResult(
            form,
            business,
            `Olá! Gostaria de consultar assistência técnica.\nAparelho: ${read('device')}\nMarca e modelo: ${read('model')}\nSintoma: ${read('symptom')}\nUrgência: ${read('urgency')}`,
        );
    });
}
