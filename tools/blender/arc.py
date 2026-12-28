# Arc : longs cheveux clairs, coiffe marine et croissant d'or, blouse blanche, long gant marine au bras d'arc, corset de cuir, jupe bleu pâle.
# Usage : python tools/blender/arc.py client/src/maquette3d/assets/arc.glb     (temps des clips : voir hero.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

COAT, LINING, PALE, DARK = mat('blouse', (244,234,226)), mat('marine', (48,62,122)), mat('empenne', (240,230,210)), mat('bas', (206,176,164))
SKIRT, ROSE = mat('jupe', (136,170,200)), mat('dentelle', (222,150,136))
LEATHER, GOLD, WOOD, SKIN, HAIR = mat('cuir', (150,82,60)), mat('or', (238,184,72)), mat('bois', (206,138,72)), mat('peau', (242,200,168)), mat('cheveux', (238,206,150))
FRINGE = mat('frange', (158,98,66))
STEEL, EDGE, EYES, RUNE = mat('acier', (190,194,208)), mat('fil', (244,242,232)), mat('yeux', (190,72,36)), mat('rune', (255,206,120), 1)

BONES, IK = skeleton()
# les os d'écharpe portent la longue chevelure
BONES |= {'scarf1': ((0,0.12,2.2), (0,0.27,1.94), 'head'), 'scarf2': ((0,0.27,1.94), (0,0.36,1.56), 'scarf1'), 'scarf3': ((0,0.36,1.56), (0,0.42,1.08), 'scarf2')}
BRACE, TIP = 0.24, 0.98   # corde au repos : à 24 cm de la poignée ; bouts des branches, avant agrandissement
STOW_B = blade((-0.02,0.5,1.42), 90, 52, 90)          # en travers du dos, ventre de l'arc vers l'arrière
BIG = STOW_B @ Matrix.Diagonal((1.35, 1.2, 1.2, 1))       # l'arc est agrandi 1,2 fois : 1,18 m de la poignée au bout ; la poignée ne change pas
STOW_S = STOW_B @ Matrix.Translation(V((0,0,-BRACE)))
STOW_A = blade((-0.36,0.27,1.98), 90, -72, 0)          # pointe en bas dans le carquois

body(COAT, SKIRT, LEATHER, DARK, GOLD, coat=False)
for s, n in ((1,'L'), (-1,'R')):  # jupe asymétrique : longue derrière, volant rose dessous
    flap(s*0.06, s*0.27, -0.17, -0.12, 0.78 if s > 0 else 0.66, SKIRT, ['hips', f'thigh_{n}'])
    flap(s*0.0, s*0.28, 0.2, 0.2, 0.46, SKIRT, ['hips', f'thigh_{n}']); flap(s*0.0, s*0.25, 0.175, 0.16, 0.38, ROSE, ['hips', f'thigh_{n}'])
    follow(['hips', f'thigh_{n}']); F('hanche', [[((s*0.2,0.01,1.0),(0.12,0.18,0.12)), ((s*0.25,0.01,0.8),(0.09,0.18,0.12))]], SKIRT, 0.035, 200)
    follow([f'shin_{n}']); ring((s*0.19,-0.03,0.5), (0,0,1), 0.125, 0.025, GOLD, 9)
