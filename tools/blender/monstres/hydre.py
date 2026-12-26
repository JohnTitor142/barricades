# L'Hydre : un corps de crapaud-dragon bleu profond, trois longs cous à gorge jaune, trois gueules, une queue courte.
# python tools/blender/monstres/hydre.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SKIN, DARK, GULA = mat('ecaille', (36,82,176)), mat('dos', (22,40,104)), mat('gorge', (250,200,50))
FIN, TOOTH, EYE = mat('nageoire', (64,196,214)), mat('croc', (240,234,214)), mat('oeil', (255,214,40), 3)
MOUTH, CLAW, FLESH = mat('gueule', (190,48,84)), mat('griffe', (20,24,52)), mat('chair', (168,54,70))

BODY = [(0,1.5,1.7), (0,0.7,1.95), (0,-0.25,2.2), (0,-1.0,2.45)]
NECK = [(0,-0.95,2.5), (0,-1.75,3.7), (0,-1.35,5.0), (0,-2.1,5.9)]
SIDE = [(0.7,-0.85,2.35), (2.05,-1.35,3.15), (2.9,-1.45,4.25), (3.25,-2.4,4.55)]
TAIL = [(0,1.5,1.7), (0,2.5,1.45), (0,3.3,1.1), (0,4.0,1.0), (0,4.6,1.15)]

follow(['hips','spine','chest'])
flesh('tronc', [[((0,1.6,1.65),(0.95,0.8,0.8)), ((0,0.6,1.85),(1.45,1.0,1.1)), ((0,-0.4,2.1),(1.4,0.9,1.1)), ((0,-1.0,2.3),(1.0,0.7,0.9))]], SKIN, 0.11, 1600, GULA, under=-0.45)
for i in range(7):  # la crête du dos
    y = -0.8+0.42*i; follow(['chest'] if y < -0.2 else ['spine'] if y < 0.8 else ['hips']); z = track([(-0.8,3.1),(0.6,2.9),(1.8,2.3)], y)
    spike((0,y,z-0.25), (0,y+0.55,z+0.65-0.06*i), 0.3, FIN, 4, thin=0.25, wide=(0,1,0))
    for s in (-1,1): spike((s*0.75,y,z-0.45), (s*1.15,y+0.3,z-0.12), 0.22, DARK, 4, thin=0.5)
follow(['hips','tail1','tail2','tail3','tail4'])
tube('queue', TAIL, [0.75,0.52,0.34,0.22,0.1], SKIN, GULA, 0.42, 0.12, 10, 0.9, DARK)
follow(['tail3','tail4'])
for dz, l in ((0.75,0.9),(-0.45,0.55),(0.3,1.15)): spike((0,4.0,1.05), (0,4.0+l,1.05+dz), 0.36, FIN, 4, thin=0.14, wide=(0,0,1))

