# Lames jumelles : carré court à mèche claire, veste olive, grosses manchettes de cuir, foulard sarcelle, lames de bronze à anneau.
# Usage : python tools/blender/lames.py client/src/maquette3d/assets/lames.glb     (temps des clips : voir hero.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

COAT, VEST, LEATHER, DARK = mat('manches', (74,58,72)), mat('veste', (88,108,70)), mat('cuir', (150,84,46)), mat('sombre', (44,40,58))
SKIN, SCARF, COPPER = mat('peau', (240,196,164)), mat('foulard', (40,190,164)), mat('cuivre', (224,146,66))
HAIR, STREAK, PALE = mat('cheveux', (112,58,42)), mat('meche', (236,196,150)), mat('gant', (226,214,204))
STEEL, EDGE, EYES, RUNE = mat('acier', (208,150,96)), mat('fil', (250,236,206)), mat('yeux', (150,44,38)), mat('rune', (110,255,190), 1)

BONES, IK = skeleton()
STOW_R, STOW_L = blade((-0.3,0.25,1.2), 90, 46, 180), blade((0.3,0.32,1.2), -90, 46, 180)  # croisées dans le dos, poignées aux hanches

body(COAT, VEST, LEATHER, DARK, COPPER, coat=False)
follow(['spine','chest'])  # veste courte sans manches, passepoil de cuivre
F('veste', [[((0,0.01,1.27),(0.222,0.18,0.12)), ((0,0,1.48),(0.3,0.205,0.15)), ((0,0,1.64),(0.262,0.172,0.09))]], VEST, tris=460)
tube('sangle', [(-0.24,-0.12,1.66), (0,-0.235,1.42), (0.21,-0.14,1.18)], [0.045]*3, LEATHER, LEATHER, 0.12, 0.05, 6)
ring((0,-0.232,1.44), (0,1,0.1), 0.05, 0.018, COPPER, 8)
follow(['hips'])  # short, pans de cuir, sacoches
F('short', [[((-0.13,0.01,0.98),(0.15,0.17,0.13)), ((0.13,0.01,0.98),(0.15,0.17,0.13))]], VEST, tris=220)
for s, n in ((1,'L'), (-1,'R')):
    follow(['hips', f'thigh_{n}'])
    block((s*0.27,0.0,0.94), (0.08,0.2,0.24), LEATHER, tilt(roll=-s*12)); block((s*0.315,-0.01,0.95), (0.03,0.12,0.07), COPPER, tilt(roll=-s*12))
    flap(s*0.02, s*0.24, 0.2, 0.2, 0.6, SCARF, ['hips', f'thigh_{n}'])
    follow([f'thigh_{n}']); ring((s*0.17,-0.03,0.72), (0,0.1,1), 0.108, 0.022, LEATHER, 9)
    follow([f'shin_{n}'])
    for z in (0.2, 0.34): ring((s*0.2,0.02,z), (0,0,1), 0.118, 0.02, COPPER, 9)
    follow([f'upperarm_{n}']); F('epaule', [[((s*0.34,0,1.68),(0.15,0.17,0.1))]], LEATHER, 0.03, 160); ring((s*0.44,0.045,1.42), (s*0.2,0.07,-0.3), 0.1, 0.026, COPPER, 9)
    # énorme manchette de cuir, cerclée de cuivre ; gants clairs
    follow([f'forearm_{n}']); axis = (s*0.065,-0.12,-0.25)
    tube('manchette', [(s*0.515,0.04,1.25), (s*0.55,-0.02,1.12), (s*0.575,-0.07,1.02)], [0.125,0.155,0.165], LEATHER, LEATHER, 0.12, 0.08, 9)
    ring((s*0.578,-0.075,1.01), axis, 0.16, 0.028, COPPER, 10); ring((s*0.535,0.0,1.17), axis, 0.15, 0.02, COPPER, 10)
    follow([f'hand_{n}']); F('gant', [[((s*0.587,-0.095,0.95),0.092), ((s*0.597,-0.125,0.88),0.084)]], PALE, tris=140)
