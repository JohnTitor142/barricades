# Le Minotaure : un buste énorme sur des jambes courtes à sabots, des cornes immenses, et une hache de pierre tenue à deux mains.
# python tools/blender/monstres/minotaure.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

HIDE, DARK, MUZZLE, SHIN = mat('cuir_roux', (158,80,42)), mat('criniere', (64,34,28)), mat('mufle', (196,142,108)), mat('jarret', (112,58,36))
HORN, TIP, HOOF, BRONZE = mat('corne', (236,222,186)), mat('pointe_corne', (96,62,44)), mat('sabot', (44,34,32)), mat('bronze', (214,150,56))
EYE, STONE, EDGE, WOOD = mat('oeil', (255,84,40), 4), mat('pierre', (128,124,126)), mat('tranchant', (206,204,200)), mat('manche', (110,72,40))

BODY = [(0,0.2,1.85), (0,0.12,2.4), (0,-0.1,3.1), (0,-0.45,3.9)]
NECK = [(0,-0.45,3.9), (0,-1.0,4.28)]
HEAD = at(NECK[-1], 6, 0, 0, 1.08)
LEGS, ARMS = {}, {}

follow(['hips','spine','chest'])
flesh('bassin', [[((0,0.2,1.8),(0.72,0.55,0.5)), ((0,0.12,2.4),(0.68,0.52,0.6)), ((0,-0.05,3.0),(1.0,0.72,0.7))]], HIDE, 0.1, 900)
follow(['chest'])
flesh('buste', [[((0,-0.1,3.25),(1.25,0.85,0.75)), ((0,-0.2,3.75),(1.4,0.9,0.68))], [((-1.05,0,3.85),0.68), ((0,0.15,4.0),0.85), ((1.05,0,3.85),0.68)]], HIDE, 0.1, 1800)
for s in (-1,1):
    flesh('pectoral', [[((s*0.2,-0.78,3.6),(0.3,0.25,0.3)), ((s*0.75,-0.82,3.62),(0.58,0.34,0.38))]], MUZZLE, 0.08, 220, rough=0.01)
# ceinture et pagne de bronze
follow(['hips'])
flesh('ceinture', [[((-0.5,0.05,2.05),(0.34,0.55,0.16)), ((0,-0.1,2.05),(0.5,0.6,0.16)), ((0.5,0.05,2.05),(0.34,0.55,0.16))]], BRONZE, 0.07, 260, rough=0)
for k, (x, z) in enumerate(((-0.42,1.05),(0,0.82),(0.42,1.05))):
    spike((x,-0.55,2.0), (x*1.25,-0.72,z), 0.3, DARK if x else BRONZE, 5, (0,-0.08,0), 4, 0.25, (1,0,0))
spike((0,0.6,2.0), (0,1.0,0.8), 0.45, DARK, 5, (0,0.1,0), 4, 0.25, (1,0,0))
# queue
follow(['hips','tail1','tail2','tail3'])
TAIL = [(0,0.55,1.95), (0,1.35,1.75), (0,1.75,1.15), (0,1.9,0.65)]
tube('queue', TAIL, [0.16,0.1,0.09,0.08], HIDE, HIDE, 0.3, 0.05, 6)
follow(['tail3'])
for k in range(6): a = k*1.05; spike(TAIL[-1], V(TAIL[-1])+V((0.22*math.cos(a),0.25+0.15*math.sin(a),-0.55)), 0.17, DARK, 5)

# --- la crinière : des mèches dures sur la nuque, les épaules et le dos
follow(['chest','neck1'])
flesh('cou', [[((0,-0.35,3.85),(0.78,0.66,0.66)), ((0,-1.0,4.28),(0.55,0.52,0.52))]], DARK, 0.09, 420)
for i in range(34):
    t = (i % 17)/16; a = -1.25 + 2.5*((i*7) % 17)/16; row = i//17
    base = V((math.sin(a)*(1.05-0.35*row), -0.55+0.35*row+0.45*math.cos(a)*t, 4.35+0.38*math.cos(a)-0.55*row*t))
    spike(base, base+V((math.sin(a)*0.55, 0.5+0.35*t, 0.45-0.5*t)), 0.24, DARK, 5, (0,0,0.18), 3, 0.5)
