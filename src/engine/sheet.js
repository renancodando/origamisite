// RNCWEB | OrigamiSite
import { Matrix4, Vector3 } from 'three';
import { ramp, transitionAt } from '../animations/timeline.js';

const COLUMN_BOUNDARIES = [-11, -8.6, -6.45, -4.9, -2.7, -1.15, 0.65, 2.55, 4.3, 6.65, 8.22, 11];
const NUMBER_OF_COLUMNS = COLUMN_BOUNDARIES.length - 1;
const CENTRAL_COLUMN = 5;
const MAX_ANGLE = Math.PI * 0.65;

function noise(seed) {
    const value = Math.sin(seed * 77.686) * 43758.5453;
    return value - Math.floor(value);
}

export function createSheet() {
    const vertices = [];
    const faces = [];
    const creases = [];
    const edges = new Map();

    function vertex(x, y) {
        const id = vertices.length;
        vertices.push({ id, x, y, u: (x + 11) / 22, v: (y + 6.8) / 13.6 });
        return id;
    }

    function edgeId(start, end) {
        return `${Math.min(start, end)}:${Math.max(start, end)}`;
    }

    function addFace(polygon, parent = null, axis = null, role = 'spine', column = 0, side = 0) {
        const id = faces.length;
        const area = polygon.reduce((sum, vertexId, index) => {
            const a = vertices[vertexId];
            const b = vertices[polygon[(index + 1) % polygon.length]];
            return sum + a.x * b.y - a.y * b.x;
        }, 0);
        const corners = area >= 0 ? polygon : [...polygon].reverse();
        const face = { id, parent, corners, role, column, side, crease: null };
        faces.push(face);
        for (let i = 0; i < corners.length; i += 1) {
            const start = corners[i];
            const end = corners[(i + 1) % corners.length];
            const key = edgeId(start, end);
            if (!edges.has(key)) {
                edges.set(key, { id: key, vertices: [start, end], faces: [], crease: null });
            }
            edges.get(key).faces.push(id);
        }

        if (axis) {
            const [a, b] = axis;
            const pivot = vertices[a];
            const direction = new Vector3(vertices[b].x - pivot.x, vertices[b].y - pivot.y, 0);
            const crease = {
                id: creases.length,
                parent,
                child: id,
                axis,
                pivot: new Vector3(pivot.x, pivot.y, 0),
                direction: direction.normalize(),
                limit: MAX_ANGLE,
                role,
                column,
                side,
                type: (id + column + (side < 0 ? 1 : 0)) % 2 ? 'vale' : 'montanha',
            };
            const edge = edges.get(edgeId(a, b));
            edge.crease = crease.id;
            face.crease = crease.id;
            creases.push(crease);
        }
        return id;
    }

    const tops = COLUMN_BOUNDARIES.map((x, i) => vertex(x, 0.33 + (noise(i + 16) - 0.5) * 0.55));
    const bottoms = COLUMN_BOUNDARIES.map((x, i) => vertex(x, -0.4 + (noise(i + 61) - 0.5) * 0.59));
    const spine = [];

    function addSpine(index, previous, hingeColumn) {
        const axis = previous == null ? null : [bottoms[hingeColumn], tops[hingeColumn]];
        spine[index] = addFace(
            [bottoms[index], bottoms[index + 1], tops[index + 1], tops[index]],
            previous,
            axis,
            'spine',
            index,
        );
    }

    addSpine(CENTRAL_COLUMN, null);
    for (let i = CENTRAL_COLUMN + 1; i < NUMBER_OF_COLUMNS; i += 1) {
        addSpine(i, spine[i - 1], i);
    }
    for (let i = CENTRAL_COLUMN - 1; i >= 0; i -= 1) {
        addSpine(i, spine[i + 1], i + 1);
    }

    function addWing(index, side, base) {
        const a = base[index];
        const b = base[index + 1];
        const left = COLUMN_BOUNDARIES[index];
        const right = COLUMN_BOUNDARIES[index + 1];
        const width = right - left;
        const seed = index * 7 + (side === 1 ? 4 : 722);
        const midX = left + width * (0.23 + noise(seed + 1) * 0.54);
        const mid = vertex(midX, side * (1.55 + noise(seed + 2) * 0.85));
        const wing = addFace([a, b, mid], spine[index], [a, b], 'wing', index, side);
        const leftCorner = vertex(left, side * (2.05 + noise(seed + 3) * 0.9));
        const rightCorner = vertex(right, side * (2.0 + noise(seed + 4) * 1.2));
        const leftFace = addFace([a, mid, leftCorner], wing, [a, mid], 'wingLeft', index, side);
        const rightFace = addFace([b, rightCorner, mid], wing, [mid, b], 'wingRight', index, side);
        const tip = vertex(midX + (noise(seed + 5) - 0.5) * width * 0.35, side * 6.6);
        const leftTip = vertex(left, side * (5.65 + noise(seed + 6) * 0.7));
        const rightTip = vertex(right, side * (5.65 + noise(seed + 7) * 0.7));
        addFace(
            [leftCorner, mid, tip, leftTip],
            leftFace,
            [leftCorner, mid],
            'outerLeft',
            index,
            side,
        );
        const copyTip = vertex(vertices[tip].x, vertices[tip].y);
        addFace(
            [mid, rightCorner, rightTip, copyTip],
            rightFace,
            [mid, rightCorner],
            'outerRight',
            index,
            side,
        );
    }

    for (let i = 0; i < NUMBER_OF_COLUMNS; i += 1) {
        addWing(i, 1, tops);
        addWing(i, -1, bottoms);
    }

    return { vertices, faces, edges, creases };
}

