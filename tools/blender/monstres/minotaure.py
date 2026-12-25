# Le Minotaure : un buste énorme sur des jambes courtes à sabots, des cornes immenses, et une hache de pierre tenue à deux mains.
# python tools/blender/monstres/minotaure.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

HIDE, DARK, MUZZLE, SHIN = mat('cuir_roux', (158,80,42)), mat('criniere', (64,34,28)), mat('mufle', (196,142,108)), mat('jarret', (112,58,36))
HORN, TIP, HOOF, BRONZE = mat('corne', (236,222,186)), mat('pointe_corne', (96,62,44)), mat('sabot', (44,34,32)), mat('bronze', (214,150,56))
EYE, STONE, EDGE, WOOD = mat('oeil', (255,84,40), 4), mat('pierre', (128,124,126)), mat('tranchant', (206,204,200)), mat('manche', (110,72,40))

BODY = [(0,0.2,1.85), (0,0.12,2.4), (0,-0.1,3.1), (0,-0.45,3.9)]
NECK = [(0,-0.45,3.9), (0,-1.0,4.28)]
HEAD = at(NECK[-1], 6, 0, 0, 1.08)
LEGS, ARMS = {}, {}

follow(['hips','spine','chest'])
flesh('bassin', [[((0,0.2,1.8),(0.72,0.55,0.5)), ((0,0.12,2.4),(0.68,0.52,0.6)), ((0,-0.05,3.0),(1.0,0.72,0.7))]], HIDE, 0.1, 900)
follow(['chest'])
flesh('buste', [[((0,-0.1,3.25),(1.25,0.85,0.75)), ((0,-0.2,3.75),(1.4,0.9,0.68))], [((-1.05,0,3.85),0.68), ((0,0.15,4.0),0.85), ((1.05,0,3.85),0.68)]], HIDE, 0.1, 1800)
for s in (-1,1):
    flesh('pectoral', [[((s*0.2,-0.78,3.6),(0.3,0.25,0.3)), ((s*0.75,-0.82,3.62),(0.58,0.34,0.38))]], MUZZLE, 0.08, 220, rough=0.01)
# ceinture et pagne de bronze
follow(['hips'])
flesh('ceinture', [[((-0.5,0.05,2.05),(0.34,0.55,0.16)), ((0,-0.1,2.05),(0.5,0.6,0.16)), ((0.5,0.05,2.05),(0.34,0.55,0.16))]], BRONZE, 0.07, 260, rough=0)
for k, (x, z) in enumerate(((-0.42,1.05),(0,0.82),(0.42,1.05))):
    spike((x,-0.55,2.0), (x*1.25,-0.72,z), 0.3, DARK if x else BRONZE, 5, (0,-0.08,0), 4, 0.25, (1,0,0))
spike((0,0.6,2.0), (0,1.0,0.8), 0.45, DARK, 5, (0,0.1,0), 4, 0.25, (1,0,0))
# queue
follow(['hips','tail1','tail2','tail3'])
TAIL = [(0,0.55,1.95), (0,1.35,1.75), (0,1.75,1.15), (0,1.9,0.65)]
tube('queue', TAIL, [0.16,0.1,0.09,0.08], HIDE, HIDE, 0.3, 0.05, 6)
follow(['tail3'])
for k in range(6): a = k*1.05; spike(TAIL[-1], V(TAIL[-1])+V((0.22*math.cos(a),0.25+0.15*math.sin(a),-0.55)), 0.17, DARK, 5)

# --- la crinière : des mèches dures sur la nuque, les épaules et le dos
follow(['chest','neck1'])
flesh('cou', [[((0,-0.35,3.85),(0.78,0.66,0.66)), ((0,-1.0,4.28),(0.55,0.52,0.52))]], DARK, 0.09, 420)
for i in range(34):
    t = (i % 17)/16; a = -1.25 + 2.5*((i*7) % 17)/16; row = i//17
    base = V((math.sin(a)*(1.05-0.35*row), -0.55+0.35*row+0.45*math.cos(a)*t, 4.35+0.38*math.cos(a)-0.55*row*t))
    spike(base, base+V((math.sin(a)*0.55, 0.5+0.35*t, 0.45-0.5*t)), 0.24, DARK, 5, (0,0,0.18), 3, 0.5)
