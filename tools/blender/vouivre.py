# La Vouivre de cendre : modèle, squelette et animations. Au repos elle est COUCHÉE sur l'horizontale, tête à hauteur d'homme : c'est quand elle se
# dresse qu'elle prévient. Les temps des coups sont ceux de shared/src/content/bosses.ts.
# Usage : python tools/blender/vouivre.py client/src/maquette3d/assets/vouivre.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

SKIN, DARK, BELLY = mat('peau', (104,104,120)), mat('dos', (62,60,74)), mat('ventre', (186,160,128))
WING, HORN, EMBER, MOUTH = mat('membrane', (158,58,40)), mat('corne', (228,210,170)), mat('braise', (255,140,40), 4), mat('gueule', (120,26,24))

BODY, NECKS, TAILS = ['hips','spine','chest'], [f'neck{i}' for i in range(1, 5)], [f'tail{i}' for i in range(1, 6)]

# --- tronc : poitrail profond, taille fine, hanches puissantes
follow(BODY)
flesh('tronc', [
    [((0,1.9,2.75),(0.72,0.8,0.7)), ((0,0.9,2.85),(0.85,0.9,0.85)), ((0,-0.3,3.1),(1.05,1,1.2)), ((0,-1.3,3.35),(0.95,0.9,1.1)), ((0,-2.0,3.75),(0.65,0.6,0.7))],
    [((0.75,-0.9,3.9),(0.6,0.8,0.55))], [((-0.75,-0.9,3.9),(0.6,0.8,0.55))], [((0,-1.6,2.75),(0.5,0.6,0.6))]], SKIN, 0.11, 2600, BELLY)

# --- cou en S et queue, plus de la moitié de la longueur
NECK = [(0,-1.5,3.6), (0,-2.4,4.3), (0,-3.0,5.2), (0,-3.7,5.75), (0,-4.4,5.7)]
follow(['chest'] + NECKS)
tube('cou', NECK, [0.82, 0.66, 0.54, 0.5, 0.48], SKIN, BELLY, 0.36, 0.1, dark=DARK)
TAIL = [(0,1.6,2.8), (0,2.9,2.5), (0,4.6,1.85), (0,6.6,1.3), (0,8.6,1.2), (0,10.5,1.6)]  # droite au repos : ce sont les os qui la courbent
FAT = [0.92, 0.84, 0.72, 0.58, 0.46, 0.32]
follow(['hips'] + TAILS)
CUT = 6.6  # là où la queue se tranche : au début de tail4
cut(tube('queue', TAIL, FAT, SKIN, BELLY, 0.42, 0.12, dark=DARK), lambda p: p.y > CUT, 'queue')
layer('queue_casse'); follow(['tail3'])  # le moignon : la chair, et l'os qui dépasse
p, d, x, z = frame(TAIL, 0.6); spike(p-d*0.35, p+d*0.3, 0.72, MOUTH, 9); spike(p-d*0.3, p+d*0.62, 0.2, HORN, 6)
layer('queue'); follow(['tail4'])
spike(p+d*0.4, p-d*0.05, 0.62, MOUTH, 9)
follow(['tail5'])
# hallebarde au bout de la queue : des lames des deux côtés, c'est elle qui fauche
for s in (-1, 1):
    for t, l, r in ((1.0,2.5,0.56), (0.92,1.75,0.42), (0.84,1.15,0.32)):
        p, d, x, z = frame(TAIL, t-0.005); spike(p, p + x*s*l*0.85 + d*l*0.75, r, HORN, 6, d*-0.3 + x*s*0.3, 6, 0.3, d)
p, d, x, z = frame(TAIL, 0.99); spike(p, p+d*2.1, 0.36, HORN, 6, thin=0.5, wide=x)
layer()

# --- crête : grandes plaques du cou au bout de la queue
def crest(pts, radii, n, size, t0=0.0, t1=1.0):
    for i in range(n):
        t = t0 + (t1-t0)*(i+0.5)/n; p, d, x, z = frame(pts, t); h = curve(size, t); r = curve(radii, t)
        layer('queue' if pts is TAIL and p.y > CUT else 'corps')
        back = d if pts is TAIL or pts is BACK else -d
        spike(p + z*r*0.8, p + z*(r+h) + back*h*0.75, h*0.5, DARK, 6, back*-0.12*h, 4, 0.35, d)
BACK = [(0,-1.5,4.25), (0,-0.6,4.35), (0,0.6,3.8), (0,1.7,3.45)]
follow(NECKS); crest(NECK, [0.7, 0.55, 0.5, 0.48], 6, [0.8, 0.6, 0.45, 0.35], 0.12, 0.92)
follow(BODY); crest(BACK, [0.05, 0.05], 4, [0.95, 1.05, 0.95, 0.8])
follow(TAILS); crest(TAIL, FAT, 11, [0.9, 0.8, 0.65, 0.5, 0.35], 0.06, 0.84); layer()

# --- pattes arrière puissantes, sur les doigts
for s, n in ((1, 'L'), (-1, 'R')):
    follow(['hips', f'thigh_{n}', f'shin_{n}', f'meta_{n}', f'toe_{n}'])
    flesh('cuisse', [[((s*0.7,1.35,2.85),(0.6,0.9,0.85)), ((s*1.2,0.85,2.15),(0.55,0.72,0.75)), ((s*1.4,0.35,1.55),0.42)],
        [((s*1.4,0.35,1.55),0.42), ((s*1.45,1.1,1.15),(0.32,0.42,0.36)), ((s*1.45,1.75,0.85),0.24)],
        [((s*1.45,1.75,0.85),0.24), ((s*1.45,1.35,0.4),0.21), ((s*1.45,0.95,0.22),(0.34,0.36,0.2))]], SKIN, 0.09, 1300)
    follow([f'toe_{n}'])
    for dx in (-0.36, 0, 0.36):
        flesh('doigt', [[((s*1.45+dx*0.5,0.9,0.2),0.18), ((s*1.45+dx,0.35,0.15),0.13)]], SKIN, 0.07, 90, rough=0)
        spike((s*1.45+dx,0.4,0.18), (s*1.45+dx*1.3,-0.3,0.02), 0.14, HORN, bend=(0,0,0.18))
    follow([f'thigh_{n}', f'meta_{n}']); spike((s*1.4,0.1,1.6), (s*1.6,-0.65,2.0), 0.2, DARK); spike((s*1.45,1.85,0.85), (s*1.5,2.5,1.1), 0.15, HORN)

