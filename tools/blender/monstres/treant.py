# Le Tréant : un arbre millénaire qui marche. Tronc noueux à visage, bras de branches jusqu'au sol, couronne d'automne, champignons qui luisent.
# python tools/blender/monstres/treant.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

BARK, DARK, PALE = mat('ecorce', (112,82,58)), mat('ecorce_sombre', (66,46,36)), mat('aubier', (196,160,110))
RED, ORANGE, GOLD, MOSS = mat('feuille_rouge', (178,56,36)), mat('feuille_orange', (226,116,34)), mat('feuille_or', (240,180,50)), mat('mousse', (98,124,52))
EYE, HOLE, SHROOM, STEM = mat('oeil', (210,255,110), 4), mat('creux', (26,18,14)), mat('champignon', (90,255,215), 2.6), mat('pied_champignon', (205,220,200))

BODY = [(0,0.15,1.75), (0,0.15,2.5), (0,0.05,3.3), (0,-0.1,4.15)]
NECK = [(0,-0.1,4.15), (0,-0.2,4.45)]
LEGS, ARMS = {}, {}

follow(['hips','spine','chest'])
flesh('tronc', [[((0,0.15,1.6),(0.9,0.75,0.55)), ((0,0.2,2.4),(0.68,0.65,0.7)), ((0.08,0.05,3.2),(0.92,0.72,0.7)), ((0,0,3.95),(1.15,0.8,0.6))]], BARK, 0.1, 1100, rough=0.09)
for k in range(9):  # côtes d'écorce, tordues
    a = 0.75 + k*0.62; x, y = math.sin(a), -math.cos(a)
    if abs(x) < 0.45 and y < 0: continue
    tube('nervure', [(x*0.95,y*0.75+0.15,1.45), (x*0.66+0.12*(-1)**k,y*0.62+0.15,2.45), (x*0.92,y*0.72+0.05,3.25), (x*1.02,y*0.75,4.0)], [0.2,0.15,0.17,0.1], DARK, DARK, 0.6, 0.12, 5)
for p, r in (((-0.75,0.35,2.3),0.24), ((0.68,0.55,2.95),0.3), ((0.3,0.85,3.7),0.26)): flesh('noeud', [[(p,r)]], DARK, 0.07, 70, rough=0.03)
for p, d in (((0.85,0.35,2.75),(1.55,0.8,3.35)), ((-0.6,0.75,3.0),(-1.0,1.6,3.3)), ((0.1,0.95,3.9),(0.3,1.85,4.4))): spike(p, d, 0.2, BARK, 6, (0,0,0.2)); spike(V(p).lerp(V(d),0.6), V(d)+V((0,0,0.45)), 0.08, DARK, 4)
def shroom(p, up, r):
    p, up = V(p), V(up).normalized(); top = p + up*r*1.2
    tube('pied', [p, top], [r*0.32, r*0.26], STEM, STEM, 0.2, 0, 6); spike(top-up*r*0.1, top+up*r*0.75, r, SHROOM, 7, steps=3); ball(top, r*0.55, SHROOM)
