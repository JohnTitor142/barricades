# La Salamandre : un amphibien énorme et plat, tête très large, peau noire tachée de braise, poches sur le dos, queue à crête de flammes.
# python tools/blender/monstres/salamandre.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SKIN, DARK, BELLY = mat('peau', (44,34,44)), mat('peau_nuit', (26,20,28)), mat('ventre', (214,96,38))
SPOT, HOT, FLAME = mat('tache', (255,122,24), 1.3), mat('braise', (255,206,60), 2.2), mat('flamme', (255,88,20), 1.8)
EYE, MOUTH, CRUST = mat('oeil', (255,230,70), 3), mat('gueule', (196,52,40)), mat('croute', (92,60,58))

BODY = [(0,1.9,1.2), (0,0.8,1.3), (0,-0.4,1.35), (0,-1.6,1.3)]
NECK = [(0,-1.6,1.3), (0,-2.4,1.45)]
TAIL = [(0,1.9,1.2), (0,3.1,1.05), (0,4.3,0.95), (0,5.5,0.95), (0,6.6,1.15), (0,7.5,1.55)]
HEAD = at(NECK[-1], 1, 0, 0, 1.22)

def blob(p, size, m, quat=None):
    """Une tache bombée, aplatie selon size, couchée sur la peau."""
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); o = obj('boule', bm, m); o.data.transform(Matrix.Translation(V(p)) @ (quat.to_matrix().to_4x4() if quat else Matrix()) @ Matrix.Diagonal((*size, 1))); return o
def spots(o, rays, size, m=SPOT):
    """Pose des taches sur la pièce o, là où chaque rayon (départ, vers) la touche."""
    for i, (a, c) in enumerate(rays):
        hit, p, n, _ = o.ray_cast(V(a), (V(c)-V(a)).normalized())
        if hit: k = (0.75, 1.15, 0.9, 1.3, 0.65)[i%5]; blob(p, (size*k*1.15, size*k*0.85, size*0.22), m, V(n).to_track_quat('Z', 'Y'))

follow(['hips','spine','chest'])
trunk = flesh('tronc', [[((0,2.0,1.2),(0.95,0.8,0.7)), ((0,1.0,1.3),(1.55,0.9,0.9)), ((0,-0.2,1.3),(1.7,1.0,0.95)), ((0,-1.2,1.3),(1.4,0.8,0.82)), ((0,-1.8,1.35),(1.0,0.6,0.65))]], SKIN, 0.11, 1350, BELLY, under=-0.3)
spots(trunk, [((s*x, y, 6), (s*x*0.75, y, 1.2)) for s in (-1,1) for x, y in ((0.95,-1.45), (1.6,-0.6), (0.9,0.25), (1.75,0.75), (1.15,1.75))], 0.34)
spots(trunk, [((s*5, y, z), (0, y, 1.25)) for s in (-1,1) for y, z in ((-1.0,1.6), (0.2,1.3), (1.3,1.55))], 0.28)
follow(['chest','neck1','head'])
flesh('cou', [[((0,-1.6,1.3),(1.1,0.7,0.65)), ((0,-2.45,1.45),(1.1,0.6,0.52))]], SKIN, 0.09, 300, BELLY, under=-0.3)
# --- les poches explosives : deux rangs de cloques incandescentes, serties de croûte
POUCH = [(s*x, y, z, r) for s in (-1,1) for x, y, z, r in ((0.55,-0.95,2.15,0.46), (0.75,0.15,2.25,0.6), (0.6,1.25,2.08,0.48))]
for x, y, z, r in POUCH:
    follow(['chest'] if y < -0.4 else ['spine'] if y < 0.7 else ['hips'])
    for k in range(5):
        a = k*math.pi*2/5+0.4; o = V((math.cos(a), math.sin(a), 0)); spike(V((x,y,z-0.22))+o*r*0.85, V((x,y,z+0.2))+o*r*1.05, 0.23, CRUST, 4, o*0.1, 2, 0.6)
    layer('poches'); ball((x,y,z), r, SPOT); ball((x,y,z+r*0.62), r*0.55, HOT)
    for k in range(4): a = k*1.7; spike((x+r*0.7*math.cos(a), y+r*0.7*math.sin(a), z+r*0.55), (x+r*1.05*math.cos(a), y+r*1.05*math.sin(a), z+r*1.0), 0.09, DARK, 4)
    layer('poches_casse'); ball((x,y,z-r*0.6), r*0.62, DARK)
    for k in range(5): a = k*1.26; o = V((math.cos(a), math.sin(a), 0)); spike(V((x,y,z-0.12))+o*r*0.45, V((x,y,z+0.08))+o*r*1.0, 0.16, CRUST, 4, steps=2, thin=0.4)
    layer()