for k in range(5): z = 3.9-0.4*k; spike((0,0.75-0.06*k,z), (0,1.35-0.1*k,z-0.25), 0.22, DARK, 4, (0,0,0.15), 3, 0.5, (1,0,0))

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    f = LEGS[f'foot_{n}'] = [P(0.58,0.22,1.9), P(0.85,-0.45,1.15), P(0.86,0.3,0.52), P(0.9,-0.02,0.12)]
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('cuisse', [[(f[0],(0.48,0.55,0.5)), (f[1],0.34)], [(f[1],0.32), (f[2],0.19)]], SHIN, 0.08, 560)
    follow([f'foot_{n}']); flesh('canon', [[(f[2],0.19), (P(0.89,0.05,0.25),(0.26,0.26,0.2))]], SHIN, 0.07, 160)
    tube('fer_sabot', [P(0.9,0.06,0.36), P(0.9,0.02,0.2)], [0.33,0.37], BRONZE, BRONZE, 0.2, 0, 8)
    spike(P(0.9,0.14,0.28), P(0.92,-0.52,0.0), 0.36, HOOF, 7, (0,-0.02,0.1), 4, 0.75, (1,0,0))
    for k in range(7): a = k*0.9; spike(P(0.88,0.12,0.45), P(0.88+0.34*math.cos(a),0.12+0.34*math.sin(a),0.18), 0.12, HIDE, 4, steps=2)

# bras : l'un et l'autre mènent à la hache (poses de repos différentes)
W = {'R': V((-1.3,-1.35,2.85)), 'L': V((0.12,-1.55,2.05))}
for s, n, elbow, tip in ((1,'L',(1.95,-0.65,2.55),(-0.18,-1.6,2.2)), (-1,'R',(-2.2,-0.4,2.7),(-1.02,-1.6,2.72))):
    a = ARMS[f'hand_{n}'] = [(s*1.38,-0.15,3.72), elbow, tuple(W[n]), tip]
    follow(['chest', f'hand_{n}1']); ball((s*1.42,-0.12,3.75), 0.55, HIDE)
    follow([f'hand_{n}1', f'hand_{n}2']); flesh('bras', [[(a[0],0.46), (V(a[0]).lerp(V(a[1]),0.5),0.5), (a[1],0.3)], [(a[1],0.3), (V(a[1]).lerp(V(a[2]),0.4),0.42), (a[2],0.25)]], HIDE, 0.08, 620)
    follow([f'hand_{n}2']); c = V(a[1]).lerp(V(a[2]),0.55); d = (V(a[2])-V(a[1])).normalized(); tube('bracelet', [c-d*0.02, c+d*0.3, c+d*0.55], [0.4,0.36,0.3], BRONZE, BRONZE, 0.28, 0.12, 8)
    follow([f'hand_{n}']); flesh('poing', [[(W[n],0.33), (V(tip),0.24)]], MUZZLE if n == 'R' else HIDE, 0.07, 240, rough=0.01)