follow(['spine','chest']); tube('corset', [(0,0.01,1.14), (0,0.005,1.4)], [0.232,0.255], LEATHER, LEATHER, 0.13, 0.04, 12)
for z in (1.18, 1.26, 1.34): spike((-0.05,-0.225,z), (0.07,-0.235,z+0.03), 0.018, PALE, 4)  # laçage
tube('sangle', [(0.24,-0.1,1.66), (0,-0.225,1.44), (-0.21,-0.13,1.2)], [0.04]*3, LINING, LINING, 0.12, 0.05, 6)
follow(['hips']); F('gourde', [[((-0.29,-0.06,0.98),(0.085,0.085,0.1))]], LINING, 0.025, 160); ring((-0.29,-0.06,1.07), (0,0,1), 0.04, 0.016, GOLD, 8)
# bras d'arc : long gant marine à sangles ; l'autre : manche blanche à volant
bracer('L', LINING, LINING, 1.12); follow(['upperarm_L','forearm_L'])
F('gant', [[((0.4,0.035,1.47),0.115), ((0.5,0.07,1.32),0.108), ((0.55,-0.02,1.14),0.1)]], LINING, tris=260)
follow(['forearm_L']); ring((0.535,0.0,1.17), (0.065,-0.12,-0.25), 0.128, 0.022, GOLD, 9); follow(['hand_L']); F('main', [[((0.585,-0.09,0.96),0.092), ((0.595,-0.12,0.9),0.086)]], LINING, tris=130)
bracer('R', COAT, LEATHER, 1.0)
for s, n in ((1,'L'), (-1,'R')):
    follow([f'upperarm_{n}']); F('volant', [[((s*0.33,0,1.67),(0.155,0.165,0.12))]], COAT, 0.03, 180); tube('volant', [(s*0.4,0.03,1.55), (s*0.47,0.055,1.42)], [0.105,0.165], COAT, COAT, 0.2, 0.0, 9); ring((s*0.4,0.03,1.55), (s*0.2,0.07,-0.3), 0.115, 0.022, LEATHER, 9)
follow(['chest']); tube('col', [(0,0.01,1.68), (0,0.0,1.76)], [0.2,0.15], COAT, COAT, 0.13, 0.05, 10); ball((0,-0.19,1.68), 0.045, GOLD)
# visage, frange, longue chevelure ; coiffe marine qui retombe, croissant d'or sur le front
face(SKIN, EYES)
F('cheveux', [[((0,0.02,2.18),(0.19,0.195,0.13)), ((0,0.09,2.03),(0.18,0.13,0.17))]], FRINGE, 0.028, 340)
locks([((x,-0.14,2.24), (x*1.2-0.02,-0.225,z), 0.065, (0,-0.05,0.03)) for x, z in ((-0.13,2.04), (-0.05,2.1), (0.04,2.12), (0.12,2.05))]
    + [((s*0.17,-0.06,2.14), (s*0.21,-0.12,1.74), 0.06, (s*0.04,0,0)) for s in (-1, 1)], FRINGE)
F('coiffe', [[((0,0.05,2.26),(0.2,0.2,0.1)), ((0,0.17,2.12),(0.2,0.1,0.15)), ((0,0.22,1.95),(0.17,0.06,0.1))]], LINING, 0.028, 340)
tube('galon', [(-0.2,0.02,2.1), (-0.17,-0.1,2.24), (0,-0.17,2.3), (0.17,-0.1,2.24), (0.2,0.02,2.1)], [0.034]*5, PALE, PALE, 0.12, 0.05, 6)
for s in (-1, 1): spike((0,-0.2,2.27), (s*0.13,-0.17,2.44), 0.045, GOLD, 5, (s*0.06,0,-0.05)); spike((s*0.18,-0.05,1.98), (s*0.19,-0.07,1.86), 0.03, GOLD, 4)
ball((0,-0.205,2.28), 0.04, RUNE)
follow(['head','scarf1','scarf2','scarf3'])
for x, end, r in ((-0.1,-0.2,0.1), (0,0.02,0.12), (0.1,0.22,0.1)): tube('chevelure', [(x,0.18,2.14), (x*1.4,0.3,1.86), (x*1.6,0.38,1.5), (end,0.44,1.16), (end*1.5,0.5,0.98)], [r*0.7,r,r*1.05,r*0.75,0.012], HAIR, HAIR, 0.17, 0.05, 7)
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
hero.travel(); hero.carving(); hero.gear(); hero.spells()
LOW = dict(hips=(0,0.06,-0.24), chest=14, twist=-34, foot_L=(0.06,-0.38,0), foot_R=(-0.12,0.32,0), heel_R=16)
clip('guard', 1500, lambda t: pose(t, **LOW | dict(hips=(0,0.06,-0.24+0.025*wave(t,1500)), elB=62+3*wave(t,1500)), flow=6, wind=9), 4)
clip('carry', 520, lambda t: hero.run(t, 520, 0.62, 0.42, 26, 18, 0.05, gripB=(0.44,-0.16,-0.42), azB=40, elB=30, hand_R=(-0.36,-0.12+0.3*-wave(t,520),-0.44), flow=30, wind=12))
keyed('sheathe', 350, [(0, READY | dict(chest=10)), (150, dict(gripB=(0.4,0,-0.2), azB=60, elB=70)), (290, dict(heldB=0)), (350, dict(grab_L=0, chest=4))], wind=6)
hero.rolls(420, dict(gripB=(0.42,-0.16,-0.36), azB=80, elB=10)); hero.falls({}, (READY, dict(azB=60), READY))

