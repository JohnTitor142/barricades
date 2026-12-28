# Le Crapaud : une boule verte énorme, une gueule plus large que le corps, des pustules violettes, une couronne de nénuphars.
# python tools/blender/monstres/crapaud.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SKIN, DARK, BELLY = mat('peau', (104,138,54)), mat('tache', (62,86,40)), mat('ventre', (228,204,128))
WART, HALO, EYE, PUPIL = mat('pustule', (190,88,240), 2.6), mat('bourrelet', (108,62,132)), mat('oeil', (255,184,36), 2), mat('pupille', (24,18,16))
MOUTH, TONGUE, LIP, CLAW = mat('gueule', (120,32,56)), mat('langue', (232,92,130)), mat('levre', (50,62,32)), mat('griffe', (236,214,150))
LILY, VEIN, PETAL, HEART = mat('nenuphar', (46,158,96)), mat('nervure', (156,214,110)), mat('petale', (250,150,196), 0.3), mat('coeur', (255,220,70), 1.5)

BODY = [(0,1.7,1.35), (0,0.8,1.85), (0,-0.1,2.2), (0,-0.7,2.35)]
HEAD = ((0,-0.7,2.35), (0,-2.6,2.35)); JAW = ((0,-0.3,1.75), (0,-2.6,1.55))
# trois os qui gonflent les flancs et le dos, un pour la poche de la gorge
SACS = {'puffT': [(0,0.9,2.6), (0,0.9,3.4)], 'puffL': [(1.2,0.6,1.7), (2.1,0.6,1.7)], 'puffR': [(-1.2,0.6,1.7), (-2.1,0.6,1.7)], 'throat': [(0,-1.3,1.25), (0,-2.2,1.0)]}
TONG = [(0,-0.8-0.23*i,1.72) for i in range(7)]  # repliée dans la gueule ; Toad.pose l'étire
CHAINS = {**SACS, 'tongue': TONG}; HANG = {'puffT': 'spine', 'puffL': 'spine', 'puffR': 'spine', 'throat': 'jaw', 'tongue': 'jaw'}
LEGS = {}

trunk = ['hips','spine','chest','puffT_1','puffL_1','puffR_1']
follow(trunk)
flesh('tronc', [[((0,1.6,1.45),(1.45,1.1,1.05)), ((0,0.7,1.95),(1.75,1.35,1.4)), ((0,-0.25,2.15),(1.55,1.1,1.15))]], SKIN, 0.12, 1100, BELLY, 0.02, -0.35)