# --- la hache : le manche passe par les deux poings
D = (W['R']-W['L']).normalized(); GRIP = (W['R']-W['L']).length
E = V((-D.z, 0, D.x)).normalized()          # le sens des fers
if E.z < 0: E = -E
layer('hache')
follow(['hand_R'])
tube('manche', [W['R']-D*2.3, W['R'], W['R']+D*2.35], [0.13,0.12,0.13], WOOD, WOOD, 0.45, 0.06, 7)
ball(W['R']-D*2.3, 0.2, BRONZE)
for k in (-0.45, 0.45, 1.05): tube('lien', [W['R']+D*(k-0.1), W['R']+D*(k+0.1)], [0.18,0.18], BRONZE, BRONZE, 0.2, 0.1, 8)
C = W['R']+D*1.8; N = D.cross(E).normalized()
def blade(sign, size, m):
    """Un fer en croissant : une dalle épaisse au bord clair."""
    bm = bmesh.new(); out = E*sign
    pts = [C-D*0.3, C-D*0.85*size+out*0.95*size, C-D*0.45*size+out*1.45*size, C+out*1.55*size, C+D*0.55*size+out*1.45*size, C+D*0.95*size+out*0.95*size, C+D*0.3]
    faces = []
    for k in (-1,1): faces.append([bm.verts.new(p + N*k*(0.17 if i in (0,6) else 0.07)) for i, p in enumerate(pts)])
    for f in faces: bm.faces.new(f)
    for i in range(7): bm.faces.new((faces[0][i], faces[0][(i+1)%7], faces[1][(i+1)%7], faces[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('fer', bm, m)
    for i in range(1,5): spike(pts[i]-out*0.08, pts[i+1]-out*0.08, 0.13, EDGE, 4, out*0.1, 3, 0.6)
    return o
blade(1, 1.22, STONE); blade(-1, 0.95, STONE)
ball(C, 0.3, BRONZE); spike(C+D*0.3, C+D*1.0, 0.18, EDGE, 5)
layer('hache_casse')
blade(1, 0.45, STONE); ball(C, 0.3, BRONZE)
for k in (-0.5, 0.3): spike(C+E*-0.15+D*k*0.4, C-E*0.8+D*k, 0.22, STONE, 4, steps=2, thin=0.5)
layer()

follow(['head'])
with place(HEAD):
    flesh('crane', [[((0,0,0.05),(0.6,0.5,0.52)), ((0,-0.4,0.0),(0.5,0.45,0.44))]], HIDE, 0.06, 500, rough=0.01)
    flesh('chanfrein', [[((0,-0.45,0.05),(0.36,0.35,0.3)), ((0,-1.0,-0.22),(0.36,0.32,0.27))]], HIDE, 0.06, 320, rough=0.01)
    flesh('mufle', [[((0,-1.08,-0.28),(0.43,0.26,0.27))]], MUZZLE, 0.05, 220, rough=0)
    for s in (-1,1):
        ball((s*0.2,-1.3,-0.22), 0.09, HOOF); ball((s*0.34,-0.74,0.22), 0.11, EYE)
        spike((s*0.08,-0.85,0.34), (s*0.62,-0.5,0.4), 0.17, DARK, 5, (0,0,0.1), 4, 0.6)   # arcades
        spike((s*0.5,0.0,0.0), (s*1.1,0.2,-0.3), 0.2, HIDE, 5, (0,0,0.15), 4, 0.35, (0,1,0))  # oreilles
    tube('anneau', [(-0.2,-1.3,-0.36), (-0.16,-1.4,-0.6), (0,-1.43,-0.68), (0.16,-1.4,-0.6), (0.2,-1.3,-0.36)], [0.055]*5, BRONZE, BRONZE, 0.2, 0, 6)
    for k in range(7): spike((0.3*math.sin(k-3),-0.1,0.45), (0.45*math.sin(k-3),0.25+0.1*(k%2),0.85), 0.17, DARK, 4, (0,-0.2,0.1), 3, 0.6)
    layer('cornes')
    for s in (-1,1):
        tube('corne', [(s*0.4,-0.12,0.38), (s*1.05,-0.1,0.45), (s*1.6,-0.35,0.72)], [0.27,0.23,0.18], HORN, HORN, 0.3, 0.07, 8)
        spike((s*1.55,-0.33,0.69), (s*2.05,-1.05,1.75), 0.19, HORN, 7, (s*0.3,0.02,-0.1), 6)
        spike((s*1.86,-0.77,1.32), (s*2.07,-1.09,1.8), 0.1, TIP, 6, steps=3)
        for x in (0.62, 0.9): tube('virole', [(s*x,-0.11,0.41), (s*(x+0.12),-0.11,0.43)], [0.31,0.31], BRONZE, BRONZE, 0.15, 0, 8)
    layer('cornes_casse')
    for s in (-1,1):
        tube('corne', [(s*0.4,-0.12,0.38), (s*0.9,-0.1,0.43)], [0.27,0.22], HORN, HORN, 0.3, 0.07, 8); spike((s*0.88,-0.1,0.43), (s*1.12,-0.2,0.66), 0.2, TIP, 5, steps=2)
    layer()
    follow(['jaw']); flesh('machoire', [[((0,-0.45,-0.34),(0.28,0.3,0.16)), ((0,-0.98,-0.5),(0.26,0.24,0.12))]], DARK, 0.05, 180, rough=0)
    for k in range(5): x = 0.1*(k-2); spike((x,-0.85,-0.56), (x*1.4,-0.9,-0.95+0.05*abs(k-2)), 0.09, DARK, 4)

FER = [tuple(W['R']-D*2.3), tuple(W['R']), tuple(C), tuple(C+D*0.9)]   # repères de la hache pour le jeu : pommeau, poing, fers, pointe

# ------------------------------------------------------------ tenir la hache : où est le poing droit, vers où va le manche, où regarde le fer
def frame_of(d, e):
    d = d.normalized(); e = (e - d*d.dot(e)).normalized(); return Matrix((d, e, d.cross(e))).transposed()
M0 = frame_of(D, E)
HANDS = {n: V(a[2]) for n, a in ARMS.items()}

class Taureau(Beast):
    """Deux paramètres de plus. axe : poing droit, sens du manche, sens du fer (9 nombres), hold : 1 = la main gauche tient aussi le manche, sinon elle va en `fist`.
    Tout est donné par rapport au SOL, quel que soit le buste : c'est ici qu'on revient dans le repère du poitrail, auquel les bras sont attachés."""
    def pose(self, ms=0.0, **p):
        p['sway'] = 0  # la hache ne flotte pas
        axe, hold, fist, spin = p.pop('axe', None), p.pop('hold', 0.0), p.pop('fist', None), p.pop('knuckle', 0.0)
        if axe:
            g = lambda k: p.get(k, 0.0); M = Matrix(); half = -0.5*g('yaw') + 0.5*g('twist')
            for n, off, pitch, yaw, roll in (('hips', p.get('hips', (0,0,0)), g('pitch'), g('yaw'), g('roll')), ('spine', (0,0,0), 0.4*g('chest'), half, 0), ('chest', (0,0,0), 0.6*g('chest'), half, 0)):
                q = Quaternion((0,0,1), math.radians(yaw)) @ Quaternion((1,0,0), math.radians(pitch)) @ Quaternion((0,1,0), math.radians(roll)); h = V(self.rig.bones[n][0])
                M = M @ Matrix.Translation(h + V(off)) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h)
            back = M.inverted(); R = back.to_quaternion(); P, d = V(axe[:3]), V(axe[3:6]).normalized(); q = (frame_of(d, V(axe[6:9])) @ M0.transposed()).to_quaternion()
            def put(n, at, turn): e = (R @ turn).to_euler('YXZ'); p[n] = (*(back @ at - HANDS[n]), math.degrees(e.x), math.degrees(e.z), math.degrees(e.y))
            put('hand_R', P, q); free = V(fist) if fist else P - d*GRIP
            put('hand_L', free.lerp(P - d*GRIP, hold), Quaternion((1,0,0), math.radians(spin)).slerp(q, hold))
        super().pose(ms, **p)

b = Taureau('minotaure', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-1.25,-0.2))), (HEAD@V((0,-0.35,-0.3)), HEAD@V((0,-1.15,-0.5))), TAIL, LEGS, ARMS, low=0.7, walk_ms=1150, lift=0.6, topple=4, gait={'foot_L': 0.0, 'foot_R': 0.5},
    chains={'fer': FER}, hang={'fer': 'hand_R'})