scarf(SCARF)
# carré court, une mèche claire sur le côté, barrette
face(SKIN, EYES)
F('cheveux', [[((0,0.02,2.19),(0.2,0.205,0.13)), ((0,0.08,2.06),(0.195,0.155,0.17)), ((0,0.09,1.95),(0.18,0.13,0.09))]], HAIR, 0.028, 420)
locks([((x,-0.14,2.27), (x*1.2+0.02,-0.23,z), 0.07, (0,-0.05,0.03)) for x, z in ((-0.14,2.05), (-0.07,2.11), (0,2.13), (0.06,2.1))]
    + [((-0.17,-0.05,2.17), (-0.2,-0.12,1.86), 0.065, (-0.03,0,0)), ((-0.17,0.08,2.0), (-0.24,0.06,1.82), 0.06, (0,0,0)), ((0,0.2,2.02), (0,0.28,1.84), 0.08, (0,0,0))], HAIR)
locks([((0.12,-0.13,2.27), (0.17,-0.22,2.02), 0.075, (0,-0.05,0.03)), ((0.17,-0.06,2.18), (0.2,-0.14,1.8), 0.075, (0.04,0,0)), ((0.17,0.08,2.06), (0.25,0.06,1.82), 0.065, (0,0,0))], STREAK)
spike((-0.165,-0.13,2.17), (-0.21,-0.165,2.18), 0.05, PALE, 3)
# lames courbes en croissant, à un tranchant
for n, stow in (('R', STOW_R), ('L', STOW_L)):
    follow([f'blade_{n}']); big = stow @ grow(0.12, 1.32, 1.5, 1.25)  # pointe à 1,55 m
    plate('lame', [(0.14,0.09,1), (0.4,0.14,1), (0.7,0.17,1), (0.95,0.12,1), (1.2,-0.05,1), (0.98,-0.05,0), (0.7,0.0,0), (0.4,-0.03,0), (0.14,-0.07,0)], 0.11, STEEL, EDGE, big, 0.07)
    with place(big):
        for y in (0.3, 0.5, 0.7): spike((0,y,0.02), (0,y+0.15,0.05), 0.045, RUNE, 4, thin=1.7, wide=(0,0,1))
        spike((0,0.13,0), (0,0.26,0.2), 0.055, COPPER, 5, (0,-0.06,0)); spike((0,0.3,-0.03), (0,0.06,-0.2), 0.055, COPPER, 5, (0,0.05,0)); spike((0,0.72,0.0), (0,0.5,-0.13), 0.04, COPPER, 5)
    with place(stow):
        tube('poignee', [(0,-0.13,0), (0,0.12,0)], [0.034,0.036], LEATHER, LEATHER, 0.09, 0.08, 6); ring((0,-0.2,0), (1,0,0), 0.1, 0.026, COPPER, 11)  # grand anneau au bout de la poignée

READY = dict(gripR=(-0.34,-0.32,-0.46), azR=26, elR=16, edgeR=0, gripL=(0.36,-0.24,-0.42), azL=-34, elL=24, edgeL=0)
hero = Hero(BONES, IK, {'blade_R': ('R', STOW_R, {'R': 0}), 'blade_L': ('L', STOW_L, {'L': 0})}, {'blade_R': (1.55, 0.08), 'blade_L': (1.55, 0.08)}, **READY)
pose, clip, keyed = hero.pose, hero.clip, hero.keyed
hero.travel(); hero.carving(); hero.gear(); hero.spells()
LOW = dict(hips=(0,0.04,-0.3), chest=24, head=-10, twist=-18, foot_L=(0.1,-0.36,0), foot_R=(-0.12,0.34,0), heel_R=24)
clip('guard', 1500, lambda t: pose(t, **LOW | dict(hips=(0,0.04,-0.3+0.03*wave(t,750)), elR=16+4*wave(t,1500), elL=24-4*wave(t,1500)), flow=6, wind=9), 4)
clip('carry', 520, lambda t: hero.run(t, 520, 0.68, 0.46, 40, 18, 0.07, gripR=(-0.42,0.0,-0.44), azR=-150, elR=-4, gripL=(0.42,0.0,-0.44), azL=150, elL=-4, flow=30, wind=12))  # lames en arrière
keyed('sheathe', 250, [(0, READY | dict(chest=14)), (110, dict(gripR=(-0.4,0,-0.5), gripL=(0.4,0,-0.5), elR=60, elL=60)), (200, dict(heldR=0, heldL=0)), (250, dict(grab_R=0, grab_L=0, chest=4))], wind=6)
OUT = dict(gripR=(-0.34,-0.2,-0.42), azR=-90, elR=0, gripL=(0.34,-0.2,-0.42), azL=90, elL=0)
hero.rolls(400, OUT); hero.falls({}, (READY, dict(azR=-60, azL=60), READY))

