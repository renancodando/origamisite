// RNCWEB | OrigamiSite
import { getScrollFrame, ramp, transitionAt } from '../animations/timeline.js';
import { theme } from '../config/theme.js';

const HERO_FOLDS = {
    mountains: [754, 316, 0.13, 0.79, 79, 0],
    tree: [145, 285, 0.15, 0.8, 74, -11],
    flowers: [123, 118, 0.36, 0.9, 78, 0],
    ribbon: [805, 205, 0.24, 0.82, 77, 15],
    'base-back': [751, 314, 0.08, 0.63, 59, -8],
    phone: [755, 251, 0.18, 0.81, 82, -9],
    'phone-face': [756, 235, 0.31, 0.83, 67, 0],
    'phone-mark': [787, 173, 0.35, 0.87, 79, 0],
    'ribbon-front': [805, 205, 0.25, 0.8, 75, -6],
    base: [755, 318, 0.03, 0.69, 65, 7],
    crane: [1088, 96, 0.29, 0.86, 77, 14],
    'crane-wing': [1084, 88, 0.43, 0.92, 83, -2],
};

function selectPanelPose(frame, id) {
    if (frame.from === frame.to) return frame.from === id ? 1 : 0;
    if (frame.from === 'entrada' && id === 'inicio') return frame.t;
    const phases = transitionAt(frame.t);
    if (frame.from === id) return phases.outgoing;
    if (frame.to === id) return phases.incoming;
    return 0;
}

function mountHeroFolds(root) {
    const hero = root.querySelector('#inicio');
    const art = [...hero.querySelectorAll('[data-hero-fold]')]
        .map((node) => [node, HERO_FOLDS[node.dataset.heroFold]])
        .filter(([, values]) => values);
    const logomark = root.querySelector('.site-header .logo-mark:not(img)');

    return (pose, markPose = 1) => {
        for (const [node, [x, y, start, end, maxTilt, maxYaw]] of art) {
            const angle = 1 - ramp(pose, start, end);
            const tilt = (angle * maxTilt * Math.PI) / 180;
            const yaw = (angle * maxYaw * Math.PI) / 180;
            const a = Math.cos(yaw);
            const c = Math.sin(tilt) * Math.sin(yaw);
            const d = Math.cos(tilt);
            node.setAttribute(
                'transform',
                `matrix(${a} 0 ${c} ${d} ${x - a * x - c * y} ${y - d * y})`,
            );
        }
        hero.style.setProperty('--hero-open', pose.toFixed(4));
        if (logomark) logomark.style.setProperty('--mark-tilt', `${(1 - markPose) * -36}deg`);
    };
}

