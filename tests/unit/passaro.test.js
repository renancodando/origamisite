// RNCWEB | Simulação reproduzível do grou
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { criarVoo } from '../../src/components/passaro/voo.js';
import { criarGrade, espacoVisivel } from '../../src/components/passaro/ambiente.js';

const pousos = [
    { id: 'origem', x: 300, y: 250, apoio: true },
    { id: 'galho', x: 500, y: 290, apoio: true, rumo: Math.PI },
    { id: 'aba', x: 170, y: 465, apoio: true },
    { id: 'vinco', x: 420, y: 630, apoio: true },
];
const ambiente = {
    largura: 640,
    altura: 740,
    raio: 24,
    revisao: 1,
    pousos,
    alvos: [
        { id: 'ar-1', x: 490, y: 130 },
        { id: 'ar-2', x: 240, y: 120 },
        { id: 'ar-3', x: 130, y: 310 },
        { id: 'ar-4', x: 540, y: 540 },
        { id: 'ar-5', x: 140, y: 640 },
    ],
    apoio: (id) => pousos.find((local) => local.id === id),
    rota: (_, destino) => [destino],
    evitar(_, _y, _vx, _vy, forca) {
        forca.x = 0;
        forca.y = 0;
    },
};

function simular(semente, segundos = 600) {
    const voo = criarVoo({ semente, origem: pousos[0] });
    const estados = new Set();
    const locais = new Set();
    const retratos = [];
    let maiorPasso = 0;
    let anterior = voo.corpo;
    let ultimoLugar = '';
    let decolagens = 0;
    for (let i = 0; i < segundos * 60; i += 1) {
        const pose = voo.avancar(1 / 60, ambiente);
        estados.add(pose.estado);
        maiorPasso = Math.max(maiorPasso, Math.hypot(pose.x - anterior.x, pose.y - anterior.y));
        assert.ok([pose.x, pose.y, pose.z, pose.rumo, pose.asa].every(Number.isFinite));
        if (pose.pouso) {
            if (ultimoLugar !== pose.pouso.id) {
                locais.add(pose.pouso.id);
                assert.ok(Math.hypot(pose.x - pose.pouso.x, pose.y - pose.pouso.y) < 2);
            }
            ultimoLugar = pose.pouso.id;
        }
        if (pose.estado === 'decolando' && anterior.estado !== 'decolando') decolagens += 1;
        if (i % 60 === 0) retratos.push([pose.estado, Math.round(pose.x), Math.round(pose.y)]);
        anterior = { x: pose.x, y: pose.y, estado: pose.estado };
    }
    return { voo, estados, locais, retratos, maiorPasso, decolagens };
}

test('o grou alterna exploração, planeio e pousos por dez minutos sem crescimento da memória', () => {
    const { voo, estados, locais, maiorPasso, decolagens } = simular(347);
    assert.ok(estados.has('decolando'));
    assert.ok(estados.has('planando'));
    assert.ok(estados.has('aproximando'));
    assert.ok(decolagens > 3, `decolagens ${decolagens}`);
    assert.ok(locais.size >= 3, `pousos ${[...locais]}`);
    assert.ok(maiorPasso < 10, `maior incremento ${maiorPasso}`);
    const m = voo.memoria;
    assert.equal(m.regioes.length, 48);
    assert.ok(m.pousos.length <= 10 && m.caminhos.length <= 20 && m.obstaculos.length <= 16);
    assert.ok(m.rumos.length <= 12 && m.condutas.length <= 12 && m.abandonos.length <= 12);
});

test('sementes controlam a reprodução enquanto outras sessões mudam a trajetória', () => {
    const a = simular(17, 45).retratos;
    assert.deepEqual(a, simular(17, 45).retratos);
    assert.notDeepEqual(a, simular(1603, 45).retratos);
});

test('a rota desvia de caixas e permanece navegável quando o obstáculo muda', () => {
    const grade = criarGrade();
    const origem = { x: 85, y: 230 };
    const chegada = { x: 570, y: 230 };
    const parede = { l: 245, r: 405, t: 115, b: 370 };
    grade.reconstruir({ largura: 640, altura: 620, topo: 50, raio: 20 }, [parede]);
    const trajeto = grade.rota(origem, chegada);
    assert.ok(trajeto.length > 1);
    let ponto = origem;
    for (const seguinte of trajeto) {
        for (let t = 0.05; t <= 1; t += 0.05) {
            const x = ponto.x + (seguinte.x - ponto.x) * t;
            const y = ponto.y + (seguinte.y - ponto.y) * t;
            assert.ok(x <= parede.l || x >= parede.r || y <= parede.t || y >= parede.b);
        }
        ponto = seguinte;
    }
    assert.deepEqual(trajeto.at(-1), chegada);
    grade.reconstruir({ largura: 640, altura: 620, topo: 50, raio: 20 }, []);
    assert.deepEqual(grade.rota(origem, chegada), [chegada]);
});

test('o recorte protege a união das caixas e preserva as laterais livres', () => {
    const visivel = espacoVisivel(
        [
            { l: 16, r: 48, t: 20, b: 40 },
            { l: 30, r: 70, t: 20, b: 40 },
        ],
        90,
        60,
        5,
    );
    assert.match(visivel, /M0,20H16V40H0Z/);
    assert.match(visivel, /M70,20H90V40H70Z/);
    assert.doesNotMatch(visivel, /M(?:30|48),20H/);
});

test('voltar à folha conserva a memória da visita ao reabrir', () => {
    const { voo } = simular(189, 42);
    const vistos = [...voo.memoria.regioes];
    const pousos = [...voo.memoria.pousos];
    voo.retomar(ambiente.pousos[0]);
    assert.equal(voo.corpo.estado, 'repouso');
    assert.deepEqual([...voo.memoria.regioes], vistos);
    assert.deepEqual(voo.memoria.pousos, pousos);
});

test('a malha exportada contém espessura e juntas para ambos os lados', () => {
    const modelo = JSON.parse(
        readFileSync(
            new URL('../../src/assets/geometry/passaro-modelo.json', import.meta.url),
            'utf8',
        ),
    );
    const vistos = new Set();
    let triangulos = 0;
    for (const peca of modelo) {
        assert.ok(peca.parent === null || vistos.has(peca.parent));
        assert.equal(peca.pivot.length, 3);
        assert.ok(peca.pivot.every(Number.isFinite));
        for (const pontos of Object.values(peca.surfaces)) {
            assert.equal(pontos.length % 9, 0);
            assert.ok(pontos.every(Number.isFinite));
            triangulos += pontos.length / 9;
        }
        vistos.add(peca.id);
    }
    assert.equal(triangulos, 236);
    for (const nome of [
        'asa-direita',
        'asa-esquerda',
        'ponta-direita',
        'ponta-esquerda',
        'pescoco',
        'cabeca',
        'cauda',
    ])
        assert.ok(vistos.has(nome), nome);
    const asa = modelo.find((peca) => peca.id === 'asa-direita').surfaces;
    assert.ok(asa.borda.length > 0);
});
