# Boîte à outils des monstres (à partir de la Vouivre et du Long) : chair fusionnée, tubes d'écailles, pointes,
# membranes. Face vers -Y, Z en haut, même échelle que behemoth.py (chevalier : environ 1,7 unité).
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Quaternion, noise
V = Vector
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

def mat(name, rgb, glow=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = False
    b = m.node_tree.nodes['Principled BSDF']; lin = [(c/255)**2.2 for c in rgb]
    b.inputs['Base Color'].default_value = (*lin, 1); b.inputs['Roughness'].default_value = 0.9
    if glow:
        b.inputs['Emission Color'].default_value = (*lin, 1); b.inputs['Emission Strength'].default_value = glow
    return m

def obj(name, bm, *mats):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    if RULE: RULES[o] = RULE[-1]
    LAYERS[o] = LAYER[-1]
    return o

LAYER, LAYERS = ['corps'], {}
def layer(name='corps'):
    """Les pièces créées ensuite vont dans ce maillage. « x » et « x_casse » : le jeu montre l'un, puis l'autre une fois x cassé."""
    LAYER.append(name)

def cut(o, beyond, name):
    """Coupe une pièce en deux : les faces dont le centre vérifie beyond(point) passent dans le maillage `name`."""
    far = o.copy(); far.data = o.data.copy(); sc.collection.objects.link(far); RULES[far] = RULES[o]; LAYERS[far] = name
    for piece, keep in ((o, False), (far, True)):
        bm = bmesh.new(); bm.from_mesh(piece.data)
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if beyond(f.calc_center_median()) != keep], context='FACES'); bm.to_mesh(piece.data); bm.free()

RULE, RULES = [], {}
def follow(*groups):
    """Les pièces créées ensuite suivront ces os. Deux listes = membrane tendue entre deux groupes d'os."""
    RULE[:] = [groups]

class place:
    """Tout ce qui est créé dans ce bloc est ensuite déplacé d'un coup (la tête, une patte)."""
    def __init__(self, matrix): self.matrix = matrix
    def __enter__(self): self.before = set(sc.objects)
    def __exit__(self, *_):
        for o in set(sc.objects) - self.before: o.data.transform(self.matrix)

def at(pos, pitch=0, yaw=0, roll=0, scale=1):
    r = lambda a, ax: Matrix.Rotation(math.radians(a), 4, ax)
    return Matrix.Translation(V(pos)) @ r(yaw, 'Z') @ r(pitch, 'X') @ r(roll, 'Y') @ Matrix.Scale(scale, 4)

def curve(pts, t):
    """Point d'une courbe lisse (Catmull-Rom) passant par pts ; t de 0 à 1. Marche aussi pour des rayons."""
    n = len(pts)-1; x = min(max(t, 0), 1)*n; i = min(int(x), n-1); u = x-i
    p = [V(pts[k]) if hasattr(pts[k], '__len__') else pts[k] for k in (max(i-1, 0), i, i+1, min(i+2, n))]
    return (p[1]*2 + (p[2]-p[0])*u + (p[0]*2-p[1]*5+p[2]*4-p[3])*u*u + (p[1]*3-p[0]-p[2]*3+p[3])*u**3) * 0.5

def length(pts, n=200): return sum((curve(pts, (i+1)/n)-curve(pts, i/n)).length for i in range(n))

def flesh(name, limbs, skin, voxel=0.11, tris=1500, belly=None, rough=0.03, under=-0.55):
    """Muscles : chaque membre = [(point, rayon ou (large, long, haut)), ...]. Le tout est fondu en une seule peau."""
    bm = bmesh.new()
    for limb in limbs:
        pts = [V(p) for p, _ in limb]; rad = [V(r) if hasattr(r, '__len__') else V((r, r, r)) for _, r in limb]
        n = max(2, int(length(pts, 40) / (min(min(r) for r in rad)*0.3))) if len(limb) > 1 else 0
        for i in range(n+1):
            c, r = (curve(pts, i/n), curve(rad, i/n)) if n else (pts[0], rad[0])
            g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1)
            for v in g['verts']: v.co = c + V((v.co.x*r.x, v.co.y*r.y, v.co.z*r.z))
    o = obj(name, bm, skin, *([belly] if belly else []))
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel
    s = o.modifiers.new('s', 'SMOOTH'); s.iterations = 3; s.factor = 0.5
    bake(o)
    for v in o.data.vertices: v.co += v.normal * noise.noise(v.co*1.7) * rough*2
    d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, tris / max(1, len(o.data.polygons)*2)); bake(o)
    for f in o.data.polygons:
        f.use_smooth = False; f.material_index = 1 if belly and f.normal.z < under else 0
    return o

