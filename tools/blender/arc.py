# L'archer : capuche et cape de plumes d'une chouette, grand arc recourbé, carquois dans le dos.
# Usage : python tools/blender/arc.py client/src/maquette3d/assets/arc.glb     (temps des clips : voir hero.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

COAT, PLUME, PALE, DARK = mat('manteau', (96,62,112)), mat('plume', (150,108,150)), mat('duvet', (238,224,200)), mat('sombre', (50,42,62))
LEATHER, GOLD, WOOD, BEAK = mat('cuir', (104,68,50)), mat('or', (222,170,72)), mat('bois', (120,76,44)), mat('bec', (228,150,58))
STEEL, EDGE, EYES, RUNE = mat('acier', (150,152,170)), mat('fil', (240,238,226)), mat('yeux', (255,196,60), 1), mat('rune', (255,206,120), 1)

BONES, IK = skeleton()
BRACE, TIP = 0.24, 0.98   # corde au repos : à 24 cm de la poignée ; bouts des branches
STOW_B = blade((-0.02,0.44,1.42), 90, 52, 90)          # en travers du dos, ventre de l'arc vers l'arrière
STOW_S = STOW_B @ Matrix.Translation(V((0,0,-BRACE)))
STOW_A = blade((-0.36,0.27,1.98), 90, -72, 0)          # pointe en bas dans le carquois

follow(['hips','spine','chest'])
F('torse', [[((0,0.02,1.02),(0.18,0.14,0.11)), ((0,0.01,1.24),(0.16,0.125,0.14)), ((0,0,1.5),(0.24,0.16,0.15)), ((0,0,1.63),(0.23,0.14,0.09))]], COAT, tris=600)
follow(['hips']); tube('ceinture', [(0,0.02,1.06),(0,0.02,1.15)], [0.2,0.19], LEATHER, LEATHER, 0.11, 0.05, 10, 1.0); ball((0,-0.17,1.11), 0.06, GOLD)
follow(['spine','chest']); tube('sangle', [(0.2,-0.08,1.62), (0,-0.19,1.4), (-0.17,-0.1,1.18)], [0.045]*3, LEATHER, LEATHER, 0.12, 0.05, 6)
for s, n in ((1,'L'), (-1,'R')):
    flap(s*0.04, s*0.25, -0.14, -0.06, 0.6, COAT, ['hips', f'thigh_{n}']); flap(s*0.02, s*0.24, 0.16, 0.16, 0.46, PLUME, ['hips', f'thigh_{n}'])
    follow(['hips', f'thigh_{n}', f'shin_{n}'])
    F('jambe', [[((s*0.13,0.02,1.0),0.115), ((s*0.18,-0.05,0.56),0.08), ((s*0.2,0.04,0.2),0.062)]], DARK, tris=260)
    follow([f'shin_{n}']); tube('botte', [(s*0.19,-0.04,0.52), (s*0.2,0.03,0.28), (s*0.2,0.05,0.08)], [0.105,0.09,0.085], LEATHER, LEATHER, 0.13, 0.08, 8)
    follow([f'foot_{n}']); F('pied', [[((s*0.2,0.06,0.07),(0.075,0.09,0.07)), ((s*0.215,-0.17,0.05),(0.075,0.13,0.05))]], LEATHER, tris=140)
    follow(['chest', f'upperarm_{n}', f'forearm_{n}'])
    F('manche', [[((s*0.25,0,1.62),0.095), ((s*0.5,0.07,1.32),0.072), ((s*0.55,-0.02,1.14),0.06)]], COAT, tris=280)
    follow([f'forearm_{n}']); tube('bracelet', [(s*0.52,0.03,1.26), (s*0.55,-0.02,1.12), (s*0.58,-0.08,1.0)], [0.1,0.09,0.075], GOLD if s > 0 else LEATHER, LEATHER, 0.1, 0.1, 8)
    follow([f'hand_{n}']); F('main', [[((s*0.585,-0.09,0.97),0.075), ((s*0.595,-0.12,0.9),0.07)]], LEATHER, tris=120)