for k in range(5): z = 3.9-0.4*k; spike((0,0.75-0.06*k,z), (0,1.35-0.1*k,z-0.25), 0.22, DARK, 4, (0,0,0.15), 3, 0.5, (1,0,0))

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    f = LEGS[f'foot_{n}'] = [P(0.58,0.22,1.9), P(0.85,-0.45,1.15), P(0.86,0.3,0.52), P(0.9,-0.02,0.12)]
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('cuisse', [[(f[0],(0.48,0.55,0.5)), (f[1],0.34)], [(f[1],0.32), (f[2],0.19)]], SHIN, 0.08, 560)
    follow([f'foot_{n}']); flesh('canon', [[(f[2],0.19), (P(0.89,0.05,0.25),(0.26,0.26,0.2))]], SHIN, 0.07, 160)
    tube('fer_sabot', [P(0.9,0.06,0.36), P(0.9,0.02,0.2)], [0.33,0.37], BRONZE, BRONZE, 0.2, 0, 8)
    spike(P(0.9,0.14,0.28), P(0.92,-0.52,0.0), 0.36, HOOF, 7, (0,-0.02,0.1), 4, 0.75, (1,0,0))
    for k in range(7): a = k*0.9; spike(P(0.88,0.12,0.45), P(0.88+0.34*math.cos(a),0.12+0.34*math.sin(a),0.18), 0.12, HIDE, 4, steps=2)

# bras : l'un et l'autre mènent à la hache (poses de repos différentes)
W = {'R': V((-1.3,-1.35,2.85)), 'L': V((0.12,-1.55,2.05))}
for s, n, elbow, tip in ((1,'L',(1.95,-0.65,2.55),(-0.18,-1.6,2.2)), (-1,'R',(-2.2,-0.4,2.7),(-1.02,-1.6,2.72))):
    a = ARMS[f'hand_{n}'] = [(s*1.38,-0.15,3.72), elbow, tuple(W[n]), tip]
    follow(['chest', f'hand_{n}1']); ball((s*1.42,-0.12,3.75), 0.55, HIDE)
    follow([f'hand_{n}1', f'hand_{n}2']); flesh('bras', [[(a[0],0.46), (V(a[0]).lerp(V(a[1]),0.5),0.5), (a[1],0.3)], [(a[1],0.3), (V(a[1]).lerp(V(a[2]),0.4),0.42), (a[2],0.25)]], HIDE, 0.08, 620)
    follow([f'hand_{n}2']); c = V(a[1]).lerp(V(a[2]),0.55); d = (V(a[2])-V(a[1])).normalized(); tube('bracelet', [c-d*0.02, c+d*0.3, c+d*0.55], [0.4,0.36,0.3], BRONZE, BRONZE, 0.28, 0.12, 8)
    follow([f'hand_{n}']); flesh('poing', [[(W[n],0.33), (V(tip),0.24)]], MUZZLE if n == 'R' else HIDE, 0.07, 240, rough=0.01)

