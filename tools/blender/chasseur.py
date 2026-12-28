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
hero.travel(); hero.carving(); hero.gear(); hero.spells()
clip('guard', 2400, lambda t: pose(t, hips=(0,0.06,-0.24+0.025*wave(t,2400)), chest=16+4*wave(t,2400), head=-8, twist=-26, yaw=-12, foot_L=(0.08,-0.36,0), foot_R=(-0.12,0.32,0), el=34+2*wave(t,2400,0.1), wind=5), 4)
clip('carry', 700, lambda t: hero.run(t, 700, 0.52, 0.3, 24, 9, 0.09, grip=(-0.26,-0.3,-0.14+0.05*wave(t,350)), az=6, el=152+7*wave(t,350,0.15), flow=30, wind=10))  # la lame sur l'épaule : elle rebondit à chaque pas
keyed('sheathe', 450, [(0, dict(el=34, chest=9)), (140, dict(grip=(-0.2,-0.12,0.3), el=130, chest=2)), (300, dict(held=0, grab_L=0)), (330, dict(grab_R=1)), (450, dict(grab_R=0, chest=0))], wind=6, flow=20)

hero.rolls(500, dict(grip=(-0.2,-0.3,-0.4), az=-90, el=0, grab_L=0, hand_L=(0.3,-0.3,-0.4)))
hero.falls(dict(grab_L=0, hand_L=(0.6,-0.1,-0.2)), (dict(), dict(el=10), dict(el=30)))

# --- coups. Tout le corps y passe : il se tasse à l'opposé du coup, le pied avant se lève, les hanches partent AVANT la lame, puis son poids s'écrase derrière elle.
LIFT = dict(grip=(-0.06,-0.4,-0.52), az=12, el=30, edge=0, chest=10, pitch=0, roll=0, twist=-14, yaw=0, tip=0, hips=(0,0.02,-0.1), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_L=0, heel_R=0, head=0)
OVER = dict(grip=(-0.1,0.06,0.44), az=0, el=222, edge=0, chest=-34, pitch=-10, twist=-30, yaw=-10, hips=(0,0.24,-0.16), foot_L=(0.06,-0.3,0.26), foot_R=(-0.1,0.4,0), heel_L=-24, heel_R=0, head=16)
RISE = dict(grip=(-0.06,-0.2,0.5), az=0, el=104, chest=-6, pitch=2, twist=-10, yaw=0, hips=(0,-0.1,0.0), foot_L=(0.08,-0.66,0.12), heel_L=-14, heel_R=34, head=0)  # hanches déjà devant, la lame encore au-dessus
DOWN = dict(grip=(0,-0.34,-0.54), az=0, el=-24, edge=0, chest=54, pitch=22, twist=12, yaw=6, hips=(0,-0.18,-0.46), foot_L=(0.1,-0.74,0), foot_R=(-0.1,0.5,0), heel_L=0, heel_R=50, head=-24)
# la lame rebondit, il s'écrase encore d'un cran, reste planté, puis l'arrache en jetant tout son poids en arrière
def stuck(at, low, k=1.0): return [(at+50, dict(hips=(0,low[1],low[2]-0.08), el=-14)), (at+130, dict(el=-24)), (at+330, dict(hips=low)), (at+500, dict(grip=(-0.04,-0.42,-0.52), el=-20, chest=16, pitch=-10*k, hips=(0,0.26*k,-0.36), foot_L=(0.08,-0.5,0), heel_L=-16*k, heel_R=0, head=6)), (at+620, dict(el=4, chest=2, pitch=-6*k, hips=(0,0.14,-0.2), heel_L=0)), (at+750, LIFT)]
fall = [(500, OVER), (590, RISE), (660, dict(grip=(-0.02,-0.54,0.02), el=34, chest=30, pitch=14, hips=(0,-0.24,-0.24), foot_L=(0.1,-0.74,0), heel_L=0)), (720, DOWN), (750, {})] + stuck(750, DOWN['hips'])
keyed('draw', 1500, [(0, dict(held=0, grab_L=0, grab_R=0, chest=12)), (110, dict(grab_R=1, twist=-36, chest=30, hips=(0,0.06,-0.34), hand_L=(0.44,-0.4,-0.1), foot_L=(0.06,-0.26,0), foot_R=(-0.1,0.3,0))), (170, {}), (330, dict(held=1, grab_L=1, grip=OVER['grip'], az=0, el=200, chest=-16, hips=(0,0.14,-0.08))), (450, OVER), *fall], flow=26, wind=8)
keyed('chop', 1500, [(0, LIFT), (110, dict(hips=(0,0.06,-0.38), chest=36, twist=-26, el=14, head=-12)), (290, dict(grip=(-0.24,-0.12,0.16), el=120, chest=-10, twist=-34, hips=(0,0.12,-0.12), foot_L=(0.06,-0.3,0.1))), (440, OVER), *fall], flow=20, wind=8)