# ------------------------------------------------------------ les poses : on passe de l'une à l'autre
def tween(keys, ms):
    """[(ms, pose)…] : chaque nombre de la pose est adouci d'une clé à la suivante ; absent = 0."""
    names = {n for _, p in keys for n in p}; out = {}
    for n in names:
        like = next(p[n] for _, p in keys if n in p); wide = max(len(p[n]) for _, p in keys if n in p) if hasattr(like, '__len__') else 0
        out[n] = track([(t, (list(p.get(n, ())) + [0]*wide)[:wide] if wide else p.get(n, 0.0)) for t, p in keys], ms)
    return out
def but(pose, **k): return {**pose, **k}
def flat(angle, z=1.5, out=1.6, cy=-1.0, lead=1, dip=-0.04):
    """La hache à plat, pointée vers `angle` (degrés, 0 = devant, > 0 = à sa gauche)."""
    a = math.radians(angle); return (math.sin(a)*out, cy - math.cos(a)*out, z, math.sin(a), -math.cos(a), dip, math.cos(a)*lead, math.sin(a)*lead, 0)
def feet(l=(0.3,-0.35,0), r=(-0.3,0.4,0)): return dict(foot_L=l, foot_R=r)

TRAIL = (-2.15,-0.75,1.5, -0.3,0.93,-0.2, 0.85,0.3,0.42)                       # elle traîne derrière lui
KNUCKLE = (1.75,-1.85,0.42)                                                     # le poing gauche au sol
STOOP = dict(pitch=27, chest=30, neck=30, head=4, hips=(0,0.45,-0.3), gape=3, tail=14, axe=TRAIL, hold=0.0, fist=KNUCKLE, knuckle=60, **feet())   # au repos : voûté, les cornes à hauteur d'épée
UP = dict(pitch=-9, chest=-15, neck=8, head=-8, hips=(0,0.25,0.12), gape=24, tail=22, axe=(-0.42,-0.1,5.35, 0,0.6,0.8, 0,0.8,-0.6), hold=1.0, fist=(0.3,-0.6,4), **feet())   # dressé, hache au ciel
OVER = dict(pitch=6, chest=4, neck=0, head=0, hips=(0,-0.1,0), gape=34, axe=(-0.4,-1.7,4.4, 0,-0.45,0.9, 0,0.9,0.45), hold=1.0, fist=(0.3,-1,3.5), **feet((0.3,-0.7,0.1)))
STUCK = dict(pitch=31, chest=34, neck=16, head=16, hips=(0,-0.1,-0.5), gape=30, tail=10, axe=(-0.35,-2.75,1.55, 0,-0.94,-0.33, 0,-0.33,0.94), hold=1.0, fist=(0,-1.2,2), **feet((0.35,-0.95,0)))   # plantée devant lui
def tug(ms, *times): return sum(bump(ms, t, t+130, t+170, t+380) for t in times)

# ------------------------------------------------------------ ce qu'il fait sans attaquer
def idle(ms):  # il souffle fort et remue la tête, prêt à partir
    w = wave(ms, 1500); snort = bump(ms, 1900, 2050, 2250, 2500)
    return add(STOOP, dict(chest=2.5*w, hips=(0,0,0.05*w), neck=-5*snort, head=12*snort, head_yaw=8*wave(ms,3000,0.3), head_roll=6*snort*wave(ms,200), gape=12*snort, foot_R=(0, 0.4*snort, 0.3*max(0, wave(ms,250))*snort)))
