// RNCWEB | OrigamiSite
const bands = [
    [
        [0, 0],
        [104, 0],
        [174, 0],
        [320, 0],
        [462, 0],
        [624, 0],
        [733, 0],
        [903, 0],
        [1058, 0],
        [1192, 0],
        [1309, 0],
        [1438, 0],
        [1536, 0],
    ],
    [
        [0, 25],
        [72, 19],
        [167, 57],
        [318, 10],
        [472, 30],
        [559, 45],
        [642, 79],
        [883, 22],
        [985, 55],
        [1160, 25],
        [1347, 58],
        [1455, 42],
        [1536, 73],
    ],
    [
        [0, 102],
        [79, 72],
        [191, 115],
        [371, 89],
        [514, 108],
        [570, 66],
        [624, 123],
        [820, 116],
        [1022, 134],
        [1183, 98],
        [1312, 115],
        [1463, 125],
        [1536, 116],
    ],
    [
        [0, 162],
        [106, 167],
        [219, 182],
        [385, 154],
        [490, 162],
        [548, 198],
        [657, 166],
        [843, 174],
        [992, 179],
        [1123, 157],
        [1330, 184],
        [1476, 205],
        [1536, 194],
    ],
    [
        [0, 235],
        [63, 214],
        [138, 242],
        [269, 233],
        [448, 214],
        [521, 257],
        [659, 214],
        [863, 240],
        [1021, 220],
        [1108, 239],
        [1276, 221],
        [1451, 230],
        [1536, 239],
    ],
    [
        [0, 287],
        [63, 317],
        [160, 296],
        [271, 304],
        [437, 278],
        [570, 307],
        [682, 277],
        [852, 293],
        [1018, 296],
        [1135, 281],
        [1298, 270],
        [1442, 276],
        [1536, 304],
    ],
    [
        [0, 326],
        [110, 326],
        [191, 326],
        [322, 326],
        [447, 326],
        [561, 326],
        [683, 326],
        [842, 326],
        [1031, 326],
        [1183, 326],
        [1279, 326],
        [1431, 326],
        [1536, 326],
    ],
];

const tones = [
    ['#f0e8df', '#c4b5aa'],
    ['#eadbd1', '#bca899'],
    ['#f8efe5', '#cdbdb1'],
    ['#ddd3cb', '#b5a397'],
    ['#f0e5da', '#d1c4b9'],
    ['#d7c8bd', '#a89689'],
    ['#dfd2c9', '#bfafa3'],
    ['#f7eee4', '#d9cbc0'],
    ['#eee2d6', '#d6c4b6'],
    ['#e9ddcf', '#e0c9b3'],
];

function shade(pointA, pointB, pointC, tone, prefix) {
    return `<polygon points="${pointA} ${pointB} ${pointC}" fill="url(#${prefix}-shade-${tone})"/>`;
}

export function renderPaperRelief(prefix) {
    const facets = [];
    const joints = [];
    for (let row = 0; row < bands.length - 1; row += 1) {
        for (let col = 0; col < bands[row].length - 1; col += 1) {
            const a = bands[row][col];
            const b = bands[row][col + 1];
            const c = bands[row + 1][col];
            const d = bands[row + 1][col + 1];
            const seed = (row + 1) * (col + 61) * 883;
            const tone = Math.floor((Math.sin(seed) * 0.5 + 0.5) * tones.length);
            const second = (tone + (row === 0 || col === 0 || col === 11 ? 3 : 7)) % tones.length;
            const darkAt = tone > 4 ? 0.34 : 0.12;
            if ((row + col) % 3) {
                facets.push(shade(a, b, d, tone, prefix), shade(a, d, c, second, prefix));
                if ((row + col) % 2)
                    joints.push(`<path d="M${a}L${d}" stroke-opacity="${darkAt}"/>`);
            } else {
                facets.push(shade(a, b, c, tone, prefix), shade(b, d, c, second, prefix));
                if (col % 2) joints.push(`<path d="M${b}L${c}" stroke-opacity="${darkAt}"/>`);
            }
        }
    }

    return `<svg class="hero-relief" viewBox="0 0 1536 326" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
            ${tones.map(([light, dark], i) => `<linearGradient id="${prefix}-shade-${i}" x2="${i % 2 ? '100%' : '30%'}" y2="${i % 3 ? '100%' : '60%'}"><stop stop-color="color-mix(in srgb, ${light} 75%, var(--paper-front))"/><stop offset="1" stop-color="color-mix(in srgb, ${dark} 75%, var(--paper-shadow))"/></linearGradient>`).join('')}
            <radialGradient id="${prefix}-light"><stop stop-color="var(--warm-light)" stop-opacity=".8"/><stop offset=".29" stop-color="#fff1d4" stop-opacity=".61"/><stop offset="1" stop-color="#fff8f0" stop-opacity="0"/></radialGradient>
            <linearGradient id="${prefix}-depth" x2="0" y2="100%"><stop stop-color="#5a4434" stop-opacity=".19"/><stop offset=".2" stop-color="#fff8ee" stop-opacity=".07"/><stop offset="1" stop-color="#fff8ee" stop-opacity=".15"/></linearGradient>
        </defs>
        <path d="M0 0h1536v326H0z" fill="var(--paper-shadow)"/>
        <g stroke="var(--paper-shadow)" stroke-width=".7">${facets.join('')}</g>
        <g fill="none" stroke="white" stroke-width="1">${joints.join('')}</g>
        <path d="M0 0h1536v326H0z" fill="url(#${prefix}-depth)"/>
        ${[
            [167, 42, 86, 42],
            [639, 50, 74, 61],
            [714, 100, 103, 53],
            [1192, 98, 64, 66],
            [1388, 170, 107, 54],
            [1429, 279, 68, 55],
            [643, 264, 84, 54],
            [830, 301, 130, 44],
            [121, 258, 61, 52],
        ]
            .map(
                ([cx, cy, rx, ry]) =>
                    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${prefix}-light)"/>`,
            )
            .join('')}
    </svg>`;
}