# --- la charge. Palier 1 : lame derrière la tête, cambré. Palier 2 : il l'abaisse derrière lui et se ramasse dessous. Palier 3 : roulé en boule, dos au monstre, la pointe au ras du sol.
COIL = dict(grip=(-0.3,0.1,-0.36), az=20, el=190, edge=0, twist=-58, yaw=-24, roll=0, chest=36, pitch=10, hips=(-0.04,0.16,-0.42), foot_L=(0.04,-0.5,0), foot_R=(-0.16,0.42,0), heel_L=0, heel_R=0, head=-24)
BALL = dict(COIL, grip=(-0.28,0.12,-0.4), az=26, el=187, twist=-68, yaw=-34, chest=52, pitch=16, hips=(-0.05,0.2,-0.58), foot_L=(0.05,-0.58,0), foot_R=(-0.18,0.46,0), heel_R=14, head=-34)
def charge(name, up, coil, ball):
    """up : pose de la fin de la préparation. Les paliers tombent à 350, 750 et 1200 ms (greatsword.ts) ; il change de pose juste après."""
    keyed(name+'_charge', 1900, [(0, up | dict(shake=0)), (330, dict(shake=0.004)), (430, dict(hips=tuple(a+b for a, b in zip(up['hips'], (0,0.03,-0.07))), shake=0.006)), (750, {}), (1000, coil | dict(shake=0.008)), (1200, {}), (1400, ball | dict(shake=0.012)), (1900, dict(shake=0.024))], flow=22, wind=12)
charge('draw', OVER, COIL, BALL); charge('chop', OVER, COIL, BALL)
# il se déroule d'un bloc : les jambes poussent, la lame décrit tout le cercle derrière lui, et il s'abat à genoux avec elle
SLAM = dict(DOWN, grip=(0,-0.3,-0.58), chest=66, pitch=30, twist=10, hips=(0,-0.24,-0.6), foot_L=(0.12,-0.86,0), foot_R=(-0.14,0.52,0), heel_R=64, head=-34)
unroll = [(500, BALL), (570, dict(grip=(-0.26,0.06,0.16), az=10, el=168, twist=-40, yaw=-12, chest=6, pitch=2, hips=(-0.02,0.0,-0.3), head=0)), (630, dict(RISE, grip=(-0.06,-0.16,0.52), el=104, chest=-16, root=(0,0,0.22), foot_L=(0.08,-0.5,0.2), foot_R=(-0.08,0.3,0.05), hips=(0,-0.14,0.04))),
    (685, dict(grip=(-0.02,-0.52,0.06), el=36, chest=34, pitch=18, root=(0,0,0.1))), (735, dict(SLAM, root=(0,0,0))), (750, {})] + stuck(750, SLAM['hips'], 1.3)
keyed('draw_full', 1500, [(0, dict(held=0, grab_L=0, grab_R=0, chest=12)), (150, dict(grab_R=1, twist=-30, hand_L=(0.4,-0.36,-0.2))), (180, {}), (340, dict(held=1, grab_L=1, grip=(-0.26,0,0.2), az=10, el=190, chest=0)), *unroll], flow=30, wind=10)
keyed('chop_full', 1500, [(0, LIFT), (250, dict(grip=(-0.24,-0.12,0.16), el=120, chest=0, twist=-34, hips=(0,0.12,-0.2))), (440, BALL), *unroll], flow=30, wind=10)

