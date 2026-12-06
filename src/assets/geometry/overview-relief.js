/* RNCWEB | OrigamiSite */

const shades = [
    'color-mix(in srgb, var(--paper-front, #f4eee6) 37%, #fff)',
    'color-mix(in srgb, var(--paper-front, #f4eee6) 75%, #fff)',
    'var(--paper-front, #f4eee6)',
    'color-mix(in srgb, var(--paper-front, #f4eee6) 55%, var(--paper-shadow, #e1d6c9))',
    'var(--paper-shadow, #e1d6c9)',
    'color-mix(in srgb, var(--paper-shadow, #e1d6c9) 72%, #a48a70)',
    'color-mix(in srgb, var(--paper-shadow, #e1d6c9) 36%, #a48a70)',
    'color-mix(in srgb, var(--paper-front, #f4eee6) 83%, var(--warm-light, #f5c98d))',
    'color-mix(in srgb, var(--paper-shadow, #e1d6c9) 86%, #79716b)',
    'color-mix(in srgb, var(--paper-front, #f4eee6) 48%, #e0d8d2)',
    'color-mix(in srgb, var(--paper-front, #f4eee6) 55%, #fff3de)',
];

const layers = [
    [
        [0, 0],
        [90, 4],
        [184, 2],
        [274, 18],
        [373, 1],
        [476, 14],
        [581, 0],
        [686, 15],
        [805, 3],
        [938, 10],
        [1018, 3],
        [1115, 19],
        [1227, 1],
        [1331, 14],
        [1433, 0],
        [1536, 0],
    ],
    [
        [0, 55],
        [51, 82],
        [171, 69],
        [260, 88],
        [393, 67],
        [500, 94],
        [600, 70],
        [706, 88],
        [802, 78],
        [929, 99],
        [1024, 68],
        [1135, 85],
        [1242, 62],
        [1364, 90],
        [1478, 76],
        [1536, 53],
    ],
    [
        [0, 124],
        [43, 171],
        [152, 119],
        [285, 141],
        [368, 112],
        [487, 156],
        [590, 118],
        [686, 144],
        [807, 126],
        [929, 153],
        [1034, 124],
        [1142, 149],
        [1257, 126],
        [1351, 156],
        [1488, 126],
        [1536, 135],
    ],
    [
        [0, 231],
        [69, 191],
        [170, 217],
        [279, 183],
        [393, 203],
        [476, 177],
        [583, 213],
        [697, 181],
        [812, 221],
        [907, 187],
        [1006, 215],
        [1144, 192],
        [1247, 225],
        [1336, 192],
        [1455, 214],
        [1536, 202],
    ],
    [
        [0, 291],
        [41, 310],
        [152, 293],
        [262, 322],
        [380, 292],
        [498, 324],
        [587, 303],
        [692, 315],
        [812, 293],
        [923, 312],
        [1013, 295],
        [1129, 311],
        [1245, 299],
        [1367, 314],
        [1478, 297],
        [1536, 323],
    ],
    [
        [0, 369],
        [77, 353],
        [183, 380],
        [277, 350],
        [383, 372],
        [481, 346],
        [600, 380],
        [681, 351],
        [798, 370],
        [923, 348],
        [1026, 374],
        [1139, 356],
        [1248, 380],
        [1349, 355],
        [1469, 377],
        [1536, 353],
    ],
    [
        [0, 480],
        [103, 480],
        [191, 480],
        [290, 480],
        [403, 480],
        [494, 480],
        [597, 480],
        [692, 480],
        [794, 480],
        [923, 480],
        [1018, 480],
        [1116, 480],
        [1246, 480],
        [1347, 480],
        [1463, 480],
        [1536, 480],
    ],
];

const palette = [
    1, 5, 9, 3, 8, 4, 7, 0, 6, 2, 5, 3, 8, 4, 2, 7, 6, 9, 4, 2, 9, 3, 0, 1, 10, 4, 5, 6,
];
const poly = (points, shade, extra = '') =>
    `<polygon points="${points.join(' ')}" fill="${shades[shade]}" ${extra}/>`;

function sheet() {
    return layers
        .slice(1)
        .map((bottom, row) => {
            const top = layers[row];
            return top
                .slice(1)
                .map((right, index) => {
                    const shade = palette[(row * 13 + index * 7) % palette.length];
                    const nextShade = palette[(row * 7 + index * 9 + 8) % palette.length];
                    return index % 2 === row % 2
                        ? poly([top[index], right, bottom[index]], shade) +
                              poly([right, bottom[index + 1], bottom[index]], nextShade)
                        : poly([top[index], right, bottom[index + 1]], shade) +
                              poly([top[index], bottom[index + 1], bottom[index]], nextShade);
                })
                .join('');
        })
        .join('');
}

