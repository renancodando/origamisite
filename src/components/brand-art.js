import { assetUrl, escapeHtml } from './html.js';

export function brandLogoUrl(brand) {
    return brand.logoMode === 'procedural' ? null : assetUrl(brand.logoSrc);
}

export function brandFace(brand, { x, y, width, height }) {
    const source = brandLogoUrl(brand);
    if (!source) return '';
    return `<image href="${escapeHtml(source)}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet"/>`;
}
