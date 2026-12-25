# Le chasseur à la lance : large, en armure, heaume à panache bleu, écu plus grand que son torse.
# Usage : python tools/blender/lance.py client/src/maquette3d/assets/lance.glb     (temps des clips : voir hero.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

PLATE, SHADE, CLOTH, WHITE = mat('armure', (190,196,210)), mat('armure2', (128,134,154)), mat('bleu', (46,92,200)), mat('blanc', (238,232,220))
BRASS, DARK, LEATHER, TUSK = mat('laiton', (222,172,76)), mat('sombre', (44,44,56)), mat('cuir', (104,72,52)), mat('defense', (244,228,192))
STEEL, EDGE, EYES, RUNE = mat('acier', (206,212,222)), mat('fil', (246,248,252)), mat('yeux', (255,214,120), 3), mat('rune', (120,190,255), 1)

BONES, IK = skeleton()
# les os d'écharpe portent le panache du heaume
BONES |= {'scarf1': ((0,0.02,2.36), (0,0.24,2.46), 'head'), 'scarf2': ((0,0.24,2.46), (0,0.44,2.34), 'scarf1'), 'scarf3': ((0,0.44,2.34), (0,0.56,2.08), 'scarf2')}
STOW = blade((0.24,0.42,1.0), -90, 62, 0); STOW_S = blade((0,0.24,1.36), 180, 0, 0)  # lance en travers, écu à plat dans le dos

follow(['hips','spine','chest'])
F('torse', [[((0,0.02,1.02),(0.25,0.19,0.13)), ((0,0.01,1.26),(0.25,0.19,0.15)), ((0,0,1.5),(0.34,0.24,0.18)), ((0,0,1.65),(0.3,0.19,0.1))]], PLATE, tris=700)
follow(['hips']); tube('ceinture', [(0,0.02,1.05),(0,0.02,1.16)], [0.285,0.275], LEATHER, BRASS, 0.12, 0.06, 10, 1.0)
follow(['hips','spine']); F('tabard', [[((0,-0.2,1.5),(0.16,0.06,0.1)), ((0,-0.19,1.2),(0.15,0.05,0.12))]], WHITE, 0.03, 200)
flap(-0.15, 0.15, -0.21, -0.1, 0.5, WHITE, ['hips']); flap(-0.2, 0.2, 0.21, 0.12, 0.46, CLOTH, ['hips'])
follow(['spine','chest']); spike((0,-0.24,1.36), (0,-0.3,1.54), 0.07, CLOTH, 4, thin=0.4); spike((0,-0.24,1.36), (0,-0.3,1.22), 0.07, CLOTH, 4, thin=0.4)
for s, n in ((1,'L'), (-1,'R')):
    follow(['hips', f'thigh_{n}'])
    F('tassette', [[((s*0.21,0,1.0),(0.13,0.17,0.09)), ((s*0.24,-0.02,0.84),(0.13,0.16,0.09))]], PLATE, 0.035, 240)
    follow(['hips', f'thigh_{n}', f'shin_{n}']); F('jambe', [[((s*0.15,0.02,1.0),0.14), ((s*0.18,-0.05,0.56),0.11), ((s*0.2,0.04,0.2),0.09)]], DARK, tris=240)
    follow([f'shin_{n}']); tube('jambiere', [(s*0.19,-0.04,0.54), (s*0.2,0.02,0.3), (s*0.2,0.05,0.08)], [0.14,0.135,0.125], PLATE, SHADE, 0.13, 0.08, 8)
    ball((s*0.185,-0.12,0.56), 0.085, BRASS)
    follow([f'foot_{n}']); F('pied', [[((s*0.2,0.07,0.08),(0.1,0.11,0.08)), ((s*0.215,-0.16,0.065),(0.105,0.14,0.065))]], SHADE, tris=150)
    follow(['chest', f'upperarm_{n}', f'forearm_{n}']); F('manche', [[((s*0.28,0,1.62),0.13), ((s*0.5,0.07,1.32),0.105), ((s*0.55,-0.02,1.14),0.09)]], DARK, tris=260)
    follow([f'upperarm_{n}'])
    for x, z, r in ((0.38,1.7,0.22), (0.47,1.56,0.185), (0.53,1.43,0.15)): F('spaliere', [[((s*x,0,z),(r,r*1.05,r*0.62))]], PLATE if r != 0.185 else CLOTH, 0.03, 200)
    follow([f'forearm_{n}']); tube('gantelet', [(s*0.515,0.04,1.25), (s*0.55,-0.02,1.12), (s*0.58,-0.08,0.99)], [0.145,0.125,0.11], PLATE, SHADE, 0.11, 0.1, 8)
    follow([f'hand_{n}']); F('main', [[((s*0.585,-0.09,0.97),0.09), ((s*0.595,-0.12,0.9),0.085)]], SHADE, tris=120)
