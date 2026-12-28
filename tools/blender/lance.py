# Lance : le rempart. Corps commun (hero.py) sous une armure-forteresse : plaques rivetées, énormes épaules et gantelets, cœur et yeux de braise, cape déchirée.
# Usage : python tools/blender/lance.py client/src/maquette3d/assets/lance.glb     (temps des clips : voir hero.py)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

PLATE, SHADE, CLOTH, CORE = mat('armure', (240,230,212)), mat('armure2', (150,130,114)), mat('toile', (196,164,122)), mat('coeur', (255,206,60), 3)
BRASS, DARK, LEATHER = mat('cuivre', (206,104,54)), mat('sombre', (58,50,54)), mat('cuir', (104,68,50))
STEEL, EDGE, EYES, RUNE = mat('acier', (196,190,190)), mat('fil', (252,246,232)), mat('yeux', (255,224,80), 3), mat('rune', (255,190,70), 1)

BONES, IK = skeleton()
STOW = blade((0.24,0.42,1.0), -90, 62, 0); STOW_S = blade((0,0.24,1.36), 180, 0, 0)  # lance en travers, écu à plat dans le dos

body(DARK, DARK, LEATHER, DARK, BRASS, coat=False)
def rivets(pts, m=BRASS, r=0.026):
    for p in pts: ball(p, r, m)
follow(['chest'])  # poitrail en caisson, cœur de braise
block((0,-0.03,1.54), (0.66,0.46,0.34), PLATE, tilt(-6), 0.07); block((0,-0.02,1.72), (0.5,0.4,0.1), SHADE, None, 0.04)
ring((0,-0.275,1.53), (0,1,-0.1), 0.095, 0.028, BRASS, 10); F('coeur', [[((0,-0.255,1.53),(0.075,0.03,0.075))]], CORE, 0.02, 120)
for s in (-1, 1): block((s*0.22,-0.26,1.56), (0.1,0.04,0.03), CORE, tilt(roll=s*18), 0.008)
rivets([(s*0.28,-0.235,z) for s in (-1, 1) for z in (1.43, 1.65)])
follow(['spine']); block((0,-0.01,1.29), (0.44,0.36,0.17), SHADE, None, 0.05)
follow(['hips']); block((0,0.02,1.1), (0.52,0.42,0.13), PLATE, None, 0.04); block((0,-0.2,0.94), (0.2,0.09,0.3), PLATE, tilt(-8), 0.03, 1.15); rivets([(0,-0.255,1.02)], CORE, 0.035)
flap(-0.2, 0.2, 0.22, 0.12, 0.42, CLOTH, ['hips'])
for s, n in ((1,'L'), (-1,'R')):
    follow(['hips', f'thigh_{n}']); block((s*0.24,0.0,0.92), (0.19,0.36,0.3), PLATE, tilt(roll=-s*10), 0.05); rivets([(s*0.34,-0.1,0.86), (s*0.34,0.1,0.86)])
    follow([f'shin_{n}']); block((s*0.2,0.0,0.32), (0.27,0.3,0.36), PLATE, None, 0.05, 1.12); block((s*0.19,-0.14,0.55), (0.2,0.12,0.18), BRASS, None, 0.04)
    follow([f'foot_{n}']); block((s*0.21,-0.07,0.075), (0.27,0.42,0.15), SHADE, None, 0.04)
    # épaule-bastion : une caisse, un disque de cuivre, une fente de braise
    follow([f'upperarm_{n}'])
    block((s*0.54,0,1.75), (0.46,0.58,0.4), PLATE, tilt(roll=s*14), 0.08); block((s*0.55,0,1.97), (0.34,0.42,0.09), SHADE, tilt(roll=s*14), 0.03)
    ring((s*0.77,0,1.69), (1,0,-s*0.25), 0.125, 0.04, BRASS, 10); ball((s*0.76,0,1.69), 0.075, BRASS)
    block((s*0.54,-0.295,1.72), (0.22,0.03,0.05), CORE, tilt(roll=s*14), 0.01); rivets([(s*0.38,-0.285,1.87), (s*0.7,-0.285,1.79)])
    # gantelets de siège
    axis = V((s*0.065,-0.12,-0.25)).normalized(); turn = V((0,0,-1)).rotation_difference(axis).to_matrix().to_4x4()
    follow([f'forearm_{n}']); block((s*0.55,-0.02,1.13), (0.36,0.38,0.33), PLATE, turn, 0.06, 0.85); ring((s*0.515,0.045,1.27), axis, 0.15, 0.035, BRASS, 9); block((s*0.735,-0.03,1.12), (0.04,0.2,0.18), BRASS, turn, 0.015)
    follow([f'hand_{n}']); block((s*0.592,-0.105,0.94), (0.28,0.28,0.2), SHADE, turn, 0.05)
    for k in (-1, 0, 1): block((s*0.592 + k*0.088,-0.25,0.92), (0.078,0.09,0.18), PLATE, turn, 0.018)
