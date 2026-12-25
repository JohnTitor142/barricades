# Béhémoth original : boules reliées -> maillage fusionné -> facettes. Face vers -Y, Z en haut, unités = mètres.
# Modèle, squelette et animations (attente, marche, écrasement), exportés en GLB.
# Usage (Python 3.13 + `pip install bpy`) :
#   python tools/blender/behemoth.py client/src/maquette3d/assets/behemoth.glb [dossier_images_de_controle]
import bpy, bmesh, math, random, sys
from mathutils import Vector, Quaternion, noise
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
V = Vector

def mat(name, rgb, rough=0.85, glow=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    lin = [(c/255)**2.2 for c in rgb]
    b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Roughness'].default_value = rough
    if glow:
        b.inputs['Emission Color'].default_value = (*lin, 1); b.inputs['Emission Strength'].default_value = glow
    return m
HIDE, BELLY, ROCK, HORN, EMBER, MOUTH = (mat('peau',(88,66,74)), mat('ventre',(150,108,92)), mat('roche',(62,62,70),0.7),
    mat('corne',(222,204,164),0.5), mat('braise',(255,140,40),0.5,4.0), mat('gueule',(70,20,22)))

def obj(name, bm, m, smooth=False):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); me.materials.append(m)
    return o

def ball(bm, p, r):
    g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)
    bmesh.ops.translate(bm, verts=g['verts'], vec=p)

def limb(bm, pts):
    for (a, ra), (b, rb) in zip(pts, pts[1:]):
        a, b = V(a), V(b)
        n = max(2, int((b-a).length / (min(ra, rb)*0.3)) + 1)
        for i in range(n+1):
            t = i/n; ball(bm, a.lerp(b, t), ra+(rb-ra)*t)

def fuse(name, bm, m, voxel, tris, rough=0.04):
    o = obj(name, bm, m)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 4; s.factor = 0.6
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    for v in me.vertices:  # bosses et creux pour casser l'aspect « ballons »
        v.co += v.normal * noise.noise(v.co*2.3) * rough*2
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / max(1, len(me.polygons)*2))
    return o

