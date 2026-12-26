# La monture : un cheval de bataille trapu, crins épais, chanfrein blanc, selle de cuir et tapis rouge à bord doré.
# python tools/blender/cheval.py [sortie.glb]. Sa robe est la matière « robe », ses crins « crin » : pour une autre robe, il suffit de les recolorer.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bete
bete.sheet_of = lambda name: {'attacks': [], 'walkSpeed': 6}  # pas une fiche de monstre
from bete import *

COAT, MANE, NOSE, BLAZE = mat('robe', (122,72,40)), mat('crin', (44,32,30)), mat('naseau', (70,48,44)), mat('liste', (236,226,208))
HOOF, EYE, HIDE, CLOTH, GOLD, IRON = mat('sabot', (58,50,46)), mat('oeil', (22,16,14)), mat('cuir', (92,52,28)), mat('tapis', (158,34,34)), mat('or', (226,176,74)), mat('fer', (150,150,160))

BODY = [(0,0.82,1.42), (0,0.3,1.38), (0,-0.4,1.4), (0,-0.68,1.52)]
NECK = [(0,-0.68,1.52), (0,-0.95,1.86), (0,-1.12,2.16)]
TAIL = [(0,0.98,1.5), (0,1.2,1.32), (0,1.32,0.95), (0,1.34,0.55)]
HEAD = at(NECK[-1], 38)
LEGS = {}
trunk = ['hips','spine','chest']
follow(trunk)
flesh('tronc', [[((0,0.8,1.4),(0.33,0.36,0.36)), ((0,0.25,1.33),(0.35,0.4,0.37)), ((0,-0.35,1.35),(0.34,0.4,0.42)), ((0,-0.62,1.4),(0.27,0.24,0.34))]], COAT, 0.05, 900, rough=0.006)
follow(['chest','neck1','neck2'])
flesh('cou', [[((0,-0.55,1.5),(0.2,0.3,0.34)), ((0,-0.92,1.86),(0.145,0.2,0.25)), ((0,-1.1,2.14),(0.12,0.15,0.17))]], COAT, 0.04, 420, rough=0.004)
# crinière : des mèches plates couchées d'un côté
for i in range(9):
    t = i/8; p = curve([(0,-0.52,1.86), (0,-0.76,2.1), (0,-1.0,2.38)], t)
    spike(p, p + V((0.2, 0.16, -0.34)), 0.13, MANE, 4, (0.09,0.05,0.08), 4, 0.4, (0,1,0.6)); spike(p + V((0,0,-0.02)), p + V((-0.05,0.17,0.03)), 0.09, MANE, 4, (0,0,0.05), 3, 0.5, (0,1,1))
tails = ['tail1','tail2','tail3']; follow(tails)
flesh('queue', [[((0,0.98,1.52),0.08), ((0,1.2,1.34),0.12), ((0,1.32,0.95),(0.14,0.13,0.2)), ((0,1.34,0.55),(0.07,0.07,0.12))]], MANE, 0.04, 220, rough=0.03)

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x, y, z: (s*x, y, z)
    h = LEGS[f'hand_{n}'] = [P(0.2,-0.45,1.18), P(0.2,-0.52,0.68), P(0.2,-0.47,0.2), P(0.2,-0.55,0.05)]
    f = LEGS[f'foot_{n}'] = [P(0.2,0.66,1.22), P(0.22,0.95,0.68), P(0.22,0.82,0.2), P(0.22,0.74,0.05)]
    follow(['chest', f'hand_{n}1', f'hand_{n}2'])
    flesh('epaule', [[(P(0.2,-0.45,1.3),(0.13,0.22,0.24)), (P(0.2,-0.48,0.98),(0.11,0.13,0.16)), (h[1],0.082), (P(0.2,-0.5,0.45),0.056), (h[2],0.066)]], COAT, 0.035, 320, rough=0.003)
    follow(['hips', f'foot_{n}1', f'foot_{n}2'])
    flesh('cuisse', [[(P(0.2,0.66,1.3),(0.16,0.28,0.26)), (P(0.21,0.76,0.98),(0.13,0.19,0.18)), (f[1],0.088), (P(0.22,0.88,0.44),0.06), (f[2],0.07)]], COAT, 0.035, 340, rough=0.003)
    for name, q in ((f'hand_{n}', h), (f'foot_{n}', f)):
        a = V(q[2]); toe = V(q[3])
        follow([f'{name}2']); tube('balzane', [a+V((0,0,0.12)), a+V((0,0,-0.02))], [0.075,0.1], BLAZE, BLAZE, 0.09, 0.1, 8)  # fanons blancs
        follow([name]); tube('sabot', [(a.x, a.y-0.01, 0.17), (a.x, a.y-0.05, 0.0)], [0.078,0.115], HOOF, HOOF, 0.2, 0.02, 8)