# heaume-tour : front fendu en deux créneaux, regard de braise
follow(['neck']); tube('gorgerin', [(0,0,1.72), (0,0,1.92)], [0.2,0.15], DARK, SHADE, 0.1, 0.06, 9)
follow(['head']); block((0,-0.01,2.09), (0.34,0.38,0.32), PLATE, None, 0.05, 0.92)
for s in (-1, 1):
    block((s*0.1,-0.02,2.27), (0.17,0.34,0.15), PLATE, tilt(-6, 0, s*16), 0.03, 0.72); block((s*0.18,-0.03,2.05), (0.07,0.26,0.26), SHADE, None, 0.02)
    block((s*0.078,-0.195,2.1), (0.085,0.035,0.036), EYES, tilt(roll=-s*14), 0.008)
block((0,-0.185,2.1), (0.3,0.03,0.085), DARK, None, 0.01); block((0,-0.19,1.98), (0.18,0.08,0.13), SHADE, None, 0.03); block((0,-0.06,2.25), (0.06,0.34,0.1), BRASS, None, 0.015)
# toile déchirée jetée sur l'épaule gauche, cape en lambeaux
follow(['chest']); F('toile', [[((-0.2,0.15,1.8),(0.14,0.12,0.06)), ((0,0.2,1.8),(0.16,0.09,0.09)), ((0.2,0.15,1.8),(0.14,0.12,0.06))]], CLOTH, 0.035, 240)
follow(['chest','scarf1','scarf2','scarf3'])
ribbon([(0,0.24,1.82),(0,0.32,1.6),(0,0.38,1.4),(0,0.43,1.2)], 0.24, 0.36, CLOTH)  # d'un seul tenant, puis trois lambeaux
for x, low, tip in ((-0.23,0.72,-0.3), (0.01,0.88,0.04), (0.23,0.56,0.32)): spike((x,0.425,1.24), (tip,0.5,low), 0.135, CLOTH, 6, (0,0.01,0), 5, 0.16, (1,0,0))
# lance : hampe, garde en cône, long fer
follow(['lance']); BIG = STOW @ grow(0.16, 1.49, 1.6, 1.6); WALL_S = STOW_S @ Matrix.Diagonal((1.14, 1, 1.14, 1))  # pointe à 3,35 m ; écu un peu plus grand
with place(BIG):
    tube('hampe', [(0,-0.6,0), (0,0.35,0), (0,1.5,0)], [0.036,0.045,0.04], LEATHER, BRASS, 0.09, 0.32, 7); ball((0,-0.63,0), 0.06, BRASS)
    tube('garde', [(0,0.16,0), (0,0.3,0), (0,0.52,0)], [0.17,0.13,0.05], BRASS, BRASS, 0.12, 0.08, 9)
    for k in range(3):
        a = 2*math.pi*k/3; d = V((math.cos(a),0,math.sin(a))); spike(V((0,1.42,0)) + d*0.04, V((0,1.24,0)) + d*0.2, 0.05, BRASS, 4)
        spike(V((0,1.6,0)) + d*0.075, V((0,1.95,0)) + d*0.05, 0.035, RUNE, 4)
plate('fer', [(1.4,0.1,1), (1.62,0.17,1), (2.3,0.0,1), (1.62,-0.17,1), (1.4,-0.1,1)], 0.17, STEEL, EDGE, BIG, 0.0)
# écu : y = vers l'ennemi, z = vers le bas ; la main est derrière (y négatif)
follow(['shield'])
bm = bmesh.new(); rows = []
for z, w in ((-0.62,0.3), (-0.5,0.43), (-0.2,0.47), (0.12,0.42), (0.42,0.27), (0.66,0.05)):
    rows.append([bm.verts.new((x*w, 0.2 - 0.17*abs(x)**1.6 - 0.05*(z/0.66)**2, z)) for x in (-1,-0.5,0,0.5,1)])