# pèlerine : trois rangs de plumes qui se chevauchent
follow(['chest'])
for row, (z, out, long, m) in enumerate(((1.66,0.3,0.36,PLUME), (1.75,0.2,0.32,COAT), (1.84,0.12,0.26,PALE))):
    for k in range(11):
        a = 2*math.pi*(k + 0.5*(row % 2))/11; d = V((math.sin(a), -math.cos(a)*0.78, 0))
        spike(V((0,0.02,z)) + d*out*0.4, V((0,0.03,z-long)) + d*(out+0.17), 0.1, m, 5, d*0.1, 5, 0.35, V((d.y,-d.x,0)))
# longue plume de cape dans le dos
follow(['chest','scarf1','scarf2','scarf3'])
ribbon([(0,0.17,1.76),(0,0.32,1.45),(0,0.44,1.1),(0,0.52,0.72)], 0.17, 0.24, COAT)
for s in (-1, 0, 1): follow(['scarf3']); spike((s*0.14,0.5,0.86), (s*0.19,0.56,0.5), 0.09, PLUME, 5, thin=0.35, wide=(1,0,0))
# tête de chouette : capuche ronde, disques pâles autour des yeux, bec, deux aigrettes
follow(['head'])
F('capuche', [[((0,0.03,2.1),(0.21,0.21,0.21)), ((0,0.08,1.92),(0.17,0.16,0.12))]], COAT, 0.03, 520)
for s in (-1, 1):
    F('disque', [[((s*0.085,-0.15,2.1),(0.105,0.06,0.12))]], PALE, 0.022, 200)
    ball((s*0.085,-0.205,2.11), 0.042, EYES)
    spike((s*0.1,0.0,2.24), (s*0.24,0.02,2.5), 0.085, PLUME, 5, (s*0.02,-0.02,0.03), 5, 0.5, (1,0,0))
    spike((s*0.17,-0.1,2.0), (s*0.2,0.02,1.84), 0.06, PLUME, 5, thin=0.5)
spike((0,-0.2,2.08), (0,-0.3,1.96), 0.045, BEAK, 5, (0,-0.03,0.02))
# carquois, et trois flèches qui dépassent
follow(['chest'])
tube('carquois', [(-0.08,0.24,1.06), (-0.3,0.26,1.74)], [0.085,0.1], LEATHER, LEATHER, 0.3, 0.06, 8); tube('col', [(-0.285,0.258,1.69), (-0.305,0.26,1.76)], [0.115,0.115], GOLD, GOLD, 0.07, 0.03, 8)
def shaft(where, tip=True):
    with place(where):
        tube('hampe', [(0,0.02,0), (0,0.9,0)], [0.02,0.02], WOOD, WOOD, 0.9, 0.01, 5)
        for a in (0, 120, 240): d = V((math.sin(math.radians(a)), 0, math.cos(math.radians(a)))); spike(V((0,0.18,0)), V((0,0.0,0)) + d*0.1, 0.07, PALE, 4, d*0.03, 3, 0.25, d)
        if tip: spike((0,0.86,0), (0,1.06,0), 0.05, EDGE, 4)
for dx, dy, up in ((0.05,0.03,-0.03), (-0.04,0.04,0.03), (0.02,-0.05,0.05)): shaft(Matrix.Translation(V((dx,dy,up))) @ STOW_A, False)
# l'arc : deux branches recourbées, des runes, une corde qui suit la main
follow(['bow'])
with place(STOW_B):
    for s in (-1, 1):
        limb = [(0,s*0.08,0), (0,s*0.34,0.05), (0,s*0.66,-0.05), (0,s*0.86,-0.2), (0,s*TIP,-0.2)]
        tube('branche', limb, [0.05,0.058,0.048,0.034,0.022], WOOD, EDGE, 0.13, 0.06, 6)
        tube('renfort', [(0,s*0.2,0.045), (0,s*0.44,0.055)], [0.068,0.062], STEEL, STEEL, 0.12, 0.04, 6)
        for y in (0.3, 0.52): spike((0,s*y,0.07), (0,s*(y+0.12),0.13), 0.042, RUNE, 4, thin=1.6, wide=(0,0,1))
        spike((0,s*0.8,-0.13), (0,s*1.06,-0.1), 0.05, GOLD, 5)
    tube('poignee', [(0,-0.13,0), (0,0.13,0)], [0.048,0.048], LEATHER, LEATHER, 0.09, 0.08, 6); ball((0,0,0.05), 0.045, RUNE)