# --- coups : le corps entier tourne avec la lame, un genou qui monte ou une grande fente à chaque pas ; l'autre lame prépare déjà la suite
BACK_R = dict(gripR=(-0.46,0.06,-0.04), azR=-140, elR=28, edgeR=80); END_R = dict(gripR=(0.18,-0.42,-0.3), azR=88, elR=-10, edgeR=80)
WIND = BACK_R | dict(gripL=(0.36,-0.26,-0.36), azL=-20, elL=20, edgeL=0, twist=-68, yaw=-34, roll=0, tip=-8, chest=4, pitch=0, head=0, hips=(-0.08,0.2,-0.24), foot_L=(0.06,-0.26,0.2), foot_R=(-0.12,0.36,0), heel_L=-10, heel_R=0)
SLASH = END_R | dict(gripL=(0.46,0.02,-0.1), azL=136, elL=24, edgeL=-80, twist=62, yaw=36, tip=10, chest=32, pitch=8, head=-12, hips=(0.08,-0.26,-0.4), foot_L=(0.1,-0.68,0), foot_R=(-0.1,0.44,0), heel_L=0, heel_R=54)
MID = dict(gripR=(-0.14,-0.54,-0.12), azR=-10, elR=8)
REST = READY | LOW | dict(yaw=0, heel_L=0, tip=0, pitch=0, head=0)
def slash(a, b, m): return [(0, b | dict()), (330, a), (500, {}), (610, m), (700, b), (750, {}), (870, dict(hips=(b['hips'][0],-0.26,-0.46))), (1040, dict(hips=(0,-0.04,-0.28), pitch=0, chest=20)), (1500, REST)]
first = slash(WIND, SLASH, MID); first[0] = (0, REST)
keyed('cut1', 1500, first, flow=20, wind=16)
WIND2 = mirror(WIND); SLASH2 = mirror(SLASH)
keyed('cut2', 1500, [(0, SLASH), (330, WIND2), (500, {}), (610, mirror(MID)), (700, SLASH2), (750, {}), (870, dict(hips=(-0.08,-0.26,-0.46))), (1040, dict(hips=(0,-0.04,-0.28), pitch=0, chest=20)), (1500, REST)], flow=20, wind=16)
WIDE = dict(gripR=(-0.52,0.0,0.0), azR=-112, elR=20, edgeR=80, gripL=(0.52,0.0,0.0), azL=112, elL=20, edgeL=-80, twist=0, yaw=0, tip=0, pitch=-6, chest=-28, head=10, hips=(0,0.24,-0.2), foot_L=(0.1,-0.34,0.22), foot_R=(-0.12,0.38,0), heel_L=-14, heel_R=0)
CROSS = dict(gripR=(0.02,-0.52,-0.3), azR=52, elR=-6, gripL=(-0.02,-0.48,-0.22), azL=-52, elL=-6, chest=42, pitch=10, head=-14, hips=(0,-0.28,-0.38), foot_L=(0.1,-0.72,0), foot_R=(-0.1,0.42,0), heel_L=0, heel_R=50)
HIGH = dict(gripR=(-0.2,-0.12,0.34), azR=-14, elR=128, edgeR=0, gripL=(0.2,-0.12,0.34), azL=14, elL=128, edgeL=0, chest=-34, pitch=-8, tip=0, twist=0, hips=(0,-0.02,0.04), root=(0,0,0.42), foot_L=(0.08,-0.1,0.36), foot_R=(-0.08,0.36,0.3), heel_L=20, heel_R=56, head=10)
FALL = dict(gripR=(-0.14,-0.22,-0.5), azR=6, elR=-26, gripL=(0.14,-0.22,-0.5), azL=-6, elL=-26, chest=62, pitch=26, hips=(0,-0.18,-0.54), root=(0,0,0), foot_L=(0.12,-0.78,0), foot_R=(-0.12,0.46,0), heel_L=0, heel_R=60, head=-30)
keyed('cut3', 2250, [(0, SLASH2), (380, WIDE), (500, {}), (700, CROSS), (750, {}), (1130, HIGH), (1250, {}), (1430, FALL), (1500, {}), (1590, dict(hips=(0,-0.18,-0.6))), (1780, {}), (2250, REST)], flow=24, wind=16)
AIR = dict(root=(0,0,0.42), foot_L=(0.04,-0.1,0.3), foot_R=(-0.06,0.4,0.24), heel_R=50, heel_L=10)
keyed('leap', 2250, [(0, REST | dict(spin=0)), (330, mirror(WIND) | dict(hips=(0,0.18,-0.58), chest=48, pitch=8, twist=44, yaw=20, azR=-100, azL=130, foot_L=(0.1,0.36,0), foot_R=(-0.1,-0.4,0), heel_L=24, heel_R=0, spin=20)), (500, {}), (610, AIR | dict(gripR=(-0.2,-0.52,-0.1), azR=-10, elR=0, gripL=(0.34,-0.2,-0.1), hips=(0,0,-0.06), yaw=0, chest=26, twist=10, spin=-90)), (750, dict(azR=70, gripR=(0.16,-0.44,-0.2), twist=36, root=(0,0,0.72), spin=-230)),
    (1050, dict(spin=-360)), (1120, HIGH | dict(root=(0,0,0.86), twist=0, foot_L=(0.06,-0.2,0.34), foot_R=(-0.06,0.2,0.3))), (1250, {}), (1430, FALL), (1500, {}), (1590, dict(hips=(0,-0.18,-0.6))), (1780, {}), (2250, REST | dict(spin=-360))], flow=50, wind=16)
