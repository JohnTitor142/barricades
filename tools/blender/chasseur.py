# Le chasseur à la grande épée : modèle, squelette et animations. En MÈTRES (les monstres sont agrandis 1,39 fois en jeu).
# Usage : python tools/blender/chasseur.py client/src/maquette3d/assets/chasseur.glb
# Un coup simple = 3 segments de clip : préparation 0-500, frappe 500-750, récupération 750-1500. La vraie entaille en a 5 :
# 0-500, 500-750, 750-1250, 1250-1500, 1500-2250. Le jeu étire chaque segment sur les temps de shared/src/content/greatsword.ts.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

COAT, LINING, LEATHER, DARK = mat('manteau', (44,112,118)), mat('doublure', (26,66,76)), mat('cuir', (112,74,48)), mat('sombre', (46,44,54))
BONE, FUR, BRASS, STEEL, EDGE = mat('os', (232,216,180)), mat('fourrure', (214,200,176)), mat('laiton', (210,158,70)), mat('acier', (112,122,138)), mat('fil', (224,232,240))
SCARF, EYES, RUNE = mat('echarpe', (240,170,52)), mat('yeux', (120,235,255), 3), mat('rune', (90,220,255), 1)

# ---------------------------------------------------------------- squelette (avant les pièces : l'épée se modèle dans son os)
BONES = {'root': ((0,0,0), (0,0,0.3), None), 'hips': ((0,0.02,1.0), (0,0.02,1.2), 'root'), 'spine': ((0,0.02,1.2), (0,0,1.42), 'hips'),
    'chest': ((0,0,1.42), (0,0,1.72), 'spine'), 'neck': ((0,0,1.72), (0,-0.02,1.84), 'chest'), 'head': ((0,-0.02,1.84), (0,-0.02,2.3), 'neck'),
    'scarf1': ((0,0.17,1.74), (0,0.34,1.52), 'chest'), 'scarf2': ((0,0.34,1.52), (0,0.46,1.24), 'scarf1'), 'scarf3': ((0,0.46,1.24), (0,0.54,0.94), 'scarf2')}
IK = {}
for s, n in ((1, 'L'), (-1, 'R')):
    BONES |= {f'upperarm_{n}': ((s*0.3,0,1.62), (s*0.5,0.07,1.32), 'chest'), f'forearm_{n}': ((s*0.5,0.07,1.32), (s*0.58,-0.08,1.0), f'upperarm_{n}'),
        f'hand_{n}': ((s*0.58,-0.08,1.0), (s*0.6,-0.12,0.86), f'forearm_{n}'), f'thigh_{n}': ((s*0.15,0.02,1.0), (s*0.19,-0.07,0.54), 'hips'),
        f'shin_{n}': ((s*0.19,-0.07,0.54), (s*0.2,0.05,0.13), f'thigh_{n}'), f'foot_{n}': ((s*0.2,0.05,0.13), (s*0.22,-0.2,0.05), f'shin_{n}')}
    for t, end, copy in ((f'ik_hand_{n}', f'forearm_{n}', f'hand_{n}'), (f'ik_foot_{n}', f'shin_{n}', f'foot_{n}')):
        IK[t] = (end, copy); BONES[t] = (*BONES[copy][:2], 'root')

def blade(grip, az, el, roll):
    """Repère de l'épée : y = vers la pointe, z = tranchant. az 0 = devant, + = vers sa gauche ; el > 90 = passe derrière lui.
    roll 0 = coupe de haut en bas, 90 = coupe à plat vers sa gauche."""
    a, e, r = map(math.radians, (az, el, roll)); f = V((math.sin(a), -math.cos(a), 0)); side = V((math.cos(a), math.sin(a), 0))
    y = f*math.cos(e) + V((0,0,1))*math.sin(e); down = f*math.sin(e) - V((0,0,1))*math.cos(e)
    z = down*math.cos(r) + side*math.sin(r); x = y.cross(z)
    return Matrix.Translation(V(grip)) @ Matrix((x, y, z)).transposed().to_4x4()
