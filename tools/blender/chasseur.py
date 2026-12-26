# Grande épée : manteau clair, yeux bandés de bleu, deux longues couettes, fourrure et cuivre. Modèle, squelette et animations. En MÈTRES (les monstres sont agrandis 1,39 fois en jeu).
# Usage : python tools/blender/chasseur.py client/src/maquette3d/assets/chasseur.glb
# Un coup simple = 3 segments de clip : préparation 0-500, frappe 500-750, récupération 750-1500. La vraie entaille en a 5 :
# 0-500, 500-750, 750-1250, 1250-1500, 1500-2250. Le jeu étire chaque segment sur les temps de shared/src/content/greatsword.ts.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero import *

COAT, LINING, LEATHER, DARK = mat('manteau', (232,220,200)), mat('doublure', (52,72,176)), mat('cuir', (122,74,48)), mat('sombre', (50,42,52))
QUILT, FUR, BRASS, STEEL, EDGE = mat('matelasse', (198,180,158)), mat('fourrure', (250,238,214)), mat('cuivre', (218,132,62)), mat('acier', (142,148,174)), mat('fil', (240,240,244))
SKIN, HAIR, TIPS, RUNE = mat('peau', (240,196,164)), mat('cheveux', (118,54,44)), mat('pointes', (236,128,58)), mat('rune', (255,176,84), 1)

BONES, IK = skeleton()
# les os d'écharpe portent les deux longues couettes
BONES |= {'scarf1': ((0,0.1,2.26), (0,0.32,2.02), 'head'), 'scarf2': ((0,0.32,2.02), (0,0.46,1.62), 'scarf1'), 'scarf3': ((0,0.46,1.62), (0,0.5,1.1), 'scarf2')}
BACK = blade((-0.46,0.28,1.95), 90, -46, 0)  # rangée en travers du dos, poignée au-dessus de l'épaule droite

# ---------------------------------------------------------------- pièces
body(COAT, LINING, LEATHER, DARK, BRASS, long=0.16)
follow(['hips']); flap(-0.1, 0.1, -0.2, -0.1, 0.56, LINING, ['hips'])  # pan bleu entre les deux pans du manteau
follow(['spine','chest'])
tube('corselet', [(0,0.01,1.16), (0,0.005,1.36)], [0.225,0.235], LEATHER, LEATHER, 0.1, 0.05, 12)
for z in (1.2, 1.3): ring((0,0.005,z), (0,0,1), 0.235, 0.014, BRASS, 14)
follow(['hips'])  # cartouche de cuivre à la ceinture, sacoche de l'autre côté
tube('cartouche', [(-0.27,-0.12,1.16), (-0.18,-0.34,0.98)], [0.075,0.075], BRASS, BRASS, 0.09, 0.14, 8)
block((0.27,-0.09,1.02), (0.13,0.15,0.17), LEATHER)
for s, n in ((1,'L'), (-1,'R')):
    follow(['hips', f'thigh_{n}']); F('basque', [[((s*0.19,0.01,1.0),(0.12,0.18,0.1)), ((s*0.27,0.02,0.72),(0.075,0.2,0.16))]], COAT, 0.035, 240)  # le manteau s'évase sur les côtés
    follow([f'shin_{n}']); ring((s*0.19,-0.03,0.5), (0,0,1), 0.125, 0.025, BRASS, 9)
    follow([f'upperarm_{n}'])  # épaule bouffante matelassée, sangle de cuir
    F('epaule', [[((s*0.34,0,1.68),(0.17,0.175,0.15)), ((s*0.42,0.03,1.54),(0.14,0.15,0.12))]], QUILT, 0.03, 260)
    ring((s*0.455,0.05,1.43), (s*0.2,0.07,-0.3), 0.115, 0.03, LEATHER, 9)
    bracer(n, LEATHER, BRASS)
    follow([f'forearm_{n}']); fur((s*0.515,0.04,1.25), (s*0.08,-0.15,-0.32), 0.13, 0.1, FUR)
follow(['chest']); tube('col', [(0,0.01,1.7), (0,0,1.85)], [0.16,0.135], COAT, QUILT, 0.13, 0.08, 10)
# visage, yeux bandés de bleu ; frange sombre, deux couettes démesurées qui virent à l'orange
face(SKIN)
tube('bandeau', [(0,-0.045,2.04), (0,-0.04,2.13)], [0.185,0.182], LINING, LINING, 0.09, 0.03, 12)
spike((0,-0.215,2.085), (0,-0.25,2.085), 0.032, RUNE, 4)
F('cheveux', [[((0,0.01,2.19),(0.195,0.2,0.13)), ((0,0.09,2.05),(0.18,0.135,0.17))]], HAIR, 0.028, 360)
locks([((x,-0.14,2.27), (x*1.15,-0.225,2.1 + 0.03*abs(i-2)), 0.062, (0,-0.05,0.03)) for i, x in enumerate((-0.14,-0.07,0,0.07,0.14))]
    + [((s*0.17,-0.06,2.16), (s*0.19,-0.11,1.84), 0.055, (s*0.03,0,0)) for s in (-1, 1)], HAIR)
