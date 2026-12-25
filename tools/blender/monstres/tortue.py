# La Tortue-volcan : une montagne sur quatre colonnes. Sur le dos un cratère de lave qui fume, devant un bec crochu au bout d'un cou télescopique.
# python tools/blender/monstres/tortue.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

ROCK, DARKROCK, PLATE = mat('basalte', (88,78,90)), mat('roche_noire', (48,42,54)), mat('dalle', (122,100,100))
SKIN, BELLY, HORN, BEAK = mat('cuir', (130,108,84)), mat('ventre', (182,150,108)), mat('corne', (222,196,150)), mat('bec', (232,156,62))
LAVA, HOT, EYE, SMOKE, ASH = mat('lave', (255,92,20), 2.6), mat('lave_vive', (255,206,70), 3.5), mat('oeil', (255,214,60), 4), mat('fumee', (168,160,168)), mat('cendre', (116,108,120))
K = 0.75  # tout est dessiné grand, puis réduit

def ring(rx, ry, z, y, n, jitter=0.0, turn=0.5):
    return [V((rx*math.sin((k+turn)*2*math.pi/n)*(1+random.uniform(-jitter,jitter)), y-ry*math.cos((k+turn)*2*math.pi/n)*(1+random.uniform(-jitter,jitter)), z+random.uniform(-jitter,jitter))) for k in range(n)]