follow(['head'])
with place(HEAD):
    flesh('tete', [[((0,0.06,0.02),(0.13,0.16,0.18)), ((0,-0.16,0.0),(0.125,0.16,0.15)), ((0,-0.42,-0.01),(0.085,0.14,0.095)), ((0,-0.58,-0.02),(0.085,0.08,0.085))]], COAT, 0.03, 460, rough=0.002)
    flesh('naseaux', [[((0,-0.6,-0.03),(0.088,0.085,0.085))]], NOSE, 0.03, 120, rough=0)
    spike((0,-0.02,0.185), (0,-0.56,0.075), 0.062, BLAZE, 4, (0,0,0.012), 5, 0.4, (1,0,0))
    for s in (-1,1):
        ball((s*0.115,-0.12,0.07), 0.034, EYE)
        spike((s*0.075,0.07,0.15), (s*0.11,0.05,0.4), 0.062, COAT, 5, (s*0.03,0,0), 4, 0.6)
        spike((s*0.05,-0.66,-0.0), (s*0.055,-0.7,0.02), 0.02, EYE, 4)
        tube('montant', [(s*0.135,-0.02,0.12), (s*0.142,-0.1,-0.02), (s*0.108,-0.42,-0.02)], [0.018,0.018,0.018], HIDE, HIDE, 0.2, 0, 5)
        ball((s*0.108,-0.42,-0.02), 0.032, IRON)
    tube('muserolle', [(0.112,-0.42,-0.02), (0.06,-0.42,0.095), (-0.06,-0.42,0.095), (-0.112,-0.42,-0.02)], [0.018]*4, HIDE, HIDE, 0.12, 0, 5)
    for k in range(3): spike((0.03*(k-1),0.06,0.2), (0.07*(k-1),-0.2,0.16), 0.055, MANE, 4, (0,0,0.07), 4, 0.5)  # toupet
    follow(['jaw']); flesh('ganache', [[((0,-0.12,-0.13),(0.08,0.13,0.07)), ((0,-0.48,-0.1),(0.058,0.1,0.045))]], COAT, 0.03, 120, rough=0)

# --- harnachement : tapis, selle, sangle, étriers, rênes
def drape(y0, y1, low, m, grow, hem=None):
    """Une étoffe posée en travers du dos, de flanc à flanc."""
    bm = bmesh.new(); rows = []
    for i in range(6):
        y = y0+(y1-y0)*i/5; row = []
        for j in range(13):
            a = math.radians(-low+2*low*j/12); row.append(bm.verts.new((math.sin(a)*(0.355+grow), y, 1.35+math.cos(a)*(0.385+grow))))
        rows.append(row)
    for p, q in zip(rows, rows[1:]):
        for j in range(12):
            f = bm.faces.new((p[j], p[j+1], q[j+1], q[j])); f.material_index = 1 if hem and (j in (0,11) or p is rows[0] or q is rows[-1]) else 0
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('tapis', bm, m, *([hem] if hem else [])); s = o.modifiers.new('e','SOLIDIFY'); s.thickness = 0.02; bake(o)
follow(['spine'])
drape(-0.34, 0.5, 104, CLOTH, 0.025, GOLD)
drape(-0.2, 0.32, 66, HIDE, 0.06)
flesh('selle', [[((0,-0.22,1.84),(0.1,0.05,0.09))], [((0,-0.1,1.77),(0.15,0.12,0.05)), ((0,0.16,1.77),(0.18,0.14,0.05))], [((0,0.32,1.85),(0.19,0.05,0.11))]], HIDE, 0.035, 260, rough=0)
for s in (-1,1):
    tube('etriviere', [(s*0.4,-0.02,1.45), (s*0.45,-0.04,1.02)], [0.02,0.02], HIDE, HIDE, 0.3, 0, 5)
    tube('etrier', [(s*0.45,-0.1,0.92), (s*0.45,-0.07,1.03), (s*0.45,0.0,1.03), (s*0.45,0.03,0.92), (s*0.45,-0.1,0.92)], [0.018]*5, IRON, IRON, 0.12, 0, 5)
