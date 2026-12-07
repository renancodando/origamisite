import { expect, test } from '@playwright/test';
import { disableWebGL, openSite } from './support.js';

test.beforeEach(async ({ page }) => {
    await disableWebGL(page);
});

async function chooseFirstOption(select) {
    const value = await select.locator('option').evaluateAll((options) => {
        return options.find((option) => option.value && !option.disabled)?.value;
    });
    expect(value).toBeTruthy();
    await select.selectOption(value);
}

test('detalhes de serviços abrem pelo teclado e fecham devolvendo o foco', async ({ page }) => {
    await openSite(page, '#servicos');
    const services = page.locator('#servicos');
    const service = services.locator('[data-service-toggle]').filter({ hasText: 'Troca de Tela' });
    await service.focus();
    await page.keyboard.press('Enter');
    await expect(service).toHaveAttribute('aria-expanded', 'true');
    await expect(services.getByRole('heading', { name: 'Sintomas' })).toBeVisible();
    await expect(services.getByRole('heading', { name: 'O serviço' })).toBeVisible();
    await services.getByRole('button', { name: 'Fechar detalhes' }).click();
    await expect(service).toHaveAttribute('aria-expanded', 'false');
    await expect(service).toBeFocused();
});

test('pré-diagnóstico retém respostas ao voltar e monta resumo local', async ({ page }) => {
    await openSite(page, '#servicos');
    const diagnosis = page.locator('#pre-diagnostico');
    await diagnosis.getByText('Iniciar pré-diagnóstico', { exact: true }).click();
    await chooseFirstOption(diagnosis.getByRole('combobox', { name: 'Tipo de aparelho' }));
    const model = diagnosis.getByRole('textbox', { name: 'Marca e modelo' });
    await model.fill('Modelo de teste');
    const next = diagnosis.getByRole('button', { name: 'Continuar' });
    await next.click();
    const symptom = diagnosis.getByRole('textbox', { name: 'Sintoma principal' });
    await symptom.fill('A tela perdeu a resposta ao toque.');
    await diagnosis.getByRole('button', { name: 'Voltar' }).click();
    await expect(model).toHaveValue('Modelo de teste');
    await next.click();
    await expect(symptom).toHaveValue('A tela perdeu a resposta ao toque.');
    await next.click();
    await chooseFirstOption(diagnosis.getByRole('combobox', { name: 'Urgência' }));
    await next.click();
    await expect(diagnosis.getByText('Resumo para atendimento', { exact: true })).toBeVisible();
    await expect(diagnosis.getByText(/modelo de teste/i)).toBeVisible();
    await diagnosis.getByRole('button', { name: 'Preparar mensagem' }).click();
    await expect(diagnosis.locator('.form-output').getByRole('status')).toContainText(
        /whatsapp|demonstração/i,
    );
});

test('catálogo lida com busca vazia, restauração, detalhes e filtros', async ({ page }) => {
    await openSite(page, '#catalogo');
    const store = page.locator('#loja');
    const search = store.getByRole('searchbox', { name: 'Buscar por nome ou modelo' });
    const grid = store.locator('[data-product-grid]');
    const cards = grid.locator('article[data-product-id]');
    await expect(cards.first()).toBeVisible();

    await search.fill('produto impossível — teste de busca');
    await expect(store.getByText(/Nenhum produto encontrado/)).toBeVisible();
    await expect(cards).toHaveCount(0);
    await store.getByRole('button', { name: 'Limpar filtros' }).last().click();
    await expect(search).toBeEmpty();
    await expect(cards.first()).toBeVisible();

    await store.getByRole('button', { name: 'Acessórios', exact: true }).click();
    const accessories = store.getByRole('button', { name: 'Acessórios', exact: true });
    await expect(accessories).toHaveAttribute('aria-pressed', 'true');
    await expect(cards.first()).toBeVisible();
    await cards
        .first()
        .getByRole('button', { name: /ver detalhes/i })
        .click();
    await expect(store.locator('[data-product-details]').first()).toBeVisible();
    await store.getByRole('button', { name: 'Voltar aos produtos' }).click();
    await expect(accessories).toHaveAttribute('aria-pressed', 'true');
    await expect(cards.first()).toBeVisible();
});

test('FAQ responde ao teclado e o formulário de contato preserva a validação do navegador', async ({
    page,
}) => {
    await openSite(page, '#avaliacoes');
    const question = page
        .locator('#faq details:not([data-dobra-clone])')
        .filter({ hasText: 'Qual é o prazo do reparo?' });
    await question.locator('summary').focus();
    await page.keyboard.press('Space');
    await expect(question).toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(question).not.toHaveAttribute('open', '');

    await openSite(page, '#contato');
    const contact = page.locator('#contato form:not([data-dobra-clone])');
    const submit = contact.getByRole('button', { name: 'Preparar mensagem' });
    expect(await contact.evaluate((node) => node.checkValidity())).toBe(false);
    await contact.getByRole('textbox', { name: 'Aparelho ou modelo' }).fill('Aparelho de teste');
    await contact.locator('select[name=service]').selectOption('troca-de-tela');
    await contact
        .getByRole('textbox', { name: 'Descreva o problema' })
        .fill('Aparelho demora a carregar em rede elétrica.');
    await submit.click();
    await expect(contact.getByRole('status')).toContainText(/whatsapp|demonstração/i);
    expect(await contact.evaluate((node) => node.checkValidity())).toBe(true);
});