# danse : il tourne sur lui-même, une lame puis l'autre, et finit en tombant des deux
spins = [(0, REST | dict(spin=0)), (360, WIND | dict(yaw=0, spin=-30)), (500, {})]
for i in range(5):
    a = 500 + 750*i; side = SLASH if i % 2 == 0 else SLASH2; turn_to = 360*(i+1)/2.5
    spins += [(a+230, side | dict(yaw=0, spin=turn_to - 50, foot_L=(0.1,-0.4,0 if i % 2 else 0.24), foot_R=(-0.1,0.36,0), heel_L=20, heel_R=36, hips=(0,-0.08,-0.44 if i % 2 else -0.06), root=(0,0,0 if i % 2 else 0.12))), (a+250, {})]
    if i < 4: spins += [(a+740, (mirror(WIND) if i % 2 == 0 else WIND) | dict(yaw=0, spin=turn_to, hips=(0,0,-0.12)))]
spins += [(4050, HIGH | dict(spin=720, root=(0,0,0.7))), (4250, {}), (4430, FALL), (4500, {}), (4590, dict(hips=(0,-0.18,-0.6))), (4800, {}), (5250, REST | dict(spin=720))]
keyed('dance', 5250, spins, flow=40, wind=16)
# rupture : bond bas, les deux lames plantées ensemble, puis arrachées vers l'extérieur
FANGS = dict(gripR=(-0.34,0.1,0.18), azR=6, elR=26, edgeR=0, gripL=(0.34,0.1,0.18), azL=-6, elL=26, edgeL=0, twist=0, yaw=0, tip=0, pitch=-6, chest=-22, hips=(0,0.3,-0.4), foot_L=(0.1,-0.34,0.2), foot_R=(-0.12,0.44,0), heel_L=-14, heel_R=0, head=6)
BITE = dict(gripR=(-0.1,-0.4,-0.2), azR=4, elR=-6, gripL=(0.1,-0.4,-0.2), azL=-4, elL=-6, chest=52, pitch=20, hips=(0,-0.32,-0.48), foot_L=(0.1,-0.92,0), foot_R=(-0.12,0.52,0), heel_L=0, heel_R=62, head=-28)
keyed('rupture', 1500, [(0, READY | LOW), (340, FANGS), (500, dict(hips=(0,0.34,-0.46))), (600, BITE), (750, {}), (930, dict(gripR=(-0.52,-0.2,-0.1), azR=-80, gripL=(0.52,-0.2,-0.1), azL=80, chest=-24, pitch=-8, hips=(0,0.1,-0.24), foot_L=(0.1,-0.5,0), heel_L=-10, heel_R=0, head=8)), (1080, {}), (1500, REST)], flow=34, wind=16)
# furie : mêmes gestes, mais les deux lames frappent l'une après l'autre sans jamais revenir en garde
FAST = dict(yaw=0, foot_L=(0.1,-0.5,0), foot_R=(-0.1,0.42,0), heel_L=0, heel_R=40, hips=(0,-0.16,-0.38))
def flurry(sides, last, tail=0.0):
    """Une frappe par entrée de `sides` ('R' ou 'L'), chacune part de là où la précédente s'est arrêtée."""
    A = {'R': (WIND, MID, SLASH), 'L': (WIND2, mirror(MID), SLASH2)}; keys = [(0, REST), (340, A[sides[0]][0] | FAST), (500, {})]
    for i, side in enumerate(sides):
        a = 500 + 750*i; keys += [(a+110, A[side][1]), (a+200, A[side][2] | FAST), (a+250, {})]
        if i + 1 < len(sides): keys += [(a+640, A[sides[i+1]][0] | FAST), (a+740, {})]
    end = 500 + 750*len(sides) - 500
    return keys + [(end+200, {}), (end+750, last)]