# entaille puissante : l'épée part loin derrière à droite, buste vrillé, puis traverse en diagonale ; à pleine charge, l'élan lui fait faire un tour entier
WOUND = dict(grip=(-0.38,0.08,0.18), az=-162, el=24, edge=60, twist=-70, yaw=-32, roll=0, chest=0, pitch=0, hips=(-0.08,0.24,-0.26), foot_L=(0.02,-0.34,0.14), foot_R=(-0.14,0.4,0), heel_L=-14, heel_R=0, head=0)
CROSS1 = dict(grip=(-0.18,-0.42,0.12), az=-76, el=18, twist=-10, yaw=8, chest=16, hips=(0,-0.1,-0.26), foot_L=(0.06,-0.7,0), heel_L=0, heel_R=36); CROSS2 = dict(grip=(0.08,-0.52,-0.2), az=14, el=-6, twist=30, yaw=20, chest=34)
CUT = dict(grip=(0.26,-0.4,-0.46), az=80, el=-20, edge=60, twist=64, yaw=36, chest=42, pitch=10, hips=(0.08,-0.28,-0.46), foot_L=(0.12,-0.62,0), foot_R=(-0.02,0.44,0), heel_L=0, heel_R=56, head=-16)
keyed('strong', 1500, [(0, DOWN | dict(edge=20)), (230, dict(grip=(-0.4,-0.2,-0.3), az=-86, el=-6, edge=70, twist=-46, yaw=-14, chest=26, pitch=4, hips=(-0.04,0.1,-0.4), heel_R=0)), (440, WOUND), (500, {}), (580, CROSS1), (655, CROSS2), (735, CUT), (750, {}),
    (880, dict(az=100, twist=72, hips=(0.1,-0.28,-0.52))), (1060, {}), (1270, dict(grip=(0.2,-0.3,-0.46), az=70, el=-10, chest=14, twist=40, yaw=10, pitch=-4, hips=(0.04,0.12,-0.28), heel_R=0)), (1500, LIFT)], flow=26, wind=10)
SPOOL = dict(WOUND, grip=(-0.36,0.12,-0.3), az=-170, el=-2, twist=-72, yaw=-44, chest=36, pitch=10, hips=(-0.08,0.22,-0.46), foot_L=(0.04,-0.52,0), heel_L=0, head=-24)
SPRING = dict(SPOOL, grip=(-0.34,0.14,-0.36), az=-176, el=-6, yaw=-58, twist=-76, chest=50, pitch=16, hips=(-0.08,0.24,-0.6), foot_L=(0.05,-0.58,0), foot_R=(-0.18,0.46,0), heel_R=14, head=-34)
charge('strong', WOUND, SPOOL, SPRING)
keyed('strong_full', 1500, [(0, DOWN | dict(edge=20, spin=0)), (230, dict(grip=(-0.4,-0.2,-0.3), az=-86, el=-6, edge=70, twist=-46, yaw=-14, chest=26, hips=(-0.04,0.1,-0.4), heel_R=0)), (440, SPRING), (500, {}), (580, CROSS1 | dict(chest=24, hips=(0,-0.16,-0.3))), (655, CROSS2 | dict(grip=(0.08,-0.34,-0.24), chest=40, spin=10)), (735, CUT | dict(chest=50, spin=60)), (750, dict(spin=80)),
    (870, dict(grip=(0.34,-0.34,-0.3), az=96, el=-4, edge=90, spin=230, chest=30, hips=(0.04,-0.1,-0.36), foot_L=(0.14,-0.34,0), foot_R=(-0.12,0.34,0), heel_L=20, heel_R=20)), (1010, dict(spin=352, hips=(0.02,0.04,-0.52), chest=36, foot_L=(0.24,-0.34,0), foot_R=(-0.24,0.4,0), heel_L=0, heel_R=0, az=104)), (1060, dict(spin=360)), (1200, {}), (1500, LIFT | dict(spin=360))], flow=44, wind=14)

