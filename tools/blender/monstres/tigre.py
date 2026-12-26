# Le Tigre-foudre : félin bleu nuit rayé de lumière, épaules hautes, deux sabres démesurés, une crinière d'étincelles.
# python tools/blender/monstres/tigre.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *
from mathutils.bvhtree import BVHTree

FUR, DEEP, PALE = mat('pelage', (48,62,122)), mat('nuit', (24,28,60)), mat('ventre', (176,186,226))
STRIPE, SPARK, EYE = mat('rayure', (255,212,36), 1.4), mat('etincelle', (255,246,150), 3), mat('oeil', (255,240,80), 4)
IVORY, MOUTH, NOSE, CLAW = mat('ivoire', (244,236,206), 0.15), mat('gueule', (150,40,60)), mat('truffe', (110,80,130)), mat('griffe', (228,224,240))

BODY = [(0,1.75,2.0), (0,0.75,2.1), (0,-0.4,2.45), (0,-1.25,2.75)]
NECK = [(0,-1.25,2.75), (0,-1.7,3.05), (0,-2.1,3.15)]
TAIL = [(0,1.85,2.15), (0,2.85,1.8), (0,3.8,1.9), (0,4.55,2.5), (0,4.9,3.3), (0,4.65,4.05)]
HEAD = at(NECK[-1], 6, 0, 0, 1.12)
# la crinière : trois touffes d'os qu'on hérisse
MANE = {'maneA': [(0,-1.55,3.55), (0,-1.0,4.05)], 'maneB': [(0,-0.55,3.35), (0,0.05,3.85)], 'maneC': [(0,0.55,2.75), (0,1.15,3.15)]}
HANG = {'maneA': 'neck1', 'maneB': 'chest', 'maneC': 'spine'}
LEGS = {}

def stripe(o, y, lean, a0, a1, wide, axis, m=STRIPE):
    """Rayure posée sur la peau : un ruban effilé, de l'angle a0 (0 = le dessus) à a1, autour de l'axe (z) du membre."""
    tree = BVHTree.FromPolygons([v.co for v in o.data.vertices], [p.vertices for p in o.data.polygons])
    for s in (-1, 1):
        rows = []; n = 9
        for i in range(n+1):
            u = i/n; a = math.radians(a0+(a1-a0)*u); row = []
            for side in (-1, 1):
                c = V((0, y + lean*u + side*wide*(1-u**2)*0.5 + 0.015*side, axis(y))); d = V((s*math.sin(a), 0, math.cos(a)))
                hit, nrm, _, _ = tree.ray_cast(c + d*4, -d)
                row.append((hit + d*0.045) if hit else None)
            rows.append(row)
        bm = bmesh.new()
        for p, q in zip(rows, rows[1:]):
            if None in p or None in q: continue
            bm.faces.new([bm.verts.new(x) for x in (p[0], p[1], q[1], q[0])])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        obj('rayure', bm, m)

trunk = ['hips','spine','chest']
follow(trunk)
body = flesh('tronc', [[((0,1.75,2.05),(0.62,0.7,0.66)), ((0,0.75,2.1),(0.5,0.8,0.55)), ((0,-0.35,2.4),(0.8,0.8,0.82)), ((0,-1.05,2.65),(0.74,0.65,0.84))]], FUR, 0.09, 2000, PALE, 0.015, -0.45)
axis = lambda y: track([(-1.2,2.6), (-0.35,2.4), (0.75,2.1), (1.75,2.05)], y)
for y, lean, low in ((-0.9,0.3,100), (-0.35,0.35,128), (0.2,0.32,112), (0.75,0.3,124), (1.3,0.28,110), (1.85,0.25,120)):
    stripe(body, y, lean, 8, low, 0.3, axis)
follow(['chest','neck1','neck2'])
flesh('cou', [[((0,-1.0,2.75),(0.68,0.6,0.76)), ((0,-1.7,3.05),(0.55,0.5,0.6)), ((0,-2.05,3.1),(0.46,0.45,0.48))]], FUR, 0.08, 560, PALE, 0.015, -0.4)

