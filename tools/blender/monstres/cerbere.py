# Le Cerbère : un molosse noir à trois têtes, des braises sous la peau, des chaînes brisées au cou, un serpent pour queue.
# python tools/blender/monstres/cerbere.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

FUR, SOOT, CHEST = mat('pelage', (58,46,52)), mat('suie', (30,24,30)), mat('poitrail', (104,50,42))
EMBER, FIRE, EYE = mat('braise', (255,104,20), 1.8), mat('flamme', (255,188,46), 2.4), mat('oeil', (255,56,30), 4)
IRON, FANG, MOUTH, HORN = mat('fer', (150,158,176)), mat('croc', (240,228,204)), mat('gueule', (200,52,28), 0.6), mat('corne', (196,176,150))
SNAKE, SCALE = mat('serpent', (62,112,62)), mat('serpent_ventre', (206,190,96))

BODY = [(0,1.6,2.05), (0,0.65,2.2), (0,-0.35,2.55), (0,-0.95,2.75)]
# cou et tête de chaque côté : '' au milieu, b à sa gauche, c à sa droite
NECKS = {'': [(0,-0.95,2.9), (0,-1.45,3.55), (0,-1.75,3.95)], 'b': [(0.55,-0.85,2.7), (1.3,-1.4,2.95), (1.7,-1.75,3.05)], 'c': [(-0.55,-0.85,2.7), (-1.3,-1.4,2.95), (-1.7,-1.75,3.05)]}
HEADS = {'': at(NECKS[''][-1], 8, 0, 0, 1.12), 'b': at(NECKS['b'][-1], 6, 17, 4, 0.98), 'c': at(NECKS['c'][-1], 6, -17, -4, 0.98)}
TAIL = [(0,1.75,2.2), (0,2.75,2.05), (0,3.6,2.4), (0,4.05,3.2), (0,4.05,4.05), (0,4.55,4.55)]
# les chaînes brisées pendent sous chaque collier
def under(s): a, b = V(NECKS[s][0]), V(NECKS[s][1]); p = a.lerp(b, 0.65); return p + V((0, -0.5, -0.45))
CHAINS = {f'link{s}': [tuple(under(s) + V((0,-0.05*i,-0.42*i))) for i in range(4)] for s in NECKS}
HANG = {f'link{s}': f'neck1{s}' for s in NECKS}
LEGS = {}
random.seed(3)

trunk = ['hips','spine','chest']
follow(trunk)
flesh('tronc', [[((0,1.6,2.05),(0.82,0.72,0.74)), ((0,0.65,2.1),(0.72,0.8,0.7)), ((0,-0.3,2.5),(1.18,0.85,1.05)), ((0,-0.85,2.6),(1.1,0.65,0.95))]], FUR, 0.11, 900, CHEST, 0.02, -0.35)
def crack(pts, r, lift=(0,0,0)):
    """Fissure de braise sur la peau : un zigzag de pointes lumineuses."""
    for a, b in zip(pts, pts[1:]): spike(a, b, r, EMBER, 4, lift, 3, 0.45)
for s in (-1,1):
    follow(['chest']); crack([(s*1.08,-0.7,3.05), (s*1.22,-0.35,2.65), (s*1.14,-0.1,2.9), (s*1.12,0.2,2.45)], 0.13, (s*0.08,0,0))
    crack([(s*1.2,-0.35,2.65), (s*1.14,-0.55,2.25)], 0.09)
    follow(['hips']); crack([(s*0.78,1.1,2.55), (s*0.88,1.4,2.2), (s*0.85,1.65,2.4), (s*0.78,1.95,2.0)], 0.11, (s*0.07,0,0))