for p, q in zip(rows, rows[1:]):
    for j in range(4): bm.faces.new((p[j], p[j+1], q[j+1], q[j])).material_index = 1 if j in (1, 2) else 0
bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
o = obj('ecu', bm, SHADE, PLATE); o.data.transform(WALL_S); k = o.modifiers.new('e', 'SOLIDIFY'); k.thickness = 0.07; k.offset = 0; bake(o)
with place(WALL_S):
    rim = [(x*w, 0.2 - 0.17 - 0.05*(z/0.66)**2, z) for x in (-1, 1) for z, w in ((-0.62,0.3), (-0.5,0.43), (-0.2,0.47), (0.12,0.42), (0.42,0.27), (0.66,0.05))]
    tube('bord', rim[:6], [0.045]*6, BRASS, BRASS, 0.1, 0.06, 6); tube('bord', rim[6:], [0.045]*6, BRASS, BRASS, 0.1, 0.06, 6); tube('bord', [rim[0], (0,0.17,-0.66), rim[6]], [0.045]*3, BRASS, BRASS, 0.1, 0.06, 6)
    ring((0,0.225,-0.08), (0,1,0), 0.15, 0.035, BRASS, 6); block((0,0.225,-0.08), (0.15,0.06,0.15), CORE, tilt(roll=45), 0.02)
    for x, z in ((-0.33,-0.45), (0.33,-0.45), (-0.34,0.05), (0.34,0.05)): ball((x,0.15,z), 0.035, BRASS)
    spike((0,0.215,0.08), (0,0.18,0.5), 0.06, RUNE, 4, thin=0.4, wide=(0,1,0))
    tube('poignee', [(-0.12,-0.02,0), (0.12,-0.02,0)], [0.03,0.03], LEATHER, LEATHER, 0.1, 0.1, 6)

LEVEL = dict(grip=(-0.38,-0.06,-0.5), az=4, el=8, edge=0); SHIELD = dict(gripS=(0.34,-0.34,-0.4), azS=22, elS=0, edgeS=0)
READY = LEVEL | SHIELD
hero = Hero(BONES, IK, {'lance': ('', STOW, {'R': 0}), 'shield': ('S', STOW_S, {'L': -0.03})}, {'lance': (3.35, 0.08)}, **READY)
pose, clip, keyed = hero.pose, hero.clip, hero.keyed
hero.travel(); hero.carving(); hero.gear(); hero.spells()
FEET = dict(foot_L=(0.1,-0.36,0), foot_R=(-0.12,0.32,0), heel_L=0, heel_R=0); STANCE = FEET | dict(roll=0, root=(0,0,0), hips=(0,0.06,-0.24), chest=14, pitch=0, twist=-16, yaw=-8, head=0)
clip('guard', 2400, lambda t: pose(t, **STANCE | dict(hips=(0,0.06,-0.24+0.025*wave(t,2400)), el=8+2*wave(t,2400,0.1)), wind=6), 4)
clip('carry', 720, lambda t: hero.run(t, 720, 0.5, 0.28, 22, 9, grip=(-0.38,-0.02,-0.48+0.03*wave(t,360)), el=16+3*wave(t,360), flow=14, wind=8))
# en garde : ramassé derrière l'écu, la lance posée sur son bord
WALL = dict(gripS=(0.1,-0.5,-0.42), azS=0, elS=4, grip=(-0.42,0.06,-0.2), az=6, el=14, hips=(0,0.08,-0.44), chest=32, pitch=4, twist=-12, yaw=-8, head=-6, root=(0,0,0), foot_L=(0.1,-0.42,0), foot_R=(-0.16,0.48,0), heel_L=0, heel_R=26)
clip('block', 1200, lambda t: pose(t, **WALL | dict(hips=(0,0.08,-0.44+0.02*wave(t,1200))), wind=5), 4)
clip('block_walk', 760, lambda t: pose(t, **WALL | stride(t, 760, 0.24, 0.1) | dict(hips=(0,0.04,-0.4+0.05*abs(wave(t,760)))), wind=7))
# coup bloqué : l'écu lui rentre dans l'épaule, il glisse campé sur ses talons ; garde parfaite : il chasse le coup vers le haut, tout le corps derrière l'écu
keyed('block_hit', 420, [(0, WALL), (50, dict(gripS=(0.12,-0.26,-0.32), elS=20, azS=-10, hips=(0,0.3,-0.5), chest=44, twist=16, head=12, foot_L=(0.1,-0.5,0.08), heel_L=-20, heel_R=0)), (190, dict(hips=(0,0.26,-0.56), foot_L=(0.1,-0.46,0))), (420, WALL)], flow=-34, wind=14)
keyed('parry', 360, [(0, WALL), (40, dict(hips=(0,0.12,-0.52), chest=40)), (110, dict(gripS=(0.2,-0.62,0.16), elS=46, azS=30, hips=(0,-0.2,-0.12), chest=-14, pitch=6, twist=30, yaw=14, head=0, foot_L=(0.1,-0.6,0), heel_R=50)), (190, {}), (360, WALL)], flow=30, wind=14)
keyed('sheathe', 500, [(0, READY | STANCE), (180, dict(grip=(-0.3,0.0,0.2), el=70, gripS=(0.4,-0.1,-0.2), azS=80)), (400, dict(held=0, heldS=0)), (430, {}), (500, dict(grab_R=0, grab_L=0, chest=2, twist=0, yaw=0))], wind=6)
hero.rolls(440, dict(grip=(-0.32,-0.2,-0.4), az=-90, el=0, gripS=(0.1,-0.46,-0.3), azS=0)); hero.falls({}, (READY, dict(el=30, azS=70), READY))