def plume(base, tip, r, wide=(1,0,0)):
    """Mèche de crinière : sombre à la base, électrique au bout."""
    a, b = V(base), V(tip); m = a.lerp(b, 0.62)
    spike(a, m + (b-a)*0.12, r, DEEP, 5, (0,0,0.1), 4, 0.4, wide); spike(m, b, r*0.55, SPARK, 4, (0,0,0.06), 4, 0.4, wide)
def mane(name, rows):
    follow([f'{name}_1'])
    for y, z, x, long, r in rows:
        for s in (-1,1) if x else (0,): plume((s*x,y,z), (s*(x+0.3*long), y+0.75*long, z+0.68*long - 0.2*abs(s)*long), r)
mane('maneA', [(-1.95,3.45,0,1.0,0.3), (-1.6,3.5,0.32,0.95,0.28), (-1.35,3.4,0,1.25,0.34), (-1.75,3.15,0.55,0.8,0.24), (-1.15,3.0,0.68,0.85,0.26)])
mane('maneB', [(-0.8,3.35,0,1.35,0.34), (-0.5,3.15,0.42,0.95,0.28), (-0.2,3.05,0,1.1,0.3), (-0.5,2.85,0.7,0.75,0.22)])
mane('maneC', [(0.3,2.62,0,0.85,0.26), (0.6,2.5,0.28,0.6,0.2), (0.9,2.55,0,0.7,0.22), (1.45,2.6,0,0.55,0.18)])

# --- queue : longue, annelée, terminée par une houppe d'étincelles ; le bout se tranche
tails = [f'tail{i}' for i in range(1,6)]
radii = [0.3,0.2,0.17,0.17,0.18,0.2]
for part, pts, rad in (('corps', TAIL[:3], radii[:3]), ('queue', TAIL[2:], radii[2:])):
    layer(part); follow(tails); tube('queue', pts, rad, FUR, PALE, 0.36, 0.06, 8)
    for i in range(1 if part == 'corps' else 0, 6 if part == 'corps' else 7):
        t = i/7 + 0.03; p, d, x, z = frame(pts, t); r = curve(rad, t)*1.16; tube('anneau', [p-d*0.1, p+d*0.1], [r, r], STRIPE, STRIPE, 0.2, 0, 8)
    if part == 'queue':
        follow(['tail5']); e = V(TAIL[-1]); d = (e - V(TAIL[-2])).normalized()
        for k in range(9):
            a = k*2.4; o = d.orthogonal().normalized(); o.rotate(Quaternion(d, a))
            plume(e-d*0.15, e + d*(0.7+0.3*(k%3)) + o*0.5, 0.26)
        plume(e, e+d*1.35, 0.3)
