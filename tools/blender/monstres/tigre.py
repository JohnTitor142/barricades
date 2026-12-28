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

# ------------------------------------------------------------ sa posture : il rampe, les épaules plus hautes que la tête, les sabres à hauteur d'homme ; puis tout part d'un coup
def paws(out=0.0, forth=0.0, up=0.0, tip=0.0): return b.both('hand', out, forth, up, tip)
def hinds(out=0.0, forth=0.0, up=0.0, tip=0.0): return b.both('foot', out, forth, up, tip)
STALK = dict(hips=(0,0.15,-0.55), pitch=4, chest=5, neck=-24, head=4, tail=-5, tails=[0,-8,-26,-30,-20], gape=3, **paws(0.1,-0.2), **hinds(0.12,0.1))
own = set()  # ceux dont les poses comprennent déjà la posture
until = {'reel': (130,1050), 'stun': (300,3300), 'death': (300,3000), 'rage': (420,2100), 'bond': (450,2700), 'decharge': (300,2400), 'fouet': (400,1900)}  # il a quitté la posture à, il commence à y revenir à
plain = b.clip
def clip(name, ms, pose, every=2):
    """Les gestes écrits debout partent de la posture basse et y reviennent."""
    def low(t):
        if name in own: return pose(t)
        k = 1.0
        if name in until: x, z = until[name]; k = track([(0,1),(x,0),(z,0),(ms,1)], t) if z < ms and name != 'death' else track([(0,1),(x,0)], t)
        return add(times(STALK, k), pose(t))
    plain(name, ms, low, every)
b.clip = clip

def idle(ms):  # à l'affût : rien ne bouge que les omoplates et le bout de la queue ; la crinière crépite
    k = wave(ms, 1500); return dict(hips=(0,0,0.03*k), chest=1.5*k, tails=[0,0,0,12*wave(ms,750),20*wave(ms,750,0.15)], whip=7*wave(ms,1500,0.2), bristle=0.12*max(0, wave(ms,500))*(k>0.3))
def walking(ms):  # le trot coulé : l'échine ondule, la tête reste basse
    w = wave(ms, b.walk_ms, 0.2); return dict(pitch=3.5*w, chest=-6*w, hips=(0,0,0.12*wave(ms,b.walk_ms,0.45)), neck=4*w, tail=-8*w, whip=9*wave(ms,b.walk_ms,0.55), bristle=0.1)
b.basics(idle=idle, walk=walking, stride=1.0, slump=dict(tail=-10, whip=8, bristle=-0.35, head=-18), dead=dict(bristle=-0.5, tail=-6, head=-4))
bpy.data.actions.remove(bpy.data.actions['rage']); b.roar('rage', extra=lambda ms, a: dict(bristle=1.2*bump(ms, 500, 820, 1800, 2300)))

# ------------------------------------------------------------ ses attaques (les temps viennent de la fiche)
own |= {'patte','griffes','sabres','retenus','flanc','recule','rodeur','trebuche','ruee','orage'}
def swat(ms, a):  # une patte armée, haute et loin sur le côté, qui fauche devant lui ; puis l'autre s'il y a un second coup
    keys, prev, H = [(0,STALK)], 0, a['active']
    for i, (t, e) in enumerate(H):
        n, o, s = ('hand_R','hand_L',-1) if i == 0 else ('hand_L','hand_R',1); last = i == len(H)-1
        UP = dict(hips=(-0.3*s,0.4,-0.2), pitch=-10, roll=9*s, twist=20*s, neck=-6, head=2, neck_yaw=14*s, gape=16, tail=4, tail_yaw=30*s, bristle=0.35, **{n: (1.1*s,0.3,2.2,-35,30*s), o: (-0.25*s,-0.2,0)}, **hinds(0.15,0.1))
        CUT = dict(hips=(0.25*s,-0.75,-0.65), pitch=8, roll=-6*s, twist=-26*s, chest=4, neck=-30, head=10, neck_yaw=-10*s, gape=30, tail=-8, tail_yaw=-30*s, **{n: (-1.4*s,-1.75,0.25,0,-50*s), o: (-0.25*s,-0.4,0)}, **hinds(0.15,0.3))
        keys += [(t-(400 if i == 0 else 330),UP), (t-90,UP), (t+(e-t)*0.7,CUT), (e+(230 if last else 80),CUT)]; prev = e
    return tween(keys+[(prev+600,STALK), (a['end'],STALK)], ms)