# --- coups : l'écu reste devant autant qu'il peut, la lance part droit ; il s'assoit sur sa jambe arrière, puis toute la jambe, la hanche et l'épaule passent dans la pointe
COCK = dict(grip=(-0.4,0.34,-0.3), az=2, el=2, twist=-64, yaw=-34, roll=0, pitch=0, head=0, chest=8, hips=(-0.05,0.3,-0.34), foot_L=(0.08,-0.28,0.14), foot_R=(-0.12,0.44,0), heel_L=-14, heel_R=0, gripS=(0.24,-0.42,-0.36), azS=20)
HIT = dict(grip=(-0.12,-0.4,-0.28), az=0, el=-2, twist=50, yaw=28, chest=32, pitch=10, head=-12, hips=(0,-0.34,-0.4), foot_L=(0.08,-0.76,0), foot_R=(-0.1,0.46,0), heel_L=0, heel_R=52, gripS=(0.42,-0.1,-0.36), azS=64)
END = READY | STANCE
keyed('thrust1', 1500, [(0, END), (380, COCK), (500, {}), (610, HIT), (750, {}), (860, dict(hips=(0,-0.34,-0.46))), (1010, {}), (1500, END)], flow=16, wind=8)
COCK2 = COCK | dict(grip=(-0.42,0.2,0.06), el=-6, chest=-10, hips=(-0.04,0.24,-0.12)); HIT2 = HIT | dict(grip=(-0.12,-0.44,-0.02), el=-12, chest=34, hips=(0,-0.34,-0.26))
keyed('thrust2', 1500, [(0, HIT), (380, COCK2), (500, {}), (610, HIT2), (750, {}), (860, dict(hips=(0,-0.34,-0.32))), (1010, {}), (1500, END)], flow=16, wind=8)
keyed('thrust3', 2250, [(0, HIT2), (380, COCK), (500, {}), (610, HIT | dict(hips=(0,-0.16,-0.26), foot_L=(0.08,-0.46,0), chest=22)), (750, {}), (1100, COCK | dict(hips=(-0.05,0.3,-0.5), chest=20, twist=-72, yaw=-40)), (1250, {}), (1370, HIT | dict(hips=(0,-0.42,-0.5), foot_L=(0.08,-0.94,0), foot_R=(-0.12,0.52,0), heel_R=60, chest=40, twist=56, yaw=34, grip=(-0.06,-0.52,-0.24))), (1500, {}), (1600, dict(hips=(0,-0.42,-0.56))), (1800, {}), (2250, END)], flow=22, wind=8)
keyed('poke', 1500, [(0, WALL), (380, dict(grip=(-0.42,0.3,-0.02), el=0, twist=-34, yaw=-14, hips=(0,0.18,-0.4))), (500, {}), (610, dict(grip=(-0.28,-0.42,-0.04), el=-6, twist=26, yaw=10, chest=28, hips=(0,-0.16,-0.36), foot_L=(0.08,-0.5,0), heel_R=36)), (750, {}), (900, {}), (1500, WALL)], wind=6)
# triple riposte : l'écu chasse le coup sur le côté, deux estocs secs un pas après l'autre, puis il empale de tout son poids et soulève
OPEN = dict(gripS=(0.52,-0.1,-0.22), azS=92)
keyed('counter', 1500, [(0, WALL), (240, COCK | dict(gripS=(0.56,-0.28,-0.12), azS=100, twist=-58, yaw=-24, hips=(-0.05,0.32,-0.46), heel_R=0)), (500, dict(hips=(-0.05,0.34,-0.5))), (600, HIT | OPEN | dict(hips=(0,-0.42,-0.48), foot_L=(0.08,-0.92,0), foot_R=(-0.1,0.5,0), heel_R=58, chest=40, twist=58, yaw=32, grip=(-0.06,-0.5,-0.24))), (750, {}), (1000, {}), (1500, END)], flow=22, wind=10)
keyed('counter2', 1500, [(0, HIT | OPEN), (330, COCK2 | OPEN | dict(twist=-70, yaw=-36, chest=-16, hips=(-0.04,0.22,-0.1), grip=(-0.44,0.28,0.14), el=-10, foot_L=(0.08,-0.24,0.28))), (500, {}), (600, HIT2 | OPEN | dict(hips=(0,-0.4,-0.36), foot_L=(0.08,-0.86,0), foot_R=(-0.1,0.48,0), heel_R=56, chest=42, twist=58, yaw=32, grip=(-0.04,-0.64,0.04), el=-16)), (750, {}), (1000, {}), (1500, END)], flow=20, wind=10)
keyed('counter3', 1500, [(0, HIT2 | OPEN | dict(spin=0)), (60, dict(spin=10, hips=(0,-0.2,-0.4))), (190, READY | STANCE | OPEN | dict(spin=-190, hips=(0,0,-0.3), chest=20, twist=0, foot_L=(0.1,-0.2,0), foot_R=(-0.1,0.24,0.12), heel_L=30)), (340, COCK | dict(spin=-360, grip=(-0.44,0.44,-0.2), el=6, twist=-66, yaw=-30, chest=-4, hips=(-0.05,0.34,-0.36), foot_L=(0.08,-0.2,0.12), foot_R=(-0.1,0.42,0), gripS=(0.4,-0.36,-0.2), azS=60)), (500, dict(hips=(-0.05,0.38,-0.42), foot_L=(0.08,-0.24,0.16))),
    (590, HIT | dict(hips=(0,-0.5,-0.54), foot_L=(0.08,-1.02,0), foot_R=(-0.12,0.58,0), heel_R=64, chest=46, twist=60, yaw=34, grip=(-0.02,-0.72,-0.2), el=0, gripS=(0.58,0.16,-0.24), azS=122)), (750, {}), (890, dict(el=30, chest=-8, pitch=-6, grip=(-0.06,-0.58,0.1), hips=(0,-0.2,-0.2), foot_L=(0.08,-0.7,0), head=6)), (1080, {}), (1500, END | dict(spin=-360))], flow=44, wind=14)