for s in (-1, 1):
    fur((s*0.2,0.08,2.27), (s*1,0.6,0.1), 0.05, 0.06, FUR, 7)
    follow(['head','scarf1','scarf2','scarf3'])
    root = [(s*0.2,0.1,2.27), (s*0.42,0.24,2.24), (s*0.54,0.36,1.98), (s*0.56,0.44,1.68)]; end = [(s*0.56,0.44,1.7), (s*0.56,0.47,1.42), (s*0.64,0.5,1.16), (s*0.78,0.54,1.02)]
    tube('couette', root, [0.05,0.085,0.1,0.1], HAIR, HAIR, 0.16, 0.05, 7); tube('couette', end, [0.1,0.1,0.075,0.012], TIPS, TIPS, 0.14, 0.08, 7)
    for (x, y, z), (u, v, w) in (((0.56,0.46,1.5),(0.76,0.6,1.28)), ((0.57,0.47,1.36),(0.48,0.56,0.98)), ((0.52,0.36,2.0),(0.7,0.44,1.78))): spike((s*x,y,z), (s*u,v,w), 0.06, TIPS, 5, (0,0,-0.06))
    follow(['head'])
# grande épée à un tranchant, dessinée dans le repère de son os (y = longueur, z = tranchant)
follow(['sword']); BIG = BACK @ grow(0.24, 1.27, 1.45, 1.25)  # pointe à 2,5 m de la poignée
plate('lame', [(0.3,0.24,1), (0.8,0.28,1), (1.4,0.32,1), (1.78,0.24,1), (2.02,-0.08,1), (1.72,-0.18,0), (1.1,-0.17,0), (1.02,-0.24,0), (0.9,-0.15,0), (0.3,-0.18,0)], 0.19, STEEL, EDGE, BIG)  # très épaisse : la caméra la voit souvent par la tranche
with place(BIG):
    for y in (0.5, 0.78, 1.06, 1.34): spike((0,y,-0.05), (0,y+0.22,0.03), 0.07, RUNE, 4, thin=1.9, wide=(0,0,1))  # runes : le jeu les fait briller avec la charge
    ball((0,0.27,0), 0.085, BRASS)  # garde ajourée : deux boucles de cuivre et leurs pointes
    for k in (-1, 1):
        tube('garde', [(0,0.3,k*0.04), (0,0.4,k*0.2), (0,0.27,k*0.3), (0,0.12,k*0.2), (0,0.16,k*0.05)], [0.034,0.036,0.034,0.03,0.026], BRASS, BRASS, 0.09, 0.05, 6)
        spike((0,0.32,k*0.27), (0,0.5,k*0.36), 0.045, BRASS, 5)
with place(BACK):
    tube('poignee', [(0,-0.28,0), (0,0.24,0)], [0.038,0.042], LEATHER, LEATHER, 0.09, 0.1, 7); ball((0,-0.31,0), 0.065, BRASS)

hero = Hero(BONES, IK, {'sword': ('', BACK, {'R': 0.14, 'L': -0.14})}, {'sword': (2.5, 0.12)}, grip=(-0.06,-0.4,-0.52), az=12, el=32, edge=0)
pose, clip, keyed, SHEATHED = hero.pose, hero.clip, hero.keyed, hero.sheathed
hero.travel(); hero.carving(); hero.spells()
clip('guard', 2400, lambda t: pose(t, hips=(0,0.02,-0.1+0.015*wave(t,2400)), chest=9+2*wave(t,2400), twist=-14, el=34+2*wave(t,2400,0.1), wind=5), 4)
clip('carry', 700, lambda t: hero.run(t, 700, 0.42, 0.2, 13, 7, grip=(-0.12,-0.34,-0.54+0.03*wave(t,350)), az=8, el=36+4*wave(t,350), flow=30, wind=8))
keyed('sheathe', 450, [(0, dict(el=34, chest=9)), (140, dict(grip=(-0.2,-0.12,0.3), el=130, chest=2)), (300, dict(held=0, grab_L=0)), (330, dict(grab_R=1)), (450, dict(grab_R=0, chest=0))], wind=6, flow=20)