# --- ailes : bras, poignet griffu, quatre doigts et leurs membranes
WINGS = {}
for s, n in ((1, 'L'), (-1, 'R')):
    P = lambda x, y, z: V((s*x, y, z))
    shoulder = P(0.85,-1.0,4.0)
    elbow, wrist = P(2.6,0.1,4.7), P(3.0,-1.75,0.7)  # il marche sur ses poignets, les doigts pointent vers l'arrière
    tips = [P(3.7,4.6,4.9), P(3.4,4.3,3.9), P(3.0,3.8,3.0), P(2.4,3.2,2.4)]; arch = V((s*0.75,0.1,1.1)); flank = [elbow, P(1.7,0.9,4.0), P(0.8,2.2,3.0)]
    ARM = [f'upperarm_{n}', f'forearm_{n}']; follow(['chest'] + ARM)
    flesh('bras', [[(shoulder,0.55), (shoulder.lerp(elbow,0.5)+V((0,0,0.1)),0.42), (elbow,0.3)], [(elbow,0.32), (elbow.lerp(wrist,0.4),(0.32,0.36,0.32)), (wrist,0.24)]], SKIN, 0.09, 900)
    fingers = []
    for i, tip in enumerate(tips):
        mid = wrist.lerp(tip, 0.45) + arch*(1-0.15*i); f = [wrist, mid, tip]; fingers.append(f)
        follow([f'finger{i}a_{n}', f'finger{i}b_{n}'])
        flesh('os', [[(wrist,0.17), (mid,0.12), (tip,0.07)]], DARK, 0.06, 260, rough=0)
        spike(curve(f,0.97), tip+(tip-mid).normalized()*0.45, 0.09, HORN)
    BONE = [[f'finger{i}a_{n}', f'finger{i}b_{n}'] for i in range(4)]; WINGS[n] = (shoulder, elbow, wrist, fingers)
    # la membrane intacte, puis en lambeaux
    for name, rags in (('ailes', [None]*4), ('ailes_casse', [[1,.5,.86,.3,.62,.22,.5,.34,.8,1], [1,.62,.3,.74,.4,.2,.66,.36,.7,1], [1,.7,.36,.55,.2,.6,.3,.82,.5,1], [1,.55,.75,.3,.5,.24,.66,.4,.85,1]])):
        layer(name)
        for i in range(3): follow(BONE[i], BONE[i+1]); web(fingers[i], fingers[i+1], WING, 0.17, V((s*-0.25,0,0)), torn=rags[i])
        follow(BONE[3], ARM + ['chest', 'hips']); web(fingers[-1], [wrist.lerp(elbow,0.02)] + flank, WING, 0.18, (0,0,-0.15), torn=rags[3])
    layer()
    follow([ARM[0]], [ARM[1]]); web([shoulder, shoulder.lerp(elbow,0.6), elbow], [shoulder, shoulder.lerp(wrist,0.5)+V((0,-0.15,0)), wrist], WING, 0.0, (0,0,0))
    follow(ARM); spike(elbow, elbow+P(0.35,0.75,0.55), 0.2, DARK)
    follow([f'hand_{n}'])
    for dx, dy in ((-0.3,-0.75), (0.1,-0.95), (0.5,-0.7)):  # griffes du poignet
        d = V((s*dx,dy,-0.65)); spike(wrist, wrist+d*1.05, 0.17, HORN, bend=(0,-0.1,0.25))

# --- tête : longue gueule, mâchoire ouverte, couronne de cornes (repère local : cou en 0, museau vers -Y)
GAPE, HEAD = 16, at(NECK[-1], 12, 0, 0, 1.18)
follow(['head'])
with place(HEAD):
    flesh('crane', [[((0,0.1,0.05),(0.52,0.5,0.46)), ((0,-0.55,0.12),(0.56,0.5,0.42)), ((0,-1.15,0.02),(0.4,0.45,0.29)), ((0,-1.8,-0.05),(0.31,0.35,0.21)), ((0,-2.05,-0.03),(0.3,0.24,0.23))],
        [((0.4,-0.35,-0.12),(0.24,0.4,0.3))], [((-0.4,-0.35,-0.12),(0.24,0.4,0.3))]], SKIN, 0.055, 1300, rough=0.01)
    follow(['jaw'])
    with place(at((0,-0.25,-0.3), GAPE)):
        flesh('machoire', [[((0,0.05,0),(0.42,0.32,0.22)), ((0,-0.8,-0.05),(0.35,0.4,0.16)), ((0,-1.65,0.0),(0.24,0.28,0.14))]], DARK, 0.05, 500, rough=0.01)
        flesh('langue', [[((0,-0.1,0.1),(0.3,0.3,0.12)), ((0,-1.35,0.13),(0.16,0.25,0.07))]], MOUTH, 0.05, 200, rough=0)
        for s in (-1, 1):
            for i in range(6): spike((s*(0.33-0.022*i),-0.5-0.22*i,0.05), (s*(0.35-0.022*i),-0.52-0.22*i,0.05+(0.42 if i == 5 else 0.22)), 0.07, HORN, 4)
            spike((s*0.2,-1.3,-0.12), (s*0.26,-1.2,-0.6), 0.1, DARK)
    follow(['head'])
    flesh('palais', [[((0,-0.3,-0.2),(0.36,0.3,0.1)), ((0,-1.7,-0.2),(0.2,0.3,0.06))]], MOUTH, 0.05, 200, rough=0)
    for s in (-1, 1):
        for i in range(7): spike((s*(0.37-0.02*i),-0.7-0.21*i,-0.14), (s*(0.38-0.02*i),-0.74-0.21*i,-0.42-(0.2 if i in (4,6) else 0)), 0.08, HORN, 4)
        layer('cornes')
        spike((s*0.36,-0.2,0.32), (s*0.95,1.5,1.0), 0.23, HORN, 7, (s*0.3,-0.1,-0.35), 9)
        spike((s*0.48,0.0,0.05), (s*1.05,1.05,0.1), 0.16, HORN, 6, (s*0.22,0,-0.15), 6)
        layer('cornes_casse')  # deux moignons inégaux
        spike((s*0.36,-0.2,0.32), (s*0.66,0.2+0.16*s,0.4), 0.23, HORN, 7, (s*0.05,0,-0.04), 3)
        spike((s*0.48,0.0,0.05), (s*0.68,0.25,0.02), 0.16, HORN, 6, steps=3)
        layer()
        spike((s*0.45,-0.1,-0.25), (s*0.8,0.6,-0.4), 0.13, HORN, 5)
        spike((s*0.3,-1.05,0.22), (s*0.52,-0.15,0.62), 0.17, DARK, 5)                      # arcade
        ball((s*0.42,-0.86,0.17), 0.105, EMBER); spike((s*0.17,-2.0,0.12), (s*0.22,-1.75,0.42), 0.09, DARK)
# --- braises : gorge fissurée
follow(NECKS)
for t in (0.18, 0.36, 0.54, 0.72):
    p, d, x, z = frame(NECK, t); r = curve([0.82,0.66,0.54,0.5,0.48], t)
    for s in (-1, 1): a = p + x*s*r*0.93 - z*r*0.42; spike(a - d*0.12, a + d*0.24 + z*0.2, 0.08, EMBER, 4)

# ---------------------------------------------------------------- squelette
def chain(names, pts, parent):
    return {n: (a, b, p) for n, a, b, p in zip(names, pts, pts[1:], [parent] + names)}
BONES = {'root': ((0,1.2,0), (0,1.2,0.5), None), 'hips': ((0,1.6,2.8), (0,0.6,2.9), 'root'), 'spine': ((0,0.6,2.9), (0,-0.5,3.2), 'hips'),
    'chest': ((0,-0.5,3.2), (0,-1.5,3.6), 'spine'), **chain(NECKS, NECK, 'chest'), **chain(TAILS, TAIL, 'hips')}
BONES['head'] = (HEAD @ V((0,0,0)), HEAD @ V((0,-2.1,0)), 'neck4')
JAW = HEAD @ at((0,-0.25,-0.3), GAPE); BONES['jaw'] = (JAW @ V((0,0,0)), JAW @ V((0,-1.75,0)), 'head')
IK = {}
for s, n in ((1, 'L'), (-1, 'R')):
    shoulder, elbow, wrist, fingers = WINGS[n]
    BONES |= chain([f'upperarm_{n}', f'forearm_{n}', f'hand_{n}'], [shoulder, elbow, wrist, wrist+V((0,-0.7,-0.4))], 'chest')
    for i, f in enumerate(fingers): BONES |= chain([f'finger{i}a_{n}', f'finger{i}b_{n}'], f, f'hand_{n}')
    BONES |= chain([f'thigh_{n}', f'shin_{n}', f'meta_{n}', f'toe_{n}'], [(s*0.7,1.35,2.75), (s*1.4,0.35,1.55), (s*1.45,1.75,0.85), (s*1.45,0.95,0.2), (s*1.45,0.2,0.1)], 'hips')
    for t, end, copy in ((f'ik_hand_{n}', f'forearm_{n}', f'hand_{n}'), (f'ik_foot_{n}', f'shin_{n}', f'meta_{n}')):
        IK[t] = (end, copy); BONES[t] = (*BONES[copy][:2], 'root')
