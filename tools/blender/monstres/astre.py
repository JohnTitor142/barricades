# La Bête céleste : un cerf de nuit, haut sur pattes, des étoiles dans le pelage, un croissant de lune pour bois, une queue de comète.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

NIGHT, DUSK, MOON = mat('nuit', (52,42,92)), mat('soir', (96,74,150)), mat('lune', (236,226,250))
STAR, CORE, HOOF, EYE = mat('etoile', (240,220,255), 3), mat('coeur', (204,96,255), 2.6), mat('sabot', (170,110,240), 1.2), mat('oeil', (255,244,190), 4)

BODY = [(0,1.75,2.75), (0,0.7,2.7), (0,-0.6,2.8), (0,-1.35,3.2)]
NECK = [(0,-1.35,3.2), (0,-1.95,4.0), (0,-2.25,4.8)]
TAIL = [(0,1.75,2.85), (0,2.6,3.2), (0,3.6,3.3), (0,4.7,3.1), (0,5.8,3.2)]
follow(['hips','spine','chest'])
flesh('corps', [[((0,1.7,2.7),(0.62,0.75,0.68)), ((0,0.6,2.75),(0.52,0.8,0.55)), ((0,-0.7,2.8),(0.68,0.85,0.85))]], NIGHT, 0.09, 1300, DUSK)
follow(['chest','neck1','neck2']); flesh('cou', [[((0,-1.1,3.1),(0.55,0.5,0.6)), ((0,-1.85,3.95),(0.36,0.4,0.5)), ((0,-2.2,4.7),(0.28,0.32,0.36))]], NIGHT, 0.08, 520, DUSK)
rng = __import__('random').Random(4)
for i in range(26):  # les étoiles du pelage
    y = rng.uniform(-1.1, 2.1); a = rng.uniform(-0.3, 2.0)*(1 if i%2 else -1); w = 0.6 if y > 0.2 else 0.68; follow(['hips' if y > 0.9 else 'spine' if y > -0.3 else 'chest']); ball((math.sin(a)*w, y, 2.76+math.cos(a)*0.62), 0.05+0.05*(i%3 == 0), STAR)
follow(['chest']); flesh('astre', [[((0,-1.42,2.75),(0.3,0.25,0.36))]], CORE, 0.06, 160, rough=0)
for k in range(8): a = k*math.pi/4; v = V((math.sin(a),0,math.cos(a))); spike(V((0,-1.5,2.75))+v*0.32, V((0,-1.6,2.75))+v*(0.78 if k%2 == 0 else 0.55), 0.09, MOON, 4)
for i in range(9):  # crinière de lumière, du front au garrot
    t = i/8; p = curve(NECK, t); follow(['neck2' if t > 0.55 else 'neck1' if t > 0.1 else 'chest']); spike(p+V((0,0.25,0.1)), p+V((0.16*(1 if i%2 else -1),1.25+0.25*(i%2),0.35-0.3*t)), 0.26, MOON if i%2 else CORE, 5, (0,0.1,0.35), 5, 0.4, (0,0.4,1))
for i in range(4):  # queue de comète
    follow([f'tail{i+1}']); a, c = V(TAIL[i]), V(TAIL[i+1])
    for k in range(5): o = V((0.34*math.cos(k*1.26+i),0,0.34*math.sin(k*1.26+i)))*(1.1-0.16*i); spike(a+o*0.5, c+o*1.9+V((0,0.7,0)), 0.24-0.03*i, (CORE, MOON, DUSK)[(k+i)%3], 5, o*0.3, 5, 0.6)

