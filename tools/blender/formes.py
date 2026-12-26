# Les formes des matériaux du menu, communes à tous les monstres : le jeu les teinte à la couleur de chacun (materials.ts, look).
# python tools/blender/formes.py tools/blender/formes.glb     puis node tools/icones.mjs
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

T, D = mat('teinte', (255,255,255)), mat('ombre', (190,190,190))
BONE, DARK, GLOW, RED, WOOD = mat('ivoire', (238,226,198)), mat('noir', (44,36,36)), mat('lueur', (255,250,220), 3), mat('chair', (176,60,58)), mat('fil', (150,110,70))
def shape(name, build):
    before = set(sc.objects); build(); new = [o for o in sc.objects if o not in before]
    bpy.ops.object.select_all(action='DESELECT')
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1: bpy.ops.object.join()
    new[0].name = new[0].data.name = name
def egg(p, r, m, name='oeuf', tris=420): flesh(name, [[(p, r)]], m, 0.07, tris, rough=0.02)

def corne():
    spike((-0.7,0,-0.7), (0.85,0,0.9), 0.42, T, 8, (-0.55,0,0.45), 8)
    for k in range(4): t = 0.08+0.13*k; p = V((-0.7,0,-0.7)).lerp(V((-0.55,0,0.35)), t*1.5); tube('anneau', [p, p+V((0.03,0,0.1))], [0.45-0.05*k, 0.43-0.05*k], D, D, 0.1, 0, 8)
def croc():
    for x, s in ((-0.45, 0.85), (0.3, 1.15)): spike((x,0,0.7*s), (x+0.25,0,-0.95*s), 0.3*s, T, 7, (-0.25,0,0), 7); ball((x,0,0.72*s), 0.3*s, RED)
def griffe():
    for i in range(3): x = -0.65+0.6*i; spike((x,0,0.75), (x+0.35,-0.1,-0.95+0.15*i), 0.24, T, 6, (-0.4,0,0.1), 7, 0.7); ball((x,0,0.8), 0.25, D)
def aile():
    root = V((-0.9,0,0.75)); tips = [V((0.95,0,0.85)), V((0.75,0,0.05)), V((0.2,0,-0.6)), V((-0.55,0,-0.95))]
    for a, b in zip(tips, tips[1:]): web([root, root.lerp(a,0.5), a], [root, root.lerp(b,0.5), b], T, 0.22, (0,0,0))
    for t in tips: spike(root, t*1.03, 0.09, D, 5)
def plume():
    spike((-0.75,0,-0.95), (0.7,0,0.95), 0.06, BONE, 5, (0.25,0,-0.2))
    for i in range(12):
        t = 0.22+0.75*i/12; p = V((-0.75,0,-0.95)).lerp(V((0.7,0,0.95)), t)+V((0.35*t*(1-t),0,-0.3*t*(1-t))); l = 0.62*math.sin(math.pi*min(1,0.25+0.72*t))+0.1
        for s in (-1, 1): spike(p, p+V((0.35*l-s*0.55*l, 0, 0.62*l+s*0.25*l)), 0.15, T if i < 9 else D, 4, thin=0.3, wide=(1,0,0.6))
def ecaille():
    for x, z, m in ((-0.45,0.35,D), (0.45,0.35,D), (0,-0.25,T)): 
        with place(at((x,-0.2 if m is T else 0.05,z), 12)): flesh('plaque', [[((0,0,0.15),(0.52,0.14,0.5))], [((0,0,-0.35),(0.3,0.1,0.36))]], m, 0.07, 260, rough=0.01); spike((0,-0.1,0.5), (0,-0.14,-0.65), 0.1, BONE, 4, thin=0.4)
def carapace():
    flesh('dome', [[((0,0,0),(1.0,0.55,0.72))]], T, 0.08, 520, rough=0.02)
    for i in range(5): a = -1.1+0.55*i; spike((0.75*math.sin(a),-0.35,0.62*math.cos(a)), (1.1*math.sin(a),-0.6,0.98*math.cos(a)), 0.2, D, 5)
def queue():
    tube('queue', [(-0.9,0,-0.6),(-0.2,0,-0.75),(0.55,0,-0.25),(0.45,0,0.5),(-0.1,0,0.85)], [0.36,0.33,0.26,0.18,0.08], T, D, 0.24, 0.12, 9)
def dard():
    egg((-0.35,0,-0.35), (0.55,0.45,0.5), T); spike((-0.15,0,0.0), (0.8,0,0.75), 0.26, D, 7, (-0.25,0,0.45), 8); ball((-0.75,0,-0.7), 0.25, D)
def pince():
    egg((-0.2,0,-0.35), (0.6,0.36,0.5), T); spike((-0.55,0,-0.05), (0.1,0,1.0), 0.34, T, 6, (-0.55,0,0.15), 7, 0.7); spike((0.25,0,-0.1), (0.35,0,0.95), 0.24, D, 6, (0.45,0,0.1), 7, 0.7)