hero.rolls(500, dict(grip=(-0.2,-0.3,-0.4), az=-90, el=0, grab_L=0, hand_L=(0.3,-0.3,-0.4)))
hero.falls(dict(grab_L=0, hand_L=(0.6,-0.1,-0.2)), (dict(), dict(el=10), dict(el=30)))

# --- coups. Préparation ample et tenue (on doit la lire), frappe brutale, puis l'épée reste au sol : ça pèse.
OVER = dict(grip=(-0.1,0.02,0.42), az=0, el=208, edge=0, chest=-20, pitch=-4, twist=-22, hips=(0,0.12,-0.12), foot_L=(0.06,-0.34,0), foot_R=(-0.08,0.32,0), heel_R=12, head=6)
DOWN = dict(grip=(-0.02,-0.46,-0.46), az=0, el=-26, chest=40, pitch=14, twist=8, hips=(0,-0.2,-0.3), foot_L=(0.08,-0.52,0), foot_R=(-0.08,0.42,0), heel_R=34, head=-14)
LIFT = dict(grip=(-0.06,-0.4,-0.52), az=12, el=30, chest=10, pitch=0, twist=-14, hips=(0,0.02,-0.1), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_R=0, head=0)
fall = [(500, OVER), (560, dict(grip=(-0.06,-0.3,0.4), el=120, chest=0)), (640, dict(grip=(-0.02,-0.5,-0.1), el=30, chest=26)), (720, DOWN), (750, {}), (800, dict(hips=(0,-0.2,-0.36))), (1080, dict(hips=(0,-0.2,-0.3))),
    (1260, dict(grip=(-0.04,-0.34,-0.5), el=-22, chest=20, pitch=4, hips=(0,0.12,-0.26), head=-4))]  # la pointe reste plantée, il tire tout son poids en arrière pour l'arracher
keyed('draw', 1500, [(0, dict(held=0, grab_L=0, grab_R=0, chest=12)), (150, dict(grab_R=1, twist=-30, hand_L=(0.4,-0.36,-0.2))), (180, {}), (330, dict(held=1, grab_L=1, grip=OVER['grip'], az=0, el=196)), *fall, (1500, LIFT)], flow=26, wind=8)
keyed('chop', 1500, [(0, LIFT), (110, dict(hips=(0,0.04,-0.24), chest=24, el=20)), (290, dict(grip=(-0.2,-0.2,0.1), el=110, chest=-6, twist=-26)), (430, OVER), *fall, (1500, LIFT)], flow=20, wind=8)
# entaille puissante : l'épée part loin derrière à droite, buste vrillé, puis traverse en diagonale
WOUND = dict(grip=(-0.36,0.06,0.16), az=-158, el=22, edge=60, twist=-58, yaw=-20, chest=4, pitch=0, hips=(-0.06,0.16,-0.2), foot_L=(0.02,-0.4,0), foot_R=(-0.12,0.36,0), heel_R=0, head=0)
keyed('strong', 1500, [(0, dict(DOWN, edge=20)), (230, dict(grip=(-0.4,-0.24,-0.3), az=-80, el=-6, edge=70, twist=-40, chest=16)), (430, WOUND), (500, {}), (575, dict(grip=(-0.2,-0.44,0.08), az=-70, el=16, twist=-14, yaw=0)),
    (660, dict(grip=(0.08,-0.5,-0.24), az=14, el=-8, twist=24, yaw=12, chest=26)), (740, dict(grip=(0.24,-0.42,-0.46), az=70, el=-20, edge=60, twist=46, yaw=22, chest=34, hips=(0.05,-0.18,-0.32), foot_R=(0.0,-0.3,0), foot_L=(0.1,0.3,0), heel_L=30, head=-8)), (1080, {}), (1270, dict(grip=(0.2,-0.3,-0.46), chest=18, hips=(0.04,0.06,-0.26))), (1500, LIFT | dict(edge=0, yaw=0, heel_L=0))], flow=26, wind=10)
