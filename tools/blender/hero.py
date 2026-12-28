# Commun aux chasseurs : squelette, armes tenues, poses et déplacements. En MÈTRES, face vers -Y, sa gauche en +X.
# Les coups sont propres à chaque arme : voir chasseur.py (grande épée), lames.py, lance.py.
# Clip d'un coup : préparation 0-500 ms, puis pour chaque frappe 250 ms, séparées de 500 ms, puis récupération 750 ms.
# Le jeu étire chaque segment sur les temps de shared/src/content/.
# Chaque coup a TROIS poses qu'on doit reconnaître arrêtées : l'anticipation (à 500 ms, le corps part à l'opposé du coup), l'exécution (fin de la
# frappe, tout le corps est passé dedans) et la récupération (il subit l'élan, puis se reprend).
# Un coup qui se charge peut avoir deux clips de plus : <coup>_charge, joué bouton tenu (1 ms de clip = 1 ms de charge, il se tasse à chaque palier),
# et <coup>_full, qui part de la pose des paliers 2 et 3. Un coup tiré en marchant a une variante _walk, sans les jambes (voir arc.py).
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def skeleton():
    bones = {'root': ((0,0,0), (0,0,0.3), None), 'hips': ((0,0.02,1.0), (0,0.02,1.2), 'root'), 'spine': ((0,0.02,1.2), (0,0,1.42), 'hips'),
        'chest': ((0,0,1.42), (0,0,1.72), 'spine'), 'neck': ((0,0,1.72), (0,-0.02,1.84), 'chest'), 'head': ((0,-0.02,1.84), (0,-0.02,2.3), 'neck'),
        'scarf1': ((0,0.17,1.74), (0,0.34,1.52), 'chest'), 'scarf2': ((0,0.34,1.52), (0,0.46,1.24), 'scarf1'), 'scarf3': ((0,0.46,1.24), (0,0.54,0.94), 'scarf2')}
    ik = {}
    for s, n in ((1, 'L'), (-1, 'R')):
        bones |= {f'upperarm_{n}': ((s*0.3,0,1.62), (s*0.5,0.07,1.32), 'chest'), f'forearm_{n}': ((s*0.5,0.07,1.32), (s*0.58,-0.08,1.0), f'upperarm_{n}'),
            f'hand_{n}': ((s*0.58,-0.08,1.0), (s*0.6,-0.12,0.86), f'forearm_{n}'), f'thigh_{n}': ((s*0.15,0.02,1.0), (s*0.19,-0.07,0.54), 'hips'),
            f'shin_{n}': ((s*0.19,-0.07,0.54), (s*0.2,0.05,0.13), f'thigh_{n}'), f'foot_{n}': ((s*0.2,0.05,0.13), (s*0.22,-0.2,0.05), f'shin_{n}')}
        for t, end, copy in ((f'ik_hand_{n}', f'forearm_{n}', f'hand_{n}'), (f'ik_foot_{n}', f'shin_{n}', f'foot_{n}')):
            ik[t] = (end, copy); bones[t] = (*bones[copy][:2], 'root')
    return bones, ik

def blade(grip, az, el, roll):
    """Repère d'une arme : y = vers la pointe, z = tranchant. az 0 = devant, + = vers sa gauche ; el > 90 = passe derrière lui.
    roll 0 = coupe de haut en bas, 90 = coupe à plat vers sa gauche. Bouclier : y = vers où il fait face, z = vers le bas."""
    a, e, r = map(math.radians, (az, el, roll)); f = V((math.sin(a), -math.cos(a), 0)); side = V((math.cos(a), math.sin(a), 0))
    y = f*math.cos(e) + V((0,0,1))*math.sin(e); down = f*math.sin(e) - V((0,0,1))*math.cos(e)
    z = down*math.cos(r) + side*math.sin(r); x = y.cross(z)
    return Matrix.Translation(V(grip)) @ Matrix((x, y, z)).transposed().to_4x4()

def grow(start, long, wide, thick):
    """Agrandit une arme à partir de `start` (la garde) sans toucher à la poignée : la main la tient toujours pareil."""
    return Matrix.Translation(V((0,start,0))) @ Matrix.Diagonal((thick, long, wide, 1)) @ Matrix.Translation(V((0,-start,0)))