b.play('patte', swat); b.play('griffes', swat)
REAR = dict(hips=(0,0.6,0.15), pitch=-17, chest=-12, neck=20, head=-26, gape=62, tail=10, bristle=0.6, **paws(0.25,-0.1,0.95,-20), **hinds(0.15,0.15))   # dressé, les sabres au ciel
STAB = dict(hips=(0,-1.15,-0.75), pitch=13, chest=10, neck=-44, head=26, gape=10, tail=-6, **paws(0.35,-0.95), **hinds(0.15,0.5))            # les sabres dans le sol
def fangs(ms, a):  # il se dresse, puis plante ses sabres : la tête reste basse
    t, e = a['active'][0]; tug = wave(ms,260)*bump(ms, e+250, e+400, a['end']-700, a['end']-500)
    return add(tween([(0,STALK), (560,REAR), (t-140,REAR), (t+15,STAB), (a['end']-600,STAB), (a['end'],STALK)], ms), dict(neck=3*tug, head_roll=5*tug))
b.play('sabres', fangs)
def feint(ms, a):  # le même départ ; il reste dressé, gronde et se penche sur toi, puis mord
    t, e = a['active'][0]; WAIT = but(REAR, hips=(0,0.8,0.3), pitch=-22, neck=26, head=-14, gape=40, bristle=1.1, **paws(0.45,-0.35,1.25,-30)); on = bump(ms, 900, 1000, t-260, t-170); tug = wave(ms,260)*bump(ms, e+250, e+400, a['end']-700, a['end']-500)
    return add(tween([(0,STALK), (560,REAR), (800,REAR), (1000,WAIT), (t-230,WAIT), (t-120,but(WAIT, gape=64, head=-26)), (t+15,STAB), (a['end']-600,STAB), (a['end'],STALK)], ms), dict(neck_yaw=12*wave(ms,620)*on, gape=5*wave(ms,110)*on, head_roll=9*wave(ms,620,0.2)*on+5*tug, neck=3*tug))
b.play('retenus', feint)
def flank(ms, a):  # il se coule sur le côté, plié en deux, puis détend tout son corps : morsure en travers
    t, e = a['active'][0]; end = a['end']
    side = track([(120,0),(t-560,3.2),(t-250,3.4),(t+20,0.2),(end,0)], ms); crouch = bump(ms, 80, t-460, t-210, t-60); out = track([(t-190,0),(t+10,1),(e+400,1),(end,0)], ms); rest = 1-max(crouch, out)
    air = bump(ms, 140, 320, t-660, t-530); hop = bump(ms, t-230, t-110, t-90, t+10)
    legs = {n: (0.25*(1 if n.endswith('L') else -1)*crouch, (-1.0 if n.startswith('hand') else 0.5)*hop + (-0.6 if n.startswith('hand') else 0)*out, 0.7*air + 0.5*hop) for n in LEGS}
    return add(times(STALK, rest), dict(side=side, up=0.5*air+0.35*hop, root=-24*crouch, bank=-9*air, hips=(0, 0.35*crouch-1.3*out, -0.75*crouch-0.55*out), pitch=5*crouch+7*out, chest=8*out, yaw=16*crouch, neck_yaw=30*crouch-16*bump(ms, t-60, t+30, t+200, t+600), neck=-14*crouch-30*out,
        head_roll=26*bump(ms, t-120, t, e+100, e+500), head=12*out, gape=track([(0,3),(t-300,10),(t-80,54),(t+10,8),(e+400,14),(end,3)], ms), tail=20*crouch-4*out, tail_yaw=-40*crouch+30*out, bristle=0.35*crouch+0.2*out), legs)