export function mountJourney(root) {
    const stage = root.querySelector('.paper-stage');
    const canvas = stage.querySelector('canvas');
    const header = root.querySelector('.site-header');
    const chapters = [...root.querySelectorAll('main > [data-chapter]')];
    const indexed = new Map(chapters.map((chapter, i) => [chapter.dataset.chapter, i]));
    const links = root.querySelectorAll('[data-nav]');
    const counter = root.querySelector('[data-journey-current]');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const foldHero = mountHeroFolds(root);
    let stops = [];
    let engine;
    let enginePromise;
    let startScheduled = false;
    let lastY = -1;
    let lastFrame;
    let lastActive;
    let painted = [];
    let scheduled = 0;
    let needsMeasures = true;
    let viewportWidth = innerWidth;
    let viewportHeight = innerHeight;
    let preserveProgress = false;

    function measure() {
        const y = scrollY;
        const headerHeight = header.getBoundingClientRect().height;
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - innerHeight);
        const next = chapters.map((chapter) => ({
            id: chapter.dataset.chapter,
            y: Math.max(
                0,
                Math.min(
                    maxScroll,
                    Math.round(chapter.getBoundingClientRect().top + y - headerHeight),
                ),
            ),
        }));
        if (!reduced.matches && next.length > 1) {
            const entryLength = Math.max(1, Math.min(innerHeight * 0.63, next[1].y * 0.65));
            next[0] = { id: 'inicio', y: entryLength };
            next.unshift({ id: 'entrada', y: 0 });
        }
        stops = next;
        if (
            preserveProgress &&
            lastFrame &&
            !root.querySelector('input:focus, select:focus, textarea:focus')
        ) {
            const start = stops.find((stop) => stop.id === lastFrame.from);
            const end = stops.find((stop) => stop.id === lastFrame.to);
            if (start && end)
                scrollTo({ top: start.y + (end.y - start.y) * lastFrame.t, behavior: 'instant' });
        }
        preserveProgress = false;
        needsMeasures = false;
        lastY = -1;
        if (engine) {
            const bounds = canvas.getBoundingClientRect();
            engine.resize(bounds.width, bounds.height);
        }
    }

    function paint() {
        scheduled = 0;
        if (document.hidden) return;
        if (needsMeasures) measure();
        const y = scrollY;
        if (y > 0 && stage.dataset.engine === 'pending' && !startScheduled) {
            startScheduled = true;
            if ('requestIdleCallback' in window)
                window.requestIdleCallback(loadEngine, { timeout: 500 });
            else setTimeout(loadEngine, 0);
        }
        if (y === lastY) return;
        lastY = y;
        const frame = getScrollFrame(y, stops);
        const { from, to, t, progress } = frame;
        lastFrame = frame;

        stage.dataset.from = from;
        stage.dataset.to = to;
        stage.dataset.pose = t.toFixed(5);
        stage.dataset.progress = progress.toFixed(5);

        const activePose = t >= 0.85 ? to : from;
        const current = activePose === 'entrada' ? 'inicio' : activePose;
        if (current !== lastActive) {
            lastActive = current;
            counter.textContent = String((indexed.get(current) ?? 0) + 1).padStart(2, '0');
            for (const link of links) {
                if (link.dataset.nav === current) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            }
        }
        if (!reduced.matches) {
            const heroPose = selectPanelPose(frame, 'inicio');
            const mobile = innerWidth <= 670;
            if (from === 'entrada') {
                foldHero((mobile ? 0.44 : 0.31) + (mobile ? 0.56 : 0.69) * heroPose, heroPose);
            } else if (from === 'inicio' || to === 'inicio') {
                foldHero(heroPose);
            }
            const moving = new Set([from, to]);
            for (const id of new Set([...painted, ...moving])) {
                const chapter = chapters[indexed.get(id)];
                if (!chapter) continue;
                const pose = selectPanelPose(frame, id);
                const nextVisible = id === from || id === to;
                chapter.style.setProperty('--chapter-open', nextVisible ? pose.toFixed(4) : '1');
                if (id === 'transformacao') {
                    chapter.style.setProperty(
                        '--overview-open',
                        nextVisible ? pose.toFixed(4) : '1',
                    );
                }
            }
            painted = [...moving];
        }
        if (engine && !reduced.matches) engine.render(frame);
    }

    function schedule() {
        if (!scheduled) scheduled = requestAnimationFrame(paint);
    }

    function requestMeasure() {
        needsMeasures = true;
        schedule();
    }

    function onViewportResize() {
        preserveProgress ||=
            innerWidth !== viewportWidth || Math.abs(innerHeight - viewportHeight) > 130;
        viewportWidth = innerWidth;
        viewportHeight = innerHeight;
        requestMeasure();
    }

    function loadEngine() {
        startScheduled = false;
        if (enginePromise || reduced.matches) return;
        // A preferência pode mudar antes de o módulo terminar de carregar.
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
        enginePromise = import('../engine/index.js')
            .then(({ createPaperEngine }) => {
                if (reduced.matches) return;
                engine = createPaperEngine(canvas, { theme });
                stage.dataset.engine = 'ready';
                requestMeasure();
            })
            .catch(() => {
                stage.dataset.engine = 'fallback';
            });
    }

    reduced.addEventListener('change', () => {
        if (reduced.matches) {
            stage.dataset.engine = 'reduced';
            foldHero(1);
            for (const chapter of chapters) {
                chapter.style.removeProperty('--chapter-open');
                chapter.style.removeProperty('--overview-open');
            }
        } else {
            if (engine) stage.dataset.engine = 'ready';
            else {
                enginePromise = undefined;
                stage.dataset.engine = 'pending';
            }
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
        const hero = stops.find((stop) => stop.id === 'inicio');
        if (!hero) return;
        event.preventDefault();
        history.pushState(null, '', '#inicio');
        scrollTo({ top: hero.y, behavior: 'instant' });
        root.querySelector('#inicio h1').focus({ preventScroll: true });
    });
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onViewportResize, { passive: true });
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
}