def walk(ms):  # il avance sur trois appuis, la hache racle
    s, c = wave(ms, 1150, 0.1), wave(ms, 575); u = (ms/1150 + 0.5) % 1; k = u*2 if u < 0.5 else 2-2*u
    return add(but(STOOP, **feet((0.3,0,0), (-0.3,0.1,0))), dict(twist=7*s, chest=3*c, neck=-3, head=3*c, hips=(0.1*s,0,0.06*c), roll=5*s, fist=(0, 0.9-1.8*(k*k*(3-2*k)), 0.55*math.sin(math.pi*(u-0.5)*2) if u > 0.5 else 0), axe=(0,-0.25*s,0.1*c, 0,0,0, 0,0,0)))
b.basics(idle=idle, walk=walk, dead=dict(pitch=8, roll=24, chest=6, neck=4, hips=(0.55,0.2,-0.15), head_roll=34, head_yaw=20))
for name, left in (('turn_L', True), ('turn_R', False)):
    spin = b.pivot(left); b.clip(name, b.sheet['gait']['jerkMs'], lambda ms, f=spin, s=1 if left else -1: add({k: v for k, v in STOOP.items() if k not in ('foot_L', 'foot_R')}, f(ms), dict(twist=10*s*math.sin(math.pi*ms/b.sheet['gait']['jerkMs']))))
HIT = but(STOOP, pitch=8, chest=6, neck=20, head=-14, neck_yaw=26, head_roll=26, roll=9, hips=(0.2,0.7,-0.1), gape=30, axe=(-2.3,-0.5,1.9, -0.5,0.8,-0.2, 0.85,0.45,0.3), fist=(1.9,-1.2,1.7), **feet((0.3,0.3,0)))
KNEEL = but(STOOP, pitch=30, chest=34, neck=8, head=22, head_roll=-12, hips=(0,0.3,-0.95), gape=16, tail=-10, fist=(1.6,-2.0,0.4), axe=(-1.8,-1.9,0.75, -0.75,-0.6,-0.12, 0.6,-0.75,0.1), **feet((0.4,-0.1,0),(-0.4,0.5,0)))
def reel(ms): return add(tween([(0,STOOP), (130,HIT), (360,HIT), (800,but(KNEEL, hips=(0,0.6,-0.6))), (1080,but(KNEEL, hips=(0,0.6,-0.6))), (1400,STOOP)], ms), dict(neck_yaw=14*wave(ms,300)*bump(ms,600,760,1050,1300)))
b.clip('reel', 1400, reel)
def stun(ms):
    loop = bump(ms, 900, 1000, 3000, 3100); w = wave(ms, 1000)*loop
    return add(tween([(0,STOOP), (260,but(HIT, pitch=-4)), (460,but(HIT, pitch=-6)), (840,KNEEL), (3050,KNEEL), (3900,STOOP)], ms), dict(chest=2.5*w, gape=6*w, neck_yaw=9*wave(ms,2000)*loop, head_roll=8*wave(ms,2000,0.25)*loop))
b.clip('stun', 4000, stun)
def fury(ms, a):  # il se ramasse, se dresse d'un coup et hurle à 820 ms, la hache au ciel
    HOWL = but(UP, pitch=-13, chest=-14, neck=22, head=-30, gape=44, hold=0.0, axe=(-2.6,-0.5,4.9, -0.45,0.1,0.88, 0.88,0,0.45), fist=(2.9,-0.7,3.0), hips=(0,0.3,0.12)); on = bump(ms, 700, 840, 1800, 2050)
    return add(tween([(0,STOOP), (420,but(STOOP, pitch=36, neck=14, hips=(0,0.8,-0.6))), (560,but(STOOP, pitch=36, neck=14, hips=(0,0.8,-0.6))), (820,HOWL), (1850,HOWL), (2450,STOOP), (a['end'],STOOP)], ms), dict(chest=1.0*wave(ms,90)*on, head=2*wave(ms,90)*on, neck_yaw=20*wave(ms,1040,0.68)*on))
b.play('rage', fury)

# ------------------------------------------------------------ ses attaques (les temps viennent de la fiche)
def pommel(ms, a):  # un coup de manche, sec
    t, e = a['active'][0]
    COIL = but(STOOP, pitch=20, chest=22, twist=-26, neck_yaw=16, hips=(0,0.85,-0.3), axe=(-1.9,0.45,2.3, -0.2,0.97,0.12, 0.9,0.2,0.3)); JAB = but(STOOP, pitch=30, chest=30, twist=24, neck_yaw=-10, hips=(0,-0.75,-0.4), gape=26, axe=(-1.25,-3.0,1.75, -0.22,0.96,0.16, 0.9,0.2,0.3), **feet((0.3,-0.4,0),(-0.3,-0.9,0)))
    return tween([(0,STOOP), (t*0.55,COIL), (t-90,COIL), (t+20,JAB), (e+260,JAB), (a['end']-250,STOOP), (a['end'],STOOP)], ms)
