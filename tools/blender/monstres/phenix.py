# Le Phénix : un oiseau de feu élancé. Hautes pattes, long cou en S, huppe, ailes de flammes dressées et une traîne de paon en braises.
# python tools/blender/monstres/phenix.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

YELLOW, GOLD, ORANGE, RED, DEEP = mat('jaune', (255,218,64), 1.7), mat('or', (255,168,30), 0.9), mat('orange', (255,108,20), 1.0), mat('rouge', (224,42,26), 0.55), mat('pourpre', (138,22,36), 0.15)
EYE, BEAK, LEG, CLAW, CORE = mat('oeil', (210,250,255), 4), mat('bec', (255,206,120), 0.4), mat('patte', (176,110,52)), mat('griffe', (70,34,30)), mat('braise', (255,250,200), 3.5)

def flame(base, tip, r, m, bend=(0,0,0), wide=(1,0,0), thin=0.18, steps=4): spike(base, tip, r, m, 4, bend, steps, thin, wide)

BODY = [(0,1.0,3.05), (0,0.35,3.15), (0,-0.35,3.35), (0,-0.85,3.7)]
NECK = [(0,-0.85,3.7), (0,-1.55,4.3), (0,-1.45,5.1), (0,-1.5,5.85), (0,-1.95,6.2)]
H = V(NECK[-1])

follow(['hips','spine','chest'])
flesh('tronc', [[((0,1.1,3.05),(0.34,0.4,0.34)), ((0,0.3,3.15),(0.62,0.7,0.6)), ((0,-0.45,3.42),(0.74,0.72,0.74)), ((0,-0.85,3.75),(0.4,0.4,0.45))]], RED, 0.09, 740, GOLD, under=-0.3)
for row, (z, y, w, n, m) in enumerate(((3.85,-1.1,0.3,3,YELLOW), (3.48,-1.14,0.5,4,GOLD), (3.1,-0.95,0.45,3,ORANGE))):  # jabot
    for i in range(n):
        u = 2*i/max(1,n-1)-1; p = V((u*w, y+0.3*u*u, z)); flame(p, p+V((u*0.15,-0.1,-0.6)), 0.2, m, (0,-0.14,0))
for k in range(20):  # plumes du dos
    u = ((k*0.618)%1)*2-1; y = -0.6+1.6*(k/19); p = V((u*0.55, y, 3.75-0.25*u*u-0.2*(k/19))); flame(p, p+V((u*0.3,0.85,0.22+0.1*(k%2))), 0.22, (ORANGE,RED,GOLD)[k%3], (0,0,0.25), (1,0,0), 0.25, 4)
follow(['chest','neck1','neck2','neck3','neck4'])
flesh('cou', [[((0,-0.8,3.65),0.45), ((0,-1.52,4.3),0.27), ((0,-1.45,5.1),0.2), ((0,-1.52,5.85),0.19), ((0,-1.9,6.18),0.24)]], ORANGE, 0.065, 520, GOLD, rough=0.01, under=-0.3)
for i in range(11):  # crinière de flammes, à l'arrière du cou
    t = 0.04+0.85*i/10; p, d, x, z = frame(NECK, t); back = V((0,1,0.1)); r = 0.45-0.22*t; q = p+V((0,r*0.6,0))
    for s in ((-1,0,1) if i%2 else (-0.6,0.6)): flame(q+V((s*r*0.6,0,0)), q+V((s*(r+0.25),0.55+0.25*(1-t),-0.25+0.1*(i%3))), 0.15, (RED,ORANGE,GOLD)[i%3], (0,0.1,0.22), (1,0,0), 0.25, 4)
follow(['head'])
before = set(sc.objects)
flesh('crane', [[(H+V((0,0.02,0.02)),(0.34,0.38,0.32)), (H+V((0,-0.4,0.0)),(0.24,0.28,0.22))]], GOLD, 0.05, 340, rough=0.005)
spike(H+V((0,-0.52,0.06)), H+V((0,-1.45,-0.32)), 0.2, BEAK, 6, (0,-0.2,0.28), 7, 0.8, (1,0,0))
for s in (-1,1):
    ball(H+V((s*0.27,-0.34,0.1)), 0.09, EYE); spike(H+V((s*0.2,-0.58,0.17)), H+V((s*0.48,0.45,0.42)), 0.11, DEEP, 4, (0,0,0.08), 4, 0.4)
for k, (tip, m, r) in enumerate((((0,1.5,1.25), YELLOW, 0.19), ((0,1.85,0.72), ORANGE, 0.17), ((0,1.9,0.18), RED, 0.15), ((0.45,1.35,0.85), RED, 0.12), ((-0.45,1.35,0.85), RED, 0.12))):  # huppe
    base = H+V((tip[0]*0.3,-0.05,0.26-0.04*k)); flame(base, base+V(tip), r, m, (0,-0.25,0.42), (1,0,0), 0.3, 7)
    if k < 3: ball(base+V(tip), 0.1-0.015*k, CORE)
