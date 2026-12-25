# Le Karkinos : un crabe-forteresse, carapace très large coiffée de coraux et d'une tour en ruine, une pince géante et une petite, six pattes.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SHELL, DARK, BELLY = mat('carapace', (176,66,46)), mat('arete', (108,36,34)), mat('ventre', (232,190,146))
PINK, ORANGE, MOSS = mat('corail', (244,124,142)), mat('corail_orange', (248,156,70)), mat('mousse', (98,148,62))
STONE, STONE2, HOLE, EYE, PUP, LAMP = mat('pierre', (166,158,140)), mat('pierre_sombre', (112,106,100)), mat('creux', (40,30,34)), mat('oeil', (255,224,80), 3), mat('pupille', (30,16,20)), mat('lueur', (90,230,220), 3)

def block(p, size, m, yaw=0.0, tilt=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=V(size), verts=bm.verts); bm.transform(at(p, tilt, yaw)); return obj('pointe_bloc', bm, m)
def coral(p, h, m, seed=0):
    """Une branche de corail et ses deux rameaux."""
    p = V(p); lean = V((0.25*math.sin(seed*2.1), 0.25*math.cos(seed*1.3), 0)); h *= 1.1
    tip = p+lean+V((0,0,h)); spike(p, tip, 0.3*h**0.5, m, 6, lean*0.3, 4)
    for k in (-1,1):
        a = seed*1.7+k*1.6; q = p.lerp(tip, 0.3+0.12*k); spike(q, q+V((0.5*h*math.cos(a), 0.5*h*math.sin(a), 0.5*h)), 0.18*h**0.5, m, 5, (0,0,-0.12*h), 4)
    ball(tip-V((0,0,0.08)), 0.15*h**0.5, m)

BODY = [(0,1.1,2.0), (0,0.35,2.1), (0,-0.4,2.15), (0,-1.1,2.05)]
follow(['hips','spine','chest'])
flesh('plastron', [[((0,0.2,1.7),(2.0,1.25,0.6))]], BELLY, 0.11, 600)
flesh('dome', [[((-1.9,0.2,2.3),(1.05,1.15,0.55)), ((-0.8,0.25,2.55),(1.5,1.6,0.95)), ((0.8,0.25,2.55),(1.5,1.6,0.95)), ((1.9,0.2,2.3),(1.05,1.15,0.55))]], SHELL, 0.11, 2200, DARK, under=-0.3)
for s in (-1,1):  # la bordure en dents de scie
    for k,(x,y,z) in enumerate(((0.9,-1.32,2.3), (1.6,-1.17,2.25), (2.25,-0.82,2.2), (2.75,-0.2,2.2), (2.82,0.45,2.2), (2.4,1.05,2.2), (1.7,1.5,2.25), (0.8,1.78,2.3))):
        n = V((x*0.55, y-0.2, 0)).normalized(); spike((s*x-s*n.x*0.2, y-n.y*0.2, z), (s*(x+n.x*0.62), y+n.y*0.62, z+0.12), 0.27, BELLY if k<3 else DARK, 5, (0,0,0.14))
    for x,y,z,r in ((1.9,-0.45,2.8,0.45), (1.5,1.0,2.9,0.5), (2.35,0.35,2.7,0.36)):  # bosses de la carapace
        flesh('bosse', [[((s*x,y,z),(r,r,r*0.55))]], DARK, 0.08, 90, rough=0.03)
for x,y,z,r in ((-1.2,-0.75,3.1,0.55), (1.45,-0.1,3.25,0.45), (-0.4,1.35,3.1,0.6), (0.7,-0.95,3.1,0.4)):
    flesh('mousse', [[((x,y,z),(r,r*0.8,0.17))]], MOSS, 0.07, 110, rough=0.04)

follow(['head'])
flesh('front', [[((0,-1.35,2.05),(0.95,0.55,0.55))]], SHELL, 0.08, 320, rough=0.01)
for s in (-1,1):
    spike((s*0.35,-1.6,2.35), (s*0.72,-2.0,3.45), 0.19, BELLY, 6, (s*0.14,-0.14,0), 4)
    flesh('tige', [[((s*0.37,-1.62,2.4),0.17), ((s*0.66,-1.95,3.3),0.14)]], SHELL, 0.05, 90, rough=0)
    ball((s*0.72,-2.02,3.5), 0.31, EYE); ball((s*0.75,-2.3,3.52), 0.11, PUP)
    spike((s*0.15,-1.85,2.3), (s*0.5,-2.6,2.75), 0.06, ORANGE, 4, (0,0,0.3))
