# L'arsenal : les armes de niveau 2 à 5 (celles de niveau 1 sont dans les modèles des chasseurs), et les objets des icônes du menu.
# Usage : python tools/blender/armes.py client/src/maquette3d/assets/armes.glb tools/blender/objets.glb
# Un maillage par arme et par os, « epee_vouivre__sword », posé là où le chasseur range son arme : le jeu l'attache à cet os.
# Mêmes longueurs pour toutes les armes d'un type : la portée des règles est la pointe qu'on voit. Matières imposées : acier, fil, rune.
import sys, os, re; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from hero import *

for script, names in (('chasseur', 'BACK'), ('lames', 'STOW_R'), ('lance', 'STOW'), ('arc', 'STOW_B')):  # repères écrits une seule fois, chez le chasseur
    exec(re.search(rf'^{names}\b.*=.*', open(f'{HERE}/{script}.py').read(), re.M)[0])
SHIELD = blade((0,0.24,1.36), 180, 0, 0) @ Matrix.Diagonal((1.14, 1, 1.14, 1))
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

# ---------------------------------------------------------------- grandes épées : poignée de -0,28 à 0,24, pointe à 2,5 m
with piece('epee_behemoth__sword', BACK):
    edge([(0.3,0.03,0.3), (0.62,0.05,0.36), (0.86,0.02,0.32), (1.2,0.06,0.4), (1.42,0.03,0.35), (1.8,0.08,0.43), (2.05,0.05,0.4), (2.36,0.09,0.42), (2.5,0.0,0.28)], 0.3, B['S'], B['E'], 0.2, 0, B['roche'])
    for y, z in ((0.72,-0.32), (1.12,-0.36), (1.55,-0.35), (1.95,-0.38)): spike((0,y,z+0.1), (0,y+0.16,z-0.12), 0.12, B['roche'], 5)  # crête du dos
    for a, b in (((0.62,-0.02),(1.02,0.12)), ((1.1,0.12),(1.5,-0.06)), ((1.56,0.0),(2.1,0.16))): bar(a, b, 0.06, 0.34, B['R'])  # fissures ardentes
    for s in (-1, 1): spike((0,0.3,s*0.1), (0,0.86,s*0.5), 0.12, B['os_'], 7, (0,-0.12,s*0.14), 6)
    for y in (0.3, 0.42): block((0,y,0.02), (0.37,0.07,0.66 if y > 0.35 else 0.4), B['cuir_'])
    grip(-0.28, 0.26, 0.044, B['cuir_'], B['os_'], 0.09)
with piece('epee_vouivre__sword', BACK):
    edge([(0.28,0.02,0.2), (0.6,0.06,0.27), (1.0,0.1,0.31), (1.45,0.09,0.33), (1.85,-0.0,0.31), (2.2,-0.16,0.22), (2.5,-0.4,0.02)], 0.23, W['S'], W['E'], 0.24, 0, W['noir'])
    for y, z, k in ((0.62,-0.18,0.2), (0.92,-0.19,0.24), (1.24,-0.21,0.27), (1.56,-0.22,0.28), (1.86,-0.28,0.24)): spike((0,y,z+0.08), (0,y+0.3,z-k), 0.085, W['corne_'], 5, (0,-0.05,-0.03))
    for y, z in ((0.62,0.06), (0.95,0.1), (1.28,0.11), (1.6,0.07)): bar((y,z-0.06), (y+0.27,z+0.02), 0.055, 0.28, W['R'])
    for s in (-1, 1):  # garde : deux ailes ouvertes et leurs doigts
        flat([(0.22,s*0.04), (0.52,s*0.2), (0.62,s*0.52), (0.4,s*0.42), (0.34,s*0.54), (0.2,s*0.36), (0.1,s*0.42), (0.1,s*0.1)], 0.09, W['aile'])
        rod([(0,0.22,s*0.03), (0,0.5,s*0.22), (0,0.66,s*0.56)], [0.05,0.04,0.02], W['noir'], sides=6)
    ball((0,0.27,0), 0.1, W['R']); grip(-0.28, 0.22, 0.042, W['cuir_']); spike((0,-0.26,0), (0,-0.46,0.06), 0.065, W['corne_'], 6)
