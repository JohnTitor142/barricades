# La Mante : un insecte dressé, fin, deux faux immenses au tranchant violet, une tête en triangle et des élytres translucides.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

LEAF, MOSS, PALE = mat('chitine', (158,218,128)), mat('chitine_sombre', (74,134,92)), mat('ventre', (222,240,190))
VIOLET, PLUM, EDGE = mat('violet', (148,84,214)), mat('prune', (78,42,120)), mat('tranchant', (238,130,255), 3.5)
VEIL, EYE, DARK = mat('elytre', (176,124,240), 0.35), mat('oeil', (255,70,170), 2.5), mat('mandibule', (52,34,60))
VEIL.surface_render_method = 'BLENDED'; VEIL.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 0.62

BODY = [(0,0.85,2.25), (0,0.2,2.55), (0,-0.25,3.3), (0,-0.6,4.15)]
NECK = [(0,-0.6,4.15), (0,-0.8,4.65), (0,-1.05,5.0)]
TAIL = [(0,0.85,2.25), (0,1.85,2.0), (0,2.95,1.9), (0,4.1,2.15)]
follow(['hips','spine']); flesh('bassin', [[((0,0.9,2.2),(0.48,0.55,0.4)), ((0,0.2,2.55),(0.32,0.35,0.35))]], LEAF, 0.07, 400, PALE, rough=0.01)
follow(['spine','chest']); tube('corselet', [(0,0.25,2.5), (0,-0.25,3.3), (0,-0.62,4.2)], [0.33,0.24,0.36], LEAF, PALE, 0.34, 0.09, 9, 1.0, MOSS)
for y, z, r in ((0.0,2.9,0.3), (-0.3,3.45,0.27), (-0.55,4.05,0.38)):
    for s in (-1,1): spike((s*r*0.6,y+0.15,z), (s*(r+0.35),y+0.55,z+0.45), 0.13, VIOLET, 5, (0,0,0.1))
follow(['chest']); ball((0,-0.9,3.95), 0.19, EDGE)
follow(['neck1','neck2']); tube('cou', NECK, [0.19,0.15,0.18], MOSS, PALE, 0.25, 0.12, 8)
follow(['hips','tail1','tail2','tail3'])
tube('abdomen', TAIL, [0.42,0.72,0.58,0.08], LEAF, PALE, 0.42, 0.13, 10, 0.72, VIOLET)
for i in range(7):
    p, d, x, z = frame(TAIL, 0.14+0.12*i)
    for s in (-1,1): spike(p+x*s*(0.55-0.03*i), p+x*s*(0.95-0.05*i)+d*0.4, 0.14, VIOLET, 4, (0,0,0.05), 4, 0.4)

# --- la tête : un triangle, deux gros yeux aux coins, de longues antennes
H = at((0,-1.05,5.05), 12, 0, 0, 1.15)
def prism(name, pts, m):
    bm = bmesh.new()
    for p in pts: bm.verts.new(V(p))
    bmesh.ops.convex_hull(bm, input=bm.verts); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj(name, bm, m)
follow(['head'])
with place(H):
    prism('crane', [(-0.78,0.0,0.45), (0.78,0.0,0.45), (0,0.2,0.25), (0,-0.3,0.55), (0,-0.85,-0.35), (-0.18,-0.35,-0.35), (0.18,-0.35,-0.35), (0,-0.62,0.2)], LEAF)
    for s in (-1,1):
        flesh('globe', [[((s*0.68,-0.12,0.42),(0.33,0.3,0.36))]], EYE, 0.05, 200, rough=0)
        spike((s*0.15,-0.2,0.5), (s*0.5,0.6,1.35), 0.09, VIOLET, 4, (0,-0.35,0.25), 5)
    spike((0,-0.3,0.45), (0,0.35,1.15), 0.14, PLUM, 5, (0,-0.1,0.1), 5, 0.4, (0,1,0))
    ball((0,-0.55,0.3), 0.1, EDGE)
follow(['jaw'])
with place(H):
    for s in (-1,1): spike((s*0.14,-0.65,-0.3), (s*0.04,-0.98,-0.72), 0.11, DARK, 5, (s*0.2,-0.08,0), 4)