# vraie entaille : ramassé bas à gauche, remontée qui l'arrache du sol, puis tout le poids retombe
LOW = dict(grip=(0.34,-0.06,-0.44), az=152, el=-8, edge=-60, twist=54, yaw=24, chest=22, pitch=8, hips=(0.05,0.14,-0.4), foot_L=(0.12,0.32,0), foot_R=(-0.1,-0.36,0), heel_L=26, heel_R=0, head=-6)
keyed('true', 2250, [(0, dict(grip=(0.24,-0.42,-0.46), az=70, el=-20, edge=-30, twist=46, yaw=22, chest=34, hips=(0.05,-0.18,-0.32), foot_R=(0,-0.3,0), foot_L=(0.1,0.3,0), heel_L=30)), (400, LOW), (500, {}),
    (580, dict(grip=(0.16,-0.42,-0.36), az=80, el=0, twist=20, yaw=0)), (680, dict(grip=(-0.06,-0.5,0.02), az=0, el=36, edge=-20, twist=-14, chest=-4, hips=(0,-0.1,0))), (750, dict(grip=(-0.1,-0.3,0.36), el=84, edge=0, chest=-16, twist=-24, root=(0,0,0.18), foot_L=(0.04,0.1,0.12), foot_R=(-0.04,0.1,0.06), heel_L=40, heel_R=40)),
    (1000, dict(grip=(-0.08,0.04,0.44), el=214, chest=-28, pitch=-8, hips=(0,0.1,0.02), root=(0,0,0.46), foot_L=(0.06,-0.1,0.34), foot_R=(-0.06,0.3,0.24))), (1200, dict(el=222, root=(0,0,0.4))), (1250, {}),
    (1330, dict(grip=(-0.04,-0.36,0.34), el=110, chest=0, root=(0,0,0.24))), (1420, dict(DOWN, grip=(0,-0.48,-0.5), el=-24, chest=48, pitch=20, hips=(0,-0.24,-0.42), root=(0,0,0), foot_L=(0.1,-0.6,0), foot_R=(-0.12,0.4,0), heel_L=0, heel_R=40)), (1500, {}),
    (1560, dict(hips=(0,-0.24,-0.47))), (1840, dict(hips=(0,-0.24,-0.42))), (2030, dict(grip=(-0.04,-0.34,-0.5), el=-22, chest=22, pitch=4, hips=(0,0.12,-0.28), head=-4)), (2250, LIFT)], flow=34, wind=14)
keyed('sweep', 1500, [(0, LIFT), (380, dict(grip=(-0.42,-0.02,-0.18), az=-142, el=2, edge=90, twist=-56, yaw=-22, chest=10, hips=(-0.05,0.1,-0.2), foot_L=(0.06,-0.32,0), foot_R=(-0.1,0.3,0))), (500, {}), (600, dict(grip=(-0.1,-0.52,-0.2), az=-30, el=-3, twist=0, yaw=0)),
    (740, dict(grip=(0.4,-0.24,-0.2), az=112, el=-2, twist=54, yaw=24, hips=(0.04,-0.06,-0.22))), (950, dict(az=124)), (1500, LIFT | dict(edge=0, yaw=0))], flow=24, wind=12)
keyed('rise', 1500, [(0, dict(grip=(0.4,-0.24,-0.2), az=112, el=-2, edge=90, twist=54, yaw=24, chest=10)), (380, dict(grip=(0.34,-0.14,-0.46), az=126, el=-18, edge=-60, chest=24, hips=(0.04,0,-0.32), foot_L=(0.1,0.28,0), foot_R=(-0.08,-0.28,0))), (500, {}),
    (610, dict(grip=(0.1,-0.5,-0.26), az=40, el=6, twist=10, yaw=0, hips=(0,-0.08,-0.15))), (740, dict(grip=(-0.22,-0.3,0.26), az=-36, el=66, twist=-36, yaw=-12, chest=-14, hips=(0,-0.1,0), heel_L=26)), (950, {}), (1500, LIFT | dict(edge=0, yaw=0, heel_L=0))], flow=24, wind=10)
keyed('tackle', 1500, [(0, OVER), (500, dict(grip=(-0.36,0.02,-0.32), az=-164, el=-6, twist=-40, yaw=-30, chest=16, hips=(0,0.14,-0.26))), (640, dict(twist=-52, yaw=-38, chest=30, pitch=16, hips=(0,-0.26,-0.24), foot_L=(0.04,-0.6,0), foot_R=(-0.08,0.42,0), heel_R=40, head=-10)), (900, {}), (1500, LIFT | dict(yaw=0))], flow=40, wind=12)

