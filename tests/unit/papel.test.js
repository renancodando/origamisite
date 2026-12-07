// RNCWEB · rigidez das dobras da escultura
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { geometriaDoPapel } from '../../src/components/escultura.js';

const { lerCaminho, contornos, vinco, girar, compor, aplicar3d } = geometriaDoPapel;

const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0));
const perto = (a, b, erro = 1e-9) => assert.ok(Math.abs(a - b) <= erro, `${a} ≠ ${b}`);

test('o caminho relativo vira vértices absolutos, inclusive depois de curva', () => {
    const segmentos = lerCaminho('m10 20 5-5q2 0 4 4l-9 1Zm100 0 3 3-3 3Z');
    const [primeiro, segundo] = contornos(segmentos);
    assert.deepEqual(primeiro, [
        [10, 20],
        [15, 15],
        [19, 19],
        [10, 20],
    ]);
    assert.deepEqual(segundo, [
        [110, 20],
        [113, 23],
        [110, 26],
    ]);
    assert.equal(lerCaminho('M0 0 A5 5 0 0 1 10 10'), null);
});

test('dobrar em 0° não move nada e em 180° espelha a aba sobre o vinco, com o verso para cima', () => {
    const eixo = vinco([0, 0], [1, 0], [0, 10]);
    const aberta = girar(eixo, 0, 0.7);
    for (const ponto of [
        [3, 4],
        [-2, 9],
    ])
        assert.deepEqual(
            aplicar3d(aberta, ponto).map((v) => v + 0),
            [...ponto, 0],
        );

    const fechada = girar(eixo, 180, 0.7);
    const [x, y, z] = aplicar3d(fechada, [3, 4]);
    perto(x, 3);
    perto(y, -4);
    perto(z, 0.7);
    perto(fechada[8], -1);
});

test('a meio caminho a aba sai do plano na direção de quem olha', () => {
    const eixo = vinco([5, 5], [0, 1], [20, 5]);
    const [, , z] = aplicar3d(girar(eixo, 90, 0), [15, 5]);
    perto(z, 10);
});

test('uma cadeia de dobras preserva todas as distâncias do papel', () => {
    const pai = vinco([0, 0], [Math.SQRT1_2, Math.SQRT1_2], [5, -5]);
    const filho = vinco([10, -4], [0.6, 0.8], [20, -10]);
    const pontos = [
        [10, -4],
        [16, 3.8],
        [22, -12],
        [13, -9],
    ];
    for (const [a, b] of [
        [37, 141],
        [90, 90],
        [170, 12],
    ]) {
        const m = compor(girar(pai, a, 0), girar(filho, b, 0));
        const movidos = pontos.map((ponto) => aplicar3d(m, ponto));
        for (let i = 0; i < pontos.length; i += 1)
            for (let j = i + 1; j < pontos.length; j += 1)
                perto(distancia(movidos[i], movidos[j]), distancia(pontos[i], pontos[j]), 1e-9);
    }
});