follow(['hips','tail1','tail2','tail3','tail4','tail5'])
R = [1.0,0.74,0.58,0.45,0.32,0.14]
tail = flesh('queue', [[(p, (r*0.85, r, r)) for p, r in zip(TAIL, R)]], SKIN, 0.09, 800, BELLY, under=-0.45)
spots(tail, [((s*4, y, 1.6+0.3*(i%2)), (0, y, 1.0)) for s in (-1,1) for i, y in enumerate((2.6,3.6,4.5,5.5,6.4))], 0.24)
# --- la crête de flammes : de hautes langues de feu, plus grandes vers le bout ; elle part quand on la tranche
for i in range(11):
    t = 0.12+0.085*i; p, d, x, z = frame(TAIL, t); r = curve(R, t); h = (0.9,1.35,1.1,1.6,1.3,1.8,1.4,1.95,1.5,1.7,1.3)[i]
    follow(['hips','tail1','tail2','tail3','tail4','tail5'])
    layer('crete')
    spike(p+z*r*0.65, p+z*(r+h)+d*h*0.55, 0.36, FLAME, 5, d*-0.3+z*0.1, 6, 0.3, d)
    spike(p+z*r*0.7+d*0.1, p+z*(r+h*0.62)+d*h*0.4, 0.24, HOT, 5, d*-0.2, 5, 0.45, d)
    layer('crete_casse'); spike(p+z*r*0.65, p+z*(r+0.28)+d*0.12, 0.26, CRUST, 4, steps=2, thin=0.35, wide=d); layer()
follow(['tail5']); layer('crete')
for dx, dz, l in ((0,1.3,1.5), (0.6,0.6,1.1), (-0.6,0.6,1.1), (0,0.1,1.3)): spike(V(TAIL[-1])+V((0,-0.2,0)), V(TAIL[-1])+V((dx,l*0.8,dz)), 0.34, FLAME, 5, (0,0,-0.3), 6, 0.4)
layer('crete_casse'); ball(TAIL[-1], 0.2, CRUST); layer()

LEGS = {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: V((s*x,y,z))
    LEGS[f'hand_{n}'] = [P(1.1,-1.05,1.3), P(2.45,-0.75,1.2), P(2.6,-1.45,0.4), P(2.75,-1.85,0.14)]
    LEGS[f'foot_{n}'] = [P(1.05,1.55,1.2), P(2.4,1.0,1.15), P(2.55,1.9,0.4), P(2.7,1.55,0.14)]
    for name, own in ((f'hand_{n}','chest'), (f'foot_{n}','hips')):
        q = LEGS[name]; follow([own, f'{name}1', f'{name}2']); leg = flesh('patte', [[(q[0],0.62),(q[1],0.45)],[(q[1],0.45),(q[2],0.3)]], SKIN, 0.09, 280)
        blob(q[1]+V((s*0.12,0,0.4)), (0.28,0.34,0.1), SPOT)
        follow([name]); flesh('pied', [[(q[2],0.3), (q[3]+V((0,0.1,0.03)),(0.48,0.42,0.17))]], SKIN, 0.07, 110)
        for a in (-60,-20,20,60):  # doigts ronds d'amphibien
            o = V((math.sin(math.radians(a))+s*0.25, -math.cos(math.radians(a)), 0)).normalized(); tip = q[3]+o*0.85+V((0,0,-0.02))
            tube('doigt', [q[3]+o*0.15, tip], [0.16,0.09], SKIN, BELLY, 0.45, 0.05, 5); blob(tip, (0.16,0.16,0.14), BELLY)

follow(['head'])
with place(HEAD):  # une tête de crapaud géant : très large, très plate
    skull = flesh('crane', [[((-0.75,-0.35,0.08),(0.55,0.62,0.34)), ((0,-0.25,0.14),(0.9,0.7,0.42)), ((0.75,-0.35,0.08),(0.55,0.62,0.34))], [((-0.55,-1.05,0.05),(0.45,0.42,0.22)), ((0,-1.2,0.08),(0.65,0.45,0.25)), ((0.55,-1.05,0.05),(0.45,0.42,0.22))]], SKIN, 0.06, 700, rough=0.008)
    spots(skull, [((x, y, 5), (x, y, 0)) for x, y in ((0,-0.35), (0.62,0.0), (-0.62,0.0), (0.28,-1.15), (-0.35,-0.85))], 0.2)
    for s in (-1,1):  # les yeux en boule, posés sur le dessus
        flesh('orbite', [[((s*0.9,-0.6,0.36),(0.34,0.34,0.26))]], DARK, 0.05, 120, rough=0)
        ball((s*0.93,-0.7,0.52), 0.26, EYE); spike((s*0.95,-0.94,0.44), (s*0.93,-0.92,0.72), 0.09, DARK, 4, thin=0.45, wide=(1,0,0))
        ball((s*0.2,-1.58,0.14), 0.08, DARK)
        for k in range(3): spike((s*(1.2-0.03*k),-0.15+0.3*k,0.1), (s*(1.75-0.08*k),0.35+0.4*k,0.3+0.12*k), 0.19, FLAME, 4, (0,0,0.12), 4, 0.35, (0,1,0))  # branchies
    follow(['jaw'])
    flesh('mandibule', [[((-0.7,-0.4,-0.3),(0.5,0.55,0.18)), ((0,-0.45,-0.34),(0.7,0.65,0.2)), ((0.7,-0.4,-0.3),(0.5,0.55,0.18))], [((-0.5,-1.05,-0.28),(0.4,0.38,0.14)), ((0,-1.22,-0.28),(0.55,0.4,0.15)), ((0.5,-1.05,-0.28),(0.4,0.38,0.14))]], BELLY, 0.06, 300, rough=0.008)
    blob((0,-0.75,-0.16), (0.85,0.75,0.07), MOUTH)

b = Beast('salamandre', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-1.65,0.05))), (HEAD@V((0,-0.1,-0.2)), HEAD@V((0,-1.5,-0.28))), TAIL, LEGS, low=0.65, walk_ms=1500, lift=0.5, topple=10,
    gait={'hand_L': 0.0, 'foot_R': 0.08, 'hand_R': 0.5, 'foot_L': 0.58})