b.play('manche', pommel)
SWING = dict(pitch=20, chest=24, neck=24, head=4, gape=12, tail=20, hold=1.0, fist=(0.3,-1.5,2))
def side(k, **more): return but({**SWING, **feet((0.35,-0.5 if k > 0 else -0.1,0), (-0.35,0.4 if k > 0 else -0.4,0))}, twist=38*k, neck_yaw=-20*k, hips=(0.15*k,0.25,-0.35), **more)
def reap(ms, a):  # de sa droite à sa gauche, à plat
    t, e = a['active'][0]; m = (t+e)/2; low = dict(pitch=26, chest=28)
    return tween([(0,STOOP), (t*0.55,side(-1, axe=flat(-112,2.3))), (t-70,side(-1.1, axe=flat(-118,2.2))), (t,side(-0.7, axe=flat(-72,1.35), gape=30, **low)), (m,side(0, axe=flat(0,1.1,1.9), gape=34, **low)), (e,side(0.7, axe=flat(72,1.3), gape=30, **low)), (e+140,side(1, axe=flat(108,1.7), **low)), (e+620,side(1, axe=flat(112,1.6), **low)), (a['end']-350,but(STOOP, axe=(-1.7,-1.9,1.5, -0.95,-0.25,-0.1, 0.25,-0.95,0.2), hold=0)), (a['end'],STOOP)], ms)
b.play('fauche', reap)
def back(ms, a):  # le retour, de sa gauche à sa droite ; il remonte d'abord la lame
    t, e = a['active'][0]; m = (t+e)/2; low = dict(pitch=26, chest=28)
    return tween([(0,side(1, axe=flat(108,1.7), **low)), (t*0.55,side(1.2, axe=flat(118,2.6))), (t-70,side(1.2, axe=flat(120,2.6))), (t,side(0.7, axe=flat(72,1.45), gape=30, **low)), (m,side(0, axe=flat(0,1.1,1.9), gape=34, **low)), (e,side(-0.7, axe=flat(-72,1.3), gape=30, **low)), (e+140,side(-1, axe=flat(-105,1.6), **low)), (e+600,side(-1, axe=flat(-112,1.5), **low)), (a['end']-250,STOOP), (a['end'],STOOP)], ms)
b.play('revers', back)
def chop(ms, a, held=False):
    """La hache monte haut, puis fend le sol. held : il la retient, se cambre encore et souffle, avant de l'abattre."""
    t, e = a['active'][0]; top = 560; MORE = but(UP, pitch=-15, chest=-20, head=-2, hips=(0,0.5,0.2), axe=(-0.42,0.15,5.4, 0,0.85,0.52, 0,0.52,-0.85))
    keys = [(0,STOOP), (260,but(STOOP, pitch=34, hold=1.0, hips=(0,0.6,-0.5), axe=(-0.9,-1.9,1.6, -0.75,-0.6,0.2, 0.6,-0.75,0.1))), (top,UP)] + ([(1000,UP), (1250,MORE), (t-170,MORE)] if held else [(t-210,UP), (t-150,UP)])
    keys += [(t-65,OVER), (t+20,STUCK), (e+700,STUCK), (e+1050,but(STUCK, axe=(-0.9,-2.3,1.9, -0.6,-0.75,0.1, 0.75,-0.6,0.1), hold=0.4)), (a['end'],STOOP)]
    pull = tug(ms, e+230, e+480); puff = wave(ms,200)*bump(ms,1100,1250,t-250,t-170) if held else 0
    return add(tween(keys, ms), dict(chest=-6*pull+1.5*puff, hips=(0,0.12*pull,0.1*pull), head=-8*pull, gape=8*puff))
b.play('hache', chop)
b.play('retenue', lambda ms, a: chop(ms, a, True))
def gore(ms, a):  # les cornes ramassent au ras du sol et remontent
    t, e = a['active'][0]
    DIG = but(STOOP, pitch=36, chest=36, neck=2, head=34, hips=(0,0.95,-0.6)); HOOK = but(STOOP, pitch=30, chest=26, neck=14, head=24, hips=(0,-0.95,-0.45), gape=10, **feet((0.3,-1.0,0),(-0.3,0.3,0))); TOSS = but(STOOP, pitch=-2, chest=-8, neck=40, head=-42, hips=(0,-0.7,0.15), gape=36, fist=(2.1,-1.1,2.2), **feet((0.3,-1.0,0),(-0.3,0.3,0)))
    return add(tween([(0,STOOP), (t*0.5,DIG), (t-110,DIG), (t,HOOK), (e+20,but(TOSS, pitch=6, chest=0, head=-20)), (e+130,TOSS), (e+320,TOSS), (a['end']-450,STOOP), (a['end'],STOOP)], ms), dict(head_yaw=6*wave(ms,240)*bump(ms,150,300,t-200,t-100)))