BACK = blade((-0.36,0.25,1.78), 90, -58, 0)  # rangée en travers du dos, poignée au-dessus de l'épaule droite
BONES['sword'] = (BACK @ V((0,0,0)), BACK @ V((0,0.5,0)), 'root')

# ---------------------------------------------------------------- pièces
F = lambda name, limbs, m, voxel=0.035, tris=500, **k: flesh(name, limbs, m, voxel, tris, rough=k.pop('rough', 0.004), **k)
follow(['hips','spine','chest'])
F('torse', [[((0,0.02,1.02),(0.22,0.17,0.12)), ((0,0.01,1.25),(0.2,0.155,0.14)), ((0,0,1.5),(0.29,0.19,0.16)), ((0,0,1.64),(0.27,0.16,0.1))]], COAT, tris=700)
follow(['hips']); tube('ceinture', [(0,0.02,1.07),(0,0.02,1.17)], [0.245,0.235], LEATHER, LEATHER, 0.11, 0.06, 10, 1.0)
spike((0,-0.2,1.12), (0,-0.32,1.12), 0.075, BRASS, 6)
# manteau : quatre pans qui suivent les cuisses
def flap(x0, x1, y, dy, z1, m, groups):
    follow(groups); bm = bmesh.new(); grid = []
    for i in range(4):
        t = i/3; z = 1.1 + (z1-1.1)*t; w = 1 + 0.35*t
        grid.append([bm.verts.new((x*w, (y + dy*t)*(1-0.25*abs(x)/0.26), z)) for x in (x0, (x0+x1)/2, x1)])
    for p, q in zip(grid, grid[1:]):
        for j in range(2): bm.faces.new((p[j], p[j+1], q[j+1], q[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj('pan', bm, m); k = o.modifiers.new('e', 'SOLIDIFY'); k.thickness = 0.035; bake(o)
for s, n in ((1,'L'), (-1,'R')):
    flap(s*0.05, s*0.25, -0.17, -0.1, 0.62, COAT, ['hips', f'thigh_{n}'])
    flap(s*0.01, s*0.27, 0.19, 0.16, 0.46, COAT, ['hips', f'thigh_{n}'])
    flap(s*0.02, s*0.24, 0.165, 0.13, 0.5, LINING, ['hips', f'thigh_{n}'])
    follow(['hips', f'thigh_{n}', f'shin_{n}'])
    F('jambe', [[((s*0.14,0.02,1.0),0.13), ((s*0.18,-0.05,0.56),0.095), ((s*0.2,0.04,0.2),0.075)]], DARK, tris=260)
    follow([f'shin_{n}']); tube('botte', [(s*0.19,-0.03,0.5), (s*0.2,0.03,0.28), (s*0.2,0.05,0.1)], [0.125,0.115,0.105], LEATHER, LEATHER, 0.14, 0.07, 9)
    spike((s*0.19,-0.13,0.5), (s*0.2,-0.2,0.72), 0.09, BONE, 5, thin=0.5, wide=(1,0,0))  # genouillère
    follow([f'foot_{n}']); F('pied', [[((s*0.2,0.07,0.08),(0.09,0.1,0.08)), ((s*0.215,-0.16,0.06),(0.095,0.13,0.06))]], LEATHER, tris=160)
    # bras : manche, puis gros gantelet d'os
    follow(['chest', f'upperarm_{n}', f'forearm_{n}'])
    F('manche', [[((s*0.27,0,1.62),0.12), ((s*0.5,0.07,1.32),0.095), ((s*0.55,-0.02,1.14),0.085)]], COAT, tris=300)
    follow([f'forearm_{n}']); tube('gantelet', [(s*0.515,0.04,1.25), (s*0.55,-0.02,1.12), (s*0.58,-0.08,1.0)], [0.135,0.115,0.1], BONE, BONE, 0.11, 0.12, 8)
    follow([f'hand_{n}']); F('main', [[((s*0.585,-0.09,0.97),0.085), ((s*0.595,-0.12,0.9),0.08)]], LEATHER, tris=140)
# grande épaulière à gauche (écailles d'os et pointes), petite à droite : la silhouette dit où il regarde
follow(['upperarm_L'])
for i, (x, z, r) in enumerate(((0.36,1.74,0.23), (0.46,1.6,0.2), (0.53,1.47,0.16))): F('plaque', [[((x,0,z),(r,r*1.05,r*0.6))]], BONE if i % 2 == 0 else LEATHER, 0.03, 220)
for y in (-0.12, 0.02, 0.15): spike((0.42,y,1.82), (0.6,y*1.6,2.06), 0.06, BONE, 5, (-0.03,0,0.03))
follow(['upperarm_R']); F('plaque', [[((-0.35,0,1.69),(0.16,0.17,0.1))]], LEATHER, 0.03, 160)
# col de fourrure, écharpe à deux queues
follow(['chest'])
for k in range(16):
    a = 2*math.pi*k/16; d = V((math.sin(a), -math.cos(a), 0)); spike(V((0,0.02,1.7)) + d*0.12, V((0,0.02,1.74 + 0.05*(k % 2))) + d*0.31, 0.085, FUR, 5, (0,0,0.07))
tube('col', [(0,0.01,1.72), (0,0,1.84)], [0.2,0.17], SCARF, SCARF, 0.13, 0.05, 10)
follow(['scarf1','scarf2','scarf3'])
for s in (-1, 1):
    bm = bmesh.new(); pts = [V((s*0.06,0.16,1.78)), V((s*0.09,0.34,1.53)), V((s*0.12,0.46,1.24)), V((s*0.16,0.54 if s > 0 else 0.5,0.92 if s > 0 else 1.06))]; rows = []
    for i in range(9):
        c = curve(pts, i/8); w = 0.075 + 0.05*i/8; rows.append([bm.verts.new(c + V((-w,0,0))), bm.verts.new(c + V((w,0.02*(i % 2),0)))])
    for p, q in zip(rows, rows[1:]): bm.faces.new((p[0], p[1], q[1], q[0]))
    o = obj('echarpe', bm, SCARF); k = o.modifiers.new('e', 'SOLIDIFY'); k.thickness = 0.03; bake(o)
# heaume d'os : visière sombre, regard bleu, deux cornes couchées vers l'arrière
follow(['head'])
F('heaume', [[((0,0.0,2.1),(0.2,0.225,0.23)), ((0,-0.07,1.98),(0.16,0.18,0.13))]], BONE, 0.03, 700)
F('visiere', [[((0,-0.17,2.06),(0.15,0.09,0.045))]], DARK, 0.022, 160)
for s in (-1, 1):
    ball((s*0.07,-0.262,2.065), 0.03, EYES)
    spike((s*0.15,-0.04,2.2), (s*0.36,0.36,2.42), 0.085, DARK, 6, (s*0.1,0.0,0.07), 7)
    spike((s*0.1,-0.17,1.95), (s*0.05,-0.3,1.83), 0.05, BONE, 4)
spike((0,-0.2,2.2), (0,0.22,2.44), 0.07, BRASS, 5, (0,-0.02,0.1), 6, 0.4, (0,1,0))
# grande épée à un tranchant, dessinée dans le repère de son os (y = longueur, z = tranchant)
follow(['sword'])
def plate(name, outline, thick, m, m2=None, bevel=0.0):
    """Plaque découpée selon un contour (y, z). Le bord du côté du tranchant s'amincit jusqu'au fil."""
    bm = bmesh.new(); n = len(outline)
    A, B = ([bm.verts.new((sx*thick*(0.12 if edge else 1), y, z)) for y, z, edge in outline] for sx in (-0.5, 0.5))
    inner = [[bm.verts.new((sx*thick*0.5, y, z - (0.11 if edge else 0))) for y, z, edge in outline] for sx in (-1, 1)]
    for verts, core in ((A, inner[0]), (B, inner[1])):
        bm.faces.new(core)
        for i in range(n):
            j = (i+1) % n
            if outline[i][2] or outline[j][2]:
                f = bmesh.ops.contextual_create(bm, geom=[core[i], core[j], verts[j], verts[i]])['faces']
                for x in f: x.material_index = 1
    for i in range(n):
        j = (i+1) % n; bm.faces.new((A[i], A[j], B[j], B[i])).material_index = 1 if outline[i][2] and outline[j][2] else 0
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj(name, bm, m, m2 or m); o.data.transform(BACK); return o
plate('lame', [(0.3,0.24,1), (0.8,0.28,1), (1.4,0.32,1), (1.78,0.24,1), (2.02,-0.08,1), (1.72,-0.18,0), (1.1,-0.17,0), (1.02,-0.24,0), (0.9,-0.15,0), (0.3,-0.18,0)], 0.19, STEEL, EDGE)  # très épaisse : la caméra la voit souvent par la tranche
with place(BACK):
    for y in (0.5, 0.78, 1.06, 1.34): spike((0,y,-0.05), (0,y+0.22,0.03), 0.07, RUNE, 4, thin=1.9, wide=(0,0,1))  # runes : le jeu les fait briller avec la charge
    spike((0,0.27,0), (0,0.27,0.3), 0.07, BRASS, 6, (0,0.05,0)); spike((0,0.27,0), (0,0.27,-0.26), 0.07, BRASS, 6, (0,0.05,0)); ball((0,0.27,0), 0.085, BRASS)
    tube('poignee', [(0,-0.28,0), (0,0.24,0)], [0.038,0.042], LEATHER, LEATHER, 0.09, 0.1, 7); ball((0,-0.31,0), 0.065, BRASS)

rig = Rig(BONES, IK); rig.skin()

# ---------------------------------------------------------------- pose
# grip = poignée, mesurée depuis le milieu des épaules (axes du monde) : ainsi elle reste à portée de bras. held 0 = dans le dos.
STAND = dict(hips=(0,0,0), pitch=0, yaw=0, roll=0, chest=0, twist=0, tip=0, head=0, look=0, grip=(-0.06,-0.4,-0.52), az=12, el=32, edge=0, held=1,
    grab_R=1, grab_L=1, hand_R=(-0.42,-0.1,-0.62), hand_L=(0.42,-0.1,-0.62), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_L=0, heel_R=0,
    flow=0, wind=0, root=(0,0,0), spin=0, tumble=0)
REST_SWORD = rig.arm.bones['sword'].matrix_local.copy(); GAPS = {}
def pose(ms=0, **changes):
    p = {**STAND, **changes}; up = bpy.context.view_layer.update
    rig.turn('root', p['tumble'], p['spin']); rig.move('root', p['root'])
    rig.move('hips', p['hips']); rig.turn('hips', p['pitch'], p['yaw'], p['roll'])
    rig.turn('spine', p['chest']*0.45, p['twist']*0.45, p['tip']*0.5); rig.turn('chest', p['chest']*0.55, p['twist']*0.55, p['tip']*0.5)
    back = p['pitch'] + p['chest']; rig.turn('neck', -back*0.35); rig.turn('head', p['head'] - back*0.35, p['look'] - (p['twist']+p['yaw'])*0.75)
    w = lambda k: math.sin(2*math.pi*ms/700 - k)
    for i in (1, 2, 3): rig.turn(f'scarf{i}', p['flow']*(0.5 if i == 1 else 0.28) + p['wind']*w(i*0.9), p['wind']*0.8*w(i*0.9+1), 0)
    for n in 'LR': rig.move(f'ik_foot_{n}', p[f'foot_{n}']); rig.turn(f'ik_foot_{n}', p[f'heel_{n}'])
    up(); chest = rig.pb['chest'].matrix @ rig.arm.bones['chest'].matrix_local.inverted(); mid = chest @ V((0,0,1.62)); lead = rig.pb['root'].matrix @ rig.arm.bones['root'].matrix_local.inverted()
    want = blade(mid + lead.to_3x3() @ V(p['grip']), 0, 0, 0); want = Matrix.Translation(want.translation) @ lead.to_3x3().to_4x4() @ blade((0,0,0), p['az'], p['el'], p['edge'])
    rear = chest @ BACK; k = p['held']
    now = Matrix.Translation(rear.translation.lerp(want.translation, k)) @ rear.to_quaternion().slerp(want.to_quaternion(), k).to_matrix().to_4x4()
    rig.pb['sword'].matrix = now @ BACK.inverted() @ REST_SWORD
    for n, along in (('R', 0.14), ('L', -0.14)):
        rest = rig.arm.bones[f'ik_hand_{n}'].matrix_local; free = chest @ V((0,0,1.62)) + chest.to_3x3() @ V(p[f'hand_{n}'])
        goal = free.lerp(now @ V((0,along,0)), p[f'grab_{n}']); rig.pb[f'ik_hand_{n}'].matrix = Matrix.Translation(goal) @ chest.to_3x3().to_4x4() @ Matrix.Translation(-rest.translation) @ rest
    up()
    for n in 'LR':
        if p[f'grab_{n}'] > 0.98: GAPS[NAME[0]] = max(GAPS.get(NAME[0], 0), (rig.pb[f'hand_{n}'].head - rig.pb[f'ik_hand_{n}'].head).length)

NAME = ['']
def clip(name, ms, f, every=2): NAME[0] = name; rig.action(name, ms, f, every)
def keyed(name, ms, keys, every=2, **always):
    """keys : [(ms, changements)] ; chaque réglage garde sa dernière valeur jusqu'à la clé suivante qui le change."""
    names = {n for _, k in keys for n in k}; full = []; state = {n: always.get(n, STAND[n]) for n in names}
    for t, k in keys: state = {**state, **k}; full.append((t, dict(state)))
    clip(name, ms, lambda t: pose(t, **{**always, **{n: track([(a, k[n]) for a, k in full], t) for n in names}}), every)

SHEATHED = dict(held=0, grab_R=0, grab_L=0)
FEET = dict(foot_L=(0.02,-0.06,0), foot_R=(-0.02,0.06,0))
wave = lambda ms, period, shift=0.0: math.sin(2*math.pi*(ms/period - shift))
clip('idle', 2400, lambda t: pose(t, **SHEATHED, **FEET, hips=(0,0,-0.02+0.012*wave(t,2400)), chest=2*wave(t,2400), wind=5, hand_R=(-0.44,-0.06,-0.64), hand_L=(0.44,-0.06,-0.64)), 4)
clip('guard', 2400, lambda t: pose(t, hips=(0,0.02,-0.1+0.015*wave(t,2400)), chest=9+2*wave(t,2400), twist=-14, el=34+2*wave(t,2400,0.1), wind=5), 4)

def stride(t, period, reach, lift):
    out = {}
    for n, shift in (('L', 0), ('R', 0.5)):
        u = (t/period + shift) % 1  # moitié au sol (recule), moitié en l'air (revient)
        y = -reach + 2*reach*u*2 if u < 0.5 else reach*math.cos(math.pi*(u-0.5)*2); z = 0 if u < 0.5 else lift*math.sin(math.pi*(u-0.5)*2)
        out[f'foot_{n}'] = (0, y, z); out[f'heel_{n}'] = 38*max(0, y/reach) if u < 0.75 else -10
    return out
def run(t, period, reach, lift, lean, sway, **k):
    a = wave(t, period); pose(t, **{**stride(t, period, reach, lift), 'hips': (0,0,-0.1+0.07*abs(wave(t, period, 0.1))), 'chest': lean, 'pitch': 5, 'twist': sway*a, 'yaw': -sway*0.5*a, **k})
arms = lambda t, period: dict(hand_R=(-0.36,-0.12+0.34*-wave(t,period),-0.42+0.1*abs(wave(t,period))), hand_L=(0.36,-0.12+0.34*wave(t,period),-0.42+0.1*abs(wave(t,period))))
clip('run', 560, lambda t: run(t, 560, 0.46, 0.3, 16, 16, **SHEATHED, **arms(t, 560), flow=34, wind=11))
clip('sprint', 440, lambda t: run(t, 440, 0.55, 0.38, 30, 20, **SHEATHED, **arms(t, 440), flow=46, wind=14))
clip('carry', 700, lambda t: run(t, 700, 0.42, 0.2, 13, 7, grip=(-0.12,-0.34,-0.54+0.03*wave(t,350)), az=8, el=36+4*wave(t,350), flow=30, wind=8))

keyed('sheathe', 450, [(0, dict(el=34, chest=9)), (140, dict(grip=(-0.2,-0.12,0.3), el=130, chest=2)), (300, dict(held=0, grab_L=0)), (330, dict(grab_R=1)), (450, dict(grab_R=0, chest=0))], wind=6, flow=20)

def roll(name, sword):
    def f(t):
        k = track([(0,0),(60,0.06),(330,0.86),(420,1)], t); tuck = track([(0,0),(80,1),(300,1),(430,0)], t); a = math.radians(360*k); h = 0.52  # il tourne autour de son ventre, pas de ses pieds
        full = lambda lift: pose(t, tumble=360*k, root=(0, h*math.sin(a), h - h*math.cos(a) + lift), hips=(0,0,-0.18*tuck), chest=52*tuck, pitch=14*tuck, head=26*tuck,
            foot_L=(0.02,-0.12*tuck,0.42*tuck), foot_R=(-0.02,-0.02*tuck,0.36*tuck), flow=20, wind=14,
            **(dict(grip=(-0.2,-0.3,-0.4), az=-90, el=0, grab_L=0, hand_L=(0.3,-0.3,-0.4)) if sword else dict(**SHEATHED, hand_R=(-0.26,-0.32,-0.42), hand_L=(0.26,-0.32,-0.42))))
        full(0); low = min(min(rig.pb[b].head.z - r, rig.pb[b].tail.z - r) for b, r in (('head',0.2), ('chest',0.2), ('hips',0.2), ('foot_L',0.06), ('foot_R',0.06), ('shin_L',0.1)))
        full(-low if tuck > 0 else 0)  # posé au ras du sol, quel que soit le côté qui touche
    clip(name, 500, f)
roll('roll', False); roll('roll_drawn', True)
for name, keep in (('hurt', SHEATHED), ('hurt_drawn', dict(grab_L=0, hand_L=(0.6,-0.1,-0.2)))):
    keyed(name, 350, [(0, dict(chest=0)), (70, dict(chest=-30, head=-18, hips=(0,0.14,-0.08), twist=22, el=10)), (180, dict(chest=-22)), (350, dict(chest=4, head=0, hips=(0,0,-0.06), twist=0, el=30))], flow=-30, wind=12, **{**dict(hand_R=(-0.6,-0.2,-0.2), hand_L=(0.6,-0.2,-0.2)), **keep})
keyed('dead', 900, [(0, dict(chest=-20)), (250, dict(chest=-26, hips=(0,0.1,-0.35), tumble=-18, root=(0,0.05,0))), (560, dict(tumble=-86, root=(0,0.5,0.2), hips=(0,0,-0.1), chest=-4)), (640, dict(root=(0,0.5,0.26))), (720, dict(root=(0,0.5,0.2))), (900, {})],
    **SHEATHED, hand_R=(-0.62,0.02,-0.2), hand_L=(0.62,0.02,-0.3), flow=10)

# --- coups. Préparation ample et tenue (on doit la lire), frappe brutale, puis l'épée reste au sol : ça pèse.
OVER = dict(grip=(-0.1,0.02,0.42), az=0, el=208, edge=0, chest=-20, pitch=-4, twist=-22, hips=(0,0.12,-0.12), foot_L=(0.06,-0.34,0), foot_R=(-0.08,0.32,0), heel_R=12, head=6)
DOWN = dict(grip=(-0.02,-0.46,-0.46), az=0, el=-26, chest=40, pitch=14, twist=8, hips=(0,-0.2,-0.3), foot_L=(0.08,-0.52,0), foot_R=(-0.08,0.42,0), heel_R=34, head=-14)
LIFT = dict(grip=(-0.06,-0.4,-0.52), az=12, el=30, chest=10, pitch=0, twist=-14, hips=(0,0.02,-0.1), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_R=0, head=0)
fall = [(500, OVER), (560, dict(grip=(-0.06,-0.3,0.4), el=120, chest=0)), (640, dict(grip=(-0.02,-0.5,-0.1), el=30, chest=26)), (720, DOWN), (750, {}), (800, dict(hips=(0,-0.2,-0.34))), (1050, dict(hips=(0,-0.2,-0.28)))]
keyed('draw', 1500, [(0, dict(held=0, grab_L=0, grab_R=0, chest=12)), (150, dict(grab_R=1, twist=-30, hand_L=(0.4,-0.36,-0.2))), (180, {}), (330, dict(held=1, grab_L=1, grip=OVER['grip'], az=0, el=196)), *fall, (1500, LIFT)], flow=26, wind=8)
keyed('chop', 1500, [(0, LIFT), (260, dict(grip=(-0.2,-0.2,0.1), el=110, chest=-6, twist=-26)), (430, OVER), *fall, (1500, LIFT)], flow=20, wind=8)
# entaille puissante : l'épée part loin derrière à droite, buste vrillé, puis traverse en diagonale
WOUND = dict(grip=(-0.36,0.06,0.16), az=-158, el=22, edge=60, twist=-58, yaw=-20, chest=4, pitch=0, hips=(-0.06,0.16,-0.2), foot_L=(0.02,-0.4,0), foot_R=(-0.12,0.36,0), heel_R=0, head=0)
keyed('strong', 1500, [(0, dict(DOWN, edge=20)), (230, dict(grip=(-0.4,-0.24,-0.3), az=-80, el=-6, edge=70, twist=-40, chest=16)), (430, WOUND), (500, {}), (575, dict(grip=(-0.2,-0.44,0.08), az=-70, el=16, twist=-14, yaw=0)),
    (660, dict(grip=(0.08,-0.5,-0.24), az=14, el=-8, twist=24, yaw=12, chest=26)), (740, dict(grip=(0.24,-0.42,-0.46), az=70, el=-20, edge=60, twist=46, yaw=22, chest=34, hips=(0.05,-0.18,-0.32), foot_R=(0.0,-0.3,0), foot_L=(0.1,0.3,0), heel_L=30, head=-8)), (1050, {}), (1500, LIFT | dict(edge=0, yaw=0, heel_L=0))], flow=26, wind=10)
# vraie entaille : ramassé bas à gauche, remontée qui l'arrache du sol, puis tout le poids retombe
LOW = dict(grip=(0.34,-0.06,-0.44), az=152, el=-8, edge=-60, twist=54, yaw=24, chest=22, pitch=8, hips=(0.05,0.14,-0.4), foot_L=(0.12,0.32,0), foot_R=(-0.1,-0.36,0), heel_L=26, heel_R=0, head=-6)
keyed('true', 2250, [(0, dict(grip=(0.24,-0.42,-0.46), az=70, el=-20, edge=-30, twist=46, yaw=22, chest=34, hips=(0.05,-0.18,-0.32), foot_R=(0,-0.3,0), foot_L=(0.1,0.3,0), heel_L=30)), (400, LOW), (500, {}),
    (580, dict(grip=(0.16,-0.42,-0.36), az=80, el=0, twist=20, yaw=0)), (680, dict(grip=(-0.06,-0.5,0.02), az=0, el=36, edge=-20, twist=-14, chest=-4, hips=(0,-0.1,0))), (750, dict(grip=(-0.1,-0.3,0.36), el=84, edge=0, chest=-16, twist=-24, root=(0,0,0.18), foot_L=(0.04,0.1,0.12), foot_R=(-0.04,0.1,0.06), heel_L=40, heel_R=40)),
    (1000, dict(grip=(-0.08,0.04,0.44), el=214, chest=-28, pitch=-8, hips=(0,0.1,0.02), root=(0,0,0.46), foot_L=(0.06,-0.1,0.34), foot_R=(-0.06,0.3,0.24))), (1200, dict(el=222, root=(0,0,0.4))), (1250, {}),
    (1330, dict(grip=(-0.04,-0.36,0.34), el=110, chest=0, root=(0,0,0.24))), (1420, dict(DOWN, grip=(0,-0.48,-0.5), el=-24, chest=48, pitch=20, hips=(0,-0.24,-0.42), root=(0,0,0), foot_L=(0.1,-0.6,0), foot_R=(-0.12,0.4,0), heel_L=0, heel_R=40)), (1500, {}),
    (1560, dict(hips=(0,-0.24,-0.47))), (1800, dict(hips=(0,-0.24,-0.4))), (1950, {}), (2250, LIFT)], flow=34, wind=14)
keyed('sweep', 1500, [(0, LIFT), (380, dict(grip=(-0.42,-0.02,-0.18), az=-142, el=2, edge=90, twist=-56, yaw=-22, chest=10, hips=(-0.05,0.1,-0.2), foot_L=(0.06,-0.32,0), foot_R=(-0.1,0.3,0))), (500, {}), (600, dict(grip=(-0.1,-0.52,-0.2), az=-30, el=-3, twist=0, yaw=0)),
    (740, dict(grip=(0.4,-0.24,-0.2), az=112, el=-2, twist=54, yaw=24, hips=(0.04,-0.06,-0.22))), (950, dict(az=124)), (1500, LIFT | dict(edge=0, yaw=0))], flow=24, wind=12)
keyed('rise', 1500, [(0, dict(grip=(0.4,-0.24,-0.2), az=112, el=-2, edge=90, twist=54, yaw=24, chest=10)), (380, dict(grip=(0.34,-0.14,-0.46), az=126, el=-18, edge=-60, chest=24, hips=(0.04,0,-0.32), foot_L=(0.1,0.28,0), foot_R=(-0.08,-0.28,0))), (500, {}),
    (610, dict(grip=(0.1,-0.5,-0.26), az=40, el=6, twist=10, yaw=0, hips=(0,-0.08,-0.15))), (740, dict(grip=(-0.22,-0.3,0.26), az=-36, el=66, twist=-36, yaw=-12, chest=-14, hips=(0,-0.1,0), heel_L=26)), (950, {}), (1500, LIFT | dict(edge=0, yaw=0, heel_L=0))], flow=24, wind=10)
keyed('tackle', 1500, [(0, OVER), (500, dict(grip=(-0.36,0.02,-0.32), az=-164, el=-6, twist=-40, yaw=-30, chest=16, hips=(0,0.14,-0.26))), (640, dict(twist=-52, yaw=-38, chest=30, pitch=16, hips=(0,-0.26,-0.24), foot_L=(0.04,-0.6,0), foot_R=(-0.08,0.42,0), heel_R=40, head=-10)), (900, {}), (1500, LIFT | dict(yaw=0))], flow=40, wind=12)

print('mains loin de la poignée (m) :', {n: round(x, 2) for n, x in GAPS.items() if x > 0.05} or 'aucune')
rig.export(sys.argv[1])
