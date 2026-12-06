// RNCWEB | OrigamiSite
export const theme = Object.freeze({
    paperFront: '#f4eee6',
    paperBack: '#24618f',
    paperShadow: '#e1d6c9',
    paperCrease: '#b8a89a',
    primary: '#24618f',
    primaryDark: '#103c5b',
    text: '#222629',
    muted: '#4e4944',
    warmLight: '#f5c98d',
    accentGold: '#a36b18',
    treeBrown: '#81502b',
    fontFamily: '"Inter Variable", Arial, sans-serif',
    focus: '#0a507f',
});

export function themeStyle(tokens = theme) {
    return Object.entries(tokens)
        .map(
            ([name, value]) =>
                '--' + name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase()) + ':' + value,
        )
        .join(';');
}
