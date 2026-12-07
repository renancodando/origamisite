/* RNCWEB | OrigamiSite */
import { brandFace } from '../../components/brand-art.js';
import { brand as defaultBrand } from '../../config/brand.js';

const shaded = (colors, token) =>
    colors.map((color) => `color-mix(in srgb, ${color} 70%, var(--${token}))`);

const paper = shaded(
    [
        '#fffdf7',
        '#f5ece1',
        '#ebe2d8',
        '#e2d3c2',
        '#d3c1ab',
        '#b79f86',
        '#aa8d70',
        '#f9eedb',
        '#f4d9b2',
        '#8f6b4b',
        '#e2d8cc',
        '#c6b29c',
        '#fff7e8',
    ],
    'paper-front',
);
const blue = shaded(
    [
        '#e9edf0',
        '#aec3d3',
        '#769bb8',
        '#547f9f',
        '#3b6588',
        '#224c70',
        '#173b59',
        '#224365',
        '#366182',
        '#6a92b4',
        '#a1b7c8',
        '#c3d0da',
    ],
    'primary',
);
const gold = shaded(
    ['#fff6d4', '#ffe29a', '#edbb62', '#c79336', '#8e581a', '#e6a947'],
    'accent-gold',
);
const facet = (points, fill, extra = '') => `<polygon points="${points}" fill="${fill}" ${extra}/>`;
const facets = (faces, colors = paper) =>
    faces.map(([shade, points]) => facet(points, colors[shade])).join('');
const crease = (coordinates, opacity = '.62') =>
    `<path d="${coordinates}" fill="none" stroke="#fff9ec" stroke-width=".65" stroke-opacity="${opacity}" stroke-linejoin="round"/>`;

// cada escultura é uma parte dobrável: levanta do chão da cena e abre as facetas em anéis.
// as janelas escalonam na ordem de desenho, a de trás primeiro
let ordemNaCena = 0;
function sculpture(
    contents,
    className = '',
    transform = '',
    inicio = Math.min(0.36, ordemNaCena * 0.12),
) {
    ordemNaCena += 1;
    const parte = `data-parte="cena" data-fase="${inicio.toFixed(2)} ${(inicio + 0.64).toFixed(2)}"`;
    // com grupo transformado, a parte fica por dentro dele: as facetas dobram no próprio sistema
    return transform
        ? `<g class="scene-sculpture ${className}"><g transform="${transform}"><g ${parte}>${contents}</g></g></g>`
        : `<g class="scene-sculpture ${className}" ${parte}>${contents}</g>`;
}