layer('queue_casse'); follow(['tail2']); spike(TAIL[2], V(TAIL[2])+(V(TAIL[2])-V(TAIL[1]))*0.3, 0.2, PALE, 6, steps=2); layer()

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    h = LEGS[f'hand_{n}'] = [P(0.66,-0.85,2.5), P(0.98,-0.45,1.45), P(0.95,-1.15,0.55), P(0.95,-1.6,0.16)]
    f = LEGS[f'foot_{n}'] = [P(0.5,1.65,2.05), P(0.82,0.95,1.3), P(0.82,2.15,0.72), P(0.82,1.65,0.14)]
    follow(['chest', f'hand_{n}1', f'hand_{n}2']); flesh('epaule', [[(h[0],(0.36,0.55,0.62)),(h[1],0.3)], [(h[1],0.3),(h[2],0.22)]], FUR, 0.07, 620)
    for i, (t, r) in enumerate(((0.25,0.33),(0.62,0.29))):
        p = V(h[1]).lerp(V(h[2]), t); spike(p+V((s*r*0.85,0.28,0.05)), p+V((s*r*0.5,-0.3,-0.12)), 0.1, STRIPE, 4, (s*0.14,0,0), 5, 0.5)
    spike(V(h[0])+V((s*0.36,-0.1,0.05)), V(h[1])+V((s*0.2,-0.2,0.3)), 0.14, STRIPE, 4, (s*0.2,0,0.1), 6, 0.35, (0,1,0))
    spike(h[1], V(h[1])+V((s*0.15,0.75,0.35)), 0.2, DEEP, 4)
    follow([f'hand_{n}']); flesh('patte', [[(h[2],0.22),((h[3][0],h[3][1]-0.05,0.2),(0.38,0.44,0.24))]], FUR, 0.06, 240)
    for dx in (-0.24,-0.08,0.08,0.24): spike((h[3][0]+dx,h[3][1]-0.32,0.22), (h[3][0]+dx*1.3,h[3][1]-0.78,0.01), 0.075, CLAW, 4, (0,0,0.18))
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('cuisse', [[(f[0],(0.34,0.58,0.55)),(f[1],0.27)], [(f[1],0.24),(f[2],0.15)]], FUR, 0.07, 500)
    spike(V(f[0])+V((s*0.33,-0.15,0.35)), V(f[1])+V((s*0.24,0.15,0.1)), 0.14, STRIPE, 4, (s*0.18,0,0), 6, 0.35, (0,1,0))
    spike(V(f[0])+V((s*0.33,0.25,0.25)), V(f[1])+V((s*0.2,0.55,0.15)), 0.11, STRIPE, 4, (s*0.18,0,0), 6, 0.35, (0,1,0))
    follow([f'foot_{n}']); flesh('pied', [[(f[2],0.15),((f[3][0],f[3][1]+0.05,0.18),(0.27,0.34,0.18))]], FUR, 0.06, 200)
    for dx in (-0.16,0,0.16): spike((f[3][0]+dx,f[3][1]-0.2,0.15), (f[3][0]+dx,f[3][1]-0.55,0.01), 0.06, CLAW, 4, (0,0,0.1))

follow(['head'])
with place(HEAD):
    flesh('crane', [[((0,0.05,0.08),(0.52,0.46,0.45))], [((0,-0.45,0.0),(0.44,0.4,0.32))], [((-0.3,-0.2,-0.12),(0.3,0.32,0.26))], [((0.3,-0.2,-0.12),(0.3,0.32,0.26))]], FUR, 0.055, 700, rough=0.008)
    for s in (-1,1):
        flesh('babine', [[((s*0.2,-0.76,-0.1),(0.24,0.22,0.19))]], PALE, 0.05, 120, rough=0)
        spike((s*0.12,-0.62,0.3), (s*0.5,-0.3,0.34), 0.11, DEEP, 4, (0,-0.1,0.06)); ball((s*0.29,-0.56,0.2), 0.09, EYE)
        spike((s*0.3,0.05,0.38), (s*0.62,0.22,0.95), 0.2, FUR, 5, (s*0.05,0,0.04), 5, 0.4, (1,0,0)); spike((s*0.56,0.18,0.82), (s*0.74,0.3,1.24), 0.07, SPARK, 4)
        for k in range(3): spike((s*0.4,-0.1+0.12*k,-0.1-0.05*k), (s*(0.98-0.06*k),0.35+0.18*k,-0.22-0.14*k), 0.17, PALE if k else FUR, 4, (s*0.1,0,0), 4, 0.4, (0,0,1))
        spike((s*0.08,-0.35,0.42), (s*0.24,0.15,0.5), 0.09, STRIPE, 4, (0,0,0.06))
        spike((s*0.42,-0.28,0.12), (s*0.6,0.12,0.02), 0.07, STRIPE, 4, (s*0.04,0,0))
    spike((0,-0.8,0.17), (0,-1.02,0.02), 0.17, NOSE, 5, (0,-0.03,0.03), 4, 0.6, (1,0,0))
    flesh('palais', [[((0,-0.5,-0.2),(0.24,0.42,0.08))]], MOUTH, 0.045, 80, rough=0)
    # les sabres
    layer('sabres')
    for s in (-1,1): spike((s*0.3,-0.82,-0.12), (s*0.34,-0.66,-1.42), 0.165, IVORY, 7, (s*0.06,-0.52,0.02), 9, 0.6, (0,1,0))
    layer('sabres_casse')
    for s in (-1,1): spike((s*0.3,-0.82,-0.12), (s*0.33,-1.04,-0.55), 0.165, IVORY, 6, (0,-0.08,0), 3, 0.6, (0,1,0))
    layer()
    for s in (-1,1): spike((s*0.1,-0.92,-0.2), (s*0.1,-0.95,-0.42), 0.055, IVORY, 4)
    follow(['jaw'])
    flesh('menton', [[((0,-0.2,-0.34),(0.27,0.28,0.13)), ((0,-0.7,-0.36),(0.19,0.24,0.1))]], PALE, 0.045, 200, rough=0)
    flesh('langue', [[((0,-0.45,-0.27),(0.15,0.34,0.05))]], MOUTH, 0.04, 60, rough=0)
    for s in (-1,1): spike((s*0.14,-0.82,-0.3), (s*0.16,-0.85,-0.08), 0.05, IVORY, 4)

