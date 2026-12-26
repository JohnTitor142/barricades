# Le Mammouth : une montagne de toison blanche, deux défenses de glace recourbées, une trompe, des glaçons sur la bosse.
# python tools/blender/monstres/mammouth.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

WOOL, SHADE, SNOW = mat('toison', (212,224,246)), mat('toison_bleue', (112,136,184)), mat('neige', (240,246,255))
HIDE, DARK, NAIL = mat('cuir', (96,104,140)), mat('creux', (52,54,80)), mat('ongle', (210,222,240))
ICE, FROST, EYE = mat('glace', (130,214,255), 0.55), mat('givre', (224,250,255), 0.9), mat('oeil', (90,235,255), 4)

BODY = [(0,1.9,2.9), (0,0.8,3.3), (0,-0.4,3.65), (0,-1.15,3.75)]
NECK = [(0,-1.15,3.75), (0,-1.65,3.85)]
TAIL = [(0,2.5,3.0), (0,3.0,2.4), (0,3.2,1.6)]
TRUNK = [(0,-2.65,3.35), (0,-3.15,2.75), (0,-3.35,2.05), (0,-3.4,1.35), (0,-3.55,0.72), (0,-4.05,0.5)]
TUSKS = {s: [(s*0.65,-2.45,3.05), (s*1.35,-3.0,1.9), (s*2.1,-3.95,1.2), (s*2.25,-4.95,1.65), (s*1.75,-5.45,2.7), (s*1.2,-5.35,3.35)] for s in (1,-1)}
# os-repères des défenses (les zones qui touchent les suivent), et la trompe
CHAINS = {'trunk': TRUNK, 'tuskL': [TUSKS[1][0], TUSKS[1][2], TUSKS[1][4]], 'tuskR': [TUSKS[-1][0], TUSKS[-1][2], TUSKS[-1][4]]}
HANG = {n: 'head' for n in CHAINS}
LEGS = {}
random.seed(5)

def shag(c, r, n, long, mats, a0=60, a1=130, y=(-1,1)):
    """Mèches pendantes tout autour d'un ellipsoïde : la toison tombe en franges."""
    for i in range(n):
        u = y[0] + (y[1]-y[0])*(i+0.5)/n; k = math.sqrt(max(0.05, 1-u*u*0.7))
        for s in (-1,1):
            a = math.radians(random.uniform(a0, a1)); p = V((s*r[0]*k*math.sin(a), u*r[1], r[2]*k*math.cos(a))) + V(c)
            out = V((s*math.sin(a), 0, math.cos(a)*0.4)); L = long*random.uniform(0.75, 1.25)
            spike(p-out*0.18, p + out*0.2 + V((0, L*0.15, -L)), 0.26, mats[i % len(mats)], 4, out*0.14, 4, 0.45, (0,1,0))

follow(['hips','spine','chest'])
flesh('tronc', [[((0,1.95,2.8),(1.35,1.0,1.15)), ((0,0.8,3.15),(1.5,1.2,1.35)), ((0,-0.35,3.7),(1.7,1.15,1.6)), ((0,-0.9,3.6),(1.35,0.85,1.35))]], WOOL, 0.14, 1700, SHADE, 0.05, -0.2)
follow(['spine','chest']); flesh('bosse', [[((0,-0.35,4.85),(0.95,0.85,0.65)), ((0,0.35,4.55),(0.85,0.75,0.5))]], SNOW, 0.11, 500, rough=0.07)
follow(['chest']); shag((0,-0.4,3.5), (1.65,1.0,1.45), 7, 1.0, (WOOL, SHADE, WOOL), 85, 140)
follow(['spine']); shag((0,0.75,3.1), (1.45,0.9,1.3), 5, 0.95, (SHADE, WOOL), 85, 140)
follow(['hips']); shag((0,1.9,2.8), (1.3,0.9,1.1), 6, 0.9, (WOOL, SHADE, WOOL), 70, 140)
for k in range(9):  # glaçons plantés dans la bosse
    y = -1.0 + 0.33*k; z = track([(-1.0,4.9), (-0.35,5.35), (0.5,4.85), (1.0,4.45), (1.7,3.95)], y); follow(['chest'] if y < 0.1 else ['spine'] if y < 1.2 else ['hips'])
    s = (-1)**k; L = 0.75 + 0.55*math.sin(math.pi*(k+1)/10)
    spike((s*0.22,y,z-0.25), (s*(0.35+0.25*L),y+0.35*L,z+L), 0.25, ICE, 5)
    spike((-s*0.55,y+0.12,z-0.4), (-s*(0.85+0.2*L),y+0.4*L,z+0.45*L), 0.16, FROST, 5)