b.play('flanc', flank)
b.leap('bond', height=3.6, crouch=0.75, tuck=1.2, nose=22, extra=lambda ms, a: dict(bristle=0.5*bump(ms, 200, 600, 2100, 2600), whip=10*wave(ms,700)*bump(ms, 600, 800, 1500, 1700)))
def surge(ms, a):  # ramassé, l'échine ronde, la crinière se charge ; puis il se cambre et tout claque
    t = a['active'][0][0]; load = track([(100,0),(t-400,1),(t-90,1.1),(t,-0.2),(a['end'],0)], ms); boom = bump(ms, t-80, t+40, t+420, t+900); k = max(0, load); shake = wave(ms, 100)*bump(ms, t-650, t-300, t-90, t)
    return add(dict(hips=(0,0,-0.6*k+0.35*boom), chest=14*k-12*boom, pitch=6*k-8*boom, neck=-30*k+30*boom, head=22*k-28*boom, roll=2.5*shake, gape=6*k+46*boom, tail=26*k+40*boom, whip=12*shake, bristle=0.9*k+1.4*boom), b.splay(k*0.8+boom*0.5, 0.45))
b.play('decharge', surge)
b.sweep_tail('fouet', first=1, coil=95, lash=105, low=34, extra=lambda ms, a: dict(bristle=0.3*bump(ms, 200, 700, 1250, 1600), tails=[-22*k*bump(ms, 250, 650, a['active'][0][1]+200, a['active'][0][1]+700) for k in (0.3,1,1.4,1.4,1.2)]))
def back(ms, a):  # il se dégage d'une détente des pattes avant, sans te quitter des yeux
    f, g = a['leap']['from'], a['leap']['to']; h = math.sin(math.pi*clamp((ms-f)/(g-f))); load = bump(ms, 0, f*0.7, f*0.8, f+60); land = bump(ms, g-30, g+60, g+110, g+360)
    return add(STALK, dict(up=1.1*h, tilt=-9*h, hips=(0,0.3*land-0.35*load,-0.2*load-0.25*land), pitch=4*load, neck=8*h, head=4*h, gape=22*h+10*land, tail=22*h, bristle=0.5*max(h,land)), paws(0.15*h,-0.9*h,0.5*h,-25*h), hinds(0.1*h,-0.5*h,0.25*h))
b.play('recule', back)
def gallop(ms, beat, k):
    """Le grand galop : l'échine se plie et se détend, les pattes par paires."""
    q = 2*math.pi*ms/beat; c, d = math.cos(q), math.sin(q); f, e = math.cos(q+2.7), math.sin(q+2.7)
    return times(add(dict(hips=(0,0,0.18*d), pitch=6*d, chest=-9*d, tail=10*d), paws(0, 1.1*c, 0.75*max(0,d), 25*max(0,d)), hinds(0, 1.1*f, 0.7*max(0,e), 30*max(0,e))), k)
def prowl(ms, a):  # il tourne autour de toi à pas de loup, le ventre au ras du sol, les omoplates qui roulent
    f, g = a['prowl']['from'], a['prowl']['to']; k = bump(ms, f-120, f+130, g-130, g+80); w = 480; legs = {}
    for n in LEGS:
        u = (ms/w + b.gait[n]) % 1; e = max(0, u-0.5)*2; e = e*e*(3-2*e); up = math.sin(math.pi*clamp((u-0.5)*2))
        legs[n] = (0, 1.15*(4*u-1 if u < 0.5 else 1-2*e)*k, 0.5*up*k, 22*up*k)
    s = wave(ms, w)*k; ready = bump(ms, g, g+200, a['end']-150, a['end'])
    return add(STALK, dict(hips=(0,0,-0.18*k-0.2*ready), chest=2*k+3*wave(ms,w/2)*k, roll=4*s, yaw=5*s, neck=-5*k, tail=-6*k, tails=[0,0,0,10*wave(ms,480),16*wave(ms,480,0.15)], gape=7*k, bristle=0.35*k+0.4*ready), legs)