rig = Rig(BONES, IK); rig.skin()

# ---------------------------------------------------------------- animations
# Inclinaisons ABSOLUES (degrés au-dessus de l'horizontale) pour le cou, la tête et la queue : on dit où ils pointent,
# quelle que soit la position du corps.
STAND = dict(root=0, hips=(0,0,0), pitch=0, yaw=0, roll=0, chest=0, neck=[8,-14,-27,-18], neck_yaw=0, head=-8, head_yaw=0, head_roll=0, gape=10,
    tail=[-3,-9,-8,-1,8], tail_yaw=0, whip=0, hand_L=(0,0,0), hand_R=(0,0,0), open=0, glide=0, flap=0, up=0, forth=0, tilt=0, foot_L=(0,0,0), foot_R=(0,0,0), heel_L=0, heel_R=0, veer_foot_L=0, veer_foot_R=0, veer_hand_L=0, veer_hand_R=0)  # veer : la patte pivote sur elle-même
LAG = [0.10, 0.17, 0.22, 0.25, 0.26]  # le bout de la queue plie plus que la base

CROUCH, FLAT = 0.6, 9  # au repos : de combien le corps descend, et de combien il s'aplatit (le modèle est construit poitrail relevé)
def low(z):
    """Hauteur des hanches voulue -> réelle : 0 devient ramassé, un corps dressé (0,4 et plus) ou couché (-1 et moins) ne change pas."""
    for (a, x), (b, y) in zip(((-9,-9),(-1.05,-1.05),(0,-CROUCH),(0.4,0.4)), ((-1.05,-1.05),(0,-CROUCH),(0.4,0.4),(9,9))):
        if z <= b: return x+(y-x)*(z-a)/(b-a)
MIRROR = False
SIDES = ('hand', 'foot', 'heel', 'veer_foot', 'veer_hand')
def mirrored(p):
    q = {**p, **{k: -p[k] for k in ('root', 'yaw', 'roll', 'neck_yaw', 'head_yaw', 'head_roll', 'tail_yaw', 'whip')}, 'hips': (-p['hips'][0], *p['hips'][1:])}
    for n in SIDES:
        for a, b in (('L', 'R'), ('R', 'L')): v = p[f'{n}_{b}']; q[f'{n}_{a}'] = (-v[0], *v[1:]) if hasattr(v, '__len__') else -v if n.startswith('veer') else v
    return q
def pose(**changes):
    p = {**STAND, **changes}
    if MIRROR: p = mirrored(p)
    p['hips'] = (*p['hips'][:2], low(p['hips'][2])); p['pitch'] += FLAT*max(0, min(1, 1+p['pitch']/12))
    rig.turn('root', p['tilt'], p['root']); rig.move('root', (0, p['forth'], p['up']));  # tilt : tout le corps pique du nez
    rig.move('hips', p['hips'])
    rig.turn('hips', p['pitch'], p['yaw'], p['roll']); rig.turn('spine', p['chest']*0.4, p['yaw']*-0.5); rig.turn('chest', p['chest']*0.6, p['yaw']*-0.5)
    bent = p['pitch'] + p['chest']
    for n, want in zip(NECKS, p['neck']):
        d = rig.slope(n) - want - bent; bent += d; rig.turn(n, d, p['neck_yaw']/4)
    rig.turn('head', -12 - p['head'] - bent, p['head_yaw'], p['head_roll']); rig.turn('jaw', p['gape'] - GAPE)
    bent = p['pitch']
    for i, (n, want) in enumerate(zip(TAILS, p['tail'])):
        d = want - rig.slope(n) - bent; bent += d; rig.turn(n, d, p['tail_yaw']*LAG[i] + p['whip']*math.sin(1.3*i))
    for n, s in (('L', 1), ('R', -1)):
        rig.move(f'ik_hand_{n}', V(p[f'hand_{n}'])); o = p['open']
        rig.turn(f'ik_hand_{n}', -25*o, -62*s*o + p[f'veer_hand_{n}'])                       # l'aile s'écarte du corps…
        g = p['glide']  # en vol : aile à plat, du premier doigt vers le côté au dernier vers l'arrière ; flap = battement
        for i, (fan, side) in enumerate(((38, 82), (8, 58), (-22, 34), (-52, 10))):               # …et les doigts en éventail
            rig.turn(f'finger{i}a_{n}', fan*o + (p['flap'] - (33, 28, 22, 19)[i])*g, -side*s*g); rig.turn(f'finger{i}b_{n}', (12-6*i)*o + p['flap']*0.4*g)
        rig.move(f'ik_foot_{n}', V(p[f'foot_{n}'])); rig.turn(f'ik_foot_{n}', p[f'heel_{n}'], p[f'veer_foot_{n}']); rig.turn(f'toe_{n}', -p[f'heel_{n}'])

wave = lambda ms, period, shift=0.0: math.sin(2*math.pi*(ms/period - shift))
REST = STAND['neck']

def retimed(f, pairs, flip=False):
    """La même animation à d'autres instants : [(nouveau, ancien)…]. flip : en miroir, gauche et droite échangées."""
    def g(ms):
        global MIRROR
        (a, x), (b, y) = next(((p, q) for p, q in zip(pairs, pairs[1:]) if ms <= q[0]), pairs[-2:])
        MIRROR = flip; f(x+(y-x)*min(1, (ms-a)/(b-a))); MIRROR = False
    return g
def idle(ms):
    b = wave(ms, 3000)
    pose(hips=(0,0,-0.08+0.07*b), chest=2*b, neck=[a+2*b for a in REST], neck_yaw=8*wave(ms,3000,0.2), head=STAND['head']-2*b, gape=11+4*wave(ms,1500), tail_yaw=26*wave(ms,3000,0.1), whip=5*wave(ms,3000,0.35))
rig.action('idle', 3000, idle, 4)

STRIDE, WALK = 0.95, 1500  # appui : le pied recule à vitesse constante, sinon il glisse sur le sol
def foot(ms, shift):
    u = (ms/WALK + shift) % 1
    if u < 0.5: return (0, STRIDE*(4*u-1), 0), 0
    k = (u-0.5)*2; e = k*k*(3-2*k); return (0, STRIDE*(1-2*e), 0.75*math.sin(math.pi*k)), 26*math.sin(math.pi*k)
def walk(ms):
    (hl, _), (hr, _), (fl, kl), (fr, kr) = foot(ms, 0), foot(ms, 0.5), foot(ms, 0.6), foot(ms, 0.1)
    s = wave(ms, WALK, 0.1)
    pose(hips=(0.12*s,0,-0.12+0.08*wave(ms, WALK/2)), yaw=5*s, roll=3*s, chest=2*wave(ms, WALK/2, 0.2), neck=[a-2+3*wave(ms, WALK/2, 0.1) for a in REST], neck_yaw=-9*s, head_yaw=4*s, gape=12,
        tail_yaw=-30*wave(ms, WALK, 0.2), whip=7*wave(ms, WALK, 0.45), hand_L=hl, hand_R=hr, foot_L=fl, foot_R=fr, heel_L=kl, heel_R=kr)