LEGS = {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: V((s*x,y,z))
    LEGS[f'hand_{n}'] = [P(1.0,-0.55,2.0), P(2.05,-0.45,1.25), P(1.9,-1.15,0.45), P(1.95,-1.5,0.16)]
    LEGS[f'foot_{n}'] = [P(0.95,1.2,1.75), P(2.0,0.75,1.2), P(1.85,1.55,0.45), P(1.9,1.2,0.16)]
    for name, own in ((f'hand_{n}','chest'), (f'foot_{n}','hips')):
        q = LEGS[name]; follow([own, f'{name}1', f'{name}2']); flesh('patte', [[(q[0],0.65),(q[1],0.4)],[(q[1],0.4),(q[2],0.3)]], SKIN, 0.09, 420)
        spike(q[1], q[1]+V((s*0.45,0.2,0.3)), 0.2, FIN, 4, thin=0.3, wide=(0,0,1))
        follow([name]); flesh('pied', [[(q[2],0.29), (q[3]+V((0,0.05,0.04)),(0.45,0.45,0.19))]], SKIN, 0.07, 160)
        for a in (-40,0,40):
            o = V((math.sin(math.radians(a))+s*0.1, -math.cos(math.radians(a)), 0)); spike(q[3]+o*0.3, q[3]+o*0.85+V((0,0,-0.12)), 0.13, CLAW, 5, (0,0,0.18))

def head(sfx, M, big):
    follow([f'head{sfx}'])
    with place(M):
        flesh('crane', [[((0,0.0,0.05),(0.45,0.46,0.4)), ((0,-0.55,0.08),(0.42,0.45,0.3)), ((0,-1.2,0.0),(0.27,0.34,0.2))]], SKIN, 0.05, 420, rough=0.01)
        for s in (-1,1):
            flesh('arcade', [[((s*0.33,-0.45,0.3),(0.17,0.3,0.12))]], DARK, 0.05, 60, rough=0)
            ball((s*0.38,-0.6,0.2), 0.13, EYE); spike((s*0.1,-1.45,0.12), (s*0.14,-1.35,0.32), 0.09, DARK, 4)
            for k in range(4): y = -0.5-0.3*k; spike((s*(0.34-0.04*k),y,-0.1), (s*(0.38-0.05*k),y-0.06,-0.5 if k == 3 else -0.38), 0.07, TOOTH, 4)
            spike((s*0.35,0.1,0.0), (s*0.95,0.75,0.15), 0.26, FIN, 4, thin=0.16, wide=(0,0,1))  # ouïes
            if not big: spike((s*0.25,-0.05,0.35), (s*0.45,0.8,0.85), 0.15, TOOTH, 5, (0,0,0.18))
        follow([f'jaw{sfx}'])
        flesh('mandibule', [[((0,-0.1,-0.28),(0.32,0.35,0.17)), ((0,-0.75,-0.36),(0.26,0.45,0.14)), ((0,-1.2,-0.32),(0.17,0.2,0.1))]], GULA, 0.05, 220, rough=0.01)
        spike((0,-0.2,-0.18), (0,-1.15,-0.2), 0.2, MOUTH, 5, thin=0.35, wide=(1,0,0))
        for s in (-1,1):
            for y, h in ((-1.15,0.34), (-0.75,0.22)): spike((s*0.17,y,-0.32), (s*0.2,y,-0.32+h), 0.065, TOOTH, 4)

follow(['chest','neck1','neck2','neck3'])
tube('cou', NECK, [0.72,0.45,0.4,0.36], SKIN, GULA, 0.42, 0.14, 11, 1.0, DARK)
M = at(NECK[-1], 8, 0, 0, 1.4); head('', M, True)
follow(['head']); layer('crete')
with place(M):  # la grande crête de la tête du milieu : une voile jaune à baleines
    for k, (a, h) in enumerate(((-75,1.2), (-42,1.55), (0,1.9), (42,1.55), (75,1.2))):
        o = V((math.sin(math.radians(a)), 0.55, math.cos(math.radians(a)))).normalized(); base = V((math.sin(math.radians(a))*0.3, -0.05, 0.25))
        spike(base, base+o*h, 0.36, GULA, 4, (0,-0.1,0.1), 5, 0.2, (math.cos(math.radians(a)),0,-math.sin(math.radians(a))))
        spike(base+V((0,-0.08,0.02)), base+o*(h+0.3), 0.09, DARK, 4)
layer('crete_casse')
with place(M):
    for a in (-55,0,55):
        base = V((math.sin(math.radians(a))*0.3, -0.05, 0.3)); spike(base, base+V((math.sin(math.radians(a))*0.3,0.3,0.35)), 0.2, GULA, 4, steps=2, thin=0.3)
layer()
HEADS = {}
for sfx, s in (('b',1), ('c',-1)):
    pts = [V((s*x,y,z)) for x,y,z in SIDE]; H = at(pts[-1], 10, s*16, 0, 1.2)
    follow(['chest', f'neck1{sfx}']); tube('racine', pts[:2], [0.6,0.4], SKIN, GULA, 0.42, 0.14, 10, 1.0, DARK)
    layer('cous')
    follow([f'neck1{sfx}',f'neck2{sfx}',f'neck3{sfx}']); tube('cou', pts[1:], [0.39,0.33,0.3], SKIN, GULA, 0.42, 0.14, 10, 1.0, DARK)
    for i in range(4): t = 0.12+0.24*i; p, d, x, z = frame(pts[1:], t); spike(p+z*0.25, p+z*0.75+d*0.3, 0.2, FIN, 4, thin=0.22, wide=d)
    head(sfx, H, False)
    layer('cous_casse'); follow([f'neck1{sfx}']); p = pts[1]; d = (pts[2]-pts[1]).normalized()
    flesh('moignon', [[(p,0.36), (p+d*0.22,0.3)]], FLESH, 0.06, 120, rough=0.05); ball(p+d*0.45, 0.13, TOOTH)
    layer()
    HEADS[sfx] = (pts, (H@V((0,0,0)), H@V((0,-1.45,0))), (H@V((0,-0.05,-0.22)), H@V((0,-1.2,-0.34))))

b = Beast('hydre', BODY, NECK, (M@V((0,0,0)), M@V((0,-1.45,0))), (M@V((0,-0.05,-0.22)), M@V((0,-1.2,-0.34))), TAIL, LEGS, heads=HEADS, low=0.95, walk_ms=1700, lift=0.55, topple=8)
ALL = ('', 'b', 'c')
def per(k, f):
    """Le même réglage pour les trois cous, décalé : f(rang, signe) avec 0 = milieu."""
    return {k+s: f(i, (0, 1, -1)[i]) for i, s in enumerate(ALL)}
def sinuous(ms, T, k=1.0):  # les trois cous vivent chacun leur vie
    return {**per('neck_yaw', lambda i, s: k*(13*wave(ms,T,0.33*i)+4*s)), **per('curl', lambda i, s: 9*k*wave(ms,T,0.33*i+0.25)), **per('head_yaw', lambda i, s: -10*k*wave(ms,T,0.33*i+0.1)),
        **per('gape', lambda i, s: 4+14*max(0, wave(ms,T,0.33*i+0.6))), **per('neck', lambda i, s: 7*k*wave(ms,T,0.33*i+0.15))}
b.basics(idle=lambda ms: sinuous(ms, 3000), walk=lambda ms: sinuous(ms, 1700, 0.7),
    # un réglage suffixé remplace le commun au lieu de s'y ajouter : pour les têtes de côté, on écrit la valeur entière
    slump={'neck': -26, 'neckb': -46, 'neckc': -46, 'head': 4, 'headb': 16, 'headc': 16, 'neck_yaw': 8, 'neck_yawb': 40, 'neck_yawc': -40},
    dead={'neck_yaw': 6, 'neck_yawb': 16, 'neck_yawc': -16, 'head_rollb': 40, 'head_rollc': -40, 'neckb': -12, 'neckc': -46, 'neck_yawc': 30})

def triple(ms, a):  # droite, gauche, milieu : une tête se cabre haut, puis se plante devant ; les autres attendent leur tour
    poses = []; end = a['end']
    for (t, e), sfx, side in zip(a['active'], ('c','b',''), (-1,1,0)):
        keys = [(0,0),(max(120, t-620),-1.0),(t-130,-1.15),(t+10,1.0),(e+200,1.0),(e+750,0),(end,0)]; k = track(keys, ms); o, c = max(0,k), max(0,-k)
        poses.append({f'neck{sfx}': 34*c-62*o, f'curl{sfx}': 22*c-12*o, f'head{sfx}': -20*c+34*o, f'neck_yaw{sfx}': -38*side*o+16*side*c, f'gape{sfx}': track([(0,4),(max(100,t-450),6),(t-170,50),(t,52),(e,4),(end,4)], ms),
            'hips': (0, 0.2*c-0.55*o, -0.2*o), 'pitch': -3*c+5*o, 'chest': -6*c+7*o, 'twist': 10*side*o, 'tail': 10*o})
    out = add(*poses)
    for sfx in ALL:
        for k in ('neck','curl','head','neck_yaw','gape'): out.setdefault(k+sfx, 0)
    return out
b.play('triple', triple)
def reap(ms, a):  # les trois cous s'écartent d'un côté, puis fauchent ensemble à ras du sol jusqu'à l'autre
    t, e = a['active'][0]; end = a['end']
    arm = track([(0,0),(t-450,1),(t-110,1.1),(t,0.7),(e,0),(end,0)], ms); cut = track([(t-110,0),(e+40,1),(e+500,0.95),(end,0)], ms); low = track([(0,0),(t-500,-0.25),(t-60,1),(e+600,0.9),(end,0)], ms); up = max(0,-low)*4; dn = max(0,low)
    return dict(hips=(0.25*arm-0.3*cut, 0, -0.55*dn), pitch=9*dn-6*up, chest=10*dn, twist=22*arm-24*cut, roll=-5*arm+5*cut, tail=14*dn, tail_yaw=44*arm-50*cut,
        **per('neck', lambda i, s: -58*dn+18*up), **per('curl', lambda i, s: -14*dn+10*up), **per('neck_yaw', lambda i, s: 72*arm-78*cut-14*s*(arm+cut)), **per('head_yaw', lambda i, s: 26*arm-30*cut),
        **per('head', lambda i, s: 4*dn-12*up), **per('gape', lambda i, s: 14*arm+34*cut), foot_L=(0.3*dn,0,0), foot_R=(-0.3*dn,0,0), hand_L=(0.45*dn,0,0), hand_R=(-0.45*dn,0,0))
b.play('fauchage', reap)
def stamp(ms, a):  # il se cabre de tout l'avant, les trois gueules au ciel, et s'abat à plat ventre
    t = a['active'][0][0]; end = a['end']
    k = track([(0,0),(250,-0.25),(t-380,1),(t-140,1.1),(t,-1),(t+500,-0.9),(t+900,0),(end,0)], ms); u, d = max(0,k), max(0,-k)
    return dict(hips=(0, 0.55*u, 0.5*u-0.85*d), pitch=-24*u+3*d, chest=-12*u+6*d, tail=-4*u+18*d, **per('neck', lambda i, s: 20*u-34*d), **per('neck_yaw', lambda i, s: 24*s*u+40*s*d), **per('head', lambda i, s: -34*u+14*d),
        **per('gape', lambda i, s: 40*u+22*d), hand_L=(0.5*d, -0.5*u, 2.3*u), hand_R=(-0.5*d, -0.5*u, 2.3*u), foot_L=(0.4*d,0,0), foot_R=(-0.4*d,0,0))
b.play('pietine', stamp)
def volley(ms, a):  # les trois gorges se gonflent, les cous s'ouvrent en éventail et crachent ensemble
    end = a['end']; keys, jaw = [(0,0.0)], [(0,4)]
    for v in a['shoots']['volleys']: t = v['at']; keys += [(t-380,-1.0),(t-120,-1.1),(t,1.0),(t+200,0.9)]; jaw += [(t-400,8),(t-40,52),(t+160,40),(t+300,8)]
    k = track(keys+[(keys[-1][0]+600,0),(end,0)], ms); o, c = max(0,k), max(0,-k); fan = bump(ms, 200, 800, a['shoots']['volleys'][-1]['at']+200, end-300)
    return dict(hips=(0, 0.35*c-0.35*o, -0.2*o), pitch=-5*c+4*o, chest=-12*c+8*o, tail=16*o, tail_yaw=16*wave(ms,900)*fan, **per('neck', lambda i, s: 26*c-30*o), **per('curl', lambda i, s: 24*c-10*o),
        **per('neck_yaw', lambda i, s: 20*s*fan), **per('head_yaw', lambda i, s: -4*s*fan), **per('head', lambda i, s: -10*c+4*o), **per('gape', lambda i, s: track(jaw+[(end,4)], ms)))
b.play('crachat', volley)
def flood(ms, a):  # les trois têtes au ciel, qui tournent en gargouillant
    end = a['end']; vs = [v['at'] for v in a['shoots']['volleys']]; up = track([(0,0),(vs[0]-200,1),(vs[-1]+200,1),(vs[-1]+800,0),(end,0)], ms); pulse = sum(bump(ms, t-200, t, t+40, t+260) for t in vs)
    return dict(hips=(0, 0.45*up, -0.3*up), pitch=-10*up, chest=-12*up, tail=20*up, **per('neck', lambda i, s: 30*up-8*pulse), **per('curl', lambda i, s: -8*up), **per('neck_yaw', lambda i, s: 12*s*up+20*wave(ms,1100,0.33*i)*up),
        **per('head', lambda i, s: -74*up+22*pulse), **per('gape', lambda i, s: 36*up+16*pulse), hand_L=(0.3*up,0,0), hand_R=(-0.3*up,0,0))
b.play('deluge', flood)
b.finish(('head','headb','headc','neck3'))