# --- la hache : le manche passe par les deux poings
D = (W['R']-W['L']).normalized(); GRIP = (W['R']-W['L']).length
E = V((-D.z, 0, D.x)).normalized()          # le sens des fers
if E.z < 0: E = -E
layer('hache')
follow(['hand_R'])
tube('manche', [W['R']-D*2.3, W['R'], W['R']+D*2.35], [0.13,0.12,0.13], WOOD, WOOD, 0.45, 0.06, 7)
ball(W['R']-D*2.3, 0.2, BRONZE)
for k in (-0.45, 0.45, 1.05): tube('lien', [W['R']+D*(k-0.1), W['R']+D*(k+0.1)], [0.18,0.18], BRONZE, BRONZE, 0.2, 0.1, 8)
C = W['R']+D*1.8; N = D.cross(E).normalized()
def blade(sign, size, m):
    """Un fer en croissant : une dalle épaisse au bord clair."""
    bm = bmesh.new(); out = E*sign
    pts = [C-D*0.3, C-D*0.85*size+out*0.95*size, C-D*0.45*size+out*1.45*size, C+out*1.55*size, C+D*0.55*size+out*1.45*size, C+D*0.95*size+out*0.95*size, C+D*0.3]
    faces = []
    for k in (-1,1): faces.append([bm.verts.new(p + N*k*(0.17 if i in (0,6) else 0.07)) for i, p in enumerate(pts)])
    for f in faces: bm.faces.new(f)
    for i in range(7): bm.faces.new((faces[0][i], faces[0][(i+1)%7], faces[1][(i+1)%7], faces[1][i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('fer', bm, m)
    for i in range(1,5): spike(pts[i]-out*0.08, pts[i+1]-out*0.08, 0.13, EDGE, 4, out*0.1, 3, 0.6)
    return o
blade(1, 1.22, STONE); blade(-1, 0.95, STONE)
ball(C, 0.3, BRONZE); spike(C+D*0.3, C+D*1.0, 0.18, EDGE, 5)
layer('hache_casse')
blade(1, 0.45, STONE); ball(C, 0.3, BRONZE)
for k in (-0.5, 0.3): spike(C+E*-0.15+D*k*0.4, C-E*0.8+D*k, 0.22, STONE, 4, steps=2, thin=0.5)
layer()

follow(['head'])
with place(HEAD):
    flesh('crane', [[((0,0,0.05),(0.6,0.5,0.52)), ((0,-0.4,0.0),(0.5,0.45,0.44))]], HIDE, 0.06, 500, rough=0.01)
    flesh('chanfrein', [[((0,-0.45,0.05),(0.36,0.35,0.3)), ((0,-1.0,-0.22),(0.36,0.32,0.27))]], HIDE, 0.06, 320, rough=0.01)
    flesh('mufle', [[((0,-1.08,-0.28),(0.43,0.26,0.27))]], MUZZLE, 0.05, 220, rough=0)
    for s in (-1,1):
        ball((s*0.2,-1.3,-0.22), 0.09, HOOF); ball((s*0.34,-0.74,0.22), 0.11, EYE)
        spike((s*0.08,-0.85,0.34), (s*0.62,-0.5,0.4), 0.17, DARK, 5, (0,0,0.1), 4, 0.6)   # arcades
        spike((s*0.5,0.0,0.0), (s*1.1,0.2,-0.3), 0.2, HIDE, 5, (0,0,0.15), 4, 0.35, (0,1,0))  # oreilles
    tube('anneau', [(-0.2,-1.3,-0.36), (-0.16,-1.4,-0.6), (0,-1.43,-0.68), (0.16,-1.4,-0.6), (0.2,-1.3,-0.36)], [0.055]*5, BRONZE, BRONZE, 0.2, 0, 6)
    for k in range(7): spike((0.3*math.sin(k-3),-0.1,0.45), (0.45*math.sin(k-3),0.25+0.1*(k%2),0.85), 0.17, DARK, 4, (0,-0.2,0.1), 3, 0.6)
    layer('cornes')
    for s in (-1,1):
        tube('corne', [(s*0.4,-0.12,0.38), (s*1.05,-0.1,0.45), (s*1.6,-0.35,0.72)], [0.27,0.23,0.18], HORN, HORN, 0.3, 0.07, 8)
        spike((s*1.55,-0.33,0.69), (s*2.05,-1.05,1.75), 0.19, HORN, 7, (s*0.3,0.02,-0.1), 6)
        spike((s*1.86,-0.77,1.32), (s*2.07,-1.09,1.8), 0.1, TIP, 6, steps=3)
        for x in (0.62, 0.9): tube('virole', [(s*x,-0.11,0.41), (s*(x+0.12),-0.11,0.43)], [0.31,0.31], BRONZE, BRONZE, 0.15, 0, 8)
    layer('cornes_casse')
    for s in (-1,1):
        tube('corne', [(s*0.4,-0.12,0.38), (s*0.9,-0.1,0.43)], [0.27,0.22], HORN, HORN, 0.3, 0.07, 8); spike((s*0.88,-0.1,0.43), (s*1.12,-0.2,0.66), 0.2, TIP, 5, steps=2)
    layer()
    follow(['jaw']); flesh('machoire', [[((0,-0.45,-0.34),(0.28,0.3,0.16)), ((0,-0.98,-0.5),(0.26,0.24,0.12))]], DARK, 0.05, 180, rough=0)
    for k in range(5): x = 0.1*(k-2); spike((x,-0.85,-0.56), (x*1.4,-0.9,-0.95+0.05*abs(k-2)), 0.09, DARK, 4)

FER = [tuple(W['R']-D*2.3), tuple(W['R']), tuple(C), tuple(C+D*0.9)]   # repères de la hache pour le jeu : pommeau, poing, fers, pointe

class Taureau(Beast):
    def pose(self, ms=0.0, **p): p['sway'] = 0; super().pose(ms, **p)   # la hache ne flotte pas

b = Taureau('minotaure', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-1.25,-0.2))), (HEAD@V((0,-0.35,-0.3)), HEAD@V((0,-1.15,-0.5))), TAIL, LEGS, ARMS, low=0.7, walk_ms=1150, lift=0.6, topple=4, gait={'foot_L': 0.0, 'foot_R': 0.5},
    chains={'fer': FER}, hang={'fer': 'hand_R'})