rig.action('walk', WALK, walk)

# Tourner sur place, d'un à-coup de 45° : chaque patte reste plantée pendant que le corps pivote, puis se soulève et va se reposer.
# Le jeu fait tourner le corps (pivotEase de shared/src/boss.ts, la même courbe) ; ici, les pattes compensent.
PIVOT, JERK = 45, 520
def ease(u): u = max(0, min(1, (u-0.1)/0.8)); return u*u*(3-2*u)
LIFTS = {'hand_L': (0.0,0.36), 'foot_R': (0.18,0.52), 'hand_R': (0.44,0.82), 'foot_L': (0.62,0.98)}  # à gauche : la patte de gauche ouvre le pas
def pivot(left):
    def f(ms):
        u = ms/JERK; e = ease(u); p = {}
        for n, (a, b) in LIFTS.items():
            side = n[-1] if left else {'L':'R','R':'L'}[n[-1]]; name = n[:-1]+side; home = V(BONES['ik_'+name][0]); home.z = 0
            turned = lambda deg: Quaternion((0,0,1), math.radians(deg if left else -deg)) @ home - home
            k = max(0, min(1, (u-a)/(b-a))); k = k*k*(3-2*k); before, after = turned(-PIVOT*e), turned(PIVOT*(1-e)); up = 4*k*(1-k)
            way = (-PIVOT*e)*(1-k) + PIVOT*(1-e)*k; p['veer_'+name] = way if left else -way
            o = before.lerp(after, k); p[name] = (o.x, o.y, (0.95 if 'hand' in n else 0.6)*up)
            if 'foot' in n: p['heel_'+side] = 24*up
        s = 1 if left else -1; m = math.sin(math.pi*u); early = math.sin(math.pi*min(1, u/0.7)); late = math.sin(math.pi*max(0, (u-0.3)/0.7))
        pose(**p, hips=(0.22*s*(late-early), 0.12*m, -0.08-0.26*m), roll=5*s*(early-late), pitch=-2*m, chest=4*m, yaw=5*s*(early-late), neck=[a-3*m for a in REST], neck_yaw=1.6*(1-m), gape=11+3*m)
    return f
rig.action('turn_L', JERK, pivot(True)); rig.action('turn_R', JERK, pivot(False))

# Cleave : la queue s'enroule sur sa gauche, il pivote, elle fait presque le tour et passe devant lui vers 1700 ms.
# Il finit de dos et met plus d'une seconde à se retourner : c'est la fenêtre de punition.
def cleave(ms):
    T = lambda *keys: track(keys, ms)
    spin = T((950,0),(1150,1),(1700,1),(1950,0)); steps = T((1000,0),(1200,1),(1750,1),(1850,0))
    hop = lambda shift: 0.4*max(0, wave(ms, 420, shift))*steps
    arm = T((0,0),(600,0.12),(950,0.15),(1250,1),(1700,1),(2050,0))
    pose(root=T((0,0),(650,-18),(1000,-20),(1800,0)), tail_yaw=T((0,0),(700,-88),(1000,-92),(1400,-82),(1800,38),(2000,52),(2400,30),(2900,0)),
        hips=T((0,(0,0,0)),(650,(0,0.1,-0.55)),(1000,(0,0.15,-0.62)),(1300,(0,0,-0.25)),(1800,(0,0,-0.5)),(2300,(0,0,-0.45)),(2900,(0,0,0))),
        roll=T((0,0),(700,-7),(1000,-8),(1350,9),(1800,4),(2200,0)), pitch=T((0,0),(700,-4),(1000,-5),(1400,2),(1900,0)),
        neck=T((0,REST),(700,[25,30,20,5]),(1000,[20,25,15,0]),(1400,[15,15,5,0]),(1800,[20,30,25,5]),(2500,[25,40,35,5]),(2900,REST)),
        neck_yaw=T((0,0),(700,30),(1000,32),(1300,50),(1800,20),(2100,-55),(2400,-48),(2900,0)), head=T((0,-12),(700,-8),(1800,-5),(2900,-12)), gape=T((0,10),(700,14),(1000,16),(1250,42),(1800,38),(2300,12)),
        tail=T((0,STAND['tail']),(700,[-14,-18,-14,-2,6]),(1000,[-14,-18,-14,-2,8]),(1400,[-14,-16,-10,-2,0]),(1850,[-14,-16,-10,-2,0]),(2400,[-16,-20,-14,-3,0]),(2900,STAND['tail'])),
        hand_L=(1.5*arm,1.3*arm,3.4*arm+hop(0)*(1-spin)), hand_R=(-1.5*arm,1.3*arm,3.4*arm+hop(0.5)*(1-spin)), open=T((0,0),(1000,0.05),(1250,0.85),(1700,0.85),(2050,0)),
        foot_L=(0,0,hop(0.5)), foot_R=(0,0,hop(0)))
SWEEP = [(0,0),(550,700),(930,1000),(970,1060),(1300,1800),(1700,2350),(2100,2900)]  # la frappe : 0,35 s
rig.action('cleave', 2100, retimed(cleave, SWEEP))
rig.action('lash', 1800, retimed(cleave, [(0,300),(400,700),(600,1000),(640,1060),(950,1800),(1370,2350),(1800,2900)], True))  # le retour, dans l'autre sens

# Triple morsure : le cou se replie en S avant chaque coup, la 3e est retenue. Impacts à 800, 1600 et 2850 ms.
# Le signal : la gueule, fermée pendant qu'il vise, s'ouvre 450 ms avant l'impact ; à partir de là il ne suit plus sa cible.
# Deux versions, au loin et au pied de la bête : le jeu les mélange selon la distance de la cible.
BITES = (750, 1250, 2200)
def bite(near):
    coil = dict(neck=[62,104,66,2], head=-14, hips=(0,0.9,-0.35), chest=-12)
    hit = dict(neck=[40,5,-35,-55] if near else [2,-10,-22,-30], head=-50 if near else -30, hips=(0,-0.35,-0.75) if near else (0,-0.95,-0.7), chest=12 if near else 8)
    def f(ms):
        keys = lambda k: [(0, STAND[k])] + [x for b, back, hold in zip(BITES, (420, 200, 720), (130, 170, 720)) for x in ((b-back, coil[k]), (b-100, coil[k]), (b-20, hit[k]), (b+hold, hit[k]))] + [(3500, STAND[k])]
        T = lambda k: track([(a, list(v) if hasattr(v, '__len__') else v) for a, v in keys(k)], ms)
        side = track([(0,0),(550,10),(750,-4),(1100,-12),(1250,4),(1700,14),(2080,16),(2200,0),(3500,0)], ms)
        jaw = track([(0,10)] + [x for b in BITES for x in ((b-450,6), (b-320,46), (b-40,52), (b,4))] + [(3500,10)], ms)
        pose(**{**{k: T(k) for k in coil}, 'gape': jaw}, neck_yaw=side, head_roll=side*1.5, tail_yaw=-2*side, whip=4*wave(ms, 1400))
    return f
rig.action('bite', 3500, bite(False)); rig.action('bite_near', 3500, bite(True))