# --- tirs. Il prend une flèche dans son dos (0-170), l'encoche (290), bande jusqu'à la joue (500), lâche : la corde le jette en arrière, bras ouverts.
# Trois poses, comme pour les lames : tassé et ouvert de profil, puis le recul de tout le corps, puis il retombe sur ses appuis.
SIDE = dict(hips=(0,0.1,-0.26), chest=-4, pitch=0, roll=0, twist=-64, yaw=-24, foot_L=(0.04,-0.5,0), foot_R=(-0.14,0.42,0), heel_L=0, heel_R=0, head=0)
REACH = dict(gripB=(0.3,-0.56,-0.18), azB=4, elB=78, hand_R=(-0.3,0.16,0.26), grab_R=0, twist=-40, chest=14, hips=(0,0.04,-0.32))
AIM = SIDE | dict(gripB=(0.12,-0.84,0.0), azB=0, elB=84, edgeB=0, nock=(-0.03,-0.02,0.03))
LOOSE = dict(draw=0, heldA=0, grab_R=0, hand_R=(-0.22,0.1,0.02)); HOME = READY | LOW | dict(yaw=0, head=0, pitch=0, heel_L=0, root=(0,0,0))
WALK = dict(hips=(0,0,-0.17), yaw=0, pitch=8, roll=0, root=(0,0,0), shake=0)  # hanches de la marche : l'arc et les mains doivent tomber juste au-dessus des jambes de `carry`
def tir(name, ms, keys, walk=False, **k):
    keyed(name, ms, keys, **k)
    if walk: keyed(name+'_walk', ms, [(t, {n: v for n, v in p.items() if n not in WALK}) for t, p in keys], **k, **WALK)
# bandé, palier après palier : il s'enfonce sur ses appuis et se renverse derrière la flèche, jusqu'au genou ; l'arc tremble
def charge(name, tilt):
    tir(name+'_charge', 1900, [(0, AIM | dict(draw=1, heldA=1, elB=tilt, shake=0)), (350, dict(shake=0.003)), (500, dict(hips=(0,0.12,-0.34), nock=(-0.05,0.04,0.03), foot_L=(0.04,-0.56,0))), (750, {}), (920, dict(hips=(0,0.16,-0.42), chest=-12, twist=-70, nock=(-0.07,0.1,0.04), foot_L=(0.04,-0.62,0), foot_R=(-0.16,0.48,0), heel_R=26, shake=0.007)),
        (1200, {}), (1360, FULL | dict(shake=0.012)), (1900, dict(shake=0.02))], True, flow=16, wind=16)