REST = {n: V(a[2]) for n, a in ARMS.items()}

# ------------------------------------------------------------ tenir la hache : où est le poing droit, vers où va le manche, où regarde le fer
def frame_of(d, e):
    d = d.normalized(); e = (e - d*d.dot(e)).normalized(); return Matrix((d, e, d.cross(e))).transposed()
M0 = frame_of(D, E)
def grip(P, d, e, both=True):
    P, d = V(P), V(d).normalized(); q = (frame_of(d, V(e)) @ M0.transposed()).to_quaternion(); eu = q.to_euler('YXZ')
    turn = (math.degrees(eu.x), math.degrees(eu.z), math.degrees(eu.y)); out = {'hand_R': (*(P - REST['hand_R']), *turn)}
    if both: out['hand_L'] = (*(P - d*GRIP - REST['hand_L']), *turn)
    return out
HOLD = (*W['R'], *D, *E)
def held(keys, ms):
    """Une suite de tenues [(ms, (poing, manche, fer))], adoucie."""
    v = track(keys, ms); return grip(v[0:3], v[3:6], v[6:9])
def stance(k):  # jambes écartées pour encaisser
    return b.both('foot', 0.3*k, 0, 0)
def walk(ms):  # pas lourd : les épaules roulent, la hache bat
    s = wave(ms, 1150, 0.1); c = wave(ms, 575)
    return add(dict(twist=9*s, chest=8+4*c, neck=-8, head=6, hips=(0.12*s,0,-0.1*abs(c)), roll=4*s), grip((-1.3+0.12*s,-1.35-0.25*s,2.85+0.12*c), D, E))
def idle(ms):  # il souffle fort et remue la tête
    w = wave(ms, 3000); snort = bump(ms, 1900, 2050, 2250, 2500)
    return add(dict(chest=2+4*w, hips=(0,0,-0.06*w), neck=-6*snort, head=14*snort, head_yaw=9*wave(ms,3000,0.3), head_roll=7*snort*wave(ms,200), gape=12*snort, foot_R=(0, 0.35*snort, 0.3*max(0, wave(ms,250))*snort)), grip((-1.3,-1.35,2.85+0.12*w), D, E))
SLUMP = add(dict(pitch=-2, chest=2, hips=(0,0.3,0), neck=30, head=10, head_roll=-12), grip((-1.6,-1.8,1.9), (-0.98,-0.15,-0.05), (0,-1,0.2)), stance(1.2))
DEAD = dict(pitch=8, roll=24, chest=6, neck=4, hips=(0.55,0.2,-0.15), head_roll=34, head_yaw=20)
b.basics(idle=idle, walk=walk, slump=SLUMP, dead=DEAD)
def reel(ms):  # il chancelle, la hache pend
    hit, sag, shake = bump(ms,0,130,330,700), bump(ms,250,500,1100,1400), bump(ms,600,760,1050,1300)
    return add(dict(pitch=-8*hit+10*sag, hips=(0.2*hit, 0.35*bump(ms,0,150,600,1100), -0.35*sag), roll=8*hit, chest=-8*hit+12*sag, head=-25*hit+20*sag, neck_yaw=30*hit+16*wave(ms,300)*shake, head_roll=28*hit, gape=30*bump(ms,0,130,500,800), foot_L=(0,0.55*bump(ms,0,200,900,1300),0.35*bump(ms,0,100,150,330))),
        grip((-1.3-0.4*bump(ms,0,200,900,1400), -1.35+0.3*bump(ms,0,150,500,900), 2.85-0.6*bump(ms,200,500,1100,1400)), D, E))
