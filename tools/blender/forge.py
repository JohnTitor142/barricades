# Boîte à outils de l'équipement : lames, plaques, runes, palettes des monstres. Utilisée par armes.py et armures.py.
from hero import *

MADE = []

class piece:
    """Tout ce qui est créé dans le bloc devient un seul maillage, déplacé dans le repère `where`."""
    def __init__(self, name, where=None): self.name, self.where = name, where or Matrix()
    def __enter__(self): self.before = set(sc.objects)
    def __exit__(self, *_):
        new = [o for o in sc.objects if o not in self.before]
        for o in new: o.data.transform(self.where)
        bpy.ops.object.select_all(action='DESELECT')
        for o in new: o.select_set(True)
        bpy.context.view_layer.objects.active = new[0]
        if len(new) > 1: bpy.ops.object.join()
        new[0].name = new[0].data.name = self.name; MADE.append(new[0])

def edge(rows, thick, m, m2, front=0.4, back=0.4, m3=None):
    """Lame le long de y : rows = [(y, milieu z, demi-largeur)]. front, back : part de la largeur affûtée de chaque côté (0 = dos épais)."""
    bm = bmesh.new(); rings = []
    for y, z, h in rows:
        t = thick/2 * min(1, h/0.08 + 0.15); f, b = h*(1-2*front), -h*(1-2*back)
        ring_ = [(0,h), (t,f), (t,b), (0,-h) if back else (t*0.2,-h), (-t,b), (-t,f)]
        rings.append([bm.verts.new((x, y, z+k)) for x, k in ring_])
    for p, q in zip(rings, rings[1:]):
        for j in range(6): bm.faces.new((p[j], p[(j+1) % 6], q[(j+1) % 6], q[j])).material_index = {0: 1, 5: 1, 2: 2, 3: 2}.get(j, 0)
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj('lame', bm, m, m2, m3 or (m2 if back else m))
def bar(a, b, w, depth, m):
    """Losange plat de a à b (y, z), épais de `depth` : une rune qui dépasse des deux faces de la lame."""
    a, b = V((0, *a)), V((0, *b)); d = b-a; n = V((0, -d.z, d.y)).normalized()*w; mid = a + d*0.4; bm = bmesh.new()
    A, B = ([bm.verts.new(p + V((x,0,0))) for p in (a, mid+n, b, mid-n)] for x in (-depth/2, depth/2))
    bm.faces.new(A); bm.faces.new(B)
    for i in range(4): bm.faces.new((A[i], A[(i+1) % 4], B[(i+1) % 4], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj('rune', bm, m)
def flat(points, depth, m, x=0.0):
    """Plaque découpée dans le plan (y, z)."""
    bm = bmesh.new(); A, B = ([bm.verts.new((x+s*depth/2, y, z)) for y, z in points] for s in (-1, 1)); n = len(points)
    bm.faces.new(A); bm.faces.new(B)
    for i in range(n): bm.faces.new((A[i], A[(i+1) % n], B[(i+1) % n], B[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj('plaque', bm, m)
def rod(pts, r, m, m2=None, sides=7, step=0.09, lip=0.08):
    return tube('tige', pts, r if hasattr(r, '__len__') else [r]*len(pts), m, m2 or m, step, lip, sides)
def grip(a, b, r, m, end=None, big=0.065):
    rod([(0,a,0), (0,b,0)], r, m, lip=0.1)
    if end: ball((0,a-0.03,0), big, end)
def tassel(at_, m, long=0.42, n=5):
    for i in range(n):
        k = (i - (n-1)/2)/n; spike(at_, V(at_) + V((k*0.1, -long*(1-abs(k)*0.5), k*0.28)), 0.05, m, 4)

# ---------------------------------------------------------------- matières : un monstre, une palette
def look(steel, fil, rune, glow, **rest): return {'S': mat('acier', steel), 'E': mat('fil', fil), 'R': mat('rune', rune, glow)} | {k: mat(k, *v) for k, v in rest.items()}
B = look((176,142,104), (238,220,184), (255,96,60), 1.2, os_=((240,224,190),), cuir_=((110,66,44),), roche=((122,98,84),))
W = look((74,68,86), (255,158,84), (255,120,40), 2, corne_=((236,220,182),), aile=((188,60,44),), noir=((48,42,54),), cuir_=((116,44,38),))
L = look((62,178,158), (222,255,236), (150,240,255), 2, or_=((244,192,84),), crin=((246,240,224),), fonce=((28,98,112),))
A = look((62,52,92), (206,178,255), (196,92,255), 2.6, lune=((216,206,236),), nuit=((38,30,62),))

def save(path, keep=True):
    """keep : les maillages « objet__os » du jeu ; sinon les objets des icônes."""
    bpy.ops.object.select_all(action='DESELECT'); chosen = [o for o in MADE if ('__' in o.name) == keep]
    for o in chosen: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_texcoords=False)
    print(path, len(chosen), 'maillages', sum(len(p.vertices)-2 for o in chosen if o.data for p in o.data.polygons), 'triangles')
