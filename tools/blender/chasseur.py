# Le chasseur à la grande épée : modèle, squelette et animations. En MÈTRES (les monstres sont agrandis 1,39 fois en jeu).
# Usage : python tools/blender/chasseur.py client/src/maquette3d/assets/chasseur.glb
# Un coup simple = 3 segments de clip : préparation 0-500, frappe 500-750, récupération 750-1500. La vraie entaille en a 5 :
# 0-500, 500-750, 750-1250, 1250-1500, 1500-2250. Le jeu étire chaque segment sur les temps de shared/src/content/greatsword.ts.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

COAT, LINING, LEATHER, DARK = mat('manteau', (44,112,118)), mat('doublure', (26,66,76)), mat('cuir', (112,74,48)), mat('sombre', (46,44,54))
BONE, FUR, BRASS, STEEL, EDGE = mat('os', (232,216,180)), mat('fourrure', (214,200,176)), mat('laiton', (210,158,70)), mat('acier', (112,122,138)), mat('fil', (224,232,240))
SCARF, EYES, RUNE = mat('echarpe', (240,170,52)), mat('yeux', (120,235,255), 3), mat('rune', (90,220,255), 1)

BONES, IK = skeleton()
BACK = blade((-0.36,0.25,1.78), 90, -58, 0)  # rangée en travers du dos, poignée au-dessus de l'épaule droite

# ---------------------------------------------------------------- pièces
follow(['hips','spine','chest'])
F('torse', [[((0,0.02,1.02),(0.22,0.17,0.12)), ((0,0.01,1.25),(0.2,0.155,0.14)), ((0,0,1.5),(0.29,0.19,0.16)), ((0,0,1.64),(0.27,0.16,0.1))]], COAT, tris=700)
follow(['hips']); tube('ceinture', [(0,0.02,1.07),(0,0.02,1.17)], [0.245,0.235], LEATHER, LEATHER, 0.11, 0.06, 10, 1.0)
spike((0,-0.2,1.12), (0,-0.32,1.12), 0.075, BRASS, 6)
# manteau : quatre pans qui suivent les cuisses
for s, n in ((1,'L'), (-1,'R')):
    flap(s*0.05, s*0.25, -0.17, -0.1, 0.62, COAT, ['hips', f'thigh_{n}'])
    flap(s*0.01, s*0.27, 0.19, 0.16, 0.46, COAT, ['hips', f'thigh_{n}'])
    flap(s*0.02, s*0.24, 0.165, 0.13, 0.5, LINING, ['hips', f'thigh_{n}'])
    follow(['hips', f'thigh_{n}', f'shin_{n}'])
    F('jambe', [[((s*0.14,0.02,1.0),0.13), ((s*0.18,-0.05,0.56),0.095), ((s*0.2,0.04,0.2),0.075)]], DARK, tris=260)
    follow([f'shin_{n}']); tube('botte', [(s*0.19,-0.03,0.5), (s*0.2,0.03,0.28), (s*0.2,0.05,0.1)], [0.125,0.115,0.105], LEATHER, LEATHER, 0.14, 0.07, 9)
    spike((s*0.19,-0.13,0.5), (s*0.2,-0.2,0.72), 0.09, BONE, 5, thin=0.5, wide=(1,0,0))  # genouillère
    follow([f'foot_{n}']); F('pied', [[((s*0.2,0.07,0.08),(0.09,0.1,0.08)), ((s*0.215,-0.16,0.06),(0.095,0.13,0.06))]], LEATHER, tris=160)
    # bras : manche, puis gros gantelet d'os
    follow(['chest', f'upperarm_{n}', f'forearm_{n}'])
    F('manche', [[((s*0.27,0,1.62),0.12), ((s*0.5,0.07,1.32),0.095), ((s*0.55,-0.02,1.14),0.085)]], COAT, tris=300)
    follow([f'forearm_{n}']); tube('gantelet', [(s*0.515,0.04,1.25), (s*0.55,-0.02,1.12), (s*0.58,-0.08,1.0)], [0.135,0.115,0.1], BONE, BONE, 0.11, 0.12, 8)
    follow([f'hand_{n}']); F('main', [[((s*0.585,-0.09,0.97),0.085), ((s*0.595,-0.12,0.9),0.08)]], LEATHER, tris=140)
