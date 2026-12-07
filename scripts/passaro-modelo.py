"""RNCWEB | Malha e juntas do grou em papel.

Regerar a malha do navegador:
    blender -b -t 1 --factory-startup --python scripts/passaro-modelo.py
"""
import json
from pathlib import Path

import bpy
from mathutils import Vector

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

PAPEL = ("marfim", "seda", "dourado", "vinco", "borda", "olho")

for nome, rgb in zip(PAPEL, [
    (.93, .87, .74), (.98, .93, .83), (.82, .61, .36),
    (.70, .54, .40), (.95, .80, .59), (.14, .10, .07),
]):
    material = bpy.data.materials.new(nome)
    material.diffuse_color = (*rgb, 1)

partes = []


def placa(nome, pai, pivo, pontos, faces, espessura=.009):
    """As faces da dobradura compartilham vértices antes de ganhar espessura."""
    # Três usa Y para cima e Blender usa Z para cima.
    def para_blender(p):
        return (p[0], -p[2], p[1])

    malha = bpy.data.meshes.new(nome)
    malha.from_pydata([para_blender(p) for p in pontos], [], [f[1] for f in faces])
    malha.update()
    objeto = bpy.data.objects.new(nome, malha)
    bpy.context.collection.objects.link(objeto)
    objeto.location = para_blender(pivo)
    for nome_material in PAPEL:
        malha.materials.append(bpy.data.materials[nome_material])
    for poligono, (material, _) in zip(malha.polygons, faces):
        poligono.material_index = material

    if espessura:
        volume = objeto.modifiers.new("Espessura real do papel", "SOLIDIFY")
        volume.thickness = espessura
        volume.offset = 0
        volume.material_offset = 1
        volume.material_offset_rim = 4
    objeto.modifiers.new("Triângulos do navegador", "TRIANGULATE")
    dados = objeto.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    grupos = {}
    for poligono in dados.polygons:
        vertices = grupos.setdefault(PAPEL[poligono.material_index], [])
        for indice in poligono.vertices:
            v = dados.vertices[indice].co
            vertices.extend(round(i, 5) for i in (v.x, v.z, -v.y))
    objeto.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
    partes.append({"id": nome, "parent": pai, "pivot": pivo, "surfaces": grupos})
    return objeto


corpo = placa("corpo", None, (0, 0, 0), [
    (-.51, .02, 0), (-.22, .20, 0), (.22, .14, 0), (.44, .035, 0),
    (.14, -.18, 0), (-.25, -.14, 0), (-.18, .025, .24), (.15, -.02, .22),
    (-.18, .025, -.24), (.15, -.02, -.22), (.02, -.105, .13), (.02, -.105, -.13),
], [
    (0, (0, 1, 6)), (1, (1, 2, 6)), (0, (6, 2, 7)), (1, (7, 2, 3)),
    (2, (0, 6, 5)), (3, (6, 10, 5)), (2, (6, 7, 10)), (2, (7, 3, 4)),
    (3, (7, 4, 10)), (4, (10, 4, 5)),
    (0, (0, 8, 1)), (1, (1, 8, 2)), (0, (8, 9, 2)), (1, (9, 3, 2)),
    (2, (0, 5, 8)), (3, (8, 5, 11)), (2, (8, 11, 9)), (2, (9, 4, 3)),
    (3, (9, 11, 4)), (4, (11, 5, 4)),
], .004)

placa("pescoco", "corpo", (.28, .065, 0), [
    (-.10, -.09, .11), (-.10, -.09, -.11), (.17, .45, .04),
    (.17, .45, -.04), (.28, .53, 0), (.03, .24, 0), (.14, .11, 0), (.16, -.035, 0),
], [
    (0, (0, 2, 5)), (1, (5, 2, 4)), (2, (0, 5, 6)), (1, (5, 4, 6)),
    (3, (0, 6, 7)), (0, (1, 5, 3)), (1, (5, 4, 3)), (2, (1, 6, 5)),
    (1, (5, 6, 4)), (3, (1, 7, 6)), (1, (2, 3, 4)),
], .007)