with piece('epee_long__sword', BACK):
    edge([(0.3,-0.03,0.16), (0.7,0.03,0.2), (1.15,0.08,0.25), (1.6,0.08,0.3), (1.95,0.0,0.3), (2.25,-0.14,0.2), (2.5,-0.36,0.02)], 0.18, L['S'], L['E'], 0.3, 0, L['fonce'])
    rod([(0,0.3,-0.18), (0,0.9,-0.17), (0,1.5,-0.2), (0,1.95,-0.28), (0,2.3,-0.33)], [0.05,0.05,0.045,0.035,0.02], L['or_'], sides=6)  # dos coulé d'or
    for y in (0.95, 1.45, 1.9): spike((0,y,-0.18), (0,y+0.2,-0.42), 0.06, L['or_'], 5, (0,-0.06,-0.02))  # vagues
    for y, z in ((0.55,0.0), (0.85,0.03), (1.15,0.06), (1.45,0.07)): bar((y,z-0.05), (y+0.24,z+0.03), 0.045, 0.23, L['R'])
    ring((0,0.27,0), (0,1,0), 0.2, 0.05, L['or_'], 12); ball((0,0.27,0), 0.13, L['R'])
    for s in (-1, 1): spike((0,0.27,s*0.18), (0,0.45,s*0.4), 0.06, L['or_'], 5, (0,-0.08,s*0.05))
    grip(-0.28, 0.2, 0.04, L['fonce']); ring((0,-0.33,0), (1,0,0), 0.07, 0.024, L['or_'], 9); tassel((0,-0.38,0), L['crin'])
with piece('epee_astre__sword', BACK):
    edge([(0.36,0.27,0.09), (0.9,0.31,0.14), (1.6,0.3,0.15), (2.15,0.18,0.12), (2.5,0.02,0.02)], 0.22, A['S'], A['E'], 0.45, 0, A['nuit'])
    edge([(0.36,-0.23,0.08), (0.9,-0.27,0.12), (1.5,-0.27,0.12), (1.9,-0.2,0.09), (2.16,-0.1,0.02)], 0.22, A['S'], A['nuit'], 0, 0.45, A['E'])
    for a, b, w in (((0.4,0.02),(0.95,0.05),0.1), ((0.86,0.0),(1.42,0.04),0.13), ((1.32,0.03),(1.86,0.0),0.11), ((1.8,0.02),(2.14,0.02),0.06)): bar(a, b, w, 0.2, A['R'])
    for x, y, z in ((0.17,0.75,0.12), (-0.17,1.1,-0.1), (0.17,1.5,0.1), (-0.16,1.75,0.06)): spike((x,y,z), (x*1.1,y+0.2,z), 0.05, A['R'], 4)  # éclats qui flottent
    rod([(0,0.62,0.52), (0,0.36,0.42), (0,0.25,0.18), (0,0.22,0), (0,0.25,-0.18), (0,0.36,-0.42), (0,0.62,-0.52)], [0.015,0.05,0.07,0.08,0.07,0.05,0.015], A['lune'], sides=6)  # croissant de lune
    ball((0,0.25,0), 0.1, A['R']); grip(-0.28, 0.2, 0.042, A['nuit']); spike((0,-0.24,0), (0,-0.46,0), 0.075, A['R'], 5)

# ---------------------------------------------------------------- lames jumelles : poignée de -0,13 à 0,12, pointe à 1,55 m
for n, stow in (('R', STOW_R), ('L', STOW_L)):
    with piece(f'lames_behemoth__blade_{n}', stow):
        edge([(0.14,-0.02,0.13), (0.4,0.07,0.16), (0.75,0.15,0.17), (1.05,0.16,0.15), (1.32,0.08,0.1), (1.55,-0.08,0.02)], 0.18, B['os_'], B['E'], 0.25, 0, B['S'])
        for y, z in ((0.34,0.03), (0.7,0.12)): block((0,y,z), (0.22,0.07,0.36), B['cuir_'])
        for a, b in (((0.42,0.03),(0.66,0.12)), ((0.78,0.14),(1.12,0.15))): bar(a, b, 0.045, 0.24, B['R'])
        spike((0,0.14,-0.05), (0,0.42,-0.26), 0.07, B['roche'], 6, (0,-0.06,-0.04)); block((0,0.14,0), (0.17,0.09,0.32), B['S']); grip(-0.14, 0.12, 0.038, B['cuir_'], B['roche'], 0.075)
    with piece(f'lames_vouivre__blade_{n}', stow):
        for z, top, k in ((0.2,1.28,0.12), (0.0,1.55,0.0), (-0.19,1.2,-0.1)):  # trois griffes
            edge([(0.2,z*0.8,0.07), (0.5,z+0.05,0.085), (0.85,z+0.09+k,0.08), (top-0.2,z+0.05+k,0.055), (top,z-0.06+k,0.01)], 0.12, W['S'], W['E'], 0.35, 0, W['noir'])
            bar((0.32,z*0.9), (0.62,z+0.05), 0.04, 0.16, W['R'])
        rod([(0,0.16,-0.27), (0,0.2,0), (0,0.16,0.29)], [0.06,0.09,0.06], W['corne_'], sides=7)
        flat([(0.12,-0.05), (0.2,-0.3), (0.0,-0.36), (0.02,-0.2), (-0.12,-0.2)], 0.07, W['aile']); grip(-0.14, 0.14, 0.036, W['cuir_']); spike((0,-0.13,0), (0,-0.3,0.05), 0.05, W['corne_'], 5)
    with piece(f'lames_long__blade_{n}', stow):
        edge([(0.16,0.0,0.07), (0.45,0.06,0.09), (0.8,0.02,0.11), (1.15,0.07,0.1), (1.4,0.02,0.06), (1.55,-0.06,0.01)], 0.13, L['S'], L['E'], 0.38, 0, L['or_'])
        for y, z in ((0.3,0.02), (0.55,0.05), (0.8,0.02)): bar((y,z-0.02), (y+0.2,z+0.02), 0.032, 0.17, L['R'])
        for s in (-1, 1): rod([(0,0.15,0), (0,0.24,s*0.14), (0,0.14,s*0.24), (0,0.02,s*0.2)], [0.045,0.04,0.034,0.02], L['or_'], sides=6)
        ball((0,0.15,0), 0.075, L['R']); grip(-0.14, 0.11, 0.034, L['fonce'], L['or_'], 0.05); tassel((0,-0.18,0), L['crin'], 0.36, 4)
    with piece(f'lames_astre__blade_{n}', stow):  # un croissant de lune, et ce qu'il a mordu
        edge([(0.02,0.3,0.01), (0.22,0.33,0.09), (0.55,0.33,0.14), (0.9,0.27,0.15), (1.25,0.13,0.11), (1.55,-0.1,0.01)], 0.15, A['S'], A['E'], 0.42, 0, A['nuit'])
        rod([(0,0.12,0), (0,0.2,0.14), (0,0.34,0.24)], [0.05,0.05,0.04], A['lune'], sides=6); rod([(0,0.12,0), (0,0.5,-0.05), (0,0.9,0.08), (0,1.02,0.2)], [0.05,0.04,0.035,0.03], A['lune'], sides=6)
        for a, b, w in (((0.3,0.06),(0.6,0.12),0.065), ((0.55,0.1),(0.86,0.14),0.055)): bar(a, b, w, 0.16, A['R'])
        spike((0,1.02,0.0), (0,1.24,-0.04), 0.045, A['R'], 4); grip(-0.14, 0.12, 0.034, A['nuit']); spike((0,-0.12,0), (0,-0.3,0), 0.06, A['R'], 5)