bpy.data.actions.remove(bpy.data.actions['reel']); b.clip('reel', 1400, reel)
# ------------------------------------------------------------ 1. la hache abattue de très haut
UP = (-0.45,-0.55,5.35, 0.08,0.62,0.78, 0,0.78,-0.62)
def chop(ms, a):
    t, e = a['active'][0]
    pose = held([(0,HOLD), (t*0.45,UP), (t-230,(-0.45,-0.35,5.45, 0.05,0.85,0.5, 0,0.5,-0.85)), (t-90,(-0.45,-1.2,5.2, 0,-0.2,0.98, 0,-0.98,-0.2)), (t+30,(-0.4,-2.2,3.25, 0,-0.93,-0.36, 0,0.36,-0.93)), (e+750,(-0.4,-2.2,3.25, 0,-0.93,-0.36, 0,0.36,-0.93)), (e+1300,(-1.1,-1.8,2.6, -0.8,-0.4,0.4, 0.4,0.1,0.9)), (a['end'],HOLD)], ms)
    up = bump(ms, t*0.15, t*0.55, t-180, t-40); down = track([(t-110,0),(t+30,1),(e+750,1),(e+1250,0)], ms); tug = bump(ms, e+250, e+450, e+500, e+750)
    return add(pose, dict(pitch=-9*up+17*down, chest=-14*up+20*down-6*tug, hips=(0,0.25*up-0.3*down, 0.15*up-0.45*down+0.15*tug), neck=10*up-6*down, head=-10*up+12*down, gape=24*up+34*down, tail=18*up, foot_L=(0,-0.6*down,0.5*bump(ms,t-400,t-220,t-160,t))), stance(down))
b.play('hache', chop)
# ------------------------------------------------------------ 2. fauche : à plat d'un côté à l'autre, puis le revers
def flat(angle, z=2.7, out=1.5, cy=-0.55, lead=1):
    """La hache à plat, pointée vers `angle` (degrés, 0 = devant, > 0 = à sa gauche)."""
    a = math.radians(angle); d = (math.sin(a), -math.cos(a), -0.12)
    return (math.sin(a)*out*0.7, cy - math.cos(a)*out*0.75, z, *d, math.cos(a)*lead, math.sin(a)*lead, 0)
def reap(ms, a):
    (t1, e1), (t2, e2) = a['active']
    pose = held([(0,HOLD), (t1*0.55,flat(-105,3.1)), (t1-40,flat(-110,3.0)), ((t1+e1)/2,flat(0,2.2,2.1)), (e1+80,flat(80,2.4)), (t2-330,flat(95,3.0,lead=-1)), (t2-40,flat(100,2.9,lead=-1)), ((t2+e2)/2,flat(0,2.2,2.1,lead=-1)), (e2+90,flat(-85,2.4,lead=-1)), (e2+600,flat(-95,2.2,lead=-1)), (a['end'],HOLD)], ms)
    tw = track([(0,0),(t1*0.55,-42),(t1-40,-46),(e1+90,34),(t2-300,42),(t2-40,44),(e2+90,-36),(e2+600,-36),(a['end'],0)], ms); low = bump(ms, t1-200, t1, e2, e2+700)
    return add(pose, dict(twist=tw, neck_yaw=-tw*0.5, chest=12*low, hips=(0,-0.25*low,-0.3*low), gape=30*bump(ms,t1-80,t1,e2,e2+300), head=8*low, foot_L=(0,-0.45*bump(ms,t1-300,t1,e2,e2+600),0.35*bump(ms,t1-300,t1-160,t1-140,t1)), foot_R=(0,-0.4*bump(ms,t2-300,t2,e2,e2+600),0.35*bump(ms,t2-300,t2-160,t2-140,t2))), stance(low*0.8))