class Tigre(Beast):
    """bristle : 1 = la crinière se dresse toute droite."""
    def pose(self, ms=0.0, **p):
        k = p.pop('bristle', 0); super().pose(ms, **p); r = self.rig
        for i, n in enumerate(MANE):
            b = self.links[n][0]; r.turn(b, 38*k + 3*wave(ms, 90, i*0.3)*max(0,k)); r.move(b, (0, -0.1*k, 0.22*k))

gait = {'foot_L': 0.0, 'foot_R': 0.14, 'hand_L': 0.52, 'hand_R': 0.66}
b = Tigre('tigre', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-1.15,-0.05))), (HEAD@V((0,-0.1,-0.25)), HEAD@V((0,-0.9,-0.36))), TAIL, LEGS, chains=MANE, hang=HANG,
    low=0.95, walk_ms=820, lift=0.75, topple=16, gait=gait)

def idle(ms):  # à l'affût : épaules basses, la queue bat, la crinière crépite
    k = wave(ms, 1500); return dict(hips=(0,0,-0.18), chest=4, neck=-12, head=6, tail=4*wave(ms,1000), whip=14*wave(ms,1000,0.2), bristle=0.12*max(0, wave(ms,500))*(k>0.3))
def walking(ms):  # le trot coulé : l'échine ondule, la tête reste basse
    w = wave(ms, b.walk_ms, 0.2); return dict(pitch=3.5*w, chest=-6*w, hips=(0,0,-0.2+0.12*wave(ms,b.walk_ms,0.45)), neck=-14+4*w, head=8, tail=-6-8*w, whip=9*wave(ms,b.walk_ms,0.55), bristle=0.1)
b.basics(idle=idle, walk=walking, stride=1.0, slump=dict(tail=-10, whip=8, bristle=-0.35, head=-18), dead=dict(bristle=-0.5, tail=-6, head=-4))
bpy.data.actions.remove(bpy.data.actions['rage']); b.roar('rage', extra=lambda ms, a: dict(bristle=1.2*bump(ms, 500, 820, 1800, 2300)))