const panels = [
    {
        outer: [
            [54, 32],
            [129, 0],
            [262, 7],
            [352, 13],
            [434, 57],
            [357, 101],
            [201, 96],
            [117, 76],
        ],
        pivot: [201, 49],
        pattern: [0, 1, 3, 8, 3, 2, 4, 5],
    },
    {
        outer: [
            [435, 67],
            [471, 22],
            [554, 1],
            [635, 17],
            [611, 90],
            [538, 94],
            [494, 88],
        ],
        pivot: [560, 57],
        pattern: [5, 10, 0, 3, 4, 2, 1],
    },
    {
        outer: [
            [638, 91],
            [661, 22],
            [738, 5],
            [826, 15],
            [811, 91],
            [718, 102],
        ],
        pivot: [728, 57],
        pattern: [4, 0, 2, 3, 2, 1],
    },
    {
        outer: [
            [822, 60],
            [861, 25],
            [927, 5],
            [1014, 52],
            [981, 84],
            [885, 105],
        ],
        pivot: [910, 61],
        pattern: [1, 9, 2, 10, 3, 4],
    },
    {
        outer: [
            [1004, 67],
            [1044, 29],
            [1115, 5],
            [1183, 23],
            [1226, 66],
            [1150, 99],
            [1065, 89],
        ],
        pivot: [1092, 51],
        pattern: [0, 3, 1, 4, 5, 2, 8],
    },
    {
        outer: [
            [1210, 62],
            [1231, 24],
            [1302, 1],
            [1364, 26],
            [1400, 61],
            [1354, 102],
            [1257, 91],
        ],
        pivot: [1306, 57],
        pattern: [5, 1, 3, 10, 2, 2, 4],
    },
    {
        outer: [
            [107, 122],
            [166, 110],
            [271, 110],
            [386, 122],
            [497, 140],
            [397, 186],
            [210, 194],
            [145, 165],
        ],
        pivot: [310, 153],
        pattern: [1, 9, 2, 3, 4, 2, 3, 0],
    },
    {
        outer: [
            [520, 142],
            [587, 116],
            [615, 105],
            [681, 142],
            [652, 174],
            [608, 183],
            [551, 160],
        ],
        pivot: [615, 146],
        pattern: [3, 0, 2, 5, 3, 10, 2],
    },
    {
        outer: [
            [727, 137],
            [773, 104],
            [807, 105],
            [854, 145],
            [829, 174],
            [788, 178],
            [749, 167],
        ],
        pivot: [791, 142],
        pattern: [2, 10, 3, 5, 1, 2, 1],
    },
    {
        outer: [
            [881, 142],
            [922, 106],
            [965, 109],
            [1018, 135],
            [984, 177],
            [930, 177],
            [899, 161],
        ],
        pivot: [955, 143],
        pattern: [1, 0, 3, 5, 2, 1, 3],
    },
    {
        outer: [
            [1042, 143],
            [1068, 116],
            [1108, 104],
            [1155, 142],
            [1135, 172],
            [1106, 182],
            [1061, 161],
        ],
        pivot: [1102, 145],
        pattern: [1, 10, 2, 4, 5, 2, 3],
    },
    {
        outer: [
            [1182, 141],
            [1236, 107],
            [1266, 102],
            [1321, 132],
            [1302, 159],
            [1264, 178],
            [1218, 164],
        ],
        pivot: [1254, 143],
        pattern: [2, 1, 3, 5, 5, 2, 3],
    },
    {
        outer: [
            [47, 245],
            [105, 204],
            [202, 194],
            [305, 201],
            [371, 193],
            [400, 257],
            [330, 317],
            [232, 335],
            [118, 320],
        ],
        pivot: [192, 270],
        pattern: [3, 5, 2, 1, 2, 4, 10, 2, 1],
    },
    {
        outer: [
            [557, 273],
            [581, 224],
            [639, 195],
            [728, 205],
            [818, 215],
            [812, 284],
            [775, 322],
            [641, 334],
            [601, 306],
        ],
        pivot: [696, 269],
        pattern: [5, 3, 0, 2, 1, 3, 10, 4, 1],
    },
    {
        outer: [
            [974, 238],
            [1012, 206],
            [1101, 199],
            [1187, 211],
            [1237, 241],
            [1203, 312],
            [1133, 338],
            [1044, 327],
            [1004, 307],
        ],
        pivot: [1105, 266],
        pattern: [0, 3, 2, 4, 1, 7, 2, 3, 4],
    },
    {
        outer: [
            [1209, 243],
            [1247, 205],
            [1339, 212],
            [1417, 221],
            [1505, 268],
            [1455, 313],
            [1357, 326],
            [1250, 305],
        ],
        pivot: [1344, 263],
        pattern: [4, 2, 3, 1, 2, 2, 10, 4],
    },
    {
        outer: [
            [0, 390],
            [65, 351],
            [136, 341],
            [237, 350],
            [316, 367],
            [273, 411],
            [306, 473],
            [186, 480],
            [58, 477],
        ],
        pivot: [136, 409],
        pattern: [3, 1, 0, 9, 8, 5, 3, 2, 4],
    },
];

