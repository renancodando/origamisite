// RNCWEB | OrigamiSite
import {
    faixa,
    getScrollFrame,
    suave,
    suaveSaida,
    TRILHO_DA_HEROI,
} from '../animations/timeline.js';
import { theme } from '../config/theme.js';
import { criarCapa } from './capa.js';
import { criarFaces, marcarFluxo } from './dobras.js';
import { criarEscultura } from './escultura.js';
import { criarPassaro } from './passaro.js';

const { formacao: FORMACAO, leitura: LEITURA, dolly: DOLLY } = TRILHO_DA_HEROI;

export function mountJourney(root) {
    const html = document.documentElement;
    const header = root.querySelector('.site-header');
    const hero = root.querySelector('#inicio');
    const pin = hero.querySelector('.hero-pin');
    const folha = pin.querySelector('.folha');
    const stage = folha.querySelector('.paper-stage');
    const canvas = stage.querySelector('canvas');
    const relevo = hero.querySelector('.hero-relief');
    const trilhoDaCapa = hero.querySelector('.capa-trilho');
    const chapters = [...root.querySelectorAll('main > [data-chapter]')];
    const indexed = new Map(chapters.map((chapter, i) => [chapter.dataset.chapter, i]));
    const links = root.querySelectorAll('[data-nav]');
    const counter = root.querySelector('[data-journey-current]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const panorama = root.querySelector('#transformacao .hero-compact');

    marcarFluxo(root);
    const faces = criarFaces(root, { heroi: hero });
    const escultura = criarEscultura(hero.querySelector('.hero-art svg'));
    const esculturaFinal = criarEscultura(panorama?.querySelector('.hero-art svg'));
    // ilustrações dos capítulos: a face que carrega a cena dá o q; dentro dela as esculturas dobram sozinhas
    const cenas = new Map();
    // a geometria das esculturas se lê no ócio, sem escrever no DOM: a hero primeiro, depois a cena mais perto da tela
    const ocioso = window.requestIdleCallback ?? ((tarefa) => setTimeout(tarefa, 60));
    let ocioAgendado = false;
    function aquecerNoOcio(prazo) {
        ocioAgendado = false;
        const meio = scrollY + innerHeight / 2;
        const fila = [
            escultura,
            ...[...cenas.values()]
                .sort(
                    (a, b) =>
                        Math.abs((a.centro ?? meio) - meio) - Math.abs((b.centro ?? meio) - meio),
                )
                .map((cena) => cena.escultura),
            esculturaFinal,
        ];
        if (fila.some((alvo) => !alvo.aquecer(prazo))) agendarOcio();
    }
    function agendarOcio() {
        if (ocioAgendado) return;
        ocioAgendado = true;
        ocioso(aquecerNoOcio, { timeout: 2000 });
    }
    function varrerCenas() {
        for (const svg of root.querySelectorAll('svg.origami-scene')) {
            if (!cenas.has(svg)) cenas.set(svg, { escultura: criarEscultura(svg), centro: null });
        }
        for (const [svg, cena] of cenas) {
            if (!svg.isConnected) cenas.delete(svg);
            else cena.face = faces.cadeia(svg)[0];
        }
        agendarOcio();
    }
    varrerCenas();
    const passaro = criarPassaro(root, schedule);
    const capa = criarCapa(pin);

    // y0 é onde a formação começa: antes dele fica o trecho da capa, que abre a carta com a marca
    const medida = { capa: 0, y0: 0, trecho: 1, formacao: 1, leitura: 0, saida: 1, fimHeroi: 0 };
    const viewport = { largura: innerWidth, altura: innerHeight };
    let stops = [];
    let cabecalho = 0;
    let maximo = 0;
    let escala = 0.56;
    let engine;
    let enginePromise;
    let lastY = -1;
    let lastFrame;
    let lastActive;
    let scheduled = 0;
    let needsMeasures = true;
    let preserveProgress = false;
    let focadas = [];
    let estado = { uForma: 0, uSaida: 0 };

    function measure() {
        viewport.largura = innerWidth;
        viewport.altura = innerHeight;
        cabecalho = header.offsetHeight;
        maximo = Math.max(0, document.documentElement.scrollHeight - innerHeight);
        const topoHeroi = faces.topoNoDocumento(hero);
        medida.capa = trilhoDaCapa?.offsetHeight ?? 0;
        medida.y0 = Math.max(0, topoHeroi - cabecalho) + medida.capa;
        medida.trecho = Math.max(1, hero.offsetHeight - pin.offsetHeight - medida.capa);
        medida.formacao = medida.trecho * FORMACAO;
        medida.leitura = medida.trecho * LEITURA;
        medida.saida = Math.max(1, medida.trecho - medida.formacao - medida.leitura);
        medida.fimHeroi = topoHeroi + hero.offsetHeight;
        escala = parseFloat(getComputedStyle(folha).getPropertyValue('--folha-escala')) || 0.56;
        const next = chapters.map((chapter) => ({
            id: chapter.dataset.chapter,
            y: Math.max(
                0,
                Math.min(maximo, Math.round(faces.topoNoDocumento(chapter) - cabecalho)),
            ),
        }));
        if (!reduced.matches && next.length > 1) {
            next[0] = { id: 'inicio', y: Math.round(medida.y0 + medida.formacao) };
            next.unshift({ id: 'entrada', y: medida.y0 - medida.capa });
        }
        stops = next;
        faces.medir(viewport);
        // centro de cada cena com as faces planas: é ele que diz quando a escultura está à vista
        html.classList.add('medindo');
        for (const [svg, cena] of cenas) {
            const caixa = svg.getBoundingClientRect();
            cena.centro = caixa.height ? caixa.top + scrollY + caixa.height / 2 : null;
        }
        html.classList.remove('medindo');
        capa.medir();
        passaro.medir({ cabecalho, viewport, medida, capitulos: chapters });
        if (
            preserveProgress &&
            lastFrame &&
            !root.querySelector(':is(input, select, textarea):focus')
        ) {
            const start = stops.find((stop) => stop.id === lastFrame.from);
            const end = stops.find((stop) => stop.id === lastFrame.to);
            if (start && end)
                scrollTo({ top: start.y + (end.y - start.y) * lastFrame.t, behavior: 'instant' });
        }
        preserveProgress = false;
        needsMeasures = false;
        lastY = -1;
        if (engine) engine.resize(canvas.clientWidth, canvas.clientHeight);
    }

    function pintarFolha(uForma) {
        const k = suaveSaida(faixa(uForma, 0, DOLLY));
        if (k >= 1) {
            folha.style.transform = 'none';
            folha.style.boxShadow = 'none';
            return;
        }
        const resto = 1 - k;
        folha.style.transform = `translateY(${(-cabecalho / 2) * resto}px) perspective(1600px) rotateX(${9 * resto}deg) scale(${escala + (1 - escala) * k})`;
        folha.style.boxShadow = `0 ${34 * resto}px ${64 * resto}px -${26 * resto}px rgb(66 50 34 / ${0.36 * resto}), 0 ${3 * resto}px ${9 * resto}px rgb(66 50 34 / ${0.14 * resto})`;
    }

    function quadroDoMotor(uForma, uSaida) {
        if (uSaida > 0) {
            return [
                { from: 'entrada', to: 'inicio', t: 1 - uSaida, progress: 0 },
                { formacao: 1 - 0.68 * suave(uSaida), memoria: 1 },
            ];
        }
        if (uForma >= 1) return [{ from: 'inicio', to: 'inicio', t: 1, progress: 0 }, {}];
        return [
            { from: 'entrada', to: 'inicio', t: uForma, progress: 0 },
            { formacao: suave(faixa(uForma, 0.015, 0.16)), memoria: uForma },
        ];
    }

    function paint(agora = performance.now()) {
        scheduled = 0;
        if (document.hidden) return;
        if (needsMeasures) measure();
        const y = scrollY;
        if (y === lastY) {
            passaro.avancar(agora);
            return;
        }
        lastY = y;
        const frame = getScrollFrame(y, stops);
        lastFrame = frame;
        stage.dataset.from = frame.from;
        stage.dataset.to = frame.to;
        stage.dataset.pose = frame.t.toFixed(5);
        stage.dataset.progress = frame.progress.toFixed(5);

        const activePose = frame.t >= 0.85 ? frame.to : frame.from;
        const current = activePose === 'entrada' ? 'inicio' : activePose;
        if (current !== lastActive) {
            lastActive = current;
            counter.textContent = String((indexed.get(current) ?? 0) + 1).padStart(2, '0');
            for (const link of links) {
                if (link.dataset.nav === current) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            }
        }

        const reduzido = reduced.matches;
        const relativo = y - medida.y0;
        const cobertura = reduzido ? 1 : faixa(relativo + medida.capa, 0, medida.capa);
        capa.pintar(cobertura);
        const uForma = reduzido ? 1 : faixa(relativo, 0, medida.formacao);
        const uSaida = reduzido
            ? 0
            : faixa(relativo, medida.formacao + medida.leitura, medida.trecho);
        estado = {
            reduzido,
            uForma,
            uSaida,
            y,
            altura: viewport.altura,
            cabecalho,
            maximo,
        };
        if (!reduzido) {
            pintarFolha(uForma);
            relevo?.style.setProperty('--vinco', suave(faixa(uForma, 0.03, 0.3)).toFixed(4));
        }
        faces.pintar(estado);
        escultura.pintar(estado);
        for (const { escultura: cena, face, centro } of cenas.values()) {
            let q = 1;
            if (!reduzido && face) {
                // num cartão que ainda gira, a escultura espera ele passar da metade; e só abre à vista
                const porta = face.sensor ? face.q : faixa(face.q, 0.4, 1);
                const fim = Math.min((centro ?? 0) - viewport.altura * 0.45, maximo);
                const vista =
                    centro === null
                        ? 1
                        : suave(faixa(y, Math.min(fim - viewport.altura * 0.4, fim - 1), fim));
                q = Math.min(porta, vista);
            }
            cena.pintar({ reduzido, uForma: q, uSaida: 0 });
        }
        const panoramaFace = faces.cadeia(panorama?.querySelector('.hero-art'))[0];
        esculturaFinal.pintar({ reduzido, uForma: panoramaFace ? panoramaFace.q : 1, uSaida: 0 });
        passaro.pintar({ ...estado, frame }, agora);
        // com a carta fechada a folha de baixo nem aparece: desenhar o motor ali só gastaria quadro
        if (engine && !reduzido && cobertura >= 1 && y < medida.fimHeroi)
            engine.render(...quadroDoMotor(uForma, uSaida));
    }

    function schedule() {
        if (!scheduled) scheduled = requestAnimationFrame(paint);
    }

    function requestMeasure() {
        needsMeasures = true;
        lastY = -1;
        schedule();
    }

    function onViewportResize() {
        preserveProgress ||=
            innerWidth !== viewport.largura || Math.abs(innerHeight - viewport.altura) > 130;
        requestMeasure();
    }

    function criarMotor(createPaperEngine) {
        if (reduced.matches || engine) return;
        try {
            engine = createPaperEngine(canvas, { theme });
            engine.resize(canvas.clientWidth, canvas.clientHeight);
            stage.dataset.engine = 'ready';
            requestMeasure();
        } catch {
            stage.dataset.engine = 'fallback';
        }
    }

    function loadEngine() {
        if (enginePromise || reduced.matches) return;
        if (
            !canvas.getContext('webgl2', {
                alpha: true,
                antialias: false,
                powerPreference: 'low-power',
            })
        ) {
            stage.dataset.engine = 'fallback';
            return;
        }
        stage.dataset.engine = 'loading';
        const ocioso = (tarefa) =>
            'requestIdleCallback' in window
                ? window.requestIdleCallback(tarefa, { timeout: 900 })
                : setTimeout(tarefa, 0);
        enginePromise = import('../engine/index.js')
            .then(({ createPaperEngine }) => ocioso(() => criarMotor(createPaperEngine)))
            .catch(() => {
                stage.dataset.engine = 'fallback';
            });
    }

    function preCarregar() {
        removeEventListener('scroll', preCarregar);
        if ('requestIdleCallback' in window)
            window.requestIdleCallback(loadEngine, { timeout: 2400 });
        else setTimeout(loadEngine, 600);
    }

    function alvoDaFormacao(cadeia) {
        const fins = [];
        const visitar = (face) => {
            if (face.tipo === 'fluxo') return;
            fins.push(face.fase[1]);
            face.filhos.forEach(visitar);
        };
        cadeia.forEach(visitar);
        const fim = estado.uSaida > 0 ? 1 : Math.max(...fins);
        return Math.round(medida.y0 + medida.formacao * fim) + 1;
    }

    root.addEventListener('focusin', (event) => {
        if (reduced.matches) return;
        const cadeia = faces.cadeia(event.target);
        for (const face of focadas) face.forcada = false;
        focadas = cadeia.filter((face) => face.tipo === 'fluxo');
        for (const face of focadas) face.forcada = true;
        const presas = cadeia.filter((face) => face.tipo !== 'fluxo');
        if (presas.length && presas.some((face) => !face.aberta)) {
            const alvo = alvoDaFormacao(presas);
            requestAnimationFrame(() => scrollTo({ top: alvo, behavior: 'instant' }));
        }
        requestMeasure();
    });
    root.addEventListener('focusout', () => {
        for (const face of focadas) face.forcada = false;
        focadas = [];
        requestMeasure();
    });

    reduced.addEventListener('change', () => {
        if (reduced.matches) {
            stage.dataset.engine = 'reduced';
            folha.style.transform = '';
            folha.style.boxShadow = '';
        } else if (engine) stage.dataset.engine = 'ready';
        else {
            enginePromise = undefined;
            stage.dataset.engine = 'pending';
            preCarregar();
        }
        requestMeasure();
    });
    root.querySelector('[data-overview-pose="identity"]')?.addEventListener('click', (event) => {
        if (
            event.button !== 0 ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey ||
            event.shiftKey ||
            reduced.matches
        )
            return;
        const inicio = stops.find((stop) => stop.id === 'inicio');
        if (!inicio) return;
        event.preventDefault();
        history.pushState(null, '', '#inicio');
        scrollTo({ top: inicio.y + 1, behavior: 'instant' });
        root.querySelector('#inicio h1').focus({ preventScroll: true });
    });

    // carrossel, details e filtros mudam só um atributo: sem remedir, a face mostrada ficaria com a caixa antiga
    new MutationObserver((todos) => {
        // a escultura reordena facetas dentro do svg a cada quadro; remedir a página inteira por isso derrubava o fps
        const registros = todos.filter(({ target }) => !(target instanceof SVGElement));
        if (!registros.length) return;
        if (registros.some((registro) => registro.type === 'childList')) {
            marcarFluxo(root);
            faces.varrer();
            varrerCenas();
        }
        requestMeasure();
    }).observe(root.querySelector('main'), {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['hidden', 'open'],
    });

    addEventListener('scroll', schedule, { passive: true });
    addEventListener('scroll', preCarregar, { passive: true });
    addEventListener('resize', onViewportResize, { passive: true });
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) requestMeasure();
    });
    const observer = new ResizeObserver(requestMeasure);
    observer.observe(root.querySelector('main'));
    observer.observe(header);
    document.fonts.ready.then(requestMeasure);

    stage.dataset.engine = reduced.matches ? 'reduced' : 'pending';
    measure();
    paint();
    html.dataset.dobras = 'ativo';
    if (!reduced.matches) requestAnimationFrame(() => requestAnimationFrame(preCarregar));
}