def waddle(ms, T):
    s = wave(ms, T); return {'yaw': 11*s, 'side': 0.2*wave(ms,T,0.25), 'head_yaw': -9*s, 'tail_yaw': -34*wave(ms,T,0.25), 'whip': 7*wave(ms,T,0.5)}
b.basics(idle=lambda ms: {'gape': 9*max(0, wave(ms,750))-2, 'head': 3*wave(ms,750,0.3), 'hips': (0,0,0.07*wave(ms,750)), 'tail': 9*wave(ms,3000), 'tail_yaw': 16*wave(ms,3000,0.25)},
    walk=lambda ms: waddle(ms, 1500), slump={'tail': 8}, dead={'roll': 14, 'gape': 20})

def chomp(ms, a):  # la gueule s'ouvre en grand, très lentement, puis il se jette dessus et claque
    t, e = a['active'][0]; end = a['end']
    arm = track([(0,0),(t-300,1),(t-90,1.08),(t,0),(end,0)], ms); go = track([(t-110,0),(t+20,1),(e+350,1),(e+900,0),(end,0)], ms)
    return dict(hips=(0, 0.6*arm-1.7*go, -0.25*arm-0.15*go), pitch=-9*arm+6*go, chest=-8*arm+6*go, neck=14*arm-10*go, head=-24*arm+10*go+5*wave(ms,200)*bump(ms,e+80,e+200,e+450,e+600), head_yaw=14*wave(ms,240)*bump(ms,e+80,e+200,e+450,e+600),
        gape=track([(0,4),(t-520,22),(t-120,66),(t,62),(e,3),(end,4)], ms), tail=14*arm-6*go, tail_yaw=24*wave(ms,1200)*arm, hand_L=(0.2*arm, -0.9*go, 0.6*bump(ms,t-200,t-80,t-40,t+10)), hand_R=(-0.2*arm, -0.9*go, 0.6*bump(ms,t-200,t-80,t-40,t+10)))
b.play('gueule', chomp)
def blaze(ms, a):  # le ventre gonfle, le menton au ras du sol, gueule béante : un souffle large qu'elle promène lentement
    t0, t1 = a['active'][0]; end = a['end']; k = clamp((ms-t0)/(t1-t0))
    s = (track([(0,0),(t0*0.7,1),(t0,1)], ms) - 2*k) if ms < t1 else track([(t1,-1),(t1+300,-0.85),(end,0)], ms)
    full = bump(ms, 150, t0*0.7, t0-200, t0); low = track([(t0-220,0),(t0,1),(t1+400,1),(end,0)], ms)
    return dict(hips=(0, 0.5*full-0.3*low, 0.45*full-0.4*low), chest=-6*full+6*low, pitch=-6*full+5*low, neck=10*full-6*low, head=-16*full-1*low, neck_yaw=24*s, head_yaw=20*s, root=10*s,
        gape=track([(0,4),(t0*0.75,8),(t0-60,58),(t1,58),(t1+200,10),(end,4)], ms), tail=12*full-4*low, tail_yaw=-30*s, hand_L=(0.5*low,-0.2*low,0), hand_R=(-0.5*low,-0.2*low,0), foot_L=(0.25*low,0,0), foot_R=(-0.25*low,0,0))