follow(['hips','spine'])
for p, up, r in (((0.62,-0.45,2.05),(0.7,-0.5,0.6),0.3), ((0.75,-0.25,2.35),(0.9,-0.3,0.5),0.19), ((-0.55,0.6,1.9),(-0.5,0.6,0.6),0.34)): shroom(p, up, r)
follow(['chest'])
for p, up, r in (((-1.05,0.0,4.25),(-0.3,-0.1,1),0.4), ((-0.7,-0.35,4.35),(-0.1,-0.35,1),0.24), ((-1.4,0.15,4.0),(-0.7,0,0.8),0.22), ((1.05,0.45,4.2),(0.35,0.3,1),0.3)): shroom(p, up, r)
for p, r in (((0.95,0.05,4.3),0.4), ((-0.9,0.3,4.25),0.34), ((0.2,0.55,4.3),0.45)): flesh('mousse', [[(p,(r,r,r*0.45))]], MOSS, 0.07, 70, rough=0.08)

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: V((s*x,y,z))
    f = LEGS[f'foot_{n}'] = [tuple(P(0.55,0.2,1.75)), tuple(P(1.0,-0.25,1.1)), tuple(P(1.1,0.15,0.48)), tuple(P(1.3,-0.5,0.12))]
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('jambe', [[(f[0],0.46), (f[1],0.34)], [(f[1],0.34), (f[2],0.36)]], BARK, 0.08, 380, rough=0.06)
    follow([f'foot_{n}']); flesh('souche', [[(f[2],0.4), (P(1.22,-0.2,0.22),(0.46,0.5,0.24))]], DARK, 0.08, 180, rough=0.05)
    for a, long in ((-0.5,1.15), (0.25,1.35), (1.05,1.05), (1.9,0.9), (2.9,0.95), (-1.5,0.7)):   # racines étalées
        o = V((s*math.sin(a),-math.cos(a),0)); c = P(1.18,-0.05,0.0)
        spike(c+V((0,0,0.45)), c+o*long+V((0,0,0.02)), 0.24, DARK if a > 0.5 else BARK, 5, o*0.25+V((0,0,0.12)), 4)

    a = ARMS[f'hand_{n}'] = [tuple(P(1.0,0.05,3.85)), tuple(P(2.65,0.15,3.2)), tuple(P(3.05,-0.65,1.7)), tuple(P(3.15,-1.05,1.0))]
    e, w = V(a[1]), V(a[2])
    follow(['chest', f'hand_{n}1']); flesh('epaule', [[(P(0.95,0.05,3.9),0.52)]], BARK, 0.08, 150, rough=0.07)
    follow([f'hand_{n}1']); tube('bras', [a[0], V(a[0]).lerp(e,0.5)+P(0.02,0.05,0.2), e], [0.34,0.25,0.3], BARK, DARK, 0.42, 0.14, 6)
    spike(V(a[0]).lerp(e,0.55)+V((0,0,0.2)), V(a[0]).lerp(e,0.55)+P(0.25,0.3,1.05), 0.13, DARK, 5, (0,0,0.15))
    spike(e, e+P(0.75,0.45,0.35), 0.18, BARK, 5, (0,0,0.2))
    layer('bras')
    follow([f'hand_{n}2']); tube('avant_bras', [e, e.lerp(w,0.5)+P(0.18,0,0.05), w], [0.26,0.24,0.36], BARK, DARK, 0.42, 0.14, 6)
    spike(e.lerp(w,0.4), e.lerp(w,0.4)+P(0.8,-0.15,0.15), 0.12, DARK, 5, (0,0,0.2))
    for i, c in enumerate((RED, ORANGE, GOLD)): p = e.lerp(w,0.4)+P(0.8,-0.15,0.15); o = P(0.45*math.cos(i*2.1),0.2*i-0.2,0.45*math.sin(i*2.1)); spike(p, p+o, 0.2, c, 4, (0,0,0.1), 2, 0.3)
    follow([f'hand_{n}']); flesh('paume', [[(w,0.42), (w.lerp(V(a[3]),0.6),0.34)]], DARK, 0.08, 180, rough=0.07)
    for dx, dy, long in ((0.45,-0.35,1.0), (0.05,-0.7,1.15), (-0.4,-0.45,1.0), (0.35,0.35,0.7), (-0.5,0.1,0.65)):   # doigts de brindilles
        base = w.lerp(V(a[3]),0.4); mid = base+P(dx*0.8,dy*0.8,-0.45*long); spike(base, mid, 0.17, BARK, 6, P(dx*0.2,dy*0.2,0.15)); spike(base.lerp(mid,0.75), mid+P(dx*0.15,dy*0.35,-0.45*long), 0.1, PALE, 5)
    layer('bras_casse')
    follow([f'hand_{n}2']); tube('moignon', [e, e.lerp(w,0.3)], [0.27,0.24], BARK, DARK, 0.3, 0.14, 8)
    for k in range(5): o = V((math.cos(k*1.26)*0.18, math.sin(k*1.26)*0.18, 0)); spike(e.lerp(w,0.26)+o, e.lerp(w,0.46+0.04*(k%3))+o*1.6, 0.12, PALE, 4, steps=2)
    layer()

# --- le visage, creusé dans le haut du tronc
follow(['head'])
flesh('front', [[((0,-0.12,4.35),(0.85,0.7,0.55)), ((0,-0.05,4.95),(0.55,0.5,0.45))]], BARK, 0.09, 420, rough=0.06)
FACE = mat('visage', (206,164,104))
flesh('masque', [[((-0.45,-0.78,4.3),(0.44,0.2,0.42)), ((0,-0.84,4.0),(0.48,0.22,0.7)), ((0.45,-0.78,4.3),(0.44,0.2,0.42))]], FACE, 0.07, 300, rough=0.025)
for s in (-1,1):
    ball((s*0.38,-0.86,4.32), 0.24, HOLE); ball((s*0.37,-1.05,4.3), 0.14, EYE)
    spike((s*0.04,-1.0,4.48), (s*1.05,-0.6,4.95), 0.25, DARK, 6, (0,-0.15,0.12))   # sourcils sévères
    spike((s*0.6,-0.72,4.05), (s*0.9,-0.5,3.25), 0.17, DARK, 5, (0,-0.15,0))       # joues
