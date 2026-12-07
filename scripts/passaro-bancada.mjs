// RNCWEB | Ensaio prolongado, réplicas e medições do grou
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { setTimeout as aguardar } from 'node:timers/promises';
import { chromium } from 'playwright';

const url = process.env.ORIGAMI_BASE_URL ?? 'http://127.0.0.1:3000/';
const segundos = Number(process.env.ORIGAMI_PASSARO_SEGUNDOS ?? 600);
const saida = resolve(process.env.ORIGAMI_PASSARO_SAIDA ?? 'artifacts/passaro-bancada.json');
const modoGPU = process.env.ORIGAMI_PASSARO_GPU ?? 'software';
assert.ok(['software', 'hardware'].includes(modoGPU), 'GPU: software ou hardware');
assert.ok(Number.isFinite(segundos) && segundos > 0, 'Duração inválida');
await mkdir(dirname(saida), { recursive: true });
const navegador = await chromium.launch({
    executablePath:
        process.env.ORIGAMI_CHROMIUM ||
        (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args:
        modoGPU === 'software'
            ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
            : ['--enable-gpu'],
});

const perfil = [
    { width: 1536, height: 864, etapa: 'desktop-hero' },
    { width: 390, height: 844, etapa: 'mobile-hero' },
    { width: 844, height: 390, etapa: 'mobile-paisagem' },
    { width: 3440, height: 1440, etapa: 'ultrawide' },
];
const erros = [];
const amostras = [];
let renderer;

try {
    const pagina = await navegador.newPage({
        viewport: { width: perfil[0].width, height: perfil[0].height },
    });
    const sessao = await pagina.context().newCDPSession(pagina);
    pagina.on('pageerror', (erro) => erros.push(erro.message));
    pagina.on('console', (mensagem) => {
        if (mensagem.type() === 'error') erros.push(mensagem.text());
    });
    await pagina.addInitScript(() => {
        const aleatorio = Crypto.prototype.getRandomValues;
        Crypto.prototype.getRandomValues = function (vetor) {
            if (vetor instanceof Uint32Array && vetor.length === 1) {
                vetor[0] = 347;
                return vetor;
            }
            return aleatorio.call(this, vetor);
        };
    });
    await pagina.goto(url);
    await pagina.evaluate(async () => {
        await document.fonts.ready;
        const hero = document.querySelector('#inicio');
        scrollTo(
            0,
            Math.ceil((hero.offsetHeight - hero.querySelector('.hero-pin').offsetHeight) * 0.6) + 1,
        );
    });
    await pagina.waitForFunction(
        () => document.querySelector('svg.passaro').dataset.renderizador === 'webgl',
    );
    await pagina.evaluate(() => {
        const grou = document.querySelector('svg.passaro');
        const dados = {
            estados: new Set(),
            pousos: new Set(),
            intervalos: [],
            amostras: 0,
            maiorDeslocamento: 0,
            anterior: performance.now(),
            ultima: null,
        };
        window.rncwebEnsaio = dados;
        new MutationObserver(() => {
            if (grou.dataset.autonomo !== 'true') return;
            const [x, y] = grou.dataset.posicao.split(',').map(Number);
            const agora = performance.now();
            dados.estados.add(grou.dataset.etapa);
            if (grou.dataset.etapa === 'repouso') dados.pousos.add(grou.dataset.ancora);
            if (dados.ultima) {
                const delta = Math.hypot(x - dados.ultima.x, y - dados.ultima.y);
                dados.maiorDeslocamento = Math.max(dados.maiorDeslocamento, delta);
            }
            dados.intervalos.push(agora - dados.anterior);
            dados.anterior = agora;
            if (dados.intervalos.length > 4000) dados.intervalos.shift();
            dados.ultima = { x, y };
            dados.amostras += 1;
        }).observe(grou, { attributes: true, attributeFilter: ['data-posicao'] });
    });
    renderer = await pagina.evaluate(() => {
        const canvas = document.querySelector('.passaro-gpu');
        const ctx = canvas.getContext('webgl2');
        const info = ctx.getExtension('WEBGL_debug_renderer_info');
        return info ? ctx.getParameter(info.UNMASKED_RENDERER_WEBGL) : null;
    });
    if (modoGPU === 'hardware') {
        assert.ok(
            renderer && !/swiftshader|llvmpipe|softpipe|software|lavapipe|basic render/i.test(renderer),
            `GPU física não confirmada: ${renderer}`,
        );
    }
    const inicio = performance.now();
    const divisao = segundos / 4;
    const duracao = Math.max(1, Math.min(30, divisao / 2));
    let modo = 0;
    while ((performance.now() - inicio) / 1000 < segundos) {
        const elapsed = (performance.now() - inicio) / 1000;
        const desejado = Math.min(3, Math.floor(elapsed / divisao));
        if (modo !== desejado) {
            const { width, height } = perfil[desejado];
            await pagina.setViewportSize({ width, height });
            modo = desejado;
        }
        await aguardar(Math.min(duracao, Math.max(0.1, segundos - elapsed)) * 1000);
        const dados = await pagina.evaluate(() => {
            const grou = document.querySelector('svg.passaro');
            const dados = window.rncwebEnsaio;
            const frames = dados.intervalos.splice(0).sort((a, b) => a - b);
            const canvas = document.querySelector('.passaro-gpu');
            const cena = document.querySelector('.passaro-camada');
            return {
                modo: grou.dataset.renderizador,
                desenhos: Number(canvas.dataset.desenhos),
                geometrias: Number(canvas.dataset.geometrias),
                triangulos: Number(canvas.dataset.triangulos),
                chamadas: Number(canvas.dataset.chamadas),
                resolucao: Number(canvas.dataset.resolucao),
                p50: frames[Math.floor(frames.length * 0.5)] ?? 0,
                atualizacoesPorSegundo: frames.length
                    ? (1000 * frames.length) / frames.reduce((soma, valor) => soma + valor, 0)
                    : null,
                p95: frames[Math.floor(frames.length * 0.95)] ?? 0,
                intervaloTotal: frames.reduce((soma, valor) => soma + valor, 0),
                frames: frames.length,
                estados: [...dados.estados],
                pousos: [...dados.pousos],
                maiorDeslocamento: dados.maiorDeslocamento,
                elementos: cena.querySelectorAll('*').length,
                largura: innerWidth,
                overflow: document.documentElement.scrollWidth - innerWidth,
            };
        });
        await sessao.send('HeapProfiler.collectGarbage');
        const heap = await sessao.send('Runtime.getHeapUsage');
        amostras.push({
            ...dados,
            heapBytesAposGC: heap.usedSize,
            etapa: perfil[modo].etapa,
            segundos: (performance.now() - inicio) / 1000,
        });
        console.log(JSON.stringify(amostras.at(-1)));
    }

    assert.equal(erros.length, 0, erros.join('\n'));
    assert.ok(amostras.every((item) => item.modo === 'webgl' && item.triangulos > 100));
    assert.equal(new Set(amostras.map((item) => item.elementos)).size, 1);
    assert.equal(new Set(amostras.map((item) => item.geometrias)).size, 1);
    assert.ok(amostras.every((item) => item.overflow <= 1));
    for (const { etapa } of perfil) {
        const resolucoes = amostras
            .filter((item) => item.etapa === etapa)
            .map((item) => item.resolucao);
        assert.ok(new Set(resolucoes).size <= 1, `o buffer mudou no perfil ${etapa}`);
    }
    if (segundos >= 120) {
        const ultima = amostras.at(-1);
        assert.ok(ultima.estados.includes('voando') || ultima.estados.includes('planando'));
        assert.ok(ultima.pousos.length > 1, `pousos registrados: ${ultima.pousos.join(', ')}`);
    }
} finally {
    await writeFile(
        saida,
        JSON.stringify(
            {
                navegador: navegador.version(),
                url,
                segundos,
                modoGPU,
                renderer,
                duracaoObservada: amostras.at(-1)?.segundos ?? 0,
                apoiosDistintos: amostras.at(-1)?.pousos ?? [],
                amostras,
                erros,
            },
            null,
            2,
        ) + '\n',
    );
    await navegador.close();
}