# heaume fermé : fente, crête et défenses
follow(['chest','neck']); tube('gorgerin', [(0,0,1.7), (0,0,1.86)], [0.21,0.17], PLATE, SHADE, 0.12, 0.05, 10)
follow(['head'])
F('heaume', [[((0,0.01,2.12),(0.195,0.21,0.21)), ((0,-0.04,1.97),(0.175,0.2,0.13))], [((0,-0.19,2.1),0.06), ((0,-0.24,1.96),0.045)]], PLATE, 0.028, 620)
F('fente', [[((-0.13,-0.165,2.09),0.04), ((0,-0.225,2.09),0.04), ((0.13,-0.165,2.09),0.04)]], DARK, 0.02, 120)
for s in (-1, 1):
    ball((s*0.075,-0.245,2.092), 0.028, EYES)
    spike((s*0.13,-0.14,1.94), (s*0.23,-0.33,2.06), 0.05, TUSK, 6, (s*0.05,-0.04,-0.07), 6)
spike((0,-0.16,2.26), (0,0.2,2.36), 0.05, BRASS, 5, (0,0,0.08), 6, 0.6, (0,1,0))
follow(['scarf1','scarf2','scarf3'])
F('panache', [[((0,0.02,2.36),0.06), ((0,0.14,2.47),0.1), ((0,0.3,2.45),0.125), ((0,0.45,2.32),0.115), ((0,0.55,2.12),0.06)]], CLOTH, 0.03, 420)
# lance : hampe, garde en cône, long fer
follow(['lance'])
with place(STOW):
    tube('hampe', [(0,-0.75,0), (0,0.35,0), (0,1.5,0)], [0.036,0.045,0.04], LEATHER, BRASS, 0.09, 0.32, 7); ball((0,-0.78,0), 0.06, BRASS)
    tube('garde', [(0,0.16,0), (0,0.3,0), (0,0.52,0)], [0.17,0.13,0.05], BRASS, BRASS, 0.12, 0.08, 9)
    for k in range(3):
        a = 2*math.pi*k/3; d = V((math.cos(a),0,math.sin(a))); spike(V((0,1.42,0)) + d*0.04, V((0,1.24,0)) + d*0.2, 0.05, BRASS, 4)
        spike(V((0,1.6,0)) + d*0.075, V((0,1.95,0)) + d*0.05, 0.035, RUNE, 4)
plate('fer', [(1.4,0.1,1), (1.62,0.17,1), (2.3,0.0,1), (1.62,-0.17,1), (1.4,-0.1,1)], 0.17, STEEL, EDGE, STOW, 0.0)
# écu : y = vers l'ennemi, z = vers le bas ; la main est derrière (y négatif)
follow(['shield'])
bm = bmesh.new(); rows = []
for z, w in ((-0.62,0.3), (-0.5,0.43), (-0.2,0.47), (0.12,0.42), (0.42,0.27), (0.66,0.05)):
    rows.append([bm.verts.new((x*w, 0.2 - 0.17*abs(x)**1.6 - 0.05*(z/0.66)**2, z)) for x in (-1,-0.5,0,0.5,1)])
