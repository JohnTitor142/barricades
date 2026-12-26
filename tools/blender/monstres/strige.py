# La Strige : une chouette géante cornue. Un disque pâle immense, deux yeux d'or, un corps rond sur deux serres, des ailes en cape de nuit étoilée.
# python tools/blender/monstres/strige.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

NIGHT, VIOLET, BARS = mat('nuit', (54,52,112)), mat('violet', (108,82,164)), mat('barre', (84,60,92))
PALE, DOWN, RIM = mat('disque', (240,231,208)), mat('duvet', (190,166,160)), mat('tour', (150,98,60))
GOLD, PUPIL, HORN, CLAW, STAR = mat('oeil', (255,190,34), 2.2), mat('pupille', (22,14,30)), mat('corne', (236,174,56)), mat('griffe', (40,32,40)), mat('etoile', (186,226,255), 4)

def plume(base, tip, r, m, wide=(1,0,0), thin=0.16, bend=(0,0,0)):
    spike(base, tip, r, m, 4, bend, 3, thin, wide)
def star(p, r):  # quatre branches, 16 triangles
    bm = bmesh.new(); p = V(p); r *= 1.15
    ring = [bm.verts.new(p+V((math.cos(k*math.pi/4), 0, math.sin(k*math.pi/4)))*(r if k%2 == 0 else r*0.28)) for k in range(8)]
    for side in (-1,1):
        c = bm.verts.new(p+V((0,side*r*0.25,0)))
        for k in range(8): bm.faces.new((c, ring[k], ring[(k+1)%8]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = obj('pointe', bm, STAR)

BODY = [(0,0.55,1.6), (0,0.3,2.2), (0,0.1,2.9), (0,-0.05,3.55)]
NECK = [(0,-0.05,3.55), (0,-0.2,4.55)]
TAIL = [(0,0.9,1.7), (0,1.8,1.05), (0,2.4,0.65)]
C = V((0,-0.3,4.75))  # centre de la tête : elle pivote autour

follow(['hips','spine','chest'])
flesh('tronc', [[((0,0.45,1.75),(1.05,0.95,0.8)), ((0,0.2,2.55),(1.45,1.25,1.2)), ((0,0.05,3.45),(1.15,0.95,0.8))]], VIOLET, 0.11, 800)
flesh('ventre', [[((0,-0.45,1.75),(0.7,0.45,0.6)), ((0,-0.65,2.5),(1.05,0.6,0.95)), ((0,-0.55,3.3),(0.75,0.45,0.55))]], DOWN, 0.1, 400, rough=0.02)
for row, (z, y, w, n) in enumerate(((3.25,-1.02,0.62,4), (2.75,-1.27,0.82,5), (2.2,-1.28,0.82,4), (1.72,-0.98,0.55,3))):  # chevrons du poitrail
    for i in range(n):
        u = 2*i/max(1,n-1)-1; p = V((u*w, y+0.22*u*u, z)); plume(p, p+V((0,-0.05,-0.34)), 0.15, BARS, thin=0.25)
for k in range(46):  # plumes du dos et des flancs
    a = 0.75+4.8*((k*0.618)%1); z = 1.55+2.0*(k/45); r = 1.45*math.sin(math.pi*clamp((z-0.8)/3.4))
    o = V((math.sin(a), -math.cos(a)*0.85, 0)); p = o*r*0.92+V((0,0.2,z)); plume(p, p+o*0.28+V((0,0.05,-0.75)), 0.27, NIGHT if k%3 else VIOLET, (-o.y,o.x,0), 0.25)
follow(['hips','tail1','tail2'])
for i in range(7):
    u = i/3-1; plume((u*0.35,0.9,1.7), (u*1.25,2.5-0.25*abs(u),0.55), 0.3, NIGHT if i%2 else VIOLET, (1,0,0), 0.18)

LEGS, WINGS = {}, {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    f = LEGS[f'foot_{n}'] = [P(0.62,0.15,1.75), P(0.8,-0.25,1.15), P(0.82,-0.25,0.55), P(0.82,-0.75,0.14)]
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('cuisse', [[(f[0],0.52),(f[1],0.4)],[(f[1],0.34),(f[2],0.2)]], DOWN, 0.08, 400)
    follow([f'foot_{n}'])
    flesh('paume', [[(f[2],0.18),((s*0.82,-0.55,0.2),(0.26,0.3,0.18))]], HORN, 0.06, 160, rough=0)
    for dx, dy in ((-0.45,-0.55), (0,-0.8), (0.45,-0.55), (0,0.6)):
        toe = V((s*0.82+dx, -0.45+dy, 0.16)); spike((s*0.82,-0.45,0.27), toe, 0.19, HORN, 5, (0,0,0.18))
        d = V((dx*0.6, dy, 0)).normalized(); spike(toe-d*0.12+V((0,0,0.06)), toe+d*0.42+V((0,0,-0.15)), 0.11, CLAW, 5, (0,0,0.22))
    # --- aile : une cape ; les rémiges pendent sous les os
    w = WINGS[f'wing_{n}'] = [P(1.05,0.25,3.75), P(2.45,0.45,3.95), P(3.65,0.6,3.4), P(4.4,0.7,2.2)]
    names = [f'wing_{n}{i}' for i in (1,2,3)]
    follow(['chest', *names]); flesh('bord', [[(w[0],0.42),(w[1],0.27),(w[2],0.2),(w[3],0.09)]], VIOLET, 0.08, 220)
    for lay, torn in (('ailes', False), ('ailes_casse', True)):
        layer(lay)
        for i in range(19):
            t = i/18; seg = min(2, int(t*3)); follow([names[seg]]); p = curve(w, t); d = V((s*(0.0+0.45*t*t), 0.1, -1)).normalized()
            long = (2.0+0.9*math.sin(math.pi*min(1, t*1.15)))*(1-0.3*max(0,t-0.8)/0.2)*(1.0 if i%2 else 0.9)
            if torn:
                if i%3 == 1: continue
                long *= (0.4,0.75,0.3,0.6,0.5)[i%5]
            off = V((0, 0.05*(i%2), 0)); plume(p+off, p+off+d*long, 0.36, NIGHT, (1,0,0), 0.12)
            if not torn or i%2: plume(p+off+V((0,-0.1,0.05)), p+off+V((0,-0.1,0))+d*long*0.48, 0.3, VIOLET, (1,0,0), 0.14)
            if not torn and i%2 == 0: star(p+d*long*(0.25+0.6*((i*0.618)%1))+V((0,-0.2,0)), 0.13+0.05*(i%3)); star(p+d*long*(0.3+0.55*((i*0.618+0.4)%1))+V((0,0.2,0)), 0.17)
    layer()

follow(['chest','neck1']); flesh('cou', [[((0,-0.05,3.5),(1.0,0.85,0.6)), ((0,-0.2,4.2),(0.95,0.8,0.6))]], VIOLET, 0.1, 350)
follow(['head'])
flesh('crane', [[(C+V((0,0.15,0)),(1.5,1.1,1.35))]], NIGHT, 0.11, 520, rough=0.02)
D = C+V((0,-0.88,-0.02))
disc = Matrix.Translation(D) @ Matrix.Scale(1.12, 4) @ Matrix.Translation(-D)
before = set(sc.objects)
for s in (-1,1): flesh('joue', [[(D+V((s*0.56,0.02,0.05)),(0.82,0.27,1.05))]], PALE, 0.08, 280, rough=0)
flesh('menton', [[(D+V((0,0.05,-0.6)),(0.75,0.24,0.62))]], PALE, 0.08, 220, rough=0)
for s in (-1,1):  # le tour du disque : un cœur
    edge = [D+V((0,-0.15,0.72)), D+V((s*0.55,-0.1,1.14)), D+V((s*1.15,0.02,0.85)), D+V((s*1.43,0.1,0.05)), D+V((s*1.15,0.02,-0.72)), D+V((s*0.55,-0.02,-1.12)), D+V((0,-0.05,-1.3))]
    tube('tour', edge, [0.1,0.16,0.18,0.17,0.16,0.13,0.1], RIM, RIM, 0.36, 0.1, 5)
    e = D+V((s*0.58,-0.25,0.16))
    flesh('cerne', [[(e+V((0,0.05,0)),(0.52,0.12,0.52))]], RIM, 0.05, 160, rough=0); flesh('oeil', [[(e+V((0,-0.04,0)),(0.42,0.17,0.42))]], GOLD, 0.05, 220, rough=0)
    flesh('pupille', [[(e+V((-s*0.02,-0.2,0)),(0.19,0.07,0.21))]], PUPIL, 0.035, 90, rough=0); ball(e+V((-0.09,-0.28,0.1)), 0.055, PALE)
    spike(D+V((s*0.06,-0.22,0.55)), D+V((s*1.08,-0.3,0.8)), 0.15, BARS, 5, (0,-0.05,0.18))  # sourcil
spike(D+V((0,-0.12,0.95)), D+V((0,-0.34,0.05)), 0.14, RIM, 5, thin=0.6)
spike(D+V((0,-0.2,0.08)), D+V((0,-0.5,-0.62)), 0.24, HORN, 6, (0,-0.3,0), 6, 0.8, (1,0,0))
for o in set(sc.objects)-before: o.data.transform(disc)
for lay, cut_ in (('aigrettes', False), ('aigrettes_casse', True)):
    layer(lay)
    for s in (-1,1):
        base = C+V((s*0.85,-0.15,1.0))
        for k, (tip, r, m) in enumerate((((s*1.35,0.35,1.85), 0.4, NIGHT), ((s*1.85,0.4,1.25), 0.3, VIOLET), ((s*0.75,0.3,1.45), 0.25, VIOLET))):
            end = base+V(tip)*(0.35 if cut_ else 1)
            spike(base, end, r*(0.8 if cut_ else 1), m, 5, (s*0.18,0,-0.12), 4 if cut_ else 6, 0.4, (1,0,0.3))
            if k == 0 and not cut_: spike(base.lerp(end,0.62)+V((s*0.08,-0.05,0)), end+V((s*0.2,0.05,0.35)), 0.17, GOLD, 5, (s*0.1,0,-0.05), 4, 0.4, (1,0,0.3))
layer()
follow(['jaw']); spike(D+V((0,-0.12,-0.3)), D+V((0,-0.34,-0.66)), 0.14, CLAW, 5, thin=0.6)

class Strige(Beast):
    """Les ailes sont une cape : open les déploie, wrap les referme devant elle."""
    def pose(self, ms=0.0, wrap=0.0, **p):
        super().pose(ms=ms, **p)
        flap = p.get('flap', 0) + 22*p.get('open', 0)
        for n, names in self.fans.items():
            s = 1 if n.endswith('_L') else -1
            for i, b in enumerate(names): self.rig.turn(b, 0, -s*wrap*(52,40,34)[i] + s*p.get('sweep', 0)*(i == 0), -s*flap*(1, 0.35, 0.2)[i])

CY = (BODY[0][1]+BODY[2][1])/2
b = Strige('strige', BODY, NECK, (C, C+V((0,-1.45,0))), (C+V((0,-0.9,-0.4)), C+V((0,-1.45,-0.75))), TAIL, LEGS, wings=WINGS, low=0.75, walk_ms=1000, lift=0.5, topple=12)
b.bows = dict.fromkeys(('hululement','pique'), dict(pitch=20, chest=18, neck=-24, head=10, hips=(0,0,-0.5)))
b.basics(walk=lambda ms: {'up': 0.45*abs(wave(ms,1000)), 'bank': 8*wave(ms,1000), 'roll': 4*wave(ms,1000), 'head_roll': -12*wave(ms,1000), 'flap': 8*abs(wave(ms,1000))},
         slump={'pitch': 14, 'chest': 16, 'wrap': 0.3, 'flap': -18, 'head_roll': 30})
def idle(ms):  # elle respire, puis la tête fait le tour, à l'envers, et revient
    turn = bump(ms, 2400, 3300, 4300, 5100); b_ = wave(ms, 3000)
    return dict(hips=(0,0,0.05*b_), chest=1.5*b_, head_roll=178*turn - 6*bump(ms,2000,2300,2400,2600), head_yaw=16*bump(ms,400,800,1400,1800)-16*bump(ms,5200,5500,5700,5950), gape=10*bump(ms,3400,3600,4100,4300), flap=2*b_, tail_yaw=10*wave(ms,6000))
bpy.data.actions.remove(bpy.data.actions['idle'])
b.clip('idle', 6000, idle, 4)

def cape(ms, a):  # elle ouvre grand, puis referme sa cape d'un coup devant elle
    t, e = a['active'][0]; end = a['end']; back = bump(ms, 150, t-400, t-190, t+20); shut = track([(t-190,0),(e-30,1),(e+420,0.95),(end,0)], ms)
    return dict(wrap=-0.5*back+1.95*shut, flap=30*back-6*shut, hips=(0, 0.5*back-1.0*shut, -0.1*back-0.2*shut), pitch=-12*back+16*shut, neck=8*back-14*shut, head=-10*back+18*shut, gape=26*back, up=0.5*back, tail=18*shut)
b.play('cape', cape)
def talons(ms, a):  # deux coups de serres, une patte puis l'autre
    out = []
    for i, (t, e) in enumerate(a['active']):
        s, n = (1, 'L') if i == 0 else (-1, 'R'); lift = bump(ms, t-600 if i == 0 else t-520, t-230, t-120, t+10); hit = track([(t-120,0),(t+10,1),(e+170,1),(e+430,0)], ms)
        out.append({f'foot_{n}': (s*0.15*lift, -1.3*lift-2.8*hit, 2.8*lift+0.35*hit, -45*lift+25*hit), 'bank': -9*s*(lift+hit*0.5), 'hips': (0, 0.3*lift-0.9*hit, 0.3*lift-0.1*hit), 'pitch': -26*lift+8*hit,
            'neck': 8*lift-6*hit, 'head_roll': 22*s*lift, 'gape': 22*hit, 'flap': 46*lift-10*hit, 'wrap': -0.4*lift+0.25*hit, 'tail': 16*lift, 'up': 1.1*bump(ms, t-420, t-190, t-120, t)})
    return add(*out)
b.play('serres', talons)
def hoot(ms, a):  # elle se gonfle, penche la tête d'un côté puis de l'autre, et hulule
    t, e = a['active'][0]; end = a['end']; puff = bump(ms, 100, t-500, t-200, t-20); cry = bump(ms, t-120, t, e+700, e+1100); ring = wave(ms, 110)*cry
    return dict(up=0.9*puff-0.15*cry, hips=(0, 0.2*puff, -0.45*cry), pitch=-10*puff+8*cry, chest=-12*puff+10*cry+1.5*ring, neck=14*puff-8*cry, head=-26*puff+6*cry, head_roll=75*bump(ms,200,500,620,860)-75*bump(ms,700,960,1080,1340)+4*ring,
        gape=8*puff+52*cry+3*ring, flap=42*puff-20*cry, wrap=0.45*puff-0.35*cry, tail=20*puff)
b.play('hululement', hoot)
def throw(ms, a):  # la cape se ferme un peu, puis s'ouvre en lançant les plumes
    out = []
    for v in a['shoots']['volleys']:
        t = v['at']; load = bump(ms, t-520, t-250, t-140, t); fling = bump(ms, t-140, t, t+120, t+420)
        out.append(dict(wrap=0.9*load-0.45*fling, flap=26*load+8*fling, hips=(0, 0.4*load-0.45*fling, 0.25*load), pitch=-9*load+9*fling, neck=8*load-8*fling, head=-10*load+6*fling, gape=18*load+34*fling, up=0.4*load))
    return add(*out)
b.play('plumes', throw)
def dive(ms, a):  # elle s'envole, puis fond serres en avant
    t0, lock, t1 = a['flight']['from'], a['flight']['lock'], a['flight']['to']; end = a['end']
    down = bump(ms, 0, t0*0.75, t0*0.85, t0+60); air = bump(ms, t0, t0+260, t1-60, t1+40); land = track([(t1-40,0),(t1+60,1),(t1+450,0.85),(end,0)], ms)
    rise = clamp((ms-t0)/(0.45*(lock-t0))); fall = clamp((ms-lock)/(t1-lock)); z = 6.0*(1-(1-rise)**2)*(1-fall**2.4) if t0 < ms < t1 else 0
    aim = track([(lock-100,0),(lock+220,1),(t1+60,1),(t1+350,0)], ms); beat = wave(ms, 480)*air*(1-aim)
    return dict(up=z+0.35*beat, hips=(0, 0.25*down-0.3*aim, -0.5*down-0.6*land), pitch=8*down+18*air*(1-aim)-28*aim+6*land, chest=6*down, neck=-10*down+8*land, head=8*down+20*aim, head_roll=10*wave(ms,900)*air*(1-aim),
        flap=40*beat+14*air*(1-aim)+44*aim*(1-land)-16*land-14*down, wrap=0.35*down-0.3*air*(1-aim)-0.2*aim+0.3*land, gape=30*aim+10*land, tail=25*aim-10*land,
        foot_L=(0.25*aim, -2.2*aim*(1-land), 1.0*air*(1-aim)+0.7*aim*(1-land), -35*aim*(1-land)), foot_R=(-0.25*aim, -2.2*aim*(1-land), 1.0*air*(1-aim)+0.7*aim*(1-land), -35*aim*(1-land)))
b.play('pique', dive)
b.finish(('head', 'foot_L', 'wing_L3'))