# ---------------------------------------------------------------- lances : talon à -0,85, pointe à 3,35 m ; écus face à y, z vers le bas
def haft(m, m2, end): rod([(0,-0.82,0), (0,0.35,0), (0,2.1,0)], [0.055,0.07,0.062], m, m2, 7, 0.4); ball((0,-0.86,0), 0.09, end)
def guard(m, wide=0.27): rod([(0,0.16,0), (0,0.36,0), (0,0.68,0)], [wide,wide*0.75,0.08], m, sides=9, step=0.14, lip=0.1)
def wall(rows, m, m2, bulge=0.17, thick=0.08):
    """Écu bombé : rows = [(z, demi-largeur)] de haut en bas."""
    bm = bmesh.new(); grid = [[bm.verts.new((x*w, 0.2 - bulge*abs(x)**1.6 - 0.05*(z/0.66)**2, z)) for x in (-1,-0.5,0,0.5,1)] for z, w in rows]
    for p, q in zip(grid, grid[1:]):
        for j in range(4): bm.faces.new((p[j], p[j+1], q[j+1], q[j])).material_index = 1 if j in (1, 2) else 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('ecu', bm, m, m2); k = o.modifiers.new('e', 'SOLIDIFY'); k.thickness = thick; k.offset = 0; bake(o)
    return [[(s*w, 0.03 + (0.17-bulge) - 0.05*(z/0.66)**2, z) for z, w in rows] for s in (-1, 1)]
def hold(m): rod([(-0.12,-0.02,0), (0.12,-0.02,0)], 0.03, m)
with piece('lance_behemoth__lance', STOW):
    haft(B['cuir_'], B['S'], B['os_']); guard(B['roche'], 0.3)
    spike((0,1.9,0), (0,3.35,0), 0.24, B['os_'], 8, (0,0,0.14), 8)
    edge([(2.3,0.05,0.2), (2.7,0.07,0.17), (3.1,0.05,0.1), (3.33,0.01,0.02)], 0.1, B['S'], B['E'])
    for y in (1.88, 2.08): ring((0,y,0), (0,1,0), 0.23, 0.055, B['cuir_'], 9)
    for k in range(3):
        a = 2*math.pi*k/3 + 0.5; d = V((math.cos(a),0,math.sin(a))); spike(V((0,1.84,0)) + d*0.12, V((0,2.24,0)) + d*0.46, 0.09, B['roche'], 6, d*0.08); spike(V((0,1.3,0)) + d*0.06, V((0,1.8,0)) + d*0.07, 0.05, B['R'], 4)