follow(['hips','tail1','tail2']); tube('queue', TAIL, [0.26,0.16,0.12], SHADE, SHADE, 0.4, 0.08, 7)
follow(['tail2']); [spike(TAIL[-1], V(TAIL[-1])+V((0.28*math.cos(a),0.15+0.28*math.sin(a),-0.8)), 0.2, WOOL, 4) for a in (0,2.1,4.2)]

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    h = LEGS[f'hand_{n}'] = [P(1.15,-0.85,3.1), P(1.38,-0.65,1.85), P(1.38,-1.1,0.75), P(1.38,-1.2,0.2)]
    f = LEGS[f'foot_{n}'] = [P(0.95,1.85,2.75), P(1.18,1.55,1.6), P(1.18,2.1,0.65), P(1.18,1.98,0.18)]
    for leg, name, own, top, mid in ((h, f'hand_{n}', 'chest', 0.72, 0.5), (f, f'foot_{n}', 'hips', 0.66, 0.46)):
        follow([own, name+'1', name+'2']); flesh('cuisse', [[(leg[0],(top*0.85,top,top)),(leg[1],mid)], [(leg[1],mid),(leg[2],0.4)]], WOOL, 0.1, 520, rough=0.05)
        follow([name+'2']); shag(V(leg[1])+V((0,0,-0.15)), (0.5,0.35,0.55), 3, 0.65, (SHADE, WOOL), 40, 130)
        follow([name]); flesh('pied', [[(leg[2],0.4),((leg[3][0],leg[3][1],0.3),(0.55,0.58,0.3))]], HIDE, 0.09, 260, rough=0.02)
        for dx in (-0.32,0,0.32): spike((leg[3][0]+dx,leg[3][1]-0.42,0.22), (leg[3][0]+dx*1.15,leg[3][1]-0.7,0.02), 0.17, NAIL, 5, (0,-0.05,0.12), 4, 0.7, (1,0,0))
    follow([name for name in (f'hand_{n}1',)]); shag(V(h[0])+V((s*0.15,0,-0.3)), (0.65,0.55,0.7), 3, 0.8, (WOOL, SHADE), 50, 120)

# --- tête : un grand dôme, petites oreilles rabattues, sourcils de neige
follow(['neck1','chest']); flesh('cou', [[((0,-0.95,3.75),(1.1,0.7,1.15)), ((0,-1.7,3.85),(0.9,0.6,0.95))]], WOOL, 0.11, 500, SHADE, 0.04, -0.3)
follow(['head'])
flesh('crane', [[((0,-2.0,4.0),(0.92,0.75,0.9)), ((0,-2.35,3.5),(0.72,0.55,0.7))], [((0,-1.95,4.65),(0.6,0.55,0.45))]], WOOL, 0.09, 900, rough=0.03)
flesh('houppe', [[((0,-2.05,5.0),(0.45,0.5,0.28))]], SNOW, 0.08, 160, rough=0.09)
for k in range(5): spike((0.3*(k-2),-2.25,4.95), (0.42*(k-2),-2.9,4.9-0.12*abs(k-2)), 0.22, SNOW, 4, (0,0,0.25), 4, 0.45, (1,0,0))
for s in (-1,1):
    ball((s*0.66,-2.64,3.9), 0.13, EYE); spike((s*0.35,-2.62,4.08), (s*1.0,-2.45,4.22), 0.2, SNOW, 5, (0,-0.3,0.1), 5, 0.6)
    flesh('oreille', [[((s*1.05,-1.75,4.1),(0.14,0.4,0.55)), ((s*1.3,-1.45,3.55),(0.12,0.45,0.6))]], HIDE, 0.07, 200, rough=0.01)
    for k in range(4): spike((s*1.3,-1.75+0.22*k,3.3-0.04*k), (s*1.38,-1.6+0.25*k,2.55), 0.16, SHADE, 4, (s*0.1,0,0), 3, 0.5, (0,1,0))
    spike((s*0.45,-2.55,3.2), (s*0.55,-2.6,3.0), 0.3, HIDE, 6, steps=2)
follow(['jaw'])
flesh('machoire', [[((0,-2.1,3.1),(0.5,0.45,0.28)), ((0,-2.55,2.95),(0.34,0.3,0.2))]], SHADE, 0.07, 220, rough=0.02)
for k in range(7):  # barbe de glaçons
    x = 0.17*(k-3); spike((x,-2.45+0.12*abs(k-3)*0.3,2.95), (x*1.3,-2.45,2.15+0.14*abs(k-3)+0.2*(k%2)), 0.13, ICE if k%2 else FROST, 4)

def tusk(name, pts, radii):
    tube(name, pts, radii, ICE, ICE, 0.45, 0.045, 9)
