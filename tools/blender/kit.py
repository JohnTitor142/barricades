# Boîte à outils des monstres (à partir de la Vouivre et du Long) : chair fusionnée, tubes d'écailles, pointes,
# membranes. Face vers -Y, Z en haut, même échelle que behemoth.py (chevalier : environ 1,7 unité).
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise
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
    return o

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

def web(a, b, m, scallop=0.2, sag=(0, 0, -0.2), nu=6, nv=8):
    """Membrane tendue entre deux doigts (listes de points), bord arrière en feston."""
    bm = bmesh.new(); grid = []
    for i in range(nu+1):
        u = i/nu; s = math.sin(math.pi*u); end = 1 - scallop*s
        grid.append([bm.verts.new(curve(a, v*end).lerp(curve(b, v*end), u) + V(sag)*s*v) for v in (j/nv for j in range(nv+1))])
    for p, q in zip(grid, grid[1:]):
        for j in range(nv): bm.faces.new((p[j], p[j+1], q[j+1], q[j]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj('membrane', bm, m); s = o.modifiers.new('e', 'SOLIDIFY'); s.thickness = 0.05; bake(o); return o

def export(path):
    parts = [o for o in sc.objects if o.type == 'MESH']
    lo = [min(v.co[k] for o in parts for v in o.data.vertices) for k in range(3)]; hi = [max(v.co[k] for o in parts for v in o.data.vertices) for k in range(3)]
    print(path, 'triangles', sum(len(p.vertices)-2 for o in parts for p in o.data.polygons), 'taille x y z', [round(b-a, 1) for a, b in zip(lo, hi)], 'sol', round(lo[2], 2))
    bpy.ops.object.select_all(action='SELECT'); bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join()
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB')