# Coup de croc : la tête part sur le côté, gueule ouverte, et claque à 650 ms. Le coup de tous les jours.
def snap(ms):
    T = lambda *keys: track(keys, ms)
    hit = [2,-16,-26,-22]
    pose(neck=T((0,REST),(300,[34,66,46,2]),(450,[36,70,48,2]),(540,hit),(780,hit),(1300,REST)), neck_yaw=T((0,0),(300,38),(450,42),(540,-14),(780,-16),(1300,0)), head_yaw=T((0,0),(300,14),(450,16),(540,-10),(1300,0)),
        head=T((0,-8),(300,-6),(540,-22),(800,-20),(1300,-8)), head_roll=T((0,0),(300,-24),(450,-26),(540,18),(800,12),(1300,0)), gape=T((0,10),(160,16),(400,50),(500,52),(545,3),(800,5),(1300,10)),
        hips=T((0,(0,0,0)),(300,(0,0.6,-0.2)),(450,(0,0.65,-0.25)),(540,(0,-0.95,-0.6)),(780,(0,-0.85,-0.6)),(1300,(0,0,0))), yaw=T((0,0),(300,10),(450,11),(540,-6),(1300,0)), chest=T((0,0),(400,-8),(540,8),(800,6),(1300,0)),
        tail_yaw=T((0,0),(400,-34),(560,30),(900,18),(1300,0)), whip=5*wave(ms,700), hand_L=(0,-0.9*T((430,0),(520,1),(900,1),(1200,0)),0.9*T((430,0),(480,1),(530,0))))
rig.action('snap', 1400, retimed(snap, [(0,0),(260,260),(560,450),(650,540),(1400,1300)]))

# Bond : elle se tasse, la croupe haute, puis tout le corps part ; les griffes des ailes s'abattent à 1000. Le jeu la fait avancer de 740 à 1000.
def pounce(ms):
    T = lambda *keys: track(keys, ms); mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    crouch = T((0,0),(380,1),(570,1.1),(640,0)); air = T((590,0),(690,1),(790,0.9),(860,0)); land = T((800,0),(870,1),(1250,1),(1700,0)); wing = T((420,0),(620,0.3),(690,1),(880,0.75),(1300,0.3),(1700,0))
    shiver = wave(ms, 80)*T((420,0),(480,1),(570,1),(590,0))
    claw = lambda s: (s*(0.9*wing), 0.7*crouch-1.7*T((590,0),(690,0.8),(860,1),(1250,1),(1700,0)), 3.4*air)
    pose(up=1.3*air, hips=(0, 0.95*crouch-0.8*land, -0.75*crouch-0.75*land+0.5*air), pitch=7*crouch-13*air+3*land, chest=9*crouch-14*air+9*land, roll=1.2*shiver,
        neck=mix(mix(mix(REST, [-6,-20,-16,4], min(1, crouch)), [20,8,-6,-14], air), [8,-18,-30,-26], land), head=-8+8*crouch-4*air-10*land, gape=10+6*crouch+40*T((560,0),(660,1),(840,1),(890,0.1),(1700,0)),
        tail=mix(mix(STAND['tail'], [14,18,16,12,6], min(1, crouch)), [-6,2,8,12,14], air), tail_yaw=16*wave(ms,240)*min(1, crouch)*(ms < 600), whip=6*wave(ms,600)*land,
        glide=0.75*wing, flap=30*air-6*land, hand_L=claw(1), hand_R=claw(-1), foot_L=(0,1.5*air,0.9*air), foot_R=(0,1.6*air,0.8*air), heel_L=36*air, heel_R=36*air)
rig.action('pounce', 1800, retimed(pounce, [(0,0),(280,360),(715,575),(740,600),(1000,860),(1800,1700)]))

# Recul : un bond en arrière d'un coup d'ailes. Le jeu la fait reculer de 200 à 560. Elle retombe tassée, prête à repartir.
def hop(ms):
    T = lambda *keys: track(keys, ms); mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    dip = T((0,0),(170,1),(240,0)); air = T((180,0),(300,1),(440,1),(560,0)); land = T((520,0),(580,1),(1000,0)); wing = T((60,0),(230,1),(330,0.9),(560,0.6),(900,0))
    pose(up=1.5*air, hips=(0, -0.3*dip+0.5*land, -0.7*dip-0.8*land+0.4*air), pitch=6*dip-14*air+4*land, chest=5*dip-10*air+5*land, neck=mix(mix(REST, [24,8,-10,-16], air), [-2,-20,-20,-4], land), head=-8-4*air+4*land, gape=10+30*T((160,0),(280,1),(520,0.8),(1000,0)),
        tail=mix(STAND['tail'], [8,10,8,4,2], air), whip=8*wave(ms,500)*air, glide=wing, flap=36*T((100,0),(230,1),(360,-0.6),(560,0)), hand_L=(2.2*wing,-0.9*air,4.2*air), hand_R=(-2.2*wing,-0.9*air,4.2*air),
        foot_L=(0,-0.9*air,1.0*air), foot_R=(0,-1.0*air,0.9*air), heel_L=30*air, heel_R=30*air)
rig.action('hop', 1000, hop)

# Volte de queue : deux pas en arrière, tête basse, queue dressée, ailes qui s'ouvrent (le signal) ; puis tout le corps tourne sur lui-même par
# l'arrière de 900 à 1300. La queue, repliée sous le ventre, fouette devant elle à hauteur d'homme vers 1050, et remonte.
CORE = V((0,-0.7,3.0))  # le milieu du corps, vu de l'os racine : c'est autour de lui qu'elle tourne
def flip(ms):
    T = lambda *keys: track(keys, ms); mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    back = T((0,0),(520,1),(800,1.1),(900,0)); step = lambda t: math.sin(math.pi*max(0, min(1, (ms-t)/200))); ready = T((560,0),(720,1),(880,1),(900,1)); spin = T((890,0),(950,0.09),(1250,0.95),(1310,1)); high = T((790,0),(915,1.25),(1060,1.1),(1330,0.7),(1600,0.25),(1760,0))
    curl = T((830,0),(945,1),(1060,0.85),(1220,0)); air = T((880,0),(960,1),(1500,1),(1740,0)); land = T((1700,0),(1790,1),(2100,0.8),(2500,0)); hover = T((1250,0),(1350,1),(1650,1),(1780,0)); wing = T((560,0),(720,0.75),(900,0.9),(1000,0.35),(1200,0.35),(1330,1),(1650,1),(2100,0))
    turn = -360*spin; gone = CORE - Quaternion((1,0,0), math.radians(turn)) @ CORE
    pose(tilt=turn, forth=gone.y, up=gone.z + 3.4*high, hips=(0, 1.0*min(1, back), -0.75*min(1, back)-0.7*land), pitch=5*back+3*land, chest=6*back-10*spin*(1-spin)*4, neck=mix(mix(REST, [-10,-26,-22,-8], min(1, back)), [10,2,-4,-8], air), head=-8+6*back,
        gape=10+30*ready*(1-land), tail=mix(mix(STAND['tail'], [18,26,30,30,24], min(1, back)), [-50,-100,-125,-135,-140], curl), tail_yaw=10*wave(ms,300)*ready*(ms < 880), whip=4*wave(ms,500)*land,
        glide=wing, flap=24*ready*(1-spin)+hover*26*wave(ms,300), hand_L=(2.2*wing,1.4*air*(1-hover),4.4*wing), hand_R=(-2.2*wing,1.4*air*(1-hover),4.4*wing),
        foot_L=(0,0.7*back+0.8*air,0.5*step(60)+0.8*air), foot_R=(0,0.7*back+0.8*air,0.5*step(280)+0.8*air), heel_L=38*air, heel_R=38*air)
rig.action('flip', 2500, flip)