follow(['head'])
layer('defenses')
for s, pts in TUSKS.items():
    tusk('defense', pts, [0.36,0.34,0.3,0.24,0.14,0.02])
    for t, L in ((0.33,0.5), (0.52,0.62), (0.68,0.45)):
        p, d, x, z = frame(pts, t); spike(p, p + z*-0.1 + V((s*0.12,0,-L)), 0.13, FROST, 4)
layer('defenses_casse')
for s, pts in TUSKS.items():
    tusk('moignon', pts[:3], [0.36,0.33,0.28])
    p = V(pts[2]); d = (V(pts[2])-V(pts[1])).normalized()
    for dx, dz, L in ((0.1,0.1,0.45), (-0.12,-0.05,0.25), (0.02,-0.14,0.35)): spike(p-d*0.1+V((dx,0,dz)), p+d*L+V((dx*1.6,0,dz)), 0.13, FROST, 4)
layer()

# la trompe : le bout se tranche au troisième anneau
names = [f'trunk_{i}' for i in range(1,6)]
RAD = [0.55,0.44,0.34,0.28,0.24,0.27]
follow(['head', *names]); tube('trompe', TRUNK[:3], RAD[:3], HIDE, HIDE, 0.28, 0.09, 10)
layer('trompe'); follow(names); tube('trompe_bout', TRUNK[2:], RAD[2:], HIDE, HIDE, 0.28, 0.09, 10); flesh('narine', [[(TRUNK[-1],(0.3,0.22,0.26))]], DARK, 0.06, 80, rough=0)
layer('trompe_casse'); follow(['trunk_2','trunk_3']); flesh('bout_coupe', [[(TRUNK[2],0.36)]], DARK, 0.07, 100, rough=0.08)
layer()

class Mammouth(Beast):
    """lift : de combien chaque anneau de la trompe se relève (liste) ; swing : la trompe part sur le côté ; bend : sa courbure."""
    def pose(self, ms=0.0, **p):
        lift = list(p.pop('lift_t', (0,0,0,0,0))) + [0]*5; swing, bend = p.pop('swing', 0), p.pop('bend', 0); super().pose(ms, **p); r = self.rig
        for n in ('tuskL','tuskR'):
            for b in self.links[n]: r.turn(b)
        for i, b in enumerate(self.links['trunk']): r.turn(b, -lift[i] + 2.5*wave(ms, 1500, 0.13*i), swing if i == 0 else 0, bend if i else 0)

gait = {'foot_L': 0.0, 'hand_L': 0.22, 'foot_R': 0.5, 'hand_R': 0.72}
b = Mammouth('mammouth', BODY, NECK, ((0,-1.65,3.85), (0,-2.9,3.75)), ((0,-2.0,3.2), (0,-2.7,2.9)), TAIL, LEGS, chains=CHAINS, hang=HANG,
    low=1.05, walk_ms=2000, lift=0.55, topple=5, gait=gait)

def idle(ms):  # il respire lentement, la trompe fouille le sol
    w = wave(ms, 3000); return dict(chest=1.5*w, lift_t=[4*w, 2*wave(ms,3000,0.2), 3*wave(ms,3000,0.3), 16*max(0,wave(ms,1500)), 24*max(0,wave(ms,1500,0.15))], tail_yaw=12*wave(ms,1500))
def walking(ms):  # quatre temps lourds : il tangue d'un flanc sur l'autre et s'enfonce à chaque pas
    W = b.walk_ms; return dict(roll=4.5*wave(ms,W,0.1), side=0.14*wave(ms,W,0.1), hips=(0,0,-0.14*max(0, wave(ms, W/4))), neck=3*wave(ms,W/2,0.2), head=4*wave(ms,W/2), swing=14*wave(ms,W,0.2), lift_t=[6*wave(ms,W/2), 0, 6*wave(ms,W/2,0.3), 8, 14])
b.basics(idle=idle, walk=walking, stride=1.0, slump=dict(lift_t=[26,16,12,10,0], neck=30, head=-36, roll=-3), dead=dict(lift_t=[30,18,12,8,0], neck=14, head=-8))
bpy.data.actions.remove(bpy.data.actions['rage'])
b.roar('rage', extra=lambda ms, a: dict(lift_t=[k*bump(ms, 540, 820, 1800, 2400) for k in (62,28,20,20,24)]))

