# Le Griffon d'orage : aigle devant, lion derrière, grandes ailes de plumes.
# python tools/blender/monstres/griffon.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

FUR, DARK, CREAM = mat('pelage', (178,120,62)), mat('brun', (96,60,38)), mat('creme', (236,222,192))
BEAK, CLAW, EYE, MOUTH, PLUME, TIP = mat('bec', (236,164,52)), mat('griffe', (52,44,44)), mat('oeil', (150,225,255), 4), mat('gueule', (130,40,44)), mat('plume', (214,190,150)), mat('pointe_plume', (70,56,60))

BODY = [(0,1.7,2.45), (0,0.7,2.5), (0,-0.5,2.6), (0,-1.5,2.9)]
NECK = [(0,-1.5,2.9), (0,-2.0,3.6), (0,-2.4,4.25)]
TAIL = [(0,1.7,2.5), (0,2.6,2.3), (0,3.5,2.0), (0,4.4,2.0), (0,5.2,2.4)]
HEAD = at(NECK[-1], 8, 0, 0, 1.15)
LEGS, WINGS = {}, {}

follow(['hips','spine','chest'])
flesh('tronc', [[((0,1.7,2.45),(0.62,0.7,0.68)), ((0,0.7,2.45),(0.6,0.8,0.66)), ((0,-0.5,2.6),(0.78,0.9,0.85)), ((0,-1.4,2.85),(0.72,0.7,0.82))]], FUR, 0.1, 1700, CREAM)
follow(['chest','neck1','neck2'])
flesh('cou', [[((0,-1.3,2.9),(0.72,0.7,0.8)), ((0,-1.95,3.5),(0.52,0.55,0.6)), ((0,-2.35,4.2),0.42)]], CREAM, 0.09, 700)
for i in range(26):  # collerette de plumes : dressée autour du cou
    t = 0.05 + 0.85*(i//2)/13; p, d, x, z = frame(NECK, t); r = 0.66-0.26*t; a = (i*2.4) % (2*math.pi); o = x*math.cos(a)+z*math.sin(a)
    spike(p+o*r*0.8, p+o*(r+0.32)-d*0.75, 0.25, CREAM if i%3 else PLUME, 5, o*0.1, 4, 0.35, x*-math.sin(a)+z*math.cos(a))
follow(['hips','tail1','tail2','tail3','tail4'])
tube('queue', TAIL, [0.26,0.17,0.13,0.12,0.12], FUR, FUR, 0.4, 0.05, 8)
follow(['tail4'])
for k in range(7): a = k*0.9; spike(TAIL[-1], V(TAIL[-1])+V((0.35*math.cos(a),0.85,0.35*math.sin(a)+0.25)), 0.2, DARK, 5)

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    LEGS[f'hand_{n}'] = [P(0.62,-1.1,2.5), P(0.8,-0.75,1.45), P(0.82,-1.15,0.5), P(0.82,-1.75,0.12)]
    LEGS[f'foot_{n}'] = [P(0.5,1.5,2.4), P(0.78,0.95,1.35), P(0.8,1.75,0.62), P(0.8,1.1,0.12)]
    h, f = LEGS[f'hand_{n}'], LEGS[f'foot_{n}']
    follow(['chest', f'hand_{n}1', f'hand_{n}2']); flesh('bras', [[(h[0],0.48),(h[1],0.3)],[(h[1],0.27),(h[2],0.17)]], CREAM, 0.08, 520)
    follow([f'hand_{n}'])
    for dx in (-0.32,0,0.32): spike(h[2], (h[3][0]+s*dx, h[3][1]-0.15*(dx==0), 0.05), 0.15, BEAK, 5, (0,0,0.25)); spike((h[3][0]+s*dx*0.9, h[3][1]+0.1, 0.16), (h[3][0]+s*dx*1.15, h[3][1]-0.5, 0.0), 0.11, CLAW, 5, (0,0,0.2))
    spike(h[2], (h[2][0], h[2][1]+0.6, 0.05), 0.12, CLAW, 5, (0,0,0.2))
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('cuisse', [[(f[0],(0.42,0.62,0.6)),(f[1],0.36)],[(f[1],0.3),(f[2],0.17)]], FUR, 0.08, 520)
    follow([f'foot_{n}']); flesh('pied', [[(f[2],0.17),((f[3][0],f[3][1]+0.1,0.16),(0.26,0.3,0.15))]], FUR, 0.07, 200)
    for dx in (-0.17,0,0.17): spike((f[3][0]+dx, f[3][1]-0.05, 0.14), (f[3][0]+dx, f[3][1]-0.4, 0.02), 0.07, CLAW, 4, (0,0,0.1))
    # --- aile : grande ouverte ; des rémiges raides, plus longues vers le bout
    w = WINGS[f'wing_{n}'] = [P(0.5,-0.9,3.3), P(2.0,-0.7,4.1), P(3.6,-1.2,4.3), P(5.2,-0.6,4.2)]
    names = [f'wing_{n}{i}' for i in (1,2,3)]
    follow(['chest', *names]); flesh('aile', [[(w[0],0.32),(w[1],0.22),(w[2],0.17),(w[3],0.08)]], FUR, 0.08, 420)
    for lay, rags in (('ailes', False), ('ailes_casse', True)):
        layer(lay)
        for i in range(17):
            t = i/16; seg = min(2, int(t*3)); follow([names[seg]]); p = curve(w, t); long = (1.5+1.5*t)*(1 if not rags else (0.35,0.9,0.5,0.25,0.7)[i%5]); d = V((s*(0.05+0.85*max(0,t-0.35)**1.3), 1, -0.05)).normalized()
            if rags and i%4 == 1: continue
            spike(p+V((0,-0.05,0)), p+d*long, 0.24, PLUME, 5, (0,0,0.12), 4, 0.16, (1,0,0)); spike(p+d*long*0.7, p+d*long*1.12, 0.17, TIP, 5, (0,0,0), 3, 0.18, (1,0,0))
            if not rags: spike(p+V((0,-0.12,0.07)), p+d*long*0.5+V((0,0,0.1)), 0.24, FUR, 5, (0,0,0.08), 4, 0.16, (1,0,0))
    layer()

follow(['head'])
with place(HEAD):
    flesh('crane', [[((0,0.1,0.1),(0.42,0.45,0.42)), ((0,-0.45,0.12),(0.4,0.42,0.36))]], CREAM, 0.055, 520, rough=0.01)
    layer('cornes')
    spike((0,-0.55,0.16), (0,-1.55,-0.35), 0.36, BEAK, 7, (0,-0.35,0.42), 8, 0.8, (1,0,0))
    layer('cornes_casse'); spike((0,-0.55,0.16), (0.06,-1.12,0.12), 0.36, BEAK, 7, (0,-0.1,0.16), 3, 0.8, (1,0,0))
    layer()
    for s in (-1,1):
        ball((s*0.32,-0.55,0.24), 0.09, EYE); spike((s*0.26,-0.75,0.36), (s*0.5,0.15,0.62), 0.13, DARK, 5, thin=0.5)
        spike((s*0.25,0.05,0.42), (s*0.42,0.75,1.0), 0.17, PLUME, 5, (0,-0.1,0.15), 5, 0.5); spike((s*0.3,0.15,0.25), (s*0.6,0.85,0.55), 0.15, DARK, 5, thin=0.5)
    follow(['jaw']); spike((0,-0.4,-0.16), (0,-1.1,-0.3), 0.24, BEAK, 6, (0,-0.1,-0.08), 5, 0.6, (1,0,0)); spike((0,-0.35,-0.06), (0,-0.95,-0.14), 0.14, MOUTH, 5, thin=0.5)

b = Beast('griffon', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-1.5,-0.2))), (HEAD@V((0,-0.3,-0.12)), HEAD@V((0,-1.1,-0.3))), TAIL, LEGS, wings=WINGS, low=1.35, walk_ms=1150)
b.basics()
b.bite('bec', reach=1.1, low=0.45, dip=62, side=14)
b.slam('serres', 'hand', up=2.6, forth=1.4, rear=34, extra=lambda ms, a: {'open': 0.8*bump(ms, 200, 700, 1300, 2000), 'flap': 34*bump(ms, 200, 700, 1100, 1300)})
b.gust('bourrasque')
b.leap('plongeon', height=6.5, wings=True, nose=34)
b.spit('eclairs', extra=lambda ms, a: {'open': 0.7*bump(ms, 200, 800, 2200, 3300), 'flap': 26*bump(ms, 200, 800, 2200, 3300)})
b.finish(('head', 'hand_L'))