spike((0,-0.92,4.35), (0,-1.45,3.75), 0.24, BARK, 7, (0,-0.12,0.1))                  # le nez, une branche cassée
ball((0,-0.74,3.52), 0.4, HOLE); ball((0,-0.86,3.45), 0.16, mat('braise_verte', (150,200,60), 2))
for x in (-0.26,0.02,0.28): spike((x,-0.86,3.82), (x*0.9,-0.98,3.45), 0.09, PALE, 4)
follow(['jaw']); flesh('menton', [[((-0.34,-0.82,3.2),0.17), ((0,-0.95,3.08),0.24), ((0.34,-0.82,3.2),0.17)]], BARK, 0.06, 200, rough=0.03)
for k, x in enumerate((-0.3,0.3)): spike((x,-0.95,3.05), (x*1.7,-1.05,2.35+0.2*(k%2)), 0.13, MOSS, 5, (0,-0.1,0), 4, 0.6)   # barbe de mousse
for x in (-0.18,0.18): spike((x,-0.95,3.2), (x,-1.0,3.5), 0.08, PALE, 4)

# --- la couronne : des branches, puis des paquets de feuilles
follow(['head'])
LIMBS = [((0.25,0,4.9),(1.55,-0.15,5.75)), ((-0.3,0,4.9),(-1.6,0.1,5.65)), ((0,0.15,5.1),(0.15,0.3,6.5)), ((0.2,0.3,4.8),(0.85,1.35,5.5)), ((-0.2,0.3,4.8),(-0.95,1.25,5.55))]
for a, c in LIMBS:
    a, c = V(a), V(c); tube('branche', [a, a.lerp(c,0.5)+V((0,0,0.2)), c], [0.24,0.15,0.08], BARK, DARK, 0.4, 0.1, 6)
    spike(a.lerp(c,0.55), a.lerp(c,0.7)+V((0,-0.3,0.75)), 0.09, DARK, 4)
def leaves(p, r, m, seed):
    flesh('feuillage', [[(p,(r,r,r*0.72))]], m, 0.11, 120, rough=0.13)
    for k in range(6):
        a = k*2.4+seed; o = V((math.cos(a), math.sin(a), 0.5*math.sin(a*1.7))); spike(V(p)+o*r*0.7, V(p)+o*(r+0.5)-V((0,0,0.14)), 0.28, m, 4, (0,0,0.1), 2, 0.3)
layer('couronne')
for i, (p, r, m) in enumerate((((1.75,-0.2,5.95),0.72,ORANGE), ((-1.8,0.05,5.9),0.75,RED), ((0.15,0.35,6.65),0.9,GOLD), ((0.95,1.4,5.55),0.7,RED), ((-1.05,1.3,5.6),0.72,ORANGE),
                               ((0.95,0.15,6.15),0.72,RED), ((-0.85,0.05,6.2),0.75,ORANGE), ((0.05,1.05,5.95),0.75,ORANGE), ((-0.55,-0.35,5.75),0.45,GOLD), ((0.65,-0.35,5.7),0.42,RED))): leaves(p, r, m, i)
layer('couronne_casse')
for i, (a, c) in enumerate(LIMBS):
    c = V(c); spike(c, c+V((0.25*(-1)**i,0.1,0.6)), 0.09, PALE, 4)
    if i in (1, 3): leaves(c, 0.34, RED if i == 1 else ORANGE, i)
layer()

# --- les racines qui jaillissent : cachées sous le sol, chacune à un os
ROOTS = [(0,-2.9), (-0.95,-2.6), (0.95,-2.6), (0,-4.7), (-1.05,-4.4), (1.05,-4.4)]   # trois près, trois loin
CHAINS = {}
for i, (x, y) in enumerate(ROOTS):
    n = f'racine{i}'; CHAINS[n] = [(x,y,-3.0), (x,y,-0.8)]; follow([f'{n}_1'])
    for k, (dx, dy, h, r) in enumerate(((0,0,0,0.38), (0.42,0.15,-0.75,0.24), (-0.38,-0.2,-1.1,0.2))):
        base = V((x+dx*0.6,y+dy*0.6,-3.2)); tip = V((x+dx+0.25*math.sin(i*2+k),y+dy-0.2,-0.35+h)); spike(base, tip, r, BARK if k != 1 else DARK, 6, (0.3*(-1)**(i+k),0.25,0), 4)
        spike(base.lerp(tip,0.62), base.lerp(tip,0.72)+V((0.45*(-1)**(i+k),0,0.3)), 0.11, PALE, 4, steps=2)

