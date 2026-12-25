# Le chasseur aux lames jumelles : silhouette fine, capuche à longues oreilles, masque et queue de renard.
# Usage : python tools/blender/lames.py client/src/maquette3d/assets/lames.glb     (temps des clips : voir hero.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

COAT, LINING, LEATHER, DARK = mat('manteau', (132,178,66)), mat('doublure', (70,104,48)), mat('cuir', (92,62,52)), mat('sombre', (52,46,58))
MASK, FUR, TIP, COPPER = mat('masque', (244,232,208)), mat('fourrure', (238,140,58)), mat('bout', (250,240,222)), mat('cuivre', (206,120,66))
STEEL, EDGE, EYES, RUNE = mat('acier', (150,164,160)), mat('fil', (236,246,232)), mat('yeux', (30,150,60), 1), mat('rune', (170,255,110), 1)

BONES, IK = skeleton()
# les trois os d'écharpe deviennent une queue de renard, accrochée au bassin
BONES |= {'scarf1': ((0,0.14,1.06), (0,0.38,0.92), 'hips'), 'scarf2': ((0,0.38,0.92), (0,0.64,0.94), 'scarf1'), 'scarf3': ((0,0.64,0.94), (0,0.88,1.1), 'scarf2')}
STOW_R, STOW_L = blade((-0.3,0.2,1.2), 90, 38, 180), blade((0.3,0.27,1.2), -90, 38, 180)  # croisées dans le dos, poignées aux hanches

follow(['hips','spine','chest'])
F('torse', [[((0,0.02,1.02),(0.18,0.14,0.11)), ((0,0.01,1.24),(0.155,0.125,0.14)), ((0,0,1.5),(0.23,0.16,0.15)), ((0,0,1.63),(0.23,0.14,0.09))]], COAT, tris=600)
follow(['hips']); tube('ceinture', [(0,0.02,1.07),(0,0.02,1.16)], [0.2,0.19], COPPER, LEATHER, 0.11, 0.05, 10, 1.0)
follow(['spine','chest']); tube('sangle', [(-0.2,-0.08,1.62), (0,-0.19,1.4), (0.17,-0.1,1.18)], [0.045]*3, LEATHER, LEATHER, 0.12, 0.05, 6)
for s, n in ((1,'L'), (-1,'R')):
    flap(s*0.1, s*0.24, -0.14, -0.05, 0.74, COAT, ['hips', f'thigh_{n}']); flap(s*0.02, s*0.23, 0.16, 0.14, 0.6, LINING, ['hips', f'thigh_{n}'])
    follow(['hips', f'thigh_{n}', f'shin_{n}'])
    F('jambe', [[((s*0.13,0.02,1.0),0.115), ((s*0.18,-0.05,0.56),0.078), ((s*0.2,0.04,0.2),0.06)]], DARK, tris=260)
    follow([f'shin_{n}']); tube('bande', [(s*0.19,-0.03,0.46), (s*0.2,0.03,0.28), (s*0.2,0.05,0.1)], [0.095,0.09,0.08], MASK, LEATHER, 0.09, 0.08, 8)
    follow([f'foot_{n}']); F('pied', [[((s*0.2,0.06,0.07),(0.075,0.09,0.07)), ((s*0.215,-0.17,0.05),(0.075,0.13,0.05))]], LEATHER, tris=140)
    follow(['chest', f'upperarm_{n}', f'forearm_{n}'])
    F('manche', [[((s*0.25,0,1.62),0.095), ((s*0.5,0.07,1.32),0.07), ((s*0.55,-0.02,1.14),0.06)]], DARK, tris=280)
    follow([f'forearm_{n}']); tube('bracelet', [(s*0.52,0.03,1.24), (s*0.55,-0.02,1.12), (s*0.58,-0.08,1.0)], [0.1,0.088,0.075], COPPER, LEATHER, 0.1, 0.1, 8)
    follow([f'hand_{n}']); F('main', [[((s*0.585,-0.09,0.97),0.075), ((s*0.595,-0.12,0.9),0.07)]], LEATHER, tris=120)
# courte cape à pointes sur les épaules
follow(['chest'])
for k in range(12):
    a = 2*math.pi*k/12; d = V((math.sin(a), -math.cos(a)*0.8, 0)); spike(V((0,0.02,1.78)) + d*0.1, V((0,0.03,1.44 - 0.07*(k % 2))) + d*0.4, 0.13, COAT if k % 2 else LINING, 5, d*0.12, 5, 0.45, V((d.y,-d.x,0)))