function shop() {
    return `
        <ellipse cx="135" cy="150" rx="125" ry="9" fill="#6d5340" opacity=".19" data-sombra/>
        ${sculpture(
            `
            ${facets([
                [8, '13,73 39,58 62,59 71,94 49,109 25,103'],
                [2, '13,73 39,58 47,83 25,103'],
                [3, '39,58 62,59 47,83'],
                [5, '47,83 62,59 71,94 49,109'],
                [0, '13,73 39,58 47,83'],
                [5, '13,73 25,103 30,109 48,106'],
                [9, '47,83 71,94 49,109'],
                [10, '17,110 55,101 81,109 84,146 51,151 23,145'],
                [0, '17,110 55,101 47,122'],
                [12, '55,101 81,109 47,122'],
                [4, '17,110 47,122 23,145'],
                [6, '47,122 51,151 23,145'],
                [1, '47,122 81,109 84,146'],
                [3, '47,122 84,146 51,151'],
                [12, '72,112 77,111 80,144 74,143'],
            ])}
            ${crease('M17 110l30 12 34-13m-34 13 4 29M13 73l34 10 15-24')}
        `,
            'scene-shop-boxes',
        )}
        ${sculpture(
            `
                <rect x="5" y="3" width="61" height="141" rx="8" fill="#705238"/>
                <rect x="1" width="61" height="139" rx="7" fill="#f2e2ca"/>
                <path d="M5 6Q7 2 12 2H52Q59 2 59 9V132Q58 137 52 137H10Q4 137 4 131Z" fill="#f6ead7"/>
                ${facets([
                    [0, '5,9 36,1 58,10 4,46'],
                    [2, '58,10 4,46 34,52 59,67'],
                    [3, '4,46 34,52 6,111'],
                    [1, '34,52 59,67 6,111'],
                    [0, '4,46 6,111 4,128'],
                    [5, '59,67 59,132 43,137 6,111'],
                    [8, '59,67 6,111 28,102'],
                    [0, '6,111 43,137 10,137'],
                ])}
                <rect x="9" y="8" width="38" height="45" rx="6" fill="#9d7d60"/>
                <rect x="8" y="7" width="37" height="43" rx="6" fill="#e4cda9" stroke="#fff7ea"/>
                ${[
                    [18, 18],
                    [34, 23],
                    [17, 35],
                ]
                    .map(
                        ([x, y]) =>
                            `<circle cx="${x}" cy="${y}" r="6.5" fill="#15232b" stroke="#80674f" stroke-width="1.5"/><circle cx="${x - 1}" cy="${y - 1}" r="2.8" fill="#283d4a"/>`,
                    )
                    .join('')}
                <circle cx="33" cy="37" r="2.8" fill="#f9efdb"/><circle cx="39" cy="34" r="1" fill="#574938"/>
                <path d="M62 32v31m2 5v17" stroke="#dcc3a1" stroke-width="1.5"/>
        `,
            'scene-shop-rear',
            'matrix(.86 .18 -.27 .97 151 1)',
        )}
        ${sculpture(
            `
                <rect x="3" y="0" width="72" height="134" rx="8" fill="#383533"/>
                <rect x="0" y="1" width="72" height="132" rx="7" fill="#a9b2b8" stroke="#f4e1c9" stroke-width="1.6"/>
                ${facets(
                    [
                        [5, '4,9 45,4 21,26'],
                        [8, '45,4 68,9 50,33 21,26'],
                        [3, '68,9 69,52 50,33'],
                        [10, '4,9 21,26 4,41'],
                        [6, '4,41 21,26 34,52'],
                        [4, '21,26 50,33 34,52'],
                        [2, '50,33 69,52 34,52'],
                        [9, '34,52 69,52 58,81'],
                        [6, '4,41 34,52 4,86'],
                        [7, '4,86 34,52 27,92'],
                        [4, '34,52 58,81 27,92'],
                        [5, '27,92 58,81 69,119'],
                        [3, '58,81 69,52 69,119'],
                        [6, '4,86 27,92 4,123'],
                        [5, '27,92 69,119 4,123'],
                        [10, '4,123 69,119 65,129 8,129'],
                    ],
                    blue,
                )}
                ${crease('M4 41l17-15 29 7 19 19M21 26l13 26 24 29 11 38M34 52 27 92 4 123', '.38')}
                <path d="M28 4h19l-2 3H30Z" fill="#20292e"/>
                <circle cx="38" cy="124" r="2.7" fill="#2b3132"/>
                <path d="M73 35v24m1 5v11" stroke="#ded2c3" stroke-width="1"/>
        `,
            'scene-shop-front',
            'matrix(.92 -.19 .28 .94 53 24)',
        )}
        ${sculpture(
            `
            <path d="M153 132c2-31 17-57 42-58 29-2 52 14 54 42l-2 24" fill="none" stroke="#987044" stroke-width="10"/>
            <path d="M153 126c5-29 18-53 42-56 27-1 48 16 51 41" fill="none" stroke="#f1d1a3" stroke-width="9"/>
            <path d="M155 120l9-22 16-17 16-8 26 6 17 18 6 15" fill="none" stroke="#fff2d8" stroke-width="3"/>
            ${facets([
                [12, '145,120 155,110 169,113 178,132 172,146 155,148 146,141'],
                [4, '155,110 169,113 178,132 172,146 163,145 167,132'],
                [2, '145,120 155,110 163,113 156,125 157,145 146,141'],
                [7, '220,119 232,111 247,115 253,128 249,141 235,151 218,151 213,139'],
                [0, '220,119 232,111 238,116 227,126 222,142 225,150 218,151 213,139'],
                [8, '238,116 247,115 253,128 249,141 235,151 229,146 241,132'],
                [9, '239,124 249,119 253,128 249,141 239,142 235,137'],
            ])}
            <path d="M155 117c-7 6-7 23 2 27m81-25c-8 6-13 20-8 27" fill="none" stroke="#fff6e6" stroke-width="2"/>
        `,
            'scene-shop-audio',
        )}
    `;
}