# Envol et piqué. Le jeu déplace la bête au-dessus de sa cible jusqu'à 3000 ms ; le clip ne fait que la hauteur.
# 3000 : les ailes se referment, elle ne suit plus. 3650 : impact. Ses cornes restent plantées jusqu'à 5200.
LOCK, IMPACT, FREE, HIGH = 3000, 3650, 5200, 9.0
STUCK = {**STAND, 'neck': [40,-5,-50,-70], 'head': -80, 'hips': (0,-0.5,-0.75), 'chest': 13, 'gape': 5, 'tail': [2,0,2,6,10]}
FALL = {**STAND, 'neck': [0,-6,-10,-12], 'head': -14, 'chest': 4, 'gape': 8, 'tilt': 52, 'tail': [-4,0,4,6,6], 'glide': 0.4, 'flap': 8,
    'hand_L': (0.5,2.6,3.6), 'hand_R': (-0.5,2.6,3.6), 'foot_L': (0,1.1,0.9), 'foot_R': (0,1.1,0.9), 'heel_L': 45, 'heel_R': 45}
rig.ob.animation_data.action = None  # sinon la dernière animation écrase la pose qu'on mesure
def snout(p): pose(**p); bpy.context.view_layer.update(); return V(rig.pb['head'].tail)
gap = snout(STUCK) - snout(FALL); FALL['up'], FALL['forth'] = gap.z, gap.y  # la tête touche le sol là où elle restera plantée
print('piqué : museau planté', [round(x, 2) for x in snout(STUCK)], 'chute', [round(x, 2) for x in snout(FALL)])

def dive(ms):
    T = lambda *keys: track(keys, ms); mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)] if hasattr(a, '__len__') else a+(b-a)*k
    beat = 2*math.pi*(ms-700)/560; stroke = math.cos(beat); lag = math.cos(beat-0.7)  # ailes en haut à 700 ms : le premier coup d'aile l'arrache au sol
    if ms < LOCK:
        air, wing = T((650,0),(1100,1)), T((150,0),(650,1)); lift = wing*(3.6+2.9*(stroke if ms > 700 else 1))
        return pose(up=HIGH*T((700,0),(1500,1)) + 0.45*air*-math.sin(beat), hips=(0,0,T((0,0),(450,-0.85),(650,-0.8),(850,0))), chest=T((0,0),(500,8),(800,-12),(1500,-3)),
            neck=mix(T((0,REST),(500,[15,30,25,0]),(900,[50,60,40,10])), [18,14,6,-4], T((1000,0),(1700,1))), head=T((0,-12),(500,5),(900,10),(1700,-32)), gape=T((0,10),(600,14),(850,46),(1300,40),(1700,14)),
            tail=T((0,STAND['tail']),(500,[-14,-18,-14,-2,14]),(1000,[-30,-34,-28,-18,-8]),(1700,[-8,-6,-2,2,4])), whip=6*air*math.sin(beat*0.5), glide=wing, flap=wing*32*lag,
            hand_L=(2.8*wing,1.0*wing,lift), hand_R=(-2.8*wing,1.0*wing,lift), foot_L=(0,1.0*air,0.6*air), foot_R=(0,1.1*air,0.5*air), heel_L=40*air, heel_R=40*air)
    if ms < IMPACT:  # ailes refermées, un temps suspendu, puis la chute accélère
        a = T((LOCK,0),(LOCK+230,1)); k = max(0, (ms-LOCK-200)/(IMPACT-LOCK-200))**2.2
        cruise = {**STAND, 'neck': [18,14,6,-4], 'head': -32, 'gape': 14, 'chest': -3, 'tail': [-8,-6,-2,2,4], 'glide': 1, 'flap': 30, 'hand_L': (2.8,1.0,6.0), 'hand_R': (-2.8,1.0,6.0),
            'foot_L': (0,1.0,0.6), 'foot_R': (0,1.1,0.5), 'heel_L': 40, 'heel_R': 40}
        p = {n: mix(cruise[n], FALL[n], a) for n in STAND}
        p['up'] = (HIGH+0.8*a)*(1-k) + FALL['up']*k; p['forth'] = FALL['forth']*k; p['tilt'] = FALL['tilt']*(0.35*a+0.65*min(1, k*1.6)); return pose(**p)
    k = T((IMPACT,0),(IMPACT+260,1)); out = T((FREE-80,0),(FREE+90,1)); back = T((FREE+90,0),(6000,1))
    tug = T((4100,0),(4280,1),(4420,0),(4620,0),(4800,1),(4940,0)); p = {n: mix(FALL[n], STUCK[n], k) for n in STAND}
    pop = {**STAND, 'neck': [70,95,70,35], 'head': 15, 'gape': 44, 'chest': -12, 'hips': (0,0.7,-0.2)}
    p = {n: mix(mix(p[n], pop[n], out), STAND[n], back) for n in STAND}
    p['hips'] = (p['hips'][0], p['hips'][1]+0.55*tug, p['hips'][2]+0.25*tug); p['chest'] -= 9*tug; p['tail_yaw'] = 26*math.sin((ms-IMPACT)/190)*k*(1-back); p['yaw'] = 5*tug*math.sin(ms/45)
    p['glide'] = max(p['glide'], 0.35*tug); pose(**p)
rig.action('dive', 4400, retimed(dive, [(0,0),(500,700),(1900,3000),(2400,3650),(3600,5200),(4400,6000)]))  # la chute : 0,3 s

# Ruée : elle se dresse et crie, se ramasse en grattant le sol (elle ne vise plus dès 650), puis galope tête basse de 1000 à 2200.
# Le jeu la fait avancer. Elle dérape jusqu'à 2650, puis souffle, tête basse : punition.
def charge(ms):
    T = lambda *keys: track(keys, ms); mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    cry = T((0,0),(300,1),(520,1),(760,0)); low = T((420,0),(800,1),(2250,1),(2600,0.7),(3200,0.6),(3800,0)); run = T((940,0),(1040,1),(2200,1),(2380,0)); skid = T((2200,0),(2360,1),(2620,1),(2950,0))
    beat = 2*math.pi*(ms-1000)/400; bound = math.sin(beat); reach = math.cos(beat); paw = max(0, math.sin(2*math.pi*(ms-560)/220))*T((540,0),(600,1),(860,1),(920,0)); pant = wave(ms, 520)*T((2700,0),(2900,1),(3500,1),(3800,0))
    wing = T((0,0),(300,0.6),(560,0.5),(850,0.16),(2200,0.16),(2380,0.7),(2800,0.5),(3500,0))
    fore = lambda s: (s*(0.5*run+0.9*wing), 1.5*reach*run - 1.6*skid, 0.9*max(0, bound)*run + 2.2*wing*cry + (0.5*paw if s > 0 else 0))
    hind = lambda s: (0.25*s*run, -1.4*reach*run - 1.2*skid, 0.7*max(0, -bound)*run)
    pose(pitch=-14*cry + 9*bound*run - 12*skid, hips=(0, 0.5*cry + 0.6*T((560,0),(880,1),(1010,0)) + 0.5*skid, 0.3*cry - 0.62*low + 0.42*run + 0.28*reach*run - 0.3*skid), chest=-10*cry + 6*low - 5*bound*run + 1.5*pant,
        neck=mix(mix(REST, [70,90,74,34], cry), [6,-6,-14,-16], low), head=-12+30*cry*(1-low)+4*run+2*pant, neck_yaw=5*bound*run, gape=10+34*cry+26*run+10*skid+5*pant,
        tail=mix(STAND['tail'], [-4,2,6,6,4], max(run, skid)), tail_yaw=14*wave(ms,800)*run, whip=5*wave(ms,700), open=0.55*wing, hand_L=fore(1), hand_R=fore(-1), foot_L=hind(1), foot_R=hind(-1), heel_L=24*max(0,-bound)*run, heel_R=24*max(0,-bound)*run)