# --- les élytres : deux grandes et deux petites, translucides, modelées ouvertes
WINGS = {}
for s, n in ((1,'L'),(-1,'R')):
    root, tip = V((s*0.28,-0.3,3.85)), V((s*4.3,1.55,4.0))
    WINGS[f'wing_{n}'] = [tuple(root), tuple(tip)]; follow([f'wing_{n}1'])
    lead = [root, V((s*1.6,-0.35,4.5)), V((s*3.2,0.25,4.6)), tip]
    trail = [root, V((s*1.0,0.85,3.55)), V((s*2.5,1.75,3.55)), tip]
    for lay in ('ailes', 'ailes_casse'):
        layer(lay); torn = None if lay == 'ailes' else (0.95,0.5,0.62,0.3,0.55,0.25,0.45)
        web(lead, trail, VEIL, 0.0, (0,0,0), 6, 10, torn)
        tube('nervure', [curve(lead, t*(1 if not torn else 0.9)) for t in (0,0.33,0.66,1)], [0.1,0.09,0.07,0.04], PLUM, PLUM, 0.5, 0, 6)
        if not torn:
            tube('nervure', [curve(trail, t) for t in (0,0.33,0.66,1)], [0.05,0.05,0.04,0.02], VIOLET, VIOLET, 0.5, 0, 5)
            for t in (0.45,0.75): tube('veine', [root, curve(lead,t).lerp(curve(trail,t),0.5)+V((0,0,0.04)), tip], [0.04,0.04,0.02], PLUM, PLUM, 0.6, 0, 5)
            ball(curve(lead,0.72).lerp(curve(trail,0.72),0.5), 0.17, EDGE)
    layer()