for p, q in zip(rows, rows[1:]):
    for j in range(4): bm.faces.new((p[j], p[j+1], q[j+1], q[j])).material_index = 1 if j in (1, 2) else 0
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
o = obj('ecu', bm, CLOTH, WHITE); o.data.transform(STOW_S); k = o.modifiers.new('e', 'SOLIDIFY'); k.thickness = 0.07; k.offset = 0; bake(o)
with place(STOW_S):
    rim = [(x*w, 0.2 - 0.17 - 0.05*(z/0.66)**2, z) for x in (-1, 1) for z, w in ((-0.62,0.3), (-0.5,0.43), (-0.2,0.47), (0.12,0.42), (0.42,0.27), (0.66,0.05))]
    tube('bord', rim[:6], [0.045]*6, BRASS, BRASS, 0.1, 0.06, 6); tube('bord', rim[6:], [0.045]*6, BRASS, BRASS, 0.1, 0.06, 6); tube('bord', [rim[0], (0,0.17,-0.66), rim[6]], [0.045]*3, BRASS, BRASS, 0.1, 0.06, 6)
    ball((0,0.23,-0.08), 0.11, BRASS); spike((0,0.26,-0.08), (0,0.46,-0.08), 0.07, TUSK, 6)
    for s in (-1, 1): spike((s*0.12,0.2,-0.2), (s*0.34,0.36,-0.5), 0.07, TUSK, 6, (s*0.1,0.05,0), 6)
    spike((0,0.215,0.08), (0,0.18,0.5), 0.06, RUNE, 4, thin=0.4, wide=(0,1,0))
    tube('poignee', [(-0.12,-0.02,0), (0.12,-0.02,0)], [0.03,0.03], LEATHER, LEATHER, 0.1, 0.1, 6)

LEVEL = dict(grip=(-0.38,-0.06,-0.5), az=4, el=8, edge=0); SHIELD = dict(gripS=(0.34,-0.34,-0.4), azS=22, elS=0, edgeS=0)
READY = LEVEL | SHIELD
hero = Hero(BONES, IK, {'lance': ('', STOW, {'R': 0}), 'shield': ('S', STOW_S, {'L': -0.03})}, **READY)
pose, clip, keyed = hero.pose, hero.clip, hero.keyed
hero.travel(); hero.spells()
FEET = dict(foot_L=(0.08,-0.26,0), foot_R=(-0.1,0.26,0), heel_L=0, heel_R=0); STANCE = FEET | dict(hips=(0,0.02,-0.12), chest=8, pitch=0, twist=-16, yaw=-8, head=0)
clip('guard', 2400, lambda t: pose(t, **STANCE | dict(hips=(0,0.02,-0.12+0.015*wave(t,2400)), el=8+2*wave(t,2400,0.1)), wind=6), 4)
clip('carry', 720, lambda t: hero.run(t, 720, 0.42, 0.18, 12, 6, grip=(-0.38,-0.02,-0.48+0.03*wave(t,360)), el=16+3*wave(t,360), flow=14, wind=8))
# en garde : ramassé derrière l'écu, la lance posée sur son bord
WALL = dict(gripS=(0.1,-0.5,-0.42), azS=0, elS=4, grip=(-0.42,0.06,-0.2), az=6, el=14, hips=(0,0.06,-0.28), chest=20, pitch=0, twist=-6, yaw=-4, head=4, foot_L=(0.08,-0.3,0), foot_R=(-0.12,0.34,0), heel_L=0, heel_R=14)
clip('block', 1200, lambda t: pose(t, **WALL | dict(hips=(0,0.06,-0.28+0.012*wave(t,1200))), wind=5), 4)
clip('block_walk', 760, lambda t: pose(t, **WALL | stride(t, 760, 0.24, 0.1) | dict(hips=(0,0.02,-0.26+0.03*abs(wave(t,760)))), wind=7))
keyed('sheathe', 500, [(0, READY | STANCE), (180, dict(grip=(-0.3,0.0,0.2), el=70, gripS=(0.4,-0.1,-0.2), azS=80)), (400, dict(held=0, heldS=0)), (430, {}), (500, dict(grab_R=0, grab_L=0, chest=2, twist=0, yaw=0))], wind=6)
hero.rolls(440, dict(grip=(-0.32,-0.2,-0.4), az=-90, el=0, gripS=(0.1,-0.46,-0.3), azS=0)); hero.falls({}, (READY, dict(el=30, azS=70), READY))