follow(['bow'], ['string'])
for s in (-1, 1):
    end, w = STOW_B @ V((0,s*TIP,-0.2)), STOW_B.to_3x3() @ V((0.016,0,0)); nock = STOW_S @ V((0,0,0))
    web([end-w, end+w], [nock-w, nock+w], EDGE, 0, (0,0,0), 1, 1)
follow(['arrow']); shaft(STOW_A)

class Archer(Hero):
    """draw : 0 = corde au repos, 1 = tirée jusqu'à `nock`. La flèche encochée (heldA) part de la corde et passe par la poignée."""
    def pose(self, ms=0, **c):
        p = {**self.stand, **c}; turn = blade((0,0,0), p['azB'], p['elB'], p['edgeB']).to_3x3()
        cord = (V(p['gripB']) + turn @ V((0,0,-BRACE))).lerp(V(p['nock']), p['draw']); way = (V(p['gripB']) + turn @ V((0.05,0,0)) - cord).normalized()
        super().pose(ms, **{**c, 'gripS': cord, 'azS': p['azB'], 'elS': p['elB'], 'edgeS': p['edgeB'], 'heldS': p['heldB'],
            'gripA': cord, 'azA': math.degrees(math.atan2(way.x, -way.y)), 'elA': math.degrees(math.asin(way.z)), 'edgeA': 0})

# Au repos, arc en main gauche, penché ; la droite pend, prête à prendre une flèche.
READY = dict(gripB=(0.38,-0.34,-0.42), azB=20, elB=62, edgeB=0, grab_R=0, hand_R=(-0.36,-0.16,-0.5), draw=0, heldA=0)
hero = Archer(BONES, IK, {'bow': ('B', STOW_B, {'L': 0}), 'string': ('S', STOW_S, {'R': 0}), 'arrow': ('A', STOW_A, {})}, **{'nock': (0,0,0), 'gripS': (0,0,0), 'azS': 0, 'elS': 0, 'edgeS': 0, 'gripA': (0,0,0), 'azA': 0, 'elA': 0, 'edgeA': 0} | READY)
pose, clip, keyed = hero.pose, hero.clip, hero.keyed
hero.travel(); hero.spells()
LOW = dict(hips=(0,0.02,-0.12), chest=8, twist=-24, foot_L=(0.06,-0.26,0), foot_R=(-0.1,0.22,0), heel_R=10)
clip('guard', 1500, lambda t: pose(t, **LOW | dict(hips=(0,0.02,-0.12+0.02*wave(t,1500)), elB=62+3*wave(t,1500)), flow=6, wind=9), 4)
clip('carry', 520, lambda t: hero.run(t, 520, 0.46, 0.28, 16, 10, gripB=(0.44,-0.16,-0.42), azB=40, elB=30, hand_R=(-0.36,-0.12+0.3*-wave(t,520),-0.44), flow=30, wind=12))
keyed('sheathe', 350, [(0, READY | dict(chest=10)), (150, dict(gripB=(0.4,0,-0.2), azB=60, elB=70)), (290, dict(heldB=0)), (350, dict(grab_L=0, chest=4))], wind=6)
hero.rolls(420, dict(gripB=(0.42,-0.16,-0.36), azB=80, elB=10)); hero.falls({}, (READY, dict(azB=60), READY))

