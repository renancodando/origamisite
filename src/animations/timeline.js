// RNCWEB | OrigamiSite
// trilho fixado da hero: formação, leitura e desmontagem, em frações do trecho preso
export const TRILHO_DA_HEROI = Object.freeze({ formacao: 0.6, leitura: 0.1, dolly: 0.14 });

export const clampProgress = (value) => Math.min(1, Math.max(0, value));

export function ramp(value, start, end) {
    const t = clampProgress((value - start) / (end - start));
    return t * t * (3 - 2 * t);
}

export function transitionAt(t) {
    const conversion = ramp(t, 0.35, 0.6);
    return {
        outgoing: 1 - ramp(t, 0.15, 0.35),
        conversion: 4 * conversion * (1 - conversion),
        incoming: ramp(t, 0.6, 0.85),
    };
}

export function getScrollFrame(scrollY, stops) {
    if (!stops.length) {
        return { from: 'entrada', to: 'entrada', t: 0, progress: 0 };
    }

    const first = stops[0];
    const last = stops.at(-1);
    const progress =
        first.y === last.y ? 0 : clampProgress((scrollY - first.y) / (last.y - first.y));
    if (scrollY <= first.y || stops.length === 1) {
        return { from: first.id, to: first.id, t: 0, progress };
    }
    if (scrollY >= last.y) {
        return { from: last.id, to: last.id, t: 1, progress };
    }

    const endIndex = stops.findIndex((stop) => stop.y > scrollY);
    const from = stops[endIndex - 1];
    const to = stops[endIndex];
    return {
        from: from.id,
        to: to.id,
        t: clampProgress((scrollY - from.y) / (to.y - from.y)),
        progress,
    };
}

export const faixa = (value, start, end) =>
    end <= start ? (value >= end ? 1 : 0) : clampProgress((value - start) / (end - start));

export const suave = (t) => t * t * (3 - 2 * t);

export const suaveSaida = (t) => 1 - (1 - t) * (1 - t);