# --- coups : l'écu reste devant autant qu'il peut, la lance part droit
COCK = dict(grip=(-0.4,0.3,-0.3), az=2, el=2, twist=-46, yaw=-18, chest=8, hips=(-0.03,0.16,-0.2), gripS=(0.24,-0.42,-0.36), azS=20)
HIT = dict(grip=(-0.12,-0.6,-0.26), az=0, el=-2, twist=34, yaw=12, chest=20, hips=(0,-0.2,-0.26), foot_L=(0.08,-0.5,0), foot_R=(-0.1,0.4,0), heel_R=30, gripS=(0.42,-0.1,-0.36), azS=64)
END = READY | STANCE
keyed('thrust1', 1500, [(0, END), (380, COCK), (500, {}), (610, HIT), (750, {}), (950, {}), (1500, END)], flow=8, wind=8)
COCK2 = COCK | dict(grip=(-0.42,0.2,0.06), el=-4, chest=0, hips=(-0.03,0.1,-0.08)); HIT2 = HIT | dict(grip=(-0.12,-0.58,-0.02), el=-10, chest=24)
keyed('thrust2', 1500, [(0, HIT), (380, COCK2), (500, {}), (610, HIT2), (750, {}), (950, {}), (1500, END)], flow=8, wind=8)
keyed('thrust3', 2250, [(0, HIT2), (380, COCK), (500, {}), (610, HIT | dict(hips=(0,-0.08,-0.22), foot_L=(0.08,-0.34,0))), (750, {}), (1100, COCK | dict(hips=(-0.03,0.12,-0.34), chest=14, twist=-54)), (1250, {}), (1370, HIT | dict(hips=(0,-0.3,-0.36), foot_L=(0.08,-0.7,0), chest=26, grip=(-0.08,-0.62,-0.26))), (1500, {}), (1800, {}), (2250, END)], flow=10, wind=8)
keyed('poke', 1500, [(0, WALL), (380, dict(grip=(-0.42,0.26,-0.02), el=0, twist=-20)), (500, {}), (610, dict(grip=(-0.28,-0.52,-0.02), el=-6, twist=16, hips=(0,-0.04,-0.28))), (750, {}), (900, {}), (1500, WALL)], wind=6)
# riposte : l'écu chasse le coup sur le côté, puis tout le corps suit la lance
keyed('counter', 1500, [(0, WALL), (260, COCK | dict(gripS=(0.5,-0.2,-0.2), azS=80, twist=-58, hips=(-0.04,0.2,-0.34), heel_R=0)), (500, dict(hips=(-0.04,0.22,-0.36))), (600, HIT | dict(hips=(0,-0.34,-0.4), foot_L=(0.08,-0.8,0), foot_R=(-0.1,0.5,0), heel_R=44, chest=30, twist=42, grip=(-0.06,-0.62,-0.24), gripS=(0.5,0.1,-0.3), azS=110)), (750, {}), (1050, {}), (1500, END)], flow=26, wind=10)
CHARGE = dict(grip=(-0.36,-0.2,-0.4), az=2, el=0, gripS=(0.2,-0.48,-0.36), azS=10, twist=-10, yaw=0, chest=34, pitch=8, hips=(0,-0.06,-0.2), head=-12)
L_STEP = dict(foot_L=(0.06,-0.55,0), foot_R=(-0.08,0.5,0.1), heel_R=50, heel_L=0); R_STEP = dict(foot_R=(-0.06,-0.55,0), foot_L=(0.08,0.5,0.1), heel_L=50, heel_R=0)
keyed('rush', 3000, [(0, END), (360, COCK | dict(hips=(0,0.2,-0.3), chest=24)), (500, {}), (620, CHARGE | L_STEP), (740, dict(grip=(-0.22,-0.5,-0.32), twist=12)), (1000, dict(CHARGE, hips=(0,-0.06,-0.08))), (1240, R_STEP), (1300, {}), (1490, dict(grip=(-0.22,-0.5,-0.32), twist=12, hips=(0,-0.06,-0.2))),
    (1850, COCK | dict(chest=26)), (2000, L_STEP), (2120, HIT | dict(hips=(0,-0.3,-0.36), foot_L=(0.08,-0.72,0), foot_R=(-0.1,0.45,0), chest=30, pitch=4, head=-8)), (2250, {}), (2500, {}), (3000, END)], flow=34, wind=12)
hero.export(sys.argv[1])