with piece('lance_behemoth__shield', SHIELD):
    wall([(-0.6,0.36), (-0.46,0.5), (-0.1,0.54), (0.25,0.47), (0.5,0.34), (0.66,0.2)], B['roche'], B['S'], 0.2, 0.13)
    for s in (-1, 1):
        spike((s*0.34,0.14,-0.42), (s*0.62,0.36,-0.92), 0.13, B['os_'], 7, (s*0.16,0.04,0.02), 7)  # deux défenses en haut
        spike((s*0.4,0.1,0.2), (s*0.56,0.26,0.44), 0.09, B['os_'], 6)
    for z in (-0.3, 0.3): block((0,0.225,z), (0.74,0.07,0.1), B['cuir_'], None, 0.02)
    for s in (-1, 1): spike((s*0.04,0.24,-0.02), (s*0.3,0.17,-0.14), 0.07, B['R'], 4)  # deux yeux qui couvent
    ball((0,0.23,0.08), 0.12, B['os_']); hold(B['cuir_'])
with piece('lance_vouivre__lance', STOW):
    haft(W['noir'], W['S'], W['corne_'])
    for s in (-1, 1): flat([(0.16,s*0.05), (0.7,s*0.1), (0.56,s*0.36), (0.4,s*0.3), (0.3,s*0.42), (0.16,s*0.3)], 0.1, W['aile']); rod([(0,0.16,s*0.06), (0,0.2,s*0.3), (0,0.6,s*0.4)], [0.05,0.045,0.02], W['noir'], sides=6)
    edge([(2.0,0.0,0.1), (2.2,0.0,0.24), (2.5,0.0,0.19), (3.0,0.0,0.1), (3.35,0.0,0.01)], 0.22, W['S'], W['E'])
    for y, k in ((2.12,0.42), (1.86,0.34), (1.62,0.28)):
        for s in (-1, 1): spike((0,y,s*0.05), (0,y-0.34,s*k), 0.075, W['corne_'], 5, (0,0.09,s*0.03))  # barbes de l'aiguillon
    bar((2.16,0), (2.62,0), 0.07, 0.27, W['R']); bar((2.6,0), (2.98,0), 0.045, 0.25, W['R'])
with piece('lance_vouivre__shield', SHIELD):
    wall([(-0.6,0.22), (-0.48,0.44), (-0.18,0.5), (0.14,0.42), (0.44,0.25), (0.72,0.03)], W['S'], W['noir'], 0.2)
    for z, n in ((-0.34,4), (-0.1,5), (0.14,4), (0.36,3)):  # rangs d'écailles
        for i in range(n): x = (i-(n-1)/2)*0.21; spike((x,0.2-abs(x)*0.18,z-0.13), (x*0.96,0.27-abs(x)*0.18,z+0.13), 0.115, W['S'] if (i+n) % 2 else W['aile'], 5, thin=0.5, wide=(1,0,0))
    for s in (-1, 1): spike((s*0.26,0.12,-0.5), (s*0.5,0.24,-0.96), 0.1, W['corne_'], 7, (s*0.17,0,0.05), 7); spike((s*0.43,0.05,-0.1), (s*0.68,0.05,0.06), 0.07, W['corne_'], 5); 
    spike((0,0.24,-0.42), (0,0.27,-0.12), 0.1, W['R'], 4); hold(W['cuir_'])
with piece('lance_long__lance', STOW):
    haft(L['fonce'], L['or_'], L['or_']); guard(L['or_'], 0.22)
    edge([(2.1,0.0,0.07), (2.3,0.03,0.22), (2.55,0.05,0.26), (2.9,0.02,0.18), (3.2,-0.02,0.08), (3.35,-0.04,0.01)], 0.16, L['S'], L['E'])
    for s in (-1, 1): rod([(0,2.02,0), (0,2.12,s*0.2), (0,2.34,s*0.36), (0,2.6,s*0.34)], [0.07,0.06,0.045,0.015], L['or_'], sides=6)
    ball((0,2.08,0), 0.12, L['R']); bar((2.3,0.02), (2.86,0.03), 0.06, 0.21, L['R'])
    for k in range(6): a = 2*math.pi*k/6; d = V((math.cos(a),0,math.sin(a))); spike(V((0,1.98,0)) + d*0.05, V((0,1.6,0)) + d*0.15, 0.06, L['crin'], 4)
with piece('lance_long__shield', SHIELD):  # disque de jade
    round_ = [(-0.62*math.cos(math.pi*i/8), max(0.06, 0.58*math.sin(math.pi*i/8))) for i in range(9)]
    wall(round_, L['S'], L['S'], 0.13)
    ring((0,0.07,0), (0,1,0), 0.6, 0.06, L['or_'], 18); ring((0,0.19,0), (0,1,0), 0.31, 0.035, L['or_'], 14); ball((0,0.2,0), 0.15, L['R'])
    for k in range(8):
        a = 2*math.pi*k/8 + 0.2; d, e = V((math.cos(a),0,math.sin(a))), V((-math.sin(a),0,math.cos(a)))
        spike(d*0.36 + V((0,0.17,0)), d*0.54 + e*0.15 + V((0,0.13,0)), 0.06, L['fonce'] if k % 2 else L['or_'], 4, e*0.05)
    hold(L['fonce'])