def plow(ms, a):  # tête au sol d'un côté, puis les défenses labourent et remontent
    t, e = a['active'][0]; end = a['end']
    low = track([(100,0),(t-500,1),(t-130,1.05),(t+40,0),(end,0)], ms); up = track([(t-130,0),(t+90,1),(e+450,1),(end,0)], ms); side = track([(100,0),(t-500,1),(t-150,1),(t+100,-0.7),(e+500,-0.4),(end,0)], ms)
    paw = max(0, wave(ms, 360))*bump(ms, 250, 400, t-500, t-300)
    return add(dict(pitch=3*low-15*up, hips=(0, 0.6*low-1.1*up, -0.2*low+0.25*up), chest=3*low-12*up, neck=-8*low+26*up, head=7*low-34*up, neck_yaw=30*side, head_roll=14*side, gape=6+18*up, tail=14*up,
        lift_t=[k*(0.4*low+up) for k in (40,22,18,18,12)], swing=-30*side), b.keep(1.0*up), {'hand_R': (0, 0.5*paw, 0.7*paw)}, b.splay(low*0.2, 0.3))
b.play('defenses', plow)
def whip(ms, a):  # la trompe se lève d'un côté, puis fauche tout l'avant à ras de terre
    t, e = a['active'][0]; end = a['end']
    arm = track([(100,0),(t-450,1),(t-80,1.05),(e,0),(end,0)], ms); cut = track([(t-60,0),(e,1),(e+350,1),(end,0)], ms); out = track([(100,0),(t-450,1),(e+500,1),(end,0)], ms)
    s = -arm + cut
    return add(dict(hips=(0.25*(cut-arm), 0.2*arm-0.5*cut, -0.15*cut), pitch=-3*arm+2*cut, twist=-14*arm+16*cut, neck_yaw=-30*arm+32*cut, neck=8*arm-4*cut, head=-10*arm-4*cut, head_roll=-12*arm+12*cut, gape=10*out, tail_yaw=-25*s,
        swing=-95*arm+90*cut, lift_t=[arm*(1-cut)*x + cut*out*y for x, y in zip((66,24,12,4,0), (6,6,4,8,14))], bend=14*arm-14*cut), b.keep(0.5*cut))
b.play('trompe', whip)
def rear(ms, a):  # il se cabre de toute sa hauteur, puis retombe : la glace jaillit
    t, e = a['active'][0]; end = a['end']
    up = track([(150,0),(t-650,1),(t-260,1.1),(t,-0.12),(e+200,0),(end,0)], ms); u = max(0, up); flat = bump(ms, t-60, t, e+800, end)
    kick = wave(ms, 420)*bump(ms, t-900, t-650, t-350, t-200)
    return add(dict(pitch=-36*u+2*flat, hips=(0, 1.2*u-0.4*flat, 0.9*u-0.2*flat), chest=-8*u+1*flat, neck=16*u-2*flat, head=-14*u-9*flat, gape=24*u+10*flat, tail=18*u, up=0.35*u, lift_t=[k*u - j*flat for k, j in ((90,0),(34,0),(30,10),(26,14),(20,0))]),
        {'hand_L': (0.25*flat, -0.9*u-0.5*flat, 2.9*u+0.3*kick*u, -46*u), 'hand_R': (-0.25*flat, -0.9*u-0.5*flat, 2.9*u-0.3*kick*u, -46*u), 'foot_L': (0.3*flat, 0, 0), 'foot_R': (-0.3*flat, 0, 0)})
b.play('cabre', rear)
b.stomp('pietine', rise=0.75, extra=lambda ms, a: dict(head=-10*bump(ms, 800, 940, 1800, 2400), lift_t=[k*bump(ms, 250, 700, 1800, 2400) for k in (50,30,20,20,20)], swing=30*wave(ms,700)*bump(ms, 500, 900, 1700, 2100), roll=6*wave(ms,700,0.25)*bump(ms, 400, 800, 1800, 2200)))
def blizzard_trunk(ms, a):
    t0, t1 = a['active'][0]; k = track([(100,0),(t0-500,0.3),(t0-60,1),(t1,1),(a['end'],0)], ms); gulp = bump(ms, 150, t0-700, t0-550, t0-200)
    return dict(lift_t=[k*x + gulp*y for x, y in ((66,-8),(20,-6),(4,20),(-6,40),(-20,50))], head=-6*k, chest=3*gulp)
b.breath('blizzard', yaw=34, turn=16, dip=14, gape=26, extra=blizzard_trunk)
b.charge('charge', stoop=8, gallop=0.95, beat=560, gape=20, extra=lambda ms, a: dict(lift_t=[k*bump(ms, 150, 500, 2900, 3600) for k in (-14,-30,-34,-30,-20)], head=-9*bump(ms, 200, 700, 2700, 3300), roll=3*wave(ms,560)*bump(ms,1300,1500,2600,2900)))
b.finish(('head','tuskL_2','tuskR_2','trunk_5','hand_L'))
