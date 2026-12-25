# Le Scorpion d'obsidienne : bas et large, huit pattes, deux pinces énormes, la queue dressée au-dessus de la tête.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SHELL, EDGE, BELLY = mat('carapace', (74,60,104)), mat('arete', (38,30,54)), mat('ventre', (150,120,110))
STING, EYE, LEG = mat('dard', (236,196,58), 1.2), mat('oeil', (255,216,70), 4), mat('patte', (104,82,128))

BODY = [(0,2.0,1.15), (0,0.9,1.25), (0,-0.4,1.3), (0,-1.5,1.2)]
TAIL = [(0,2.0,1.2), (0,3.3,1.7), (0,3.9,3.0), (0,3.3,4.2), (0,1.9,4.7), (0,0.6,4.4)]
LEGS, ARMS = {}, {}

follow(['hips','spine','chest'])
flesh('tronc', [[((0,2.0,1.15),(0.8,0.7,0.45)), ((0,0.9,1.25),(1.15,0.8,0.58)), ((0,-0.4,1.3),(1.2,0.8,0.6)), ((0,-1.3,1.2),(0.95,0.7,0.48))]], SHELL, 0.1, 1100, BELLY)
for i in range(7):  # plaques du dos qui se chevauchent
    y = 2.0-0.55*i; w = 1.05+0.22*math.sin(math.pi*i/6); names = ['hips'] if y > 0.9 else ['spine'] if y > -0.4 else ['chest']; follow(names)
    with place(at((0,y,1.42), -14)): flesh('plaque', [[((-w*0.55,0,0.12),(0.5,0.36,0.26)), ((0,0,0.3),(0.6,0.4,0.24)), ((w*0.55,0,0.12),(0.5,0.36,0.26))]], EDGE if i%2 else SHELL, 0.08, 200, rough=0.01)
    for s in (-1,1): spike((s*w*0.9,y,1.45), (s*(w+0.45),y+0.25,1.75), 0.16, EDGE, 5)
# --- queue : segments ronds et arêtes ; tout le bout part quand elle est tranchée
for i in range(5):
    if i == 2: layer('queue')
    a, b = V(TAIL[i]), V(TAIL[i+1]); follow([f'tail{i+1}']); r = 0.52-0.05*i
    for k in (0.12, 0.6): c = a.lerp(b, k); flesh('anneau', [[(c, r*(1 if k < 0.5 else 0.9))]], SHELL if k < 0.5 else EDGE, 0.08, 150, rough=0.01)
    n = (b-a).normalized(); up = V((0, n.z, -n.y)); spike(a.lerp(b,0.4)-up*r*0.7, a.lerp(b,0.6)-up*(r+0.4), 0.15, EDGE, 5)
follow(['tail5']); e = V(TAIL[-1]); flesh('ampoule', [[(e, (0.46,0.55,0.44))]], STING, 0.07, 200, rough=0.01); spike(e+V((0,-0.3,-0.05)), e+V((0,-1.35,-1.05)), 0.26, STING, 7, (0,-0.35,0.3), 7)
layer('queue_casse'); follow(['tail2']); spike(TAIL[2], V(TAIL[2])+V((0,0.05,0.35)), 0.34, BELLY, 6, steps=2)
layer()

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    for i, (y, reach) in enumerate(((-0.95,-1.5), (-0.25,-0.55), (0.5,0.7), (1.25,2.0))):
        q = LEGS[f'leg{i+1}_{n}'] = [P(0.95,y,1.2), P(2.0,y+reach*0.35,2.0), P(2.75,y+reach*0.8,1.0), P(3.05,y+reach,0.05)]
        follow([f'leg{i+1}_{n}1', f'leg{i+1}_{n}2', f'leg{i+1}_{n}']); tube('patte', [q[0], q[1]], [0.24,0.17], LEG, EDGE, 0.35, 0.08, 7); tube('tibia', [q[1], q[2]], [0.19,0.12], LEG, EDGE, 0.35, 0.08, 7); spike(q[2], q[3], 0.15, EDGE, 6)
        spike(q[1], V(q[1])+V((0,0,0.4)), 0.12, EDGE, 5)
    a = ARMS[f'claw_{n}'] = [P(0.75,-1.35,1.25), P(1.95,-1.7,1.55), P(1.9,-2.9,1.3), P(1.35,-4.1,1.2)]
    follow(['chest', f'claw_{n}1', f'claw_{n}2']); tube('bras', a[:3], [0.3,0.32,0.26], LEG, EDGE, 0.4, 0.09, 8)
    layer('pinces'); follow([f'claw_{n}'])
    flesh('main', [[(V(a[2])+V((0,-0.2,0)),(0.36,0.4,0.32)), (V(a[2])+V((s*-0.05,-0.75,0.05)),(0.55,0.62,0.46))]], SHELL, 0.08, 380, rough=0.01)
    spike(V(a[2])+V((s*0.25,-0.9,0)), V(a[3])+V((s*-0.05,-0.55,0)), 0.32, EDGE, 6, (s*0.42,0,0.05), 7, 0.8); spike(V(a[2])+V((s*-0.35,-0.8,0)), V(a[3])+V((s*-0.15,-0.35,0)), 0.26, SHELL, 6, (s*-0.4,0.05,0.05), 7, 0.8)
    for k in range(3): spike(V(a[2])+V((s*0.4,-0.5-0.35*k,0.2)), V(a[2])+V((s*0.8,-0.7-0.35*k,0.45)), 0.12, EDGE, 4)
    layer('pinces_casse'); flesh('moignon', [[(V(a[2])+V((0,-0.2,0)),(0.34,0.38,0.3)), (V(a[2])+V((s*-0.05,-0.6,0)),(0.42,0.36,0.36))]], SHELL, 0.08, 200, rough=0.06); spike(V(a[2])+V((s*0.2,-0.7,0)), V(a[2])+V((s*0.45,-1.25,0.1)), 0.24, EDGE, 5, steps=2)
    layer()