follow(['jaw'])
flesh('levre', [[((0,-1.75,1.75),(0.6,0.3,0.2))]], DARK, 0.06, 140, rough=0.01)
for s in (-1,1):
    for x in (0.15,0.42): spike((s*x,-1.9,1.85), (s*(x*0.5),-2.2,1.4), 0.13, BELLY, 5, (0,-0.1,0))

# --- la forteresse : une tour de guet écroulée et des coraux ; tout tombe quand la carapace cède
follow(['chest'])
def tower(broken):
    cx, cy = 0.35, 0.45
    for c in range(1 if broken else 4):
        for k in range(10):
            a = (k+0.5*(c%2))*2*math.pi/10; o = V((math.sin(a),-math.cos(a),0))
            if c == 3 and k not in (3,4,5,6,8): continue
            if broken and k%3 == 0: continue
            block((cx+o.x*0.92, cy+o.y*0.92, 3.35+0.45*c), (0.58,0.36,0.47), STONE if (k+c)%3 else STONE2, math.degrees(a))
    if not broken:
        for k in (3,5,8): a = k*2*math.pi/10; block((cx+math.sin(a)*0.92, cy-math.cos(a)*0.92, 5.2), (0.4,0.34,0.4), STONE, math.degrees(a))
        block((cx,cy-1.12,3.75), (0.34,0.16,0.62), HOLE); block((cx,cy-1.14,3.82), (0.14,0.16,0.3), LAMP)
        block((cx-1.14,cy,4.2), (0.16,0.28,0.45), HOLE)
layer('carapace')
tower(False)
for i,(x,y,z,h,m) in enumerate(((-1.7,0.55,2.9,1.5,PINK), (-2.25,-0.2,2.6,0.9,ORANGE), (-1.0,1.2,3.1,1.0,ORANGE), (1.95,0.7,2.8,1.25,PINK), (1.55,1.4,2.7,0.8,ORANGE), (-0.95,-0.45,3.3,0.75,PINK), (2.3,-0.3,2.6,0.65,PINK))):
    coral((x,y,z), h, m, i)
layer('carapace_casse')
tower(True)
for k,(x,y) in enumerate(((-1.7,0.55), (1.95,0.7), (-1.0,1.2))): spike((x,y,2.9), (x+0.1,y,3.35), 0.2, PINK, 5, steps=2)
layer()