b.play('souffle', blaze)
def whirl(ms, a):  # la queue se dresse, toute en flammes, puis le demi-tour (le jeu la retourne) la fait passer au ras du sol
    t0, t1 = a['active'][0]; go, stop = a['spin']['from'], a['spin']['to']; end = a['end']
    up = track([(0,0),(go-150,1),(go+100,1),(t0-60,0),(end,0)], ms); arm = track([(0,0),(go,1),(t0-80,0.8),(t1,0),(end,0)], ms); cut = track([(t0-100,0),(t1+120,1),(t1+500,0.9),(end,0)], ms); low = track([(go,0),(t0,1),(t1+500,1),(end,0)], ms)
    hop = bump(ms, go, go+220, stop-240, stop); look = bump(ms, stop, stop+300, stop+600, end-300)
    return dict(up=0.6*math.sin(math.pi*clamp((ms-go)/(stop-go))), hips=(0, 0, -0.45*low-0.25*up), pitch=12*up-5*low, tail=62*up-14*low, tail_yaw=-64*arm+66*cut, twist=16*arm-14*cut, neck_yaw=-22*arm+58*look, head_yaw=26*look,
        neck=-6*up, gape=20*up+18*cut, **{n: (0.2*low*(1 if n.endswith('L') else -1), 0, 0.5*hop) for n in ('hand_L','hand_R','foot_L','foot_R')})
b.play('demitour', whirl)
def slide(ms, a):  # elle recule sur ses pattes, se jette à plat ventre et glisse, pattes en arrière, en tortillant de la queue
    r = a['rush']; t0, t1 = r['from'], r['to']; end = a['end']
    coil = bump(ms, 150, t0*0.6, t0-140, t0); flat = track([(t0-100,0),(t0+120,1),(t1+r['skid'],1),(t1+r['skid']+500,0),(end,0)], ms); run = bump(ms, t0-60, t0+100, t1, t1+r['skid'])
    paw = lambda shift: 0.9*max(0, wave(ms, 260, shift))*coil
    return dict(hips=(0, 0.8*coil, -0.55*flat+0.25*coil), pitch=-10*coil+4*run, yaw=6*wave(ms,420)*run, roll=5*wave(ms,420,0.25)*run, neck=8*coil-4*flat, head=-10*coil-4*flat, gape=14*coil+30*run,
        tail=20*coil+8*run, tail_yaw=55*wave(ms,420,0.2)*run+20*wave(ms,500)*coil, whip=14*wave(ms,420)*run,
        hand_L=(0.5*flat, 1.6*flat, paw(0)+0.25*flat), hand_R=(-0.5*flat, 1.6*flat, paw(0.5)+0.25*flat), foot_L=(0.4*flat, 1.0*flat, paw(0.5)+0.2*flat), foot_R=(-0.4*flat, 1.0*flat, paw(0)+0.2*flat))
b.play('glissade', slide)
def erupt(ms, a):  # elle se gonfle, se hisse haut sur ses pattes en tremblant, et les poches éclatent d'un coup
    t = a['active'][0][0]; end = a['end']
    swell = track([(0,0),(t-160,1),(t-40,1.1),(t+50,-0.7),(t+600,-0.5),(t+1100,0),(end,0)], ms); u, d = max(0,swell), max(0,-swell); shake = bump(ms, 500, 1000, t-150, t-60)
    return dict(hips=(0.07*wave(ms,110)*shake, 0, 1.15*u-0.55*d), pitch=-3*u, roll=3*wave(ms,160)*shake, chest=14*u-8*d, neck=-22*u+16*d, head=30*u-22*d, gape=5+44*d, tail=-10*u+30*d, tail_yaw=8*wave(ms,130)*shake,
        **{n: ((-0.45*u+0.55*d)*(1 if n.endswith('L') else -1), 0, 0) for n in ('hand_L','hand_R','foot_L','foot_R')})
b.play('eruption', erupt)
def embers(ms, a):  # la queue dressée fouette l'air et sème des braises, d'un côté puis de l'autre
    end = a['end']; vs = [v['at'] for v in a['shoots']['volleys']]; up = track([(0,0),(vs[0]-250,1),(vs[-1]+250,1),(vs[-1]+900,0),(end,0)], ms)
    flick = track([(0,0),(vs[0]-350,0)] + [(t, (1,-1)[i%2]) for i, t in enumerate(vs)] + [(vs[-1]+500, 0), (end, 0)], ms)
    return dict(hips=(0.15*flick, 0, -0.3*up), pitch=10*up, neck=8*up, head=-14*up, gape=12*up+10*abs(flick), tail=68*up-10*sum(bump(ms,t-140,t,t+20,t+200) for t in vs), tail_yaw=62*flick, yaw=-9*flick,
        hand_L=(0.3*up,0,0), hand_R=(-0.3*up,0,0))
b.play('braises', embers)
b.finish(('head','tail3','tail5'))