class Arbre(Beast):
    """En plus : racines=(hauteur des trois près, des trois loin), de 0 (sous terre) à 1."""
    def pose(self, ms=0.0, **p):
        near, far = p.pop('racines', (0, 0)); p['sway'] = 0; super().pose(ms, **p)
        for i in range(6): self.rig.move(f'racine{i}_1', (0, 0, 3.0*(near if i < 3 else far)))

b = Arbre('treant', BODY, NECK, ((0,-0.2,4.45), (0,-1.15,4.3)), ((0,-0.4,3.4), (0,-1.0,3.1)), (), LEGS, ARMS, chains=CHAINS, hang={n: 'root' for n in CHAINS},
    low=0.8, walk_ms=1900, lift=0.75, topple=3, gait={'foot_L': 0.0, 'foot_R': 0.5})

def arms(x=0.0, y=0.0, z=0.0, pitch=0.0, yaw=0.0, roll=0.0): return b.both('hand', x, y, z, pitch, yaw, roll)
def idle(ms):  # un vieil arbre qui respire : la couronne frémit
    w = wave(ms, 3000)
    return add(dict(chest=1.5*w, hips=(0.05*wave(ms,3000,0.25),0,-0.03*w), head_roll=4*wave(ms,3000,0.2), neck_yaw=-5*wave(ms,3000), gape=4*wave(ms,1500)), arms(0.1*w, 0, 0.14*wave(ms,3000,0.15)))
def walk(ms):  # il tangue lourdement d'une souche sur l'autre, les branches en balancier
    s = wave(ms, 1900, 0.1)
    return add(dict(roll=7*s, hips=(0.22*s,0,0.05*abs(s)), twist=6*s, head_roll=-6*wave(ms,1900,0.22), chest=4), {'hand_L': (0.1, 0.65*s, 0.2+0.2*max(0,s), -14*s), 'hand_R': (-0.1, -0.65*s, 0.2+0.2*max(0,-s), 14*s)})
def lie(z=-0.45):  # les branches posées au sol
    return arms(0.15, -0.9, z+0.35, -25)
b.bows = dict.fromkeys(('racines','abattre'), dict(pitch=18, chest=38, neck=-20, head=10, hips=(0,0,-0.6)))
b.basics(idle=idle, walk=walk, stride=1.0, slump=add(dict(pitch=24, chest=38, neck=20, head=18, head_roll=-14), lie()), dead=dict(pitch=10, roll=14, chest=8, head_roll=30, hips=(0.4,0,-0.2)))

# ------------------------------------------------------------ 1. gifle : une branche part très loin derrière, et balaie tout le devant
def arc(angle, reach, z):
    """Cible du poignet droit à `angle` degrés (0 = devant, < 0 = à sa droite)."""
    a = math.radians(angle); return V((-1.0+math.sin(a)*reach, 0.05-math.cos(a)*reach, z)) - V(ARMS['hand_R'][2])
def slap(ms, a):
    t, e = a['active'][0]; end = a['end']
    keys = [(0, [0,0,0, 0]), (t*0.6, [*arc(-125, 2.9, 4.4), -40]), (t-60, [*arc(-105, 3.2, 3.8), -46]), ((t+e)/2, [*arc(-5, 3.5, 1.5), 0]), (e+90, [*arc(70, 3.1, 1.6), 38]), (e+800, [*arc(78, 3.0, 1.2), 36]), (end, [0,0,0, 0])]
    v = track(keys, ms); tw = v[3]; wind_ = bump(ms, t*0.15, t*0.6, t-120, t); low = bump(ms, t-100, e, e+700, end)
    return dict(hand_R=(*v[:3], 0, tw*1.6, 0), hand_L=(0.7*(wind_+low), 0.8*low-0.5*wind_, 0.9*wind_), twist=tw*0.9, neck_yaw=-tw*0.5, chest=-10*wind_+16*low, hips=(0,-0.35*low+0.2*wind_,-0.4*low), head_roll=-tw*0.3, gape=26*low,
        foot_L=(0,-0.6*low,0.5*bump(ms,t-350,t-150,t-130,t)))
