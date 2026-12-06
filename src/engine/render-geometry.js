// RNCWEB | OrigamiSite
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Vector3 } from 'three';

function findCrease(sheet, a, b) {
    if (a === null || b === null) {
        return null;
    }
    const id = `${Math.min(a, b)}:${Math.max(a, b)}`;
    return sheet.edges.get(id)?.crease ?? null;
}

export function createRenderGeometry(sheet) {
    const triangles = sheet.faces.flatMap((face) => {
        if (face.corners.length === 3) {
            return [{ face: face.id, indices: [0, 1, 2] }];
        }
        return face.corners.map((_, index) => ({
            face: face.id,
            indices: [index, (index + 1) % face.corners.length, null],
        }));
    });
    const positions = new Float32Array(triangles.length * 9);
    const normals = new Float32Array(positions.length);
    const folds = new Float32Array(positions.length);
    const barycentric = new Float32Array(positions.length);
    const uv = new Float32Array(triangles.length * 6);
    const hue = new Float32Array(triangles.length * 3);
    const geometry = new BufferGeometry();

    for (const [index, triangle] of triangles.entries()) {
        const corners = sheet.faces[triangle.face].corners.map((corner) => sheet.vertices[corner]);
        const center = corners.reduce(
            (sum, { u, v }) => ({ u: sum.u + u / corners.length, v: sum.v + v / corners.length }),
            { u: 0, v: 0 },
        );
        triangle.edges = triangle.indices.map((_, vertex) => {
            const a = triangle.indices[(vertex + 1) % 3];
            const b = triangle.indices[(vertex + 2) % 3];
            return findCrease(
                sheet,
                a === null ? null : corners[a].id,
                b === null ? null : corners[b].id,
            );
        });
        const tone = Math.sin((index + 4.46) * 18.85) * 0.43 + Math.sin(index * 2.43) * 0.18;
        triangle.indices.forEach((corner, point) => {
            const { u, v } = corner === null ? center : corners[corner];
            const uvIndex = index * 6 + point * 2;
            barycentric[index * 9 + point * 3 + point] = 1;
            hue[index * 3 + point] = tone;
            uv[uvIndex] = u;
            uv[uvIndex + 1] = v;
        });
    }

    const positionAttribute = new BufferAttribute(positions, 3).setUsage(DynamicDrawUsage);
    const normalAttribute = new BufferAttribute(normals, 3).setUsage(DynamicDrawUsage);
    const foldAttribute = new BufferAttribute(folds, 3).setUsage(DynamicDrawUsage);
    geometry.setAttribute('position', positionAttribute);
    geometry.setAttribute('normal', normalAttribute);
    geometry.setAttribute('aCrease', foldAttribute);
    geometry.setAttribute('aBarycentric', new BufferAttribute(barycentric, 3));
    geometry.setAttribute('aTone', new BufferAttribute(hue, 1));
    geometry.setAttribute('uv', new BufferAttribute(uv, 2));

    const centers = sheet.faces.map(() => new Vector3());
    const faceNormals = sheet.faces.map(() => new Vector3());
    const normalEdge = new Vector3();
    const intensity = new Float32Array(sheet.creases.length);

    function update(coordinates, angles, history) {
        for (let faceIndex = 0; faceIndex < coordinates.length; faceIndex += 1) {
            const corners = coordinates[faceIndex];
            const center = centers[faceIndex].set(0, 0, 0);
            for (const corner of corners) {
                center.add(corner);
            }
            center.multiplyScalar(1 / corners.length);
            normalEdge.subVectors(corners[2], corners[1]);
            faceNormals[faceIndex].subVectors(corners[1], corners[0]).cross(normalEdge).normalize();
        }
        for (const crease of sheet.creases) {
            const active = Math.min(1, Math.abs(angles[crease.id]) / crease.limit);
            intensity[crease.id] = active * 0.86 + history[crease.id] * 0.19;
        }
        for (let index = 0; index < triangles.length; index += 1) {
            const { face, indices, edges } = triangles[index];
            const normal = faceNormals[face];
            const leftFold = edges[0] === null ? 0.04 : intensity[edges[0]];
            const rightFold = edges[1] === null ? 0.04 : intensity[edges[1]];
            const middleFold = edges[2] === null ? 0.04 : intensity[edges[2]];
            for (let corner = 0; corner < 3; corner += 1) {
                const i = index * 9 + corner * 3;
                const cornerIndex = indices[corner];
                const { x, y, z } =
                    cornerIndex === null ? centers[face] : coordinates[face][cornerIndex];
                positions[i] = x;
                positions[i + 1] = y;
                positions[i + 2] = z;
                normals[i] = normal.x;
                normals[i + 1] = normal.y;
                normals[i + 2] = normal.z;
                folds[i] = leftFold;
                folds[i + 1] = rightFold;
                folds[i + 2] = middleFold;
            }
        }
        positionAttribute.needsUpdate = true;
        normalAttribute.needsUpdate = true;
        foldAttribute.needsUpdate = true;
    }

    return { geometry, update, triangles: triangles.length };
}