# revers : le coup tenu, l'écu cogne vers l'avant et la lance suit au ras du bord
keyed('reply', 1500, [(0, WALL), (260, COCK | dict(gripS=(0.16,-0.36,-0.3), azS=-6, twist=-56, hips=(-0.04,0.26,-0.42))), (400, dict(gripS=(0.2,-0.6,-0.2), azS=20, twist=-44, hips=(-0.03,0.06,-0.34), chest=24)), (500, {}), (610, HIT | dict(gripS=(0.46,-0.24,-0.28), azS=70, hips=(0,-0.38,-0.44), foot_L=(0.08,-0.84,0), chest=36, twist=54)), (750, {}), (930, {}), (1500, END)], flow=14, wind=8)
CHARGE = dict(grip=(-0.36,-0.2,-0.4), az=2, el=0, gripS=(0.2,-0.48,-0.36), azS=10, twist=-10, yaw=0, chest=34, pitch=8, hips=(0,-0.06,-0.2), head=-12)
L_STEP = dict(foot_L=(0.06,-0.55,0), foot_R=(-0.08,0.5,0.1), heel_R=50, heel_L=0); R_STEP = dict(foot_R=(-0.06,-0.55,0), foot_L=(0.08,0.5,0.1), heel_L=50, heel_R=0)
keyed('rush', 3000, [(0, END), (360, COCK | dict(hips=(0,0.2,-0.3), chest=24)), (500, {}), (620, CHARGE | L_STEP), (740, dict(grip=(-0.22,-0.5,-0.32), twist=12)), (1000, dict(CHARGE, hips=(0,-0.06,-0.08))), (1240, R_STEP), (1300, {}), (1490, dict(grip=(-0.22,-0.5,-0.32), twist=12, hips=(0,-0.06,-0.2))),
    (1850, COCK | dict(chest=26)), (2000, L_STEP), (2120, HIT | dict(hips=(0,-0.3,-0.36), foot_L=(0.08,-0.72,0), foot_R=(-0.1,0.45,0), chest=30, pitch=4, head=-8)), (2250, {}), (2500, {}), (3000, END)], flow=34, wind=12)
