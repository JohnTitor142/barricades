# Le Long des marées : un dragon-fleuve qui ondule au ras du sol, bois de cerf, crinière d'écume, moustaches d'or.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SKIN, DARK, BELLY = mat('ecailles', (36,150,142)), mat('dos', (22,82,108)), mat('ventre', (236,194,100))
MANE, HORN, PEARL, MOUTH, EYE = mat('criniere', (246,240,224)), mat('bois', (214,156,84)), mat('perle', (150,240,255), 3), mat('gueule', (160,36,42)), mat('oeil', (255,214,70), 4)

BODY = [(0.35,1.9,1.45), (0.25,0.7,1.35), (-0.15,-0.6,1.5), (0,-1.7,2.0)]
NECK = [(0,-1.7,2.0), (0.05,-2.5,2.75), (0,-3.1,3.35)]
TAIL = [(0.35,1.9,1.45), (1.1,3.1,1.25), (1.7,4.4,1.1), (1.3,5.7,1.25), (0.1,6.6,1.5), (-1.1,7.6,1.4), (-1.3,8.9,1.6), (-0.6,10.0,2.2)]
SPINE = NECK[::-1][:-1] + BODY[::-1] + TAIL[1:]  # une seule courbe, de la nuque au bout de la queue
FAT = [0.44, 0.5, 0.62, 0.72, 0.76, 0.76, 0.72, 0.66, 0.6, 0.5, 0.4, 0.28, 0.12]
CUT = 9  # la queue se tranche ici
NAMES = ['neck2','neck1','chest','spine','hips'] + [f'tail{i+1}' for i in range(7)]
def part(a, b):  # le tube et sa crête, d'un point à l'autre de la courbe
    pts, fat, names = SPINE[a:b+1], FAT[a:b+1], NAMES[a:b]
    follow(names); tube('corps', pts, fat, SKIN, BELLY, 0.36, 0.11, 11, 1.08, DARK)
    n = round(length(pts)/0.7)
    for i in range(n):
        t = (i+0.5)/n; p, d, x, z = frame(pts, t); r = curve(fat, t); h = 0.7*(0.5+r)*(1.15 if i%2 else 0.8); follow([names[min(len(names)-1, int(t*len(names)))]])
        spike(p+z*r*0.85, p+z*(r*1.05+h*0.75)+d*h*1.15, h*0.5, MANE, 5, z*0.22*h, 4, 0.35, d)
part(0, CUT); layer('queue'); part(CUT, 12)
follow(['tail7']); p, d, x, z = frame(TAIL, 0.985)
for k in range(9): a = k/8*math.pi-math.pi/2; l = 2.0-0.9*abs(math.sin(a)); spike(p-d*0.2, p+d*l+z*math.sin(a)*1.5+x*0.25*(k%2-0.5), 0.3, MANE, 5, z*math.sin(a)*0.35, 5, 0.5, z)
layer('queue_casse'); follow(['tail4']); spike(SPINE[CUT], V(SPINE[CUT])+V((-0.45,0.4,0.05)), 0.42, MOUTH, 7, steps=2); layer()

LEGS = {}
for s, n in ((1,'L'),(-1,'R')):  # quatre petites pattes griffues
    P = lambda x,y,z: (s*x,y,z)
    for q, ox, oy, reach in (('hand',-0.05,-0.9,-1), ('foot',0.3,1.6,1)):
        L = LEGS[f'{q}_{n}'] = [V(P(0.55,oy,1.35))+V((ox,0,0)), V(P(1.45,oy+0.25,1.55))+V((ox,0,0)), V(P(1.65,oy-0.2,0.55))+V((ox,0,0)), V(P(1.7,oy-0.65,0.1))+V((ox,0,0))]
        follow([f'{q}_{n}1', f'{q}_{n}2', f'{q}_{n}']); flesh('patte', [[(L[0],0.42), (L[1],0.28), (L[2],0.19), (L[3],0.16)]], SKIN, 0.08, 320, rough=0.01)
        follow([f'{q}_{n}2']); spike(L[1], L[1]+V((s*0.45,0.55,0.35)), 0.2, MANE, 5, thin=0.5); follow([f'{q}_{n}'])
        for a in (-0.8, 0, 0.8): v = V((math.sin(a),-math.cos(a),0)); spike(L[3], L[3]+v*0.6-V((0,0,0.05)), 0.13, HORN, 5, v*0.1+V((0,0,0.2)))
follow(['chest']); c = V((0,-1.35,1.15)); ball(c, 0.42, PEARL)  # la perle, sous la gorge
for k in range(6): a = k*math.pi/3; v = V((math.cos(a),-0.3,math.sin(a))); spike(c+v*0.38, c+v*0.8, 0.13, HORN, 5)

