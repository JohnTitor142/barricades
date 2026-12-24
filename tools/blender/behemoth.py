# Béhémoth original : boules reliées -> maillage fusionné -> facettes. Face vers -Y, Z en haut, unités = mètres.
# Usage (Python 3.13 + `pip install bpy`) : python tools/blender/behemoth.py client/src/maquette3d/assets/knight.glb <dossier_images>
import bpy, bmesh, math, random, sys
from mathutils import Vector, noise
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

# --- chevalier (1,8 m) pour l'échelle
before = set(sc.objects)
bpy.ops.import_scene.gltf(filepath=sys.argv[1])
new = [o for o in sc.objects if o not in before]
for o in new:
    if o.name.split('.')[0] in ('1H_Sword_Offhand','Badge_Shield','Rectangle_Shield','Spike_Shield','2H_Sword') or o.name.startswith('Icosphere'): o.hide_render = True
root = bpy.data.objects.new('echelle', None); sc.collection.objects.link(root)
for o in new:
    if o.parent is None: o.parent = root
    o.animation_data_clear()
root.location = (-4.3,-2.2,0); root.scale = (0.72,)*3

bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, radius=30, segments=48); obj('sol', bm, mat('sol',(96,88,80),1.0))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (0.09,0.1,0.16,1); bg.inputs['Strength'].default_value = 1.6
def sun(e, col, rx, rz):
    l = bpy.data.lights.new('s','SUN'); l.energy = e; l.color = col; l.angle = 0.02
    o = bpy.data.objects.new('s', l); sc.collection.objects.link(o); o.rotation_euler = (math.radians(rx), 0, math.radians(rz))
sun(4.5,(1,0.85,0.66),48,-38); sun(2.5,(0.45,0.6,1),60,140)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'
co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
sc.render.engine = 'CYCLES'; sc.view_settings.view_transform = 'Standard'
def shot(name, az, el, width, w_, h_, samples, filt=1.0, look=(0,0.3,2.2)):
    a, e = math.radians(az), math.radians(el)
    d = V((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)))
    co.location = V(look) + d*40; co.rotation_euler = (-d).to_track_quat('-Z','Y').to_euler()
    cam.ortho_scale = width; sc.cycles.samples = samples; sc.cycles.filter_width = filt
    sc.render.resolution_x, sc.render.resolution_y = w_, h_
    sc.render.filepath = f'{sys.argv[2]}/{name}.png'; bpy.ops.render.render(write_still=True)
shot("face", -28, 16, 11.4, 900, 700, 48)
shot("profil", -90, 8, 12, 900, 560, 32)
shot("jeu", -25, 38, 15, 390, 280, 16, 0.01, (-0.5,0,1.6))
shot('dos', 145, 30, 11, 600, 450, 24)
dg = bpy.context.evaluated_depsgraph_get()
print('triangles', sum(sum(len(p.vertices)-2 for p in o.evaluated_get(dg).data.polygons) for o in sc.objects if o.type=='MESH' and o.parent is None))