# --- tirs. Il prend une flèche dans son dos (0-170), l'encoche (290), bande jusqu'à la joue (500), lâche.
SIDE = dict(hips=(0,0.04,-0.14), chest=2, twist=-58, yaw=-14, foot_L=(0.02,-0.34,0), foot_R=(-0.12,0.3,0), heel_R=0, head=0)
REACH = dict(gripB=(0.3,-0.56,-0.18), azB=4, elB=78, hand_R=(-0.3,0.16,0.26), grab_R=0, twist=-34, chest=4)
AIM = SIDE | dict(gripB=(0.12,-0.84,0.0), azB=0, elB=84, nock=(-0.03,-0.02,0.03))
def shot(name, more={}, after={}):
    keyed(name, 1500, [(0, READY | LOW | dict(yaw=0)), (170, REACH), (171, dict(heldA=0)), (270, dict(gripB=(0.2,-0.7,-0.1), hand_R=(-0.1,-0.5,-0.08))), (300, dict(grab_R=1, heldA=1, draw=0.1) | dict(nock=AIM['nock'])), (500, AIM | dict(draw=1) | more),
        (512, dict(draw=0, heldA=0, grab_R=0, hand_R=(-0.22,0.1,0.02))), (600, dict(gripB=(0.12,-0.88,-0.03), hand_R=(-0.42,0.24,0.0), azB=-6) | after), (750, {}), (1000, dict(twist=-50)), (1500, READY | LOW | dict(yaw=0))], flow=8, wind=12)
shot('shot')
shot('power', dict(elB=70, chest=-4), dict(chest=-8))
# salve : arc à plat, il saute en arrière en lâchant l'éventail
BACK = dict(root=(0,0,0.3), hips=(0,0.1,-0.1), chest=22, foot_L=(0.06,-0.4,0.16), foot_R=(-0.06,-0.1,0.3), heel_L=-10, heel_R=20)
keyed('volley', 1500, [(0, READY | LOW | dict(yaw=0)), (180, dict(hand_R=(-0.3,0.16,0.26), hips=(0,0.06,-0.36), chest=26)), (300, dict(gripB=(0.12,-0.6,-0.12), azB=80, elB=10, edgeB=-90, hand_R=(-0.04,-0.4,-0.12))), (320, dict(grab_R=1, heldA=1, nock=(-0.02,-0.06,-0.1))), (500, dict(draw=0.9, gripB=(0.04,-0.78,-0.1), azB=86, elB=4, twist=-20, hips=(0,0.1,-0.42), chest=16)),
    (512, dict(draw=0, heldA=0, grab_R=0, hand_R=(-0.3,0.0,-0.1))), (620, BACK), (750, dict(root=(0,0,0.02), foot_L=(0.08,-0.34,0), foot_R=(-0.1,0.26,0), hips=(0,0.1,-0.4), chest=26, heel_L=0, heel_R=10)), (980, dict(azB=50, elB=40, edgeB=-30)), (1500, READY | LOW | dict(yaw=0))], flow=36, wind=16)
# trait perforant : un genou à terre, il bande lentement au-delà de la joue, l'arc tremble ; le recul le repousse
KNEEL = dict(hips=(0,0.1,-0.46), foot_L=(0.04,-0.42,0), foot_R=(-0.12,0.46,0), heel_R=46)
keyed('pierce', 1500, [(0, READY | LOW | dict(yaw=0)), (90, REACH | dict(hips=(0,0.06,-0.3))), (160, dict(gripB=(0.2,-0.66,-0.1), hand_R=(-0.08,-0.46,-0.06))), (175, dict(grab_R=1, heldA=1, nock=(-0.02,-0.1,0.0))), (330, AIM | KNEEL | dict(draw=0.75)), (500, dict(draw=1, nock=(-0.08,0.08,0.03), chest=-6)),
    (512, dict(draw=0, heldA=0, grab_R=0, hand_R=(-0.36,0.2,0.02))), (580, dict(chest=-24, hips=(0,0.26,-0.36), gripB=(0.12,-0.8,0.12), azB=-10, elB=98, head=8)), (750, {}), (1050, dict(chest=8, hips=(0,0.1,-0.4), elB=70)), (1500, READY | LOW | dict(yaw=0, head=0))], flow=24, wind=20)
hero.export(sys.argv[1])