rig.action('charge', 2900, retimed(charge, [(0,0),(560,720),(800,1000),(1750,2200),(2100,2650),(2900,3800)]))

# Battement d'ailes : contre ceux qui restent collés à ses pattes. Il se cabre, ailes dressées (800 à 1060 = signal), puis les
# abat : souffle à 1200. Les ailes restent à plat jusqu'à 2100 : punition pour qui a roulé à travers le souffle.
def gust(ms):
    T = lambda *keys: track(keys, ms)
    rear = T((0,0),(300,-0.18),(780,1),(1060,1.08),(1200,-0.12),(1350,0),(2100,0)); wing = T((0,0),(200,0),(700,1),(2100,1),(2650,0))
    flat = T((1080,0),(1200,1),(2100,1),(2750,0)); shiver = 2.5*wave(ms, 90)*T((760,0),(840,1),(1050,1),(1070,0)); pant = wave(ms, 600)*T((1400,0),(1600,1),(2050,1),(2200,0))
    high = T((0,0),(250,0),(780,1),(1060,1.05),(1200,0))
    pose(pitch=-34*rear, hips=(0, 0.9*max(0,rear), 0.55*max(0,rear)-0.55*max(0,-rear)-0.5*flat), chest=-14*rear+5*flat+1.5*pant,
        neck=T((0,REST),(300,[20,30,20,0]),(800,[70,84,62,22]),(1060,[72,88,64,24]),(1210,[14,18,8,-6]),(2100,[16,26,20,0]),(2900,REST)),
        head=T((0,-12),(300,-4),(800,4),(1060,8),(1210,-16),(2100,-18),(2900,-12)), gape=T((0,10),(700,14),(1060,18),(1200,48),(1500,40),(1900,18),(2900,10)),
        tail=T((0,STAND['tail']),(800,[6,2,-2,-4,-2]),(1060,[6,2,-2,-4,-2]),(1250,[-16,-20,-10,2,10]),(2900,STAND['tail'])), whip=6*wave(ms,900)*flat,
        glide=wing, flap=wing*(34*high - 4*flat) + shiver, hand_L=(2.6*wing,0.6*wing,6.6*high+0.05*flat), hand_R=(-2.6*wing,0.6*wing,6.6*high+0.05*flat))
rig.action('gust', 2300, retimed(gust, [(0,0),(620,780),(850,1080),(950,1200),(1650,2100),(2300,3000)]))

# Crachat de braises : trois boules de feu. Le cou se replie, la gueule s'ouvre 350 ms avant chaque départ, puis il se détend.
SPITS = (950, 1550, 2250)
def embers(ms):
    coil = dict(neck=[82,112,74,24], head=-6, hips=(0,0.6,-0.3), chest=-13)
    spit = dict(neck=[26,18,2,-10], head=-16, hips=(0,-0.5,-0.55), chest=6)
    def T(k): return track([(0, STAND[k])] + [x for i, b in enumerate(SPITS) for x in ((b-(330 if i < 2 else 420), coil[k]), (b-110, coil[k]), (b, spit[k]), (b+(110 if i < 2 else 700), spit[k]))] + [(3700, STAND[k])], ms)
    jaw = track([(0,10)] + [x for b in SPITS for x in ((b-350,5), (b-230,30), (b-20,54), (b+110,44), (b+190,8))] + [(3700,10)], ms)
    pose(**{k: T(k) for k in coil}, gape=jaw, tail_yaw=22*wave(ms,1300), whip=5*wave(ms,1300,0.3))
rig.action('embers', 3050, retimed(embers, [(0,0),(750,950),(1250,1550),(1950,2250),(3050,3700)]))

# Souffle de feu : il inspire, tête sur sa gauche, puis balaie devant lui jusqu'à sa droite. Flammes de FIRE[0] à FIRE[1].
# Après, il reste la tête basse, essoufflé : punition, et la tête est à portée.
FIRE = (1300, 2700)
def breath(ms):
    T = lambda *keys: track(keys, ms)
    k = max(0, min(1, (ms-FIRE[0])/(FIRE[1]-FIRE[0]))); side = T((0,0),(850,1),(FIRE[0],1)) - 2*k if ms < FIRE[1] else T((FIRE[1],-1),(3000,-0.85),(3500,-0.2),(4400,0))  # balayage régulier : on peut le lire
    low = T((950,0),(1250,1),(3600,1),(4400,0)); pant = wave(ms, 520)*T((2800,0),(3000,1),(3700,1),(4100,0))
    pose(root=22*side, neck_yaw=44*side, head_roll=-10*side, hips=T((0,(0,0,0)),(800,(0,0.8,-0.2)),(1250,(0,-0.3,-0.75)),(3600,(0,-0.2,-0.7)),(4400,(0,0,0))), chest=T((0,0),(800,-16),(1250,7),(3600,6),(4400,0))+1.5*pant,
        neck=[a+(b-a)*low for a, b in zip(T((0,REST),(800,[80,104,70,26]),(4400,REST)), [16,4,-8,-14])], head=T((0,-12),(800,2),(1250,-10),(2700,-10),(3000,-32),(3600,-30),(4400,-12))+3*pant,
        gape=T((0,10),(700,4),(1000,6),(1250,50),(2700,50),(2850,24),(3700,18),(4400,10))+5*pant, tail_yaw=-30*side, whip=5*wave(ms,1100), tail=T((0,STAND['tail']),(1250,[-14,-18,-12,0,8]),(4400,STAND['tail'])))
rig.action('breath', 3300, retimed(breath, [(0,0),(700,850),(1050,1300),(2050,2700),(2800,3600),(3300,4400)]))

# Pluie de braises : dressé, ailes entrouvertes, il crache vers le ciel. Le feu retombe plus tard sur chacun (voir bosses.ts).
BURSTS = (1000, 1450, 1900, 2350, 2800)
def rain(ms):
    T = lambda *keys: track(keys, ms)
    up = T((250,0),(850,1),(2950,1),(3450,0)); tired = T((3000,0),(3450,1),(4100,1),(4700,0)); wing = T((200,0),(850,0.55),(2950,0.55),(3600,0))
    kick = max(0, *(1-abs(ms-b)/170 for b in BURSTS)); pant = wave(ms, 560)*tired
    mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    pose(pitch=-20*up, hips=(0, 0.6*up, 0.35*up-0.5*tired-0.14*kick), chest=-12*up+5*tired+1.5*pant-3*kick, neck=mix(mix(REST, [70,84,82,72], up), [8,-6,-14,-18], tired), head=-12+(76+5*kick)*up-16*tired,
        gape=T((0,10),(700,6),(900,26),(2950,26),(3450,20),(4700,10))+26*kick, tail=mix(STAND['tail'], [2,-2,-4,-4,0], up), whip=5*wave(ms,1200),
        glide=wing, flap=wing*(22+8*wave(ms,900)), hand_L=(2.4*wing,0.6*wing,6.2*wing), hand_R=(-2.4*wing,0.6*wing,6.2*wing))
rig.action('rain', 3800, retimed(rain, [(0,0),(900,1000),(2300,2800),(3800,4700)]))