function about(brand) {
    return `
        ${sculpture(
            `
            ${facets([
                [3, '6,125 23,39 63,31 79,13 129,8 161,30 208,45 234,107 230,125'],
                [1, '23,39 63,31 48,68 17,70'],
                [0, '48,68 63,31 82,55'],
                [4, '6,125 17,70 48,68 51,116'],
                [10, '63,31 79,13 82,55'],
                [2, '79,13 129,8 113,48 82,55'],
                [3, '161,30 208,45 181,72'],
                [10, '208,45 234,107 195,108 181,72'],
                [1, '181,72 195,108 161,128'],
            ])}
            ${facets([
                [4, '26,75 94,39 104,113 26,124'],
                [6, '26,75 45,68 45,122 26,124'],
                [9, '45,68 68,61 71,118 45,122'],
                [4, '68,61 91,49 94,116 71,118'],
                [8, '72,87 93,86 94,116 71,118'],
                [8, '45,68 68,61 58,90'],
                [12, '19,72 84,36 93,40 94,49 24,80'],
                [5, '24,80 94,49 82,46'],
            ])}
            ${facets(
                [
                    [4, '95,9 122,7 159,19 187,35 202,121 112,122'],
                    [10, '95,9 120,27 117,115 95,122'],
                    [4, '95,9 153,30 120,27'],
                    [3, '95,9 122,7 153,30'],
                    [2, '122,7 159,19 153,30'],
                    [1, '153,30 159,19 188,35'],
                    [9, '153,30 188,35 190,79'],
                    [6, '120,27 153,30 190,79 143,55 119,67'],
                    [2, '190,79 188,35 202,121 192,120'],
                    [0, '202,121 188,35 202,37 216,117'],
                ],
                blue,
            )}
            ${facets([
                [9, '114,66 140,58 162,65 178,81 188,122 112,122'],
                [6, '114,66 140,58 137,99 112,122'],
                [5, '137,99 162,65 178,81 171,122'],
                [4, '178,81 188,122 171,122'],
                [10, '112,122 137,99 171,122'],
            ])}
            <path d="M196 119l-8-35-9-7 7 46Z" fill="#edbe73"/><path d="M182 104l5-17 6 13 6 11-10-7-8 9Z" fill="#fff1bf"/>
            <path d="M60 119l7-17 5 7 4 11Z" fill="#fff5d2"/>
            ${
                brandFace(brand, { x: 128, y: 70, width: 29, height: 31 }) ||
                facets([
                    [12, '131,71 152,72 157,78 139,86 129,101 135,80'],
                    [4, '131,71 152,72 135,80'],
                    [6, '135,80 152,72 139,86'],
                    [2, '139,86 147,82 154,98'],
                    [0, '129,101 139,86 147,82'],
                ])
            }
            ${crease('M95 9l58 21 37 49m-70-52-1 40m-38-31L19 72M45 68v54M68 61l3 57', '.72')}
        `,
            'scene-facade',
            '',
            0.12,
        )}
        ${sculpture(
            facets([
                [10, '1,126 43,118 90,120 112,122 163,124 238,115 211,138 67,136'],
                [0, '1,126 43,118 90,120 67,136'],
                [4, '43,118 90,120 112,122 67,136'],
                [2, '112,122 163,124 157,135 67,136'],
                [1, '163,124 238,115 211,138 157,135'],
            ]),
            'scene-ground',
            '',
            0,
        )}
    `;
}