# vraie entaille : ramassé bas à gauche, remontée qui l'arrache du sol, puis tout le poids retombe
LOW = dict(grip=(0.34,0.0,-0.44), az=158, el=-8, edge=-60, twist=66, yaw=34, roll=0, chest=30, pitch=10, hips=(0.06,0.18,-0.46), foot_L=(0.14,0.36,0), foot_R=(-0.1,-0.42,0), heel_L=20, heel_R=0, head=-14)
FOLD = dict(LOW, grip=(0.34,0.06,-0.44), az=164, twist=70, yaw=46, chest=44, pitch=14, hips=(0.06,0.2,-0.56), foot_R=(-0.1,-0.5,0), head=-26); PLUG = dict(FOLD, az=170, yaw=58, chest=56, pitch=18, hips=(0.06,0.24,-0.66), foot_R=(-0.12,-0.56,0), heel_L=34, head=-36)
charge('true', LOW, FOLD, PLUG)
def true(coil, high, turn, slam):
    """high : hauteur du bond (m) ; turn : tour fait en l'air."""
    return [(0, CUT | dict(edge=-30, spin=0)), (400, coil), (500, {}), (575, dict(grip=(0.18,-0.4,-0.34), az=84, el=0, twist=24, yaw=0, chest=16, pitch=4, hips=(0,-0.04,-0.24), head=0)), (660, dict(grip=(-0.06,-0.5,0.06), az=4, el=40, edge=-20, twist=-20, chest=-10, pitch=-4, hips=(0,-0.12,0.02), heel_L=50, heel_R=20)),
        (750, dict(grip=(-0.1,-0.26,0.44), az=0, el=88, edge=0, chest=-28, pitch=-8, twist=-34, hips=(0,-0.06,0.04), root=(0,0,0.3*high+0.1), foot_L=(0.04,0.12,0.16), foot_R=(-0.04,-0.24,0.34), heel_L=60, heel_R=10, head=10)),
        (980, dict(grip=(-0.08,0.06,0.46), el=218, chest=-36, pitch=-12, twist=-16, hips=(0,0.12,0.02), root=(0,0,high), spin=turn, foot_L=(0.06,-0.16,0.42), foot_R=(-0.06,0.4,0.36), heel_L=0, heel_R=60)), (1180, dict(el=228, root=(0,0,0.9*high))), (1250, dict(root=(0,0,0.84*high))),
        (1330, dict(grip=(-0.04,-0.3,0.46), el=112, chest=0, pitch=4, root=(0,0,0.5*high))), (1395, dict(grip=(0,-0.52,0.0), el=30, chest=38, pitch=18, root=(0,0,0.16*high))), (1450, dict(slam, root=(0,0,0))), (1500, {})] + [(t, k | (dict(spin=turn))) for t, k in stuck(1500, slam['hips'], 1.3)]
keyed('true', 2250, true(LOW, 0.55, 0, SLAM), flow=34, wind=14)
keyed('true_full', 2250, true(PLUG, 1.15, -360, dict(SLAM, hips=(0,-0.24,-0.66), chest=70)), flow=44, wind=16)

# balayage : il s'enroule autour de sa hanche, fauche, et la lame l'emporte sur un tour complet qu'il finit en dérapant
keyed('sweep', 1500, [(0, LIFT | dict(spin=0)), (390, dict(grip=(-0.42,0.02,-0.2), az=-150, el=2, edge=90, twist=-70, yaw=-36, chest=22, pitch=6, hips=(-0.08,0.14,-0.38), foot_L=(0.06,-0.4,0), foot_R=(-0.14,0.36,0), head=-10)), (500, {}), (590, dict(grip=(-0.12,-0.36,-0.2), az=-36, el=-3, twist=-6, yaw=0, chest=14, hips=(0,-0.1,-0.32), heel_R=40)),
    (740, dict(grip=(0.42,-0.24,-0.18), az=112, el=0, twist=66, yaw=34, chest=16, hips=(0.06,-0.14,-0.34), spin=40)), (760, dict(spin=60)), (900, dict(spin=215, az=104, foot_L=(0.14,-0.3,0), foot_R=(-0.14,0.3,0), heel_L=24, heel_R=24, hips=(0.02,-0.02,-0.24))), (1050, dict(spin=350, hips=(0.02,0.06,-0.46), foot_L=(0.24,-0.34,0), foot_R=(-0.22,0.38,0), heel_L=0, heel_R=0, chest=26)), (1120, dict(spin=360)), (1220, {}), (1500, LIFT | dict(spin=360))], flow=40, wind=14)