# grande épaulière à gauche (écailles d'os et pointes), petite à droite : la silhouette dit où il regarde
follow(['upperarm_L'])
for i, (x, z, r) in enumerate(((0.36,1.74,0.23), (0.46,1.6,0.2), (0.53,1.47,0.16))): F('plaque', [[((x,0,z),(r,r*1.05,r*0.6))]], BONE if i % 2 == 0 else LEATHER, 0.03, 220)
for y in (-0.12, 0.02, 0.15): spike((0.42,y,1.82), (0.6,y*1.6,2.06), 0.06, BONE, 5, (-0.03,0,0.03))
follow(['upperarm_R']); F('plaque', [[((-0.35,0,1.69),(0.16,0.17,0.1))]], LEATHER, 0.03, 160)
# col de fourrure, écharpe à deux queues
follow(['chest'])
for k in range(16):
    a = 2*math.pi*k/16; d = V((math.sin(a), -math.cos(a), 0)); spike(V((0,0.02,1.7)) + d*0.12, V((0,0.02,1.74 + 0.05*(k % 2))) + d*0.31, 0.085, FUR, 5, (0,0,0.07))
tube('col', [(0,0.01,1.72), (0,0,1.84)], [0.2,0.17], SCARF, SCARF, 0.13, 0.05, 10)
follow(['scarf1','scarf2','scarf3'])
for s in (-1, 1): ribbon([(s*0.06,0.16,1.78), (s*0.09,0.34,1.53), (s*0.12,0.46,1.24), (s*0.16,0.54 if s > 0 else 0.5,0.92 if s > 0 else 1.06)], 0.075, 0.125, SCARF)
# heaume d'os : visière sombre, regard bleu, deux cornes couchées vers l'arrière
follow(['head'])
F('heaume', [[((0,0.0,2.1),(0.2,0.225,0.23)), ((0,-0.07,1.98),(0.16,0.18,0.13))]], BONE, 0.03, 700)
F('visiere', [[((0,-0.17,2.06),(0.15,0.09,0.045))]], DARK, 0.022, 160)
for s in (-1, 1):
    ball((s*0.07,-0.262,2.065), 0.03, EYES)
    spike((s*0.15,-0.04,2.2), (s*0.36,0.36,2.42), 0.085, DARK, 6, (s*0.1,0.0,0.07), 7)
    spike((s*0.1,-0.17,1.95), (s*0.05,-0.3,1.83), 0.05, BONE, 4)
spike((0,-0.2,2.2), (0,0.22,2.44), 0.07, BRASS, 5, (0,-0.02,0.1), 6, 0.4, (0,1,0))
# grande épée à un tranchant, dessinée dans le repère de son os (y = longueur, z = tranchant)
follow(['sword'])
plate('lame', [(0.3,0.24,1), (0.8,0.28,1), (1.4,0.32,1), (1.78,0.24,1), (2.02,-0.08,1), (1.72,-0.18,0), (1.1,-0.17,0), (1.02,-0.24,0), (0.9,-0.15,0), (0.3,-0.18,0)], 0.19, STEEL, EDGE, BACK)  # très épaisse : la caméra la voit souvent par la tranche
with place(BACK):
    for y in (0.5, 0.78, 1.06, 1.34): spike((0,y,-0.05), (0,y+0.22,0.03), 0.07, RUNE, 4, thin=1.9, wide=(0,0,1))  # runes : le jeu les fait briller avec la charge
    spike((0,0.27,0), (0,0.27,0.3), 0.07, BRASS, 6, (0,0.05,0)); spike((0,0.27,0), (0,0.27,-0.26), 0.07, BRASS, 6, (0,0.05,0)); ball((0,0.27,0), 0.085, BRASS)
    tube('poignee', [(0,-0.28,0), (0,0.24,0)], [0.038,0.042], LEATHER, LEATHER, 0.09, 0.1, 7); ball((0,-0.31,0), 0.065, BRASS)