def fury(ms):
    """Cri de rage : il se ramasse, puis se dresse d'un coup, ailes grandes ouvertes, et hurle au ciel en balançant la tête. Ne blesse pas."""
    T = lambda *keys: track(keys, ms); mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    coil = T((0,0),(420,1),(560,1),(780,0)); up = T((540,0),(820,1),(1850,1),(2450,0)); cry = T((680,0),(840,1),(1800,1),(2050,0)); shiver = wave(ms, 90)*cry
    pose(pitch=5*coil-17*up, hips=(0, 0.35*coil+0.45*up, -0.6*coil+0.3*up), chest=5*coil-12*up+0.8*shiver, neck=mix(mix(REST, [2,-14,-22,-24], coil), [66,74,62,36], up), head=-12-10*coil+36*up+1.5*shiver,
        neck_yaw=34*wave(ms, 1040, 0.68)*cry, head_roll=6*wave(ms, 520)*cry, gape=T((0,10),(500,4),(700,20),(840,48),(1800,46),(2150,14),(2600,10))+2*shiver,
        tail=mix(mix(STAND['tail'], [-14,-16,-10,0,6], coil), [6,14,20,22,20], up), tail_yaw=30*wave(ms, 520)*up, whip=10*wave(ms, 520, 0.25)*up,
        glide=0.95*up, flap=up*(26+7*wave(ms, 260)), hand_L=(2.6*up,0.8*up,6.4*up), hand_R=(-2.6*up,0.8*up,6.4*up))
rig.action('fury', 2600, fury)

# Il chancelle (garde parfaite, plaie éclatée) : la tête est déportée de côté SANS se cabrer (elle doit rester à portée de la riposte), les pattes reculent, il secoue le crâne et se reprend.
def reel(ms):
    T = lambda *keys: track(keys, ms); mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    hit = T((0,0),(130,1),(330,0.85),(700,0)); sag = T((250,0),(480,1),(1150,0.95),(1400,0)); shake = T((600,0),(760,1),(1050,1),(1300,0)); wing = T((0,0),(160,1),(480,0.75),(1100,0))
    pose(pitch=-3*hit+4*sag, hips=(0.3*hit, 0.5*hit+0.15*sag, -0.25*hit-0.55*sag), roll=9*hit-4*sag, chest=-4*hit+6*sag, neck=mix(mix(REST, [84,72,48,16], hit), [62,56,34,2], sag), head=-8+22*hit-6*sag,  # repoussée, elle garde la tête haute : on frappe le corps
        neck_yaw=26*hit+15*wave(ms, 300)*shake, head_roll=34*hit+10*wave(ms, 300, 0.25)*shake, gape=10+30*hit+8*sag, tail=mix(STAND['tail'], [10,12,8,4,0], hit), tail_yaw=-24*hit+10*sag, whip=8*wave(ms, 520)*wing,
        glide=0.8*wing, flap=24*hit-4*sag, hand_L=(2.0*wing,0.9*wing,3.4*hit), hand_R=(-2.0*wing,0.9*wing,2.4*hit), foot_L=(0.3*sag,0.5*T((60,0),(300,1),(900,1),(1300,0)),0.5*T((60,0),(180,1),(300,0))), foot_R=(-0.3*sag,0.3*T((200,0),(440,1),(900,1),(1350,0)),0.4*T((200,0),(320,1),(440,0))))
rig.action('reel', 1400, reel)

# Étourdi : il s'effondre (0 à 1000), gît la tête au sol (1000 à 3000, en boucle : même pose aux deux bouts), se relève (3000 à 4000).
def stun(ms):
    T = lambda *keys: track(keys, ms)
    reel = T((0,0),(250,1),(450,1),(800,0)); down = T((250,0),(780,1),(3050,1),(3900,0)); neck = T((300,0),(950,1),(3000,1),(3700,0)); bump = T((780,0),(860,1),(1000,0))
    loop = T((900,0),(1000,1),(3000,1),(3100,0)); b = wave(ms-1000, 1000)*loop; sway = wave(ms-1000, 2000)*loop; wing = T((150,0),(800,1),(3000,1),(3700,0))
    mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    pose(pitch=-8*reel, hips=(0, 0.3*reel, -1.35*down+0.1*bump+0.05*b), roll=7*down, chest=-8*reel+5*down+1.5*b, neck=mix(mix(REST, [66,84,66,44], reel), [-20,-15,-8,-2], neck), head=-12+30*reel*(1-neck)+(6+2*b)*neck,
        head_roll=24*neck+3*sway, neck_yaw=14*neck+4*sway, gape=10+26*reel+10*neck+5*b, tail=mix(STAND['tail'], [-17,-13,-7,0,2], down), tail_yaw=22*down+8*sway, glide=0.9*wing, flap=14*reel-5*down+1.5*b,
        hand_L=(2.2*wing,0.4*wing,2.2*reel*wing), hand_R=(-2.2*wing,0.4*wing,2.2*reel*wing), foot_L=(0.45*down,0.4*down,0), foot_R=(-0.45*down,0.4*down,0))
rig.action('stun', 4000, stun)

# Mort : un dernier cri, puis les pattes lâchent, le cou tombe après le corps et les ailes s'affalent. Reste au sol à 3000.
def death(ms):
    T = lambda *keys: track(keys, ms)
    cry = T((0,0),(500,1),(1000,1),(1350,0)); fall = T((950,0),(1450,1)); neck = T((1100,0),(1850,1)); wing = T((300,0),(900,0.7),(1600,1)); bump = T((1450,0),(1560,1),(1700,0))
    mix = lambda a, b, k: [x+(y-x)*k for x, y in zip(a, b)]
    pose(pitch=-14*cry, hips=(0, 0.4*cry, 0.2*cry-1.45*fall+0.12*bump), roll=9*fall, chest=-10*cry+4*fall,
        neck=mix(mix(REST, [70,85,70,45], cry), [-24,-16,-6,0], neck), head=-12+44*cry*(1-neck)+10*neck, head_roll=38*neck, neck_yaw=24*neck, gape=10+38*cry+8*neck,
        tail=mix(STAND['tail'], [-18,-14,-8,0,2], fall), tail_yaw=40*neck, whip=8*wave(ms,400)*cry,
        glide=wing, flap=26*cry-6*fall, hand_L=(2.3*wing,0.4*wing,3.2*cry*wing), hand_R=(-2.3*wing,0.4*wing,3.2*cry*wing), foot_L=(0.5*fall,0.5*fall,0), foot_R=(-0.5*fall,0.5*fall,0))
rig.action('death', 3000, death)

for clip, at_ms in (('bite', 750), ('bite_near', 750), ('snap', 650), ('pounce', 1000), ('idle', 0)): rig.show(clip, at_ms); print(clip, 'museau', rig.where('head', True), 'mâchoire', rig.where('jaw', True))
for clip, times in (('cleave', (950, 1050, 1150, 1250, 1300)), ('lash', (620, 800, 950)), ('flip', (850, 950, 1000, 1050, 1100, 1150, 1200, 1300, 1750))):
    for ms in times: rig.show(clip, ms); print(clip, ms, 'bout de queue', rig.where('tail5', True), 'milieu', rig.where('tail3', True))
for clip, times in (('charge', (700, 900, 1100, 1300)), ('embers', (750, 1250, 1950)), ('breath', (1050, 1550, 2050, 2500)), ('rain', (900, 1600, 2300)), ('stun', (1000, 2000, 3000))):
    for ms in times: rig.show(clip, ms); print(clip, ms, 'museau', rig.where('head', True), 'base', rig.where('head'))
rig.export(sys.argv[1])