with piece('lance_astre__lance', STOW):
    haft(A['nuit'], A['lune'], A['R']); rod([(0,0.62,0.4), (0,0.3,0.32), (0,0.16,0), (0,0.3,-0.32), (0,0.62,-0.4)], [0.015,0.05,0.08,0.05,0.015], A['lune'], sides=6)
    for s in (-1, 1): edge([(1.95,s*0.1,0.04), (2.3,s*0.24,0.08), (2.65,s*0.22,0.07), (2.95,s*0.12,0.01)], 0.16, A['S'], A['E'], 0.4 if s > 0 else 0, 0 if s > 0 else 0.4, A['E'] if s < 0 else A['nuit'])
    edge([(2.0,0,0.05), (2.35,0,0.13), (2.9,0,0.1), (3.35,0,0.01)], 0.24, A['R'], A['E'], 0.25, 0.25)
    for k in range(4): a = math.pi*k/2 + 0.6; d = V((math.cos(a),0,math.sin(a))); spike(V((0,1.5,0)) + d*0.14, V((0,1.85,0)) + d*0.2, 0.06, A['R'], 4)
with piece('lance_astre__shield', SHIELD):  # étoile noire à huit branches
    wall([(-0.5,0.1), (-0.36,0.34), (0,0.46), (0.36,0.34), (0.5,0.1)], A['nuit'], A['S'], 0.16)
    for k in range(8):
        a = math.pi*k/4; d = V((math.sin(a),0,math.cos(a))); far = (0.84 if k % 4 == 0 else 0.62) if k % 2 == 0 else 0.5
        spike(d*0.24 + V((0,0.13,0)), d*far + V((0,0.05,0)), 0.13 if k % 2 == 0 else 0.09, A['S'] if k % 2 == 0 else A['lune'], 4, thin=0.6, wide=V((0,1,0)).cross(d))
    ring((0,0.2,0), (0,1,0), 0.24, 0.04, A['lune'], 12)
    for k in range(4): a = math.pi*k/2 + math.pi/4; d = V((math.sin(a),0,math.cos(a))); spike(V((0,0.24,0)), d*0.2 + V((0,0.23,0)), 0.07, A['R'], 4)
    spike((0,0.18,0), (0,0.42,0), 0.11, A['R'], 5); hold(A['nuit'])

# ---------------------------------------------------------------- arcs : la corde du modèle d'origine s'attache aux deux bouts, à (±1,176 ; -0,24)
END = (0.0, 1.176, -0.24)
def limbs(f):
    for s in (-1, 1):
        with place(Matrix.Diagonal((1, s, 1, 1))): f(s)
def middle(m, stone): rod([(0,-0.15,0), (0,0.15,0)], 0.05, m); ball((0,0,0.06), 0.055, stone)
with piece('arc_behemoth__bow', STOW_B):
    def limb(s):
        rod([(0,0.12,0), (0,0.42,0.12), (0,0.8,0.0), END], [0.085,0.1,0.075,0.03], B['os_'], sides=8, step=0.2, lip=0.03)
        edge([(0.3,0.17,0.05), (0.5,0.19,0.07), (0.72,0.13,0.05)], 0.1, B['S'], B['E'])
        for y, z in ((0.18,0.03), (0.3,0.09), (0.74,0.03)): ring((0,y,z), (0,1,0.2), 0.1, 0.03, B['cuir_'], 8)
        spike((0,0.9,-0.05), (0,1.24,0.12), 0.065, B['roche'], 6, (0,0.02,-0.05)); spike((0.0,0.42,0.16), (0,0.66,0.2), 0.085, B['R'], 4, thin=1.5, wide=(0,0,1))
    limbs(limb); middle(B['cuir_'], B['R'])
with piece('arc_vouivre__bow', STOW_B):
    def limb(s):
        rod([(0,0.12,0), (0,0.4,0.1), (0,0.76,0.03), END], [0.06,0.075,0.055,0.025], W['noir'], W['S'], 7, 0.13)
        flat([(0.2,0.06), (0.5,0.12), (0.8,0.05), (0.98,0.28), (0.76,0.2), (0.68,0.42), (0.5,0.27), (0.36,0.44), (0.28,0.24)], 0.06, W['aile'])  # membrane, vers l'avant
        for a, b in (((0.3,0.08),(0.36,0.48)), ((0.52,0.1),(0.7,0.47)), ((0.78,0.03),(1.02,0.33))): spike((0,*a), (0,*b), 0.04, W['corne_'], 5)
        edge([(0.24,0.02,0.05), (0.5,0.02,0.06), (0.74,-0.03,0.04)], 0.16, W['S'], W['E'])
        bar((0.3,0.1), (0.56,0.1), 0.045, 0.19, W['R']); spike((0,0.72,0.0), (0,0.92,-0.3), 0.05, W['corne_'], 5, (0,-0.03,-0.04))
    limbs(limb); middle(W['cuir_'], W['R'])