# rupture : il plante l'écu de côté, recule la lance au bout du bras, puis l'enfonce de tout son poids
DEEP = COCK | dict(grip=(-0.42,0.42,-0.12), el=0, twist=-74, yaw=-40, chest=-4, hips=(-0.05,0.38,-0.44), foot_L=(0.08,-0.26,0.24), gripS=(0.46,-0.24,-0.3), azS=70)
keyed('rupture', 1500, [(0, END), (360, DEEP), (500, dict(hips=(-0.05,0.4,-0.5))), (600, HIT | dict(hips=(0,-0.46,-0.5), foot_L=(0.08,-0.98,0), foot_R=(-0.12,0.54,0), heel_R=62, chest=44, twist=58, yaw=32, grip=(-0.04,-0.64,-0.2), gripS=(0.52,0.06,-0.3), azS=100)), (750, {}), (930, dict(el=8, chest=28)), (1080, {}), (1500, END)], flow=26, wind=10)
# perce-rempart : tapi derrière l'écu, la lance couchée contre la hanche, quatre foulées à travers le monstre, puis tout le corps passe dans la pointe et il finit sa course en glissant
RAM = CHARGE | dict(grip=(-0.34,-0.34,-0.34), chest=44, pitch=14, hips=(0,-0.16,-0.3), head=-22, gripS=(0.24,-0.5,-0.3), azS=24)
keyed('drive', 4500, [(0, END), (280, COCK | dict(hips=(-0.02,0.3,-0.44), chest=34, grip=(-0.42,0.34,-0.42), twist=-52, gripS=(0.16,-0.4,-0.34), azS=4, head=-16)), (500, dict(hips=(-0.02,0.36,-0.52), chest=40)),
    (640, RAM | L_STEP), (750, {}), (1000, dict(RAM, hips=(0,-0.16,-0.18))), (1360, RAM | R_STEP), (1500, {}), (1750, dict(RAM, hips=(0,-0.16,-0.18))), (2110, RAM | L_STEP), (2250, {}), (2500, dict(RAM, hips=(0,-0.16,-0.18))), (2860, RAM | R_STEP), (3000, {}),
    (3260, COCK | dict(chest=30, twist=-60, hips=(-0.04,0.1,-0.34), foot_L=(0.06,-0.4,0.14), foot_R=(-0.08,0.3,0))), (3500, {}), (3600, HIT | dict(hips=(0,-0.46,-0.48), foot_L=(0.08,-0.96,0), foot_R=(-0.12,0.6,0), heel_R=52, chest=40, twist=52, yaw=18, pitch=6, head=-14, grip=(-0.02,-0.66,-0.22), gripS=(0.6,0.18,-0.24), azS=124)), (3750, {}),
    (3980, dict(hips=(0,-0.4,-0.5), chest=30, el=6)), (4150, {}), (4500, END)], flow=46, wind=16)
hero.export(sys.argv[1])