H = at((0,-1.6,1.2)); follow(['head'])
with place(H):
    flesh('tete', [[((0,0,0),(0.62,0.5,0.36)), ((0,-0.45,-0.02),(0.45,0.4,0.28))]], SHELL, 0.06, 320, rough=0.01)
    for s in (-1,1):
        ball((s*0.24,-0.62,0.25), 0.13, EYE); ball((s*0.5,-0.42,0.2), 0.08, EYE); spike((s*0.2,-0.3,0.3), (s*0.45,0.1,0.75), 0.13, EDGE, 5)
        follow(['jaw']); spike((s*0.22,-0.7,-0.1), (s*0.08,-1.2,-0.2), 0.14, STING, 5, (s*0.2,0,0)); follow(['head'])

b = Beast('scorpion', BODY, (), (H@V((0,0.1,0)), H@V((0,-0.9,0))), (H@V((0,-0.5,-0.1)), H@V((0,-1.2,-0.2))), TAIL, LEGS, ARMS, low=0.75, walk_ms=900, lift=0.55, topple=5,
    gait={f'leg{i+1}_{n}': (0.5*((i + (n == 'R')) % 2)) for i in range(4) for n in 'LR'})
b.basics(idle=lambda ms: add(b.both('claw', 0.12*wave(ms,1500), 0, 0.12*wave(ms,1500,0.2)), {'heave': (3, ms/480)}), slump=add(b.both('claw', 0.5, -0.2, -0.75), {'tail': 0, 'tails': [-10, 25, 40, 30, 20]}), walk=lambda ms: b.both('claw', 0, 0, 0.1*wave(ms,450)))
b.swipe('pinces', 'claw', wide=1.7, up=0.7, forth=1.7, lean=20)
def sting(ms, a):  # la queue se replie en arrière, puis passe au-dessus de la tête et se plante devant
    t, e = a['active'][0]; back = bump(ms, 150, t-350, t-130, t); hit = track([(t-130,0),(t,1),(e+350,1),(a['end'],0)], ms)
    return add(dict(tail=-60*back, tails=[82*hit, -4*hit, -14*hit, -20*hit, 18*hit], hips=(0,0.4*back-1.1*hit,0.15*back-0.25*hit), pitch=-5*back+7*hit, neck_yaw=0, gape=20*hit), b.both('claw', 0.9*hit+0.3*back, 0.4*hit, 0.6*back), b.keep(1.1*hit))
b.play('dard', sting)
b.spin('toupie', who='claw', wide=0.9)
b.dig('galerie', depth=5.5, extra=lambda ms, a: b.both('claw', 0, -0.3, 0.8*bump(ms, 200, 500, 2900, 3500)))
b.charge('ruee', stoop=6, gallop=0.7, beat=260, extra=lambda ms, a: b.both('claw', 0.5*bump(ms, 200, 800, 2100, 2500), -0.4*bump(ms, 200, 800, 2100, 2500), 0.4*bump(ms, 200, 800, 2100, 2500)))
b.finish(('claw_L','claw_R','tail5','head'))