LEGS = {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    for q, L in (('hand', [P(0.42,-0.95,2.5), P(0.46,-0.8,1.35), P(0.46,-1.05,0.5), P(0.46,-1.3,0.08)]), ('foot', [P(0.42,1.75,2.5), P(0.5,1.5,1.55), P(0.5,2.15,0.8), P(0.5,1.85,0.08)])):
        LEGS[f'{q}_{n}'] = L; follow([f'{q}_{n}1', f'{q}_{n}2', f'{q}_{n}']); flesh('patte', [[(L[0],(0.36,0.42,0.5)), (L[1],0.2), (L[2],0.13), (V(L[3])+V((0,0,0.18)),0.13)]], NIGHT, 0.07, 420, DUSK, rough=0.01)
        follow([f'{q}_{n}']); e = V(L[3]); layer('sabots'); spike(e+V((0,0.1,0.42)), e+V((0,-0.22,-0.06)), 0.27, HOOF, 6, steps=3)
        for a in (-1, 0, 1): spike(e+V((0,0.05,0.4)), e+V((a*0.4,0.5,0.75)), 0.1, STAR, 4)
        layer('sabots_casse'); spike(e+V((0,0.08,0.35)), e+V((0,-0.12,0.0)), 0.18, DUSK, 5, steps=2); layer()

H = at(NECK[-1], 12)
with place(H):
    follow(['head']); flesh('tete', [[((0,0.0,0.05),(0.3,0.36,0.33)), ((0,-0.55,0.0),(0.23,0.4,0.22)), ((0,-1.05,-0.06),(0.17,0.24,0.15))]], NIGHT, 0.05, 520, DUSK, rough=0.01)
    spike((0,-0.35,0.24), (0,-0.62,0.75), 0.1, STAR, 4)
    for s in (-1, 1):
        ball((s*0.22,-0.42,0.12), 0.1, EYE); spike((s*0.2,0.1,0.2), (s*0.75,0.3,0.3), 0.13, DUSK, 5, (0,0,0.12), thin=0.5)
        layer('bois')  # un croissant, et les éclats qu'il retient
        w = [(s*0.16,-0.02,0.3), (s*0.75,0.1,0.55), (s*1.35,0.12,1.15), (s*1.5,0.05,1.95), (s*1.1,-0.05,2.65), (s*0.65,-0.1,2.95)]; tube('croissant', w, [0.11,0.2,0.25,0.22,0.14,0.03], MOON, CORE, 0.3, 0, 7)
        for (x, z), (dx, dz) in (((0.8,0.75),(0.05,0.65)), ((1.3,1.25),(-0.45,0.4)), ((1.5,1.7),(0.55,0.35)), ((1.35,0.95),(0.6,-0.05))): spike((s*x,0.1,z), (s*(x+dx),0.05,z+dz), 0.11, MOON, 5)
        for x, z, r in ((0.55,1.45,0.15), (0.85,2.0,0.12), (0.3,2.1,0.11)): spike((s*x,0,z-r*1.6), (s*x,0,z+r*1.6), r, CORE, 4); spike((s*x,0,z), (s*x,0,z-r*2), r, CORE, 4)
        layer('bois_casse'); spike((s*0.16,-0.02,0.3), (s*0.8,0.12,0.6), 0.15, MOON, 5, steps=2); layer()
    follow(['jaw']); flesh('machoire', [[((0,-0.35,-0.2),(0.16,0.25,0.09)), ((0,-0.85,-0.22),(0.12,0.22,0.07))]], DUSK, 0.05, 120, rough=0)

b = Beast('astre', BODY, NECK, (H@V((0,0,0)), H@V((0,-1.25,0))), (H@V((0,-0.1,-0.15)), H@V((0,-1.0,-0.25))), TAIL, LEGS, low=1.35, walk_ms=1100, lift=0.75, topple=22)
b.basics(idle=lambda ms: add({'heave': (5, ms/480), 'head_roll': 5*wave(ms,3000)}, {'hand_L': (0,-0.12*bump(ms,1500,1800,1900,2200),0.55*bump(ms,1500,1800,1900,2200),20*bump(ms,1500,1800,1900,2200))}), walk=lambda ms: {'neck': 6, 'chest': 3*wave(ms,550), 'heave': (6, ms/180)}, slump={'neck_yaw': 18}, dead={'neck': -10, 'neck_yaw': 30})
def antlers(ms, a):  # la tête descend au sol d'un côté, et fauche vers l'autre ; puis l'inverse
    out = []
    for i, (t, e) in enumerate(a['active']):
        s = 1 if i == 0 else -1; last = i == 1; arm = bump(ms, t-520, t-190, t-60, t+20); cut = track([(t-60,0),(e,1),(e+(300 if last else 80),1),(e+(900 if last else 260),0)], ms); k = track([(t-60,1),(e,-1)], ms)
        out.append(dict(neck=-24*arm-82*cut, head=30*arm+44*cut, neck_yaw=s*(44*arm+40*k*cut), head_roll=s*(-30*arm-34*k*cut), hips=(0,0.4*arm-0.7*cut,-0.2*arm-0.45*cut), chest=4*arm+14*cut, twist=s*(12*arm+14*k*cut), tail=14*cut))
    return add(*out, b.keep(0.5*sum(o['chest'] for o in out)/14))
b.play('bois', antlers)
b.slam('sabots', up=2.0, forth=0.5, rear=34, stuck=420, extra=lambda ms, a: {'tail': 10*bump(ms,300,800,1100,1300)})
b.charge('comete', stoop=52, gallop=1.5, beat=330, extra=lambda ms, a: {'heave': (4, ms/60), 'head': 26*bump(ms,300,900,2000,2500)})
b.leap('eclipse', height=6.5, crouch=0.6, tuck=1.1, nose=30, extra=lambda ms, a: {'root': 360*clamp((ms-900)/1300) if ms < 2650 else 0, 'tail': 20*bump(ms,700,1000,2500,2800)})
b.breath('rayon', yaw=36, turn=18, dip=52, side=-1, gape=26, extra=lambda ms, a: {'neck': 20*bump(ms,200,900,1200,1500)})
b.spit('constellation', sky=True, back=8, throw=10, gape=18, extra=lambda ms, a: add({'pitch': -12*bump(ms,200,900,3000,3700), 'neck': 10*bump(ms,200,900,3000,3700)}, b.both('hand', 0.05, -0.3*bump(ms,200,900,3000,3500), (1.1+0.2*wave(ms,600))*bump(ms,200,900,3000,3500), 30*bump(ms,200,900,3000,3500))))
b.finish(('head','hand_L','tail4'))