# tête : capuche, oreilles, masque de renard
follow(['head'])
F('capuche', [[((0,0.03,2.08),(0.19,0.2,0.21)), ((0,0.09,1.93),(0.16,0.16,0.12))], [((0,0.12,2.18),0.12), ((0,0.3,2.12),0.05)]], COAT, 0.03, 520)
F('masque', [[((0,-0.12,2.08),(0.145,0.1,0.13)), ((0,-0.22,2.0),(0.07,0.09,0.06)), ((0,-0.32,1.965),(0.035,0.05,0.035))]], MASK, 0.022, 420)
ball((0,-0.375,1.97), 0.026, DARK)
for s in (-1, 1):
    spike((s*0.03,-0.222,2.085), (s*0.15,-0.185,2.165), 0.05, EYES, 4, thin=0.8, wide=(0,0,1))
    spike((s*0.1,0.02,2.22), (s*0.27,0.14,2.68), 0.1, COAT, 6, (s*0.03,-0.03,0.05), 6, 0.55, (1,0,0)); spike((s*0.105,-0.015,2.26), (s*0.25,0.1,2.58), 0.06, FUR, 5, (s*0.03,-0.03,0.05), 5, 0.4, (1,0,0))
    spike((s*0.1,-0.15,2.0), (s*0.17,-0.09,1.9), 0.035, FUR, 4)
# queue touffue
follow(['scarf1','scarf2','scarf3'])
F('queue', [[((0,0.16,1.05),0.06), ((0,0.38,0.92),0.125), ((0,0.64,0.94),0.15), ((0,0.8,1.04),0.12)]], FUR, 0.035, 420)
follow(['scarf3']); F('bout', [[((0,0.8,1.05),0.125), ((0,0.92,1.14),0.08), ((0,0.99,1.22),0.03)]], TIP, 0.03, 200)
# lames courbes en croissant, à un tranchant
for n, stow in (('R', STOW_R), ('L', STOW_L)):
    follow([f'blade_{n}'])
    plate('lame', [(0.14,0.09,1), (0.4,0.14,1), (0.7,0.17,1), (0.95,0.12,1), (1.2,-0.05,1), (0.98,-0.05,0), (0.7,0.0,0), (0.4,-0.03,0), (0.14,-0.07,0)], 0.11, STEEL, EDGE, stow, 0.07)
    with place(stow):
        for y in (0.3, 0.5, 0.7): spike((0,y,0.02), (0,y+0.15,0.05), 0.045, RUNE, 4, thin=1.7, wide=(0,0,1))
        spike((0,0.12,0), (0,0.1,0.2), 0.05, COPPER, 5); spike((0,0.12,0), (0,0.1,-0.17), 0.05, COPPER, 5)
        tube('poignee', [(0,-0.13,0), (0,0.12,0)], [0.034,0.036], LEATHER, LEATHER, 0.09, 0.08, 6); ball((0,-0.15,0), 0.05, COPPER)

READY = dict(gripR=(-0.34,-0.32,-0.46), azR=26, elR=16, edgeR=0, gripL=(0.36,-0.24,-0.42), azL=-34, elL=24, edgeL=0)
hero = Hero(BONES, IK, {'blade_R': ('R', STOW_R, {'R': 0}), 'blade_L': ('L', STOW_L, {'L': 0})}, **READY)
pose, clip, keyed = hero.pose, hero.clip, hero.keyed
hero.travel(); hero.spells()
LOW = dict(hips=(0,0.02,-0.16), chest=16, twist=-10, foot_L=(0.08,-0.24,0), foot_R=(-0.08,0.24,0), heel_R=16)
clip('guard', 1500, lambda t: pose(t, **LOW | dict(hips=(0,0.02,-0.16+0.02*wave(t,1500)), elR=16+4*wave(t,1500), elL=24-4*wave(t,1500)), flow=6, wind=9), 4)
clip('carry', 520, lambda t: hero.run(t, 520, 0.48, 0.28, 24, 10, gripR=(-0.42,0.0,-0.44), azR=-150, elR=-4, gripL=(0.42,0.0,-0.44), azL=150, elL=-4, flow=30, wind=12))  # lames en arrière
keyed('sheathe', 250, [(0, READY | dict(chest=14)), (110, dict(gripR=(-0.4,0,-0.5), gripL=(0.4,0,-0.5), elR=60, elL=60)), (200, dict(heldR=0, heldL=0)), (250, dict(grab_R=0, grab_L=0, chest=4))], wind=6)
OUT = dict(gripR=(-0.34,-0.2,-0.42), azR=-90, elR=0, gripL=(0.34,-0.2,-0.42), azL=90, elL=0)
hero.rolls(400, OUT); hero.falls({}, (READY, dict(azR=-60, azL=60), READY))