b.play('gifle', slap)
# ------------------------------------------------------------ 2. racines : il plante ses branches, et elles ressortent devant lui, près puis loin
def roots(ms, a):
    (t1, e1), (t2, e2) = a['active']; end = a['end']
    lift = bump(ms, 0, 420, 600, 800); plant = track([(620,0),(880,1),(e2+300,1),(e2+900,0)], ms)
    up = lambda t: track([(t-430,0),(t-130,0.16),(t-60,0.2),(t+40,1),(t+450,0.95),(t+850,0)], ms)
    return add(dict(pitch=-6*lift+14*plant, chest=-8*lift+16*plant, hips=(0,0.3*lift,-0.55*plant), neck=-10*plant, head=-14*plant, gape=30*bump(ms,t1-100,t1,e2,e2+400), racines=(up(t1), up(t2)), head_roll=3*wave(ms,160)*plant),
        arms(0.2*lift-0.85*plant, -0.4*lift-1.2*plant, 3.2*lift+0.45*plant+0.3*(bump(ms,t1-300,t1-150,t1-100,t1)+bump(ms,t2-300,t2-150,t2-100,t2)), -30*lift+20*plant), b.both('foot', 0.3*plant))
b.play('racines', roots)
# ------------------------------------------------------------ 3. abattre : les deux branches au ciel, puis au sol
def fell(ms, a):
    t, e = a['active'][0]; end = a['end']
    u = track([(0,0),(t*0.55,1),(t-140,1.05),(t,0),(end,0)], ms); d = track([(t-140,0),(t,1),(e+800,1),(e+1350,0)], ms)
    return add(dict(pitch=-9*u+15*d, chest=-14*u+22*d, hips=(0,0.4*u-0.5*d,0.2*u-0.65*d), neck=14*u-8*d, head=-14*u+14*d, gape=20*u+34*d, foot_R=(0,-0.5*d,0.4*bump(ms,t-300,t-150,t-130,t))),
        arms(-1.4*u-1.2*d, 0.5*u-2.0*d, 5.0*u+0.6*d, -70*u+10*d))
b.play('abattre', fell)
# ------------------------------------------------------------ 4. la couronne secouée : il se tord à droite, à gauche, puis tout lâche autour de lui
def shake(ms, a):
    t = a['active'][0][0]; end = a['end']
    tw = track([(0,0),(t*0.25,30),(t*0.45,-32),(t*0.62,34),(t*0.78,-36),(t-120,44),(t+60,-30),(t+300,-12),(end,0)], ms)
    open_ = bump(ms, t*0.15, t*0.5, t+350, end); slam_ = track([(t-260,0),(t-100,-0.5),(t+20,1),(t+600,0.8),(end,0)], ms)
    return add(dict(twist=tw, head_yaw=-tw*0.4, head_roll=tw*0.55, neck_yaw=tw*0.5, roll=tw*0.12, hips=(0,0,0.2*max(0,-slam_)-0.6*max(0,slam_)), chest=10*max(0,slam_), gape=34*open_,
        foot_L=(0.3*max(0,slam_),0,0.4*max(0,-slam_)), foot_R=(-0.3*max(0,slam_),0,0.4*max(0,-slam_))), arms(0.3*open_, -0.1*open_, 1.7*open_-1.1*max(0,slam_), -20*open_))
b.play('secousse', shake)
# ------------------------------------------------------------ 5. spores : la couronne au ciel, il souffle des nuées qui retombent
def spores(ms, a):
    vs = [v['at'] for v in a['shoots']['volleys']]; end = a['end']; up = track([(0,0),(vs[0]-200,1),(vs[-1]+250,1),(end,0)], ms)
    puff = sum(bump(ms, v-220, v-20, v+40, v+240) for v in vs)
    return add(dict(pitch=-8*up, chest=-14*up-5*puff, neck=20*up, head=-30*up-6*puff, gape=26*up+18*puff, hips=(0,0.2*up,-0.2*puff), head_roll=5*wave(ms,520)*up),
        arms(0.2*up, 0.2*up, 2.6*up+0.3*puff, -40*up))
b.play('spores', spores)
bpy.data.actions.remove(bpy.data.actions['rage'])
b.roar('rage', extra=lambda ms, a: add(arms(0.4*bump(ms,500,850,1900,2400), 0, 3.0*bump(ms,500,850,1900,2400)), {'twist': 9*wave(ms,200)*bump(ms,700,850,1800,2000), 'racines': (0.55*bump(ms,760,860,1500,2100), 0)}))
b.finish(('head','hand_R','hand_L','racine0_1','racine3_1'))