follow(['jaw']); spike(H+V((0,-0.4,-0.15)), H+V((0,-1.1,-0.28)), 0.11, BEAK, 5, (0,0,-0.05), 5, 0.6, (1,0,0))

grow = Matrix.Translation(H) @ Matrix.Scale(1.18, 4) @ Matrix.Translation(-H)
for o in set(sc.objects)-before: o.data.transform(grow)

LEGS, WINGS = {}, {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    f = LEGS[f'foot_{n}'] = [P(0.42,0.2,3.05), P(0.55,-0.3,2.05), P(0.58,0.45,1.0), P(0.58,-0.15,0.1)]
    follow(['hips', f'foot_{n}1']); flesh('cuisse', [[(f[0],0.34),(V(f[0]).lerp(V(f[1]),0.75),0.16)]], ORANGE, 0.07, 220)
    for i, m in enumerate((RED, ORANGE, GOLD)): flame(V(f[0])+V((s*(0.15+0.05*i),0.05*i,0)), V(f[1])+V((s*(0.15+0.05*i),0.4+0.15*i,0.25-0.2*i)), 0.2, m, (s*0.1,0,0), (0,1,0), 0.3, 4)
    follow([f'foot_{n}1', f'foot_{n}2']); tube('tibia', [V(f[0]).lerp(V(f[1]),0.55), f[1], f[2]], [0.15,0.13,0.1], LEG, LEG, 0.3, 0.08, 6)
    follow([f'foot_{n}2']); tube('tarse', [f[1], V(f[1]).lerp(V(f[2]),0.5), f[2]], [0.13,0.11,0.1], LEG, LEG, 0.3, 0.08, 6)
    follow([f'foot_{n}']); tube('canon', [f[2], V(f[2]).lerp(V(f[3]),0.6), f[3]], [0.11,0.1,0.11], LEG, LEG, 0.3, 0.1, 6)
    for dx, dy in ((-0.45,-0.6), (0,-0.85), (0.45,-0.6), (0,0.5)):
        toe = V((s*0.58+dx, -0.15+dy, 0.08)); spike((s*0.58,-0.12,0.16), toe, 0.11, LEG, 5, (0,0,0.14))
        d = V((dx, dy, 0)).normalized(); spike(toe-d*0.1+V((0,0,0.03)), toe+d*0.32+V((0,0,-0.06)), 0.07, CLAW, 4, (0,0,0.13))
    # --- aile : dressée en V, chaque rémige est une flamme
    w = WINGS[f'wing_{n}'] = [P(0.45,-0.45,3.75), P(1.55,-0.05,4.75), P(2.95,0.3,5.4), P(4.5,0.75,5.55)]
    names = [f'wing_{n}{i}' for i in (1,2,3)]
    follow(['chest', *names]); flesh('bord', [[(w[0],0.3),(w[1],0.2),(w[2],0.14),(w[3],0.05)]], GOLD, 0.07, 280)
    for lay, torn in (('ailes', False), ('ailes_casse', True)):
        layer(lay)
        for i in range(16):
            t = i/15; follow([names[min(2, int(t*3))]]); p = curve(w, t); out = max(0, t-0.45)/0.55
            d = V((s*(0.1+0.95*out**1.2), 0.5-0.15*out, -0.95+1.25*out)).normalized(); long = (1.7+1.0*math.sin(math.pi*min(1,t*0.9))+0.7*out)*(1 if i%2 else 0.86)
            if torn:
                if i%3 == 1: continue
                long *= (0.4,0.65,0.3,0.55)[i%4]
            curl = V((s*0.12, 0, 0.38 if i%2 else 0.24))
            flame(p, p+d*long, 0.34, RED if i%3 else DEEP, curl)
            if not torn:
                flame(p+V((0,-0.07,0)), p+d*long*0.7+V((0,-0.07,0)), 0.3, ORANGE, curl*0.6)
                flame(p+V((0,-0.14,0.03)), p+d*long*0.4+V((0,-0.14,0)), 0.26, YELLOW if i%2 else GOLD, curl*0.35, steps=3)
    layer()

# --- la traîne : cinq longs brins en braises, chacun avec son œil
CHAINS = {}
for k in range(5):
    u = (k-2)/2; n = f'traine{k}'
    pts = CHAINS[n] = [(u*0.2,1.1,3.05), (u*1.0,2.7,2.65-0.15*abs(u)), (u*1.9,4.3,1.9-0.2*abs(u)+0.2*(k%2)), (u*2.75,5.75,1.35+0.55*(k%2))]
    P_ = [V(p) for p in pts]
    follow([f'{n}_1']); tube('brin', [P_[0], (P_[0]+P_[1])/2, P_[1]], [0.14,0.12,0.11], RED, ORANGE, 0.4, 0.1, 6)
    for t in (0.35,0.75):
        p = P_[0].lerp(P_[1], t)
        for s in (-1,1): flame(p, p+V((s*0.5+u*0.3,0.75,-0.1)), 0.17, RED if t < 0.5 else ORANGE, (0,0,0.18), (1,0,0), 0.25, 4)
    for lay, cut_ in (('queue', False), ('queue_casse', True)):
        layer(lay)
        if cut_:
            follow([f'{n}_2']); flame(P_[1], P_[1].lerp(P_[2],0.45), 0.2, DEEP, (0,0,0.1), (1,0,0), 0.5, 3)
        else:
            follow([f'{n}_2']); tube('brin', [P_[1], (P_[1]+P_[2])/2, P_[2]], [0.11,0.095,0.085], ORANGE, ORANGE, 0.4, 0.1, 6)
            for t in (0.2,0.65):
                p = P_[1].lerp(P_[2], t)
                for s in (-1,1): flame(p, p+V((s*0.48+u*0.3,0.7,-0.05)), 0.16, ORANGE if t < 0.5 else GOLD, (0,0,0.2), (1,0,0), 0.25, 4)
            follow([f'{n}_3']); tube('brin', [P_[2], (P_[2]+P_[3])/2, P_[3]], [0.085,0.07,0.06], GOLD, GOLD, 0.4, 0.1, 6)
            e = P_[3]; d = (P_[3]-P_[2]).normalized(); side = d.cross(V((0,0,1))).normalized(); up = side.cross(d)
            for s in (-1,1): flame(e-d*0.55, e+d*0.3+side*s*0.55, 0.28, GOLD, side*s*0.2, d, 0.2, 5)
            flame(e-d*0.35, e+d*1.25, 0.5, ORANGE, up*0.15, side, 0.22, 6)
            ball(e+d*0.22+up*0.06, 0.25, YELLOW); ball(e+d*0.25+up*0.24, 0.13, DEEP); ball(e+d*0.25+up*0.32, 0.075, EYE)
    layer()

class Phenix(Beast):
    """Ailes dressées au repos : flap > 0 monte, wrap les ramène devant, open les étale. fan : la traîne se relève en roue."""
    def pose(self, ms=0.0, wrap=0.0, fan=0.0, **p):
        super().pose(ms=ms, **p)
        if fan:  # la roue : le premier os se dresse, les suivants prolongent sans s'enrouler
            for i, (n, names) in enumerate(self.links.items()):
                c = p.get('chains', {}).get(n, (0,0,0))
                for j, bone_ in enumerate(names): self.rig.turn(bone_, c[0] + (48, 9, 6)[j]*fan, c[1] - (i-2)*(15, 3, 2)[j]*fan, c[2])
        flap = p.get('flap', 0); spread = p.get('open', 0)
        for n, names in self.fans.items():
            s = 1 if n.endswith('_L') else -1
            for i, b in enumerate(names): self.rig.turn(b, 0, -s*wrap*(48,34,28)[i] + s*p.get('sweep', 0)*(i == 0), -s*(flap*(1,0.4,0.3)[i] - spread*(14,8,4)[i]))

b = Phenix('phenix', BODY, NECK, (H, H+V((0,-1.45,-0.3))), (H+V((0,-0.35,-0.14)), H+V((0,-1.15,-0.3))), (), LEGS, wings=WINGS, chains=CHAINS, hang={n: 'hips' for n in CHAINS}, low=2.2, walk_ms=1300, lift=1.0, topple=12)

def tail(pitch=0.0, spread=0.0): return {'chains': {f'traine{i}': (pitch, -(i-2)*spread, 0) for i in range(5)}}
def idle(ms):  # les ailes respirent comme un feu, la tête ondule
    w = wave(ms, 3000); return dict(flap=7*w+2*wave(ms,750), wrap=0.04*wave(ms,3000,0.3), neck_yaw=6*wave(ms,3000,0.4), curl=5*w, sway=4)
def walk(ms): return add(dict(flap=9*wave(ms,650), neck=4+9*wave(ms,650,0.2), head=-6*wave(ms,650,0.2), sway=5), tail(4))
CURL = dict(neck=-48, curl=-6, head=45, neck_yaw=34, wrap=1.5, flap=-68, sway=0)
b.basics(idle=idle, walk=walk, slump=add(CURL, {'head_yaw': 25, 'chains': {f'traine{i}': (-9, (i-2)*4, 0) for i in range(5)}}),
    dead=add({'neck': -18, 'head': 25, 'hips': (0,0,-0.1), 'wrap': 0.35, 'flap': -10, 'neck_yaw': 30}, {'chains': {f'traine{i}': (0, 26, 0) for i in range(5)}}))

b.bite('bec', reach=1.3, low=1.0, dip=68, side=20, gape=34, extra=lambda ms, a: {'flap': 14*bump(ms,200,600,1800,2400), 'wrap': -0.2*bump(ms,200,600,1800,2400)})
def blaze(ms, a):  # il s'enroule dans ses ailes, se ramasse, puis s'ouvre d'un coup en brasier
    t, e = a['active'][0]; end = a['end']
    coil = track([(150,0),(t-420,1),(t-160,1.08),(t-10,0),(end,0)], ms); boom = track([(t-110,0),(t+20,1),(e+450,0.9),(end,0)], ms); tremble = wave(ms,100)*bump(ms,t-700,t-400,t-150,t-60)
    return dict(wrap=1.75*coil-0.25*boom, flap=-55*coil+22*boom+3*tremble, hips=(0.05*tremble, 0.2*coil, -1.5*coil+0.35*boom), neck=-34*coil+30*boom, neck_yaw=30*coil, head=34*coil-38*boom, chest=10*coil-14*boom, pitch=6*coil-12*boom, gape=4*coil+46*boom, fan=1.0*boom-0.15*coil, sway=14*boom, up=0.7*boom)
b.play('brasier', blaze)
def skim(ms, a):  # il se jette à plat et traverse l'arène, ailes étalées au ras du sol
    t0, t1 = a['rush']['from'], a['rush']['to']; skid = a['rush']['skid']; end = a['end']
    ready = bump(ms, 150, t0*0.65, t0-100, t0+80); run = track([(t0-100,0),(t0+100,1),(t1+60,1),(t1+skid+300,0),(end,0)], ms); beat = wave(ms,380)*run
    legs = (0, 1.7*run, 1.35*run, 35*run)
    return add(dict(up=0.6*ready-0.55*run, hips=(0, 0.4*ready, -0.7*ready), pitch=-20*ready+12*run, wrap=-0.45*ready+0.05*run, flap=35*ready-22*run+7*beat, open=run,
        neck=20*ready-52*run, curl=-10*run, head=-10*ready+16*run, gape=34*run+20*ready, sway=6+9*run, foot_L=legs, foot_R=legs), tail(-6*ready+9*run, 3*run))
b.play('rasemottes', skim)
def fanned(ms, a):  # il fait la roue, et chaque battement jette des plumes
    vs = [v['at'] for v in a['shoots']['volleys']]; end = a['end']; show = track([(150,0),(vs[0]-500,1),(vs[-1]+400,1),(end,0)], ms)
    load = sum(bump(ms, t-500, t-220, t-130, t) for t in vs); fling = sum(bump(ms, t-130, t, t+120, t+430) for t in vs)
    return dict(fan=1.35*show, flap=14*show+22*load-30*fling, wrap=-0.35*load+0.8*fling, hips=(0, 0.3*load-0.45*fling, -0.25*load), pitch=-9*load+10*fling, neck=16*load-22*fling, curl=12*load-8*fling, head=-8*load+4*fling, gape=12*show+36*fling, sway=5+4*fling)
b.play('eventail', fanned)
def dive(ms, a):  # il monte en chandelle, se renverse et fond comme un trait
    t0, lock, t1 = a['flight']['from'], a['flight']['lock'], a['flight']['to']; end = a['end']
    down = bump(ms, 0, t0*0.75, t0*0.85, t0+60); air = bump(ms, t0, t0+260, t1-60, t1+40); land = track([(t1-40,0),(t1+60,1),(t1+450,0.85),(end,0)], ms)
    rise = clamp((ms-t0)/(0.45*(lock-t0))); fall = clamp((ms-lock)/(t1-lock)); z = 6.5*(1-(1-rise)**2)*(1-fall**2.2) if t0 < ms < t1 else 0
    aim = track([(lock-150,0),(lock+180,1),(t1,1),(t1+250,0)], ms); beat = wave(ms, 460)*air*(1-aim)
    feet = (0, 0.6*air*(1-aim)-0.3*aim*(1-land), 1.1*air*(1-land), 25*air*(1-aim))
    return add(dict(up=z+0.3*beat, hips=(0, 0.2*down, -0.9*down-1.1*land), tilt=-22*air*(1-aim)+58*aim*(1-land), pitch=8*land, flap=-30*down+30*beat+34*aim*(1-land)-28*land, wrap=0.4*down-0.75*aim*(1-land)+0.2*land, open=air*(1-aim),
        neck=-20*down+10*air*(1-aim)-44*aim*(1-land)-16*land, curl=-8*aim, head=10*down+14*aim, gape=40*aim*(1-land)+22*land, sway=6+6*air, foot_L=feet, foot_R=feet), tail(14*aim*(1-land)-8*air*(1-aim)))
b.play('pique', dive)
b.finish(('head', 'foot_L', 'wing_L3'))