LEGS, ARMS = {}, {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    LEGS[f'mid_{n}'] = [P(0.3,0.38,2.35), P(1.75,-0.35,3.15), P(2.2,-0.8,1.0), P(2.55,-1.35,0.04)]
    LEGS[f'rear_{n}'] = [P(0.32,0.85,2.25), P(1.7,1.55,3.25), P(2.05,2.35,1.05), P(2.35,3.05,0.04)]
    for k in ('mid', 'rear'):
        q = LEGS[f'{k}_{n}']; follow([f'{k}_{n}1', f'{k}_{n}2', f'{k}_{n}'])
        tube('cuisse', [q[0], q[1]], [0.2,0.12], LEAF, MOSS, 0.6, 0.06, 7); tube('jambe', [q[1], q[2]], [0.13,0.1], LEAF, MOSS, 0.6, 0.06, 7); spike(q[2], q[3], 0.13, PLUM, 5, steps=4)
        ball(q[1], 0.18, VIOLET); ball(q[2], 0.13, VIOLET)
    # --- la faux : épaule, coude bas, poignet haut, et la lame qui retombe
    a = ARMS[f'scythe_{n}'] = [P(0.4,-0.62,3.85), P(1.35,-0.75,2.95), P(1.3,-1.75,4.15), P(1.0,-3.75,1.55)]
    follow(['chest', f'scythe_{n}1', f'scythe_{n}2'])
    tube('bras', a[:2], [0.2,0.26], MOSS, PALE, 0.35, 0.1, 8); tube('avant', a[1:3], [0.28,0.22], LEAF, PALE, 0.35, 0.1, 8); ball(a[1], 0.28, VIOLET)
    for k in range(3): p = V(a[1]).lerp(V(a[2]), 0.2+0.27*k); spike(p, p+V((s*0.05,-0.55,-0.1)), 0.09, PLUM, 4)
    w, t = V(a[2]), V(a[3]); follow([f'scythe_{n}'])
    ball(w, 0.34, VIOLET)
    layer('faux')
    bend = V((0,-0.75,0.85))
    spike(w, t, 0.64, LEAF, 7, bend, 9, 0.3, (0,-0.8,0.6))
    spike(w+V((0,-0.33,0.25)), t+V((0,-0.04,-0.04)), 0.3, EDGE, 5, bend*1.08, 9, 0.3, (0,-0.8,0.6))
    spike(w+V((0,0.05,0.1)), w+V((s*0.1,0.45,1.2)), 0.22, VIOLET, 5, (0,0.25,0), 5, 0.4)
    for k in range(3): u = 0.18+0.2*k; p = w.lerp(t,u) + bend*2*u*(1-u); spike(p+V((0,0.1,-0.05)), p+V((0,0.55,-0.25)), 0.11, VIOLET, 4)
    layer('faux_casse'); mid = w.lerp(t,0.32) + bend*0.42
    spike(w, mid+V((0,-0.3,-0.1)), 0.46, LEAF, 6, bend*0.3, 4, 0.3, (0,-0.8,0.6)); spike(mid, mid+V((0,-0.15,-0.65)), 0.16, EDGE, 4, steps=2, thin=0.3)
    layer()
CHAINS = {}

b = Beast('mante', BODY, NECK, (H@V((0,0,0)), H@V((0,-0.95,-0.25))), (H@V((0,-0.55,-0.3)), H@V((0,-0.95,-0.7))), TAIL, LEGS, ARMS, WINGS, low=1.15, walk_ms=1000, lift=0.8, topple=10,
    gait={'mid_L': 0.0, 'rear_R': 0.12, 'mid_R': 0.5, 'rear_L': 0.62})
def blade(n, x=0.0, y=0.0, z=0.0, pitch=0.0, yaw=0.0):
    """La faux de ce côté : x > 0 = vers l'extérieur, pitch < 0 = la lame se lève, yaw > 0 = elle part vers l'extérieur."""
    s = 1 if n == 'L' else -1; return {f'scythe_{n}': (s*x, y, z, pitch, 0, s*yaw)}
def blades(*a, **k): return add(blade('L', *a, **k), blade('R', *a, **k))
def sway(ms):  # le balancement : le corps va et vient, la tête reste braquée sur sa proie
    s = wave(ms, 3000); c = wave(ms, 1500)
    return add(dict(side=0.55*s, bank=-5*s, neck_yaw=-16*s, head_roll=20*wave(ms,3000,0.15), hips=(0,0,0.14*c), chest=2.5*c), blade('L', 0.1*s, 0.12*c, 0.22*wave(ms,1500,0.1), -6*c), blade('R', -0.1*s, -0.12*c, -0.22*wave(ms,1500,0.1), 6*c))
b.basics(idle=sway, walk=lambda ms: add({'side': 0.18*wave(ms,1000), 'head_roll': 8*wave(ms,1000,0.2)}, blade('L', 0, 0.3*wave(ms,1000), 0.15*wave(ms,500)), blade('R', 0, -0.3*wave(ms,1000), -0.15*wave(ms,500))),
    fold=0.0, slump=add(blades(0.7, 0.2, -1.05, -74, 25), {'pitch': 8, 'neck': -24, 'head': 14, 'open': 0.45, 'tail': -5}), dead=add(blades(0.9, 0.9, -1.05, -78, 50), {'neck': -20, 'head_roll': 30, 'open': 0.25, 'tail': -6}))

def fauchage(ms, a):  # la droite fauche à ras, puis la gauche croise par-dessus
    (t1, e1), (t2, e2) = a['active']
    def cut(n, t, e, keep):
        w = bump(ms, t-750, t-330, t-90, t); c = track([(t-70,0),(e,1)], ms); h = bump(ms, t-90, t, keep, keep+450)
        return w, c*h, blade(n, 0.9*w + (1.0-2.6*c)*h, 0.5*w - (0.5+0.7*math.sin(math.pi*c))*h, 0.3*w - 1.25*h, -55*w - 64*h, 75*w + (65-135*c)*h)
    w1, c1, r = cut('R', t1, e1, t2+100); w2, c2, l = cut('L', t2, e2, e2+450)
    low = bump(ms, t1-250, t1, e2+450, a['end'])
    return add(r, l, dict(twist=-26*w1+30*c1+26*w2-30*c2, root=-8*w1+10*c1+8*w2-10*c2, pitch=14*low, chest=10*low, neck=-6*low, hips=(0.25*w1-0.3*c1-0.25*w2+0.3*c2, -0.3*(c1+c2), -0.55*low), gape=14*(w1+w2)+10*(c1+c2), open=0.25*(w1+w2), tail=10*low))
b.play('fauchage', fauchage)
def guillotine(ms, a):  # les deux faux montent au zénith, les ailes s'ouvrent, et tout tombe d'un coup
    t, e = a['active'][0]; up = track([(100,0),(t-420,1),(t-140,1.08),(t,0)], ms) if ms < t else 0; hit = track([(t-130,0),(t,1),(e+700,1),(a['end'],0)], ms); shiver = wave(ms,110)*bump(ms, t-500, t-400, t-200, t-150)
    return add(blades(0.35*up - 0.6*hit, 0.6*up - 0.75*hit, 1.25*up - 0.95*hit, -125*up - 58*hit, 10*up - 14*hit), dict(pitch=-14*up+22*hit, chest=-10*up+14*hit, neck=14*up-10*hit, head=-12*up+6*hit, hips=(0, 0.45*up-0.55*hit, 0.3*up-0.65*hit+0.04*shiver), open=up+0.2*hit, flap=20*up+8*shiver, tail=-14*up+12*hit, gape=30*up+12*hit), b.splay(hit, 0.25))
b.play('guillotine', guillotine)
def bond(ms, a):  # elle bat des ailes, bondit, pique les deux faux en avant, puis taille de gauche à droite
    t0, lock, t1 = a['flight']['from'], a['flight']['lock'], a['flight']['to']; (_, _), (t2, e2) = a['active']
    down = bump(ms, 100, t0*0.75, t0*0.85, t0+60); air = bump(ms, t0, t0+260, t1-60, t1); rise = clamp((ms-t0)/max(1, 0.45*(lock-t0))); fall = clamp((ms-lock)/(t1-lock))
    z = 4.6*(1-(1-rise)**2)*(1-fall**2.4) if t0 < ms < t1 else 0; land = track([(t1-60,0),(t1+40,1),(e2+550,1),(a['end'],0)], ms)
    wind = bump(ms, t1+80, t2-200, t2-80, t2); c = track([(t2-60,0),(e2,1)], ms); h = bump(ms, t2-90, t2, e2+350, e2+800)
    stab = land*(1-track([(t1+200,0),(t1+420,1)], ms))
    return add(dict(up=z + 0.2*wave(ms,200)*air, pitch=12*down-16*air*(1-fall)+18*land, chest=6*land, hips=(0, 0.2*down, -0.9*down-0.7*land), neck=-10*down-14*land, open=bump(ms, 150, t0*0.8, t1-80, t1+300)+0.6*wind, flap=42*wave(ms,210)*air + 12*wind, tail=18*air*(1-fall), gape=30*air*fall+18*h, twist=30*wind-34*c*h, root=12*wind-16*c*h),
        blades(0.8*air*(1-fall), 0.5*down-0.8*stab, 1.0*air*(1-fall)-0.9*stab-0.8*fall*air, -110*air*(1-fall)-72*(stab+fall*air), 20*air*(1-fall)),
        blade('R', 0.9*wind + (1.0-2.6*c)*h, 0.4*wind - (0.5+0.7*math.sin(math.pi*c))*h, -0.8*wind - 1.1*h, -60*wind - 66*h, 80*wind + (70-140*c)*h),
        blade('L', 0.5*h, -0.3*h, -0.7*h, -40*h, 40*h), b.splay(0.6*land, 0.3), {n: (0, 0.4*air, 1.3*air*(1-0.7*fall)) for n in b.limbs})
b.play('bond', bond)
def onde(ms, a):  # à chaque salve, une faux s'arme derrière l'épaule et lance son tranchant ; la dernière fois, les deux
    vs = [v['at'] for v in a['shoots']['volleys']]; p = dict(); poses = []
    for i, t in enumerate(vs):
        both = i == len(vs)-1
        for n in (('L','R') if both else (('R',) if i%2 == 0 else ('L',))):
            w = bump(ms, t-650, t-260, t-90, t); h = bump(ms, t-90, t+20, t+200, t+520); s = 1 if n == 'L' else -1
            poses.append(add(blade(n, 0.5*w-0.9*h, 0.8*w-1.0*h, 0.6*w-0.9*h, -125*w-28*h, 35*w-35*h), {'twist': s*22*w - s*20*h, 'root': s*7*w - s*7*h, 'gape': 10*w+28*h, 'pitch': -5*w+9*h, 'hips': (0, 0.25*w-0.35*h, -0.2*h)}))
    ready = bump(ms, 150, 650, vs[-1]+200, a['end'])
    return add(dict(open=0.75*ready, flap=10*ready*wave(ms,240), neck=6*ready, tail=-8*ready), *poses)
b.play('onde', onde)
def tourbillon(ms, a):  # faux tendues à l'horizontale, ailes ouvertes, elle tourne sur elle-même
    t = a['active'][0][0]; k = bump(ms, 150, t-500, t+350, t+800)
    return add(blades(0.9*k, 0.75*k, -2.0*k, -55*k, 85*k), {'open': 0.9*k, 'pitch': 8*k, 'hips': (0,0,-0.35*k)})
b.spin('tourbillon', extra=tourbillon)
bpy.data.actions.remove(bpy.data.actions['rage'])  # le cri commun, remplacé par le sien : faux levées en croix
b.roar('rage', extra=lambda ms, a: (lambda k: add(blades(0.9*k, 0.3*k, 0.9*k, -90*k, 55*k), {'flap': 14*k*wave(ms,160)}))(bump(ms, 500, 820, 1850, 2400)))
b.finish(('head','scythe_L','scythe_R'))