# ---------------------------------------------------------------- pièces communes
def F(name, limbs, m, voxel=0.035, tris=500, **k): return flesh(name, limbs, m, voxel, tris, rough=k.pop('rough', 0.004), **k)
def flap(x0, x1, y, dy, z1, m, groups):
    """Pan de tissu qui pend de la ceinture."""
    follow(groups); bm = bmesh.new(); grid = []
    for i in range(4):
        t = i/3; z = 1.1 + (z1-1.1)*t; w = 1 + 0.35*t
        grid.append([bm.verts.new((x*w, (y + dy*t)*(1-0.25*abs(x)/0.26), z)) for x in (x0, (x0+x1)/2, x1)])
    for p, q in zip(grid, grid[1:]):
        for j in range(2): bm.faces.new((p[j], p[j+1], q[j+1], q[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = obj('pan', bm, m); k = o.modifiers.new('e', 'SOLIDIFY'); k.thickness = 0.035; bake(o)
def ribbon(pts, w0, w1, m, thick=0.03):
    bm = bmesh.new(); rows = []
    for i in range(9):
        c = curve([V(p) for p in pts], i/8); w = w0 + (w1-w0)*i/8; rows.append([bm.verts.new(c + V((-w,0,0))), bm.verts.new(c + V((w,0.02*(i % 2),0)))])
    for p, q in zip(rows, rows[1:]): bm.faces.new((p[0], p[1], q[1], q[0]))
    o = obj('ruban', bm, m); k = o.modifiers.new('e', 'SOLIDIFY'); k.thickness = thick; bake(o)
def plate(name, outline, thick, m, m2, where, rim=0.11):
    """Lame découpée selon un contour (y, z, tranchant ?) dans le repère d'une arme. Elle s'amincit jusqu'au fil."""
    bm = bmesh.new(); n = len(outline)
    A, B = ([bm.verts.new((sx*thick*(0.12 if edge else 1), y, z)) for y, z, edge in outline] for sx in (-0.5, 0.5))
    inner = [[bm.verts.new((sx*thick*0.5, y, z - (rim if edge else 0))) for y, z, edge in outline] for sx in (-1, 1)]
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
    o = obj(name, bm, m, m2 or m); o.data.transform(where); return o

# ---------------------------------------------------------------- le corps, LE MÊME pour tous (celui du guerrier à la grande épée)
# Un chasseur = body() + son équipement (casque, épaules, avant-bras, torse, arme), décrit dans le fichier de son arme.
# On distingue les chasseurs à ce qu'ils portent, jamais à leur carrure (même squelette, mêmes coups). Pas de têtes d'animaux.
def body(cloth, lining, leather, trousers, buckle, coat=True, long=0.0):
    """long : de combien (m) le manteau descend plus bas."""
    follow(['hips','spine','chest'])
    F('torse', [[((0,0.02,1.02),(0.22,0.17,0.12)), ((0,0.01,1.25),(0.2,0.155,0.14)), ((0,0,1.5),(0.29,0.19,0.16)), ((0,0,1.64),(0.27,0.16,0.1))]], cloth, tris=700)
    follow(['hips']); tube('ceinture', [(0,0.02,1.07),(0,0.02,1.17)], [0.245,0.235], leather, leather, 0.11, 0.06, 10, 1.0)
    spike((0,-0.2,1.12), (0,-0.32,1.12), 0.075, buckle, 6)
    for s, n in ((1,'L'), (-1,'R')):
        if coat:  # manteau : quatre pans qui suivent les cuisses
            flap(s*0.05, s*0.25, -0.17, -0.1-long*0.3, 0.62-long, cloth, ['hips', f'thigh_{n}'])
            flap(s*0.01, s*0.27, 0.19, 0.16+long*0.5, 0.46-long, cloth, ['hips', f'thigh_{n}'])
            flap(s*0.02, s*0.24, 0.165, 0.13+long*0.5, 0.5-long, lining, ['hips', f'thigh_{n}'])
        follow(['hips', f'thigh_{n}', f'shin_{n}'])
        F('jambe', [[((s*0.14,0.02,1.0),0.13), ((s*0.18,-0.05,0.56),0.095), ((s*0.2,0.04,0.2),0.075)]], trousers, tris=260)
        follow([f'shin_{n}']); tube('botte', [(s*0.19,-0.03,0.5), (s*0.2,0.03,0.28), (s*0.2,0.05,0.1)], [0.125,0.115,0.105], leather, leather, 0.14, 0.07, 9)
        follow([f'foot_{n}']); F('pied', [[((s*0.2,0.07,0.08),(0.09,0.1,0.08)), ((s*0.215,-0.16,0.06),(0.095,0.13,0.06))]], leather, tris=160)
        follow(['chest', f'upperarm_{n}', f'forearm_{n}'])
        F('manche', [[((s*0.27,0,1.62),0.12), ((s*0.5,0.07,1.32),0.095), ((s*0.55,-0.02,1.14),0.085)]], cloth, tris=300)
        follow([f'hand_{n}']); F('main', [[((s*0.585,-0.09,0.97),0.085), ((s*0.595,-0.12,0.9),0.08)]], leather, tris=140)
def bracer(n, m, m2, wide=1.0):
    s = 1 if n == 'L' else -1; follow([f'forearm_{n}'])
    tube('gantelet', [(s*0.515,0.04,1.25), (s*0.55,-0.02,1.12), (s*0.58,-0.08,1.0)], [0.135*wide,0.115*wide,0.1*wide], m, m2, 0.11, 0.12, 8)
def scarf(m):
    """Col et écharpe à deux queues."""
    follow(['chest']); tube('col', [(0,0.01,1.72), (0,0,1.84)], [0.2,0.17], m, m, 0.13, 0.05, 10)
    follow(['scarf1','scarf2','scarf3'])
    for s in (-1, 1): ribbon([(s*0.06,0.16,1.78), (s*0.09,0.34,1.53), (s*0.12,0.46,1.24), (s*0.16,0.54 if s > 0 else 0.5,0.92 if s > 0 else 1.06)], 0.075, 0.125, m)

def block(center, size, m, where=None, bevel=0.03, top=1.0):
    """Plaque d'armure : boîte aux arêtes cassées. top < 1 : plus étroite en haut."""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        k = top if v.co.z > 0 else 1; v.co = V((v.co.x*size[0]*k, v.co.y*size[1]*k, v.co.z*size[2]))
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=1, affect='EDGES')
    o = obj('bloc', bm, m); o.data.transform(Matrix.Translation(V(center)) @ (where or Matrix())); return o
def tilt(pitch=0, yaw=0, roll=0): return at((0,0,0), pitch, yaw, roll)
def ring(center, axis, r, thick, m, sides=12):
    """Anneau autour de `axis`."""
    d = V(axis).normalized(); x = d.orthogonal().normalized(); y = d.cross(x); bm = bmesh.new(); rows = []
    for i in range(sides):
        a = 2*math.pi*i/sides; out = x*math.cos(a) + y*math.sin(a)
        rows.append([bm.verts.new(V(center) + out*(r + thick*math.cos(b)) + d*thick*math.sin(b)) for b in (0.8, 2.36, 3.93, 5.5)])
    for i in range(sides):
        p, q = rows[i], rows[(i+1) % sides]
        for j in range(4): bm.faces.new((p[j], p[(j+1) % 4], q[(j+1) % 4], q[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return obj('anneau', bm, m)
def fur(center, axis, r, long, m, n=12):
    """Couronne de fourrure : deux rangs de mèches."""
    d = V(axis).normalized(); x = d.orthogonal().normalized(); y = d.cross(x)
    for row, lean in ((0, 0.5), (1, -0.5)):
        for k in range(n):
            a = 2*math.pi*(k + row*0.5)/n; out = x*math.cos(a) + y*math.sin(a); c = V(center) + d*0.045*lean
            spike(c + out*r*0.6, c + out*(r + long) + d*long*lean, 0.075, m, 5)
def face(skin, eyes=None):
    follow(['head']); F('visage', [[((0,-0.05,2.08),(0.148,0.16,0.17)), ((0,-0.09,1.98),(0.105,0.115,0.09))]], skin, 0.024, 360)
    follow(['neck']); tube('cou', [(0,0,1.7), (0,-0.01,1.95)], [0.085,0.08], skin, skin, 0.2, 0.0, 8); follow(['head'])
    if eyes:
        for s in (-1, 1): F('oeil', [[((s*0.06,-0.205,2.075),(0.024,0.016,0.034))]], eyes, 0.012, 40)
def locks(rows, m):
    """Mèches : (racine, pointe, largeur, courbure)."""
    for a, b, r, bend in rows: spike(a, b, r, m, 5, bend, 5, 0.6, (1,0,0))

# ---------------------------------------------------------------- poses
def wave(ms, period, shift=0.0): return math.sin(2*math.pi*(ms/period - shift))
def stride(t, period, reach, lift):
    out = {}
    for n, shift in (('L', 0), ('R', 0.5)):
        u = (t/period + shift) % 1  # moitié au sol (recule), moitié en l'air (revient)
        y = -reach + 2*reach*u*2 if u < 0.5 else reach*math.cos(math.pi*(u-0.5)*2); z = 0 if u < 0.5 else lift*math.sin(math.pi*(u-0.5)*2)
        out[f'foot_{n}'] = (0, y, z); out[f'heel_{n}'] = 38*max(0, y/reach) if u < 0.75 else -10
    return out
def gallop(t, period, reach, lift):
    """Foulée de course : appui court, longue poussée derrière, le talon remonte vers la cuisse. Entre deux appuis, il ne touche plus le sol."""
    out = {}
    for n, shift in (('L', 0), ('R', 0.5)):
        u = (t/period + shift) % 1; v = (u-0.38)/0.62; s = v*v*(3-2*v)
        out[f'foot_{n}'] = (0, -0.75*reach + 1.75*reach*u/0.38, 0) if u < 0.38 else (0, reach - 1.75*reach*s, lift*math.sin(math.pi*v**0.7))
        out[f'heel_{n}'] = -12 + 60*(u/0.38)**2 if u < 0.38 else 48 + 40*math.sin(math.pi*v)*(1-v) - 60*s
    return out
def swing_arms(t, period): return dict(hand_R=(-0.34+0.12*wave(t,period),-0.08-0.46*wave(t,period),-0.38+0.22*max(0,wave(t,period))), hand_L=(0.34+0.12*wave(t,period),-0.08+0.46*wave(t,period),-0.38+0.22*max(0,-wave(t,period))))
def mirror(d):
    """La même pose, gauche et droite échangées."""
    out = {}
    for k, v in d.items():
        name = k[:-1] + {'R': 'L', 'L': 'R'}[k[-1]] if k.endswith(('R', 'L')) else k
        out[name] = (-v[0], v[1], v[2]) if hasattr(v, '__len__') else -v if k.rstrip('RLS').rstrip('_') in ('az', 'edge', 'twist', 'yaw', 'look', 'roll', 'tip', 'spin') else v
    return out

def flowing(keys):
    """Courbe lisse entre des clés [(ms, valeur ou liste)] : elle traverse une clé sans s'y arrêter si le mouvement continue dans le même sens, et
    ne dépasse jamais une pose tenue (cubique monotone de Fritsch-Carlson). Un coup garde ainsi son élan d'une pose à l'autre."""
    many = hasattr(keys[0][1], '__len__'); T = [ms for ms, _ in keys]; lines = []
    for Y in zip(*[v for _, v in keys]) if many else [[v for _, v in keys]]:
        rate = [(b-a)/(v-u) for a, b, u, v in zip(Y, Y[1:], T, T[1:])]; slope = [0.0]*len(Y)
        for i in range(1, len(Y)-1):
            a, b = rate[i-1], rate[i]
            if a*b > 0: u, v = T[i]-T[i-1], T[i+1]-T[i]; slope[i] = 3*(u+v)/((2*v+u)/a + (v+2*u)/b)
        lines.append((Y, slope))
    def at(ms):
        i = max(0, min(len(T)-2, sum(t <= ms for t in T) - 1)); d = T[i+1]-T[i]; x = max(0, min(1, (ms-T[i])/d))
        out = [(1+2*x)*(1-x)**2*Y[i] + x*(1-x)**2*d*m[i] + x*x*(3-2*x)*Y[i+1] + x*x*(x-1)*d*m[i+1] for Y, m in lines]
        return out if many else out[0]
    return at

class Hero:
    """weapons : os -> (suffixe des réglages, repère de l'arme rangée, {main: place de la main le long de l'arme}).
    grip<suffixe> = poignée mesurée depuis le milieu des épaules (axes du monde) : ainsi elle reste à portée de bras.
    tips : os -> (longueur de la poignée à la pointe, hauteur minimale de la pointe) ; l'arme se redresse plutôt que d'entrer dans le sol.
    belly : hauteur (m) du point autour duquel `tumble` le fait culbuter (0 = les pieds). shake : il tremble d'effort (m).
    held<suffixe> 0 = l'arme est rangée ; grab_R / grab_L 1 = la main suit son arme, 0 = elle va en hand_R / hand_L."""
    def __init__(self, bones, ik, weapons, tips, **stand):
        self.weapons, self.tips = weapons, tips
        for n, (_, stow, _) in weapons.items(): bones[n] = (stow @ V((0,0,0)), stow @ V((0,0.5,0)), 'root')
        self.rig = Rig(bones, ik); self.rig.skin()
        self.stand = dict(hips=(0,0,0), pitch=0, yaw=0, roll=0, chest=0, twist=0, tip=0, head=0, look=0, grab_R=1, grab_L=1,
            hand_R=(-0.42,-0.1,-0.62), hand_L=(0.42,-0.1,-0.62), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_L=0, heel_R=0,
            flow=0, wind=0, root=(0,0,0), spin=0, tumble=0, belly=0, shake=0) | {f'held{key}': 1 for key, _, _ in weapons.values()} | stand
        self.sheathed = {f'held{key}': 0 for key, _, _ in weapons.values()} | dict(grab_R=0, grab_L=0)
        self.rests = {n: self.rig.arm.bones[n].matrix_local.copy() for n in weapons}; self.gaps = {}; self.name = ''

    def pose(self, ms=0, **changes):
        rig = self.rig; p = {**self.stand, **changes}; up = bpy.context.view_layer.update
        a = math.radians(p['tumble']); rig.turn('root', p['tumble'], p['spin']); rig.move('root', V(p['root']) + V((0,math.sin(a),1-math.cos(a)))*p['belly'])
        rig.move('hips', V(p['hips']) + V((math.sin(ms*0.115),math.sin(ms*0.083),math.sin(ms*0.097)*0.6))*p['shake']); rig.turn('hips', p['pitch'], p['yaw'], p['roll'])
        rig.turn('spine', p['chest']*0.45, p['twist']*0.45, p['tip']*0.5); rig.turn('chest', p['chest']*0.55, p['twist']*0.55, p['tip']*0.5)
        back = p['pitch'] + p['chest']; rig.turn('neck', -back*0.35); rig.turn('head', p['head'] - back*0.35, p['look'] - (p['twist']+p['yaw'])*0.75)
        w = lambda k: math.sin(2*math.pi*ms/700 - k)
        for i in (1, 2, 3): rig.turn(f'scarf{i}', p['flow']*(0.5 if i == 1 else 0.28) + p['wind']*w(i*0.9), p['wind']*0.8*w(i*0.9+1), 0)
        for n in 'LR': rig.move(f'ik_foot_{n}', p[f'foot_{n}']); rig.turn(f'ik_foot_{n}', p[f'heel_{n}'])
        up(); chest = rig.pb['chest'].matrix @ rig.arm.bones['chest'].matrix_local.inverted(); mid = chest @ V((0,0,1.62)); lead = rig.pb['root'].matrix @ rig.arm.bones['root'].matrix_local.inverted()
        spin = lead.to_3x3()
        for bone, (key, stow, hands) in self.weapons.items():
            hold = mid + spin @ V(p['grip'+key]); el = p['el'+key]
            if bone in self.tips and abs((p['tumble']+180) % 360 - 180) < 1:
                size, floor = self.tips[bone]; least = max(-1, min(1, (floor - hold.z)/size))
                if math.sin(math.radians(el)) < least: low = math.degrees(math.asin(least)); el = low if math.cos(math.radians(el)) > 0 else 180 - low
            want = Matrix.Translation(hold) @ spin.to_4x4() @ blade((0,0,0), p['az'+key], el, p['edge'+key])
            rear = chest @ stow; k = p['held'+key]
            now = Matrix.Translation(rear.translation.lerp(want.translation, k)) @ rear.to_quaternion().slerp(want.to_quaternion(), k).to_matrix().to_4x4()
            rig.pb[bone].matrix = now @ stow.inverted() @ self.rests[bone]
            for n, along in hands.items():
                rest = rig.arm.bones[f'ik_hand_{n}'].matrix_local; free = chest @ V((0,0,1.62)) + chest.to_3x3() @ V(p[f'hand_{n}'])
                goal = free.lerp(now @ V((0,along,0)), p[f'grab_{n}']); rig.pb[f'ik_hand_{n}'].matrix = Matrix.Translation(goal) @ chest.to_3x3().to_4x4() @ Matrix.Translation(-rest.translation) @ rest
        up()
        for n in 'LR':
            if p[f'grab_{n}'] > 0.98: self.gaps[self.name] = max(self.gaps.get(self.name, 0), (rig.pb[f'hand_{n}'].head - rig.pb[f'ik_hand_{n}'].head).length)

    def clip(self, name, ms, f, every=2): self.name = name; self.rig.action(name, ms, f, every)
    def keyed(self, name, ms, keys, every=2, **always):
        """keys : [(ms, changements)] ; chaque réglage garde sa dernière valeur jusqu'à la clé suivante qui le change."""
        names = {n for _, k in keys for n in k}; full = []; state = {n: always.get(n, self.stand[n]) for n in names}
        for t, k in keys: state = {**state, **k}; full.append((t, dict(state)))
        lines = {n: flowing([(a, k[n]) for a, k in full]) for n in names}
        self.clip(name, ms, lambda t: self.pose(t, **{**always, **{n: line(t) for n, line in lines.items()}}), every)

    def run(self, t, period, reach, lift, lean, sway, bob=0.08, **k):
        """Tout le tronc court : les épaules tournent à l'inverse des hanches, il s'enfonce sur l'appui et décolle entre deux."""
        a = wave(t, period); up = math.cos(4*math.pi*(t/period - 0.44)); self.pose(t, **{**gallop(t, period, reach, lift), 'hips': (0.03*a,0,-0.17+bob*up), 'root': (0,0,max(0, up)*bob*0.6), 'chest': lean + 4*up, 'pitch': 8, 'head': -8, 'twist': sway*a, 'yaw': -sway*0.6*a, 'roll': 4*a, **k})

    def travel(self):
        """Repos et courses, arme rangée : les mêmes pour tous."""
        feet = dict(foot_L=(0.02,-0.06,0), foot_R=(-0.02,0.06,0)); low = dict(hand_R=(-0.44,-0.06,-0.64), hand_L=(0.44,-0.06,-0.64))
        self.clip('idle', 2400, lambda t: self.pose(t, **self.sheathed, **feet, **low, hips=(0,0,-0.02+0.012*wave(t,2400)), chest=3+3*wave(t,2400), twist=4*wave(t,4800/2,0.2), wind=6), 4)
        self.clip('run', 560, lambda t: self.run(t, 560, 0.62, 0.46, 22, 26, **self.sheathed, **swing_arms(t, 560), flow=34, wind=11))
        self.clip('sprint', 440, lambda t: self.run(t, 440, 0.78, 0.56, 40, 32, 0.1, **self.sheathed, **swing_arms(t, 440), flow=46, wind=14))

    def carving(self):
        """Dépecer, arme rangée : un genou à terre, trois coups de couteau, puis il arrache le morceau. Temps : CARVE de shared/src/content/harvest.ts. Le couteau est dans chasseur.ts."""
        knee = dict(chest=38, pitch=20, head=-6, hips=(0,-0.06,-0.6), foot_L=(0.12,-0.36,0), foot_R=(-0.1,0.5,0), heel_R=62); near, far = (-0.26,-0.36,-0.36), (0.0,-0.68,-0.56)
        keys = [(0, dict(chest=2, pitch=0, head=0, twist=0, hips=(0,0,-0.02), foot_L=(0.02,-0.06,0), foot_R=(-0.02,0.06,0), heel_R=0, hand_R=(-0.44,-0.06,-0.64), hand_L=(0.44,-0.06,-0.64))), (300, knee | dict(hand_R=(-0.34,-0.3,-0.3), hand_L=(0.24,-0.62,-0.58)))]
        for i in range(3): t = 430+330*i; keys += [(t, dict(hand_R=far, chest=43, twist=12)), (t+165, dict(hand_R=near, chest=37, twist=-8))]
        keys += [(1420, dict(hand_R=far, chest=44, twist=8)), (1560, dict(hand_L=(0.2,-0.64,-0.6))), (1700, dict(hand_R=(-0.34,-0.3,-0.5), hand_L=(0.26,-0.52,-0.16), chest=22, twist=-10, head=4)), (1900, dict(hand_L=(0.36,-0.1,-0.6), chest=26, twist=0)),
            (2200, dict(chest=2, pitch=0, head=0, hips=(0,0,-0.02), foot_L=(0.02,-0.06,0), foot_R=(-0.02,0.06,0), heel_R=0, hand_R=(-0.44,-0.06,-0.64), hand_L=(0.44,-0.06,-0.64)))]
        self.keyed('carve', 2200, keys, **self.sheathed, flow=14, wind=7)

    def gear(self):
        """Pièges et fumigène, arme rangée. Temps : TRAPS (le clip est étiré) et SMOKE de shared/src/content/traps.ts."""
        rest = dict(chest=2, pitch=0, head=0, twist=0, yaw=0, hips=(0,0,-0.02), foot_L=(0.02,-0.06,0), foot_R=(-0.02,0.06,0), heel_R=0, heel_L=0, hand_R=(-0.44,-0.06,-0.64), hand_L=(0.44,-0.06,-0.64))
        knee = dict(hips=(0,-0.1,-0.62), chest=44, pitch=24, head=-14, foot_L=(0.14,-0.4,0), foot_R=(-0.12,0.54,0), heel_R=62)
        # il lève l'engin à bout de bras, l'abat au sol de tout son poids, le verrouille d'un tour, et l'arme d'un coup de poing
        self.keyed('trap', 1000, [(0, rest), (150, dict(hips=(0,0.06,-0.04), chest=-22, head=-20, hand_R=(-0.2,-0.3,0.66), hand_L=(0.2,-0.3,0.66), foot_L=(0.08,-0.3,0), foot_R=(-0.1,0.26,0), heel_R=30)),
            (290, knee | dict(hand_R=(-0.2,-0.7,-0.6), hand_L=(0.2,-0.7,-0.6))), (430, dict(twist=26, hand_R=(-0.1,-0.82,-0.56), hand_L=(0.22,-0.46,-0.58))), (560, dict(twist=-24, hand_R=(-0.26,-0.46,-0.58), hand_L=(0.06,-0.82,-0.56))),
            (690, dict(twist=20, chest=26, hand_R=(-0.44,0.0,0.24), hand_L=(0.2,-0.66,-0.6))), (790, dict(twist=-16, chest=50, hand_R=(-0.06,-0.74,-0.62))), (1000, rest)], **self.sheathed, flow=16, wind=10)
        # il arme son bras loin derrière, jambe avant levée, puis lance par-dessus l'épaule et son corps suit
        self.keyed('throw', 700, [(0, rest), (190, dict(hips=(0,0.22,-0.16), chest=-26, twist=-46, yaw=-24, head=-6, foot_L=(0.06,-0.5,0.34), foot_R=(-0.12,0.24,0), hand_R=(-0.56,0.5,0.2), hand_L=(0.3,-0.66,0.1))),
            (330, dict(hips=(0,-0.24,-0.24), chest=26, twist=40, yaw=20, foot_L=(0.12,-0.56,0), foot_R=(-0.12,0.44,0.02), heel_R=50, hand_R=(-0.16,-0.8,0.24), hand_L=(0.5,0.1,-0.3))),
            (450, dict(hips=(0,-0.26,-0.36), chest=46, twist=52, hand_R=(0.2,-0.6,-0.5), hand_L=(0.6,0.3,-0.2))), (700, rest)], **self.sheathed, flow=22, wind=14)

    def rolls(self, ms, drawn):
        """Roulade arme rangée, puis arme sortie (`drawn` = comment il la tient)."""
        rig = self.rig; q = ms/500
        def f(t, held):
            t /= q; k = track([(0,0),(70,0.1),(330,0.88),(410,1)], t); tuck = track([(0,0),(60,0),(170,1),(310,1),(420,0)], t); air = track([(0,0),(80,0.34),(200,0),(500,0)], t)  # il plonge bras devant, se met en boule en touchant le sol
            crouch = track([(0,0),(40,0.8),(90,0),(330,0),(420,1),(500,0.35)], t); a = math.radians(360*k); h = 0.52  # il tourne autour de son ventre, pas de ses pieds
            full = lambda lift: self.pose(t, tumble=360*k, root=(0, h*math.sin(a), h - h*math.cos(a) + lift), hips=(0,0,-0.18*tuck-0.46*crouch), chest=52*tuck+30*crouch, pitch=14*tuck, head=26*tuck-18*crouch,
                foot_L=(0.02+0.1*crouch,-0.12*tuck-0.42*crouch,0.42*tuck), foot_R=(-0.02-0.12*crouch,0.4*air-0.02*tuck+0.34*crouch,0.36*tuck+0.3*air), heel_R=60*air+24*crouch, flow=30, wind=14, **held)
            full(0); low = min(min(rig.pb[b].head.z - r, rig.pb[b].tail.z - r) for b, r in (('head',0.2), ('chest',0.2), ('hips',0.2), ('foot_L',0.06), ('foot_R',0.06), ('shin_L',0.1)))
            full(air + (-low if tuck > 0 else 0))  # posé au ras du sol, quel que soit le côté qui touche
        for name, held in (('roll', {**self.sheathed, 'hand_R': (-0.26,-0.32,-0.42), 'hand_L': (0.26,-0.32,-0.42)}), ('roll_drawn', drawn)): self.clip(name, ms, lambda t: f(t, held))
        self.downs(drawn)

    def grounded(self, t, keys, air, h=0.9, **held):
        """Pose tirée de `keys`, qui bascule autour des hanches et reste posée au sol ; air = [(ms, hauteur)] au-dessus."""
        rig = self.rig; names = {n for _, k in keys for n in k}; state = {n: self.stand[n] for n in names}; full = []
        for ms, k in keys: state = {**state, **k}; full.append((ms, state))
        p = {n: track([(ms, k[n]) for ms, k in full], t) for n in names}; a = math.radians(p.get('tumble', 0))
        go = lambda z: self.pose(t, **{**held, **p, 'root': (0, h*math.sin(a), h - h*math.cos(a) + z)})
        go(0); low = min(min(rig.pb[b].head.z - r, rig.pb[b].tail.z - r) for b, r in (('head',0.2), ('chest',0.2), ('hips',0.2), ('foot_L',0.06), ('foot_R',0.06), ('shin_L',0.1), ('shin_R',0.1)))
        go(track(air, t) - low)

    def downs(self, drawn):
        """Mis à terre, faux pas, essoufflé. Durées : FELLED et TIRED de shared/src/content/weapon.ts."""
        for end, held in (('', {**self.sheathed, 'hand_R': (-0.5,-0.2,-0.3), 'hand_L': (0.5,-0.2,-0.3)}), ('_drawn', drawn)):
            free = {} if end else dict(hand_R=(-0.62,-0.3,-0.1), hand_L=(0.62,-0.3,-0.1)); flat = {} if end else dict(hand_R=(-0.66,0.05,-0.3), hand_L=(0.62,0.05,-0.36)); push = {} if end else dict(hand_R=(-0.4,0.3,-0.55), hand_L=(0.4,0.3,-0.55)); near = {} if end else dict(hand_R=(-0.3,-0.36,-0.5), hand_L=(0.3,-0.36,-0.5))
            # soulevé par le choc, plié en deux, il retombe sur le dos, rebondit, reste sonné, puis se redresse par l'avant
            fell = [(0, dict(tumble=0, chest=10, pitch=0, head=0, hips=(0,0,0), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0))), (90, dict(tumble=-22, chest=60, head=30, twist=36, foot_L=(0.12,-0.7,0.62), foot_R=(-0.12,-0.5,0.4)) | free),
                (270, dict(tumble=-66, chest=-20, head=-26, twist=-24, foot_L=(0.2,-0.4,0.5), foot_R=(-0.2,0.1,0.16))), (450, dict(tumble=-92, chest=-14, head=-22, twist=0, foot_L=(0.1,-0.24,0.4), foot_R=(-0.12,-0.06,0.2))),
                (540, dict(tumble=-80, chest=28, head=22, foot_L=(0.16,-0.3,0.46), foot_R=(-0.16,-0.1,0.24)) | flat), (640, dict(tumble=-89, chest=-3, head=-6)), (700, dict(foot_L=(0.12,-0.1,0.06), foot_R=(-0.12,0,0.04))), (1060, dict(chest=-1, head=2)),
                (1240, dict(tumble=-50, chest=48, head=12, foot_L=(0.1,-0.34,0.62), foot_R=(-0.1,-0.2,0.6)) | push), (1400, dict(tumble=-8, chest=50, pitch=8, head=-8, hips=(0,0,-0.52), foot_L=(0.1,-0.3,0.02), foot_R=(-0.1,0.16,0.02)) | near),
                (1600, dict(tumble=0, chest=6, pitch=0, head=0, hips=(0,0,-0.06), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0)))]; fell[0][1]['twist'] = 0
            self.clip('felled'+end, 1600, lambda t: self.grounded(t, fell, [(0,0), (200,1.15), (450,0), (540,0.24), (640,0), (1600,0)], flow=-26 if t < 450 else 8, wind=14, **held))
            # il part pour rouler, ses jambes ne suivent pas : un genou et une main à terre
            down = {} if end else dict(hand_R=(-0.3,-0.62,-0.62), hand_L=(0.36,-0.5,-0.66))
            trip = [(0, dict(chest=14, pitch=4, head=0, hips=(0,0,-0.1), foot_L=(0.06,-0.24,0), foot_R=(-0.06,0.3,0), heel_R=20, heel_L=0, roll=0)), (120, dict(chest=44, pitch=36, head=-24, hips=(0,-0.24,-0.22), foot_L=(0.02,0.2,0.24), foot_R=(-0.1,0.6,0.2), heel_R=60, roll=16) | ({} if end else dict(hand_R=(-0.7,-0.3,0.1), hand_L=(0.7,-0.1,0.2)))),
                (300, dict(chest=46, pitch=34, head=-20, hips=(0,-0.1,-0.6), foot_L=(0.12,-0.36,0), foot_R=(-0.1,0.56,0), heel_R=62, roll=-12) | down), (380, dict(hips=(0,-0.1,-0.7), chest=54, head=10)), (560, dict(chest=42, hips=(0,-0.08,-0.58), head=-10)),
                (850, dict(chest=12, pitch=2, head=0, hips=(0,0,-0.1), foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_R=0, roll=0) | near)]
            self.keyed('stumble'+end, 850, trip, flow=24, wind=20, **held)
            knees = {} if end else dict(hand_R=(-0.27,-0.42,-0.6), hand_L=(0.27,-0.42,-0.6))
            self.clip('winded'+end, 1000, lambda t: self.pose(t, **{**held, **knees}, chest=46+13*wave(t,500), pitch=8, head=-8-12*wave(t,500,0.1), hips=(0,0.06,-0.26+0.04*wave(t,500)), foot_L=(0.14,-0.2,0), foot_R=(-0.14,0.18,0), wind=6), 4)

    def spells(self):
        """Sorts, arme rangée puis sortie : le cri (casque), le bond (bottes). Temps : shared/src/content/spells.ts."""
        for end, held in (('', self.sheathed), ('_drawn', {})):
            wide = dict(hand_R=(-0.62,0.14,-0.34), hand_L=(0.62,0.14,-0.34)); near = dict(hand_R=(-0.24,-0.34,-0.36), hand_L=(0.24,-0.34,-0.36))
            self.keyed('cast'+end, 700, [(0, dict(chest=6)), (190, dict(chest=38, head=26, hips=(0,0.06,-0.24)) | near), (330, dict(chest=-26, head=-34, hips=(0,-0.08,-0.1)) | wide), (560, dict(chest=-22, head=-30)), (700, dict(chest=4, head=0, hips=(0,0,-0.06), hand_R=(-0.42,-0.1,-0.62), hand_L=(0.42,-0.1,-0.62)))],
                flow=16, wind=26, foot_L=(0.12,-0.26,0), foot_R=(-0.12,0.24,0), **held)
            self.keyed('vault'+end, 900, [(0, dict(hips=(0,0,-0.1), chest=14)), (90, dict(hips=(0,0.04,-0.46), chest=44, heel_L=20, heel_R=30) | near), (210, dict(hips=(0,0,0.02), chest=-10, head=-10, foot_L=(0.05,-0.02,0.1), foot_R=(-0.05,0.3,0.16), heel_L=40, heel_R=60) | wide),
                (480, dict(chest=22, pitch=14, foot_L=(0.08,-0.2,0.5), foot_R=(-0.08,0.34,0.36), heel_L=10, heel_R=50, head=0)), (740, dict(chest=20, pitch=0, foot_L=(0.12,-0.24,0.04), foot_R=(-0.12,0.2,0.04), heel_L=0, heel_R=0)),
                (800, dict(hips=(0,0.02,-0.5), chest=46, foot_L=(0.14,-0.3,0), foot_R=(-0.14,0.24,0))), (900, dict(hips=(0,0,-0.12), chest=14, hand_R=(-0.42,-0.1,-0.62), hand_L=(0.42,-0.1,-0.62)))], flow=44, wind=22, **held)

    def falls(self, drawn, swords):
        """Touché (arme rangée, puis sortie : `drawn` = tenue, `swords` = 3 réglages de l'arme à 0, 70 et 350 ms) et mort."""
        for name, keep, (a, b, c) in (('hurt', self.sheathed, ({}, {}, {})), ('hurt_drawn', drawn, swords)):
            self.keyed(name, 350, [(0, dict(chest=0, pitch=0, root=(0,0,0)) | a), (60, dict(chest=-44, pitch=-12, head=-30, hips=(0,0.26,-0.1), twist=44, yaw=20, tip=10, root=(0,0,0.12), foot_L=(0.1,-0.4,0.26), foot_R=(-0.1,0.3,0), heel_L=-24) | b),
                (170, dict(chest=-16, hips=(0,0.3,-0.36), root=(0,0,0), foot_L=(0.12,-0.3,0.06), foot_R=(-0.14,0.56,0), heel_R=30)), (240, dict(chest=34, pitch=6, head=-14, twist=10, yaw=0, tip=0, hips=(0,0.12,-0.46), foot_L=(0.12,-0.36,0), heel_L=0)), (350, dict(chest=12, pitch=0, head=0, hips=(0,0.02,-0.18), twist=0, foot_L=(0.06,-0.24,0), foot_R=(-0.08,0.24,0), heel_R=0) | c)],
                flow=-46, wind=16, **{**dict(hand_R=(-0.6,-0.2,-0.2), hand_L=(0.6,-0.2,-0.2)), **keep})
        # le coup de trop : cambré, bras ouverts, il chancelle, tombe à genoux, reste là un instant, puis s'effondre face contre terre
        end = [(0, dict(tumble=0, chest=-10, pitch=0, head=-10, hips=(0,0,0), twist=0, roll=0, foot_L=(0.06,-0.2,0), foot_R=(-0.06,0.2,0), heel_R=0, heel_L=0, hand_R=(-0.44,-0.06,-0.5), hand_L=(0.44,-0.06,-0.5))),
            (110, dict(chest=-44, pitch=-10, head=-34, hips=(0,0.2,-0.06), twist=30, foot_L=(0.1,-0.4,0.12), hand_R=(-0.7,-0.1,0.2), hand_L=(0.7,0,0.1))), (380, dict(chest=-26, head=-26, hips=(0,0.1,-0.2), twist=-14, roll=8, foot_L=(0.12,-0.1,0), foot_R=(-0.12,0.3,0), heel_R=30)),
            (620, dict(chest=18, pitch=0, head=14, hips=(0,0,-0.68), twist=0, roll=0, foot_L=(0.12,0.5,0), foot_R=(-0.12,0.56,0), heel_L=80, heel_R=80, hand_R=(-0.42,-0.1,-0.62), hand_L=(0.42,-0.1,-0.62))), (720, dict(chest=36, head=26)), (980, dict(chest=22, head=16, roll=-5)),
            (1240, dict(tumble=82, chest=-4, head=-10, roll=0, hips=(0,0,-0.1), foot_L=(0.12,0.04,0.02), foot_R=(-0.12,0.06,0.06), heel_L=60, heel_R=60, hand_R=(-0.6,-0.1,0.2), hand_L=(0.56,-0.06,-0.2))), (1330, dict(tumble=80, chest=4)), (1420, dict(tumble=86, chest=-2, head=-4)), (1600, {})]
        self.clip('dead', 1600, lambda t: self.grounded(t, end, [(0,0), (1240,0), (1330,0.07), (1420,0), (1600,0)], flow=-30 if t < 300 else 6, wind=12, **self.sheathed))

    def export(self, path):
        print('mains loin de la poignée (m) :', {n: round(x, 2) for n, x in self.gaps.items() if x > 0.05} or 'aucune')
        self.rig.export(path, step=1)  # toutes les images : à 30 par seconde, un coup rapide perdrait son geste
