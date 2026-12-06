// RNCWEB | OrigamiSite
const drawings = {
    screen: '<rect x="7" y="2" width="10" height="20" rx="1.6"/><path d="M10 3h4M11 20h2M7 6l7 5-3 3 6 4M11 14l-4 2m7-5 3-3"/>',
    battery:
        '<rect x="2.5" y="7" width="18" height="10" rx="1"/><path d="M20.5 10h2v4h-2m-7-5-3 4h3l-2 3"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="1"/><rect x="8.5" y="8.5" width="7" height="7" rx=".4"/><path d="M8 3v3m4-3v3m4-3v3M8 18v3m4-3v3m4-3v3M3 8h3m-3 4h3m-3 4h3m12-8h3m-3 4h3m-3 4h3"/>',
    connector: '<path d="M8 2h8v8l-2 3v4h-4v-4l-2-3zm3 0v4h-1m3-4v4h1m-4 9h4m-2 2v5"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7zm-8 8-2 2 10 5 10-5-2-2m-16 5-2 2 10 5 10-5-2-2"/>',
    diagnosis:
        '<circle cx="10" cy="10" r="6.5"/><path d="M5.8 9.2A4.4 4.4 0 0 1 10 5.5m4.7 9.2 6 5.2a.9.9 0 0 1-1.3 1.3l-5.2-6"/>',
    document: '<path d="M5 2.5h10l4 4v15H5zm10 0v5h4M8 10h8m-8 3h8m-8 3h4m2 2h2"/>',
    tools: '<path d="m4 3 3 3-1 2-2 1-3-3c0 3 2 5 5 5h1l8 9a2 2 0 0 0 3-3l-8-8V7c0-3-2-5-5-5m10 6 4-4 2 2-4 4m-7 3-7 7a1.4 1.4 0 0 0 2 2l7-7"/>',
    shield: '<path d="M12 2c3 2 6 3 9 3-.4 9-3 13-9 17-6-4-8.6-8-9-17 3 0 6-1 9-3zM8 12l3 3 5-6"/>',
    box: '<path d="m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10m-5-17 9 5"/>',
    bolt: '<path d="m14 2-9 12h6l-1 8 9-12h-6z"/>',
    diamond: '<path d="m2 9 4-5h12l4 5-10 12zm0 0h20M6 4l3 5 3 12 3-12 3-5m-9 5 3-5 3 5"/>',
    headset:
        '<path d="M4 14v-2a8 8 0 0 1 16 0v2m-16 0h2v5H4a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2zm16 0h-2v5h2a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2zm0 5c0 2-2 3-5 3h-2"/>',
    whatsapp:
        '<path d="M3 21l1.2-4.4A8.7 8.7 0 1 1 7.3 20L3 21z"/><path d="M8 8c.8-1.1 1.6-1.1 2 .2l.6 1.4-.8 1c.9 1.5 1.8 2.2 3.5 2.9l1-.9 1.7.8c1.1.5.6 1.5 0 2-2.4 1.9-8.9-3.5-8-7.4z" fill="currentColor" stroke="none"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    chevron: '<path d="m9 5 7 7-7 7"/>',
    star: '<path d="m12 2 3.1 6.2L22 9l-5 4.9 1.2 6.9-6.2-3.2-6.2 3.2L7 13.9 2 9l6.9-.8z" fill="currentColor"/>',
    phone: '<path d="M5 3h4l2 5-2 2c1 3 2 4 5 5l2-2 5 2v4c0 2-1 2-3 2C9 21 3 15 3 6c0-2 0-3 2-3z"/>',
    map: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    mouse: '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v6m-2-4 2-2 2 2"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
};

export function icon(name, className = '') {
    return `<svg class="icon ${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${drawings[name] ?? ''}</svg>`;
}

export function logoMark() {
    return `<svg class="logo-mark" viewBox="0 0 50 52" aria-hidden="true" focusable="false">
        <path d="M4 4 38 3 47 14 31 28 43 44 26 38 4 50 13 28 2 32Z" fill="var(--primary-dark,#103c5b)"/>
        <path d="M4 4 38 3 26 15 12 13Z" fill="var(--primary,#24618f)"/>
        <path d="m38 3 9 11-23 12 2-11Z" fill="#6598b7"/>
        <path d="M4 4 12 13 2 32Z" fill="#83adc4"/>
        <path d="M13 28 26 15 24 26 4 50Z" fill="#c4d8e0"/>
        <path d="m24 26 7 2 12 16-17-6-8 3Z" fill="var(--primary,#24618f)"/>
        <path d="m24 26 23-12-16 14-13 13Z" fill="#e1edf0"/>
        <path d="m4 50 9-22 11-2Z" fill="#91b7ce"/>
    </svg>`;
}