with piece('arc_long__bow', STOW_B):
    def limb(s):
        rod([(0,0.12,0), (0,0.34,0.12), (0,0.6,-0.02), (0,0.86,-0.28), (0,1.06,-0.32), END], [0.06,0.075,0.06,0.045,0.036,0.022], L['S'], L['or_'], 8, 0.1, 0.14)
        for y, z in ((0.3,0.16), (0.46,0.12), (0.62,0.0)): spike((0,y,z-0.02), (0,y+0.15,z+0.14), 0.05, L['or_'], 5)
        spike(END, (0,1.36,-0.08), 0.045, L['or_'], 5, (0,0.02,-0.06)); edge([(0.72,-0.04,0.03), (0.86,-0.18,0.05), (1.0,-0.24,0.03)], 0.13, L['S'], L['E'])
        for k in (-1, 0, 1): spike((0,0.98,-0.3), (k*0.06,0.8+k*0.05,-0.58), 0.045, L['crin'], 4, (0,0,-0.04))
        bar((0.3,0.09), (0.54,0.07), 0.04, 0.18, L['R'])
    limbs(limb); middle(L['fonce'], L['R']); ring((0,0,0.06), (1,0,0), 0.085, 0.024, L['or_'], 10)
with piece('arc_astre__bow', STOW_B):
    def limb(s):
        edge([(0.1,0.02,0.07), (0.36,0.1,0.11), (0.66,0.06,0.11), (0.94,-0.08,0.075), (1.2,-0.26,0.015)], 0.14, A['S'], A['E'], 0.42, 0, A['nuit'])
        for a, b, w in (((0.24,0.17),(0.42,0.42),0.055), ((0.46,0.17),(0.7,0.38),0.05), ((0.7,0.12),(0.94,0.24),0.04)): bar(a, b, w, 0.12, A['R'])
        rod([(0,0.16,-0.04), (0,0.5,-0.02), (0,0.82,-0.12)], [0.03,0.036,0.02], A['lune'], sides=6); bar((0.3,0.05), (0.62,0.05), 0.04, 0.19, A['R'])
    limbs(limb); middle(A['nuit'], A['R'])

# ---------------------------------------------------------------- objets des icônes : jamais dans le jeu, seulement photographiés (tools/icones.mjs)
# Face vers l'appareil : x = droite, z = haut, -y = devant.
IRON, HIDE, HIDE2, CORK, GLASS = mat('fer', (150,150,164)), mat('peau_', (146,94,58)), mat('peau2_', (196,144,92)), mat('liege', (190,140,90)), mat('verre', (206,226,232))
RED, GOLD, BLOOD = mat('rouge', (222,52,44), 0.5), mat('dore', (246,176,44), 0.5), mat('chair', (150,46,44))
with piece('corne'):
    spike((-0.42,0,-0.5), (0.5,0,0.56), 0.27, W['corne_'], 9, (-0.36,0,0.3), 9); ring((-0.44,0,-0.46), (0.05,0,0.6), 0.25, 0.08, W['noir'], 10)
    for y in (-0.16, -0.2): spike((-0.5,y,-0.2), (-0.34,y-0.1,0.12), 0.045, HIDE2, 4)
with piece('membrane'):
    with place(at((0,0,0), 0, 90)): flat([(-0.6,0.42), (0.0,0.56), (0.62,0.46), (0.5,0.05), (0.32,-0.4), (0.12,-0.12), (-0.08,-0.5), (-0.24,-0.12), (-0.52,-0.3), (-0.5,0.08)], 0.08, W['aile'])
    for b in ((0.33,-0.42), (-0.08,-0.52), (-0.54,-0.32), (0.64,0.46)): rod([(-0.05,-0.06,0.52), ((b[0]-0.05)/2+0.05,-0.09,(b[1]+0.52)/2+0.05), (b[0],-0.05,b[1])], [0.06,0.045,0.02], W['noir'], sides=6)
with piece('aiguillon'):
    with place(at((0,0,0), 0, 90, 0) @ at((0,0,0), 45)):
        edge([(-0.1,0,0.2), (0.15,0,0.24), (0.5,0,0.12), (0.8,0,0.01)], 0.22, W['S'], W['E'])
        for s in (-1, 1): spike((0,0.05,s*0.12), (0,-0.24,s*0.42), 0.09, W['corne_'], 5, (0,0.08,s*0.04))
        rod([(0,-0.75,0), (0,-0.05,0)], [0.12,0.17], W['noir'], W['S'], 8, 0.14); bar((0.1,0), (0.45,0), 0.06, 0.26, W['R'])