const POSES = {
    entrada: { spine: 0, wing: 0, side: 0, outer: 0, offset: 0 },
    inicio: { spine: 0.12, wing: 0.31, side: 0.39, outer: 0.48, offset: 0.4 },
    servicos: { spine: 0.19, wing: 0.38, side: 0.3, outer: 0.36, offset: 1.4 },
    processo: { spine: 0.28, wing: 0.42, side: 0.43, outer: 0.5, offset: 3.4 },
    loja: { spine: 0.17, wing: 0.38, side: 0.46, outer: 0.41, offset: 4.4 },
    sobre: { spine: 0.2, wing: 0.54, side: 0.45, outer: 0.4, offset: 5.9 },
    avaliacoes: { spine: 0.19, wing: 0.27, side: 0.44, outer: 0.55, offset: 7.6 },
    contato: { spine: 0.19, wing: 0.64, side: 0.34, outer: 0.53, offset: 8.7 },
    transformacao: { spine: 0.15, wing: 0.48, side: 0.43, outer: 0.57, offset: 9.5 },
};
const IN_BETWEEN = { spine: 0.13, wing: 0.68, side: 0.58, outer: 0.61, offset: 10.1 };
const POSE_WEIGHT = {
    spine: 'spine',
    wing: 'wing',
    wingLeft: 'side',
    wingRight: 'side',
    outerLeft: 'outer',
    outerRight: 'outer',
};

function poseAngle(crease, pose) {
    const { column, role, side, type } = crease;
    const amount = pose[POSE_WEIGHT[role]];
    const tone = 0.4 + noise(column * 4 + pose.offset + (side < 0 ? 31 : 0)) * 0.8;
    const direction = type === 'montanha' ? 1 : -1;
    const reverse = role.startsWith('outer') && (column + Math.floor(pose.offset)) % 5 === 1;
    return direction * amount * (reverse ? 2 : tone);
}