# --- coups : le corps entier tourne avec la lame, l'autre lame prépare déjà la suite
BACK_R = dict(gripR=(-0.46,0.06,-0.04), azR=-140, elR=28, edgeR=80); END_R = dict(gripR=(0.18,-0.42,-0.3), azR=88, elR=-10, edgeR=80)
WIND = BACK_R | dict(gripL=(0.36,-0.26,-0.36), azL=-20, elL=20, edgeL=0, twist=-46, yaw=-16, chest=8, hips=(-0.04,0.1,-0.18), foot_L=(0.06,-0.28,0), foot_R=(-0.1,0.28,0), heel_R=0)
SLASH = END_R | dict(gripL=(0.46,0.02,-0.1), azL=136, elL=24, edgeL=-80, twist=42, yaw=14, chest=20, hips=(0.03,-0.14,-0.22), foot_L=(0.08,-0.42,0), foot_R=(-0.08,0.34,0), heel_R=32)
MID = dict(gripR=(-0.14,-0.54,-0.12), azR=-10, elR=8)
def slash(a, b, m): return [(0, b | dict()), (330, a), (500, {}), (610, m), (700, b), (750, {}), (950, dict(hips=(0,-0.1,-0.2))), (1500, READY | LOW | dict(yaw=0))]
first = slash(WIND, SLASH, MID); first[0] = (0, READY | LOW | dict(yaw=0))
keyed('cut1', 1500, first, flow=20, wind=16)
WIND2 = mirror(WIND); SLASH2 = mirror(SLASH)
keyed('cut2', 1500, [(0, SLASH), (330, WIND2), (500, {}), (610, mirror(MID)), (700, SLASH2), (750, {}), (950, {}), (1500, READY | LOW | dict(yaw=0, heel_L=0))], flow=20, wind=16)
WIDE = dict(gripR=(-0.52,0.0,0.0), azR=-112, elR=20, edgeR=80, gripL=(0.52,0.0,0.0), azL=112, elL=20, edgeL=-80, twist=0, yaw=0, chest=-12, hips=(0,0.12,-0.14), foot_L=(0.1,-0.3,0), foot_R=(-0.1,0.3,0), heel_L=0, heel_R=0)
CROSS = dict(gripR=(0.02,-0.52,-0.3), azR=52, elR=-6, gripL=(-0.02,-0.48,-0.22), azL=-52, elL=-6, chest=28, hips=(0,-0.16,-0.24), foot_L=(0.1,-0.5,0), heel_R=30)
HIGH = dict(gripR=(-0.2,-0.12,0.34), azR=-14, elR=128, edgeR=0, gripL=(0.2,-0.12,0.34), azL=14, elL=128, edgeL=0, chest=-18, hips=(0,0,-0.04), heel_R=20)
FALL = dict(gripR=(-0.14,-0.5,-0.42), azR=6, elR=-26, gripL=(0.14,-0.5,-0.42), azL=-6, elL=-26, chest=42, hips=(0,-0.2,-0.34), heel_R=38, head=-12)
keyed('cut3', 2250, [(0, SLASH2), (380, WIDE), (500, {}), (700, CROSS), (750, {}), (1130, HIGH), (1250, {}), (1430, FALL), (1500, {}), (1750, {}), (2250, READY | LOW | dict(yaw=0, head=0))], flow=20, wind=16)
AIR = dict(root=(0,0,0.42), foot_L=(0.04,-0.1,0.3), foot_R=(-0.06,0.4,0.24), heel_R=50, heel_L=10)
keyed('leap', 2250, [(0, READY | LOW), (330, mirror(WIND) | dict(hips=(0,0.14,-0.4), chest=34, twist=30, azR=-100, azL=130)), (500, {}), (610, AIR | dict(gripR=(-0.2,-0.52,-0.1), azR=-10, elR=0, gripL=(0.34,-0.2,-0.1), hips=(0,0,-0.1), chest=30, twist=10)), (750, dict(azR=70, gripR=(0.16,-0.44,-0.2), twist=36, root=(0,0,0.5))),
    (1100, HIGH | dict(root=(0,0,0.56), twist=0, foot_L=(0.06,-0.2,0.34), foot_R=(-0.06,0.2,0.3))), (1250, {}), (1430, FALL | dict(root=(0,0,0), foot_L=(0.1,-0.5,0), foot_R=(-0.1,0.4,0), heel_L=0)), (1500, {}), (1750, {}), (2250, READY | LOW | dict(yaw=0, head=0))], flow=46, wind=16)
# danse : il tourne sur lui-même, une lame puis l'autre, et finit en tombant des deux
spins = [(0, READY | LOW | dict(spin=0, yaw=0)), (360, WIND | dict(yaw=0, spin=-30)), (500, {})]
for i in range(5):
    a = 500 + 750*i; side = SLASH if i % 2 == 0 else SLASH2; turn_to = 360*(i+1)/2.5
    spins += [(a+230, side | dict(yaw=0, spin=turn_to - 50, foot_L=(0.06,-0.3,0), foot_R=(-0.06,0.3,0), heel_L=20, heel_R=20, hips=(0,-0.04,-0.2 if i % 2 else -0.08))), (a+250, {})]
    if i < 4: spins += [(a+740, (mirror(WIND) if i % 2 == 0 else WIND) | dict(yaw=0, spin=turn_to, hips=(0,0,-0.12)))]
spins += [(4050, HIGH | dict(spin=720, twist=0, root=(0,0,0.34), foot_L=(0.06,-0.1,0.26), foot_R=(-0.06,0.2,0.2))), (4250, {}), (4430, FALL | dict(root=(0,0,0), foot_L=(0.1,-0.5,0), foot_R=(-0.1,0.4,0), heel_L=0)), (4500, {}), (4800, {}), (5250, READY | LOW | dict(yaw=0, head=0, spin=720))]
keyed('dance', 5250, spins, flow=40, wind=16)
hero.export(sys.argv[1])