def shell(rings, mats, seam=None):
    """Dôme à facettes à partir d'anneaux ; mats(rangée, pan) choisit la couleur ; seam : rayon des coulées entre les dalles."""
    bm = bmesh.new(); vs = [[bm.verts.new(p) for p in r] for r in rings]; n = len(vs[0])
    for i, (u, w) in enumerate(zip(vs, vs[1:])):
        for k in range(n):
            f = bm.faces.new((u[k], u[(k+1)%n], w[(k+1)%n], w[k])); f.material_index = mats(i, k)
    bm.faces.new(vs[0][::-1]); bm.faces.new(vs[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj('plaque', bm, ROCK, DARKROCK, PLATE, LAVA, HOT)
def seam(a, b, r=0.07, m=None):
    a, b = V(a), V(b); tube('coulee', [a, (a+b)/2, b], [r*0.7, r, r*0.7], m or LAVA, m or LAVA, 1.2, 0, 4)

def build():
    follow(['hips','spine','chest'])
    rings = [ring(rx, ry, z, 0.35, 12, j) for rx, ry, z, j in ((2.55,2.85,1.6,0), (3.05,3.3,2.15,0.02), (2.9,3.15,2.85,0.06), (2.4,2.6,3.55,0.08), (1.7,1.85,4.1,0.06), (1.2,1.3,4.3,0))]
    shell(rings, lambda i, k: (1, 0, 2, 0, 1)[i] if i == 0 else (0 if (i+k)%2 else 2) if i < 3 else (k%2))
    for i, k0 in ((1,0), (2,1), (3,0)):  # coulées entre les dalles
        for k in range(k0, 12, 2): seam(rings[i][k]*1.0+V((0,0,0.04)), rings[i+1][k], 0.085)
    for k in (1,3,4,6,7,9,11): seam(rings[2][k], rings[2][(k+1)%12], 0.07)
    for k, p in enumerate(rings[1]):  # le bord : de grosses dents de pierre
        o = V((p.x, p.y-0.35, 0)).normalized()
        if k not in (11, 0): spike(p-o*0.3, p+o*0.65+V((0,0,0.12 if k%2 else -0.25)), 0.52, DARKROCK if k%2 else PLATE, 4, (0,0,0.12), 3, 0.55, (-o.y,o.x,0))
    flesh('plastron', [[((0,0.4,1.6),(2.1,2.45,0.65)), ((0,-1.2,1.75),(1.45,1.3,0.6))]], BELLY, 0.16, 420, rough=0.02)
    for k, (i, a) in enumerate(((2,1.0), (2,2.3), (3,0.5), (3,2.9), (2,4.1), (3,4.6), (2,5.4))):  # pitons sur le dos
        p = rings[i][int(a/(2*math.pi)*12)%12]; o = V((p.x, p.y-0.35, 0)).normalized(); spike(p-o*0.2-V((0,0,0.15)), p+o*0.45+V((0,0,0.75)), 0.4, DARKROCK, 4, thin=0.8)
    # --- le cratère
    Y = 0.45
    for lay, cut_ in (('cratere', False), ('cratere_casse', True)):
        layer(lay)
        top = 5.55 if not cut_ else 4.75
        mouth = ring(1.28, 1.34, top, Y, 10, 0.1 if not cut_ else 0.28)
        cone = [ring(2.0, 2.1, 3.95, Y, 10), ring(1.55, 1.63, 4.0+(top-4.0)*0.55, Y, 10, 0.08), mouth, [V((p.x*0.68, Y+(p.y-Y)*0.68, top-0.12)) for p in mouth]]
        shell(cone, lambda i, k: 1 if i != 1 else (0 if k%3 else 2))
        flesh('lac', [[((0,Y,top-0.1),(0.92,0.96,0.15))]], LAVA, 0.1, 90, rough=0.03); ball((0.12,Y-0.1,top), 0.34, HOT); ball((-0.4,Y+0.3,top), 0.18, HOT)
        for k, p in enumerate(mouth):
            if not cut_ and k%2 == 0: spike(p+V((0,0,-0.15)), p+V((p.x*0.2,(p.y-Y)*0.2,0.55 if k%4 else 0.3)), 0.28, DARKROCK, 4)
            if k in (1,4,6,8): seam(p, cone[1][k]*1.04-V((0,Y*0.04,0)), 0.13); seam(cone[1][k]*1.04-V((0,Y*0.04,0)), cone[0][(k+(k%2))%10]*1.02, 0.11)
        if cut_:
            for a in (0.4, 2.5, 4.4): p = V((1.5*math.sin(a), Y-1.6*math.cos(a), 4.1)); seam((0,Y,top), p, 0.2); ball(p, 0.22, HOT)
    layer()
    PUFFS = []
    for n, x, h in (('fumee', 0.15, 1.0), ('braise', -0.35, 0.6)):  # la fumée : des bouffées qui se chevauchent et ondulent
        pts = [(x,Y,5.4), (x*1.6,Y+0.25,5.4+0.75*h), (x*2.2,Y+0.7,5.4+1.4*h), (x*2.4,Y+1.3,5.4+1.95*h)]; PUFFS.append((n, pts))
        for i, p in enumerate(pts[1:]): follow([f'{n}_{i+1}']); flesh('bouffee', [[(p, (0.42+0.12*i)*(1 if h == 1.0 else 0.6))]], (ASH, SMOKE, SMOKE)[i], 0.14, 90, rough=0.08)
    # --- pattes en colonnes
    legs = {}
    for s, n in ((1,'L'),(-1,'R')):
        for name, y, k in (('hand',-1.75,1), ('foot',2.25,-1)):
            f = legs[f'{name}_{n}'] = [(s*1.9,y,2.1), (s*2.75,y-0.25*k,1.35), (s*2.8,y+0.05,0.55), (s*2.8,y-0.5,0.12)]
            follow([f'{name}_{n}1']); flesh('cuisse', [[(f[0],0.75),(f[1],0.66)]], SKIN, 0.13, 260, rough=0.03)
            follow([f'{name}_{n}2']); tube('jambe', [f[1], (s*2.8,y,0.95), f[2]], [0.62,0.58,0.68], SKIN, SKIN, 0.36, 0.12, 9)
            spike((s*3.05,y-0.25*k,1.4), (s*3.7,y-0.2*k,1.8), 0.34, DARKROCK, 4)
            follow([f'{name}_{n}']); flesh('pied', [[((s*2.8,y,0.45),(0.72,0.72,0.45)), ((s*2.8,y-0.35,0.35),(0.68,0.6,0.35))]], SKIN, 0.11, 240, rough=0.02)
            for dx in (-0.45,0,0.45): spike((s*2.8+dx,y-0.75,0.35), (s*2.8+dx*1.25,y-1.3,0.02), 0.22, HORN, 4, (0,0,0.18))
    follow(['hips','tail1','tail2']); tube('queue', [(0,3.3,1.9), (0,4.2,1.5), (0,4.9,1.0)], [0.6,0.38,0.15], SKIN, BELLY, 0.45, 0.14, 8)
    for i, p in enumerate(((0,3.6,2.3), (0,4.3,1.8))): follow([f'tail{i+1}']); spike(p, (0,p[1]+0.4,p[2]+0.45), 0.2, DARKROCK, 4)
    # --- cou télescopique : trois manchons emboîtés
    neck = [(0,-2.3,2.15), (0,-2.95,2.35), (0,-3.55,2.55), (0,-4.15,2.75)]
    for i, (r0, r1) in enumerate(((0.9,0.82), (0.76,0.7), (0.64,0.6))):
        a, c = V(neck[i]), V(neck[i+1]); d = (c-a).normalized(); follow([f'neck{i+1}'])
        tube('manchon', [a-d*1.15, a+d*0.0, c+d*0.05], [r0*0.88, r0*0.94, r1], SKIN, BELLY, 0.42, 0.08, 10)
        tube('collier', [c-d*0.14, c+d*0.04, c+d*0.14], [r1+0.06, r1+0.11, r1+0.02], DARKROCK, DARKROCK, 0.3, 0, 10)
    # --- la tête
    before = set(sc.objects)
    H = V(neck[-1]); follow(['head'])
    flesh('crane', [[(H+V((0,-0.15,0.08)),(0.82,0.72,0.68)), (H+V((0,-0.75,0.05)),(0.7,0.6,0.55))]], SKIN, 0.09, 420, rough=0.02)
    for s in (-1,1):
        ball(H+V((s*0.62,-0.72,0.3)), 0.17, EYE); ball(H+V((s*0.73,-0.82,0.3)), 0.07, DARKROCK)
        spike(H+V((s*0.35,-1.0,0.52)), H+V((s*0.95,-0.25,0.85)), 0.26, DARKROCK, 4, thin=0.6)  # arcade
        spike(H+V((s*0.45,0.1,0.55)), H+V((s*0.8,0.95,1.2)), 0.25, HORN, 5, (0,0,0.2))
    for lay, cut_ in (('bec', False), ('bec_casse', True)):
        layer(lay)
        if cut_: spike(H+V((0,-0.95,0.12)), H+V((0.05,-1.55,0.05)), 0.52, BEAK, 6, (0,0,0.12), 3, 0.8, (1,0,0))
        else: spike(H+V((0,-0.9,0.22)), H+V((0,-2.05,-0.55)), 0.58, BEAK, 7, (0,-0.3,0.55), 8, 0.85, (1,0,0))
    layer(); follow(['jaw'])
    spike(H+V((0,-0.45,-0.32)), H+V((0,-1.6,-0.4)), 0.46, BEAK, 6, (0,0,-0.12), 6, 0.5, (1,0,0))
    spike(H+V((0,-0.5,-0.18)), H+V((0,-1.25,-0.24)), 0.24, LAVA, 5, thin=0.5)
    grow = Matrix.Translation(H) @ Matrix.Scale(1.22, 4) @ Matrix.Translation(-H)
    for o in set(sc.objects)-before: o.data.transform(grow)
    return legs, PUFFS, neck, H

with place(Matrix.Scale(K, 4)):
    LEGS, PUFFS, NECK, H = build()
s_ = lambda p: tuple(V(p)*K)
LEGS = {n: [s_(p) for p in pts] for n, pts in LEGS.items()}
BODY = [s_(p) for p in ((0,2.2,2.1), (0,0.9,2.4), (0,-0.9,2.4), (0,-2.3,2.15))]
TAIL = [s_(p) for p in ((0,3.3,1.9), (0,4.2,1.5), (0,4.9,1.0))]
H = H*K

class Tortue(Beast):
    """stretch : le cou coulisse (> 0 : il sort, < 0 : la tête rentre). shut : les pattes rentrent sous la carapace (0 à 1)."""
    def pose(self, ms=0.0, stretch=0.0, shut=0.0, **p):
        moved = {n: list(p.get(n, (0,0,0))) + [0]*6 for n in self.limbs}
        for n, o in moved.items():
            x, y = self.limbs[n][0][0], self.limbs[n][0][1]; v = (-x*0.5*shut, (0.35 if y < 0 else -0.35)*shut, 0.85*shut)
            p[n] = (o[0]+v[0], o[1]+v[1], o[2]+v[2], *o[3:6]); moved[n] = v
        super().pose(ms=ms, **p)
        for b in ('neck1', 'neck2', 'neck3', 'head'): self.rig.move(b, (0, -stretch/4, 0))
        for n, v in moved.items(): self.rig.move(f'{n}1', v)

b = Tortue('tortue', BODY, [s_(p) for p in NECK], (H, H+V((0,-2.45*K,-0.5*K))), (H+V((0,-0.3*K,-0.3*K)), H+V((0,-1.5*K,-0.45*K))), TAIL, LEGS,
    chains={n: [s_(p) for p in pts] for n, pts in PUFFS}, gait={'hand_L': 0.0, 'foot_R': 0.25, 'hand_R': 0.5, 'foot_L': 0.75}, low=0.55, walk_ms=2400, lift=0.45, topple=5)

def smoke(k=0.0): return {'sway': 7+k}
def idle(ms):
    w = wave(ms, 3000); return {'hips': (0,0,0.06*w), 'stretch': 0.18*wave(ms,3000,0.2), 'sway': 9, 'up': 0, 'neck': -1*w}
def walk(ms): return {'roll': 3.5*wave(ms,2400), 'hips': (0,0,0.1*wave(ms,1200)), 'stretch': 0.25*wave(ms,1200,0.2), 'sway': 10, 'chains': {n: (12,0,0) for n, _ in PUFFS}}
b.basics(idle=idle, walk=walk, slump={'stretch': -0.35, 'neck': 22, 'head_roll': -8, 'sway': -2}, dead={'stretch': -0.5, 'sway': -5, 'chains': {n: (30,0,0) for n, _ in PUFFS}})

def peck(ms, a):  # la tête rentre, puis jaillit très loin devant
    t, e = a['active'][0]; end = a['end']; load = bump(ms, 150, t-500, t-150, t-20); out = track([(t-130,0),(t+10,1),(e+350,1),(e+900,0.25),(end,0)], ms)
    return dict(stretch=-1.1*load+2.7*out, hips=(0, 0.5*load-0.55*out, -0.15*load-0.25*out), pitch=-4*load+4*out, chest=-5*load+4*out, neck=14*load-4*out, head=-10*load+10*out, gape=track([(0,4),(t-500,30),(t-120,48),(t+40,2),(end,4)], ms), tail=10*out, sway=7+10*out)
b.play('bec', peck)
def whirl(ms, a):  # elle rentre tête et pattes, puis tourne comme une toupie
    t0 = a['active'][0][0]; t1 = a['active'][-1][1]; end = a['end']
    shut = track([(200,0),(t0-600,1),(t1+250,1),(t1+900,0),(end,0)], ms); go = clamp((ms-(t0-500))/(t1-t0+900)); turn = 360*3*(go*go*(3-2*go)); run = bump(ms, t0-500, t0-100, t1, t1+400)
    return dict(shut=shut, stretch=-2.0*shut, root=turn if go < 1 else 0, hips=(0,0,-0.55*shut+0.3*bump(ms, t0-900, t0-700, t0-650, t0-500)), pitch=2*wave(ms,330)*run, roll=4*wave(ms,330,0.25)*run, neck=-6*shut, head=10*shut, sway=7+9*run, tail=-12*shut)
b.play('toupie', whirl)
def quake(ms, a):  # elle se hisse de toute sa hauteur, puis retombe à plat
    t = a['active'][0][0]; end = a['end']
    up = track([(200,0),(t-420,1),(t-200,1.08),(t,0),(end,0)], ms); flat = track([(t-60,0),(t+30,1),(t+650,0.85),(end,0)], ms); shake = wave(ms,110)*bump(ms,t,t+40,t+150,t+500)
    return add(dict(up=0.8*up, hips=(0, 0.3*up, -0.8*flat+0.06*shake), pitch=-13*up+1.5*shake, stretch=0.5*up-0.3*flat, neck=16*up-12*flat, head=-14*up+10*flat, gape=36*up+20*flat, sway=7+16*flat, tail=-14*up+10*flat),
        {n: ((0.25 if pts[0][0] > 0 else -0.25)*(up+flat), (-0.2 if pts[0][1] < 0 else 0.2)*up, 1.2*up if pts[0][1] < 0 else 0.35*up) for n, pts in LEGS.items()})
b.play('seisme', quake)
def fire(ms, a):  # le cou se ramasse, puis s'allonge et balaie de braises
    t0, t1 = a['active'][0]; end = a['end']; full = bump(ms, 150, t0-450, t0-150, t0+60); run = track([(t0-150,0),(t0+80,1),(t1,1),(t1+350,0),(end,0)], ms)
    s = track([(0,0),(t0-200,1),(t0,1),(t1,-1),(t1+400,-0.6),(end,0)], ms)
    return dict(stretch=-1.0*full+0.9*run, neck_yaw=34*s, root=12*s, hips=(0, 0.4*full-0.2*run, -0.2*run), neck=18*full-6*run, head=-16*full+14*run+2*wave(ms,200)*run, gape=track([(0,4),(t0-300,14),(t0-40,52),(t1,52),(t1+250,8),(end,4)], ms), pitch=-4*full+3*run, sway=7+8*run)
b.play('souffle', fire)
def erupt(ms, a):  # elle s'arc-boute, le cratère crache : la montagne tressaute à chaque salve
    vs = [v['at'] for v in a['shoots']['volleys']]; end = a['end']; brace = track([(200,0),(vs[0]-300,1),(vs[-1]+300,1),(end,0)], ms)
    kick = sum(-0.5*bump(ms, t-380, t-100, t-60, t)+1.0*bump(ms, t-60, t+30, t+80, t+360) for t in vs)
    return add(dict(hips=(0, 0.1*kick, -0.35*brace-0.3*kick), pitch=5*brace+2*kick, stretch=-0.9*brace, neck=-14*brace, head=8*brace+6*kick, gape=10*brace+26*kick, sway=7+20*brace, tail=-10*brace,
        chains={n: (-8*kick,0,0) for n, _ in PUFFS}, up=0.25*max(0,kick)), b.splay(brace, 0.35))
b.play('eruption', erupt)
b.finish(('head', 'hand_L'))