def scale(m, m2, hot):
    spike((0,0,0.55), (0,-0.05,-0.6), 0.46, m, 8, (0,-0.12,0), 6, 0.35, (1,0,0)); spike((0,-0.12,0.36), (0,-0.18,-0.4), 0.27, m2, 6, (0,-0.1,0), 5, 0.4, (1,0,0)); spike((0,-0.26,0.16), (0,-0.26,-0.2), 0.07, hot, 4)
with piece('ecaille'): scale(W['S'], W['aile'], W['R'])
with piece('jade'): scale(L['S'], L['fonce'], L['or_'])
with piece('cuir'):
    with place(at((0,0,0), 0, 90)): flat([(-0.5,0.5), (-0.2,0.38), (0.2,0.38), (0.5,0.52), (0.6,0.3), (0.42,0.12), (0.4,-0.16), (0.58,-0.42), (0.36,-0.54), (0.1,-0.42), (0,-0.58), (-0.1,-0.42), (-0.36,-0.54), (-0.58,-0.42), (-0.4,-0.16), (-0.42,0.12), (-0.6,0.3)], 0.14, HIDE)
    with place(at((0,-0.09,0), 0, 90, 0, 0.66)): flat([(-0.4,0.42), (0.4,0.42), (0.36,0), (0.42,-0.4), (0,-0.46), (-0.42,-0.4), (-0.36,0)], 0.1, HIDE2)
    for x, z in ((-0.1,0.12), (0.1,-0.04), (-0.06,-0.2)): block((x,-0.15,z), (0.16,0.05,0.05), HIDE, tilt(roll=25))
with piece('perle'):
    ball((0,0,0.06), 0.4, L['R']); ball((-0.13,-0.33,0.22), 0.09, L['crin'])
    for s in (-1, 1): rod([(0,-0.1,-0.5), (s*0.4,-0.14,-0.36), (s*0.5,-0.1,0.0), (s*0.36,-0.1,0.3)], [0.1,0.09,0.07,0.02], L['or_'], sides=7)
with piece('eclat'):
    for a, b, r, m in (((0,0,-0.5),(0.12,0,0.66),0.2,A['R']), ((-0.16,0,-0.46),(-0.46,0,0.28),0.15,A['S']), ((0.18,0,-0.44),(0.5,0,0.2),0.14,A['R']), ((0.02,-0.12,-0.5),(-0.1,-0.24,0.1),0.12,A['E'])): spike(a, b, r, m, 5, (0,0,0.0), 4)
    block((0,0,-0.5), (0.6,0.4,0.16), A['nuit'])
with piece('coeur'):
    ball((0,0,0), 0.26, A['R'])
    for k in range(8): a = math.pi*k/4; d = V((math.sin(a),0,math.cos(a))); spike(d*0.3, d*(0.66 if k % 2 == 0 else 0.46), 0.12, A['S'] if k % 2 == 0 else A['lune'], 4)
    ring((0,-0.05,0), (0,1,0.1), 0.36, 0.05, A['lune'], 14)
def flask(m, wide, high):
    F('verre', [[((0,0,-0.22),(wide,wide*0.9,high))]], m, 0.05, 400); rod([(0,0,0.05), (0,0,0.42)], [0.14,0.12], GLASS, sides=9); ring((0,0,0.4), (0,0,1), 0.13, 0.05, GLASS, 10)
    rod([(0,0,0.4), (0,0,0.6)], [0.1,0.12], CORK, sides=8); ball((-wide*0.4,-wide*0.72,-0.1), 0.06, GLASS); ring((0,0,0.12), (0,0,1), 0.16, 0.04, HIDE, 10)
with piece('petite'): flask(RED, 0.34, 0.33)
with piece('grande'): flask(GOLD, 0.5, 0.4)
DARK_ = mat('creux', (34,28,32))
with piece('cuir_casque'):
    F('capuche', [[((0,0.05,0.1),(0.42,0.4,0.48)), ((0,0.1,-0.35),(0.5,0.36,0.2))]], HIDE, 0.05, 420); F('ombre', [[((0,-0.22,0.02),(0.27,0.2,0.33))]], DARK_, 0.05, 200)
    ring((0,-0.34,0.03), (0,1,0.05), 0.31, 0.06, HIDE2, 12); ball((0,-0.36,-0.36), 0.07, IRON); spike((0,0.05,0.5), (0,0.25,0.72), 0.14, HIDE, 6)