export function fillPoseAngles(sheet, frame, output = new Float64Array(sheet.creases.length)) {
    const start = POSES[frame.from] ?? POSES.entrada;
    const end = POSES[frame.to] ?? start;
    const choreography = transitionAt(frame.t);
    const entry = frame.from === 'entrada' && frame.to === 'inicio';

    for (const crease of sheet.creases) {
        if (start === end) {
            output[crease.id] = poseAngle(crease, start);
        } else if (entry) {
            const distance = Math.abs(CENTRAL_COLUMN - crease.column);
            const delay = distance * 0.055 + (crease.role.startsWith('outer') ? 0.09 : 0);
            const fold = ramp(frame.t, 0.08 + delay, 0.62 + delay);
            const firstAngle = poseAngle(crease, start);
            output[crease.id] = firstAngle + (poseAngle(crease, end) - firstAngle) * fold;
        } else {
            output[crease.id] =
                poseAngle(crease, start) * choreography.outgoing +
                poseAngle(crease, IN_BETWEEN) * choreography.conversion +
                poseAngle(crease, end) * choreography.incoming;
        }
    }
    return output;
}

export function createCreaseHistory(sheet) {
    const values = new Float32Array(sheet.creases.length);
    return {
        values,
        visit(angles) {
            for (const crease of sheet.creases) {
                const value = Math.min(1, Math.abs(angles[crease.id]) / crease.limit);
                values[crease.id] = Math.max(values[crease.id], value);
            }
            return values;
        },
    };
}

// memória determinística: o máximo acumulado depende só da posição na entrada, nunca do caminho
export function createCreaseMemory(sheet, { from = 'entrada', to = 'inicio', samples = 48 } = {}) {
    const total = sheet.creases.length;
    const table = new Float32Array((samples + 1) * total);
    const angles = new Float64Array(total);
    for (let step = 0; step <= samples; step += 1) {
        fillPoseAngles(sheet, { from, to, t: step / samples }, angles);
        for (const crease of sheet.creases) {
            const value = Math.min(1, Math.abs(angles[crease.id]) / crease.limit);
            const before = step ? table[(step - 1) * total + crease.id] : 0;
            table[step * total + crease.id] = Math.max(before, value);
        }
    }
    const values = new Float32Array(total);
    return {
        values,
        at(position) {
            const scaled = Math.min(1, Math.max(0, position)) * samples;
            const low = Math.floor(scaled);
            const high = Math.min(samples, low + 1);
            const mix = scaled - low;
            for (let id = 0; id < total; id += 1) {
                const a = table[low * total + id];
                values[id] = a + (table[high * total + id] - a) * mix;
            }
            return values;
        },
    };
}

export function createFoldSolver(sheet) {
    const matrices = sheet.faces.map(() => new Matrix4());
    const coordinates = sheet.faces.map((face) => face.corners.map(() => new Vector3()));
    const before = sheet.creases.map(({ pivot }) =>
        new Matrix4().makeTranslation(pivot.x, pivot.y, 0),
    );
    const after = sheet.creases.map(({ pivot }) =>
        new Matrix4().makeTranslation(-pivot.x, -pivot.y, 0),
    );
    const local = new Matrix4();
    const rotation = new Matrix4();

    function solve(angles) {
        for (const face of sheet.faces) {
            const matrix = matrices[face.id];
            if (face.crease !== null) {
                const crease = sheet.creases[face.crease];
                const requested = angles[crease.id] ?? 0;
                const angle = Math.max(-crease.limit, Math.min(crease.limit, requested));
                rotation.makeRotationAxis(crease.direction, angle);
                local.copy(before[crease.id]).multiply(rotation).multiply(after[crease.id]);
                matrix.multiplyMatrices(matrices[crease.parent], local);
            }
            for (let index = 0; index < face.corners.length; index += 1) {
                const vertex = sheet.vertices[face.corners[index]];
                coordinates[face.id][index].set(vertex.x, vertex.y, 0).applyMatrix4(matrix);
            }
        }
        return coordinates;
    }

    return {
        coordinates,
        matrices,
        solve,
        hingeError() {
            let error = 0;
            for (const { parent, child, axis } of sheet.creases) {
                for (const joint of axis) {
                    const a = coordinates[parent][sheet.faces[parent].corners.indexOf(joint)];
                    const b = coordinates[child][sheet.faces[child].corners.indexOf(joint)];
                    error = Math.max(error, a.distanceTo(b));
                }
            }
            return error;
        },
    };
}