def claws(ms, a):  # deux coups de griffes : la droite, puis la gauche, en se dressant à demi
    out = []
    for i, (t0, t1) in enumerate(a['active']):
        s = 1 if i else -1; n = 'L' if i else 'R'
        arm = bump(ms, t0-600, t0-200, t0-90, t0+10); cut = track([(t0-70,0),(t0+70,1),(t1+120 if not i else t1+450,1),(t1+380 if not i else t1+1100,0)], ms)
        out.append(add(dict(hips=(-0.25*s*arm+0.2*s*cut, 0.25*arm-0.75*cut, 0.15*arm-0.25*cut), pitch=-13*arm+6*cut, twist=20*s*arm-26*s*cut, roll=7*s*arm-6*s*cut, neck_yaw=16*s*arm-14*s*cut, neck=6*arm-8*cut, gape=14*arm+32*cut, tail_yaw=30*s*arm-30*s*cut, tail=14*arm, bristle=0.3*arm),
            {f'hand_{n}': (s*(1.0*arm-1.35*cut), 0.45*arm-1.7*cut, 2.3*arm+0.3*cut, -35*arm, 30*s*arm-55*s*cut)}))
    return add(*out)
b.play('griffes', claws)
def flank(ms, a):  # il se coule sur le côté, plié en deux, puis détend tout son corps : morsure en travers
    t, e = a['active'][0]; end = a['end']
    side = track([(150,0),(t-620,3.2),(t-260,3.4),(t+20,0.2),(end,0)], ms); crouch = bump(ms, 100, t-500, t-220, t-60); out = track([(t-200,0),(t+10,1),(e+400,1),(end,0)], ms)
    air = bump(ms, 200, 420, t-700, t-560); hop = bump(ms, t-230, t-110, t-90, t+10)
    legs = {n: (0.25*(1 if n.endswith('L') else -1)*crouch, (-1.0 if n.startswith('hand') else 0.5)*hop + (-0.6 if n.startswith('hand') else 0)*out, 0.7*air + 0.5*hop) for n in LEGS}
    return add(dict(side=side, up=0.5*air+0.35*hop, root=-24*crouch, bank=-9*air, hips=(0, 0.35*crouch-1.3*out, -0.6*crouch-0.35*out), pitch=5*crouch+5*out, chest=6*out, yaw=16*crouch, neck_yaw=30*crouch-16*bump(ms, t-60, t+30, t+200, t+600), neck=-10*crouch-22*out,
        head_roll=26*bump(ms, t-120, t, e+100, e+500), head=8*out, gape=track([(0,3),(t-300,10),(t-80,54),(t+10,8),(e+400,14),(end,3)], ms), tail=20*crouch-4*out, tail_yaw=-40*crouch+30*out, bristle=0.35*crouch+0.2*out), legs)
b.play('flanc', flank)
b.leap('bond', height=3.6, crouch=0.75, tuck=1.2, nose=22, extra=lambda ms, a: dict(bristle=0.5*bump(ms, 200, 700, 2300, 2800), whip=10*wave(ms,700)*bump(ms, 650, 900, 1700, 1900)))
def surge(ms, a):  # ramassé, l'échine ronde, la crinière se charge ; puis il se cambre et tout claque
    t = a['active'][0][0]; load = track([(100,0),(t-400,1),(t-90,1.1),(t,-0.2),(a['end'],0)], ms); boom = bump(ms, t-80, t+40, t+420, t+900); k = max(0, load); shake = wave(ms, 100)*bump(ms, t-650, t-300, t-90, t)
    return add(dict(hips=(0,0,-0.6*k+0.35*boom), chest=14*k-12*boom, pitch=6*k-8*boom, neck=-30*k+30*boom, head=22*k-28*boom, roll=2.5*shake, gape=6*k+46*boom, tail=26*k+40*boom, whip=12*shake, bristle=0.9*k+1.4*boom), b.splay(k*0.8+boom*0.5, 0.45))
b.play('decharge', surge)
b.sweep_tail('fouet', first=1, coil=95, lash=105, low=34, extra=lambda ms, a: dict(bristle=0.3*bump(ms, 200, 700, 1300, 1700), tails=[-22*k*bump(ms, 250, 650, a['active'][0][1]+250, a['active'][0][1]+900) for k in (0.3,1,1.4,1.4,1.2)]))
b.finish(('head','jaw','hand_L','hand_R','tail5'))
