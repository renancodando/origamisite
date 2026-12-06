const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (character) => entities[character]);

export function assetUrl(value) {
    if (typeof value !== 'string' || /[\\\s]/.test(value)) return null;
    if ([...value].some((character) => character.charCodeAt(0) < 32)) return null;
    if (value.startsWith('/') && !value.startsWith('//')) return value;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch {
        return null;
    }
}