FULL = dict(hips=(0,0.22,-0.54), chest=-20, pitch=-4, twist=-74, yaw=-30, nock=(-0.09,0.16,0.05), foot_L=(0.04,-0.7,0), foot_R=(-0.18,0.54,0), heel_R=48, head=8)
KICK = dict(gripB=(0.14,-0.88,0.0), hand_R=(-0.5,0.3,0.06), azB=-14, chest=-16, twist=-76, hips=(0,0.2,-0.18), heel_L=-14)
BLAST = dict(gripB=(0.18,-0.78,0.26), hand_R=(-0.6,0.34,0.24), azB=-26, elB=100, chest=-36, pitch=-10, twist=-84, hips=(0,0.4,-0.3), foot_L=(0.06,-0.5,0.2), heel_L=-26, heel_R=0, head=18)
def end(kick): return [(512, LOOSE), (600, kick), (750, {}), (960, dict(chest=10, pitch=0, hips=(0,0.06,-0.34), foot_L=(0.06,-0.4,0), heel_L=0, twist=-44, hand_R=(-0.5,0.14,-0.3), gripB=(0.3,-0.6,-0.24), azB=6, elB=70)), (1500, HOME)]
nockit = [(170, REACH), (171, dict(heldA=0)), (270, dict(gripB=(0.2,-0.7,-0.1), hand_R=(-0.1,-0.5,-0.08))), (300, dict(grab_R=1, heldA=1, draw=0.1, nock=AIM['nock']))]
tir('shot', 1500, [(0, HOME), *nockit, (500, AIM | dict(draw=1)), *end(KICK)], True, flow=14, wind=12)
tir('shot_full', 1500, [(0, HOME), *nockit, (440, AIM | FULL | dict(draw=1)), (500, {}), *end(BLAST)], True, flow=34, wind=16)
# tir puissant : une pirouette complète, la flèche prise au vol dans le dos, et il s'arrête net, bandé
def pirouette(tilt, pose): return [(0, HOME | dict(spin=0)), (60, dict(spin=-14, hips=(0,0.02,-0.34), chest=24, twist=-40)), (170, REACH | dict(spin=110, hips=(0,0,-0.16), chest=2, foot_L=(-0.04,-0.12,0.04), foot_R=(0.0,0.16,0.2), heel_L=40, heel_R=30)), (171, dict(heldA=0)),
    (270, dict(spin=265, gripB=(0.2,-0.6,-0.1), hand_R=(-0.1,-0.4,-0.08), hips=(0,0,-0.1), foot_R=(-0.12,0.3,0.12))), (300, dict(grab_R=1, heldA=1, draw=0.1, nock=AIM['nock'])), (400, dict(spin=360)), (470, AIM | dict(draw=1, elB=tilt) | pose), (500, {})]
keep = lambda keys: [(t, k | dict(spin=360)) for t, k in keys]
tir('power', 1500, pirouette(70, {}) + keep(end(KICK)), True, flow=36, wind=14)
tir('power_full', 1500, pirouette(70, FULL) + keep(end(BLAST)), True, flow=44, wind=16)
charge('shot', 84); charge('power', 70)
# salve : arc à plat, tapi ; il lâche l'éventail et part en salto arrière
keyed('volley', 1500, [(0, HOME | dict(tumble=0, belly=1.0)), (180, dict(hand_R=(-0.3,0.16,0.26), hips=(0,0.06,-0.46), chest=34, foot_L=(0.08,-0.36,0), foot_R=(-0.1,0.3,0))), (300, dict(gripB=(0.12,-0.6,-0.12), azB=80, elB=10, edgeB=-90, hand_R=(-0.04,-0.4,-0.12))), (320, dict(grab_R=1, heldA=1, draw=0.1, nock=(-0.02,-0.06,-0.1))), (460, dict(draw=0.9, gripB=(0.04,-0.78,-0.1), azB=86, elB=4, twist=-24, hips=(0,0.12,-0.56), chest=20)), (500, {}),
    (512, LOOSE), (600, dict(hand_R=(-0.56,0.1,0.1), chest=-20, head=16, hips=(0,0.04,0.0), root=(0,0,0.3), tumble=-20, foot_L=(0.06,-0.3,0.14), foot_R=(-0.06,0.06,0.02), heel_L=20, heel_R=50)), (750, dict(root=(0,0,0.95), tumble=-120, chest=36, hips=(0,0,-0.1), foot_L=(0.06,-0.22,0.46), foot_R=(-0.06,-0.1,0.4), gripB=(0.4,-0.4,-0.2), azB=60, elB=30, edgeB=-60)),
    (920, dict(root=(0,0,0.75), tumble=-290, head=0)), (1040, dict(root=(0,0,0.04), tumble=-360, chest=30, hips=(0,0.02,-0.3), foot_L=(0.1,-0.4,0), foot_R=(-0.12,0.34,0), heel_L=0, heel_R=0)), (1130, dict(root=(0,0,0), hips=(0,0.04,-0.56), chest=44, foot_L=(0.12,-0.5,0), foot_R=(-0.14,0.46,0), heel_R=30, hand_R=(-0.6,0.16,-0.1), azB=30, elB=50, edgeB=0)), (1240, {}), (1500, HOME | dict(tumble=-360))], flow=40, wind=16)