# brise-montagne (coup ultime) : il s'enroule jusqu'à tourner le dos, traverse en diagonale, laisse la lame l'emporter en l'air, et l'abat à deux genoux
COIL = dict(WOUND, grip=(-0.4,0.1,0.06), az=-172, el=10, twist=-68, yaw=-34, chest=12, hips=(-0.08,0.2,-0.36), foot_L=(0.02,-0.5,0), foot_R=(-0.14,0.42,0), heel_R=0)
keyed('cross', 2250, [(0, LIFT), (130, dict(hips=(0,0.04,-0.28), chest=26, el=16)), (330, dict(WOUND)), (460, COIL), (500, {}), (590, dict(grip=(-0.2,-0.46,0.06), az=-70, el=14, twist=-14, yaw=0)),
    (670, dict(grip=(0.08,-0.54,-0.24), az=14, el=-8, twist=28, yaw=14, chest=30, hips=(0,-0.16,-0.26))), (750, dict(grip=(0.28,-0.42,-0.4), az=82, el=-18, edge=30, twist=54, yaw=28, chest=32, hips=(0.06,-0.18,-0.4), foot_R=(0,-0.3,0), foot_L=(0.1,0.3,0), heel_L=30, head=-8)),
    (860, dict(LOW)), (960, dict(grip=(-0.02,-0.48,0.04), az=20, el=40, edge=-10, twist=0, yaw=0, chest=-4, hips=(0,-0.1,0), root=(0,0,0.3), foot_L=(0.04,0.1,0.2), foot_R=(-0.04,0.14,0.1), heel_L=40, heel_R=40)),
    (1120, dict(grip=(-0.08,0.06,0.46), az=0, el=218, edge=0, chest=-32, pitch=-10, twist=-10, hips=(0,0.12,0.02), root=(0,0,0.95), foot_L=(0.08,0.06,0.62), foot_R=(-0.08,0.4,0.5))), (1220, dict(el=226, root=(0,0,0.9))), (1250, {}),
    (1340, dict(grip=(-0.04,-0.36,0.34), el=110, chest=4, root=(0,0,0.5))), (1430, dict(DOWN, grip=(0,-0.5,-0.54), el=-22, chest=54, pitch=22, twist=0, hips=(0,-0.24,-0.56), root=(0,0,0), foot_L=(0.12,-0.62,0), foot_R=(-0.12,0.44,0), heel_L=0, heel_R=56, head=-16)), (1500, {}),
    (1570, dict(hips=(0,-0.24,-0.62))), (1860, dict(hips=(0,-0.24,-0.54))), (2050, dict(grip=(-0.04,-0.34,-0.5), el=-22, chest=22, pitch=4, hips=(0,0.12,-0.28), head=-4)), (2250, LIFT)], flow=36, wind=16)

# rupture : l'épée ramenée à hauteur d'épaule, pointe devant, puis tout le corps la plante dans la plaie et la tourne
AIMED = dict(grip=(-0.3,0.2,0.12), az=4, el=2, edge=90, twist=-52, yaw=-20, chest=6, pitch=0, hips=(-0.04,0.2,-0.26), foot_L=(0.04,-0.42,0), foot_R=(-0.12,0.42,0), heel_R=0, head=0)
STAB = dict(grip=(-0.06,-0.62,-0.06), az=0, el=-4, twist=30, yaw=12, chest=26, pitch=10, hips=(0,-0.3,-0.32), foot_L=(0.06,-0.76,0), foot_R=(-0.1,0.5,0), heel_R=46, head=-10)
keyed('rupture', 1500, [(0, LIFT), (260, dict(grip=(-0.22,-0.1,-0.1), el=16, edge=60, twist=-34)), (420, AIMED), (500, dict(grip=(-0.32,0.26,0.13))), (590, STAB), (750, dict(edge=20)), (900, dict(edge=-10, hips=(0,-0.3,-0.36))), (1120, dict(grip=(-0.08,-0.36,-0.14), chest=12, hips=(0,-0.12,-0.24), el=6)), (1500, LIFT | dict(edge=0, yaw=0))], flow=26, wind=10)
# duel de force : la lame en travers, tranchant vers la gueule. Ce n'est pas un geste mais une échelle : 0 = il plie, 1000 = il l'emporte ; le jeu choisit l'instant.
BRACED = dict(grip=(-0.42,-0.44,-0.02), az=84, el=12, edge=-90, twist=-6, yaw=0, chest=8, pitch=4, hips=(0,-0.02,-0.26), foot_L=(0.08,-0.42,0), foot_R=(-0.1,0.46,0), heel_L=0, heel_R=20, head=-4)
keyed('duel', 1000, [(0, dict(BRACED, grip=(-0.42,-0.3,0.1), el=20, chest=-20, pitch=-10, hips=(0,0.2,-0.42), foot_L=(0.08,-0.5,0), heel_L=-8, heel_R=36, head=10)), (500, BRACED),
    (1000, dict(BRACED, grip=(-0.38,-0.62,0.0), el=8, chest=30, pitch=14, hips=(0,-0.3,-0.3), foot_L=(0.08,-0.66,0), foot_R=(-0.1,0.56,0), heel_R=48, head=-18))], flow=14, wind=10)
hero.export(sys.argv[1])