b.play('cornes', gore)
def kick(ms, a):  # en appui sur les poings, les deux sabots partent en arrière (le jeu le fait reculer)
    t, e = a['active'][0]
    LEAN = but(STOOP, pitch=38, chest=20, neck=30, neck_yaw=38, hips=(0,-0.3,-0.55), **feet((0.1,-0.5,0),(-0.1,-0.4,0))); OUT = but(STOOP, pitch=52, chest=4, neck=36, head=-4, gape=30, hips=(0,-0.1,0.25), tail=50, axe=(-1.75,-2.2,0.55, -0.75,-0.6,0.0, 0.6,-0.75,0.2), fist=(1.55,-2.4,0.4), foot_L=(-0.15,1.95,0.75,-55), foot_R=(0.15,1.95,0.75,-55))
    return tween([(0,STOOP), (t*0.5,LEAN), (t-190,LEAN), (t-10,OUT), (e+60,OUT), (e+330,but(STOOP, pitch=34, hips=(0,0.3,-0.6))), (a['end']-450,STOOP), (a['end'],STOOP)], ms)
b.play('ruade', kick)
REEL_ = but(STOOP, pitch=28, chest=32, neck=10, head=18, hips=(0,0.2,-0.6), gape=20, axe=(-1.5,-2.2,2.3, -0.1,-0.35,-0.92, 1,0,0), **feet((0.5,-0.4,0),(-0.4,0.3,0)))   # il s'appuie sur sa hache
def whirl(ms, a):
    t, e = a['active'][0]; s0, s1 = t-240, e+240; go = clamp((ms-s0)/(s1-s0)); run = bump(ms, s0-60, s0+120, s1-60, s1+240); wind_ = bump(ms, 0, s0-300, s0-60, s0+120)
    pose = tween([(0,STOOP), (s0-380,side(-1, axe=flat(-122,2.4,1.4))), (s0,side(-1.1, axe=flat(-128,2.3,1.4))), (s0+140,side(-0.4, axe=flat(-88,1.3,1.8))), (s1-60,side(-0.4, axe=flat(-85,1.3,1.8))), (s1+380,REEL_), (a['end']-400,REEL_), (a['end'],STOOP)], ms)
    return add(pose, dict(root=-26*wind_+360*go if ms < s1 else 0, gape=24*run, foot_L=(0,0,0.45*max(0,wave(ms,260))*run), foot_R=(0,0,0.45*max(0,wave(ms,260,0.5))*run)))
b.play('tournoiement', whirl)
def gyre(ms, a):  # trois tours en avançant ; puis la tête lui tourne
    hits = [(x+y)/2 for x, y in a['active']]; lap = hits[1]-hits[0]; s0 = hits[0]-0.5*lap; s1 = s0+3*lap; go = (ms-s0)/lap; end = a['end']
    run = bump(ms, s0-60, s0+120, s1-80, s1+200); wind_ = bump(ms, 0, 500, s0-60, s0+120); dizzy = bump(ms, s1+150, s1+450, end-600, end)
    pose = tween([(0,STOOP), (430,side(-1.1, axe=flat(-125,3.0,1.4), pitch=2, chest=4)), (s0,side(-1.2, axe=flat(-132,2.9,1.4), pitch=2, chest=4)), (s0+150,side(-0.4, axe=flat(-88,1.35,1.9))), (s1-60,side(-0.4, axe=flat(-85,1.35,1.9))), (s1+420,REEL_), (end-600,REEL_), (end,STOOP)], ms)
    return add(pose, dict(root=-34*wind_+360*go if s0 <= ms < s1 else -34*wind_ if ms < s0 else 0, gape=26*run, hips=(0.4*wave(ms,1200)*dizzy, 0.15*wave(ms,1200,0.25)*dizzy, 0), roll=7*wave(ms,1200,0.1)*dizzy, neck_yaw=16*wave(ms,900)*dizzy, head_roll=14*wave(ms,900,0.25)*dizzy,
        foot_L=(0,0,0.45*max(0,wave(ms,240))*run), foot_R=(0,0,0.45*max(0,wave(ms,240,0.5))*run)))
b.play('tourbillon', gyre)
RAM = but(STOOP, pitch=34, chest=30, neck=20, head=34, hips=(0,0.1,-0.35), tail=30, fist=(1.7,-0.9,1.5), axe=(-2.15,-0.3,1.9, -0.3,0.94,-0.1, 0.85,0.3,0.4), **feet((0.2,0,0),(-0.2,0,0)))
def bull(ms, a):  # cornes basses, puis plié en deux, à bout de souffle
    r = a['rush']; t0, t1 = r['from'], r['to']; end = a['end']; done = bump(ms, t1+400, t1+650, end-500, end-100); pant = wave(ms, 430)*done
    return add(tween([(0,STOOP), (t0*0.5,but(RAM, hips=(0,0.6,-0.45))), (t0-50,but(RAM, hips=(0,0.75,-0.5))), (t0+80,RAM), (t1+80,RAM), (t1+500,REEL_), (end-600,REEL_), (end,STOOP)], ms), dict(chest=4*pant, hips=(0,0,0.07*pant), gape=14*pant, head_yaw=6*wave(ms,300)*bump(ms,0,200,t0-150,t0)))
