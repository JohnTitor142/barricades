# Le Cyclope : un géant voûté à un œil énorme, peau gris-bleu tatouée, un bras deux fois plus gros que l'autre, et un tronc cerclé de fer qui crépite.
# python tools/blender/monstres/cyclope.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SKIN, BELLY, INK = mat('peau', (112,140,170)), mat('peau_claire', (158,174,188)), mat('tatouage', (34,44,96))
IRON, BRASS, HOLE = mat('fer', (80,78,88)), mat('laiton', (196,154,74)), mat('trou', (22,20,24))
WHITE, IRIS, PUPIL = mat('blanc_oeil', (244,240,220), 0.8), mat('iris', (255,150,30), 3), mat('pupille', (30,8,8))
LEATHER, WOOD, BAND, ARC, TOOTH = mat('cuir', (112,74,46)), mat('bois', (134,92,54)), mat('cercle', (160,164,176)), mat('arc', (170,232,255), 4.5), mat('dent', (230,216,180))

BODY = [(0,0.4,2.25), (0,0.42,2.85), (0,0.12,3.65), (0,-0.55,4.3)]
NECK = [(0,-0.55,4.3), (0,-0.95,4.45)]
EYE = V((0,-1.72,4.52))

follow(['hips','spine','chest'])
flesh('ventre', [[((0,0.4,2.25),(0.85,0.65,0.55)), ((0,0.2,2.9),(0.98,0.85,0.75)), ((0,0.15,3.5),(0.95,0.75,0.65))]], SKIN, 0.1, 1000, BELLY, under=-0.3)
follow(['chest'])
flesh('dos', [[((-1.0,-0.1,4.05),0.72), ((0,0.25,4.2),1.1), ((1.0,-0.15,3.95),0.6)], [((0,0.05,3.6),(1.15,0.85,0.8)), ((0,-0.3,4.15),(1.0,0.75,0.65))]], SKIN, 0.1, 1700)
def line(pts, r=0.06, m=INK):
    """Un trait de tatouage."""
    for a, c in zip(pts, pts[1:]): spike(V(a), V(c)+(V(c)-V(a))*0.1, r, m, 4, steps=2, thin=0.6)
for s in (-1,1):
    line([(s*0.15,-0.95,4.0), (s*0.6,-1.02,3.65), (s*1.05,-0.78,3.85)], 0.09); line([(s*0.25,-0.92,3.5), (s*0.7,-0.86,3.3), (s*0.95,-0.62,3.5)], 0.08)
for z, x in ((4.75,0.55), (4.35,0.85), (3.85,0.7)): line([(-x,1.02-abs(4.3-z)*0.45,z-0.15), (0,1.33-abs(4.3-z)*0.45,z+0.12), (x,1.02-abs(4.3-z)*0.45,z-0.15)], 0.1)
# pagne et ceinture
follow(['hips'])
flesh('ceinture', [[((-0.6,0.3,2.3),(0.45,0.66,0.18)), ((0,0.18,2.28),(0.6,0.72,0.18)), ((0.6,0.3,2.3),(0.45,0.66,0.18))]], LEATHER, 0.07, 300, rough=0.01)
for x, z, m in ((-0.55,1.25,LEATHER), (0,0.95,LEATHER), (0.55,1.3,LEATHER)): spike((x,-0.45,2.25), (x*1.3,-0.72,z), 0.4, m, 5, (0,-0.12,0), 4, 0.22, (1,0,0))
spike((0,0.85,2.3), (0,1.15,1.1), 0.55, LEATHER, 5, (0,0.1,0), 4, 0.22, (1,0,0))
ball((0,-0.55,2.3), 0.22, BRASS); spike((0,-0.62,2.3), (0,-0.9,2.3), 0.1, TOOTH, 4)