def fourrure():
    egg((0,0.1,0), (0.7,0.35,0.6), D)
    for i in range(26): a = i*2.4; r = 0.72*math.sqrt((i+1)/26); p = V((r*math.cos(a),-0.12,r*0.8*math.sin(a))); spike(p, p+V((0.3*math.cos(a),-0.25,0.28*math.sin(a)-0.3)), 0.19, T, 4, thin=0.6)
def pierre():
    egg((-0.15,0,-0.2), (0.72,0.5,0.6), T, tris=70); egg((0.5,-0.15,0.35), (0.4,0.35,0.36), D, tris=40); egg((-0.5,-0.2,0.5), (0.27,0.25,0.25), D, tris=30)
def cristal():
    for x, h, r, l in ((0,1.0,0.3,0), (-0.42,0.55,0.22,-0.3), (0.42,0.62,0.22,0.3), (0.2,0.2,0.16,0.55)): spike((x*0.5,0,-0.85), (x+l,0,h), r, T if x >= 0 else D, 6, steps=2)
def oeil():
    egg((0,0,0), 0.85, BONE); 
    with place(at((0,-0.62,0))): egg((0,0,0), (0.52,0.28,0.52), T); egg((0,-0.2,0), (0.16,0.12,0.42), DARK)
def poche():
    egg((0,0,-0.25), (0.72,0.55,0.62), T); spike((0,0,0.2), (0.1,0,1.0), 0.3, D, 7, steps=4); tube('lien', [(0,0,0.42),(0,0,0.55)], [0.3,0.28], RED, RED, 0.1, 0, 8); ball((-0.3,-0.48,-0.1), 0.12, GLOW)
def racine():
    for a, b, c, r in (((-0.9,0,0.7),(0.1,0,0.1),(0.9,0,-0.75),0.3), ((0.0,0,0.15),(0.5,0,0.5),(0.75,0,0.95),0.17), ((-0.2,0,0.25),(-0.6,0,-0.3),(-0.7,0,-0.9),0.18)): tube('racine', [a,b,c], [r,r*0.8,r*0.25], T, D, 0.25, 0.08, 6)
    for x, z in ((0.85,0.95), (0.55,0.85)): spike((x-0.1,0,z-0.1), (x+0.2,0,z+0.15), 0.14, mat('feuille', (120,160,70)), 4, thin=0.3)
def soie():
    for i in range(7): z = -0.6+0.2*i; r = 0.75-0.05*abs(i-3); tube('fil', [(r*math.cos(a), 0.55*r*math.sin(a), z+0.06*math.sin(3*a)) for a in (k*2*math.pi/10 for k in range(11))], [0.13]*11, T if i%2 else D, D, 0.3, 0, 6)
def os():
    tube('os', [(-0.6,0,-0.6),(0,0,0.02),(0.6,0,0.6)], [0.22,0.16,0.22], T, D, 0.4, 0.02, 8)
    for s in (-1, 1): 
        for o in (-0.2, 0.2): ball((s*0.68+o, 0, s*0.68-o), 0.27, T)
def noyau():
    egg((0,0,0), 0.55, GLOW, tris=120)
    for i in range(9): a = i*2*math.pi/9; o = V((math.cos(a),0,math.sin(a))); spike(o*0.95+V((0,0.1*(i%2),0)), o*0.5-V((0,0.35,0)), 0.24, T if i%2 else D, 5)
def gemme():
    # taillée à facettes : une table claire, un pourtour, une pointe ; aucun autre matériau n'a cette silhouette
    rings = [(0.5,0.62), (0.98,0.24), (0.0,-0.98)]; n = 8; bm = bmesh.new()
    top, belt = ([bm.verts.new((r*math.cos(2*math.pi*(i+s)/n), 0.55*r*math.sin(2*math.pi*(i+s)/n), z)) for i in range(n)] for (r, z), s in zip(rings, (0.5, 0))); tip = bm.verts.new((0,0,rings[2][1]))
    faces = [(bm.faces.new(top), 1)]
    for i in range(n):
        j = (i+1) % n; faces += [(bm.faces.new((top[i], belt[j], belt[i])), 0), (bm.faces.new((top[i], top[j], belt[j])), 2 if i % 2 else 0), (bm.faces.new((belt[i], belt[j], tip)), i % 2 and 0 or 2)]
    for f, m in faces: f.material_index = m
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj('gemme', bm, T, GLOW, D)
    spike((0.5,-0.35,0.62), (0.86,-0.4,1.0), 0.1, GLOW, 4, steps=2)
for f in (corne, croc, griffe, aile, plume, ecaille, carapace, queue, dard, pince, fourrure, pierre, cristal, oeil, poche, racine, soie, os, noyau, gemme): shape(f.__name__, f)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format='GLB', export_texcoords=False)