hero = Hero(BONES, IK, {'sword': ('', BACK, {'R': 0.14, 'L': -0.14})}, grip=(-0.06,-0.4,-0.52), az=12, el=32, edge=0)
pose, clip, keyed, SHEATHED = hero.pose, hero.clip, hero.keyed, hero.sheathed
hero.travel(); hero.spells()
clip('guard', 2400, lambda t: pose(t, hips=(0,0.02,-0.1+0.015*wave(t,2400)), chest=9+2*wave(t,2400), twist=-14, el=34+2*wave(t,2400,0.1), wind=5), 4)
clip('carry', 700, lambda t: hero.run(t, 700, 0.42, 0.2, 13, 7, grip=(-0.12,-0.34,-0.54+0.03*wave(t,350)), az=8, el=36+4*wave(t,350), flow=30, wind=8))
keyed('sheathe', 450, [(0, dict(el=34, chest=9)), (140, dict(grip=(-0.2,-0.12,0.3), el=130, chest=2)), (300, dict(held=0, grab_L=0)), (330, dict(grab_R=1)), (450, dict(grab_R=0, chest=0))], wind=6, flow=20)

hero.rolls(500, dict(grip=(-0.2,-0.3,-0.4), az=-90, el=0, grab_L=0, hand_L=(0.3,-0.3,-0.4)))
hero.falls(dict(grab_L=0, hand_L=(0.6,-0.1,-0.2)), (dict(), dict(el=10), dict(el=30)))

# --- coups. Préparation ample et tenue (on doit la lire), frappe brutale, puis l'épée reste au sol : ça pèse.
OVER = dict(grip=(-0.1,0.02,0.42), az=0, el=208, edge=0, chest=-20, pitch=-4, twist=-22, hips=(0,0.12,-0.12), foot_L=(0.06,-0.34,0), foot_R=(-0.08,0.32,0), heel_R=12, head=6)
DOWN = dict(grip=(-0.02,-0.46,-0.46), az=0, el=-26, chest=40, pitch=14, twist=8, hips=(0,-0.2,-0.3), foot_L=(0.08,-0.52,0), foot_R=(-0.08,0.42,0), heel_R=34, head=-14)
LIFT = dict(grip=(-0.06,-0.4,-0.52), az=12, el=30, chest=10, pitch=0, twist=-14, hips=(0,0.02,-0.1), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_R=0, head=0)
fall = [(500, OVER), (560, dict(grip=(-0.06,-0.3,0.4), el=120, chest=0)), (640, dict(grip=(-0.02,-0.5,-0.1), el=30, chest=26)), (720, DOWN), (750, {}), (800, dict(hips=(0,-0.2,-0.34))), (1050, dict(hips=(0,-0.2,-0.28)))]
keyed('draw', 1500, [(0, dict(held=0, grab_L=0, grab_R=0, chest=12)), (150, dict(grab_R=1, twist=-30, hand_L=(0.4,-0.36,-0.2))), (180, {}), (330, dict(held=1, grab_L=1, grip=OVER['grip'], az=0, el=196)), *fall, (1500, LIFT)], flow=26, wind=8)
keyed('chop', 1500, [(0, LIFT), (260, dict(grip=(-0.2,-0.2,0.1), el=110, chest=-6, twist=-26)), (430, OVER), *fall, (1500, LIFT)], flow=20, wind=8)
# entaille puissante : l'épée part loin derrière à droite, buste vrillé, puis traverse en diagonale
WOUND = dict(grip=(-0.36,0.06,0.16), az=-158, el=22, edge=60, twist=-58, yaw=-20, chest=4, pitch=0, hips=(-0.06,0.16,-0.2), foot_L=(0.02,-0.4,0), foot_R=(-0.12,0.36,0), heel_R=0, head=0)
keyed('strong', 1500, [(0, dict(DOWN, edge=20)), (230, dict(grip=(-0.4,-0.24,-0.3), az=-80, el=-6, edge=70, twist=-40, chest=16)), (430, WOUND), (500, {}), (575, dict(grip=(-0.2,-0.44,0.08), az=-70, el=16, twist=-14, yaw=0)),
    (660, dict(grip=(0.08,-0.5,-0.24), az=14, el=-8, twist=24, yaw=12, chest=26)), (740, dict(grip=(0.24,-0.42,-0.46), az=70, el=-20, edge=60, twist=46, yaw=22, chest=34, hips=(0.05,-0.18,-0.32), foot_R=(0.0,-0.3,0), foot_L=(0.1,0.3,0), heel_L=30, head=-8)), (1050, {}), (1500, LIFT | dict(edge=0, yaw=0, heel_L=0))], flow=26, wind=10)