LEGS, ARMS = {}, {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    f = LEGS[f'foot_{n}'] = [P(0.66,0.4,2.2), P(0.95,-0.2,1.35), P(0.98,0.3,0.48), P(1.05,-0.45,0.18)]
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('jambe', [[(f[0],0.55), (f[1],0.38)], [(f[1],0.38), (V(f[1]).lerp(V(f[2]),0.4),0.42), (f[2],0.27)]], SKIN, 0.08, 620)
    follow([f'foot_{n}']); flesh('pied', [[(P(0.98,0.3,0.32),0.3), (P(1.05,-0.4,0.2),(0.42,0.42,0.2))]], SKIN, 0.07, 240)
    for dx in (-0.24,0,0.24): spike(P(1.05+dx,-0.6,0.22), P(1.05+dx*1.3,-1.02,0.04), 0.13, TOOTH, 4, steps=2)
    tube('cheville', [P(0.97,0.22,0.72), P(0.98,0.29,0.52)], [0.34,0.34], LEATHER, LEATHER, 0.15, 0.08, 8)

W = {'R': V((-2.55,-1.2,2.8)), 'L': V((1.85,-1.0,2.15))}
ARMS['hand_R'] = [(-1.55,-0.25,4.15), (-3.05,-0.1,3.05), tuple(W['R']), (-2.4,-1.65,2.75)]
ARMS['hand_L'] = [(1.4,-0.25,4.0), (1.95,-0.2,3.0), tuple(W['L']), (1.8,-1.32,1.8)]
# le gros bras (à sa droite) : deux fois l'autre
a = [V(p) for p in ARMS['hand_R']]
follow(['chest','hand_R1']); ball((-1.6,-0.22,4.15), 0.72, SKIN)
follow(['hand_R1','hand_R2']); flesh('gros_bras', [[(a[0],0.66), (a[0].lerp(a[1],0.5),0.7), (a[1],0.46)], [(a[1],0.46), (a[1].lerp(a[2],0.45),0.72), (a[2],0.42)]], SKIN, 0.09, 950)
follow(['hand_R']); flesh('gros_poing', [[(a[2],0.56), (a[2].lerp(a[3],0.7),0.4)]], SKIN, 0.07, 300, rough=0.02)
follow(['hand_R1'])
for t in (0.45, 0.68): c = a[0].lerp(a[1],t); d = (a[1]-a[0]).normalized(); tube('anneau_encre', [c-d*0.08, c+d*0.08], [0.69-0.3*(t-0.45),0.66-0.3*(t-0.45)], INK, INK, 0.2, 0, 10)
layer('bras')   # brassard et épaulière de fer : ce qui casse
follow(['hand_R2']); d = (a[2]-a[1]).normalized(); c = a[1].lerp(a[2],0.3); tube('brassard', [c, c+d*0.4, c+d*0.8], [0.8,0.76,0.6], IRON, IRON, 0.45, 0.1, 9)
for k in range(7): o = d.orthogonal().normalized(); o = Quaternion(d, k*0.9) @ o; spike(c+d*0.35+o*0.66, c+d*0.3+o*1.15, 0.17, BRASS, 4, steps=2)
follow(['chest']); flesh('epauliere', [[((-1.85,-0.2,4.62),(0.75,0.72,0.36))]], IRON, 0.07, 260, rough=0.02)
for p in ((-2.3,-0.3,4.7), (-1.9,-0.55,4.85), (-1.75,0.15,4.9)): spike(p, V(p)+V((-0.35,-0.05,0.55)), 0.2, TOOTH, 5)
layer('bras_casse')
follow(['hand_R2']); tube('reste', [c, c+d*0.2], [0.76,0.74], IRON, IRON, 0.2, 0.15, 7)
for k in range(3): line([c+d*(0.3+0.2*k)+V((-0.62,-0.25,0.2)), c+d*(0.45+0.2*k)+V((-0.68,-0.3,-0.2))], 0.1, HOLE)
layer()
# le petit bras
a = [V(p) for p in ARMS['hand_L']]
follow(['chest','hand_L1']); ball((1.35,-0.22,3.98), 0.42, SKIN)
follow(['hand_L1','hand_L2']); flesh('petit_bras', [[(a[0],0.34), (a[1],0.23)], [(a[1],0.23), (a[1].lerp(a[2],0.4),0.27), (a[2],0.17)]], SKIN, 0.07, 480)
follow(['hand_L']); flesh('petit_poing', [[(a[2],0.23), (a[3],0.19)]], SKIN, 0.06, 160, rough=0.01)
follow(['hand_L2']); c = a[1].lerp(a[2],0.55); d = (a[2]-a[1]).normalized(); tube('lien', [c, c+d*0.35], [0.29,0.24], LEATHER, LEATHER, 0.18, 0.1, 8)

# --- la massue : un tronc cerclé de fer, posé sur l'épaule
D = V((-0.4,0.72,0.57)).normalized()
E = V((1,0,0)); E = (E - D*D.dot(E)).normalized(); N = D.cross(E)
follow(['hand_R'])
tube('tronc', [W['R']-D*0.85, W['R'], W['R']+D*1.2, W['R']+D*2.3, W['R']+D*3.55], [0.2,0.23,0.34,0.6,0.56], WOOD, WOOD, 0.55, 0.08, 9)
for k, r in ((-0.6,0.27), (0.75,0.33), (1.9,0.56), (2.6,0.69), (3.3,0.66)): tube('cercle', [W['R']+D*(k-0.11), W['R']+D*(k+0.11)], [r,r], BAND, BAND, 0.25, 0.05, 10)
for i in range(10):
    ang = i*2.51; o = E*math.cos(ang)+N*math.sin(ang); p = W['R']+D*(2.25+0.13*i)
    spike(p+o*0.5, p+o*1.02+D*0.1, 0.16, BAND, 5, steps=3)
spike(W['R']+D*3.4, W['R']+D*3.95, 0.4, WOOD, 7, steps=3)
C = W['R']+D*2.75
FER = [tuple(W['R']-D*0.85), tuple(W['R']+D*1.4), tuple(C), tuple(W['R']+D*3.8)]   # repères pour le jeu : poignée, milieu, tête, bout
ARCS = {'arcA': [tuple(C-D*0.5), tuple(C+D*0.5)], 'arcB': [tuple(C-D*0.3), tuple(C+D*0.7)]}
for j, name in enumerate(ARCS):   # les arcs électriques : des zigzags qui sautent autour de la tête
    follow([f'{name}_1'])
    for k in range(3):
        ang = k*2.1+j*1.05; pts = []
        for i in range(5):
            o = E*math.cos(ang+0.5*i)+N*math.sin(ang+0.5*i); pts.append(C+D*(-0.75+0.37*i+0.2*j)+o*(0.75+0.42*((i+k) % 2)))
        for p, q in zip(pts, pts[1:]): spike(p, q+(q-p)*0.08, 0.065, ARC, 4, steps=2)

# --- la tête : un œil énorme, des défenses, un casque troué
follow(['head'])
flesh('crane', [[((0,-0.9,4.45),(0.62,0.55,0.6)), ((0,-1.2,4.38),(0.66,0.46,0.55))]], SKIN, 0.07, 600, rough=0.015)
ball(EYE+V((0,0.18,-0.04)), 0.6, WHITE); ball(EYE+V((0,-0.27,-0.05)), 0.36, IRIS); ball(EYE+V((0,-0.57,-0.05)), 0.14, PUPIL)
for s in (-1,1):
    spike((s*0.55,-1.45,4.3), (s*0.12,-1.95,4.05), 0.16, SKIN, 5, (0,-0.15,-0.08))   # paupière du bas
    spike((s*0.55,-0.9,4.4), (s*1.2,-0.7,4.8), 0.22, SKIN, 5, (0,0,-0.1), 4, 0.35, (0,1,0))  # oreilles
    ball((s*1.12,-0.73,4.62), 0.09, BRASS)
ball((0,-1.75,4.08), 0.17, SKIN)
layer('casque')
flesh('casque', [[((0,-0.95,4.98),(0.74,0.7,0.42)), ((0,-0.95,5.22),(0.5,0.48,0.34))]], IRON, 0.07, 420, rough=0.012)
for s in (-1,1):
    tube('visiere', [(0,-1.78,5.1), (s*0.5,-1.68,5.04), (s*0.76,-1.15,4.82), (s*0.68,-0.65,4.68)], [0.13,0.13,0.12,0.1], IRON, IRON, 0.2, 0.08, 8)
    spike((s*0.68,-0.9,5.05), (s*1.35,-1.0,5.55), 0.24, TOOTH, 6, (s*0.15,0,-0.12))
    for p in ((s*0.3,-1.58,5.18), (s*0.56,-1.35,5.05), (s*0.2,-1.3,5.45)): ball(p, 0.1, HOLE)
for k in range(5): a_ = (k-2)*0.55; ball((0.72*math.sin(a_),-0.95-0.72*math.cos(a_),4.92), 0.085, BRASS)
spike((0,-0.95,5.45), (0,-0.7,6.0), 0.2, BRASS, 6)
layer('casque_casse')
flesh('bosse', [[((0,-0.95,4.95),(0.55,0.52,0.3))]], SKIN, 0.07, 200, rough=0.02)
tube('debris', [(0.1,-1.72,4.98), (0.5,-1.62,4.95), (0.76,-1.15,4.82), (0.68,-0.65,4.75)], [0.08,0.13,0.12,0.09], IRON, IRON, 0.2, 0.12, 6)
for x, y in ((0.35,-0.9), (-0.2,-1.15), (-0.35,-0.7)): spike((x,y,5.15), (x*1.6,y,5.5), 0.14, IRON, 4, steps=2)
layer()
follow(['jaw'])
flesh('menton', [[((0,-1.0,3.98),(0.55,0.42,0.22)), ((0,-1.45,3.86),(0.4,0.28,0.18))]], BELLY, 0.06, 260, rough=0.012)
spike((-0.4,-1.42,3.82), (0.4,-1.42,3.82), 0.09, HOLE, 4, (0,-0.3,0.08))
for s in (-1,1): spike((s*0.32,-1.5,3.88), (s*0.46,-1.78,4.28), 0.13, TOOTH, 5, (s*0.08,-0.1,0))

class Geant(Beast):
    def pose(self, ms=0.0, **p):
        p['sway'] = 0; super().pose(ms, **p)
        for i, n in enumerate(ARCS): self.rig.pb[f'{n}_1'].rotation_quaternion = Quaternion((0,1,0), 2.4*math.sin(int(ms/(70+23*i))*(12.9+i)))   # ça crépite

b = Geant('cyclope', BODY, NECK, ((0,-0.95,4.45), tuple(EYE)), ((0,-0.7,4.35), (0,-1.4,4.3)), (), LEGS, ARMS, chains={'fer': FER, **ARCS}, hang={n: 'hand_R' for n in ('fer', *ARCS)},
    low=0.85, walk_ms=1600, lift=0.6, topple=4, gait={'foot_L': 0.0, 'foot_R': 0.5})
REST = V(W['R'])

def frame_of(d, e):
    d = d.normalized(); e = (e - d*d.dot(e)).normalized(); return Matrix((d, e, d.cross(e))).transposed()
M0 = frame_of(D, E)
def grip(P, d, e=(1,0,0)):
    """Le poing droit en P, la massue vers d."""
    d = V(d).normalized(); e = V(e)
    if abs(d.dot(e.normalized())) > 0.95: e = V((0,0,1))
    eu = (frame_of(d, e) @ M0.transposed()).to_quaternion().to_euler('YXZ')
    return {'hand_R': (*(V(P)-REST), math.degrees(eu.x), math.degrees(eu.z), math.degrees(eu.y))}
HOLD = (*W['R'], *D)
def held(keys, ms): v = track(keys, ms); return grip(v[0:3], v[3:6])
def stance(k): return b.both('foot', 0.35*k, 0, 0)

def idle(ms):  # il souffle, et son œil cherche
    w = wave(ms, 3000); look = track([(0,0),(500,28),(1100,28),(1600,-26),(2300,-26),(3000,0)], ms)
    return add(dict(chest=2.5*w, hips=(0,0,-0.05*w), neck_yaw=look*0.5, head_yaw=look, gape=6+5*w, hand_L=(0.08*w,-0.15*bump(ms,1500,1900,2300,2700), 0.3*bump(ms,1500,1900,2300,2700))), held([(0,HOLD), (1500,(-2.2,-1.3,3.0, -0.25,0.72,0.65)), (3000,HOLD)], ms))
def walk(ms):  # il boite sous le poids du gros bras
    s = wave(ms, 1600, 0.1); heavy = max(0, -s)
    return add(dict(roll=3*s-7*heavy, twist=8*s, hips=(0.2*s,0,-0.2*heavy), chest=4+6*heavy, head_roll=5*s, hand_L=(0.1, -0.75*s, 0.3*abs(s), -18*s)), held([(0,HOLD), (400,(-2.15,-1.3,2.62, -0.22,0.82,0.52)), (800,HOLD), (1200,(-2.15,-1.3,3.05, -0.22,0.74,0.64)), (1600,HOLD)], ms))
# effondré : à genoux, plié en avant, la massue au sol à sa droite
LIMP = add(grip((-2.6,-1.9,1.9), (-0.55,-0.8,-0.2)), {'hand_L': (0.3,-0.7,-0.3, -30, 0, 0)})
b.bows = dict.fromkeys(('massue','fauche'), dict(pitch=20, chest=42, neck=-30, head=10, hips=(0,0,-0.6)))
b.basics(idle=idle, walk=walk, slump=add(dict(pitch=26, chest=42, neck=14, head=16, head_roll=-16, hips=(0,0.3,0)), LIMP, stance(1)), dead=dict(pitch=10, roll=14, chest=8, head_roll=26, hips=(0.3,0.1,-0.2)))
def reel(ms):  # il porte la main à son œil
    hit, sag = bump(ms,0,130,330,700), bump(ms,250,500,1050,1400); rub = bump(ms,150,380,1000,1350)
    return add(dict(pitch=-10*hit+9*sag, hips=(0.2*hit, 0.35*hit, -0.35*sag), roll=8*hit, chest=-8*hit+10*sag, neck_yaw=24*hit+12*wave(ms,280)*sag, head=-22*hit+14*sag, head_roll=26*hit, gape=34*bump(ms,0,130,700,1100),
        foot_L=(0, 0.5*bump(ms,0,200,900,1300), 0.35*bump(ms,0,100,150,330)), hand_L=(-1.5*rub, -0.9*rub, 2.1*rub, -60*rub, 0, 0)), held([(0,HOLD), (500,(-2.6,-1.2,2.0, -0.7,-0.2,-0.6)), (1000,(-2.6,-1.2,2.0, -0.7,-0.2,-0.6)), (1400,HOLD)], ms))
bpy.data.actions.remove(bpy.data.actions['reel']); b.clip('reel', 1400, reel)

# ------------------------------------------------------------ 1. la massue : haute, puis le sol ; la foudre du ciel répond
def club(ms, a):
    t, e = a['active'][0]; end = a['end']
    pose = held([(0,HOLD), (t*0.5,(-1.6,-0.6,5.2, -0.05,0.5,0.87)), (t-280,(-1.3,-0.5,5.5, 0,0.85,0.5)), (t-100,(-1.3,-1.6,5.2, 0.05,-0.15,0.99)), (t+20,(-0.85,-2.45,4.0, 0.24,-0.97,0.02)), (e+900,(-0.85,-2.45,4.0, 0.24,-0.97,0.02)), (e+1600,(-2.3,-1.6,2.4, -0.6,-0.5,0.3)), (end,HOLD)], ms)
    up = bump(ms, t*0.15, t*0.55, t-180, t-40); down = track([(t-110,0),(t+20,1),(e+900,1),(e+1500,0)], ms); calm = bump(ms, t+300, t+600, e+800, e+1000)
    return add(pose, dict(pitch=-10*up+15*down, chest=-13*up+20*down, hips=(0,0.3*up-0.4*down,0.2*up-0.55*down), neck=10*up-14*down, head=-12*up+6*down-30*calm, gape=28*up+32*down, hand_L=(-0.5*up, -0.8*up-0.5*down, 2.6*up-0.4*down, -60*up, 0, 0),
        foot_L=(0,-0.65*down,0.6*bump(ms,t-420,t-220,t-160,t))), stance(down))
b.play('massue', club)
# ------------------------------------------------------------ 2. la fauche : le tronc balaie à ras de terre, de sa droite à sa gauche
def arc(angle, reach, z, out=0.0):
    r = math.radians(angle); d = (math.sin(r+out), -math.cos(r+out), -0.02)
    return (-1.55+math.sin(r)*reach, -0.25-math.cos(r)*reach, z, *d)
def mow(ms, a):
    t, e = a['active'][0]; end = a['end']
    pose = held([(0,HOLD), (t*0.6,arc(-115,1.7,3.4,-0.3)), (t-60,arc(-125,1.9,3.0,-0.35)), (t+(e-t)*0.33,arc(-35,2.3,2.9)), (t+(e-t)*0.66,arc(25,2.5,2.8)), (e+80,arc(78,2.4,2.9)), (e+800,arc(88,2.2,2.6)), (end,HOLD)], ms)
    tw = track([(0,0),(t*0.6,-40),(t-60,-46),(e+80,40),(e+800,44),(end,0)], ms); low = bump(ms, t-200, t, e+700, end); wind_ = bump(ms, t*0.15, t*0.6, t-110, t)
    return add(pose, dict(twist=tw, neck_yaw=-tw*0.55, chest=14*low, pitch=6*low, hips=(0,0.2*wind_-0.35*low,-0.6*low), gape=30*low, hand_L=(0.8*(wind_+low), -0.3*low, 1.2*wind_),
        foot_L=(0,-0.6*low,0.45*bump(ms,t-330,t-170,t-150,t))), stance(low*0.7))
b.play('fauche', mow)
# ------------------------------------------------------------ 3. coup de pied : il arme la jambe droite loin derrière, puis la lance
def kick(ms, a):
    t, e = a['active'][0]; end = a['end']
    fy = track([(0,0),(t*0.55,1.5),(t-90,1.7),(t+30,-2.5),(e+200,-2.35),(e+650,0),(end,0)], ms); fz = track([(0,0),(t*0.55,1.25),(t-90,1.35),(t+30,1.15),(e+200,0.8),(e+650,0),(end,0)], ms)
    rot = track([(0,0),(t*0.55,40),(t-90,45),(t+30,-55),(e+200,-35),(e+650,0),(end,0)], ms); wind_ = bump(ms,100,t*0.55,t-100,t); go = bump(ms,t-90,t+20,e+250,e+700)
    return add(dict(foot_R=(0.2*go, fy, fz, rot), pitch=10*wind_-14*go, chest=8*wind_-10*go, hips=(0.55*(wind_+go),0.15*wind_-0.5*go,0.1*go), roll=8*(wind_+go), neck=-6*go, head=10*go, gape=30*go, hand_L=(1.0*(wind_+go), 0.7*go-0.7*wind_, 1.0*(wind_+go))),
        held([(0,HOLD), (t*0.55,(-2.5,-1.7,3.2, -0.3,0.55,0.78)), (t+40,(-2.7,-0.6,3.0, -0.55,0.75,0.35)), (end,HOLD)], ms))
b.play('pied', kick)
# ------------------------------------------------------------ 4. il s'assoit : un regard par-dessus l'épaule, et tout son poids tombe en arrière
def sit(ms, a):
    t, e = a['active'][0]; end = a['end']
    peek = bump(ms, 0, 350, t-500, t-300); rise = bump(ms, t-700, t-280, t-200, t-60); down = track([(t-150,0),(t+10,1),(e+1100,1),(e+1900,0)], ms); daze = bump(ms, e+200, e+500, e+900, e+1100)
    return add(dict(neck_yaw=44*peek, head_yaw=40*peek, twist=22*peek, up=0.55*rise, hips=(0, -0.3*rise+1.25*down, 0.3*rise-1.45*down), pitch=12*rise-24*down, chest=6*rise-10*down, neck=-8*down, head=14*down+8*daze*wave(ms,500), head_roll=14*daze*wave(ms,700), gape=14*peek+30*down,
        foot_L=(0.4*down, -0.55*down, 0), foot_R=(-0.4*down, -0.55*down, 0), hand_L=(0.5*down, -0.6*rise+0.5*down, 1.6*rise-1.0*down, -40*rise, 0, 0)),
        held([(0,HOLD), (t-300,(-2.7,-1.6,3.9, -0.35,0.2,0.9)), (t+10,(-3.0,-0.6,2.3, -0.85,-0.45,0.1)), (e+1100,(-3.0,-0.6,2.3, -0.85,-0.45,0.1)), (end,HOLD)], ms))
b.play('assise', sit)
# ------------------------------------------------------------ 5. le rayon de l'œil : il se penche, la main en visière, et balaie
def stare(ms, a):
    t0, t1 = a['active'][0]; end = a['end']; k = clamp((ms-t0)/(t1-t0)); s = (track([(0,0),(t0*0.65,1),(t0,1)], ms) - 2*k) if ms < t1 else track([(t1,-1),(t1+350,-0.8),(end,0)], ms)
    full = bump(ms, 150, t0*0.6, t0-200, t0); low = track([(t0*0.7,0),(t0,1),(t1+500,1),(end,0)], ms); shade = bump(ms, 100, t0*0.6, t1, t1+400); spent = bump(ms, t1+100, t1+500, end-500, end-100)
    return add(dict(root=14*s, neck_yaw=26*s, head_yaw=14*s, twist=6*s, chest=-14*full+10*low+8*spent, pitch=-8*full+6*low, hips=(0,0.35*full-0.2*low,-0.35*low), neck=20*full-20*low, head=-14*full+32*low, gape=8*full+26*low+6*wave(ms,400)*spent,
        hand_L=(-1.35*shade, -0.8*shade, 2.75*shade, -20*shade, 0, -50*shade)), held([(0,HOLD), (t0,(-2.9,-1.0,2.8, -0.72,0.1,-0.68)), (t1+400,(-2.9,-1.0,2.8, -0.72,0.1,-0.68)), (end,HOLD)], ms), stance(low*0.6))
b.play('oeil', stare)
bpy.data.actions.remove(bpy.data.actions['rage'])
def rage_(ms, a):
    up = bump(ms,500,850,1900,2400); beat = max(0, wave(ms, 300))*bump(ms,800,950,1800,1950)
    return add(dict(hand_L=(-1.3*up+0.5*beat*up, -0.9*up-0.4*beat, 1.2*up, -40*up, 0, 0)), held([(0,HOLD), (500,(-2.4,-1.4,2.6, -0.5,0.3,0.8)), (850,(-2.6,-0.9,5.3, -0.3,-0.1,0.95)), (1900,(-2.6,-0.9,5.3, -0.3,-0.1,0.95)), (a['end'],HOLD)], ms))
b.roar('rage', extra=rage_)
b.finish(('head','fer_3','foot_R','hips'))