follow(['chest','neck1','neck2'])
for s in (-1,1): tube('poitrail', [(0,-0.86,1.42), (s*0.2,-0.74,1.45), (s*0.36,-0.34,1.5)], [0.026]*3, HIDE, HIDE, 0.16, 0, 5)
ball((0,-0.88,1.42), 0.05, GOLD)

gait = {'foot_L': 0.0, 'hand_R': 0.0, 'foot_R': 0.5, 'hand_L': 0.5}
b = Beast('cheval', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-0.66,-0.02))), (HEAD@V((0,-0.02,-0.08)), HEAD@V((0,-0.52,-0.12))), TAIL, LEGS, low=0.5, gait=gait)

def step(ms, period, shift, reach, lift, stance, back=0.0, curl=40):
    """Un sabot : posé il recule à vitesse constante, levé il revient devant en se repliant."""
    u = (ms/period + shift) % 1
    if u < stance: return (0, back + reach*(2*u/stance-1), 0)
    k = (u-stance)/(1-stance); e = k*k*(3-2*k); h = math.sin(math.pi*k); return (0, back + reach*(1-2*e), lift*h, curl*h)
def idle(ms):
    k = wave(ms, 3000); paw = bump(ms, 1900, 2100, 2250, 2450)
    return dict(hips=(0,0,-0.012+0.012*k), neck=2.5*k - 10*bump(ms, 700, 1100, 1500, 1800), neck_yaw=7*wave(ms,3000,0.3), head=2*k, tail_yaw=16*wave(ms,1000), whip=6*wave(ms,1000,0.2), hand_R=(0,-0.1*paw,0.16*paw,30*paw))
def trot(ms):
    W = 560; w = wave(ms, W/2, 0.1)
    return add(dict(hips=(0,0,0.02+0.05*w), pitch=1.2*w, neck=4-3*w, head=2*w, roll=1.5*wave(ms,W), tail=26, tail_yaw=8*wave(ms,W), whip=6*wave(ms,W,0.2)),
        {n: step(ms, W, s, 0.42, 0.3, 0.45, -0.04) for n, s in gait.items()})
def gallop(ms):
    W = 460; w = wave(ms, W, 0.05); air = max(0, wave(ms, W, 0.62))
    order = {'foot_L': 0.0, 'foot_R': 0.12, 'hand_L': 0.4, 'hand_R': 0.52}
    return add(dict(hips=(0,0,-0.03+0.1*air), pitch=6*w, chest=-3*w, neck=-20-8*w, head=-14+4*w, gape=4, tail=52+8*w, tail_yaw=6*wave(ms,W), whip=5*wave(ms,W,0.3)),
        {n: step(ms, W, s, 0.72 if n[0] == 'f' else 0.68, 0.42, 0.34, -0.12 if n[0] == 'h' else -0.18, 55) for n, s in order.items()})
b.clip('idle', 3000, idle, 4); b.clip('trot', 560, trot); b.clip('gallop', 460, gallop)
b.rig.export(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'client/src/maquette3d/assets/cheval.glb'))