const edges = [
    [
        [0, 48],
        [54, 32],
        [117, 76],
        [161, 70],
        [44, 241],
        [0, 200],
    ],
    [
        [53, 114],
        [161, 70],
        [100, 158],
        [44, 241],
    ],
    [
        [1435, 58],
        [1536, 104],
        [1536, 185],
        [1463, 247],
        [1485, 155],
    ],
    [
        [0, 213],
        [48, 245],
        [92, 332],
        [41, 319],
        [0, 303],
    ],
    [
        [0, 319],
        [94, 337],
        [61, 356],
        [0, 405],
    ],
    [
        [1455, 317],
        [1536, 263],
        [1536, 349],
        [1491, 351],
        [1416, 354],
    ],
    [
        [1491, 351],
        [1536, 349],
        [1536, 471],
        [1487, 427],
    ],
];

function panel({ outer, pivot, pattern }) {
    const faces = outer.map((point, index) =>
        poly([point, outer[(index + 1) % outer.length], pivot], pattern[index]),
    );
    return `<g><polygon points="${outer.join(' ')}" fill="#c1ab91" filter="url(#overview-relief-shadow)"/>${faces.join('')}<polygon points="${outer.join(' ')}" fill="none" stroke="#fff2df" stroke-opacity=".48" stroke-width=".7"/></g>`;
}

export function renderOverviewRelief() {
    return `<svg class="overview-relief" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1536 480" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <defs>
            <filter id="overview-relief-shadow" x="-22%" y="-35%" width="145%" height="190%" color-interpolation-filters="sRGB">
                <feDropShadow dx="1" dy="7" stdDeviation="4.5" flood-color="#75583c" flood-opacity=".34"/>
            </filter>
            <linearGradient id="overview-crease" x1="0" x2="1" y1="0" y2="0">
                <stop stop-color="#fcdaa5" stop-opacity="0"/><stop offset=".35" stop-color="#fff0d6"/>
                <stop offset=".77" stop-color="#f9d8a9" stop-opacity=".8"/><stop offset="1" stop-color="#fcdaa5" stop-opacity="0"/>
            </linearGradient>
        </defs>
        <g class="overview-sheet-facets">${sheet()}</g>
        <g class="overview-sheet-panels">${panels.map(panel).join('')}</g>
        <g opacity=".84">
            <path d="M127 96 201 96 357 101 435 67 538 94 611 90 718 102M816 91l69 14 96-21 84 5 85 10 107-8M210 194l187-8 123-44 88 41 119-46 61 41 93-36 49 35 112-34 64 39 76-41 82 37M48 245l70 75 114 15 109-20 136 8 124-17 40 28 134-12 115-12 114-3 40 20 89 11 117-33 107 21 98-13" fill="none" stroke="url(#overview-crease)" stroke-width="3" stroke-linejoin="round"/>
        </g>
        <g>${edges
            .map((outer, index) => {
                const [a, b, c, d] = outer;
                return (
                    poly([a, b, c], [3, 1, 0, 2, 10, 3, 2][index]) +
                    poly(
                        [a, c, d],
                        [5, 4, 7, 7, 3, 1, 4][index],
                        'stroke="#fae9d4" stroke-width=".65"',
                    ) +
                    (outer[4] ? poly([a, d, ...outer.slice(4)], [2, 7, 5, 4, 2, 2, 3][index]) : '')
                );
            })
            .join('')}</g>
    </svg>`;
}