function star(cx, cy, size) {
    const at = (radius, angle) => [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
    return Array.from({ length: 10 }, (_, index) => {
        const angle = (index * Math.PI) / 5 - Math.PI / 2;
        const first = at(index % 2 ? size * 0.46 : size, angle);
        const second = at(index % 2 ? size : size * 0.46, angle + Math.PI / 5);
        return facet(
            `${cx},${cy} ${first.join(',')} ${second.join(',')}`,
            gold[[0, 2, 3, 1, 4, 3, 5, 2, 0, 1][index]],
        );
    }).join('');
}

function reviews() {
    return sculpture(
        Array.from({ length: 5 }, (_, index) => star(14 + index * 24, 15, 12)).join(''),
        'scene-stars',
    );
}

function envelope() {
    return sculpture(
        `
        ${facets([
            [5, '18,71 92,8 177,68 183,111 149,136 37,136 10,114'],
            [7, '18,71 92,8 177,68 95,100'],
            [2, '18,71 91,17 56,67'],
            [3, '91,17 177,68 127,68'],
            [0, '18,71 56,67 95,100'],
            [8, '127,68 177,68 95,100'],
            [12, '56,67 56,42 93,34 130,42 127,88 95,101'],
            [2, '56,42 93,34 93,85 56,67'],
            [5, '18,71 95,101 37,136 10,114'],
            [4, '95,101 177,68 183,111 149,136'],
            [1, '95,101 149,136 37,136'],
            [10, '18,71 95,101 10,114'],
            [12, '95,101 177,68 183,111'],
            [7, '37,136 95,101 107,105 149,136'],
        ])}
        <path d="M73 52h41M73 59h37M73 66h28" fill="none" stroke="#c1aa90" stroke-width="1.3" stroke-linecap="round"/>
        ${crease('M18 71l77 30 82-33M37 136l58-35 54 35m-54-35 12 4')}
    `,
        'scene-envelope',
    );
}

function modelSheet(mode, brand) {
    const shapes = {
        entry: [
            [0, '3,65 35,39 83,31 134,26 158,41 110,82'],
            [2, '3,65 35,39 61,57'],
            [10, '35,39 83,31 61,57'],
            [1, '83,31 134,26 102,54'],
            [10, '134,26 158,41 102,54'],
            [2, '102,54 158,41 110,82'],
            [1, '61,57 102,54 110,82'],
            [2, '3,65 61,57 84,78'],
            [0, '61,57 84,78 110,82'],
        ],
        identity: [
            [0, '30,21 120,13 142,72 17,76'],
            [2, '30,21 66,48 17,76'],
            [4, '66,48 120,13 142,72'],
            [1, '66,48 142,72 17,76'],
            [2, '66,48 120,13 118,54'],
            [4, '17,76 66,48 47,72'],
            [3, '66,48 118,54 142,72'],
        ],
        expansion: [
            [6, '8,41 26,18 60,25 80,15 104,28 140,17 158,39 127,72 45,79'],
            [1, '8,41 26,18 40,47'],
            [3, '26,18 60,25 40,47'],
            [12, '40,47 60,25 67,56'],
            [0, '60,25 80,15 96,49'],
            [4, '60,25 96,49 67,56'],
            [2, '80,15 104,28 96,49'],
            [1, '104,28 140,17 121,47'],
            [7, '121,47 140,17 158,39'],
            [4, '8,41 40,47 45,79'],
            [10, '40,47 67,56 45,79'],
            [8, '45,79 67,56 96,49'],
            [6, '45,79 96,49 112,71'],
            [1, '96,49 121,47 112,71'],
            [4, '112,71 121,47 158,39'],
        ],
        navigation: [
            [
                2,
                '3,53 38,26 51,9 59,37 80,33 100,64 127,47 151,18 178,32 151,38 126,77 103,83 58,79',
            ],
            [5, '3,53 38,26 42,45'],
            [0, '38,26 51,9 59,37 42,45'],
            [0, '42,45 59,37 79,75'],
            [3, '42,45 79,75 58,79'],
            [4, '59,37 80,33 79,75'],
            [5, '79,75 80,33 100,64 103,83'],
            [0, '103,83 100,64 119,30 127,47'],
            [4, '100,64 119,30 117,61 103,83'],
            [8, '103,83 127,47 151,38'],
            [3, '126,77 151,38 151,18 138,42'],
            [0, '151,18 178,32 151,38'],
        ],
    };
    const mark =
        mode === 'identity'
            ? brandFace(brand, { x: 60, y: 30, width: 46, height: 35 }) ||
              facets(
                  [
                      [6, '68,33 102,29 96,43 57,63'],
                      [3, '68,33 84,38 57,63'],
                      [1, '84,38 102,29 96,43'],
                      [5, '89,44 98,49 108,59'],
                      [0, '57,63 96,43 76,48'],
                  ],
                  blue,
              )
            : '';
    if (shapes[mode]) return sculpture(facets(shapes[mode]) + mark, `scene-${mode}`);

    const offset = mode === 'final' ? 7 : 0;
    return sculpture(
        `
            ${facets([
                [1, '7,28 34,14 60,20 78,12 98,20 132,13 153,26 159,76 2,77'],
                [8, '7,28 34,14 29,40'],
                [0, '34,14 60,20 61,32 29,40'],
                [4, '60,20 78,12 98,20 93,30 61,32'],
                [0, '98,20 132,13 124,34 93,30'],
                [3, '124,34 132,13 153,26'],
                [5, '153,26 159,76 135,59'],
                [3, '7,28 29,40 16,62 2,77'],
                [0, '2,77 16,62 53,64 61,77'],
                [2, '61,77 53,64 135,59 159,76'],
            ])}
            ${[0, 1, 2]
                .map((row) =>
                    [0, 1, 2, 3]
                        .map((col) => {
                            const x = 29 + col * 25 - row * 4;
                            const y = 36 + row * 11;
                            return (
                                facet(
                                    `${x},${y} ${x + 22},${y - 1} ${x + 23},${y + 8} ${x - 2},${y + 9}`,
                                    paper[(row + col) % 4],
                                ) +
                                `<path d="M${x + 3} ${y + 3}h12m-12 3h8" stroke="#bca88e" stroke-width=".7"/>`
                            );
                        })
                        .join(''),
                )
                .join('')}
            ${crease('M7 28l22 12 32-8 32-2 31 4 29-8')}
    `,
        `scene-${mode}`,
        `translate(${offset} 0)`,
    );
}

const scenes = {
    shop: ['0 0 264 159', shop],
    about: ['0 0 242 141', about],
    reviews: ['0 0 124 30', reviews],
    contact: ['0 0 194 146', envelope],
    entry: ['0 9 165 83', () => modelSheet('entry')],
    identity: ['0 8 165 83', (brand) => modelSheet('identity', brand)],
    expansion: ['0 7 165 83', () => modelSheet('expansion')],
    content: ['0 7 165 83', () => modelSheet('content')],
    navigation: ['0 6 180 84', () => modelSheet('navigation')],
    final: ['0 5 176 86', () => modelSheet('final')],
};

export function renderScene(name, className = '', brand = defaultBrand) {
    const scene = scenes[name];
    if (!scene) return '';
    const [viewBox, render] = scene;
    ordemNaCena = 0;
    return `<svg class="origami-scene origami-scene--${name} ${className}" xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true" focusable="false">${render(brand)}</svg>`;
}