b.play('rodeur', prowl)
def tumble(ms, a):  # frappé en pleine course, il s'emmêle les pattes, tombe sur l'épaule, puis se secoue
    end = a['end']
    TRIP = dict(hips=(0.3,-0.9,-0.6), pitch=24, roll=16, chest=8, neck=-30, head=-6, head_roll=24, gape=44, tail=40, bristle=0.4, **{'hand_L': (0.5,0.9,0.15,50), 'hand_R': (-0.5,-0.4,0)}, **hinds(0.3,0.3,0.7))
    DOWN = dict(hips=(0.35,-0.5,-1.05), pitch=8, roll=17, chest=9, neck=-34, head=8, head_roll=30, neck_yaw=14, gape=15, tail=-22, tail_yaw=26, bristle=-0.4, **{'hand_L': (0.75,0.5,0), 'hand_R': (-0.7,-0.9,0)}, **hinds(0.45,0.5))
    loop = bump(ms, 480, 650, end-750, end-600); shake = bump(ms, end-520, end-430, end-260, end-160)
    return add(tween([(0,STALK), (130,TRIP), (260,TRIP), (430,DOWN), (end-650,DOWN), (end-450,but(STALK, bristle=0.8)), (end,STALK)], ms), dict(hips=(0,0,0.05*wave(ms,800)*loop), gape=5*wave(ms,400)*loop, head_yaw=24*wave(ms,150)*shake, roll=5*wave(ms,150)*shake, hand_R=(0,0.4*max(0,wave(ms,520))*loop,0.2*max(0,wave(ms,520))*loop)))
b.play('trebuche', tumble)
COIL = dict(hips=(0,0.95,-0.85), pitch=-2, chest=8, neck=-30, head=0, gape=10, tail=-20, bristle=1.0, **paws(0.2,-0.75), **hinds(0.2,-0.1))   # ramassé sur l'arrière, prêt à partir
FLAT = dict(hips=(0,-0.5,-0.4), pitch=3, chest=-3, neck=-26, head=6, gape=34, tail=0, tails=[0,-10,-28,-32,-24], bristle=-0.3)                            # étiré, la crinière couchée par la vitesse
SKID = dict(hips=(0,0.6,-0.6), pitch=-7, chest=-2, neck=-12, head=4, gape=20, tail=14, bristle=0.5, **paws(0.45,-0.9), **hinds(0.4,-0.5))
def dart(ms, a):  # tapi, il frémit ; puis il n'est plus là
    r = a['rush']; t0, t1, t2, end = r['from'], r['to'], r['to']+r['skid'], a['end']; shiver = wave(ms, 90)*bump(ms, 380, 650, t0-90, t0-20); run = bump(ms, t0-20, t0+60, t1, t1+90)
    return add(tween([(0,STALK), (t0-450,COIL), (t0-30,COIL), (t0+70,FLAT), (t1,FLAT), (t1+110,SKID), (t2+80,SKID), (t2+450,STALK), (end,STALK)], ms), gallop(ms-t0, 210, run), dict(roll=2*shiver, bristle=0.12*shiver, whip=10*shiver))
b.play('ruee', dart)
def storm(ms, a):  # trois ruées : il part, dérape, pivote sur l'arrière-train et repart
    end = a['end']; H = a['active']; keys = [(0,STALK), (500,COIL), (H[0][0]-30,COIL)]; run = 0
    for i, (t, e) in enumerate(H):
        keys += [(t+60,FLAT), (e-30,FLAT), (e+90,SKID)]; run += bump(ms, t-20, t+50, e-30, e+50)
        if i < 2: keys += [(e+300,but(COIL, roll=(-14 if i else 14), tail_yaw=(40 if i else -40))), (H[i+1][0]-30,COIL)]
    pant = wave(ms,420)*bump(ms, 4100, 4400, end-500, end-100); TIRED = but(STALK, gape=26, neck=-34, bristle=-0.4)
    return add(tween(keys+[(4150,SKID), (4450,TIRED), (end-450,TIRED), (end,STALK)], ms), gallop(ms, 200, run), dict(hips=(0,0,0.08*pant), chest=3*pant, gape=5*pant, bristle=0.12*wave(ms,90)*bump(ms,300,500,3400,3500)))
b.play('orage', storm)
b.finish(('head','jaw','hand_L','hand_R','tail5'))