# trait perforant : il tourne une fois sur lui-même au ras du sol, se plante un genou à terre, bande lentement au-delà de la joue ; le recul le fait déraper
KNEEL = dict(hips=(0,0.16,-0.54), foot_L=(0.04,-0.6,0), foot_R=(-0.16,0.52,0), heel_R=52, chest=0)
turned = [(0, HOME | dict(spin=0)), (40, dict(spin=-20, chest=26, hips=(0,0.04,-0.4), twist=-34)), (110, REACH | dict(spin=140, hips=(0,0,-0.34), chest=20, foot_L=(0.12,-0.3,0), foot_R=(-0.2,0.4,0.08), heel_L=30)), (170, dict(spin=290, gripB=(0.2,-0.66,-0.1), hand_R=(-0.08,-0.46,-0.06)))]
keyed('pierce', 1500, turned + keep([(190, dict(grab_R=1, heldA=1, draw=0.05, nock=(-0.02,-0.1,0.0))), (225, dict(foot_R=KNEEL['foot_R'], heel_L=0)), (330, AIM | KNEEL | dict(draw=0.75, elB=70, shake=0.004)), (500, dict(draw=1, nock=(-0.1,0.16,0.04), chest=-16, twist=-74, hips=(0,0.24,-0.58), head=8, shake=0.016)),
    (512, LOOSE | dict(shake=0)), (580, BLAST | dict(chest=-42, hips=(0,0.46,-0.4), elB=104)), (750, {}), (960, dict(chest=26, pitch=6, hips=(0,0.1,-0.58), foot_L=(0.06,-0.6,0), heel_L=0, heel_R=52, elB=66, azB=10, gripB=(0.26,-0.6,-0.2), hand_R=(-0.44,0.0,-0.6), head=-10)), (1130, {}), (1500, HOME)]), flow=40, wind=20)
# rupture : il saute sur ses appuis, bande à fond en visant longuement, puis un trait lourd le soulève du sol
FIRM = dict(hips=(0,0.16,-0.48), foot_L=(0.02,-0.66,0), foot_R=(-0.18,0.54,0), heel_R=0, heel_L=0, root=(0,0,0))
keyed('rupture', 1500, [(0, HOME), (70, dict(hips=(0,0.04,-0.4), chest=30)), (140, REACH | dict(hips=(0,0,0), chest=-8, root=(0,0,0.45), foot_L=(0.06,-0.2,0.2), foot_R=(-0.08,0.24,0.24), heel_R=50, heel_L=30)), (220, dict(root=(0,0,0.1), gripB=(0.2,-0.66,-0.1), hand_R=(-0.08,-0.46,-0.06), foot_L=(0.04,-0.6,0), foot_R=(-0.16,0.5,0))), (235, dict(grab_R=1, heldA=1, draw=0.1, nock=(-0.02,-0.1,0.02))), (270, FIRM | dict(hips=(0,0.08,-0.6), chest=24)), (390, AIM | FIRM | dict(draw=0.9, shake=0.004)), (500, dict(draw=1, nock=(-0.09,0.14,0.04), chest=-16, twist=-76, shake=0.016)),
    (512, LOOSE | dict(shake=0)), (580, BLAST | dict(root=(0,0,0.16), foot_L=(0.06,-0.5,0.24), foot_R=(-0.14,0.3,0.06))), (750, dict(root=(0,0,0))), (960, dict(FIRM, chest=30, pitch=4, hips=(0,0.12,-0.54), elB=66, azB=10, gripB=(0.26,-0.6,-0.2), hand_R=(-0.5,0.06,-0.5), head=-8)), (1100, {}), (1500, HOME)], flow=30, wind=18)