b.play('fauche', reap)
# ------------------------------------------------------------ 3. le grand tour : la hache tendue, un tour complet
def whirl(ms, a):
    t, e = a['active'][0]; s0, s1 = t-260, e+270; go = clamp((ms-s0)/(s1-s0))
    pose = held([(0,HOLD), (s0-420,flat(-120,3.3,1.4)), (s0,flat(-130,3.2,1.4)), (s0+160,flat(-90,2.3,2.1)), (s1-80,flat(-85,2.3,2.1)), (s1+420,flat(-60,1.9,1.7)), (a['end'],HOLD)], ms)
    wind_ = bump(ms, 0, s0-300, s0-60, s0+120); run = bump(ms, s0-60, s0+120, s1-60, s1+240); dizzy = bump(ms, s1, s1+200, s1+600, a['end'])
    return add(pose, dict(root=-30*wind_+360*go if ms < s1 else 0, twist=-34*wind_+22*run, chest=10*wind_+6*run+12*dizzy, hips=(0,0.1*run,-0.45*wind_-0.3*run-0.2*dizzy), neck=-10*wind_, head=10*wind_+8*dizzy*wave(ms,600), gape=30*run,
        foot_L=(0,0,0.45*max(0,wave(ms,260))*run), foot_R=(0,0,0.45*max(0,wave(ms,260,0.5))*run), tail=30*run, tail_yaw=-40*run), stance(wind_+run*0.6))
b.play('tournoiement', whirl)
# ------------------------------------------------------------ 4. charge : cornes basses, puis il reste plié, à bout de souffle
def bull(ms, a):
    r = a['rush']; t0, t1 = r['from'], r['to']; end = a['end']
    low = track([(0,0),(t0*0.5,1),(t1+100,1),(t1+450,0.2),(end,0)], ms); tired = track([(t1+150,0),(t1+600,1),(end-500,1),(end,0)], ms); pant = wave(ms, 430)*tired
    pose = held([(0,HOLD), (t0*0.5,(-1.7,-0.5,2.5, -0.5,0.8,0.3, 0,-0.3,0.9)), (t1,(-1.75,-0.45,2.55, -0.5,0.8,0.32, 0,-0.3,0.9)), (t1+650,(-0.9,-2.1,2.55, -0.12,-0.45,-0.88, 1,0,0)), (end-550,(-0.9,-2.1,2.55, -0.12,-0.45,-0.88, 1,0,0)), (end,HOLD)], ms)
    return add(pose, dict(pitch=24*low+10*tired, chest=16*low+16*tired+4*pant, neck=-42*low-14*tired, head=26*low+18*tired, head_yaw=5*wave(ms,380)*bump(ms,0,200,t0-100,t0), hips=(0,-0.2*low, -0.2*tired+0.08*pant), gape=10*low+tired*(26+14*pant), tail=30*low-20*tired), stance(tired))
b.charge('charge', stoop=0, gallop=0.85, beat=340, extra=bull)
# ------------------------------------------------------------ 5. bond : la hache levée, il retombe en fendant le sol
def pounce(ms, a):
    t0, t1 = a['flight']['from'], a['flight']['to']
    pose = held([(0,HOLD), (t0*0.7,(-1.6,-0.7,2.3, -0.9,0.3,0.3, 0.3,0,0.95)), (t0+350,UP), (t1-260,UP), (t1-110,(-0.45,-1.2,5.2, 0,-0.2,0.98, 0,-0.98,-0.2)), (t1+30,(-0.4,-2.2,3.25, 0,-0.93,-0.36, 0,0.36,-0.93)), (t1+700,(-0.4,-2.2,3.25, 0,-0.93,-0.36, 0,0.36,-0.93)), (a['end'],HOLD)], ms)
    air = bump(ms, t0, t0+260, t1-120, t1); land = track([(t1-90,0),(t1+40,1),(t1+650,1),(a['end'],0)], ms)
    return add(pose, dict(pitch=-10*air+14*land, chest=-12*air+18*land, neck=8*air, gape=30*air+30*land, foot_L=(0,-0.5*air,0.6*air), foot_R=(0,0.35*air,0.8*air)), stance(land))
b.leap('bond', height=4.5, crouch=0.6, tuck=0, nose=0, extra=pounce)
bpy.data.actions.remove(bpy.data.actions['rage']); b.roar('rage', extra=lambda ms, a: held([(0,HOLD), (500,(-1.4,-1.5,2.2, -0.8,-0.3,0.5, 0.5,0,0.85)), (850,(-2.3,-0.9,4.6, -0.55,0.1,0.83, 0.83,0,0.55)), (1900,(-2.3,-0.9,4.6, -0.55,0.1,0.83, 0.83,0,0.55)), (a['end'],HOLD)], ms))
b.finish(('head','fer_2','foot_L'))