LEGS, ARMS = {}, {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    for i, (y, reach) in enumerate(((-0.35,-0.75), (0.45,0.1), (1.15,1.15))):
        q = LEGS[f'leg{i+1}_{n}'] = [P(1.95,y,1.8), P(3.25,y+reach*0.4,2.7), P(3.95,y+reach*0.8,1.35), P(4.15,y+reach,0.05)]
        follow([f'leg{i+1}_{n}1', f'leg{i+1}_{n}2', f'leg{i+1}_{n}'])
        tube('cuisse', [q[0], q[1]], [0.4,0.3], SHELL, BELLY, 0.6, 0.07, 8); tube('jambe', [q[1], q[2]], [0.36,0.26], SHELL, BELLY, 0.6, 0.07, 8); spike(q[2], q[3], 0.3, DARK, 6)
        spike(q[1], V(q[1])+V((s*0.2,0,0.5)), 0.17, BELLY, 5); ball(q[2], 0.27, DARK)

# --- la pince géante (gauche) et la petite
a = ARMS['claw_L'] = [(1.8,-0.9,1.9), (3.45,-1.3,2.7), (3.45,-2.5,2.15), (2.85,-5.0,1.7)]
follow(['chest','claw_L1','claw_L2']); tube('bras', a[:3], [0.45,0.5,0.42], SHELL, BELLY, 0.6, 0.09, 9); ball(a[1], 0.5, DARK)
layer('pinces'); follow(['claw_L'])
w = V(a[2])
G = Matrix.Translation(w) @ Matrix.Scale(1.34, 4) @ Matrix.Translation(-w)
with place(G):
    flesh('poing', [[(w+V((0,-0.15,0)),(0.55,0.55,0.52)), (w+V((-0.1,-0.95,0.05)),(1.12,0.95,0.92)), (w+V((-0.25,-1.6,0.05)),(0.85,0.65,0.75))]], SHELL, 0.09, 900, BELLY, rough=0.015, under=-0.45)
    spike(w+V((0.2,-1.6,0.45)), w+V((-0.85,-3.45,0.15)), 0.68, SHELL, 7, (0.95,-0.1,0.15), 8, 0.75)
    spike(w+V((-0.85,-1.6,-0.35)), w+V((-0.95,-3.15,-0.35)), 0.5, BELLY, 7, (-0.55,0,-0.1), 7, 0.75)
    for k in range(4): t = k/3; spike(w+V((0.45-0.55*t,-2.05-0.95*t,0.1)), w+V((0.0-0.65*t,-2.15-1.0*t,-0.15)), 0.16, BELLY, 4)
    for k,(x,y,z) in enumerate(((0.45,-0.5,0.75), (0.75,-1.05,0.6), (0.35,-1.35,0.95), (-0.35,-0.85,0.9))): spike(w+V((x,y,z-0.15)), w+V((x*1.35,y,z+0.4)), 0.24, DARK if k%2 else BELLY, 5)
    coral(w+V((-0.35,-0.45,0.7)), 0.55, PINK, 3)
layer('pinces_casse')
flesh('moignon', [[(w+V((0,-0.15,0)),(0.55,0.55,0.52)), (w+V((-0.1,-0.8,0.05)),(0.7,0.55,0.6))]], SHELL, 0.09, 260, rough=0.08)
spike(w+V((0.2,-1.1,0.2)), w+V((0.45,-1.8,0.2)), 0.36, DARK, 5, steps=3); spike(w+V((-0.4,-1.1,-0.2)), w+V((-0.6,-1.6,-0.3)), 0.28, BELLY, 5, steps=2)
layer()
a = ARMS['claw_R'] = [(-1.8,-0.95,1.85), (-2.65,-1.6,2.1), (-2.2,-2.4,1.55), (-1.7,-3.4,1.35)]
follow(['chest','claw_R1','claw_R2']); tube('bras', a[:3], [0.3,0.3,0.24], SHELL, BELLY, 0.5, 0.09, 8)
follow(['claw_R']); w = V(a[2])
flesh('main', [[(w,(0.3,0.3,0.28)), (w+V((0.15,-0.4,0)),(0.46,0.45,0.38))]], SHELL, 0.08, 260, rough=0.01)
spike(w+V((-0.05,-0.6,0.15)), w+V((0.5,-1.45,0)), 0.26, SHELL, 6, (-0.3,0,0.05), 6, 0.75); spike(w+V((0.35,-0.55,-0.1)), w+V((0.55,-1.3,-0.2)), 0.2, BELLY, 6, (0.2,0,0), 5, 0.75)

b = Beast('karkinos', BODY, (), ((0,-1.3,2.1), (0,-2.1,2.1)), ((0,-1.55,1.8), (0,-2.1,1.55)), (), LEGS, ARMS, low=1.05, walk_ms=1100, lift=0.6, topple=7,
    gait={f'leg{i+1}_{n}': (0.5*((i + (n == 'R')) % 2)) for i in range(3) for n in 'LR'})
BIG, SMALL = 'claw_L', 'claw_R'
def claws(big=(0,0,0), small=(0,0,0)): return {BIG: tuple(big), SMALL: tuple(small)}
b.basics(idle=lambda ms: add(claws((0, 0, 0.22*wave(ms,3000)), (0.1*wave(ms,750), 0, 0.3*max(0,wave(ms,750,0.2)))), {'side': 0.14*wave(ms,3000,0.1), 'gape': 8*max(0,wave(ms,375))}),
    walk=lambda ms: add(claws((0, 0, 0.25+0.15*wave(ms,550)), (0, 0, 0.2+0.2*wave(ms,550,0.5))), {'side': 0.3*wave(ms,1100), 'roll': -1.5*wave(ms,1100), 'root': 5*wave(ms,1100,0.25)}),
    slump=add(claws((0.5,0.3,0.15), (-0.3,0.2,-0.35)), {'hips': (0,0,-0.15), 'head': 10}), dead=claws((0.4,0,0.1), (-0.3,0,0)))

def pince(ms, a):  # la grande pince monte au-dessus de la tour, puis s'abat devant lui
    t, e = a['active'][0]; up = bump(ms, 120, t-330, t-130, t+10); hit = track([(t-130,0),(t,1),(e+500,1),(a['end'],0)], ms); jolt = bump(ms, t, t+60, t+70, t+260)
    return add(dict(roll=-9*up+7*hit, twist=14*up-12*hit, pitch=-7*up+5*hit, side=-0.3*up, hips=(0, 0.35*up-0.5*hit, 0.25*up-0.35*hit+0.18*jolt), gape=18*up+8*hit), claws((0.3*up-1.9*hit, 1.5*up-0.2*hit, 3.9*up-0.55*hit, -35*up+4*hit, 14*up-12*hit), (-0.6*hit-0.5*up, 0.3*up, 0.4*up)), b.splay(hit, 0.3))
b.play('ecrasement', pince)
def shears(ms, a):  # la grande fauche de l'extérieur, puis la petite répond
    (t1, e1), (t2, e2) = a['active']
    w1 = bump(ms, 150, t1-250, t1-80, t1); c1 = track([(t1-60,0),(e1,1),(e1+250,1),(t2-100,0)], ms)
    w2 = bump(ms, e1, t2-220, t2-70, t2); c2 = track([(t2-60,0),(e2,1),(e2+350,1),(a['end'],0)], ms)
    return add(dict(twist=18*w1-22*c1-16*w2+20*c2, root=10*w1-14*c1-8*w2+12*c2, hips=(-0.25*w1+0.3*c1+0.2*w2-0.25*c2, -0.3*c1-0.35*c2, -0.1*(c1+c2)), gape=16*(c1+c2)),
        claws((1.5*w1-3.0*c1, 0.4*w1-0.5*c1, 0.7*w1-0.3*c1, 0, 45*w1-50*c1), (-1.6*w2+2.6*c2, 0.3*w2-1.0*c2, 0.8*w2-0.3*c2, 0, -40*w2+45*c2)))
b.play('cisaille', shears)
def scuttle(ms, a):  # marche en crabe : il file d'un côté, pince au ras du sol, puis repart de l'autre
    (t1, e1), (t2, e2) = a['active']
    x = track([(0,0),(t1-420,0),(t1-90,-2.1),(t1,-1.9),(e1,2.1),(t2-260,2.3),(t2,2.0),(e2,-2.1),(e2+500,-2.0),(a['end'],0)], ms)
    low = bump(ms, 200, t1-300, e2+400, a['end']); run = bump(ms, t1-500, t1-350, e2+100, e2+300)
    drag = track([(t1-300,0),(t1-90,1),(e1,1),(t2-250,-0.4),(t2,-0.4),(e2+400,1),(a['end'],0)], ms)
    legs = {n: (0.25*math.sin(ms/45+i*1.9)*run, 0, 0.5*max(0, math.sin(ms/45+i*2.4))*run) for i, n in enumerate(b.limbs)}
    return add(dict(side=x, hips=(0,0,-0.45*low), roll=clamp((track([(t1-90,-1),(t1,0),(e1,1),(t2-260,0),(e2,-1),(e2+500,0)], ms)), -1, 1)*7, gape=14*run),
        claws((-1.0*low, -0.3*low, -0.7*low+0.2*(1-drag)*run, 0, 12*drag), (-0.6*low, -0.4*low, -0.4*low)), legs)
b.play('crabe', scuttle)
b.spin('toupie', extra=lambda ms, a: (lambda k: claws((1.6*k, 1.3*k, 0.3*k, 0, 55*k), (-1.5*k, 0.6*k, 0.3*k, 0, -40*k)))(bump(ms, 500, 1100, 1800, 2400)))
def bubbles(ms, a):  # il gonfle, pinces levées, puis arrose en balayant
    t0, t1 = a['active'][0]; end = a['end']; k = clamp((ms-t0)/(t1-t0))
    s = (track([(0,0),(t0*0.65,1),(t0,1)], ms) - 2*k) if ms < t1 else track([(t1,-1),(t1+300,-0.85),(end,0)], ms)
    full = bump(ms, 100, t0*0.65, t0-160, t0); on = track([(t0-120,0),(t0,1),(t1,1),(t1+300,0)], ms); shake = wave(ms, 130)*on
    return add(dict(root=22*s, head_yaw=26*s, head=-6*full+4*on, pitch=-8*full+4*on, hips=(0, 0.45*full-0.15*on, 0.25*full-0.3*on+0.04*shake), gape=track([(0,0),(t0*0.7,6),(t0-40,34),(t1,34),(t1+250,0)], ms)+6*shake),
        claws((0.9*(full+on), 0.6*full, 1.5*full+0.5*on, -15*full), (-0.8*(full+on), 0.3*full, 1.2*full+0.4*on)), b.splay(on, 0.3))
b.play('bulles', bubbles)
def geyser(ms, a):  # il se dresse, les deux pinces au ciel, et souffle vers le haut à chaque salve
    vs = [v['at'] for v in a['shoots']['volleys']]; up = bump(ms, 0, vs[0]-200, vs[-1]+200, a['end'])
    puff = sum(bump(ms, t-220, t-40, t+40, t+240) for t in vs)
    return add(dict(pitch=-17*up+4*puff, hips=(0, 0.3*up, 0.35*up-0.35*puff), head=-40*up+10*puff, gape=14*up+30*puff),
        claws((0.6*up, 0.9*up, 3.0*up+0.4*puff, -45*up), (-0.5*up, 0.7*up, 2.4*up+0.4*puff, -45*up)), {n: (0, 0, 0) for n in b.limbs})
b.play('geyser', geyser)
b.finish(('claw_L','claw_R','head'))