keyed('fang1', 2250, flurry('RL', REST), flow=40, wind=16)
keyed('fang2', 2250, flurry('LR', REST), flow=40, wind=16)
# tourbillon : un tour et demi, bras ouverts, puis les deux lames ensemble
twirl = [(0, REST | dict(spin=0)), (340, WIDE | dict(spin=-40, hips=(0,0,-0.3))), (500, {})]
for i, turn_to in enumerate((180, 360)):
    a = 500 + 750*i; twirl += [(a+230, OUT | dict(edgeR=80, edgeL=-80, elR=8, elL=8, chest=14, spin=turn_to - 20, hips=(0,-0.04,-0.28), foot_L=(0.12,-0.24,0), foot_R=(-0.12,0.24,0), heel_L=20, heel_R=20)), (a+250, {}), (a+740, dict(spin=turn_to))]
twirl += [(2000, HIGH | dict(spin=360)), (2180, CROSS | dict(spin=360, root=(0,0,0))), (2250, {}), (2500, {}), (3000, REST | dict(head=0, spin=360))]
keyed('whirl', 3000, twirl, flow=46, wind=16)
# ruée : il file au ras du sol, les lames tournent autour de lui
rush = [(0, REST | dict(spin=0)), (380, WIND | dict(hips=(0,0.16,-0.44), chest=40, yaw=0)), (500, {})]
for i in range(4):
    a = 500 + 750*i; rush += [(a+220, (SLASH if i % 2 == 0 else SLASH2) | dict(yaw=0, chest=44, hips=(0,-0.2,-0.42), foot_L=(0.06,-0.6 if i % 2 == 0 else 0.3,0), foot_R=(-0.06,0.44 if i % 2 == 0 else -0.5,0), heel_L=10, heel_R=30, head=-22)), (a+250, {})]
    if i < 3: rush += [(a+700, {})]
rush += [(3250, {}), (3750, REST | dict(head=0))]
keyed('dash', 3750, rush, flow=60, wind=16)
# il se redresse, bras jetés en arrière, puis ouvre les deux lames d'un coup
keyed('unleash', 1500, [(0, REST), (360, CROSS | dict(chest=40, hips=(0,0.06,-0.42), head=-6, heel_R=10, foot_L=(0.1,-0.3,0))), (500, {}), (640, OUT | dict(edgeR=80, edgeL=-80, gripR=(-0.5,-0.02,0.08), gripL=(0.5,-0.02,0.08), elR=24, elL=24, chest=-38, pitch=-8, head=-20, root=(0,0,0.24), hips=(0,-0.06,0.02), foot_L=(0.12,-0.2,0.06), foot_R=(-0.12,0.26,0.1), heel_L=40, heel_R=50)), (750, {}), (900, dict(root=(0,0,0), hips=(0,0.04,-0.4), foot_L=(0.18,-0.4,0), foot_R=(-0.18,0.36,0), heel_L=0, heel_R=0, chest=10, pitch=0, head=-12)), (1080, {}), (1500, REST | dict(head=0))], flow=50, wind=20)
# tempête : trois tours, de haut en bas, un bond, et les deux lames s'abattent
storm = [(0, REST | dict(spin=0)), (340, WIDE | dict(spin=-60, hips=(0,0.06,-0.32))), (500, {})]
for i in range(7):
    a = 500 + 750*i; turn_to = 1080*(i+1)/7; low = -0.12 - 0.16*(i % 2)
    storm += [(a+230, OUT | dict(edgeR=80, edgeL=-80, elR=14 if i % 2 else -4, elL=-4 if i % 2 else 14, chest=16, spin=turn_to - 30, hips=(0,-0.04,low), foot_L=(0.1,-0.26,0), foot_R=(-0.1,0.26,0), heel_L=24, heel_R=24)), (a+250, {})]
    if i < 6: storm += [(a+740, dict(spin=turn_to))]
storm += [(5550, HIGH | dict(spin=1080, root=(0,0,1.15))), (5750, {}), (5920, FALL | dict(hips=(0,-0.28,-0.64), chest=70)), (6000, {}), (6350, {}), (6750, REST | dict(head=0, spin=1080))]
keyed('storm', 6750, storm, flow=50, wind=18)
hero.export(sys.argv[1])
