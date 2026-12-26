# La Méduse des abysses : une ombrelle qui flotte à hauteur d'homme, un regard, et des filaments jusqu'au sol.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

VEIL, RIM, DEEP = mat('ombrelle', (116,196,222)), mat('bord', (232,132,206)), mat('dessous', (58,64,130))
GLOW, EYE, PUPIL, ARM, TIP = mat('lueur', (255,170,240), 3), mat('oeil', (255,236,150), 2.5), mat('pupille', (40,20,60)), mat('filament', (170,150,232)), mat('pointe_fil', (255,222,84), 2)

BODY = [(0,0.9,2.6), (0,0.3,2.9), (0,-0.2,3.2), (0,-0.5,3.6)]
follow(['hips','spine','chest'])
flesh('coeur', [[((0,0.4,2.5),(0.75,0.75,0.6)), ((0,0,3.1),(1.0,1.0,0.6))]], DEEP, 0.1, 500); ball((0,-0.35,2.55), 0.42, GLOW)
follow(['head'])
flesh('ombrelle', [[((0,0,3.75),(2.05,2.05,0.95))], [((0,0,4.3),(1.45,1.45,0.75))]], VEIL, 0.12, 900, DEEP, under=-0.35)
for k in range(12):  # nervures et bord
    a = k*math.pi/6; o = V((math.sin(a),-math.cos(a),0)); x = V((o.y,-o.x,0))
    tube('nervure', [o*0.3+V((0,0,5.0)), o*1.35+V((0,0,4.72)), o*2.0+V((0,0,3.95))], [0.06,0.12,0.09], RIM, RIM, 0.3, 0, 5)
layer('ombrelle')
for k in range(16):
    a = k*math.pi/8; o = V((math.sin(a),-math.cos(a),0)); spike(o*1.85+V((0,0,3.65)), o*2.3+V((0,0,2.75+0.25*(k%2))), 0.42, RIM if k%2 else VEIL, 5, o*0.25, 4, 0.3, (o.y,-o.x,0))
for k in range(9): a = k*2.4; r = 0.5+0.12*k; ball((r*math.sin(a),-r*math.cos(a),5.02-0.09*r*r), 0.15, GLOW)
layer('ombrelle_casse')
for k in range(0,16,3): a = k*math.pi/8; o = V((math.sin(a),-math.cos(a),0)); spike(o*1.8+V((0,0,3.6)), o*2.0+V((0,0,3.2)), 0.35, DEEP, 4, steps=2, thin=0.3, wide=(o.y,-o.x,0))
layer()
with place(at((0,-1.85,3.75), 12)):  # un seul grand œil sous le bord
    flesh('orbite', [[((0,0.12,0),(0.72,0.4,0.55))]], DEEP, 0.07, 240, rough=0); flesh('globe', [[((0,-0.12,0),(0.52,0.36,0.42))]], EYE, 0.06, 260, rough=0); flesh('pupille', [[((0,-0.42,0),(0.13,0.1,0.33))]], PUPIL, 0.04, 90, rough=0)
    for s in (-1,1): spike((s*0.15,-0.3,0.45), (s*0.95,0.05,0.4), 0.17, RIM, 5, (0,0,0.25))
follow(['jaw']); flesh('bouche', [[((0,-0.75,2.55),(0.4,0.35,0.3))]], RIM, 0.07, 160, rough=0.01)

CHAINS = {}
for k in range(8):  # filaments fins, qui ondulent seuls
    a = k*math.pi/4+0.2; o = V((math.sin(a),-math.cos(a),0)); n = f'fil{k}'; CHAINS[n] = [tuple(o*(1.25+0.12*j)+V((0,0,3.3-0.75*j))) for j in range(5)]
    follow([f'{n}_{j+1}' for j in range(4)]); tube('fil', CHAINS[n], [0.13,0.11,0.09,0.07,0.04], ARM, RIM, 0.35, 0.06, 6)
    ball(CHAINS[n][-1], 0.12, TIP)