placa("cabeca", "pescoco", (.19, .44, 0), [
    (-.028, -.05, .043), (-.028, -.05, -.043), (.072, .087, 0),
    (.126, .052, .055), (.126, .052, -.055), (.356, -.017, 0),
    (.11, -.04, 0), (.109, .042, .057), (.084, .033, .053), (.1, .021, .057),
    (.109, .042, -.057), (.084, .033, -.053), (.1, .021, -.057),
], [
    (0, (0, 3, 2)), (1, (0, 6, 3)), (0, (1, 2, 4)), (1, (1, 4, 6)),
    (4, (2, 3, 4)), (1, (3, 5, 4)), (2, (3, 6, 5)), (3, (4, 5, 6)),
    (5, (7, 8, 9)), (5, (10, 12, 11)),
], .004)

placa("cauda", "corpo", (-.33, .06, 0), [
    (.12, .03, .15), (.12, .03, -.15), (-.21, .04, .20), (-.21, .04, -.20),
    (-.63, .20, .015), (-.25, -.08, 0),
], [
    (1, (0, 2, 4)), (0, (1, 4, 3)), (2, (0, 4, 5)), (3, (1, 5, 4)),
], .010)

for lado, sinal in (("direita", 1), ("esquerda", -1)):
    def espelhar(pontos):
        return [(x, y, z * sinal) for x, y, z in pontos]

    def orientar(faces):
        return faces if sinal == 1 else [(cor, tuple(reversed(face))) for cor, face in faces]

    raiz = f"asa-{lado}"
    placa(raiz, "corpo", (-.04, .085, .14 * sinal), espelhar([
        (.21, .01, 0), (-.19, 0, 0), (.14, .20, .53),
        (-.235, .10, .72), (-.03, .083, .42), (.02, -.027, .20),
    ]), orientar([
        (1, (0, 2, 4)), (0, (2, 3, 4)), (2, (3, 1, 4)),
        (3, (1, 5, 4)), (1, (5, 0, 4)),
    ]), .011)
    placa(f"ponta-{lado}", raiz, (-.03, .083, .42 * sinal), espelhar([
        (.17, .117, .11), (-.205, .017, .30), (0, 0, 0),
        (-.18, .24, .87), (-.08, .14, .49), (-.27, .13, .62),
    ]), orientar([
        (1, (0, 3, 4)), (0, (0, 4, 2)), (2, (2, 4, 1)), (4, (1, 4, 5)),
        (0, (4, 3, 5)),
    ]), .009)

# Os apoios também são planos dobrados e encaixam na parte inferior do peito.
for lado, sinal in (("direita", 1), ("esquerda", -1)):
    placa(f"apoio-{lado}", "corpo", (.04, -.13, sinal * .11), [
        (0, .01, sinal * .04), (-.10, -.07, sinal * .025), (.17, -.067, sinal * .075),
        (.045, -.053, -sinal * .028),
    ], [(2, (0, 1, 3)), (4, (0, 3, 2)), (3, (1, 2, 3))], .004)

for parte in partes:
    if parte["parent"]:
        obj = bpy.data.objects[parte["id"]]
        obj.parent = bpy.data.objects[parte["parent"]]
        obj.matrix_parent_inverse.identity()
        assert all(Vector(tri).length < 2 for tri in [
            valores[i:i+3] for valores in parte["surfaces"].values()
            for i in range(0, len(valores), 3)
        ])

arquivo = Path(__file__).resolve().parents[1] / "src/assets/geometry/passaro-modelo.json"
arquivo.write_text(json.dumps(partes, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf8")
print(f"RNCWEB · {len(partes)} peças · {sum(len(p)//9 for x in partes for p in x['surfaces'].values())} triângulos")