b.charge('charge', stoop=0, gallop=1.05, beat=300, extra=bull)
def jammed(ms, a):  # les cornes dans le mur : il pousse des quatre fers, s'arrache enfin
    IN = but(RAM, pitch=38, chest=32, neck=16, head=30, hips=(0,-0.35,-0.45), fist=(1.7,-2.5,1.4), axe=(-2.0,-1.0,0.8, -0.5,0.85,-0.12, 0.85,0.5,0.1), **feet((0.4,-0.2,0),(-0.4,0.7,0))); OUT = but(HIT, neck_yaw=0, hips=(0,1.0,-0.2))
    pull = tug(ms, 650, 1150, 1650, 2050, 2350); shock = bump(ms, 0, 60, 90, 420)
    return add(tween([(0,RAM), (70,IN), (2600,IN), (2780,OUT), (2980,OUT), (3300,STOOP), (a['end'],STOOP)], ms), dict(hips=(0,0.3*pull-0.3*shock,0.12*pull), chest=-7*pull+10*shock, roll=5*wave(ms,380)*pull, tail=30*pull, tail_yaw=30*wave(ms,500)*bump(ms,200,400,2400,2600), foot_R=(0,0.4*wave(ms,250)*pull,0.25*pull)))
b.play('coince', jammed)
def drop(ms, a):  # la hache levée, il retombe en fendant le sol
    t0, t1 = a['flight']['from'], a['flight']['to']; air = bump(ms, t0, t0+260, t1-120, t1)
    return add(tween([(0,STOOP), (t0*0.7,but(STOOP, pitch=32, hips=(0,0.4,-0.6))), (t0,but(STOOP, pitch=32, hips=(0,0.4,-0.6))), (t0+320,UP), (t1-200,UP), (t1-75,OVER), (t1+25,STUCK), (t1+750,STUCK), (t1+1150,but(STUCK, axe=(-0.9,-2.3,1.9, -0.6,-0.75,0.1, 0.75,-0.6,0.1), hold=0.4)), (a['end'],STOOP)], ms), dict(foot_L=(0,-0.4*air,0.6*air), foot_R=(0,0.2*air,0.8*air)), times(dict(pitch=-7, chest=-8, neck=16, head=-6), track([(t1-40,0),(t1+60,1),(t1+420,0.85),(a['end'],0)], ms)))
b.leap('bond', height=4.5, crouch=0.15, tuck=0, nose=0, extra=drop)
def scoop(ms, a):  # le fer racle le sol de l'arrière vers l'avant et soulève les pierres
    t = a['shoots']['volleys'][0]['at']
    BACK = but(STOOP, pitch=16, chest=20, twist=-34, neck_yaw=22, hips=(0,0.7,-0.35), axe=(-2.2,0.5,2.2, -0.35,0.9,0.25, 0,-0.3,0.95)); LOW = but(STOOP, pitch=32, chest=34, twist=0, hips=(0,-0.2,-0.5), gape=26, axe=(-1.9,-1.6,1.6, -0.1,-0.55,-0.8, 0,-0.8,0.55)); HIGH = but(STOOP, pitch=4, chest=4, twist=26, neck_yaw=-14, hips=(0,-0.5,-0.05), gape=34, axe=(-1.5,-2.5,3.5, 0.05,-0.6,0.8, 0,0.8,0.6), **feet((0.3,-0.9,0)))
    return tween([(0,STOOP), (t*0.5,BACK), (t-190,BACK), (t-40,LOW), (t+90,HIGH), (t+350,HIGH), (t+900,STOOP), (a['end'],STOOP)], ms)
b.play('gerbe', scoop)
def hop(ms, a):  # un bond en arrière, et il est déjà ramassé pour repartir
    f, t = a['leap']['from'], a['leap']['to']; air = bump(ms, f, f+90, t-90, t); LOW = but(STOOP, pitch=36, hips=(0,-0.2,-0.6))
    return add(tween([(0,STOOP), (f-20,LOW), (f+100,but(STOOP, pitch=12, chest=20, fist=(1.7,-1.6,1.3))), (t-60,but(STOOP, pitch=12, chest=20, fist=(1.7,-1.6,1.3))), (t+60,but(STOOP, pitch=34, hips=(0,0.7,-0.6))), (a['end'],STOOP)], ms), dict(up=0.8*math.sin(math.pi*clamp((ms-f)/(t-f))), foot_L=(0,-0.5*air,0.3*air), foot_R=(0,-0.4*air,0.4*air)))
b.play('recul', hop)
b.rig.show('idle', 0); print('repos : tête', b.rig.where('head'), b.rig.where('head', True))
b.finish(('head','fer_2','fer_3','foot_L'))