for k in range(11):  # échine : une crête de flammes
    y = -0.85 + 0.25*k; z = track([(-0.85,3.5), (-0.3,3.55), (0.65,2.82), (1.6,2.75), (1.9,2.6)], y); follow(['chest'] if y < 0.1 else ['spine'] if y < 1.1 else ['hips'])
    L = 0.75 - 0.035*k + 0.2*(k%2)
    spike((0,y,z-0.2), (0,y+0.55*L,z+L), 0.2, EMBER, 5, (0,-0.1,0.12), 5, 0.4, (1,0,0)); spike((0,y-0.08,z-0.2), (0,y+0.2*L,z+0.55*L), 0.11, FIRE, 4, (0,-0.05,0.06), 4, 0.5, (1,0,0))
    for s in (-1,1): spike((s*0.25,y+0.1,z-0.25), (s*0.55,y+0.55*L,z+0.45*L), 0.13, SOOT, 4)

def ring(c, r, thick, normal, m, n=10, sides=5):
    q = V(normal).normalized().to_track_quat('Z','Y'); bm = bmesh.new(); rows = []
    for i in range(n):
        a = 2*math.pi*i/n; o = V((math.cos(a), math.sin(a), 0))
        rows.append([bm.verts.new(V(c) + q @ (o*(r + thick*math.cos(2*math.pi*k/sides)) + V((0,0,thick*math.sin(2*math.pi*k/sides))))) for k in range(sides)])
    for i in range(n):
        for k in range(sides): bm.faces.new((rows[i][k], rows[(i+1)%n][k], rows[(i+1)%n][(k+1)%sides], rows[i][(k+1)%sides]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj('pointe', bm, m)

for s, pts in NECKS.items():
    sx = {'':0, 'b':1, 'c':-1}[s]
    follow(['chest', f'neck1{s}', f'neck2{s}'])
    flesh('cou', [[(V(pts[0])+V((-0.2*sx,0.15,-0.1)),0.62 if sx else 0.72), (pts[1],0.46 if sx else 0.52), (pts[2],0.42 if sx else 0.46)]], FUR, 0.085, 270, rough=0.02)
    p, d, x, z = frame(pts, 0.55); R = 0.52 if sx else 0.6
    follow([f'neck1{s}'])
    layer('colliers'); ring(p, R, 0.13, d, IRON, 12, 4)
    for k in range(7):
        a = 2*math.pi*k/7 + 0.4; o = x*math.cos(a) + z*math.sin(a); spike(p+o*R, p+o*(R+0.42), 0.11, IRON, 4)
    layer('colliers_casse'); ring(p, R*0.96, 0.07, d, SOOT, 12, 4); ring(p+V((0,0,-R)), 0.14, 0.05, (1,0,0), IRON, 7, 3)
    layer()
    follow([f'link{s}_{i}' for i in (1,2,3)])
    c = CHAINS[f'link{s}']
    for i in range(3):
        for j in (0.25,0.75): q = V(c[i]).lerp(V(c[i+1]), j); ring(q, 0.14, 0.05, (1,0,0) if (j > 0.5) else (0,1,0), IRON, 7, 3)

def head(s):
    follow([f'head{s}'])
    with place(HEADS[s]):
        flesh('crane', [[((0,0.05,0.1),(0.5,0.45,0.43))], [((0,-0.55,0.05),(0.34,0.45,0.26)), ((0,-1.0,0.04),(0.28,0.26,0.22))], [((-0.3,-0.15,-0.08),(0.25,0.3,0.25))], [((0.3,-0.15,-0.08),(0.25,0.3,0.25))]], FUR, 0.065, 260, rough=0.008)
        flesh('palais', [[((0,-0.72,-0.13),(0.22,0.45,0.08))]], MOUTH, 0.05, 50, rough=0)
        spike((0,-1.2,0.2), (0,-1.34,0.04), 0.17, SOOT, 6, (0,-0.02,0.03), 3, 0.7, (1,0,0))
        for x in (-1,1):
            ball((x*0.27,-0.47,0.26), 0.095, EYE)
            spike((x*0.1,-0.6,0.33), (x*0.55,-0.25,0.52), 0.13, SOOT, 4, (0,-0.06,0.04), 4, 0.6)
            spike((x*0.34,0.15,0.42), (x*0.66,0.42,0.98), 0.21, SOOT, 5, (x*0.06,0,0), 5, 0.4, (1,0,0)); spike((x*0.4,0.14,0.5), (x*0.6,0.33,0.86), 0.09, EMBER, 4, thin=0.4, wide=(1,0,0))
            for k, (yy, L) in enumerate(((-1.08,0.34), (-0.82,0.18), (-0.6,0.16))): spike((x*0.22,yy,-0.08), (x*0.23,yy-0.04,-0.08-L), 0.07 if k == 0 else 0.05, FANG, 4)
            for k in range(2): spike((x*0.42,0.05+0.18*k,-0.1-0.1*k), (x*(0.85-0.08*k),0.45+0.2*k,-0.28-0.18*k), 0.17, SOOT if k else FUR, 4, (x*0.1,0,0), 4, 0.4)
        layer('colliers')
        for x in (-1,1): spike((x*0.2,-0.12,0.46), (x*0.55,-0.28,1.12), 0.14, HORN, 6, (x*0.24,0.2,0.02), 7)
        layer('colliers_casse')
        for x in (-1,1): spike((x*0.2,-0.12,0.46), (x*0.32,-0.15,0.68), 0.14, HORN, 6, steps=2)
        layer()
        follow([f'jaw{s}'])
        flesh('machoire', [[((0,-0.15,-0.33),(0.3,0.3,0.14)), ((0,-0.65,-0.34),(0.22,0.32,0.1)), ((0,-1.0,-0.33),(0.2,0.16,0.09))]], FUR, 0.05, 150, rough=0)
        flesh('langue', [[((0,-0.65,-0.24),(0.16,0.4,0.05))]], MOUTH, 0.045, 40, rough=0)
        for x in (-1,1):
            for yy, L in ((-1.02,0.26), (-0.72,0.13)): spike((x*0.18,yy,-0.27), (x*0.2,yy-0.02,-0.27+L), 0.055, FANG, 4)
for s in NECKS: head(s)

for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    h = LEGS[f'hand_{n}'] = [P(0.95,-0.7,2.5), P(1.3,-0.4,1.45), P(1.28,-0.85,0.6), P(1.28,-1.3,0.18)]
    f = LEGS[f'foot_{n}'] = [P(0.68,1.5,2.1), P(1.02,0.9,1.35), P(1.02,2.0,0.72), P(1.02,1.55,0.16)]
    follow(['chest', f'hand_{n}1', f'hand_{n}2']); flesh('epaule', [[(h[0],(0.46,0.55,0.6)),(h[1],0.36)], [(h[1],0.36),(h[2],0.28)]], FUR, 0.09, 300, rough=0.02)
    follow([f'hand_{n}2']); ring(V(h[1]).lerp(V(h[2]),0.75), 0.33, 0.08, V(h[2])-V(h[1]), IRON, 12, 4)
    crack([V(h[0])+V((s*0.46,-0.1,0)), V(h[1])+V((s*0.36,0.05,0.25)), V(h[1])+V((s*0.33,-0.15,-0.1))], 0.09, (s*0.05,0,0))
    follow([f'hand_{n}']); flesh('patte', [[(h[2],0.28),((h[3][0],h[3][1]-0.05,0.24),(0.44,0.48,0.28))]], FUR, 0.07, 160)
    for dx in (-0.3,-0.1,0.1,0.3): spike((h[3][0]+dx,h[3][1]-0.36,0.24), (h[3][0]+dx*1.25,h[3][1]-0.85,0.01), 0.1, FANG, 4, (0,0,0.2))
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('cuisse', [[(f[0],(0.42,0.62,0.58)),(f[1],0.33)], [(f[1],0.3),(f[2],0.19)]], FUR, 0.09, 270, rough=0.02)
    follow([f'foot_{n}']); flesh('pied', [[(f[2],0.19),((f[3][0],f[3][1]+0.05,0.2),(0.31,0.38,0.2))]], FUR, 0.07, 140)
    for dx in (-0.19,0,0.19): spike((f[3][0]+dx,f[3][1]-0.22,0.18), (f[3][0]+dx,f[3][1]-0.6,0.01), 0.075, FANG, 4, (0,0,0.12))

# --- la queue : un serpent, sa tête au bout ; tranché à mi-longueur
tails = [f'tail{i}' for i in range(1,6)]
follow(tails); tube('queue', TAIL[:3], [0.34,0.24,0.22], SNAKE, SCALE, 0.3, 0.12, 9)
layer('queue'); follow(tails); tube('serpent', TAIL[2:], [0.22,0.2,0.18,0.2], SNAKE, SCALE, 0.3, 0.12, 9)
follow(['tail5'])
e = V(TAIL[-1]); S = at(e, -5, 180, 0, 1.0)
with place(S):
    flesh('tete_serpent', [[((0,0,0),(0.3,0.3,0.24)), ((0,-0.4,0.02),(0.4,0.34,0.2)), ((0,-0.8,0),(0.2,0.22,0.13))]], SNAKE, 0.05, 260, rough=0.01)
    for x in (-1,1):
        ball((x*0.27,-0.5,0.14), 0.09, EYE); spike((x*0.12,-0.85,-0.05), (x*0.15,-0.95,-0.5), 0.065, FANG, 4, (0,-0.1,0))
        spike((x*0.22,-0.1,0.1), (x*0.75,0.25,0.3), 0.3, SNAKE, 5, (0,0,0), 4, 0.2, (0,1,0))  # capuchon
    spike((0,-0.95,-0.04), (0,-1.4,-0.1), 0.045, MOUTH, 4)
    flesh('machoire_serpent', [[((0,-0.25,-0.22),(0.22,0.25,0.08)), ((0,-0.7,-0.24),(0.14,0.2,0.06))]], SCALE, 0.04, 100, rough=0)
layer('queue_casse'); follow(['tail2']); spike(TAIL[2], V(TAIL[2])+(V(TAIL[2])-V(TAIL[1]))*0.25, 0.25, MOUTH, 7, steps=2); layer()

jaws = lambda s: (tuple(HEADS[s]@V((0,-0.15,-0.2))), tuple(HEADS[s]@V((0,-1.1,-0.33))))
headbone = lambda s: (tuple(HEADS[s]@V((0,0,0))), tuple(HEADS[s]@V((0,-1.25,0.03))))
b = Beast('cerbere', BODY, NECKS[''], headbone(''), jaws(''), TAIL, LEGS, chains=CHAINS, hang=HANG, heads={s: (NECKS[s], headbone(s), jaws(s)) for s in 'bc'},
    low=0.95, walk_ms=1000, lift=0.6, topple=12, gait={'hand_L': 0.0, 'foot_R': 0.04, 'hand_R': 0.5, 'foot_L': 0.54})

def idle(ms):  # chaque tête vit sa vie : l'une flaire, l'autre gronde, la troisième guette
    return dict(neck=-4*max(0,wave(ms,3000)), head=10*max(0,wave(ms,1500)), neck_yaw=14*wave(ms,3000,0.15), neck_yawb=18*wave(ms,1500,0.4)+6, neck_yawc=16*wave(ms,3000,0.65)-6,
        neckb=12*wave(ms,3000,0.5), neckc=-14*max(0,wave(ms,1500,0.2)), headb=-8*wave(ms,1500), headc=14*max(0,wave(ms,3000,0.3)), gapeb=3+16*max(0,wave(ms,1000)), gapec=3+12*max(0,wave(ms,1500,0.5)), tail=5*wave(ms,1500), whip=12*wave(ms,1000))
def walking(ms):  # trot de molosse : les têtes dodelinent à contretemps
    W = b.walk_ms; return dict(up=0.14*abs(wave(ms,W)), neck=-8+6*wave(ms,W/2), neckb=-6+9*wave(ms,W/2,0.33), neckc=-6+9*wave(ms,W/2,0.66), head=8, neck_yawb=8+7*wave(ms,W,0.3), neck_yawc=-8+7*wave(ms,W,0.7), gapeb=10, gapec=6, whip=12*wave(ms,W,0.3))
b.basics(idle=idle, walk=walking, stride=1.0, slump=dict(neckb=-6, neckc=8, neck_yawb=30, neck_yawc=-18, head_rollc=-40, tail=-20), dead=dict(neckb=-10, neck_yawb=20, neck_yawc=-24, head_rollb=30, tail=-26))
bpy.data.actions.remove(bpy.data.actions['rage'])
def howl(ms, a):  # les trois hurlent ensemble, chacune de son côté
    k = bump(ms, 560, 820, 1800, 2200); return dict(neck_yawb=34*k, neck_yawc=-34*k, neckb=8*k, neckc=8*k, neck=16*k, gape=8*k)
b.roar('rage', extra=howl)

def bites(ms, a):  # à sa droite, à sa gauche, puis au milieu : la tête qui frappe se jette, les autres s'effacent
    out = []
    for i, ((t0, t1), s) in enumerate(zip(a['active'], ('c', 'b', ''))):
        side = {'c': -1, 'b': 1, '': 0}[s]; wind = bump(ms, t0-600, t0-250, t0-110, t0+10); hit = track([(t0-110,0),(t0+10,1),(t1+120,1),(t1+420,0)], ms)
        out.append({f'neck{s}': 30*wind-42*hit, f'curl{s}': 16*wind-10*hit, f'head{s}': -14*wind+14*hit, f'neck_yaw{s}': (26*side*wind - 24*side*hit), f'gape{s}': track([(t0-520,0),(t0-200,44),(t0-30,50),(t0+40,0)], ms)})
        out.append(dict(hips=(0.2*side*(wind-hit), 0.35*wind-(1.0 if not side else 0.75)*hit, -0.1*wind-0.2*hit), twist=14*side*wind-16*side*hit, roll=3*side*(wind-hit), pitch=-3*wind+4*hit))
        out.append(b.keep(0.6*hit))
    base = {f'{k}{s}': 0 for s in ('', 'b', 'c') for k in ('neck','curl','head','neck_yaw','gape')}
    p = add(base, *out)
    for s, y in (('b', 6), ('c', -6)): p[f'neck_yaw{s}'] += y*bump(ms, 200, 600, 2500, 3300)
    return p
b.play('morsures', bites)
def spitting(ms, a):  # chacune son tour : elle se cabre en arrière, puis crache
    vs = [v['at'] for v in a['shoots']['volleys']]; p = {f'{k}{s}': 0 for s in ('', 'b', 'c') for k in ('neck','curl','head','neck_yaw','gape')}
    body = []
    for i, (t, s) in enumerate(zip(vs, ('', 'b', 'c'))):
        side = {'c': -1, 'b': 1, '': 0}[s]; who = ('', 'b', 'c') if i == 2 else (s,)  # la dernière salve : les trois ensemble
        full = bump(ms, t-520, t-200, t-90, t+10); out = bump(ms, t-90, t, t+110, t+350)
        for w in who:
            p[f'neck{w}'] += 26*full-16*out; p[f'curl{w}'] += 16*full-6*out; p[f'head{w}'] += -24*full+6*out; p[f'gape{w}'] += 14*full+46*out; p[f'neck_yaw{w}'] += -{'c': -1, 'b': 1, '': 0}[w]*14*out
        body.append(dict(hips=(-0.15*side*out, 0.3*full-0.35*out, -0.15*full), chest=-7*full+5*out, twist=10*side*full, tail=14*out))
    return add(p, *body)
b.play('boules', spitting)
def breath(ms, a):  # pattes écartées, les trois gueules inspirent au ciel puis balaient d'un bord à l'autre
    t0, t1 = a['active'][0]; end = a['end']; full = bump(ms, 150, t0-500, t0-220, t0); low = track([(t0-200,0),(t0,1),(t1+200,1),(end,0)], ms)
    k = clamp((ms-t0)/(t1-t0)); s = (track([(0,0),(t0-500,1),(t0,1)], ms) - 2*k) if ms < t1 else track([(t1,-1),(end,0)], ms); shake = wave(ms,120)*bump(ms,t0,t0+100,t1-100,t1)
    return add(dict(root=22*s, neck_yaw=16*s, neck_yawb=16*s+14*low-10*full, neck_yawc=16*s-14*low+10*full, neck=26*full-24*low, neckb=14*full-4*low, neckc=14*full-4*low, curl=10*full, head=-30*full+6*low+2*shake,
        gape=track([(0,3),(t0-300,10),(t0-40,44),(t1,44),(t1+250,8),(end,3)], ms), hips=(0, 0.35*full-0.3*low, -0.15*full-0.35*low), chest=-10*full+5*low, tail=20*full-8*low, tail_yaw=-24*s), b.splay(low*0.6, 0.45))
b.play('souffle', breath)
def pyre(ms, a):  # les trois hurlent au ciel, il se dresse, puis frappe le sol des deux pattes : la braise jaillit
    t = a['active'][0][0]; end = a['end']; up = track([(150,0),(t-600,1),(t-200,1.1),(t,-0.15),(t+200,0),(end,0)], ms); u = max(0, up); slam = bump(ms, t-60, t, t+600, t+1200); sh = wave(ms,110)*bump(ms,t-700,t-500,t-250,t-150)
    return add(dict(pitch=-22*u+9*slam, hips=(0, 0.6*u, 0.4*u-0.55*slam), chest=-8*u+8*slam, neck=18*u-26*slam, neckb=12*u-10*slam, neckc=12*u-10*slam, neck_yawb=24*u+20*slam, neck_yawc=-24*u-20*slam,
        head=-42*u+20*slam+3*sh, gape=44*u+30*slam, tail=30*u-6*slam), b.both('hand', 0.45*slam+0.1*u, -0.3*u-0.4*slam, 1.8*u, -30*u), b.splay(slam*0.5, 0.3))
b.play('brasier', pyre)
def strike(ms, a):  # derrière : le serpent se love, puis fauche en mordant
    t0, t1 = a['active'][0]
    return dict(neck_yawb=30*bump(ms, 200, 600, 1800, 2400), neck_yawc=-10*bump(ms, 200, 600, 1800, 2400), tails=[-18*k*bump(ms, 300, 750, t1+250, t1+800) for k in (0.3,0.9,1.3,1.4,1.2)])
b.sweep_tail('queue', first=1, coil=85, lash=100, low=22, extra=strike)
def drift(ms, a):  # au bout de la course, l'arrière-train chasse : le demi-tour se prépare
    r = a['rush']; t1 = r['to']; k = bump(ms, t1, t1+260, t1+r['skid'], a['end']); run = bump(ms, r['from']-60, r['from']+60, t1, t1+180)
    return dict(root=42*k, bank=-7*k, neck_yaw=-30*k, neck_yawb=-34*k+10*run, neck_yawc=-30*k-10*run, neckb=-4*run, neckc=-4*run, gapeb=30*run*max(0,wave(ms,500)), gapec=30*run*max(0,wave(ms,500,0.5)), tail=14*run)
b.charge('ruee', stoop=20, gallop=1.0, beat=380, gape=22, extra=drift)
b.finish(('head','headb','headc','tail5','hand_L'))