H = at(NECK[-1], 10, 0, 0, 1.35)
with place(H):
    follow(['head']); flesh('crane', [[((0,0.05,0),(0.42,0.45,0.42)), ((0,-0.45,0.1),(0.5,0.42,0.38)), ((0,-0.95,0.0),(0.36,0.4,0.24)), ((0,-1.5,-0.03),(0.33,0.32,0.21))], [((0,-1.72,0.1),(0.3,0.2,0.22))]], SKIN, 0.055, 1000, rough=0.01)
    for i in range(4): spike((0,-1.35+0.32*i,0.14+0.09*i), (0,-1.0+0.32*i,0.42+0.12*i), 0.15, DARK, 5, thin=0.5, wide=(0,1,0))
    for s in (-1, 1):
        for i in range(5): spike((s*(0.33-0.01*i),-0.65-0.23*i,-0.13), (s*(0.34-0.01*i),-0.67-0.23*i,-0.34-(0.2 if i == 4 else 0)), 0.07, MANE, 4)
        ball((s*0.33,-0.8,0.22), 0.11, EYE); spike((s*0.12,-0.55,0.42), (s*0.42,-1.1,0.2), 0.13, DARK, 5, (0,0,0.12), thin=0.6)
        for k in range(8): a = -1.0+k*0.34; o = V((s*math.cos(a),0,math.sin(a))); l = 1.25+0.45*(k%2); spike(V((0,0.05,0))+o*0.34, V((0,l,0))+o*(0.95+0.2*(k%2)), 0.25, MANE, 5, o*0.3, 5, 0.5, (0,0,1))
        w = [(s*0.3,-1.65,0.0), (s*0.8,-1.9,0.05), (s*1.3,-1.3,0.2), (s*1.55,-0.4,-0.1), (s*2.1,0.5,0.25)]; tube('moustache', w, [0.08,0.08,0.07,0.055,0.025], BELLY, BELLY, 0.25, 0, 5)
        a, m, e = V((s*0.22,-0.1,0.38)), V((s*0.6,0.55,1.25)), V((s*0.85,1.55,1.75))
        layer('bois'); spike(a, e, 0.17, HORN, 6, (s*0.1,-0.1,0.35), 7); spike(m, m+V((s*0.55,-0.15,0.7)), 0.11, HORN); spike(m.lerp(e,0.45), m.lerp(e,0.45)+V((s*0.1,0.05,0.8)), 0.1, HORN); spike(a.lerp(m,0.45), a.lerp(m,0.45)+V((s*0.12,-0.5,0.45)), 0.09, HORN)
        layer('bois_casse'); spike(a, a.lerp(m,0.5), 0.17, HORN, 5, steps=2); layer()
    follow(['jaw'])
    with place(at((0,-0.2,-0.24), 14)):
        flesh('machoire', [[((0,0.05,0),(0.36,0.3,0.2)), ((0,-0.7,-0.04),(0.3,0.35,0.14)), ((0,-1.3,0),(0.25,0.24,0.13))]], BELLY, 0.055, 380, rough=0.01); flesh('langue', [[((0,-0.1,0.1),(0.25,0.3,0.1)), ((0,-1.1,0.14),(0.14,0.2,0.06))]], MOUTH, 0.05, 150, rough=0)
        for x in (-0.18, 0, 0.18): spike((x,-1.2,-0.1), (x*1.8,-1.05,-0.95-0.25*(x == 0)), 0.13, MANE, 5, (0,-0.3,0), 5)

b = Beast('long', BODY, NECK, (H@V((0,0,0)), H@V((0,-1.7,0))), (H@V((0,-0.2,-0.24)), H@V((0,-1.5,-0.5))), TAIL, LEGS, hover=0.35, low=0.75, walk_ms=1500, lift=0.25, topple=7)
swim = lambda ms, period, k=1: {'wave': (13*k, 2*math.pi*ms/period), 'heave': (6*k, 2*math.pi*ms/period+1.1)}
paddle = lambda ms, period: {n: (0, 0.28*wave(ms, period, i*0.25), 0.2+0.12*wave(ms, period, i*0.25+0.25)) for i, n in enumerate(LEGS)}
b.basics(idle=lambda ms: add(swim(ms,3000), paddle(ms,3000)), walk=lambda ms: add(swim(ms,1500,1.5), {'yaw': 7*wave(ms,1500,0.2)}), stride=0.5, slump={'tails': [0,0,-3,-3,-2,0,0], 'wave': (12,1.0), 'neck': 10, 'neck_yaw': 20}, dead={'wave': (8,1.0), 'neck_yaw': 25, 'roll': -8})
b.bite('gueule', reach=2.6, low=0.5, dip=24, side=20, gape=58, extra=lambda ms, a: add(swim(ms,1750), {'heave': (6*bump(ms,300,900,1000,1200), 2)}))
def coil(ms, a):  # il se love, puis se détend d'un tour complet
    t, e = a['active'][0]; wind = bump(ms, 100, t-420, t-240, t-60); go = clamp((ms-(t-260))/(e+260-(t-260))); go = go*go*(3-2*go); flat = bump(ms, t-60, t, e+500, a['end'])
    return add(dict(root=-40*wind+(360*go if ms < e+260 else 0), up=0.9*wind-0.3*flat, tail_yaw=150*wind+70*flat, neck=18*wind-22*flat, neck_yaw=-30*wind+34*flat, chest=-10*wind+4*flat, gape=24*flat), swim(ms,1750,0.5), paddle(ms,600))
b.play('anneau', coil)
b.sweep_tail('fouet', coil=120, lash=130, low=8, extra=lambda ms, a: {'twist': 20*bump(ms,300,800,1100,1500), 'heave': (5, ms/300)})
b.breath('jet', yaw=40, turn=16, dip=34, gape=52, extra=lambda ms, a: add(swim(ms,1250,0.7), {'neck': 26*bump(ms,200,900,1200,1400)}))
b.charge('traverse', stoop=34, gallop=0.5, beat=420, gape=40, extra=lambda ms, a: add(swim(ms,500,1.3*bump(ms,700,1150,2100,2700)), {'up': 0.7*bump(ms,500,1000,2000,2500), 'tail': -22*bump(ms,900,1200,2300,2700), 'yaw': 10*wave(ms,500)*bump(ms,900,1200,2100,2500), 'curl': 20*bump(ms,200,900,1000,1200)}))
b.spit('deluge', sky=True, extra=lambda ms, a: add(swim(ms,1300,0.8), {'up': 1.6*bump(ms,200,1000,3000,3700), 'pitch': -20*bump(ms,200,1000,3000,3700), 'root': 0}))
b.finish(('head','tail7','tail4'))
