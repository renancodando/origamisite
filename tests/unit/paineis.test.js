// RNCWEB · geometria da sanfona: plano, poses e continuidade dos vincos
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planejar, posar } from '../../src/components/paineis.js';

const perto = (a, b, tolerancia = 1e-9) => Math.abs(a - b) <= tolerancia;
const levar = ({ a, b, tu, tz }, u) => [a * u + tu, b * u + tz];

test('o plano dobra tira comprida no comprimento e só aceita número par de painéis', () => {
    assert.equal(planejar('baixo', 6, 40), null);
    assert.equal(planejar('baixo', 12, 12), null);
    assert.deepEqual(planejar('baixo', 476, 71), {
        eixo: 'x',
        fim: false,
        n: 4,
        passo: 119,
        comprimento: 476,
        largura: 476,
        altura: 71,
    });
    const cartao = planejar('direita', 300, 200);
    assert.equal(cartao.eixo, 'x');
    assert.equal(cartao.fim, true);
    assert.equal(cartao.n, 4);
    const coluna = planejar('esquerda', 60, 300);
    assert.equal(coluna.eixo, 'y');
    assert.equal(planejar('cima', 120, 90).n, 2);
    for (const dobra of ['baixo', 'cima', 'esquerda', 'direita'])
        for (const [w, h] of [
            [40, 30],
            [260, 80],
            [90, 600],
        ])
            assert.equal(planejar(dobra, w, h).n % 2, 0);
});

test('aberta, a sanfona é identidade; fechada, o último painel deita de verso sobre a âncora', () => {
    for (const plano of [planejar('baixo', 476, 71), planejar('direita', 300, 200)]) {
        const { paineis, dobraMaior, ativo } = posar(plano, 1);
        assert.equal(dobraMaior, 0);
        assert.equal(ativo, -1);
        for (const painel of paineis) {
            assert.ok(perto(painel.a, 1) && perto(painel.b, 0));
            assert.ok(perto(painel.tu, 0, 1e-6) && perto(painel.tz, 0, 1e-6));
        }
    }
    for (const plano of [planejar('esquerda', 120, 40), planejar('direita', 120, 40)]) {
        const { paineis, dobraMaior } = posar(plano, 0);
        const [painel] = paineis;
        assert.ok(perto(dobraMaior, Math.PI));
        assert.ok(perto(painel.a, -1));
        const ancora = plano.fim ? [plano.passo, plano.comprimento] : [0, plano.passo];
        const faixa = plano.fim ? [0, plano.passo] : [plano.passo, plano.comprimento];
        const pontas = faixa.map((u) => levar(painel, u)[0]).sort((x, y) => x - y);
        assert.ok(perto(pontas[0], ancora[0], 1e-6) && perto(pontas[1], ancora[1], 1e-6));
        assert.ok(levar(painel, faixa[0])[1] > 0, 'o verso fica por cima, não atravessa o papel');
    }
});

test('em qualquer pose os painéis são rígidos e cada vinco fica colado ao vizinho', () => {
    for (const plano of [
        planejar('baixo', 476, 71),
        planejar('direita', 300, 200),
        planejar('cima', 100, 60),
    ]) {
        const { passo, n, fim, comprimento } = plano;
        for (let q = 0; q <= 1; q += 0.05) {
            const { paineis } = posar(plano, q);
            assert.equal(paineis.length, n - 1);
            let anterior = { a: 1, b: 0, tu: 0, tz: 0 };
            for (const painel of paineis) {
                assert.ok(perto(painel.a ** 2 + painel.b ** 2, 1, 1e-9));
                const vinco = fim ? comprimento - painel.k * passo : painel.k * passo;
                const [u1, z1] = levar(anterior, vinco);
                const [u2, z2] = levar(painel, vinco);
                // a única folga entre vizinhos é a espessura do papel no vinco
                assert.ok(Math.hypot(u2 - u1, z2 - z1) <= 0.9 + 1e-9, `q=${q} k=${painel.k}`);
                anterior = painel;
            }
        }
    }
});

test('o vinco ativo avança em ordem conforme a sanfona abre', () => {
    const plano = planejar('baixo', 476, 71);
    let ultimo = 0;
    for (let q = 0.01; q < 1; q += 0.01) {
        const { ativo } = posar(plano, q);
        if (ativo < 0) continue;
        assert.ok(ativo >= ultimo, `q=${q.toFixed(2)}`);
        ultimo = ativo;
    }
    assert.equal(ultimo, plano.n - 1);
});
