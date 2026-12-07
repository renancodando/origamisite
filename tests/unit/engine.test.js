import assert from 'node:assert/strict';
import test from 'node:test';
import { getScrollFrame, transitionAt } from '../../src/animations/timeline.js';
import {
    createCreaseHistory,
    createCreaseMemory,
    createFoldSolver,
    createSheet,
    fillPoseAngles,
} from '../../src/engine/sheet.js';
// RNCWEB · física da folha

const chapters = [
    'entrada',
    'inicio',
    'servicos',
    'processo',
    'loja',
    'sobre',
    'avaliacoes',
    'contato',
    'transformacao',
];
const fractions = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
const tolerance = 1e-11;

function near(actual, expected) {
    assert.ok(
        Math.abs(actual - expected) < tolerance,
        `Esperava ${actual} a até ${tolerance} de ${expected}`,
    );
}

test('o intervalo local e o progresso global vêm apenas da posição de scroll', () => {
    const stops = [
        { id: 'inicio', y: 0 },
        { id: 'servicos', y: 800 },
        { id: 'processo', y: 1800 },
    ];
    assert.deepEqual(getScrollFrame(1300, stops), {
        from: 'servicos',
        to: 'processo',
        t: 0.5,
        progress: 1300 / 1800,
    });
    assert.deepEqual(getScrollFrame(800, stops), {
        from: 'servicos',
        to: 'processo',
        t: 0,
        progress: 800 / 1800,
    });
    assert.deepEqual(getScrollFrame(-50, stops), {
        from: 'inicio',
        to: 'inicio',
        t: 0,
        progress: 0,
    });
    assert.deepEqual(getScrollFrame(2000, stops), {
        from: 'processo',
        to: 'processo',
        t: 1,
        progress: 1,
    });
    assert.deepEqual(getScrollFrame(500, []), {
        from: 'entrada',
        to: 'entrada',
        t: 0,
        progress: 0,
    });
});

test('a coreografia permanece em leitura nos extremos e deforma no miolo', () => {
    assert.deepEqual(transitionAt(0.1), { outgoing: 1, conversion: 0, incoming: 0 });
    const middle = transitionAt(0.48);
    assert.equal(middle.outgoing, 0);
    assert.equal(middle.incoming, 0);
    assert.ok(middle.conversion > 0.9);
    const settled = transitionAt(0.9);
    near(settled.outgoing, 0);
    near(settled.conversion, 0);
    near(settled.incoming, 1);
});

test('a topologia tem IDs únicos, coordenadas UV e continuidade nas arestas de todas as poses', () => {
    const sheet = createSheet();
    const solver = createFoldSolver(sheet);
    const flat = solver.solve([]);
    assert.deepEqual(
        [sheet.vertices.length, sheet.faces.length, sheet.creases.length],
        [178, 121, 120],
        'a malha da folha mantém 178 vértices, 121 faces e 120 vincos',
    );
    for (const collection of [sheet.vertices, sheet.faces, sheet.creases]) {
        assert.equal(new Set(collection.map(({ id }) => id)).size, collection.length);
    }
    assert.ok(sheet.vertices.every(({ u, v }) => 0 <= u && u <= 1 && 0 <= v && v <= 1));

    const faceDistances = sheet.faces.map((face) => {
        const corners = flat[face.id];
        return corners.flatMap((first, index) => {
            return corners.slice(index + 1).map((second) => first.distanceTo(second));
        });
    });

    for (let index = 0; index < chapters.length - 1; index += 1) {
        const from = chapters[index];
        const to = chapters[index + 1];
        for (const t of fractions) {
            const angles = fillPoseAngles(sheet, { from, to, t });
            for (const crease of sheet.creases) {
                assert.ok(Math.abs(angles[crease.id]) <= crease.limit);
            }
            const coordinates = solver.solve(angles);
            near(solver.hingeError(), 0);
            for (const face of sheet.faces) {
                const corners = coordinates[face.id];
                const distances = corners.flatMap((first, corner) => {
                    return corners.slice(corner + 1).map((second) => first.distanceTo(second));
                });
                distances.forEach((distance, corner) =>
                    near(distance, faceDistances[face.id][corner]),
                );
            }
        }
    }
});

test('a pose reversível não perde a intensidade histórica do vinco', () => {
    const sheet = createSheet();
    const solver = createFoldSolver(sheet);
    const history = createCreaseHistory(sheet);
    const low = fillPoseAngles(sheet, { from: 'inicio', to: 'servicos', t: 0.1 });
    const high = fillPoseAngles(sheet, { from: 'inicio', to: 'servicos', t: 0.48 });
    const snapshot = () => solver.coordinates.map((face) => face.map((vertex) => vertex.toArray()));
    solver.solve(low);
    const first = snapshot();
    const initialCreases = Array.from(history.visit(low));
    solver.solve(high);
    const foldedCreases = Array.from(history.visit(high));
    assert.ok(foldedCreases.some((value, index) => value > initialCreases[index]));

    solver.solve(low);
    assert.deepEqual(snapshot(), first);
    assert.deepEqual(Array.from(history.visit(low)), foldedCreases);
    assert.ok(createCreaseHistory(sheet).values.every((value) => value === 0));
});

test('a folha de entrada é plana e a memória do vinco depende só da posição', () => {
    const sheet = createSheet();
    const flat = fillPoseAngles(sheet, { from: 'entrada', to: 'entrada', t: 0 });
    assert.ok(Array.from(flat).every((angle) => angle === 0));

    const memory = createCreaseMemory(sheet);
    assert.ok(Array.from(memory.at(0)).every((value) => value === 0));
    const middle = Array.from(memory.at(0.55));
    memory.at(1);
    memory.at(0.2);
    assert.deepEqual(Array.from(memory.at(0.55)), middle);
    assert.deepEqual(Array.from(createCreaseMemory(sheet).at(0.55)), middle);

    let previous = Array.from(memory.at(0));
    for (let step = 1; step <= 20; step += 1) {
        const current = Array.from(memory.at(step / 20));
        current.forEach((value, index) => assert.ok(value >= previous[index] - 1e-7));
        previous = current;
    }
    assert.ok(previous.some((value) => value > 0.2));
});