def spike(base, tip, r, m, sides=5, bend=(0,0,0), steps=5):
    bm = bmesh.new(); a, c = V(base), V(tip); b = (a+c)/2 + V(bend); rings = []
    for i in range(steps):
        t = i/steps
        p = a.lerp(b, t).lerp(b.lerp(c, t), t)
        d = (b.lerp(c, t) - a.lerp(b, t)).normalized()
        x = d.orthogonal().normalized(); y = d.cross(x)
        rr = r*(1-t)**0.8
        rings.append([bm.verts.new(p + (x*math.cos(k*2*math.pi/sides) + y*math.sin(k*2*math.pi/sides))*rr) for k in range(sides)])
    top = bm.verts.new(c)
    for u, w in zip(rings, rings[1:]):
        for k in range(sides): bm.faces.new((u[k], u[(k+1)%sides], w[(k+1)%sides], w[k]))
    for k in range(sides): bm.faces.new((rings[-1][k], rings[-1][(k+1)%sides], top))
    bm.faces.new(rings[0][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj('pointe', bm, m)

# --- tronc : bassin bas, garrot énorme
bm = bmesh.new()
limb(bm, [((0,1.5,1.9),0.75), ((0,0.7,2.3),0.85), ((0,-0.2,3.0),1.35), ((0,-0.7,3.25),1.2), ((0,-1.45,2.85),0.62)])
ball(bm, V((0.65,-0.25,3.45)), 0.85); ball(bm, V((-0.65,-0.25,3.45)), 0.85)
fuse('tronc', bm, HIDE, 0.13, 3200, 0.07)
bm = bmesh.new(); limb(bm, [((0,-1.05,2.5),0.7), ((0,-0.1,2.2),0.78), ((0,0.9,1.85),0.55)]); fuse('ventre', bm, BELLY, 0.12, 900)
for s in (-1, 1):
    # --- bras géants, il marche sur les poings
    bm = bmesh.new(); limb(bm, [((s*1.2,-0.55,3.3),0.75), ((s*1.9,-0.55,2.45),0.55), ((s*2.05,-0.9,1.75),0.42)]); fuse('bras', bm, HIDE, 0.11, 900, 0.05)
    bm = bmesh.new(); limb(bm, [((s*2.05,-0.9,1.75),0.45), ((s*2.15,-1.35,1.05),0.72), ((s*2.15,-1.6,0.6),0.5)]); ball(bm, V((s*2.15,-1.85,0.45)), 0.55); fuse('avantbras', bm, HIDE, 0.11, 1100, 0.06)
    for i in range(4):
        x = s*2.15 + (i-1.5)*0.27
        spike((x,-2.2,0.45), (x*1.02,-2.85,0.04), 0.15, HORN, bend=(0,-0.1,0.25))
    for i, (p, t) in enumerate([((2.45,-1.0,1.55),(3.15,-0.55,1.95)), ((2.6,-1.35,1.15),(3.35,-1.0,1.3)), ((1.75,-0.4,3.75),(2.55,0.1,4.6)), ((1.25,-0.1,4.05),(1.6,0.6,5.0))]):
        spike((s*p[0],p[1],p[2]), (s*t[0],t[1],t[2]), 0.36 if i>1 else 0.24, ROCK)
    # --- jambes courtes et pliées
    bm = bmesh.new(); limb(bm, [((s*0.65,1.45,1.9),0.62), ((s*1.05,0.9,1.15),0.38), ((s*1.05,1.6,0.55),0.26), ((s*1.08,1.25,0.22),0.3)]); fuse('jambe', bm, HIDE, 0.09, 900)
    for i in range(3):
        x = s*1.08 + (i-1)*0.24
        spike((x,1.05,0.22), (x,0.55,0.03), 0.11, HORN, bend=(0,-0.05,0.12))
    # --- cornes recourbées vers l'avant
    spike((s*0.3,-1.95,3.25), (s*1.55,-3.0,4.15), 0.27, HORN, sides=7, bend=(s*0.75,-0.25,-0.5), steps=12)
    spike((s*0.3,-2.3,2.35), (s*0.5,-2.75,2.95), 0.11, HORN, bend=(s*0.2,-0.2,0))  # défenses
    bm = bmesh.new(); ball(bm, V((s*0.27,-2.47,2.92)), 0.085); obj('oeil', bm, EMBER)
# --- tête basse, mâchoire lourde
bm = bmesh.new(); limb(bm, [((0,-1.6,2.95),0.55), ((0,-2.15,2.85),0.46), ((0,-2.7,2.65),0.27)]); ball(bm, V((0,-2.2,3.07)), 0.34); fuse('tete', bm, HIDE, 0.07, 900, 0.02)
bm = bmesh.new(); limb(bm, [((0,-1.7,2.4),0.38), ((0,-2.3,2.15),0.3), ((0,-2.65,2.2),0.2)]); fuse('machoire', bm, BELLY, 0.07, 400, 0.02)
bm = bmesh.new(); limb(bm, [((0,-1.9,2.55),0.3), ((0,-2.45,2.42),0.17)]); obj('gueule', bm, MOUTH)
for i in range(6):
    x = (i-2.5)*0.085; spike((x,-2.62,2.3), (x,-2.68,2.52), 0.045, HORN)
# --- queue et massue
bm = bmesh.new(); limb(bm, [((0,1.7,1.85),0.6), ((0,2.8,1.45),0.4), ((0.35,3.8,1.2),0.28), ((0.9,4.6,1.25),0.22)]); fuse('queue', bm, HIDE, 0.09, 900)
bm = bmesh.new(); ball(bm, V((1.15,4.95,1.3)), 0.5); fuse('massue', bm, ROCK, 0.1, 220, 0.09)
for k in range(9):
    d = V((math.cos(k*2.4), math.sin(k*2.4)*0.8+0.3, ((k%3)-1)*0.8)).normalized()
    c = V((1.15,4.95,1.3)); spike(c+d*0.35, c+d*1.0, 0.16, HORN)
# --- échine de roche, avec des fissures de braise
for i, (y, z, h) in enumerate([(-0.95,4.2,0.8), (-0.35,4.5,1.3), (0.3,4.0,1.05), (0.85,3.05,0.8), (1.45,2.55,0.65), (2.3,2.05,0.45), (3.1,1.65,0.32)]):
    spike((0,y,z-0.35), (0,y+h*0.6,z+h*0.75), h*0.42, ROCK, sides=4)
    for s in (-1,1):
        if i < 5: spike((s*0.5,y+0.15,z-0.55), (s*0.95,y+0.15+h*0.5,z+h*0.25), h*0.26, ROCK, sides=4)
for s in (-1,1):
    for k in range(4):
        p = V((s*(1.05+0.12*k), -0.95+0.3*k, 3.85-0.12*k)); spike(p, p+V((s*0.06,0.22,-0.42)), 0.055, EMBER, sides=4)

# ---------------------------------------------------------------- squelette
def freeze(o):  # applique les modificateurs : le poids se calcule sur le maillage final
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
parts = [o for o in sc.objects if o.type == 'MESH']
for o in parts: freeze(o)

BONES = {'root': ((0,1.2,0), (0,1.2,0.5), None), 'hips': ((0,1.5,1.9), (0,0.7,2.3), 'root'), 'spine': ((0,0.7,2.3), (0,-0.2,3.0), 'hips'),
    'chest': ((0,-0.2,3.0), (0,-1.2,3.0), 'spine'), 'neck': ((0,-1.2,3.0), (0,-1.7,2.95), 'chest'), 'head': ((0,-1.7,2.95), (0,-2.7,2.7), 'neck'),
    'jaw': ((0,-1.75,2.45), (0,-2.65,2.2), 'head'), 'tail1': ((0,1.7,1.85), (0,2.8,1.45), 'hips'), 'tail2': ((0,2.8,1.45), (0.35,3.8,1.2), 'tail1'),
    'tail3': ((0.35,3.8,1.2), (1.15,4.95,1.3), 'tail2')}
TARGETS = {}
for n, s in (('L', 1), ('R', -1)):
    BONES[f'upperarm_{n}'] = ((s*1.2,-0.55,3.3), (s*2.05,-0.9,1.75), 'chest')
    BONES[f'forearm_{n}'] = ((s*2.05,-0.9,1.75), (s*2.15,-1.6,0.6), f'upperarm_{n}')
    BONES[f'hand_{n}'] = ((s*2.15,-1.6,0.6), (s*2.15,-2.3,0.4), f'forearm_{n}')
    BONES[f'thigh_{n}'] = ((s*0.65,1.45,1.9), (s*1.05,0.9,1.15), 'hips')
    BONES[f'shin_{n}'] = ((s*1.05,0.9,1.15), (s*1.05,1.6,0.55), f'thigh_{n}')
    BONES[f'foot_{n}'] = ((s*1.08,1.6,0.55), (s*1.08,1.0,0.2), f'shin_{n}')
    TARGETS[f'ik_hand_{n}'] = f'hand_{n}'; TARGETS[f'ik_foot_{n}'] = f'foot_{n}'
for t, b in TARGETS.items(): BONES[t] = (BONES[b][0], BONES[b][1], 'root')

arm = bpy.data.armatures.new('squelette'); rig = bpy.data.objects.new('squelette', arm); sc.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, parent) in BONES.items():
    b = arm.edit_bones.new(n); b.head, b.tail = V(h), V(t)
    if parent: b.parent = arm.edit_bones[parent]
    b.use_deform = not n.startswith('ik_') and n != 'root'
bpy.ops.object.mode_set(mode='OBJECT')

# --- poids : chaque sommet suit les deux os les plus proches parmi ceux permis pour sa pièce
def dist(p, n):
    a, b = V(BONES[n][0]), V(BONES[n][1]); t = max(0, min(1, (p-a).dot(b-a)/(b-a).length_squared))
    return (p - a.lerp(b, t)).length
DEFORM = [n for n in BONES if not n.startswith('ik_') and n != 'root']
def allowed(o):
    kind = o.name.split('.')[0]
    side = 'L' if sum(v.co.x for v in o.data.vertices) > 0 else 'R'
    return {'tronc': ['hips','spine','chest','neck'], 'ventre': ['hips','spine','chest'], 'bras': ['chest', f'upperarm_{side}'],
        'avantbras': [f'upperarm_{side}', f'forearm_{side}', f'hand_{side}'], 'jambe': ['hips', f'thigh_{side}', f'shin_{side}', f'foot_{side}'],
        'queue': ['hips','tail1','tail2','tail3'], 'massue': ['tail3'], 'tete': ['neck','head'], 'machoire': ['jaw'], 'gueule': ['jaw'], 'oeil': ['head']}.get(kind)
for o in parts:
    names = allowed(o)
    if names is None:  # pointe, griffe, dent : rigide, sur l'os le plus proche de sa base (les premiers sommets)
        base = sum((v.co for v in list(o.data.vertices)[:4]), V()) / 4
        names = [min(DEFORM, key=lambda n: dist(base, n))]
    groups = {n: o.vertex_groups.new(name=n) for n in names}
    for v in o.data.vertices:
        w = sorted(((1/(dist(v.co, n)+0.05)**6, n) for n in names), reverse=True)[:2]
        total = sum(x for x, _ in w)
        for x, n in w: groups[n].add([v.index], x/total, 'REPLACE')

bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
body = parts[0]; body.name = 'behemoth'; body.parent = rig
body.modifiers.new('arm', 'ARMATURE').object = rig

pb = rig.pose.bones
for n in 'LR':
    c = pb[f'forearm_{n}'].constraints.new('IK'); c.target = rig; c.subtarget = f'ik_hand_{n}'; c.chain_count = 2
    c = pb[f'shin_{n}'].constraints.new('IK'); c.target = rig; c.subtarget = f'ik_foot_{n}'; c.chain_count = 2
    for part in ('hand', 'foot'):  # poing et pied gardent l'orientation de leur cible
        c = pb[f'{part}_{n}'].constraints.new('COPY_ROTATION'); c.target = rig; c.subtarget = f'ik_{part}_{n}'
for b in pb: b.rotation_mode = 'QUATERNION'

# ---------------------------------------------------------------- animations (60 images/s)
sc.render.fps = 60
def rest(n): return arm.bones[n].matrix_local.to_3x3()
def turn(n, pitch=0.0, yaw=0.0):  # degrés, repère du monde : pitch > 0 = vers l'avant/le bas
    q = Quaternion((0,0,1), math.radians(yaw)) @ Quaternion((1,0,0), math.radians(pitch))
    r = rest(n).to_quaternion()
    pb[n].rotation_quaternion = r.inverted() @ q @ r
def move(n, world_offset): pb[n].location = rest(n).inverted() @ V(world_offset)

def pose(frame, hips=(0,0,0), pitch=None, yaw=None, hands=None, hand_pitch=0, feet=None):
    pitch, yaw = pitch or {}, yaw or {}
    for n in DEFORM:
        if n.startswith(('upperarm','forearm','thigh','shin','hand','foot')): continue
        turn(n, pitch.get(n, 0), yaw.get(n, 0)); pb[n].keyframe_insert('rotation_quaternion', frame=frame)
    move('hips', hips); pb['hips'].keyframe_insert('location', frame=frame)
    for i, n in enumerate('LR'):
        s = 1 if n == 'L' else -1
        h = V(hands[i]) if hands else V(BONES[f'hand_{n}'][0])
        move(f'ik_hand_{n}', h - V(BONES[f'hand_{n}'][0])); turn(f'ik_hand_{n}', hand_pitch)
        f = V(feet[i]) if feet else V((0,0,0))
        move(f'ik_foot_{n}', f); turn(f'ik_foot_{n}')
        for t in (f'ik_hand_{n}', f'ik_foot_{n}'):
            pb[t].keyframe_insert('location', frame=frame); pb[t].keyframe_insert('rotation_quaternion', frame=frame)

def action(name, keys):
    rig.animation_data_create(); a = bpy.data.actions.new(name); a.use_fake_user = True; rig.animation_data.action = a
    for ms, args in keys: pose(round(ms*0.06), **args)

H = lambda x, y, z: [(x, y, z), (-x, y, z)]  # les deux poings, en miroir
breath = dict(hips=(0,0,-0.12), pitch={'chest': 4, 'head': -3, 'jaw': 6, 'tail2': 4}, yaw={'tail1': 6, 'tail2': 8})
action('idle', [(0, {}), (1200, breath), (2400, {})])

def step(t):  # marche sur les poings : une diagonale avance pendant que l'autre pousse
    keys = []
    for i in range(9):
        u = i/8; a = u*2*math.pi
        def foot(phase): return V((0, -math.cos(a+phase)*0.55, max(0, math.sin(a+phase))*0.6))
        hl = V(BONES['hand_L'][0]) + foot(0); hr = V(BONES['hand_R'][0]) + foot(math.pi)
        keys.append((u*t, dict(hips=(0,0,-0.1+0.12*abs(math.sin(a))), pitch={'head': 4*math.sin(2*a)}, yaw={'chest': 5*math.sin(a), 'tail1': -9*math.sin(a), 'tail2': -9*math.sin(a-0.6)},
            hands=[hl, hr], feet=[foot(math.pi), foot(0)])))
    return keys
action('walk', step(1400))

apex = dict(hips=(0,0.35,-0.15), pitch={'hips': -10, 'spine': -34, 'chest': -16, 'neck': 6, 'head': -14, 'jaw': 38, 'tail1': 22, 'tail2': 10},
    hands=H(1.35,-0.7,6.3), hand_pitch=-75)
higher = dict(apex, pitch=dict(apex['pitch'], spine=-37, jaw=42), hands=H(1.3,-0.45,6.45))
hit = dict(hips=(0,-0.35,-0.5), pitch={'hips': 3, 'spine': 10, 'chest': 8, 'neck': 8, 'head': 6, 'jaw': 24, 'tail1': -12, 'tail2': -8}, hands=H(1.15,-3.05,0.5), hand_pitch=8)
stuck = dict(hit, hips=(0,-0.3,-0.55), pitch=dict(hit['pitch'], head=16, jaw=12, neck=12))
action('slam', [
    (0, {}),
    (260, dict(hips=(0,0.25,-0.45), pitch={'spine': 8, 'chest': 6, 'head': 8, 'tail1': -6}, hand_pitch=0)),  # il se ramasse
    (900, apex), (1150, higher),                                                                              # dressé, temps marqué
    (1250, dict(apex, pitch=dict(apex['pitch'], spine=-18, chest=-4), hands=H(1.25,-2.6,4.6), hand_pitch=-35)),
    (1350, hit), (1480, dict(hit, hips=(0,-0.35,-0.62))), (1650, stuck), (2400, stuck),                        # impact puis coincé
    (2750, dict(hips=(0,0,-0.25), pitch={'spine': -6}, hands=H(1.9,-2.0,1.4))), (3000, {})])

# Queue : elle s'enroule à sa gauche au ras du sol (0 à 900), fauche tout l'arrière (1050 à 1550), puis revient.
def lash(k, low=1.0, **more):  # k : -1 = tout d'un côté, 1 = de l'autre
    return dict(dict(hips=(-0.12*k,-0.05,-0.3*low), pitch={'hips': 3*low, 'chest': 4, 'head': 4, 'jaw': 10, 'tail1': -15*low, 'tail2': -5*low}, yaw={'hips': 24*k, 'spine': -14*k, 'chest': -10*k, 'head': 22*k, 'tail1': 36*k, 'tail2': 30*k, 'tail3': 24*k}), **more)
action('tail', [(0, {}), (450, lash(-0.6, 0.5)), (850, lash(-1)), (1050, lash(-1.06)), (1180, lash(-0.55)), (1300, lash(0.05)), (1420, lash(0.65)), (1550, lash(1)), (1750, lash(1.08)), (2500, lash(0.8, 0.8)), (3400, {})])

# Piétinement : poing gauche (900), poing droit (1450), puis il se soulève et retombe de tout son poids (2450).
def fists(l, r): return [V(BONES['hand_L'][0]) + V(l), V(BONES['hand_R'][0]) + V(r)]
crash = dict(hips=(0,0,-0.75), pitch={'spine': 6, 'chest': 4, 'neck': 6, 'head': 8, 'jaw': 28, 'tail1': 10, 'tail2': 8}, hands=fists((0.3,0,-0.12), (-0.3,0,-0.12)), feet=[V((0.2,0,0)), V((-0.2,0,0))])
rise = dict(hips=(0,0.1,0.3), pitch={'hips': -8, 'spine': -20, 'chest': -8, 'head': -12, 'jaw': 40, 'tail1': 12}, hands=fists((0.2,-0.2,2.3), (-0.2,-0.2,2.3)), hand_pitch=-25)
action('stomp', [(0, {}), (300, dict(hips=(-0.2,0.05,-0.3), pitch={'chest': 6, 'head': 10}, yaw={'chest': -6})),
    (650, dict(hips=(-0.35,0.1,-0.1), pitch={'spine': -10, 'head': 8, 'jaw': 16}, yaw={'spine': -8, 'chest': -10, 'head': 24}, hands=fists((0.4,-0.1,2.0), (0,0,0)))),
    (780, dict(hips=(-0.35,0.1,-0.05), pitch={'spine': -12, 'head': 8, 'jaw': 20}, yaw={'spine': -8, 'chest': -10, 'head': 24}, hands=fists((0.4,-0.1,2.15), (0,0,0)))),
    (900, dict(hips=(0.15,-0.05,-0.4), pitch={'spine': 5, 'chest': 5, 'head': 10}, yaw={'chest': 6, 'head': 14}, hands=fists((0.3,-0.1,-0.1), (0,0,0)))),
    (1200, dict(hips=(0.35,0.1,-0.1), pitch={'spine': -10, 'head': 8, 'jaw': 16}, yaw={'spine': 8, 'chest': 10, 'head': -24}, hands=fists((0.2,-0.1,0), (-0.4,-0.1,2.0)))),
    (1330, dict(hips=(0.35,0.1,-0.05), pitch={'spine': -12, 'head': 8, 'jaw': 20}, yaw={'spine': 8, 'chest': 10, 'head': -24}, hands=fists((0.2,-0.1,0), (-0.4,-0.1,2.15)))),
    (1450, dict(hips=(-0.15,-0.05,-0.4), pitch={'spine': 5, 'chest': 5, 'head': 10}, yaw={'chest': -6, 'head': -14}, hands=fists((0.2,-0.1,0), (-0.3,-0.1,-0.1)))),
    (1700, dict(hips=(0,0.05,-0.55), pitch={'spine': 6, 'head': 10})), (2150, rise), (2320, dict(rise, hips=(0,0.1,0.36), hands=fists((0.2,-0.2,2.45), (-0.2,-0.2,2.45)))),
    (2450, crash), (2560, dict(crash, hips=(0,0,-0.62))), (2700, crash), (3150, crash), (3600, {})])

# Charge : il gratte le sol et baisse les cornes (0 à 1100), galope (1100 à 2500), dérape (3100), souffle. Il avance dans les règles, pas ici.
LOW = dict(hips=(0,0.1,-0.45), pitch={'spine': 12, 'chest': 8, 'neck': 8, 'head': 4, 'jaw': 10, 'tail1': 10})
def bound(u):  # un bond : les poings se posent ensemble, puis les pattes
    a = 2*math.pi*u; c, d = math.cos(a), math.sin(a)
    return dict(hips=(0,0,-0.12+0.22*d), pitch={'hips': 7*c, 'spine': 6+5*c, 'chest': 6, 'neck': 8, 'head': 2-8*c, 'jaw': 22, 'tail1': 14-10*c, 'tail2': -8*c},
        hands=fists((-0.3,-0.35-0.85*c,max(0,d)*0.9), (0.3,-0.35-0.85*c,max(0,d)*0.9)), feet=[V((0,0.85*c,max(0,-d)*0.6)), V((0,0.85*c,max(0,-d)*0.6))])
skid = dict(hips=(0,0.45,-0.5), pitch={'hips': -4, 'spine': -8, 'head': 12, 'jaw': 26, 'tail1': 16}, hands=fists((0.25,-0.7,-0.05), (-0.25,-0.7,-0.05)), feet=[V((0.15,-0.5,0)), V((-0.15,-0.5,0))])
action('charge', [(0, {}), (300, LOW), (450, dict(LOW, hands=fists((0,-0.3,0.7), (0,0,0)))), (600, dict(LOW, hands=fists((0,0.7,0.05), (0,0,0)))), (750, dict(LOW, hips=(0,0.4,-0.6), hands=fists((0,0.1,0), (0,0,0)))), (1050, dict(LOW, hips=(0,0.55,-0.65)))]
    + [(1100 + 350*k/8, bound(0.05 + k/8)) for k in range(33)] + [(2640, skid), (3000, dict(skid, hips=(0,0.4,-0.6))), (3400, dict(skid, hips=(0,0.15,-0.4), pitch={'head': 10, 'jaw': 20})), (3900, {})])

down = dict(hips=(0,-0.1,-1.15), pitch={'hips': 4, 'spine': 12, 'chest': 6, 'neck': 14, 'head': 10, 'jaw': 26, 'tail1': 4}, yaw={'neck': 14, 'head': 16}, hands=H(2.7,-2.1,0.45), feet=[V((0.35,0.3,0)), V((-0.35,0.3,0))])
action('death', [(0, {}), (500, dict(hips=(0,0.3,0), pitch={'hips': -8, 'spine': -24, 'chest': -12, 'head': -20, 'jaw': 44, 'tail1': 14}, hands=H(2.2,-1.5,1.8))),
    (950, dict(hips=(0,0.3,-0.05), pitch={'hips': -8, 'spine': -20, 'chest': -10, 'head': -24, 'jaw': 48, 'tail1': 12}, hands=H(2.3,-1.5,1.9))),
    (1450, down), (1560, dict(down, hips=(0,-0.1,-1.05))), (1700, down), (3000, down)])

# Il chancelle (garde parfaite) : la tête est déportée de côté, il fléchit et reste penché, le crâne à portée des lames, puis se reprend.
knock = dict(hips=(0.2,0.2,-0.6), pitch={'hips': 3, 'spine': 9, 'chest': 8, 'neck': 4, 'head': -6, 'jaw': 38, 'tail1': 8}, yaw={'neck': 18, 'head': 30}, hands=fists((0.4,0.1,0.5), (-0.3,0.1,0)))
sag = dict(hips=(0,0.05,-0.85), pitch={'hips': 4, 'spine': 11, 'chest': 9, 'neck': 12, 'head': 14, 'jaw': 24}, hands=fists((0.4,0,0), (-0.4,0,0)))
action('reel', [(0, {}), (130, knock), (330, dict(knock, hips=(0.2,0.25,-0.65))), (520, sag), (680, dict(sag, yaw={'neck': -8, 'head': -14})), (840, dict(sag, yaw={'neck': 8, 'head': 14})), (980, dict(sag, yaw={'neck': -3, 'head': -5})), (1180, sag), (1400, {})])

# Étourdi : il s'effondre (0 à 1000), gît (1000 à 3000, en boucle), se relève (3000 à 4000).
lying = dict(down, hips=(0,-0.1,-1.05), yaw={'neck': -10, 'head': -12}); gasp = dict(lying, hips=(0,-0.1,-0.98), pitch=dict(lying['pitch'], chest=3, head=15, jaw=34))
action('stun', [(0, {}), (280, dict(hips=(0,0.3,0), pitch={'hips': -6, 'spine': -18, 'chest': -8, 'head': -18, 'jaw': 36}, hands=H(2.3,-1.5,1.6))), (780, lying), (860, dict(lying, hips=(0,-0.1,-0.95))), (1000, lying),
    (1500, gasp), (2000, lying), (2500, gasp), (3000, lying), (3500, dict(hips=(0,0.1,-0.5), pitch={'spine': 6, 'head': 8, 'jaw': 12}, hands=H(2.4,-1.9,0.6))), (4000, {})])

out = sys.argv[1]
if len(sys.argv) > 2:  # images de contrôle, de profil et vue du jeu
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, radius=30, segments=48); ground = obj('sol', bm, mat('sol',(96,88,80),1.0))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.09,0.1,0.16,1); bg.inputs['Strength'].default_value = 1.6
    l = bpy.data.lights.new('s','SUN'); l.energy = 4.5; l.color = (1,0.85,0.66)
    lo = bpy.data.objects.new('s', l); sc.collection.objects.link(lo); lo.rotation_euler = (math.radians(48), 0, math.radians(-38))
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 8; sc.view_settings.view_transform = 'Standard'
    sc.render.resolution_x, sc.render.resolution_y = 480, 400
    rig.animation_data.action = bpy.data.actions['slam']
    for view, az, el in (('profil', -90, 8), ('jeu', -20, 38)):
        a, e = math.radians(az), math.radians(el); d = V((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)))
        co.location = V((0,0,3)) + d*40; co.rotation_euler = (-d).to_track_quat('-Z','Y').to_euler(); cam.ortho_scale = 13.5
        for i, ms in enumerate((0, 260, 900, 1150, 1250, 1350, 1900, 2750)):
            sc.frame_set(round(ms*0.06)); sc.render.filepath = f'{sys.argv[2]}/{view}{i}.png'; bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(ground)

bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); body.select_set(True)
bpy.ops.export_scene.gltf(filepath=out, use_selection=True, export_format='GLB', export_animation_mode='ACTIONS',
    export_def_bones=True, export_force_sampling=True, export_optimize_animation_size=True)
print('triangles', sum(len(p.vertices)-2 for p in body.data.polygons), 'os', len(DEFORM))