# remontée : tassé sous la lame, il se détend d'un coup et décolle derrière elle
keyed('rise', 1500, [(0, dict(grip=(0.4,-0.24,-0.2), az=112, el=-2, edge=90, twist=54, yaw=24, chest=10)), (390, dict(grip=(0.34,-0.06,-0.46), az=138, el=-14, edge=-60, twist=66, yaw=30, chest=42, pitch=10, hips=(0.06,0.08,-0.54), foot_L=(0.12,0.34,0), foot_R=(-0.1,-0.4,0), heel_L=26, head=-20)), (500, {}),
    (600, dict(grip=(0.1,-0.5,-0.24), az=40, el=6, twist=10, yaw=0, chest=14, pitch=0, hips=(0,-0.1,-0.18))), (700, dict(grip=(-0.18,-0.34,0.3), az=-24, el=60, twist=-40, yaw=-20, chest=-20, hips=(0,-0.14,0.04), heel_L=50, heel_R=30)), (750, dict(grip=(-0.2,-0.2,0.42), az=-34, el=78, twist=-52, yaw=-28, chest=-30, pitch=-8, head=10, root=(0,0,0.24), foot_L=(0.06,0.3,0.1), foot_R=(-0.06,-0.2,0.3))),
    (860, dict(root=(0,0,0.34), el=96)), (1010, dict(root=(0,0,0), foot_L=(0.12,0.3,0), foot_R=(-0.1,-0.34,0), heel_L=20, heel_R=0, hips=(0,0.04,-0.4), chest=16, pitch=4, twist=-20, el=60, grip=(-0.12,-0.36,-0.2))), (1160, {}), (1500, LIFT)], flow=30, wind=12)
keyed('tackle', 1500, [(0, OVER), (380, dict(grip=(-0.36,0.06,-0.32), az=-164, el=-6, twist=-56, yaw=-40, chest=30, pitch=8, hips=(0,0.26,-0.44), foot_L=(0.06,-0.3,0.2), foot_R=(-0.12,0.42,0), heel_L=0, head=-10)), (500, {}), (610, dict(twist=-62, yaw=-58, chest=38, pitch=28, tip=14, hips=(0,-0.4,-0.36), foot_L=(0.06,-0.8,0), foot_R=(-0.1,0.5,0), heel_R=56, head=-16)), (760, {}), (960, dict(hips=(0,-0.34,-0.42))), (1500, LIFT)], flow=48, wind=12)

