# Le Golem : des blocs de pierre séparés qui flottent autour d'un noyau incandescent, deux poings énormes, pas de cou, des runes.
# python tools/blender/monstres/golem.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

STONE, DARK, PALE = mat('pierre', (128,124,134)), mat('pierre_sombre', (82,78,94)), mat('pierre_claire', (168,160,154))
CORE, RUNE, EYE, MOSS = mat('noyau', (255,116,20), 3.6), mat('rune', (255,176,60), 2.4), mat('oeil', (255,226,120), 4), mat('mousse', (104,128,74))

def rock(c, size, m, turn=(0,0,0), jitter=0.09, bevel=0.2):
    """Un bloc taillé : un cube aux arêtes cassées, un peu de travers."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, verts=bm.verts, vec=V(size))
    bmesh.ops.bevel(bm, geom=bm.edges[:]+bm.verts[:], offset=min(size)*bevel, segments=1, affect='EDGES')
    for v in bm.verts: v.co += V((random.uniform(-1,1), random.uniform(-1,1), random.uniform(-1,1)))*jitter*min(size)
    bmesh.ops.transform(bm, verts=bm.verts, matrix=at(c, *turn)); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj('bloc', bm, m)
def line(pts, r=0.05, m=RUNE):
    """Une rune : des traits lumineux posés sur la pierre."""
    for a, c in zip(pts, pts[1:]): spike(V(a), V(c)+(V(c)-V(a))*0.12, r, m, 4, steps=2)

BODY = [(0,0.1,1.85), (0,0.1,2.45), (0,0.0,3.05), (0,-0.1,4.0)]
BLOCKS, HANG = {}, {}
def block(name, center, parent):
    """Un bloc flottant : son os à lui, accroché à `parent`, et les pièces qui suivent."""
    BLOCKS[name] = [tuple(center), tuple(V(center)+V((0,0,0.3)))]; HANG[name] = parent; follow([f'{name}_1'])
    return V(center)

block('bassin', (0,0.12,1.95), 'hips'); rock((0,0.12,1.95), (1.35,0.85,0.55), DARK); line([(-0.3,-0.34,2.05), (0,-0.36,1.82), (0.3,-0.34,2.05)])
block('ventre', (0,0.12,2.55), 'spine'); rock((0,0.12,2.55), (0.9,0.72,0.42), STONE, (0,12,0))
c = block('dos', (0,0.5,3.45), 'chest'); rock(c, (1.9,0.75,1.25), DARK, (-8,0,0)); rock((0.45,0.95,3.75), (0.8,0.5,0.6), STONE, (15,25,10)); rock((-0.5,0.95,3.15), (0.7,0.45,0.55), PALE, (-10,-20,0))
line([(-0.5,0.92,3.9), (0,1.02,3.3), (0.1,1.0,2.95)]); line([(0,1.02,3.3), (0.35,1.2,3.15)])
for s, n in ((1,'L'),(-1,'R')):
    c = block(f'flanc{n}', (s*1.08,-0.22,3.5), 'chest'); rock(c, (0.82,0.82,1.05), STONE, (0,-s*12,s*9))
    line([(s*1.15,-0.68,3.85), (s*0.82,-0.7,3.5), (s*1.05,-0.68,3.2)])
block('collier', (0,0.1,4.35), 'chest'); rock((0,0.12,4.35), (1.35,0.85,0.42), STONE); rock((0.3,0.3,4.6), (0.45,0.4,0.3), MOSS, (0,30,8))
# le noyau, et la plaque qui le protège en partie
block('coeur', (0,-0.25,3.4), 'chest'); ball((0,-0.34,3.4), 0.7, CORE)
for k in range(6): a = k*1.047; spike((0,-0.35,3.4), (0.78*math.cos(a),-0.45,3.4+0.78*math.sin(a)), 0.12, CORE, 4, steps=2)
block('plaque', (0,-0.82,3.35), 'chest')
layer('noyau')
for x, z, sx, sz, r in ((0,4.0,1.25,0.24,0), (0,2.7,0.95,0.24,0), (-0.7,3.36,0.26,0.8,12), (0.7,3.36,0.26,0.8,-12)):
    rock((x,-0.84,z), (sx,0.26,sz), PALE, (0,0,r), 0.06)
for x in (-0.3,0.3): line([(x,-1.0,3.95), (x*0.3,-1.02,3.86)])
rock((0,-1.08,3.38), (0.13,0.12,1.2), PALE, (0,32,0), 0.05)
layer('noyau_casse')
rock((-0.62,-0.8,3.9), (0.35,0.25,0.3), PALE, (0,0,30)); rock((0.6,-0.8,2.85), (0.3,0.22,0.3), PALE, (0,0,-20))
layer()
c = block('tete', (0,-0.52,4.22), 'head'); rock(c, (0.82,0.7,0.58), PALE); rock((0,-0.82,4.5), (1.0,0.3,0.2), DARK, (12,0,0))
for s in (-1,1): ball((s*0.2,-0.89,4.28), 0.11, EYE)
rock((0,-0.82,4.0), (0.55,0.25,0.18), DARK); line([(0,-0.75,4.72), (0,-0.45,4.56)])
# (la mâchoire n’a pas de pièce : le bloc lancé part de son os)

LEGS, ARMS = {}, {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: (s*x,y,z)
    f = LEGS[f'foot_{n}'] = [P(0.62,0.12,1.85), P(0.92,-0.35,1.15), P(0.98,0.12,0.5), P(1.02,-0.7,0.2)]
    block(f'cuisse{n}', P(0.8,-0.12,1.45), f'foot_{n}1'); rock(P(0.8,-0.12,1.45), (0.6,0.62,0.58), STONE, (-25,0,s*12))
    c = block(f'jambe{n}', P(0.98,-0.12,0.8), f'foot_{n}2'); rock(c, (0.82,0.85,0.66), DARK, (18,0,0)); line([P(0.98,-0.56,1.0), P(0.86,-0.57,0.8), P(1.05,-0.56,0.66)])
    block(f'pied{n}', P(1.04,-0.25,0.24), f'foot_{n}'); rock(P(1.04,-0.25,0.24), (1.0,1.25,0.48), STONE, (0,s*8,0), 0.07)
    for dx in (-0.3,0.05,0.38): rock(P(1.04+dx,-0.94,0.16), (0.27,0.3,0.28), PALE, (0,s*8,0))

    a = ARMS[f'hand_{n}'] = [P(1.5,0.0,3.95), P(2.4,0.12,2.95), P(2.55,-0.45,1.8), P(2.62,-0.85,1.05)]
    c = block(f'epaule{n}', P(1.75,0.05,4.15), 'chest'); rock(c, (1.25,1.15,0.95), STONE, (0,-s*10,-s*16)); rock(P(1.95,0.1,4.7), (0.62,0.6,0.42), PALE, (8,s*20,-s*10)); rock(P(2.3,-0.05,4.35), (0.4,0.45,0.5), DARK, (0,0,s*25))
    line([P(1.45,-0.56,4.45), P(1.8,-0.62,4.1), P(1.55,-0.6,3.82)]); line([P(1.8,-0.62,4.1), P(2.15,-0.57,4.2)])
    c = block(f'biceps{n}', P(2.15,0.08,3.18), f'hand_{n}1'); rock(c, (0.62,0.68,0.68), DARK, (0,0,-s*30))
    c = block(f'bras{n}', P(2.5,-0.2,2.38), f'hand_{n}2'); rock(c, (0.85,0.9,0.82), STONE, (-20,0,-s*8)); line([P(2.95,-0.45,2.65), P(2.98,-0.5,2.35), P(2.94,-0.3,2.15)])
    c = block(f'poing{n}', P(2.7,-0.72,1.22), f'hand_{n}')
    layer('poings')
    rock(c, (1.62,1.55,1.4), DARK, (15,0,0), 0.07)
    for k in range(4): rock(c+V((s*(-0.6+0.41*k),-0.82,-0.24)), (0.36,0.48,0.72), PALE, (20,0,0), 0.08)
    rock(c+V((-s*0.86,-0.25,-0.1)), (0.38,0.7,0.5), STONE, (0,-s*25,0))
    rock(c+V((0,0,0.78)), (1.1,0.95,0.3), STONE)
    line([c+V((s*0.84,-0.4,0.4)), c+V((s*0.88,0,-0.05)), c+V((s*0.84,0.44,0.35))], 0.09); line([c+V((-0.35,-0.8,0.45)), c+V((0,-0.82,0.25)), c+V((0.35,-0.8,0.45))], 0.08)
    layer('poings_casse')
    rock(c+V((0,0.15,0.1)), (0.9,0.85,0.8), DARK, (25,20,0), 0.2); line([c+V((-0.25,-0.32,0.3)), c+V((0.1,-0.34,0)), c+V((-0.05,-0.32,-0.25))], 0.08, CORE)
    for k in range(3): rock(c+V((s*(-0.35+0.35*k),-0.45,-0.3)), (0.2,0.25,0.32), PALE, (30,k*20,0), 0.15)
    layer()

c = block('caillou', (-1.15,1.05,5.0), 'chest'); rock(c, (0.85,0.8,0.75), STONE, (20,30,10), 0.14); line([c+V((-0.2,-0.42,0.2)), c+V((0.1,-0.44,-0.05)), c+V((-0.05,-0.42,-0.3))])

# où chaque bloc tombe quand il s'effondre : (x, y, hauteur du centre, tangage, lacet)
PILE = {'bassin': (0.0,0.3,0.3, 8,20), 'ventre': (0.5,-0.5,0.25, -30,60), 'dos': (-0.1,0.9,0.45, 80,10), 'flancL': (1.0,0.1,0.45, 40,-30), 'flancR': (-0.95,0.0,0.45, -20,45), 'collier': (-0.5,0.55,0.95, 25,-35),
        'coeur': (0.05,-0.15,0.95, 0,0), 'plaque': (0.1,-1.25,0.25, -82,12), 'tete': (0.35,-0.95,0.85, 18,-28), 'cuisseL': (1.2,0.9,0.32, 70,0), 'cuisseR': (-1.3,0.85,0.32, -60,30), 'jambeL': (1.5,-0.1,0.4, 90,25), 'jambeR': (-1.45,-0.15,0.4, 0,-40),
        'piedL': (1.25,-0.9,0.26, 0,25), 'piedR': (-1.2,-0.95,0.26, 0,-35), 'epauleL': (2.2,0.55,0.5, 35,40), 'epauleR': (-2.25,0.45,0.5, -40,-25), 'bicepsL': (2.0,-1.0,0.34, 60,50), 'bicepsR': (-2.05,-1.05,0.34, 20,-70),
        'brasL': (2.9,-0.5,0.45, -35,10), 'brasR': (-2.85,-0.4,0.45, 55,-10), 'poingL': (2.1,-1.85,0.62, 0,30), 'poingR': (-2.05,-1.9,0.62, 12,-24), 'caillou': (-0.6,-1.7,0.38, 40,0)}
MIDDLE = V((0,0.1,3.0))

class Pierres(Beast):
    """En plus : burst (les blocs s'écartent du noyau), fall (0 à 1 : ils tombent en tas), rock=(x, y, z, k) : le caillou libre va là, shiver (ils tremblent)."""
    def settle(self, ms, burst=0.0, fall=0.0, rock_=(0,0,0,0), shiver=0.0):
        bpy.context.view_layer.update(); out = {}
        for i, name in enumerate(BLOCKS):
            pb = self.rig.pb[f'{name}_1']; up = pb.parent
            D = up.matrix @ up.bone.matrix_local.inverted() @ pb.bone.matrix_local
            away = V(BLOCKS[name][0]) - MIDDLE; away.z *= 0.55
            if name == 'coeur': away = V()
            elif away.length > 0.01: away = away.normalized()*(0.45 + 0.55*min(1.4, away.length/2))
            if name == 'plaque': away = V((0,-0.8,0))
            still = 1 - fall
            pos = D.translation + away*burst + V((0, 0, 0.055*wave(ms, 1500, i*0.37)*still)) + V((wave(ms, 90, i*0.3), wave(ms, 110, i*0.7), wave(ms, 130, i*0.11)))*0.07*shiver
            q = D.to_quaternion()
            if name == 'caillou':
                x, y, z, k = rock_
                pos = pos.lerp(V((x,y,z)), k); q = Quaternion((0.3,0.5,1), math.radians(40*wave(ms, 3000)*(1-k))) @ q
            if fall:
                x, y, z, tip, turn = PILE[name]; k = clamp(fall*1.25 - 0.25*((i*7) % 10)/10)
                pos = V((pos.x+(x-pos.x)*k, pos.y+(y-pos.y)*k, pos.z+(z-pos.z)*k*k))
                q = q.slerp(Quaternion((0,0,1), math.radians(turn)) @ Quaternion((1,0,0), math.radians(tip)) @ pb.bone.matrix_local.to_quaternion(), k)
            basis = D.inverted() @ Matrix.LocRotScale(pos, q, V((1,1,1)))
            out[name] = (basis.to_translation(), basis.to_quaternion())
        return out
    def pose(self, ms=0.0, **p):
        done = p.pop('done', None); extra = {k: p.pop(k) for k in ('burst', 'fall', 'shiver') if k in p}
        if 'rock' in p: extra['rock_'] = p.pop('rock')
        p['sway'] = 0; super().pose(ms, **p)
        for name, (loc, q) in (done or self.settle(ms, **extra)).items():
            pb = self.rig.pb[f'{name}_1']; pb.location = loc; pb.rotation_quaternion = q
    def clip(self, name, ms, pose, every=2):
        """Deux passes : la première, sans animation, mesure où sont les os porteurs ; la seconde écrit les clés."""
        self.rig.ob.animation_data_create(); self.rig.ob.animation_data.action = None; last = round(ms*0.06); seen = {}
        for f in sorted({*range(0, last, every), last}):
            p = dict(pose(f/0.06)); extra = {k: p.pop(k) for k in ('burst', 'fall', 'shiver') if k in p}
            if 'rock' in p: extra['rock_'] = p.pop('rock')
            p['sway'] = 0; Beast.pose(self, f/0.06, **p); seen[f] = self.settle(f/0.06, **extra)
        super().clip(name, ms, lambda t: {**pose(t), 'done': seen[round(t*0.06)]}, every)

b = Pierres('golem', BODY, (), ((0,-0.4,4.2), (0,-1.3,4.15)), ((0,-0.4,3.3), (0,-1.2,3.25)), (), LEGS, ARMS, chains=BLOCKS, hang=HANG, low=0.75, walk_ms=1500, lift=0.55, topple=0, gait={'foot_L': 0.0, 'foot_R': 0.5})

def fists(x=0.0, y=0.0, z=0.0, pitch=0.0, yaw=0.0, roll=0.0): return b.both('hand', x, y, z, pitch, yaw, roll)
def idle(ms):
    w = wave(ms, 3000)
    return add(dict(chest=1.5*w, hips=(0,0,-0.05*w), head_yaw=14*wave(ms,3000,0.2)*bump(ms,200,800,2200,2900)), fists(0.1*w, 0, 0.12*wave(ms,3000,0.25)))
def walk(ms):
    s = wave(ms, 1500, 0.1); hit = abs(wave(ms, 750, 0.1))
    return add(dict(twist=7*s, roll=4*s, hips=(0.18*s,0,-0.14*(1-hit)), chest=5, burst=0.06*(1-hit)**3), {'hand_L': (0, 0.6*s, 0.3*max(0,s), -16*s), 'hand_R': (0, -0.6*s, 0.3*max(0,-s), 16*s)})
b.bows = dict.fromkeys(('poings','surchauffe'), dict(pitch=24, chest=34, head=12, hips=(0,0,-0.6)))
b.basics(idle=idle, walk=walk, slump=dict(fall=1.0), dead=dict(shiver=0.0))
def reel(ms):  # les blocs se disjoignent sous le choc, puis se rassemblent
    hit, sag = bump(ms,0,130,330,700), bump(ms,250,500,1050,1400)
    return add(dict(pitch=-9*hit+11*sag, hips=(0.2*hit, 0.3*hit, -0.35*sag), chest=-8*hit+9*sag, roll=9*hit, head_yaw=40*hit, head_roll=24*hit, burst=0.55*hit+0.15*sag, shiver=sag), fists(0.3*hit, 0.3*sag, 0.7*hit-0.2*sag))
bpy.data.actions.remove(bpy.data.actions['reel']); b.clip('reel', 1400, reel)

# ------------------------------------------------------------ 1. il lance des blocs : le caillou va dans son poing, par-dessus l'épaule, et part
def hurl(ms, a):
    v1, v2 = [v['at'] for v in a['shoots']['volleys']]; end = a['end']
    hand = track([(0,[0,0,0]), (v1-420,[-0.4,1.5,3.4]), (v1-250,[-0.5,1.6,3.5]), (v1,[0.9,-2.3,2.0]), (v1+200,[1.0,-2.2,1.2]), (v2-430,[-0.6,1.4,3.6]), (v2-250,[-0.7,1.6,3.7]), (v2,[0.9,-2.3,2.0]), (v2+350,[1.0,-2.2,1.2]), (end,[0,0,0])], ms)
    tw = track([(0,0), (v1-280,-36), (v1+40,30), (v2-280,-40), (v2+40,32), (v2+500,24), (end,0)], ms)
    held = track([(0,0), (v1-640,0), (v1-420,1), (v1-10,1), (v1,0), (v1+260,0), (v2-430,1), (v2-10,1), (v2,0), (end,0)], ms)
    gone = (v1 <= ms < v1+260) or (v2 <= ms < v2+900)
    at_fist = V(ARMS['hand_R'][2]) + V(hand) + V((0.1,0.1,0.75))
    spot = (0, 1.2, -4.0, 1.0) if gone else (*at_fist, held)
    back = 0 if not (v2+900 <= ms) else 1-clamp((ms-v2-900)/600)
    if back: spot = (0, 1.2, -4.0, back)
    return dict(hand_R=(*hand, 0, 0, 0), hand_L=(0.3*held, -1.2*held, 1.2*held), twist=tw, neck_yaw=0, chest=track([(0,0),(v1-280,-12),(v1+40,16),(v2-280,-14),(v2+40,18),(end,0)], ms), rock=spot,
        hips=(0,track([(0,0),(v1-280,0.4),(v1,-0.3),(v2-280,0.45),(v2,-0.35),(end,0)], ms),-0.25*bump(ms,v1-200,v1,v2+300,end)), foot_L=(0,-0.6*bump(ms,v1-300,v1-60,v2+300,end),0.4*bump(ms,v1-300,v1-180,v1-160,v1-40)))
b.play('jet', hurl)
# ------------------------------------------------------------ 2. les deux poings : joints au-dessus de la tête, puis le marteau
def hammer(ms, a):
    t, e = a['active'][0]; end = a['end']
    u = track([(0,0),(t*0.55,1),(t-130,1.08),(t,0),(end,0)], ms); d = track([(t-130,0),(t,1),(e+850,1),(e+1500,0)], ms)
    return add(dict(pitch=-9*u+20*d, chest=-14*u+22*d, hips=(0,0.45*u-0.5*d,0.25*u-0.7*d), gape=30*d, burst=0.25*bump(ms,t-20,t+60,t+120,t+450), shiver=bump(ms,t*0.4,t*0.6,t-150,t-80)),
        fists(-1.75*u-1.45*d, -0.35*u-1.35*d, 4.4*u+1.35*d, -105*u-10*d))
b.play('poings', hammer)
# ------------------------------------------------------------ 3. revers : un poing part loin sur le côté et fauche tout le devant
def backhand(ms, a):
    t, e = a['active'][0]; end = a['end']
    def arc(angle, reach, z): a_ = math.radians(angle); return [*(V((-1.5+math.sin(a_)*reach, -math.cos(a_)*reach, z)) - V(ARMS['hand_R'][2]))]
    hand = track([(0,[0,0,0]), (t*0.6,arc(-120,2.3,3.0)), (t-60,arc(-112,2.6,2.6)), ((t+e)/2,arc(-8,3.3,1.3)), (e+90,arc(65,3.0,1.6)), (e+750,arc(72,2.8,1.3)), (end,[0,0,0])], ms)
    wind_ = bump(ms, t*0.1, t*0.6, t-110, t); go = bump(ms, t-90, e, e+700, end)
    tw = -40*wind_+38*go
    return dict(hand_R=(*hand, 0, -60*wind_+55*go, 0), hand_L=(0.9*(wind_+go*0.5), 0.6*go-0.8*wind_, 1.2*wind_), twist=tw, neck_yaw=-tw*0.6, chest=-6*wind_+13*go, hips=(0,0.2*wind_-0.4*go,-0.45*go), burst=0.1*go, foot_L=(0,-0.6*go,0.45*bump(ms,t-330,t-160,t-140,t)))
b.play('revers', backhand)
# ------------------------------------------------------------ 4. éclatement : les blocs s'écartent lentement, puis se referment d'un coup
def shatter(ms, a):
    t = a['active'][0][0]; end = a['end']
    k = track([(0,0),(t*0.3,0.45),(t-600,0.95),(t-220,1.25),(t-90,1.3),(t,-0.16),(t+90,-0.2),(t+300,0.08),(t+600,0),(end,0)], ms)
    open_ = max(0, k); shut = bump(ms, t-60, t, t+700, end)
    return add(dict(burst=k, up=0.35*open_, pitch=-5*open_+8*shut, chest=-9*open_+10*shut, hips=(0,0,-0.6*shut), shiver=0.8*bump(ms,t*0.3,t*0.6,t-160,t-60), head=-18*open_),
        fists(0.5*open_-1.0*shut, -1.1*shut, 1.1*open_-0.2*shut, 0, 0, 0))
b.play('eclatement', shatter)
# ------------------------------------------------------------ 5. surchauffe : ramassé sur son noyau, il tremble de plus en plus, et tout saute
def overheat(ms, a):
    t = a['active'][0][0]; end = a['end']
    hunch = track([(0,0),(700,1),(t-150,1),(t,0),(end,0)], ms); boom = track([(t-90,0),(t+60,1),(t+650,0.85),(t+1800,0.2),(t+2300,0),(end,0)], ms); spent = track([(t+300,0),(t+800,1),(end-700,1),(end,0)], ms)
    heat = track([(300,0),(t-100,1),(t,0)], ms)
    return add(dict(pitch=14*hunch-12*boom, chest=16*hunch-16*boom+14*spent, hips=(0,0.1*hunch,-0.65*hunch-0.85*spent), burst=-0.22*hunch*heat+1.25*boom, shiver=heat*heat*1.8+0.4*spent, head=10*hunch+22*spent, gape=40*boom,
            chains={'coeur': (0, 0, 0)}), fists(-1.35*hunch+0.6*boom+0.2*spent, -1.0*hunch-0.3*spent, 1.55*hunch+1.4*boom-0.45*spent, -40*hunch, 0, 0))
b.play('surchauffe', overheat)
bpy.data.actions.remove(bpy.data.actions['rage'])
def rage_(ms, a):
    up = bump(ms,500,850,1900,2400)
    return add(dict(burst=0.7*up*(1+0.15*wave(ms,220)), shiver=bump(ms,200,500,700,850)), fists(0.5*up, -0.3*up, 3.2*up, -40*up))
b.roar('rage', extra=rage_)
b.finish(('tete_1','poingR_1','plaque_1','coeur_1'))