def bake(o):
    dg = bpy.context.evaluated_depsgraph_get(); mats = list(o.data.materials)
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data = me
    if not len(me.materials):
        for m in mats: me.materials.append(m)

def frame(pts, t, up=(0, 0, 1)):
    """Repère le long d'une courbe : position, avant, côté, dessus."""
    p = curve(pts, t); d = (curve(pts, t+0.004) - curve(pts, t-0.004)).normalized()
    side = d.cross(V(up)); side = side.normalized() if side.length > 0.05 else V((1, 0, 0))
    return p, d, side, side.cross(d).normalized()

def tube(name, pts, radii, skin, belly, scale=0.5, lip=0.1, sides=12, flat=1.0, dark=None):
    """Cou, queue ou corps de serpent : anneaux en dents de scie, donc des rangées d'écailles qui se chevauchent."""
    bm = bmesh.new(); rings = []; n = max(3, round(length(pts)/scale)); tag = []
    for i in range(n):
        for k, e in ((0.0, 1+lip), (0.93, 1-lip*0.4)):
            t = (i+k)/n; p, d, x, z = frame(pts, t); r = curve(radii, t)*e
            rings.append([bm.verts.new(p + (x*math.cos(a) + z*math.sin(a)*flat)*r) for a in ((j+0.5)*2*math.pi/sides for j in range(sides))]); tag.append(i)
    for q, (u, w) in enumerate(zip(rings, rings[1:])):
        for j in range(sides):
            f = bm.faces.new((u[j], u[(j+1)%sides], w[(j+1)%sides], w[j])); a = math.sin((j+1)*2*math.pi/sides)
            f.material_index = 1 if a < -0.6 else 2 if dark and a > 0.75 else 0
    bm.faces.new(rings[0]); bm.faces.new(rings[-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj(name, bm, skin, belly, dark or skin)

def spike(base, tip, r, m, sides=5, bend=(0, 0, 0), steps=5, thin=1.0, wide=None):
    """Corne, griffe, plaque. thin < 1 l'aplatit ; wide = direction qui reste large."""
    bm = bmesh.new(); a, c = V(base), V(tip); b = (a+c)/2 + V(bend); rings = []
    for i in range(steps):
        t = i/steps; p = a.lerp(b, t).lerp(b.lerp(c, t), t); d = (b.lerp(c, t) - a.lerp(b, t)).normalized()
        x = V(wide) - d*d.dot(V(wide)) if wide else d.orthogonal()
        x.normalize(); y = d.cross(x); rr = r*(1-t)**0.75
        rings.append([bm.verts.new(p + (x*math.cos(k*2*math.pi/sides) + y*math.sin(k*2*math.pi/sides)*thin)*rr) for k in range(sides)])
    top = bm.verts.new(c)
    for u, w in zip(rings, rings[1:]):
        for k in range(sides): bm.faces.new((u[k], u[(k+1)%sides], w[(k+1)%sides], w[k]))
    for k in range(sides): bm.faces.new((rings[-1][k], rings[-1][(k+1)%sides], top))
    bm.faces.new(rings[0][::-1]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return obj('pointe', bm, m)

def ball(p, r, m):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r); bmesh.ops.translate(bm, verts=bm.verts, vec=V(p))
    return obj('boule', bm, m)

def web(a, b, m, scallop=0.2, sag=(0, 0, -0.2), nu=6, nv=8, torn=None):
    """Membrane tendue entre deux doigts (listes de points), bord arrière en feston. torn : ce qu'il en reste, de 0 à 1, d'un doigt à l'autre."""
    if torn: nu = len(torn)-1
    bm = bmesh.new(); grid = []; share = bm.verts.layers.float.new('part')  # 0 = premier doigt, 1 = second : sert au squelette
    for i in range(nu+1):
        u = i/nu; s = math.sin(math.pi*u); end = (1 - scallop*s) * (torn[i] if torn else 1)
        grid.append([bm.verts.new(curve(a, v*end).lerp(curve(b, v*end), u) + V(sag)*s*v) for v in (j/nv for j in range(nv+1))])
        for v in grid[-1]: v[share] = u
    for p, q in zip(grid, grid[1:]):
        for j in range(nv): bm.faces.new((p[j], p[j+1], q[j+1], q[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj('membrane', bm, m); s = o.modifiers.new('e', 'SOLIDIFY'); s.thickness = 0.05; bake(o); return o

# ---------------------------------------------------------------- squelette et animations
class Rig:
    """bones : nom -> (début, fin, parent). ik : os cible -> (dernier os de la chaîne, os qui copie l'orientation)."""
    def __init__(self, bones, ik):
        self.bones, self.controls = bones, set(ik)
        self.arm = bpy.data.armatures.new('squelette'); self.ob = bpy.data.objects.new('squelette', self.arm); sc.collection.objects.link(self.ob)
        bpy.context.view_layer.objects.active = self.ob; bpy.ops.object.mode_set(mode='EDIT')
        for n, (h, t, parent) in bones.items():
            b = self.arm.edit_bones.new(n); b.head, b.tail = V(h), V(t); b.use_deform = n not in ik
            if parent: b.parent = self.arm.edit_bones[parent]
        bpy.ops.object.mode_set(mode='OBJECT')
        self.pb = self.ob.pose.bones
        for b in self.pb: b.rotation_mode = 'QUATERNION'
        for t, (chain, copy) in ik.items():
            c = self.pb[chain].constraints.new('IK'); c.target = self.ob; c.subtarget = t; c.chain_count = 2
            c = self.pb[copy].constraints.new('COPY_ROTATION'); c.target = self.ob; c.subtarget = t
        self.rest = {n: self.arm.bones[n].matrix_local.to_quaternion() for n in bones}

    def dist(self, p, n):
        a, b = V(self.bones[n][0]), V(self.bones[n][1]); t = max(0, min(1, (p-a).dot(b-a)/(b-a).length_squared))
        return (p - a.lerp(b, t)).length

    def share(self, p, names, power):
        w = sorted(((1/(self.dist(p, n)+0.05)**power, n) for n in names), reverse=True)[:2]; total = sum(x for x, _ in w)
        return {n: x/total for x, n in w}

    def skin(self):
        """Attache chaque pièce à ses os, puis fond tout en un maillage par couche (voir layer)."""
        parts = [o for o in sc.objects if o.type == 'MESH']
        for o in parts:
            rule = RULES[o]; verts = o.data.vertices
            for n in {n for g in rule for n in g}: o.vertex_groups.new(name=n)
            base = sum((v.co for v in list(verts)[:4]), V()) / 4
            for v in verts:
                if len(rule) == 2:  # membrane
                    k = 1 - o.data.attributes['part'].data[v.index].value; w = {}
                    for g, part in zip(rule, (k, 1-k)):
                        for n, x in self.share(v.co, g, 3).items(): w[n] = w.get(n, 0) + x*part
                elif o.name.startswith('pointe'): w = {min(rule[0], key=lambda n: self.dist(base, n)): 1}  # corne, plaque : rigide
                else: w = self.share(v.co, rule[0], 6)
                for n, x in w.items(): o.vertex_groups[n].add([v.index], x, 'REPLACE')
        self.bodies = []
        for name, group in {n: [o for o in parts if LAYERS[o] == n] for n in dict.fromkeys(LAYERS[o] for o in parts)}.items():
            bpy.ops.object.select_all(action='DESELECT')
            for o in group: o.select_set(True)
            bpy.context.view_layer.objects.active = group[0]
            if len(group) > 1: bpy.ops.object.join()
            body = group[0]; body.name = body.data.name = name; self.bodies.append(body)
            body.parent = self.ob; body.modifiers.new('arm', 'ARMATURE').object = self.ob

    def turn(self, n, pitch=0.0, yaw=0.0, roll=0.0):
        """Degrés, axes du monde au repos : pitch > 0 baisse ce qui est devant, yaw > 0 tourne vers la gauche du monstre."""
        q = Quaternion((0,0,1), math.radians(yaw)) @ Quaternion((1,0,0), math.radians(pitch)) @ Quaternion((0,1,0), math.radians(roll))
        self.pb[n].rotation_quaternion = self.rest[n].inverted() @ q @ self.rest[n]
    def move(self, n, offset): self.pb[n].location = self.rest[n].inverted() @ V(offset)
    def slope(self, n):
        """Inclinaison de l'os au repos, en degrés au-dessus de l'horizontale."""
        d = V(self.bones[n][1]) - V(self.bones[n][0]); return math.degrees(math.atan2(d.z, math.hypot(d.x, d.y)))

    def action(self, name, ms, pose, every=2):
        """pose(ms) règle les os ; une clé toutes les `every` images (60 images/s)."""
        sc.render.fps = 60; self.ob.animation_data_create()
        a = bpy.data.actions.new(name); a.use_fake_user = True; self.ob.animation_data.action = a; last = round(ms*0.06); before = {}
        for f in sorted({*range(0, last, every), last}):
            pose(f/0.06)
            for b in self.pb:
                if b.name in before and b.rotation_quaternion.dot(before[b.name]) < 0: b.rotation_quaternion.negate()
                before[b.name] = b.rotation_quaternion.copy()
                b.keyframe_insert('rotation_quaternion', frame=f); b.keyframe_insert('location', frame=f)

    def show(self, name, ms):
        self.ob.animation_data.action = bpy.data.actions[name]; sc.frame_set(round(ms*0.06)); bpy.context.view_layer.update()
    def where(self, n, end=False):
        b = self.pb[n]; return [round(x, 2) for x in (b.tail if end else b.head)]

    def export(self, path, step=2):
        """step : une image sur combien est gardée (2 = 30 par seconde)."""
        for b in self.pb: b.rotation_quaternion = (1,0,0,0); b.location = (0,0,0)
        bpy.ops.object.select_all(action='DESELECT'); self.ob.select_set(True)
        for body in self.bodies: body.select_set(True)
        bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_animation_mode='ACTIONS',
            export_def_bones=True, export_force_sampling=True, export_optimize_animation_size=True, export_frame_step=step, export_texcoords=False)
        print(path, 'triangles', {b.name: sum(len(p.vertices)-2 for p in b.data.polygons) for b in self.bodies}, 'os', len(self.bones)-len(self.controls))

def track(keys, ms):
    """Valeur à l'instant ms entre des clés [(ms, valeur ou liste)], départs et arrivées adoucis."""
    if ms <= keys[0][0]: return keys[0][1]
    for (a, x), (b, y) in zip(keys, keys[1:]):
        if ms <= b:
            t = (ms-a)/(b-a); t = t*t*(3-2*t)
            return [p+(q-p)*t for p, q in zip(x, y)] if hasattr(x, '__len__') else x+(y-x)*t
    return keys[-1][1]

def export(path):
    parts = [o for o in sc.objects if o.type == 'MESH']
    lo = [min(v.co[k] for o in parts for v in o.data.vertices) for k in range(3)]; hi = [max(v.co[k] for o in parts for v in o.data.vertices) for k in range(3)]
    print(path, 'triangles', sum(len(p.vertices)-2 for o in parts for p in o.data.polygons), 'taille x y z', [round(b-a, 1) for a, b in zip(lo, hi)], 'sol', round(lo[2], 2))
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB')