# brise-montagne (coup ultime) : il s'enroule jusqu'à tourner le dos, traverse en diagonale, puis la lame l'emporte en l'air : un saut périlleux avec elle, et il l'abat à deux genoux
keyed('cross', 2250, [(0, LIFT | dict(tumble=0, belly=1.0)), (130, dict(hips=(0,0.04,-0.36), chest=34, el=16)), (330, WOUND), (450, SPRING | dict(shake=0.01)), (500, dict(shake=0.02)), (580, CROSS1 | dict(shake=0, hips=(0,-0.16,-0.3))), (655, CROSS2), (735, CUT | dict(chest=50)), (750, {}),
    (840, dict(grip=(0.1,-0.46,-0.2), az=60, el=0, edge=0, twist=20, yaw=0, chest=40, pitch=0, hips=(0,-0.04,-0.6), foot_L=(0.1,-0.3,0), foot_R=(-0.1,0.24,0), heel_L=20, heel_R=20, head=0)), (930, dict(grip=(-0.04,-0.3,0.42), az=0, el=80, twist=0, chest=-10, hips=(0,0,0.04), root=(0,0,0.5), tumble=20, heel_L=60, heel_R=60, foot_L=(0.06,0.1,0.06), foot_R=(-0.06,0.1,0.06))),
    (1060, dict(grip=(-0.06,-0.1,0.5), el=130, root=(0,0,1.35), tumble=170, chest=34, hips=(0,0,-0.1), foot_L=(0.06,-0.2,0.5), foot_R=(-0.06,-0.1,0.42), heel_L=30, heel_R=30)), (1200, dict(grip=(-0.08,0.04,0.46), el=212, root=(0,0,1.3), tumble=338, chest=-24, pitch=-8, foot_L=(0.08,0.0,0.4), foot_R=(-0.08,0.36,0.36), heel_R=60)), (1250, dict(el=222, root=(0,0,1.15), tumble=360, chest=-34)),
    (1330, dict(grip=(-0.04,-0.3,0.46), el=112, chest=4, pitch=4, root=(0,0,0.6))), (1400, dict(grip=(0,-0.52,0.0), el=30, chest=40, pitch=20, root=(0,0,0.2))), (1450, dict(SLAM, chest=72, hips=(0,-0.32,-0.68), heel_R=70, root=(0,0,0))), (1500, {})] + stuck(1500, (0,-0.36,-0.68), 1.4), flow=40, wind=16)

# rupture : l'épée ramenée à hauteur d'épaule, pointe devant, puis tout le corps la plante dans la plaie et la tourne
AIMED = dict(grip=(-0.3,0.2,0.12), az=4, el=2, edge=90, twist=-66, yaw=-32, roll=0, chest=0, pitch=0, hips=(-0.04,0.32,-0.38), foot_L=(0.04,-0.4,0.16), foot_R=(-0.14,0.46,0), heel_L=-16, heel_R=0, head=0)
STAB = dict(grip=(-0.06,-0.62,-0.06), az=0, el=-4, twist=44, yaw=24, chest=38, pitch=16, hips=(0,-0.42,-0.46), foot_L=(0.08,-0.92,0), foot_R=(-0.12,0.52,0), heel_L=0, heel_R=60, head=-22)
keyed('rupture', 1500, [(0, LIFT), (240, dict(grip=(-0.22,-0.1,-0.1), el=16, edge=60, twist=-40, chest=20, hips=(0,0.1,-0.36))), (420, AIMED), (500, dict(grip=(-0.32,0.26,0.13), hips=(-0.04,0.36,-0.42))), (590, STAB), (750, dict(edge=20)), (900, dict(edge=-60, hips=(0,-0.4,-0.54), chest=48)), (1120, dict(grip=(-0.08,-0.36,-0.14), chest=-6, pitch=-8, hips=(0,0.14,-0.3), foot_L=(0.08,-0.5,0), heel_L=-14, heel_R=0, el=10, head=4)), (1500, LIFT)], flow=30, wind=10)
# duel de force : la lame en travers, tranchant vers la gueule. Ce n'est pas un geste mais une échelle : 0 = il plie, 1000 = il l'emporte ; le jeu choisit l'instant.
BRACED = dict(grip=(-0.42,-0.44,-0.02), az=84, el=12, edge=-90, twist=-6, yaw=0, chest=8, pitch=4, hips=(0,-0.02,-0.26), foot_L=(0.08,-0.42,0), foot_R=(-0.1,0.46,0), heel_L=0, heel_R=20, head=-4)
keyed('duel', 1000, [(0, dict(BRACED, grip=(-0.42,-0.3,0.1), el=20, chest=-20, pitch=-10, hips=(0,0.2,-0.42), foot_L=(0.08,-0.5,0), heel_L=-8, heel_R=36, head=10)), (500, BRACED),
    (1000, dict(BRACED, grip=(-0.38,-0.62,0.0), el=8, chest=30, pitch=14, hips=(0,-0.3,-0.3), foot_L=(0.08,-0.66,0), foot_R=(-0.1,0.56,0), heel_R=48, head=-18))], flow=14, wind=10)
hero.export(sys.argv[1])