# vraie entaille : ramassé bas à gauche, remontée qui l'arrache du sol, puis tout le poids retombe
LOW = dict(grip=(0.34,-0.06,-0.44), az=152, el=-8, edge=-60, twist=54, yaw=24, chest=22, pitch=8, hips=(0.05,0.14,-0.4), foot_L=(0.12,0.32,0), foot_R=(-0.1,-0.36,0), heel_L=26, heel_R=0, head=-6)
keyed('true', 2250, [(0, dict(grip=(0.24,-0.42,-0.46), az=70, el=-20, edge=-30, twist=46, yaw=22, chest=34, hips=(0.05,-0.18,-0.32), foot_R=(0,-0.3,0), foot_L=(0.1,0.3,0), heel_L=30)), (400, LOW), (500, {}),
    (580, dict(grip=(0.16,-0.42,-0.36), az=80, el=0, twist=20, yaw=0)), (680, dict(grip=(-0.06,-0.5,0.02), az=0, el=36, edge=-20, twist=-14, chest=-4, hips=(0,-0.1,0))), (750, dict(grip=(-0.1,-0.3,0.36), el=84, edge=0, chest=-16, twist=-24, root=(0,0,0.18), foot_L=(0.04,0.1,0.12), foot_R=(-0.04,0.1,0.06), heel_L=40, heel_R=40)),
    (1000, dict(grip=(-0.08,0.04,0.44), el=214, chest=-28, pitch=-8, hips=(0,0.1,0.02), root=(0,0,0.46), foot_L=(0.06,-0.1,0.34), foot_R=(-0.06,0.3,0.24))), (1200, dict(el=222, root=(0,0,0.4))), (1250, {}),
    (1330, dict(grip=(-0.04,-0.36,0.34), el=110, chest=0, root=(0,0,0.24))), (1420, dict(DOWN, grip=(0,-0.48,-0.5), el=-24, chest=48, pitch=20, hips=(0,-0.24,-0.42), root=(0,0,0), foot_L=(0.1,-0.6,0), foot_R=(-0.12,0.4,0), heel_L=0, heel_R=40)), (1500, {}),
    (1560, dict(hips=(0,-0.24,-0.47))), (1800, dict(hips=(0,-0.24,-0.4))), (1950, {}), (2250, LIFT)], flow=34, wind=14)
keyed('sweep', 1500, [(0, LIFT), (380, dict(grip=(-0.42,-0.02,-0.18), az=-142, el=2, edge=90, twist=-56, yaw=-22, chest=10, hips=(-0.05,0.1,-0.2), foot_L=(0.06,-0.32,0), foot_R=(-0.1,0.3,0))), (500, {}), (600, dict(grip=(-0.1,-0.52,-0.2), az=-30, el=-3, twist=0, yaw=0)),
    (740, dict(grip=(0.4,-0.24,-0.2), az=112, el=-2, twist=54, yaw=24, hips=(0.04,-0.06,-0.22))), (950, dict(az=124)), (1500, LIFT | dict(edge=0, yaw=0))], flow=24, wind=12)
keyed('rise', 1500, [(0, dict(grip=(0.4,-0.24,-0.2), az=112, el=-2, edge=90, twist=54, yaw=24, chest=10)), (380, dict(grip=(0.34,-0.14,-0.46), az=126, el=-18, edge=-60, chest=24, hips=(0.04,0,-0.32), foot_L=(0.1,0.28,0), foot_R=(-0.08,-0.28,0))), (500, {}),
    (610, dict(grip=(0.1,-0.5,-0.26), az=40, el=6, twist=10, yaw=0, hips=(0,-0.08,-0.15))), (740, dict(grip=(-0.22,-0.3,0.26), az=-36, el=66, twist=-36, yaw=-12, chest=-14, hips=(0,-0.1,0), heel_L=26)), (950, {}), (1500, LIFT | dict(edge=0, yaw=0, heel_L=0))], flow=24, wind=10)
keyed('tackle', 1500, [(0, OVER), (500, dict(grip=(-0.36,0.02,-0.32), az=-164, el=-6, twist=-40, yaw=-30, chest=16, hips=(0,0.14,-0.26))), (640, dict(twist=-52, yaw=-38, chest=30, pitch=16, hips=(0,-0.26,-0.24), foot_L=(0.04,-0.6,0), foot_R=(-0.08,0.42,0), heel_R=40, head=-10)), (900, {}), (1500, LIFT | dict(yaw=0))], flow=40, wind=12)

hero.export(sys.argv[1])