# traçante : fente avant, l'arc levé vers le ciel puis abaissé sur la cible ; le trait part, il reste bras ouverts
LUNGE = dict(hips=(0,-0.2,-0.44), foot_L=(0.04,-0.84,0), foot_R=(-0.14,0.5,0), heel_L=0, heel_R=46)
tir('tracer', 1500, [(0, HOME), (110, REACH | dict(chest=-22, head=-24, hips=(0,0.16,-0.16), foot_L=(0.04,-0.3,0.2), heel_L=-10)), (200, dict(gripB=(0.2,-0.5,0.36), elB=60, hand_R=(-0.06,-0.34,0.3))), (215, dict(grab_R=1, heldA=1, draw=0.1, nock=(-0.02,-0.02,0.24))), (330, AIM | dict(gripB=(0.12,-0.62,0.46), elB=50, chest=-28, draw=0.8, nock=(-0.03,0.02,0.16), hips=(0,0.2,-0.2), foot_L=(0.04,-0.36,0.26), heel_L=-16)), (470, AIM | LUNGE | dict(draw=1, nock=(-0.07,0.05,0.03))), (500, {}),
    (512, LOOSE), (600, dict(chest=-26, gripB=(0.2,-0.8,0.26), azB=-22, elB=104, hand_R=(-0.6,0.32,0.34), head=10)), (750, {}), (1050, dict(chest=8, hips=(0,0.0,-0.3), foot_L=(0.06,-0.5,0), heel_R=20, elB=74, hand_R=(-0.5,0.1,-0.3))), (1500, HOME)], True, flow=30, wind=20)
# baliste : un tour complet pour lancer l'arc à plat, il se plante, bande des deux bras en se renversant jusqu'à terre, l'arc tremble ; le départ le soulève et le couche presque en arrière
BRACED = dict(hips=(0,0.2,-0.58), foot_L=(0.02,-0.68,0), foot_R=(-0.2,0.56,0), heel_L=0, heel_R=54)
tir('ballista', 1500, [(0, HOME | dict(spin=0)), (30, dict(spin=-24, chest=30, hips=(0,0.06,-0.44))), (90, REACH | dict(spin=170, hips=(0,0,-0.1), chest=-6, root=(0,0,0.22), foot_L=(0.08,-0.2,0.12), foot_R=(-0.1,0.3,0.2), heel_L=30, heel_R=40)), (130, dict(spin=320, gripB=(0.2,-0.62,0.02), hand_R=(-0.06,-0.44,0.06)))] + keep([(145, dict(grab_R=1, heldA=1, draw=0.05, nock=(-0.02,-0.1,0.04), root=(0,0,0))),
    (165, BRACED | dict(hips=(0,0.1,-0.66), chest=22)), (260, AIM | BRACED | dict(draw=0.6, azB=-30, elB=40, gripB=(0.14,-0.76,0.1), nock=(-0.04,0.0,0.08), shake=0.004)), (400, dict(draw=0.9, chest=-20, nock=(-0.08,0.12,0.08), shake=0.01)), (500, dict(draw=1, nock=(-0.12,0.22,0.08), chest=-30, twist=-76, hips=(0,0.34,-0.64), head=14, shake=0.024)),
    (512, LOOSE | dict(shake=0)), (590, dict(chest=-52, pitch=-16, hips=(0,0.5,-0.34), root=(0,0,0.3), gripB=(0.2,-0.66,0.46), elB=112, azB=-20, hand_R=(-0.62,0.34,0.3), foot_L=(0.06,-0.66,0.4), foot_R=(-0.16,0.2,0.16), heel_L=-30, heel_R=0, head=24)), (700, {}), (840, dict(root=(0,0,0), foot_L=(0.06,-0.5,0), foot_R=(-0.2,0.6,0), heel_L=0, heel_R=50, chest=34, pitch=8, hips=(0,0.14,-0.62), head=-12, elB=66, azB=10, gripB=(0.24,-0.56,-0.2), hand_R=(-0.46,-0.1,-0.7))), (1060, {}), (1500, HOME)]), True, flow=44, wind=24)
# recharger : l'arc baissé, la main puise dans le carquois, trempe les pointes à la ceinture, puis les range d'un geste
keyed('reload', 900, [(0, READY | LOW | dict(yaw=0)), (190, dict(gripB=(0.34,-0.4,-0.34), hand_R=(-0.28,0.18,0.3), chest=12, head=8)), (290, dict(hand_R=(-0.24,0.16,0.2))), (470, dict(hand_R=(0.06,-0.34,-0.34), chest=22, head=26, twist=-10)), (600, dict(hand_R=(0.1,-0.3,-0.42))), (760, dict(hand_R=(-0.28,0.18,0.28), chest=6, head=4, twist=-24)), (900, READY | LOW | dict(yaw=0, head=0))], flow=10, wind=10)
hero.export(sys.argv[1])