with piece('vouivre_casque'):
    block((0,0,0.0), (0.6,0.6,0.62), W['S'], None, 0.12, 0.85); block((0,-0.3,0.04), (0.46,0.06,0.1), W['R'], None, 0.02); block((0,-0.31,-0.2), (0.12,0.1,0.34), W['noir'], None, 0.03)
    for s in (-1, 1): spike((s*0.24,0,0.2), (s*0.52,-0.05,0.78), 0.14, W['corne_'], 7, (s*0.26,0,-0.02), 7); block((s*0.22,-0.24,-0.2), (0.16,0.16,0.26), W['noir'], tilt(roll=-s*12), 0.05)
    for k in range(3): spike((0,-0.1+k*0.14,0.28), (0,0.02+k*0.16,0.56-k*0.06), 0.08, W['aile'], 5)
def torso(m, m2, m3):
    F('torse', [[((0,0,-0.42),(0.34,0.24,0.14)), ((0,0,0.0),(0.4,0.27,0.2)), ((0,0,0.3),(0.46,0.27,0.14))]], m, 0.05, 420)
    for s in (-1, 1): F('epaule', [[((s*0.46,0,0.34),(0.22,0.24,0.17))]], m2, 0.05, 160)
    ring((0,0,0.46), (0,0,1), 0.2, 0.06, m3, 10); block((0,0,-0.45), (0.74,0.5,0.1), m3, None, 0.03)
with piece('cuir_plastron'):
    torso(HIDE, HIDE2, HIDE2); block((0,-0.27,-0.05), (0.05,0.06,0.7), HIDE2)
    for z in (-0.25,-0.05,0.15): block((0,-0.3,z), (0.2,0.05,0.05), IRON)
with piece('vouivre_plastron'):
    torso(W['S'], W['aile'], W['noir'])
    for z, n in ((0.2,4), (-0.02,3), (-0.24,2)):
        for i in range(n): x = (i-(n-1)/2)*0.2; spike((x,-0.22,z+0.14), (x,-0.36,z-0.12), 0.115, W['aile'] if (i+n) % 2 else W['S'], 5, thin=0.5, wide=(1,0,0))
    for s in (-1, 1): spike((s*0.5,0,0.44), (s*0.74,0,0.74), 0.1, W['corne_'], 6, (s*0.08,0,0))
    spike((0,-0.34,0.34), (0,-0.34,0.1), 0.07, W['R'], 4)
def boots(m, m2, wings):
    for x, y in ((-0.24,0.12), (0.26,-0.12)):
        with place(Matrix.Translation(V((x,y,0)))):
            rod([(0,0,-0.35), (0,0,0.5)], [0.17,0.21], m, sides=9, step=0.3); F('pied', [[((0,0.02,-0.45),(0.17,0.19,0.14)), ((-0.24,-0.02,-0.5),(0.17,0.15,0.1))]], m, 0.045, 260); ring((0,0,0.46), (0,0,1), 0.21, 0.06, m2, 10); ring((0,0,-0.2), (0,0,1), 0.18, 0.035, m2, 10)
            block((-0.12,0,-0.6), (0.52,0.32,0.07), m2, None, 0.02)
            if wings:
                with place(at((0.14,-0.1,0.0), 0, 90)): flat([(0,0), (-0.18,0.34), (-0.5,0.62), (-0.44,0.28), (-0.56,0.14), (-0.36,0.04), (-0.34,-0.14), (-0.1,-0.12)], 0.07, W['aile'])
                spike((-0.18,-0.05,-0.42), (-0.42,-0.1,-0.24), 0.07, W['corne_'], 5)
with piece('cuir_bottes'): boots(HIDE, HIDE2, False)
with piece('vouivre_bottes'): boots(W['S'], W['noir'], True)

def save(path, keep):
    bpy.ops.object.select_all(action='DESELECT'); chosen = [o for o in MADE if ('__' in o.name) == keep]
    for o in chosen: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_texcoords=False)
    print(path, len(chosen), 'maillages', sum(len(p.vertices)-2 for o in chosen if o.data for p in o.data.polygons), 'triangles')
for o in MADE:  # la pointe doit rester où les règles la mettent
    if '__' in o.name:
        kind, bone = o.name.split('_')[0], o.name.split('__')[1]; stow = {'sword': BACK, 'blade_R': STOW_R, 'blade_L': STOW_L, 'lance': STOW}.get(bone)
        if stow:
            top = max((stow.inverted() @ v.co).y for v in o.data.vertices); want = {'epee': 2.5, 'lames': 1.55, 'lance': 3.35}[kind]
            assert abs(top-want) < 0.03, (o.name, top, want)
for name, where in {'sword': BACK, 'blade_R': STOW_R, 'blade_L': STOW_L, 'lance': STOW, 'shield': SHIELD, 'bow': STOW_B}.items():  # repères, pour poser les armes à plat sur leur icône
    o = bpy.data.objects.new(f'repere_{name}', None); sc.collection.objects.link(o); o.matrix_world = where; MADE.append(o)
save(sys.argv[1], True); save(sys.argv[2], False)
