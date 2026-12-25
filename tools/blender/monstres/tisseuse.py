# La Tisseuse : araignée blanche et or, huit pattes immenses et fines, un abdomen en fuseau bien plus gros qu'elle, des yeux rubis.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

WHITE, SHADE, GOLD, BRONZE = mat('soie_blanche', (244,240,230)), mat('soie_ombre', (196,188,180)), mat('or', (236,178,44), 0.25), mat('bronze', (150,100,34))
RUBY, DARK, VENOM = mat('rubis', (240,20,60), 3), mat('corne_noire', (58,40,44)), mat('venin', (170,240,80), 2)

def spindle(name, pts, radii, mats, pick, sides=14, rings=22, flat=0.92):
    """Un fuseau d'un seul tenant : pick(anneau, côté) choisit la couleur de chaque face (les motifs)."""
    bm = bmesh.new(); grid = []
    for i in range(rings+1):
        p, d, x, z = frame(pts, i/rings); r = curve(radii, i/rings)
        grid.append([bm.verts.new(p + (x*math.cos(j*2*math.pi/sides) + z*math.sin(j*2*math.pi/sides)*flat)*r) for j in range(sides)])
    for i, (u, w) in enumerate(zip(grid, grid[1:])):
        for j in range(sides): bm.faces.new((u[j], u[(j+1)%sides], w[(j+1)%sides], w[j])).material_index = pick(i, j)
    bm.faces.new(grid[0]); bm.faces.new(grid[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj(name, bm, *mats)

BODY = [(0,0.75,2.45), (0,0.15,2.55), (0,-0.45,2.6), (0,-1.05,2.55)]
TAIL = [(0,0.75,2.5), (0,1.7,2.9), (0,3.2,3.15), (0,5.0,2.85)]
follow(['hips','spine','chest'])
flesh('thorax', [[((0,0.7,2.4),(0.55,0.5,0.42)), ((0,0.0,2.6),(0.85,0.75,0.55)), ((0,-0.9,2.6),(0.68,0.6,0.52))]], WHITE, 0.08, 900, SHADE, rough=0.01)
for y, r in ((0.45,0.55), (-0.15,0.62), (-0.75,0.5)):  # couronne d'or sur le dos
    spike((0,y,2.95), (0,y+0.45,3.7), 0.2, GOLD, 5, (0,-0.1,0.1))
    for s in (-1,1): spike((s*r*0.75,y,2.9), (s*(r+0.15),y+0.35,3.4), 0.14, GOLD, 5)
follow(['hips','tail1','tail2','tail3'])
tube('taille', [(0,0.7,2.45), (0,1.3,2.75)], [0.22,0.28], GOLD, BRONZE, 0.3, 0.1, 10)
def motif(i, j):
    if j in (3,4) and 5 <= i <= 17 and abs(i-11) >= 2 - (j == 3): return 3 if i in (5,17) else 1   # la ligne d'or du dos
    if i % 5 == 3 and i > 2: return 1
    if j in (3,4) and abs(i-11) < 2: return 2                                                    # la marque rubis
    return 3 if 9 <= j <= 12 else 0
spindle('abdomen', [(0,1.2,2.75), (0,1.9,2.98), (0,3.3,3.16), (0,4.4,3.05), (0,5.5,2.7)], [0.34,1.2,1.5,1.0,0.1], (WHITE, GOLD, RUBY, SHADE), motif)
follow(['tail3']); e = V((0,5.4,2.72))
for x, z in ((0,0.12), (-0.18,-0.1), (0.18,-0.1)): spike(e+V((x*0.5,-0.15,z*0.5)), e+V((x*1.6,0.6,z-0.2)), 0.16, BRONZE, 5)
# les parures de l'abdomen : elles cèdent quand il se déchire
def plume(y, z, r, long, m, k):
    for s in (-1,1): a = s*0.75; spike((r*math.sin(a)*0.85,y,z+r*math.cos(a)*0.8), (r*math.sin(a)*1.35+s*0.1,y+long,z+r*math.cos(a)*1.3+0.3), k, m, 5, (0,-0.15,0.25))
layer('abdomen'); follow(['tail1']); plume(1.9,2.98,1.15,0.6,GOLD,0.22); follow(['tail2']); plume(2.8,3.12,1.45,0.9,GOLD,0.3); plume(3.7,3.14,1.35,1.0,GOLD,0.27); follow(['tail3']); plume(4.5,3.0,0.95,0.9,GOLD,0.2)
for y, z in ((2.3,4.45), (3.9,4.45)): ball((0,y,z), 0.2, RUBY)
layer('abdomen_casse'); follow(['tail2'])
flesh('dechirure', [[((0,3.0,4.3),(0.55,0.75,0.28))]], BRONZE, 0.07, 140, rough=0.07)
for x,y in ((-0.3,2.6), (0.35,3.2), (-0.15,3.6)): spike((x,y,4.35), (x*2,y+0.3,4.9), 0.09, SHADE, 4, (0,0,0.3))
layer()

LEGS = {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    for i, (hip, knee, ankle, tip) in enumerate((
            ((0.5,-0.9), (1.75,-2.15,4.7), (2.35,-3.25,2.35), (2.55,-3.9)),
            ((0.65,-0.4), (2.55,-1.05,4.55), (3.75,-1.55,2.1), (4.3,-1.85)),
            ((0.65,0.1), (2.6,0.75,4.3), (3.8,1.2,2.0), (4.4,1.45)),
            ((0.5,0.55), (1.9,1.9,4.2), (2.8,3.0,2.0), (3.25,3.75)))):
        q = LEGS[f'leg{i+1}_{n}'] = [P(hip[0],hip[1],2.55), P(*knee), P(*ankle), P(tip[0],tip[1],0.05)]
        follow([f'leg{i+1}_{n}1', f'leg{i+1}_{n}2', f'leg{i+1}_{n}'])
        tube('femur', [q[0], q[1]], [0.24,0.17], WHITE, SHADE, 0.6, 0.06, 7); tube('tibia', [q[1], q[2]], [0.18,0.14], WHITE, SHADE, 0.6, 0.06, 7)
        ball(q[1], 0.27, GOLD); ball(q[2], 0.21, GOLD); spike(q[2], q[3], 0.17, BRONZE, 6, steps=4)
        spike(q[1], V(q[1])+V((s*0.1,0,0.65)), 0.14, GOLD, 5)

follow(['head'])
flesh('tete', [[((0,-1.15,2.65),(0.62,0.5,0.5)), ((0,-1.65,2.55),(0.48,0.42,0.38))]], WHITE, 0.06, 500, SHADE, rough=0.01)
for s in (-1,1):
    ball((s*0.24,-1.99,2.68), 0.2, RUBY); ball((s*0.5,-1.78,2.82), 0.13, RUBY); ball((s*0.2,-1.8,2.97), 0.11, RUBY); ball((s*0.55,-1.55,2.95), 0.09, RUBY)
    spike((s*0.3,-1.35,3.0), (s*0.75,-0.75,3.75), 0.14, GOLD, 5, (0,-0.2,0.15))
    flesh('palpe', [[((s*0.45,-1.7,2.3),0.16), ((s*0.75,-2.35,2.15),0.13), ((s*0.62,-2.65,1.65),0.1)]], WHITE, 0.05, 120, rough=0)
follow(['jaw'])
for s in (-1,1):
    flesh('chelicere', [[((s*0.24,-1.85,2.4),0.25), ((s*0.3,-2.1,2.0),0.2)]], GOLD, 0.05, 160, rough=0)
layer('crochets')
for s in (-1,1): spike((s*0.3,-2.1,2.05), (s*0.08,-2.3,0.95), 0.19, DARK, 6, (s*0.3,-0.35,0), 6); ball((s*0.09,-2.29,1.02), 0.07, VENOM)
layer('crochets_casse')
for s in (-1,1): spike((s*0.3,-2.1,2.05), (s*0.38,-2.35,1.55), 0.19, DARK, 5, steps=2)
layer()

b = Beast('tisseuse', BODY, (), ((0,-1.05,2.6), (0,-2.1,2.55)), ((0,-1.7,2.4), (0,-2.25,1.5)), TAIL, LEGS, low=1.25, walk_ms=1000, lift=0.9, topple=6,
    gait={f'leg{i+1}_{n}': (0.5*((i + (n == 'R')) % 2) + 0.06*i) for i in range(4) for n in 'LR'})
def legs(x=0.0, y=0.0, z=0.0, pitch=0.0, pairs=(1,2,3,4)):
    """Les pattes de ces paires, en miroir (x > 0 : vers l'extérieur)."""
    return {f'leg{i}_{n}': (s*x, y, z, pitch) for i in pairs for s, n in ((1,'L'),(-1,'R'))}
def twitch(ms): return {f'leg1_{n}': (0, -0.15*max(0, wave(ms,1500,k)), 0.55*max(0, wave(ms,1500,k))**3) for n, k in (('L',0.0),('R',0.5))}
b.basics(idle=lambda ms: add(twitch(ms), {'heave': (4, ms/480), 'side': 0.06*wave(ms,3000)}), walk=lambda ms: {'heave': (3, ms/160)},
    slump=add(legs(0.55), {'tail': -6, 'head': 8}), dead=add(legs(-2.3, 0, 0.55, pairs=(2,3)), legs(-1.3, 1.2, 0.8, pairs=(1,)), legs(-1.5, -1.6, 0.8, pairs=(4,)), {'hips': (0,0,0.2), 'tail': -8, 'sway': 0}))

def lances(ms, a):  # les deux pattes avant dressées très haut, puis plantées l'une après l'autre
    (t1, e1), (t2, e2) = a['active']; rear = track([(0,0),(t1-350,1),(t2-200,1),(e2+350,0.8),(a['end'],0)], ms)
    def one(t, e, back):
        up = track([(100,0),(t-300,1),(t-110,1.1),(t,0),(back-1,0),(back,0)], ms) if ms < t else 0
        hit = track([(t-110,0),(t,1),(back,1),(back+450,0)], ms) if ms > t-110 else 0
        return up, hit
    (u1, h1), (u2, h2) = one(t1, e1, e2+450), one(t2, e2, e2+450)
    leg = lambda s, u, h: (s*(0.2*u-1.7*h), 0.5*u-1.7*h, 3.0*u-1.45*h, 30*u-48*h)
    return add(dict(pitch=-13*rear+7*(h1+h2)*0.6, hips=(0, 0.7*rear-0.55*(h1+h2), -0.15*rear), twist=-7*h1+7*h2, tail=-12*rear+8*(h1+h2), gape=20*u1+20*u2+10*(h1+h2), head=-8*rear), {'leg1_R': leg(-1, u1, h1), 'leg1_L': leg(1, u2, h2)})
b.play('lances', lances)
b.bite('crochets', reach=2.1, low=0.9, dip=18, side=8, gape=44, extra=lambda ms, a: (lambda k, h: add(legs(0.5*k, 0.4*k-0.7*h, 1.5*k, pairs=(1,)), {'tail': 14*k-6*h}))(bump(ms, 100, 450, 760, 900), bump(ms, 800, 920, 1400, 2200)))
def masse(ms, a):  # volte-face : elle tourne le dos, dresse l'abdomen très haut et l'écrase sur sa proie, puis se retourne
    t, e = a['active'][0]; end = a['end']; turn = track([(150,0),(t-480,1),(end-550,1),(end-60,0)], ms); hop = bump(ms, 150, 300, t-620, t-480) + bump(ms, end-550, end-430, end-200, end-60)
    up = bump(ms, t-650, t-320, t-130, t); hit = track([(t-130,0),(t,1),(end-650,1),(end-200,0)], ms); jolt = bump(ms, t, t+70, t+80, t+300)
    steps = {n: (0, 0, 0.9*hop*max(0, math.sin(ms/60 + i*1.9))) for i, n in enumerate(b.limbs)}
    return add(dict(root=180*turn, tail=60*up-32*hit+7*jolt, pitch=11*up-17*hit, hips=(0, -0.5*up+0.8*hit, 0.5*up-0.85*hit+0.2*jolt), head=6*up, gape=14*hit), legs(0.5*hit, 0, 0, pairs=(2,3,4)), steps)
b.play('masse', masse)
def toupie(ms, a):  # elle se ramasse et tournoie, une patte tendue et les fils autour d'elle
    t, e = a['active'][0]; k = bump(ms, t-700, t-350, e+200, e+600)
    return add(legs(0.55*k, 0, 1.6*k, pairs=(1,)), legs(0.3*k, 0, 0.5*k, pairs=(4,)), {'tail': 16*k})
b.spin('toupie', extra=toupie)
def spray(ms, a):  # elle replie l'abdomen sous elle, se cabre et projette la soie
    vs = [v['at'] for v in a['shoots']['volleys']]; up = track([(0,0),(vs[0]*0.6,1),(vs[-1]+250,1),(a['end'],0)], ms)
    puff = sum(bump(ms, t-280, t-90, t-60, t) for t in vs); shot = sum(bump(ms, t-60, t, t+60, t+300) for t in vs)
    return add(dict(pitch=-20*up+12*shot, hips=(0, 0.5*up+0.3*puff-0.5*shot, 0.1*up), tail=-24*up-10*puff, head=10*up+8*shot, gape=12*up+30*shot), legs(0.5*up, -0.3*up, 1.8*up+0.5*puff-0.7*shot, 0, pairs=(1,)), legs(0.3*up, 0, 0, pairs=(2,3)))
b.play('soie', spray)
b.leap('bond', height=6.0, crouch=0.8, tuck=1.0, nose=14, extra=lambda ms, a: (lambda air: add(legs(-0.7*air, 0, 0.4*air), {'tail': 10*air}))(bump(ms, a['flight']['from'], a['flight']['from']+250, a['flight']['lock'], a['flight']['to']-60)))
b.finish(('head','leg1_L','leg1_R','tail3'))
