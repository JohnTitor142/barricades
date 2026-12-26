# Le Spectre : une armure de chevalier géante et vide qui flotte. Flammes bleues dans la visière, couronne de glace, faux de givre, cape en lambeaux.
# python tools/blender/monstres/spectre.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

STEEL, EDGE, VOID = mat('acier', (86,100,134)), mat('liseré', (168,184,212)), mat('vide', (14,14,28))
CLOTH, INNER = mat('cape', (46,72,124)), mat('doublure', (30,40,76))
FLAME, CORE, ICE, FROST = mat('flamme', (60,160,255), 3.5), mat('coeur', (200,244,255), 4), mat('glace', (168,226,252), 0.9), mat('givre', (232,250,255), 1.6)

def lathe(rows, m, sides=10, turn=0.5):
    """Pièce d'armure à facettes : rangées (z, large, profond, y, x)."""
    bm = bmesh.new(); rings = []
    for row in rows:
        z, rx, ry, y, x = (*row, 0, 0)[:5]
        rings.append([bm.verts.new((x+rx*math.sin((k+turn)*2*math.pi/sides), y-ry*math.cos((k+turn)*2*math.pi/sides), z)) for k in range(sides)])
    for u, w in zip(rings, rings[1:]):
        for k in range(sides): bm.faces.new((u[k], u[(k+1)%sides], w[(k+1)%sides], w[k]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj('plaque', bm, m)

def flame(base, tip, r, bend=(0,0,0)):
    spike(base, tip, r, FLAME, 6, bend, 5); a, b = V(base), V(tip); spike(a+V((0,-r*0.5,0)), a.lerp(b,0.6)+V((0,-r*0.5,0)), r*0.5, CORE, 5, bend, 4)

BODY = [(0,0.25,2.25), (0,0.15,2.85), (0,0.05,3.5), (0,0,4.45)]
NECK = [(0,0,4.45), (0,-0.1,4.95)]
H = V((0,-0.1,5.3))

follow(['hips'])
lathe([(2.05,0.62,0.45,0.25), (2.35,0.72,0.52,0.2), (2.55,0.55,0.4,0.2)], STEEL)
lathe([(2.3,0.76,0.56,0.2), (2.45,0.76,0.56,0.2)], EDGE)
for k in range(9):  # braconnière : lames pendantes, déchirées
    a = -2.2+4.4*k/8; o = V((math.sin(a), -math.cos(a)*0.75, 0)); p = o*0.68+V((0,0.2,2.3))
    spike(p, p+o*0.35+V((0,0,-0.95 if k%2 else -0.7)), 0.3, STEEL if k%2 else EDGE, 4, o*0.15, 4, 0.25, (-o.y,o.x,0))
flame((0,0.25,2.25), (0,0.9,0.35), 0.5, (0,-0.35,-0.1))
for s in (-1,1): flame((s*0.3,0.25,2.1), (s*0.7,0.75,0.9), 0.26, (s*0.25,-0.1,-0.2))
follow(['spine']); flame((0,0.05,2.4), (0,0.05,3.5), 0.45)
follow(['chest'])
lathe([(3.05,0.6,0.45,0.05), (3.45,0.98,0.72,-0.02), (4.0,1.3,0.86,-0.02), (4.4,1.12,0.7,0.02), (4.55,0.55,0.42,0.02)], STEEL, 12)
lathe([(2.98,0.66,0.5,0.05), (3.12,0.72,0.54,0.05)], EDGE, 12)
spike((0,-0.8,4.45), (0,-0.82,3.05), 0.16, EDGE, 4, (0,-0.3,0), 6, 0.6, (1,0,0))  # arête du plastron
for s in (-1,1):  # la brèche : on voit le vide
    spike((s*0.12,-0.82,4.0), (s*0.62,-0.7,3.62), 0.17, VOID, 4, (0,-0.08,0.04), 4, 0.5); spike((s*0.2,-0.86,3.96), (s*0.5,-0.76,3.72), 0.08, FLAME, 4, (0,-0.08,0.03), 3)
lathe([(4.45,0.62,0.5,0), (4.68,0.7,0.56,0), (4.7,0.45,0.36,0)], EDGE, 10)  # gorgerin
flame((0,0,4.5), (0,0,5.0), 0.3)
for s in (-1,1):  # grandes épaulières à pointes
    with place(at((s*1.42,0,4.3), roll=s*24)):
        lathe([(-0.25,0.78,0.72), (0.12,0.72,0.66), (0.42,0.45,0.42), (0.52,0.1,0.1)], STEEL, 10)
        lathe([(-0.34,0.84,0.78), (-0.2,0.84,0.78)], EDGE, 10)
        lathe([(-0.62,0.66,0.62,0,s*0.12), (-0.34,0.72,0.66,0,s*0.06)], STEEL, 10)
    spike((s*1.75,0,4.65), (s*2.75,0.1,5.45), 0.24, EDGE, 5, (s*0.1,0,-0.2)); spike((s*1.45,0.35,4.7), (s*1.85,0.7,5.35), 0.17, EDGE, 5)
# --- heaume
follow(['head'])
lathe([(4.88,0.42,0.45,-0.1), (5.05,0.55,0.58,-0.12), (5.6,0.6,0.62,-0.1), (5.9,0.45,0.48,-0.08), (6.08,0.14,0.16,-0.06)], STEEL, 10)
lathe([(5.55,0.63,0.66,-0.1), (5.68,0.63,0.66,-0.1)], EDGE, 10)
lathe([(5.27,0.42,0.14,-0.62), (5.5,0.46,0.14,-0.62)], VOID, 8); lathe([(4.95,0.1,0.12,-0.64), (5.3,0.12,0.12,-0.66)], VOID, 6)
for s in (-1,1):
    ball((s*0.22,-0.73,5.39), 0.14, CORE); flame((s*0.24,-0.76,5.4), (s*0.95,-0.68,5.9), 0.16, (s*0.05,-0.12,-0.14))
    spike((s*0.5,-0.5,5.2), (s*0.1,-0.78,4.85), 0.14, EDGE, 4, thin=0.5)
spike((0,-0.72,5.6), (0,-0.72,6.0), 0.09, EDGE, 4)
for lay, cut_ in (('couronne', False), ('couronne_casse', True)):
    layer(lay)
    for k in range(7):
        a = (k-3)*0.62; o = V((math.sin(a), -math.cos(a), 0)); p = o*0.55+V((0,-0.1,5.72)); h = (1.25,0.85,1.05,0.7)[abs(k-3)]
        if cut_: h *= (0.25, 0.4, 0.18)[k%3]
        spike(p, p+o*h*0.45+V((0,0.1,h)), 0.21, ICE, 4)
        if not cut_: spike(p+o*0.1, p+o*(h*0.45+0.16)+V((0,0,h*0.55)), 0.11, FROST, 4)
layer()
follow(['jaw']); lathe([(4.86,0.22,0.16,-0.55), (5.0,0.3,0.18,-0.58)], EDGE, 6)

ARMS = {'arm_L': [(1.45,0,4.15), (2.2,0.3,3.3), (2.3,-0.75,3.0), (2.3,-1.55,2.8)], 'arm_R': [(-1.45,0,4.15), (-2.3,0.25,3.25), (-2.45,-0.8,2.9), (-2.45,-0.8,4.1)]}
for n, pts in ARMS.items():
    s = 1 if n.endswith('L') else -1; a, e, w, t = map(V, pts)
    follow([f'{n}1']); tube('bras', [a.lerp(e,0.2), a.lerp(e,0.82)], [0.3,0.25], STEEL, STEEL, 0.4, 0.1, 8); flame(a.lerp(e,0.8), a.lerp(e,1.15), 0.16); ball(e, 0.2, FLAME)
    follow([f'{n}2']); tube('avant', [e.lerp(w,0.15), e.lerp(w,0.55), e.lerp(w,0.93)], [0.24,0.36,0.44], STEEL, STEEL, 0.34, 0.16, 8); spike(e.lerp(w,0.2), e+V((s*0.55,0.55,0.1)), 0.18, EDGE, 4)
    follow([n])
    if n == 'arm_L':
        flesh('gant', [[(w.lerp(t,0.15),(0.32,0.34,0.3))]], STEEL, 0.07, 160, rough=0)
        for dx, dz in ((-0.26,0.05), (0,0.14), (0.26,0.05), (-0.22,-0.28)):
            k = w.lerp(t,0.4)+V((dx,0,dz)); spike(w.lerp(t,0.15), k+V((dx*0.5,-0.2,0)), 0.14, STEEL, 4); spike(k+V((dx*0.4,-0.1,0)), k+V((dx*0.6,-0.55,-0.3)), 0.11, EDGE, 4, (0,0,0.12))
        flame(w.lerp(t,0.3), w.lerp(t,0.3)+V((0.05,-0.1,0.6)), 0.16)
    else:
        flesh('gant', [[(w,(0.36,0.34,0.3))]], STEEL, 0.07, 180, rough=0)
        for z in (-0.18,0,0.18): spike(w+V((-0.3,-0.2,z)), w+V((0.3,-0.3,z)), 0.11, EDGE, 4)
        tube('hampe', [w+V((0,0,-2.1)), w, w+V((0,0,3.45))], [0.11,0.12,0.11], VOID, VOID, 0.6, 0.02, 6)
        for z in (-2.1,-0.55,0.55,2.9): lathe([(w.z+z-0.09,0.19,0.19,w.y,w.x), (w.z+z+0.09,0.19,0.19,w.y,w.x)], EDGE, 6)
        spike(w+V((0,0,-2.1)), w+V((0,0,-2.75)), 0.18, ICE, 4)
        top = w+V((0,0,3.3))
        for lay, cut_ in (('faux', False), ('faux_casse', True)):
            layer(lay)
            if cut_: spike(top, top+V((-0.85,0,0.05)), 0.42, ICE, 4, (0,0,0.2), 3, 0.3, (0,0,1))
            else:
                spike(top+V((0.15,0,0)), top+V((-2.7,-0.35,-1.55)), 0.58, ICE, 6, (-0.15,0,1.15), 9, 0.2, (0,0,1))
                spike(top+V((0,0,0.22)), top+V((-2.45,-0.33,-0.9)), 0.2, FROST, 4, (-0.1,0,1.0), 8, 0.5, (0,0,1))
                for u, d in ((0.5,0.7), (0.85,0.55), (1.3,0.4)): spike(top+V((-u,-0.04*u,0.25-0.35*u)), top+V((-u-0.25,-0.04*u,0.25-0.35*u-d)), 0.1, FROST, 4)
                spike(top, top+V((0,0,1.25)), 0.3, ICE, 4, (0,0,0), 4, 0.4, (1,0,0)); spike(top+V((0.1,0,0)), top+V((0.75,0,0.25)), 0.22, ICE, 4)
        layer()

CHAINS, HANG = {}, {}
for k in range(5):  # la cape, en lambeaux
    u = (k-2)/2; n = f'cape{k}'
    CHAINS[n] = [(u*1.0,0.72-0.2*abs(u),4.3), (u*1.45,1.2-0.2*abs(u),3.1), (u*1.75,1.5-0.2*abs(u),1.9), (u*1.95,1.75-0.2*abs(u),0.7+0.35*(k%2))]
    follow(['chest', *[f'{n}_{j}' for j in (1,2,3)]])
    pts = [V(p) for p in CHAINS[n]]; tube('lambeau', pts, [0.34,0.44,0.46,0.28], CLOTH, INNER, 0.55, 0.06, 8, 0.16, INNER)
    follow([f'{n}_3'])
    for dx, l in ((-0.2,0.45), (0.05,0.75), (0.24,0.35)): spike(pts[-1]+V((dx,0,0.15)), pts[-1]+V((dx*1.3,0.08,-l)), 0.15, CLOTH, 4, thin=0.2, wide=(1,0,0))
follow(['chest']); lathe([(4.2,1.05,0.28,0.68), (4.55,0.8,0.25,0.55)], CLOTH, 10)

CY = (BODY[0][1]+BODY[2][1])/2
b = Beast('spectre', BODY, NECK, (H, H+V((0,-1.0,0))), (H+V((0,-0.3,-0.3)), H+V((0,-0.9,-0.45))), (), {}, ARMS, chains=CHAINS, hover=0.55, low=1.7, walk_ms=1600, topple=14)

def scythe(x=0.0, y=0.0, z=0.0, pitch=0.0, yaw=0.0, roll=0.0): return {'arm_R': (x, y, z, pitch, yaw, roll)}
def hand(x=0.0, y=0.0, z=0.0, pitch=0.0, yaw=0.0, roll=0.0): return {'arm_L': (x, y, z, pitch, yaw, roll)}
def cape(k, spread=0.0): return {'chains': {f'cape{i}': (k/2.4, (i-2)*spread/2.4, 0) for i in range(5)}}  # k > 0 : elle file en arrière

def idle(ms):
    w = wave(ms, 3000); return add(scythe(0, 0, 0.14*wave(ms,3000,0.25), 3*w, 0, 2*wave(ms,3000,0.2)), hand(0.08*w, 0, 0.18*wave(ms,3000,0.45), -8*w))
def walk(ms): return add(scythe(0, 0.2, 0.1*wave(ms,1600), 14+3*wave(ms,1600)), hand(0, 0.3, 0.1*wave(ms,1600,0.5), 15), cape(20+6*wave(ms,800)), {'tilt': 4, 'twist': 4*wave(ms,1600)})
b.bows = dict.fromkeys(('fauche','linceul'), dict(pitch=30, chest=42, neck=-40, head=10, hips=(0,0,-1.0)))
b.basics(idle=idle, walk=walk, slump=add(scythe(-0.2,-0.3,-1.15,96,-28), hand(0.2,-0.2,-0.6,30), {'pitch': 24, 'chest': 40, 'neck': -10, 'head_roll': 14}), dead=add({'up': -0.1, 'head_roll': 40, 'head': 25}, cape(35, 12)))

def reap(ms, a):  # la faux part à gauche, puis balaie tout le devant en glissant
    t, e = a['active'][0]; end = a['end']
    yaw = track([(0,0),(t-480,105),(t-150,118),(t-20,70),(e,-85),(e+160,-112),(e+550,-105),(end,0)], ms)
    lay = track([(0,0),(t-450,82),(t,98),(e+550,96),(end,0)], ms)
    wind = bump(ms, 150, t-450, t-150, t+20); cut = track([(t-150,0),(e,1),(e+600,1),(end,0)], ms)
    return add(scythe(1.5*wind-0.25*cut, 0.2*wind-0.8*cut, 0.55*wind-1.15*cut, lay, yaw), hand(0.5*cut, 0.3*cut-0.4*wind, 0.7*wind-0.3*cut, -20*wind),
        {'root': 34*wind-30*cut, 'twist': 20*wind-26*cut, 'forth': 0.9*wind-1.9*cut, 'side': 0.6*wind-0.5*cut, 'tilt': -8*wind+15*cut, 'bank': 8*wind-9*cut, 'up': 0.45*wind-0.45*cut, 'neck_yaw': -20*wind+18*cut, 'gape': 20*cut}, cape(25*cut-8*wind, -14*cut))
b.play('fauche', reap)
def frost(ms, a):  # la hampe levée à deux reprises, plantée au sol : le givre éclate
    keys, prev = [(0, 0.0)], 0
    for t, e in a['active']: keys += [(max(prev+80, t-600), -0.1), (t-190, 1.0), (t-90, 1.08), (t, -1.0), (e+200, -0.95)]; prev = e+200
    k = track(keys + [(a['end'], 0.0)], ms); u, d = max(0, k), max(0, -k)
    return add(scythe(1.0*(u+d), -0.55*d, 1.7*u-0.85*d, -6*u+4*d, 0, 14*u+4*d), hand(0.5*u+0.9*d, 0.3*d, 1.5*u-0.2*d, -50*u+10*d, 30*d),
        {'up': 1.2*u-0.9*d, 'chest': -12*u+14*d, 'neck': 12*u-14*d, 'head': -18*u+14*d, 'gape': 30*u+14*d, 'sway': 14*d}, cape(30*d-6*u, 16*d))
b.play('givre', frost)
def thrust(ms, a):  # la faux couchée en lance, puis il fonce
    t0, t1 = a['rush']['from'], a['rush']['to']; skid = a['rush']['skid']; end = a['end']
    ready = bump(ms, 100, t0*0.6, t0-60, t0+100); run = track([(t0-60,0),(t0+90,1),(t1+skid,1),(end,0)], ms); brake = bump(ms, t1, t1+150, t1+skid, t1+skid+350)
    return add(scythe(0.55*ready+0.75*run, 1.0*ready-1.3*run, 0.5*ready-0.2*run, 92*ready*(1-run)+66*run+2*wave(ms,200)*run, -4*ready, 0), hand(0.3*ready+0.4*run, -0.7*ready+1.2*run, 0.5*ready-0.4*run, 0, 40*ready-30*run),
        {'forth': 1.0*ready-0.6*run, 'tilt': -10*ready+27*run-30*brake, 'twist': -24*ready+8*run, 'up': -0.3*ready-0.35*run, 'neck': -6*run, 'head': -20*run+10*brake, 'gape': 26*run, 'sway': 9*run}, cape(62*run-20*brake, -4*run))
b.play('estoc', thrust)
def shroud(ms, a):  # il se vide dans le sol en tournoyant, file dessous, et jaillit la faux à l'horizontale
    t0, t1 = a['flight']['from'], a['flight']['to']; end = a['end']
    cast = bump(ms, 0, t0*0.4, t0*0.6, t0*0.8); sunk = track([(t0*0.5,0),(t0,1),(t1-160,1),(t1+40,0)], ms); over = bump(ms, t1-90, t1+110, t1+260, t1+750)
    down = track([(t0*0.45,0),(t0,1)], ms); spin = 360*track([(t1-150,0),(t1+330,1)], ms); flat = bump(ms, t1-200, t1-40, t1+600, t1+1100)
    return add(scythe(0.6*cast-0.5*flat, -0.3*flat, 1.6*cast-0.8*flat, -15*cast+96*flat, -70*flat), hand(0.4*cast+0.8*flat, 0, 1.4*cast, -40*cast, 40*flat),
        {'up': -8.0*sunk+1.3*over+0.6*cast, 'root': 270*down*(1 if ms < t1-150 else 0) + (spin if ms >= t1-150 else 0), 'chest': -8*cast-10*over, 'neck': 10*over, 'head': -14*over, 'gape': 36*over, 'sway': 12*over}, cape(18*over, 26*flat))
b.play('linceul', shroud)
def icefall(ms, a):  # la faux au ciel : elle pulse à chaque salve
    vs = [v['at'] for v in a['shoots']['volleys']]; end = a['end']; up = track([(0,0),(vs[0]-350,1),(vs[-1]+250,1),(end,0)], ms)
    jab = sum(-0.4*bump(ms, t-330, t-90, t-60, t)+1.0*bump(ms, t-60, t, t+50, t+300) for t in vs)
    return add(scythe(0.9*up, -0.4*up, (1.9+0.7*jab)*up, 8*up+6*jab, 0, 32*up), hand(0.5*up, 0.2*up, (2.0+0.6*jab)*up, -75*up, 0, -20*up),
        {'up': (0.8+0.35*jab)*up, 'chest': -12*up, 'neck': 14*up, 'head': -34*up+8*jab, 'gape': 34*up+14*jab, 'sway': 9*up}, cape(14*up, 14*up))
b.play('stalactites', icefall)
b.finish(('head', 'arm_R', 'arm_L'))
