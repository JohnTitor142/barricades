# L'archer : corps commun (hero.py), manteau violet, tête nue, cheveux roux et bandeau doré, cape, grand arc recourbé, carquois dans le dos.
# Usage : python tools/blender/arc.py client/src/maquette3d/assets/arc.glb     (temps des clips : voir hero.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

COAT, LINING, PALE, DARK = mat('manteau', (118,76,140)), mat('doublure', (78,50,98)), mat('empenne', (240,230,210)), mat('sombre', (50,42,62))
LEATHER, GOLD, WOOD, SKIN, HAIR = mat('cuir', (112,72,50)), mat('or', (226,176,76)), mat('bois', (196,128,66)), mat('peau', (226,172,132)), mat('cheveux', (196,92,44))
STEEL, EDGE, EYES, RUNE = mat('acier', (190,194,208)), mat('fil', (244,242,232)), mat('yeux', (40,34,40)), mat('rune', (255,206,120), 1)

BONES, IK = skeleton()
BRACE, TIP = 0.24, 0.98   # corde au repos : à 24 cm de la poignée ; bouts des branches, avant agrandissement
STOW_B = blade((-0.02,0.5,1.42), 90, 52, 90)          # en travers du dos, ventre de l'arc vers l'arrière
BIG = STOW_B @ Matrix.Diagonal((1.35, 1.2, 1.2, 1))       # l'arc est agrandi 1,2 fois : 1,18 m de la poignée au bout ; la poignée ne change pas
STOW_S = STOW_B @ Matrix.Translation(V((0,0,-BRACE)))
STOW_A = blade((-0.36,0.27,1.98), 90, -72, 0)          # pointe en bas dans le carquois

body(COAT, LINING, LEATHER, DARK, GOLD)
follow(['spine','chest']); tube('sangle', [(0.24,-0.1,1.66), (0,-0.215,1.42), (-0.21,-0.12,1.18)], [0.05]*3, LEATHER, LEATHER, 0.12, 0.05, 6)
bracer('L', GOLD, LEATHER, 1.08); bracer('R', LEATHER, LEATHER)  # brassard d'archer au bras qui tient l'arc
follow(['upperarm_L'])
for x, z, r in ((0.36,1.71,0.19), (0.46,1.57,0.155)): F('epaule', [[((x,0,z),(r,r*1.05,r*0.6))]], LEATHER if r > 0.17 else GOLD, 0.03, 180)
# col et courte cape
follow(['chest']); tube('col', [(0,0.01,1.72), (0,0,1.86)], [0.21,0.18], LINING, LINING, 0.13, 0.05, 10); ball((0,-0.2,1.73), 0.055, GOLD)
follow(['chest','scarf1','scarf2','scarf3'])
ribbon([(0,0.18,1.76),(0,0.27,1.45),(0,0.35,1.12),(0,0.42,0.78)], 0.2, 0.3, COAT)
# tête nue : visage, cheveux en mèches vers l'arrière, queue de cheval, bandeau
follow(['head'])
F('visage', [[((0,-0.05,2.07),(0.155,0.165,0.18))]], SKIN, 0.025, 320)
F('cheveux', [[((0,0.05,2.17),(0.185,0.18,0.14)), ((0,0.1,2.02),(0.175,0.13,0.16))]], HAIR, 0.028, 320)
for x, y, z in ((-0.13,-0.16,2.28), (0,-0.2,2.31), (0.12,-0.15,2.29)): spike((x,y+0.03,z-0.05), (x*1.3+0.03,y+0.24,z+0.12), 0.085, HAIR, 5, (0,-0.02,0.05), 5)
tube('queue', [(0,0.2,2.18), (0,0.34,2.12), (0,0.38,1.94), (0,0.36,1.78)], [0.05,0.075,0.065,0.02], HAIR, HAIR, 0.1, 0.08, 6)
tube('bandeau', [(0,-0.005,2.16), (0,0,2.205)], [0.2,0.196], GOLD, GOLD, 0.1, 0.02, 12)
for s in (-1, 1): ball((s*0.06,-0.215,2.09), 0.026, EYES)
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
with place(BIG):
    for s in (-1, 1):
        limb = [(0,s*0.08,0), (0,s*0.34,0.05), (0,s*0.66,-0.05), (0,s*0.86,-0.2), (0,s*TIP,-0.2)]
        tube('branche', limb, [0.05,0.058,0.048,0.034,0.022], WOOD, EDGE, 0.13, 0.06, 6)
        tube('renfort', [(0,s*0.62,-0.035), (0,s*0.7,-0.075)], [0.062,0.058], STEEL, STEEL, 0.12, 0.04, 6)
        for y in (0.34,): spike((0,s*y,0.07), (0,s*(y+0.12),0.13), 0.042, RUNE, 4, thin=1.6, wide=(0,0,1))
        spike((0,s*0.8,-0.13), (0,s*1.06,-0.1), 0.05, GOLD, 5)
with place(STOW_B):
    tube('poignee', [(0,-0.13,0), (0,0.13,0)], [0.048,0.048], LEATHER, LEATHER, 0.09, 0.08, 6); ball((0,0,0.05), 0.045, RUNE)
follow(['bow'], ['string'])
for s in (-1, 1):
    end, w = BIG @ V((0,s*TIP,-0.2)), STOW_B.to_3x3() @ V((0.016,0,0)); nock = STOW_S @ V((0,0,0))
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
hero = Archer(BONES, IK, {'bow': ('B', STOW_B, {'L': 0}), 'string': ('S', STOW_S, {'R': 0}), 'arrow': ('A', STOW_A, {})}, {}, **{'nock': (0,0,0), 'gripS': (0,0,0), 'azS': 0, 'elS': 0, 'edgeS': 0, 'gripA': (0,0,0), 'azA': 0, 'elA': 0, 'edgeA': 0} | READY)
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
keyed('pierce', 1500, [(0, READY | LOW | dict(yaw=0)), (90, REACH | dict(hips=(0,0.06,-0.3))), (160, dict(gripB=(0.2,-0.66,-0.1), hand_R=(-0.08,-0.46,-0.06))), (175, dict(grab_R=1, heldA=1, nock=(-0.02,-0.1,0.0))), (330, AIM | KNEEL | dict(draw=0.75, elB=70)), (500, dict(draw=1, nock=(-0.08,0.08,0.03), chest=-6)),
    (512, dict(draw=0, heldA=0, grab_R=0, hand_R=(-0.36,0.2,0.02))), (580, dict(chest=-24, hips=(0,0.26,-0.36), gripB=(0.12,-0.8,0.12), azB=-10, elB=98, head=8)), (750, {}), (1050, dict(chest=8, hips=(0,0.1,-0.4), elB=70)), (1500, READY | LOW | dict(yaw=0, head=0))], flow=24, wind=20)
hero.export(sys.argv[1])