ARMS = {}
for s, n in ((1,'L'),(-1,'R')):  # deux grands bras qui fouettent
    a = ARMS[f'whip_{n}'] = [(s*0.75,-0.6,2.9), (s*1.7,-1.0,2.0), (s*1.5,-2.0,1.0), (s*1.2,-3.6,0.9)]
    follow(['chest', f'whip_{n}1', f'whip_{n}2']); tube('bras', a[:3], [0.3,0.26,0.2], ARM, RIM, 0.35, 0.09, 8)
    layer('bras'); follow([f'whip_{n}']); tube('fouet', a[2:]+[], [0.2,0.12], ARM, TIP, 0.3, 0.1, 8); flesh('palme', [[(V(a[3])+V((0,0.05,0)),(0.34,0.55,0.14))]], RIM, 0.06, 160, rough=0)
    for i in range(6): t = i/5; p = V(a[2]).lerp(V(a[3]), t); spike(p, p+V((s*0.35*(1 if i%2 else -1),-0.15,-0.1)), 0.09, TIP, 4)
    layer('bras_casse'); spike(a[2], V(a[2])+V((0,-0.5,0.05)), 0.2, DEEP, 5, steps=2); layer()

b = Beast('meduse', BODY, (), ((0,-0.5,3.6), (0,-1.9,3.8)), ((0,-0.5,2.7), (0,-1.1,2.45)), (), {}, ARMS, chains=CHAINS, hover=0.9, low=1.5, walk_ms=1600, topple=16)
b.bows = dict.fromkeys(('fouet','chute'), dict(pitch=24, chest=24, hips=(0,0,-0.8)))
b.basics(idle=lambda ms: b.both('whip', 0.2*wave(ms,3000), 0.15*wave(ms,1500), 0.25*wave(ms,3000,0.3)), walk=lambda ms: b.both('whip', 0, 0.9+0.3*wave(ms,1600), -0.1), slump=b.both('whip', 0.5, 0.4, -0.6))
def lash(ms, a):  # les deux bras partent en arrière, puis fouettent devant en croisant
    t, e = a['active'][0]; back = bump(ms, 200, t-260, t-60, t+40); cut = track([(t-60,0),(e,1),(e+350,0.9),(a['end'],0)], ms)
    return add(dict(tilt=-16*back+20*cut, up=0.5*back-0.5*cut, forth=0.4*back-0.9*cut, sway=8*back, gape=20*cut), b.both('whip', 1.7*back-1.5*cut, 1.5*back-1.3*cut, 1.7*back-0.35*cut, 0, 40*back-40*cut))
b.play('fouet', lash)
b.stomp('decharge', rise=0.6, extra=lambda ms, a: b.both('whip', 0.9*bump(ms,300,900,2100,2800), 0.6*bump(ms,300,900,2100,2800), 0.5*bump(ms,300,900,2100,2800)))
b.leap('chute', height=5.0, nose=0, extra=lambda ms, a: {'chains': {f'fil{k}': (0,0,0) for k in range(8)}, 'sway': 6*bump(ms,700,900,2600,2700)})
b.spit('bulles', back=0, throw=0, gape=50, extra=lambda ms, a: {'tilt': sum(-14*bump(ms,v['at']-330,v['at']-90,v['at']-60,v['at'])+12*bump(ms,v['at']-60,v['at'],v['at']+40,v['at']+240) for v in a['shoots']['volleys'])})
b.spit('orage', sky=True, extra=lambda ms, a: add(b.both('whip', 0.8*bump(ms,200,800,2600,3300), 1.2*bump(ms,200,800,2600,3300), 2.6*bump(ms,200,800,2600,3300)), {'up': 0.8*bump(ms,200,800,2600,3300), 'root': 0}))
b.finish(('head','whip_L','whip_R'))