def pad(c, r, normal, notch, m, turn=0.0):
    """Feuille ronde fendue, avec ses nervures claires."""
    q = V(normal).normalized().to_track_quat('Z', 'Y'); P = lambda a, k, z: V(c) + q @ V((math.cos(a)*r*k, math.sin(a)*r*k, z))
    bm = bmesh.new(); n = 14; angles = [turn + notch + (2*math.pi - 2*notch)*i/n for i in range(n+1)]
    for z in (0, 0.09):
        mid = bm.verts.new(P(0, 0, z+0.04)); rim = [bm.verts.new(P(a, 1, z + 0.16*(z > 0))) for a in angles]
        for a, b in zip(rim, rim[1:]): bm.faces.new((mid, a, b))
    bm.verts.ensure_lookup_table()
    o = n+2
    for i in range(1, n+1): bm.faces.new((bm.verts[i], bm.verts[i+1], bm.verts[o+i+1], bm.verts[o+i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); obj('pointe', bm, m)
    for a in angles[2:-1:3]: spike(P(0,0,0.15), P(a, 0.9, 0.22), 0.07*r, VEIN, 4)

# --- pustules du dos : de grosses ampoules violettes cerclées
random.seed(11)
WARTS = [(0,1.5,2.5,0.42), (0.85,1.0,2.95,0.38), (-0.8,1.15,2.85,0.34), (0.15,0.35,3.35,0.46), (-1.05,0.2,2.95,0.4), (1.3,0.15,2.7,0.34), (0.6,2.05,2.2,0.28), (-0.65,2.0,2.2,0.3), (1.6,1.05,2.2,0.3), (-1.6,0.95,2.15,0.33)]
for x,y,z,r in WARTS:
    n = V((x*0.8, (y-0.8)*0.7, z-1.6)).normalized(); c = V((x,y,z)); rule = ['spine','puffT_1','puffL_1' if x > 0 else 'puffR_1'] if y < 1.5 else ['hips','spine']
    follow(rule)
    flesh('socle', [[(c-n*0.22,r*1.12)]], HALO, 0.08, 60, rough=0.02)
    layer('pustules'); ball(c+n*0.02, r*0.86, WART)
    for k in range(2): ball(c + n*r*0.5 + V((random.uniform(-.3,.3), random.uniform(-.3,.3), 0.05))*r*2.2, r*0.32, WART)
    layer('pustules_casse'); spike(c-n*0.1, c+n*0.16, r*0.7, DARK, 7, steps=2)
    layer()
for x,y,z in ((0.5,0.9,3.27), (-0.45,0.6,3.3), (1.45,0.75,2.55), (-1.4,1.45,2.35), (0.05,2.3,2.05), (-1.65,0.35,2.4)):  # taches sombres
    follow(['spine','hips']); flesh('tache', [[((x,y,z-0.14),(0.34,0.36,0.16))]], DARK, 0.07, 80, rough=0.01)

# --- pattes : petites devant, cuisses énormes repliées derrière, palmes
def toes(tip, s, spread, long, r):
    for k in (-1,0,1):
        end = V((tip[0]+s*(k*spread+0.1), tip[1]-long*(1-0.2*abs(k)), 0.06)); spike((tip[0],tip[1]+0.15,0.2), end, r, SKIN, 6, (0,0,0.18), 5); ball(end, r*0.55, CLAW)
    web((V((tip[0],tip[1],0.12)), V((tip[0]+s*(0.1-spread),tip[1]-long*0.75,0.07))), (V((tip[0],tip[1],0.12)), V((tip[0]+s*(0.1+spread),tip[1]-long*0.75,0.07))), DARK, 0.3, (0,0,0), 2, 4)
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    h = LEGS[f'hand_{n}'] = [P(1.2,-0.6,1.55), P(2.05,-0.55,0.95), P(1.95,-1.25,0.4), P(1.95,-1.8,0.14)]
    f = LEGS[f'foot_{n}'] = [P(1.15,1.45,1.3), P(2.45,0.35,1.65), P(2.35,1.95,0.45), P(2.65,0.7,0.14)]
    follow(['chest', f'hand_{n}1', f'hand_{n}2']); flesh('bras', [[(h[0],0.48),(h[1],0.3)], [(h[1],0.3),(h[2],0.24)]], SKIN, 0.08, 240, BELLY)
    follow([f'hand_{n}']); flesh('main', [[(h[2],0.24),(h[3],(0.34,0.3,0.14))]], SKIN, 0.07, 140); toes(h[3], s, 0.34, 0.55, 0.15)
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('cuisse', [[(f[0],0.55),(((f[0][0]+f[1][0])/2,(f[0][1]+f[1][1])/2,(f[0][2]+f[1][2])/2+0.05),(0.75,0.8,0.7)),(f[1],0.42)], [(f[1],0.38),(f[2],0.24)]], SKIN, 0.09, 420, BELLY)
    for y, z, r in ((0.95,2.12,0.24), (0.5,2.1,0.18)): flesh('tache', [[((s*(1.75+0.3*(1-y)),y,z),(r,r*1.3,r*0.6))]], DARK, 0.06, 60, rough=0.01)
    follow([f'foot_{n}']); flesh('pied', [[(f[2],0.25),(((f[2][0]+f[3][0])/2,1.2,0.2),(0.3,0.5,0.17)),(f[3],(0.36,0.4,0.14))]], SKIN, 0.08, 220); toes(f[3], s, 0.45, 0.8, 0.17)

# --- tête : un grand couvercle plat plus large que le corps, et la mâchoire en cuvette
def arc(y0, w, depth, z, n=12): return [(w*math.sin(a), y0 - depth*math.cos(a), z) for a in (math.pi*(i/n-0.5)*1.1 for i in range(n+1))]
follow(['head'])
flesh('crane', [[((0,-0.85,2.35),(1.6,0.85,0.7))], [((0,-1.5,2.2),(2.3,1.05,0.47))], [((-1.55,-1.15,2.2),(0.8,0.75,0.45))], [((1.55,-1.15,2.2),(0.8,0.75,0.45))]], SKIN, 0.09, 700, rough=0.008)
flesh('palais', [[((0,-1.45,1.93),(1.95,0.92,0.16))]], MOUTH, 0.08, 220, rough=0)
RIM = arc(-1.25, 2.32, 1.35, 1.88)
tube('levre', RIM, [0.1,0.14,0.14,0.14,0.1], LIP, LIP, 0.6, 0.02, 6)
for s in (-1,1):
    c = V((s*1.05,-1.35,2.9))
    flesh('orbite', [[(c+V((0,0.12,-0.12)),(0.56,0.56,0.5))]], SKIN, 0.07, 110, rough=0.005)
    ball(c+V((s*0.08,-0.2,0.08)), 0.42, EYE); ball(c+V((s*0.1,-0.58,0.1)), 0.16, PUPIL); spike(c+V((s*0.1-0.24,-0.56,0.1)), c+V((s*0.1+0.24,-0.56,0.1)), 0.09, PUPIL, 4)
    spike(c+V((-s*0.35,-0.3,0.42)), c+V((s*0.55,-0.1,0.36)), 0.2, DARK, 6, (0,-0.18,0.2), 6)  # paupière lourde
    ball((s*0.35,-2.5,2.45), 0.09, LIP)
    spike((s*2.0,-1.0,1.95), (s*2.3,-0.75,2.2), 0.2, DARK, 5)
# la couronne : des nénuphars et leur fleur
layer('couronne')
pad((0,-0.75,3.15), 0.78, (0,0.15,1), 0.3, LILY, 1.6)
pad((-0.95,-0.45,2.98), 0.55, (-0.55,0.2,1), 0.35, LILY, 3.6); pad((0.95,-0.45,2.98), 0.55, (0.55,0.2,1), 0.35, LILY, 0.2)
pad((0,-0.1,3.05), 0.5, (0,0.7,1), 0.35, LILY, 4.7)
for k in range(8):
    a = k*math.pi/4; o = V((math.cos(a), math.sin(a), 0))
    spike(V((0,-0.8,3.3))+o*0.1, V((0,-0.8,3.3))+o*0.62+V((0,0,0.58)), 0.22, PETAL, 5, o*0.22+V((0,0,-0.1)), 5, 0.4, (-o.y,o.x,0))
    if k%2 == 0: spike(V((0,-0.8,3.35)), V((0,-0.8,3.35))+o*0.26+V((0,0,0.8)), 0.16, PETAL, 5, o*0.14, 5, 0.45, (-o.y,o.x,0))
ball((0,-0.8,3.55), 0.24, HEART)
for s in (-1,1): spike((s*1.2,-0.5,2.9), (s*2.05,-0.4,1.7), 0.06, LILY, 4, (s*0.55,0,0.5), 6)  # tiges qui pendent
layer('couronne_casse')
pad((-0.45,-0.7,3.08), 0.38, (-0.2,0.15,1), 1.1, LILY, 2.6); spike((0,-0.8,3.0), (0.12,-0.85,3.45), 0.09, VEIN, 5); spike((0.4,-0.5,3.0), (0.65,-0.4,3.25), 0.08, VEIN, 5)
layer()

follow(['jaw','throat_1'])
flesh('machoire', [[((0,-0.85,1.5),(1.55,0.75,0.45))], [((0,-1.5,1.55),(2.12,0.98,0.33))], [((0,-1.45,1.15),(1.6,0.95,0.55))]], BELLY, 0.09, 550, rough=0.008)
follow(['jaw'])
flesh('plancher', [[((0,-1.45,1.72),(1.8,0.88,0.17))]], MOUTH, 0.08, 200, rough=0)
tube('levre_bas', arc(-1.3, 2.14, 1.22, 1.77), [0.08,0.11,0.11,0.11,0.08], LIP, LIP, 0.6, 0.02, 6)
for x in (-1.5,-0.9,0.9,1.5): spike((x,-2.35+0.22*abs(x),1.82), (x*1.02,-2.42+0.22*abs(x),2.08), 0.09, CLAW, 4)
follow([f'tongue_{i}' for i in range(1,7)])
tube('langue', TONG, [0.3,0.22,0.2,0.22], TONGUE, TONGUE, 0.14, 0.04, 8, 0.7)
follow(['tongue_6']); flesh('bout', [[(TONG[-1],(0.42,0.34,0.24))]], TONGUE, 0.06, 140, rough=0.01)

class Toad(Beast):
    """puff : 1 = flancs et dos gonflés ; sac : 1 = poche de la gorge pleine ; lick : longueur de langue sortie (unités) ; aim : de quel côté elle part (degrés, > 0 = sa gauche)."""
    def pose(self, ms=0.0, **p):
        puff, sac, lick, drop, aim = p.pop('puff', 0), p.pop('sac', 0), p.pop('lick', 0), p.pop('drop', 0), math.radians(p.pop('aim', 0))
        super().pose(ms, **p); r = self.rig
        for n in (*SACS, 'tongue'):
            for b in self.links[n]: r.turn(b); r.move(b, (0,0,0))
        r.move('puffT_1', (0,0,1.1*puff)); r.move('puffL_1', (0.95*puff,0,0.2*puff)); r.move('puffR_1', (-0.95*puff,0,0.2*puff)); r.move('throat_1', (0,-0.55*sac,-0.45*sac))
        bones = self.links['tongue']; n = len(bones)
        for i, b in enumerate(bones): r.turn(b, 0, 0, 0)
        if lick or drop:  # la langue vise droit devant et vers le sol, quelle que soit l'ouverture de la mâchoire
            bpy.context.view_layer.update(); start = r.pb[bones[0]].head.copy(); tip = r.pb[bones[-1]].tail.copy(); q = r.pb['jaw'].matrix.to_quaternion() @ r.rest['jaw'].inverted()
            goal = V((tip.x + lick*math.sin(aim), tip.y - lick*math.cos(aim), mix(tip.z, 0.75, drop))); step = ((goal - start) - (tip - start)) / n
            for b in bones: r.move(b, q.inverted() @ step)

b = Toad('crapaud', BODY, (), HEAD, JAW, (), LEGS, chains=CHAINS, hang=HANG, low=0.62, walk_ms=1100, lift=0.55, topple=6, gait={n: 0.0 for n in LEGS})

# ------------------------------------------------------------ sa posture : tassé à l'affût, le menton presque au sol ; il se dresse pour prévenir
def paws(out=0.0, forth=0.0, up=0.0, tip=0.0): return b.both('hand', out, forth, up, tip)
def hinds(out=0.0, forth=0.0, up=0.0, tip=0.0): return b.both('foot', out, forth, up, tip)
SQUAT = dict(hips=(0,0.15,-0.32), pitch=3, head=2, gape=3, **paws(0.12,-0.1), **hinds(0.15))
own = set()
until = {'reel': (130,1050), 'stun': (300,3300), 'death': (300,3000), 'rage': (420,2100), 'langue': (450,2000), 'gonfle': (500,3500), 'plat': (500,3100), 'crachat': (400,2400)}
plain = b.clip
def clip(name, ms, pose, every=2):
    """Les gestes écrits debout partent de la posture tassée et y reviennent."""
    def low(t):
        if name in own: return pose(t)
        k = 1.0
        if name in until: a, z = until[name]; k = track([(0,1),(a,0),(z,0),(ms,1)], t) if z < ms and name != 'death' else track([(0,1),(a,0)], t)
        return add(times(SQUAT, k), pose(t))
    plain(name, ms, low, every)
b.clip = clip

# marche par petits bonds : les quatre pattes partent ensemble, le corps suit
hop = lambda u: math.sin(math.pi*clamp((u-0.5)*2))
def walking(ms):
    u = (ms/b.walk_ms) % 1; h = hop(u); land = max(0, math.sin(math.pi*clamp(u/0.22)))
    return dict(up=0.75*h, tilt=-9*math.sin(2*math.pi*clamp((u-0.5)*2)), hips=(0,0,-0.12*land), sac=0.25*max(0, wave(ms, b.walk_ms/2)), puff=-0.05*h+0.08*land, gape=2*land)
# à l'arrêt, rien ne bouge que la gorge et les yeux ; de temps en temps il se lèche
def idle(ms): return dict(sac=0.45*max(0, wave(ms, 750))**2, puff=0.05+0.06*wave(ms, 1500), lick=0.7*bump(ms,2050,2130,2200,2320), gape=9*bump(ms,2000,2100,2220,2350))
b.basics(idle=idle, walk=walking, stride=0.75, slump=dict(puff=-0.12, lick=1.4, drop=1.0, gape=14, neck=0, head=4, head_roll=-16), dead=dict(puff=-0.1, lick=0.6))
b.roar('rage', extra=lambda ms, a: dict(puff=0.45*bump(ms, 500, 820, 1800, 2300), sac=0.9*bump(ms, 200, 600, 780, 860)))

# ------------------------------------------------------------ ses attaques (les temps viennent de la fiche)
own |= {'tete','gifle','gobe','retenue','ruade','balaie','saut','bonds','creve'}
def butt(ms, a):  # il se tasse, puis le front part
    t, e = a['active'][0]
    LOAD = dict(hips=(0,0.75,-0.55), pitch=-5, chest=-4, head=-10, gape=2, sac=0.7, **paws(0.15,0.1), **hinds(0.2))
    HIT = dict(hips=(0,-0.95,-0.1), pitch=9, chest=4, head=16, gape=0, puff=0.12, **paws(0.2,-0.75), **hinds(0.1,0.35))
    fly = math.sin(math.pi*clamp((ms-a['hops']['spans'][0][0])/210))
    return add(tween([(0,SQUAT), (t*0.5,LOAD), (t-190,LOAD), (t+10,HIT), (e+150,HIT), (e+420,SQUAT), (a['end'],SQUAT)], ms), dict(up=0.3*fly))
b.play('tete', butt)
def slap(ms, a):  # une patte levée loin sur le côté, qui fauche ; puis l'autre
    keys, prev = [(0,SQUAT)], 0
    for i, (t, e) in enumerate(a['active']):
        n, o, s = ('hand_R','hand_L',-1) if i == 0 else ('hand_L','hand_R',1)
        UP = dict(hips=(-0.3*s,0.35,0.05), pitch=-9, roll=-9*s, twist=17*s, head=-6, head_yaw=10*s, gape=8, sac=0.4, **{n: (1.55*s,0.35,1.9,-25,30*s), o: (-0.35*s,-0.3,0)}, **hinds(0.2))
        CUT = dict(hips=(0.25*s,-0.7,-0.45), pitch=7, roll=5*s, twist=-22*s, head=6, head_yaw=-14*s, gape=14, **{n: (-2.1*s,-2.0,0.35,0,-50*s), o: (-0.35*s,-0.3,0)}, **hinds(0.2,0.2))
        MID = but(UP, hips=(0,-0.2,-0.2), twist=4*s, **{n: (1.35*s,-1.35,0.75,-10,10*s)})
        keys += [(t-(430 if i == 0 else 330),UP), (t-90,UP), (t+15,MID), (e,CUT), (e+(90 if i == 0 else 260),CUT)]; prev = e
    return tween(keys+[(prev+620,SQUAT), (a['end'],SQUAT)], ms)
b.play('gifle', slap)
REAR = dict(hips=(0,0.65,0.3), pitch=-15, chest=-8, head=-32, gape=56, puff=0.15, **paws(0.5,0,0.55), **hinds(0.15))   # dressé, gueule béante
GULP = dict(hips=(0,-1.5,-0.5), pitch=9, chest=4, head=4, gape=2, **paws(0.2,-0.75), **hinds(0.1,0.5))            # le nez au sol
def gulp(ms, a):  # il recule la tête, ouvre tout, et avale le terrain devant lui
    t, e = a['active'][0]
    return add(tween([(0,SQUAT), (580,REAR), (t-160,REAR), (t+10,GULP), (a['end']-650,GULP), (a['end'],SQUAT)], ms), dict(sac=0.8*bump(ms, t, t+200, t+500, t+900)))
b.play('gobe', gulp)
def hold(ms, a):  # le même départ ; il reste dressé, se penche sur toi, bave, puis plonge
    t, e = a['active'][0]; WAIT = but(REAR, hips=(0,0.85,0.45), pitch=-20, head=-36, gape=62, puff=0.35, **paws(0.75,-0.2,0.95)); on = bump(ms, 900, 1000, t-260, t-170)
    return add(tween([(0,SQUAT), (580,REAR), (820,REAR), (1000,WAIT), (t-170,WAIT), (t+10,GULP), (a['end']-650,GULP), (a['end'],SQUAT)], ms), dict(roll=4*wave(ms,420)*on, gape=4*wave(ms,210)*on, head_roll=5*wave(ms,420,0.2)*on, sac=0.9*bump(ms, t, t+200, t+600, t+1000)))
b.play('retenue', hold)
def buck(ms, a):  # il bascule sur les mains, et les cuisses se détendent vers l'arrière
    t, e = a['active'][0]
    LOAD = dict(hips=(0,0.1,-0.5), pitch=5, head=-4, head_yaw=26, gape=6, sac=0.6, **paws(0.25,-0.35), **hinds(0.1,-0.35))
    KICK = dict(hips=(0,-0.55,0.95), pitch=21, chest=2, head=-14, head_yaw=10, gape=24, **paws(0.3,-0.35), **hinds(0.0,3.0,1.15,55))
    return tween([(0,SQUAT), (t*0.55,LOAD), (t-150,LOAD), (t+15,KICK), (e+90,KICK), (e+420,SQUAT), (a['end'],SQUAT)], ms)
b.play('ruade', buck)
def tongue(ms, a):  # gorge pleine, tête en arrière, puis la langue claque loin devant et revient
    t0, t1 = a['active'][0]; back = track([(0,0),(t0-450,1),(t0-110,1),(t0,0),(a['end'],0)], ms); out = track([(t0-70,0),(t0+50,1),(t1,0.97),(t1+330,0),(a['end'],0)], ms)
    low = track([(t0-70,0),(t0+50,1),(t1+300,1),(a['end'],0)], ms)
    return dict(hips=(0, 0.55*back-0.7*low, -0.3*back-0.3*low), pitch=-9*back+8*low, head=-18*back-18*out, gape=track([(0,3),(t0-420,8),(t0-100,30),(t1+200,30),(t1+400,4),(a['end'],3)], ms), sac=1.1*bump(ms, 150, t0-450, t0-150, t0), lick=7.6*out-0.3*back, drop=out, puff=0.1*back)
b.play('langue', tongue)
def lash(ms, a):  # la tête tournée d'un côté, la langue pend, puis fauche jusqu'à l'autre
    t, e = a['active'][0]; side = track([(0,0),(t*0.6,1),(t-60,1.06),(t,1),(e,-1),(e+120,-1.05),(a['end']-300,0)], ms); out = track([(t-330,0.12),(t-10,1),(e,1),(e+300,0),(a['end'],0)], ms); hang = bump(ms, 300, 620, e+100, e+450)
    return add(SQUAT, dict(hips=(-0.35*side,0.2*bump(ms,200,600,t-100,t)-0.4*bump(ms,t,e,e+300,a['end']),-0.05*hang), twist=16*side, yaw=8*side, roll=-5*side, head_yaw=22*side, head=-12*hang, gape=26*hang, lick=5.4*out*(ms > 280), aim=62*side, drop=hang, sac=0.8*bump(ms,150,600,t-150,t)))
b.play('balaie', lash)
def skip(ms, a):  # un bond de côté, les yeux sur toi
    f, g = a['leap']['from'], a['leap']['to']; u = clamp((ms-f)/(g-f)); h = math.sin(math.pi*u); load = bump(ms, 0, f*0.7, f*0.8, f+50); land = bump(ms, g-30, g+50, g+90, g+330)
    return add(SQUAT, dict(up=1.5*h, hips=(0,0,-0.3*load-0.25*land), pitch=-5*h, head=-5*h, sac=0.8*land, puff=0.12*h), paws(0.35*h,0.2*h,0.35*h), hinds(0.1*h,0.7*h,0.3*h,25*h))
b.play('saut', skip)
def swell(ms, a):  # il enfle jusqu'à doubler, tremble de plus en plus, puis se vide d'un coup
    t = a['active'][0][0]; big = track([(150,0),(700,0.45),(1000,0.4),(1450,0.85),(1700,0.8),(t-150,1.2),(t,1.25),(t+110,-0.3),(t+600,-0.2),(a['end'],0)], ms); shake = wave(ms, 110)*track([(700,0),(t-60,1),(t,0)], ms); out = bump(ms, t-40, t+90, t+600, t+1100)
    return add(dict(up=0.35*max(0,big), puff=big+0.06*shake, sac=0.9*max(0,big)+0.3*out, pitch=-6*max(0,big)+7*out, roll=3*shake, head=-4*max(0,big)-10*out, gape=4+24*out), paws(0.45*max(0,big)), hinds(0.3*max(0,big)))
b.play('gonfle', swell)
def popped(ms, a):  # il se vide en sifflant, zigzague et s'affale, la langue dehors
    end = a['end']; BIG = dict(up=0.4, puff=1.1, sac=0.9, pitch=-6, head=-6, gape=8, **paws(0.45), **hinds(0.3)); JOLT = dict(up=0.9, puff=0.2, sac=0, pitch=-14, head=-30, gape=50, **paws(0.6,0,0.5), **hinds(0.2))
    FLAT = dict(hips=(0,-0.2,-0.75), puff=-0.32, pitch=5, head=8, head_roll=-14, gape=16, lick=1.6, drop=1.0, **paws(0.75,-0.45), **hinds(0.5,0.4)); loop = bump(ms, 700, 900, end-700, end-450)
    return add(tween([(0,BIG), (90,JOLT), (330,JOLT), (620,FLAT), (end-520,FLAT), (end-60,SQUAT), (end,SQUAT)], ms), dict(roll=9*wave(ms,170)*bump(ms,40,120,300,560), head_yaw=7*wave(ms,900)*loop, puff=0.07*wave(ms,700)*loop, hips=(0,0,0.05*wave(ms,700)*loop)))
b.play('creve', popped)
def flop(ms, a):  # tassé comme un ressort, il saute très haut et retombe à plat ventre, pattes écartées
    t0, lock, t1 = a['flight']['from'], a['flight']['lock'], a['flight']['to']; end = a['end']
    down = bump(ms, 0, t0*0.7, t0-90, t0+60); air = bump(ms, t0, t0+220, t1-60, t1+30); flat = track([(t1-30,0),(t1+70,1),(t1+700,1),(end,0)], ms)
    rise = clamp((ms-t0)/(0.45*(lock-t0))); fall = clamp((ms-lock)/(t1-lock)); z = 7*(1-(1-rise)**2)*(1-fall**2.2) if t0 < ms < t1 else 0
    spread = max(air*fall, flat)
    return add(dict(up=z, hips=(0, 0.25*down, -0.6*down-0.8*flat), tilt=-30*air*(1-fall)+12*air*fall, pitch=-6*down, head=-10*down-8*flat, gape=6+30*air+8*flat, puff=0.3*air+0.45*bump(ms, t1, t1+90, t1+120, t1+400)-0.1*down, sac=0.6*down),
        paws(0.9*spread, -0.5*spread, 0.9*air), hinds(0.7*spread+0.2*air*(1-fall), 1.6*air*(1-fall)+0.3*flat, 0.4*air*(1-fall)+0.6*air*fall, 40*air*(1-fall)))
b.play('plat', flop)
def stomps(ms, a):  # trois écrasements : ramassé, en l'air, à plat
    pose, end = SQUAT, a['end']
    for i, ((f, g), (t, e)) in enumerate(zip(a['hops']['spans'], a['active'])):
        u = clamp((ms-f)/(t-f)); h = math.sin(math.pi*u**0.85) if f < ms < t else 0; last = i == 2
        load = bump(ms, max(0, f-(500 if i == 0 else 220)), f-70, f-60, f+60); land = track([(t-40,0),(t+30,1),(e+(700 if last else 120),1),(end-400 if last else e+300,0)], ms)
        pose = add(pose, dict(up=2.7*h, hips=(0,0.2*load,-0.35*load-0.4*land), tilt=(-16+30*u)*h, head=-10*load-6*land, gape=26*h+8*land, sac=0.7*load, puff=0.2*h+0.35*bump(ms,t,t+70,t+100,t+300)), paws(0.7*land+0.3*h,-0.3*land,0.6*h), hinds(0.5*land,0.8*h+0.2*land,0.4*h,28*h))
    tired = bump(ms, 3300, 3600, end-500, end)
    return add(pose, dict(gape=12*tired, lick=0.9*tired, drop=0.7*tired, puff=0.09*wave(ms,420)*tired))
b.play('bonds', stomps)
def spitting(ms, a):  # trois boules droit devant ; puis il lève la gueule et crache en cloche
    t, u = [v['at'] for v in a['shoots']['volleys']]; full = max(bump(ms, x-650, x-200, x-80, x+20) for x in (t, u)); out = max(bump(ms, x-90, x, x+120, x+320) for x in (t, u)); sky = bump(ms, t+300, u-200, u+150, u+600)
    return dict(sac=1.3*full, puff=0.2*full-0.12*out, hips=(0, 0.3*full-0.45*out*(1-sky), -0.15*out), pitch=-10*full+8*out*(1-sky)-10*sky, head=-10*full-6*out-26*sky, gape=4+48*out+3*full)
b.play('crachat', spitting)
b.finish(('head','jaw','tongue_6','hand_R','hand_L','foot_L'))
