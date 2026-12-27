# Un squelette et des gestes tout prêts pour n'importe quel monstre : quadrupède, géant, araignée, oiseau, serpent, bête flottante.
# Un monstre = un fichier de monstres/ : ses pièces (kit.py), puis Beast(...), puis un geste par attaque de sa fiche.
# Les temps viennent de la fiche TypeScript (tools/fiche.ts) : on ne les écrit jamais deux fois. Face vers -Y, Z en haut.
import json, os, subprocess, sys
from kit import *

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def sheet_of(name): return json.loads(subprocess.run(['node', 'tools/fiche.ts', name], cwd=ROOT, check=True, capture_output=True, text=True).stdout)

wave = lambda ms, period, shift=0.0: math.sin(2*math.pi*(ms/period - shift))
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
def mix(a, b, k): return [x+(y-x)*k for x, y in zip(a, b)] if hasattr(a, '__len__') else a+(b-a)*k
def bump(ms, a, b, c, d):
    """0 avant a, monte à 1 en b, y reste jusqu'à c, revient à 0 en d."""
    return track([(a, 0), (b, 1), (c, 1), (d, 0)], ms)
def add(*poses):
    """Additionne des poses : nombres, listes, dictionnaires (chaînes)."""
    out = {}
    for p in poses:
        for k, v in p.items():
            if k not in out: out[k] = v
            elif isinstance(v, dict): out[k] = {**out[k], **v}
            elif hasattr(v, '__len__'):
                a, b = list(out[k]), list(v); n = max(len(a), len(b)); out[k] = [x+y for x, y in zip(a+[0]*(n-len(a)), b+[0]*(n-len(b)))]
            else: out[k] = out[k] + v
    return out
def times(p, k):
    """Une pose, à moitié, au double…"""
    return {n: times(v, k) if isinstance(v, dict) else [x*k for x in v] if hasattr(v, '__len__') else v*k for n, v in p.items()}
def tween(keys, ms):
    """[(ms, pose)…] : chaque nombre de la pose est adouci d'une clé à la suivante ; absent = 0."""
    names = {n for _, p in keys for n in p}; out = {}
    for n in names:
        like = next(p[n] for _, p in keys if n in p); wide = max(len(p[n]) for _, p in keys if n in p) if hasattr(like, '__len__') else 0
        out[n] = track([(t, (list(p.get(n, ())) + [0]*wide)[:wide] if wide else p.get(n, 0.0)) for t, p in keys], ms)
    return out
def but(pose, **k): return {**pose, **k}

class Beast:
    """body : 4 points (croupe, reins, poitrail, base du cou). neck, tail : suites de points. head, jaw : (base, bout).
    limbs : nom -> 4 points (hanche, genou, cheville, bout), pattes posées au sol, pilotées par leur bout. Une paire = nom_L et nom_R (L = x > 0).
    arms : pareil, mais le bout suit le poitrail (bras, pinces, faux). wings : nom_L -> [épaule, coude, poignet, bout], modelées GRANDES OUVERTES.
    chains : nom -> suite de points (tentacules, lianes, cape), attachés à l'os `hang[nom]` ('chest' par défaut), qui ondulent seuls.
    heads : suffixe -> (points du cou, tête, mâchoire) : têtes en plus, os neck1b, headb, jawb.
    gait : nom -> décalage du pas (0 à 1). hover : hauteur de vol de croisière. low : de combien le corps descend quand il s'effondre."""
    def __init__(self, name, body, neck=(), head=None, jaw=None, tail=(), limbs=None, arms=None, wings=None, chains=None, hang=None, heads=None, gait=None, hover=0.0, low=None, walk_ms=1200, lift=0.6, topple=8):
        self.name, self.sheet = name, sheet_of(name); self.attacks = self.sheet['attacks']
        self.limbs, self.arms, self.wings, self.chains, self.heads = limbs or {}, arms or {}, wings or {}, chains or {}, {'': (neck, head, jaw), **(heads or {})}
        self.hover, self.low, self.walk_ms, self.lift, self.topple = hover, low if low is not None else body[1][2]*0.45, walk_ms, lift, topple
        cy = (body[0][1]+body[2][1])/2; B = {'root': ((0,cy,0), (0,cy,0.5), None)}; ik = {}
        def chain(names, pts, parent):
            for n, a, b in zip(names, pts, pts[1:]): B[n] = (tuple(a), tuple(b), parent); parent = n
            return parent
        chain(['hips', 'spine', 'chest'], body, 'root')
        self.necks = {}
        for s, (pts, hd, jw) in self.heads.items():
            names = [f'neck{i+1}{s}' for i in range(len(pts)-1)] if pts else []; self.necks[s] = names; end = chain(names, pts, 'chest')
            if hd: B[f'head{s}'] = (tuple(hd[0]), tuple(hd[1]), end)
            if jw: B[f'jaw{s}'] = (tuple(jw[0]), tuple(jw[1]), f'head{s}')
        self.tail = [f'tail{i+1}' for i in range(len(tail)-1)] if tail else []; chain(self.tail, tail, 'hips')
        for group, anchor in ((self.limbs, 'root'), (self.arms, 'chest')):
            for n, pts in group.items():
                own = 'chest' if group is self.arms or pts[0][1] < cy else 'hips'
                chain([f'{n}1', f'{n}2', n], pts, own); ik[f'ik_{n}'] = (f'{n}2', n); B[f'ik_{n}'] = (*B[n][:2], anchor)
        self.fans = {}
        for n, pts in self.wings.items(): self.fans[n] = [f'{n}{i+1}' for i in range(len(pts)-1)]; chain(self.fans[n], pts, 'chest')
        self.links = {}
        for n, pts in self.chains.items(): self.links[n] = [f'{n}_{i+1}' for i in range(len(pts)-1)]; chain(self.links[n], pts, (hang or {}).get(n, 'chest'))
        self.gait = gait if gait is not None else {n: {'L': 0.0, 'R': 0.5}[n[-1]] + (0.1 if i%4 < 2 else 0.6) for i, n in enumerate(self.limbs)}
        self.rig = Rig(B, ik); self.rig.skin(); self.made = {}; self.bows = {}  # attaque -> pose courbée pendant son repos (« rest » de la fiche)

    # ------------------------------------------------------------ la pose
    def pose(self, ms=0.0, **p):
        """Tout est relatif au repos ; degrés. Corps : up, forth (vers l'arrière), side, root (tourne sur place), tilt (pique du nez), bank (penche) ;
        hips (déplacement), pitch (> 0 : pique du nez), yaw, roll, chest, twist. Cou : neck (> 0 : se dresse), curl (> 0 : se replie en S), neck_yaw ;
        head (> 0 : museau vers le bas, ABSOLU), head_yaw, head_roll, gape. Queue : tail (> 0 : se lève, jusqu'à passer par-dessus le corps), tails (un angle par os, en plus), tail_yaw, whip, wave=(ampleur, phase), heave=(ampleur, phase).
        Pattes et bras : nom=(x, y, z[, pitch, yaw, roll]) depuis le repos. Ailes : open (0 repliée, 1 ouverte), flap (> 0 : vers le haut), sweep.
        Chaînes : sway (ampleur), chains={nom: (pitch, yaw, roll) par os}. Têtes en plus : tout paramètre de cou suivi du suffixe (neck_yawb)."""
        r, g = self.rig, lambda k, d=0.0: p.get(k, d)
        known = {'up','forth','side','root','tilt','bank','hips','pitch','yaw','roll','chest','twist','tail','tails','tail_yaw','whip','wave','heave','open','flap','sweep','sway','chains','level'}
        for k in p:
            if k not in known and k not in self.limbs and k not in self.arms and not any(k == q+s for s in self.heads for q in ('neck','curl','neck_yaw','head','head_yaw','head_roll','gape')): raise KeyError(f'paramètre inconnu : {k}')
        r.turn('root', g('tilt'), g('root'), g('bank')); r.move('root', (g('side'), g('forth'), g('up') + self.hover))
        r.move('hips', g('hips', (0,0,0))); r.turn('hips', g('pitch'), g('yaw'), g('roll'))
        r.turn('spine', g('chest')*0.4, g('yaw')*-0.5 + g('twist')*0.5); r.turn('chest', g('chest')*0.6, g('yaw')*-0.5 + g('twist')*0.5)
        for s, names in self.necks.items():
            v = lambda k: p.get(k+s, p.get(k, 0.0)); n = len(names)
            for i, b in enumerate(names): c = v('curl')*math.cos(math.pi*i/max(1, n-1)); r.turn(b, -v('neck')/n - c, v('neck_yaw')/n)
            bent = g('pitch') + g('chest') + g('tilt') - v('neck') - (0 if n > 1 else v('curl')*n)
            if self.heads[s][1]: r.turn(f'head{s}', v('head') - bent*g('level', 0.85), v('head_yaw'), v('head_roll'))
            if self.heads[s][2]: r.turn(f'jaw{s}', v('gape'))
        n = len(self.tail); each = list(g('tails', ())) + [0]*n; wa, wp = g('wave', (0, 0)); ha, hp = g('heave', (0, 0))
        for i, b in enumerate(self.tail):
            lag = (0.5 + (i+1)/n)/n
            r.turn(b, g('tail')*lag + each[i] - (g('pitch') if i == 0 else 0)*0.8 + ha*math.sin(hp - 0.8*i), g('tail_yaw')*lag + g('whip')*math.sin(1.3*i) + wa*math.sin(wp - 0.8*i))
        for n in (*self.limbs, *self.arms):
            o = list(g(n, (0,0,0))) + [0]*6; r.move(f'ik_{n}', o[:3]); r.turn(f'ik_{n}', *o[3:6])
        fold = 1 - g('open'); flap = g('flap')
        for n, names in self.fans.items():
            s = 1 if n.endswith('_L') else -1
            yaws, share = (62, -118, 112), (1, 0.45, 0.3)
            for i, b in enumerate(names): r.turn(b, 0, s*(yaws[min(i, 2)]*fold + (g('sweep') if i == 0 else 0)), -s*(flap*share[min(i, 2)]) + (s*35*fold if i == 0 else 0))
        for k, (n, names) in enumerate(self.links.items()):
            c = g('chains', {}).get(n, (0,0,0))
            for i, b in enumerate(names):
                a = g('sway', 5.0)*(0.4 + i/len(names)); r.turn(b, c[0] + a*wave(ms, 1500, 0.11*i+0.29*k), c[1] + 0.8*a*wave(ms, 1500, 0.11*i+0.29*k+0.25), c[2])

    def clip(self, name, ms, pose, every=2):
        """pose(ms) rend un dictionnaire de paramètres. Refaire un geste remplace l'ancien (sinon Blender l'appelle « nom.001 », que le jeu ignore)."""
        if name in bpy.data.actions: bpy.data.actions.remove(bpy.data.actions[name])
        self.rig.action(name, ms, lambda t: self.pose(ms=t, **pose(t)), every); self.made[name] = ms
    def both(self, name, x=0.0, y=0.0, z=0.0, pitch=0.0, yaw=0.0, roll=0.0):
        """Une paire de pattes ou de bras, en miroir : x > 0 = vers l'extérieur."""
        return {f'{name}_L': (x, y, z, pitch, yaw, roll), f'{name}_R': (-x, y, z, pitch, -yaw, -roll)}
    def splay(self, k, out=0.35):
        """Pattes qui s'écartent sous le poids."""
        return {n: ((out if pts[2][0] > 0 else -out)*k, 0, 0) for n, pts in self.limbs.items()}

    # ------------------------------------------------------------ les gestes communs : attente, marche, à-coups, étourdi, chancelle, mort, rage
    def basics(self, idle=None, walk=None, stride=1.0, fold=0.0, slump=None, dead=None):
        """idle, walk : fonctions ms -> pose ajoutées aux gestes communs. fold : ouverture des ailes au repos. slump, dead : pose ajoutée une fois effondré."""
        extra = lambda f, ms: f(ms) if f else {}; calm = {'open': fold}
        def rest(ms):
            b = wave(ms, 3000); f = 1 if self.hover else 0
            return dict(up=0.22*b*f, hips=(0,0,-0.05+0.05*b), chest=1.5*b, neck=2.5*b, neck_yaw=9*wave(ms,3000,0.2), gape=3+3*wave(ms,1500), tail_yaw=22*wave(ms,3000,0.1), whip=4*wave(ms,3000,0.35), open=fold, flap=2*b + 14*f*wave(ms,1000))
        self.clip('idle', 3000, lambda ms: add(rest(ms), extra(idle, ms)), 4)
        W = self.walk_ms; A = stride*self.sheet['walkSpeed']*W/4000  # appui à vitesse constante : le pied ne glisse pas
        def foot(ms, shift):
            u = (ms/W + shift) % 1
            if u < 0.5: return (0, A*(4*u-1), 0)
            k = (u-0.5)*2; e = k*k*(3-2*k); return (0, A*(1-2*e), self.lift*math.sin(math.pi*k), 20*math.sin(math.pi*k))
        def going(ms):
            s = wave(ms, W, 0.1); f = 1 if self.hover else 0
            return add(dict(up=0.15*wave(ms,W)*f, hips=(0.08*s,0,-0.08+0.06*wave(ms, W/2)), yaw=4*s, roll=2.5*s, tilt=6*f, chest=2*wave(ms,W/2,0.2), neck=-5+3*wave(ms,W/2,0.1), neck_yaw=-6*s, gape=5, tail_yaw=-24*wave(ms,W,0.2), whip=5*wave(ms,W,0.45), open=fold, flap=16*f*wave(ms,W/2)),
                {n: foot(ms, self.gait.get(n, 0)) for n in self.limbs}, extra(walk, ms))
        self.clip('walk', W, going)
        if self.sheet.get('gait'):
            for name, left in (('turn_L', True), ('turn_R', False)): self.clip(name, self.sheet['gait']['jerkMs'], self.pivot(left, fold))
        def reel(ms):
            hit = track([(0,0),(130,1),(330,0.85),(700,0)], ms); sag = bump(ms, 250, 480, 1150, 1400); shake = bump(ms, 600, 760, 1050, 1300)
            return add(calm, dict(pitch=-3*hit+4*sag, hips=(0.25*hit, 0.4*hit+0.15*sag, -0.2*hit-0.18*self.low*sag), roll=9*hit-3*sag, chest=-5*hit+6*sag, neck=8*hit-16*sag, head=-16*hit+12*sag, neck_yaw=28*hit+15*wave(ms,300)*shake, head_roll=30*hit,
                gape=28*hit+8*sag, tail=22*hit, tail_yaw=-24*hit, open=0.6*bump(ms,0,160,480,1100), flap=22*hit, up=-0.3*self.hover*sag, bank=10*hit if self.hover else 0, sway=8*hit), self.splay(sag, 0.2))
        self.clip('reel', 1400, reel)
        def fallen(k, ms=0.0, loop=0.0):  # effondré : k de 0 à 1
            b = wave(ms, 1000)*loop
            return add(times(add(dict(hips=(0, 0, -self.low), roll=self.topple, chest=6, neck=-38, head=10, head_roll=22, neck_yaw=14, gape=12, tail=-14, tail_yaw=26, open=0.5, flap=-12, up=-0.82*self.hover, bank=self.topple if self.hover else 0), self.splay(1, 0.45), slump or {}), k), dict(hips=(0,0,0.04*b), chest=1.5*b, gape=4*b))
        def stun(ms):
            up = bump(ms, 0, 250, 450, 800); down = track([(250,0),(780,1),(3050,1),(3900,0)], ms); jolt = bump(ms, 780, 860, 870, 1000); loop = bump(ms, 900, 1000, 3000, 3100)
            return add(calm, dict(pitch=-8*up, hips=(0,0.25*up,0.1*jolt), chest=-8*up, neck=14*up, head=-18*up, gape=24*up, sway=-3*down), fallen(down, ms-1000, loop))
        self.clip('stun', 4000, stun)
        def death(ms):
            cry = bump(ms, 0, 500, 1000, 1350); down = track([(950,0),(1500,1)], ms); jolt = bump(ms, 1500, 1600, 1610, 1750); limp = track([(1100,0),(1900,1)], ms)
            return add(calm, dict(pitch=-13*cry, hips=(0,0.35*cry,0.15*cry+0.1*jolt), chest=-10*cry, neck=20*cry, head=-30*cry, gape=36*cry, whip=8*wave(ms,400)*cry, open=0.6*cry, flap=22*cry), fallen(down), times(dict(hips=(0,0,-0.1*self.low), roll=self.topple*1.2, neck=-12, head_roll=16, neck_yaw=12, tail_yaw=20, sway=-5), limp), times(dead or {}, limp))
        self.clip('death', 3000, death)
        if 'rage' in self.attacks: self.roar('rage')
    def pivot(self, left, fold=0.0):
        """À-coup de 45° : chaque patte reste plantée pendant que le corps tourne, puis se soulève et va se reposer. Le jeu tourne le corps (boss.ts)."""
        J = self.sheet['gait']['jerkMs']; names = list(self.limbs); n = max(1, len(names)); order = sorted(names, key=lambda x: (self.gait.get(x, 0)) % 1)
        lifts = {x: (0.62*i/max(1, n-1), 0.62*i/max(1, n-1)+0.36) for i, x in enumerate(order)}
        ease = lambda u: (lambda k: k*k*(3-2*k))(clamp((u-0.1)/0.8))
        def f(ms):
            u = ms/J; e = ease(u); p = {}; s = 1 if left else -1
            for x, (a, b) in lifts.items():
                base = V(self.rig.bones[f'ik_{x}'][0]) - V(self.rig.bones['root'][0]); base.z = 0
                turned = lambda deg: Quaternion((0,0,1), math.radians(deg*s)) @ base - base
                k = clamp((u-a)/(b-a)); k = k*k*(3-2*k); o = turned(-45*e).lerp(turned(45*(1-e)), k); up = 4*k*(1-k)
                p[x] = (o.x, o.y, self.lift*up, 0, s*(-45*e*(1-k) + 45*(1-e)*k))
            m = math.sin(math.pi*u); early = math.sin(math.pi*min(1, u/0.7)); late = math.sin(math.pi*max(0, (u-0.3)/0.7))
            return add(dict(hips=(0.15*s*(late-early), 0.1*m, -0.18*m), roll=4*s*(early-late), chest=3*m, neck=-5*m, open=fold), p)
        return f

    # ------------------------------------------------------------ les attaques : un modèle par geste, réglé par la fiche
    def play(self, name, f, extra=None, fold=0.0):
        """f(ms, attaque) -> pose. extra(ms, attaque) : ce qu'on y ajoute."""
        a = self.attacks[name]; bow = self.bows.get(name); k = lambda ms: 0
        if bow:  # il reprend son souffle, courbé : c'est là qu'on atteint une tête trop haute pour l'épée
            r = a['rest']; hit = a['active'][-1][1]; k = lambda ms: bump(ms, hit+60, r['at']-0.3*r['sway'], r['at']+120, a['end'])
        self.clip(name, a['end'], lambda ms: add({'open': fold}, f(ms, a), extra(ms, a) if extra else {}, times(bow, k(ms)) if bow else {}))
    def roar(self, name, extra=None, fold=0.0):
        """Il se ramasse, se dresse et hurle à 820 ms, en balançant la tête."""
        def f(ms, a):
            coil = bump(ms, 0, 420, 560, 780); up = bump(ms, 540, 820, 1850, 2450); cry = bump(ms, 680, 840, 1800, 2050)
            return dict(pitch=5*coil-14*up, hips=(0, 0.3*coil+0.3*up, -0.3*self.low*coil+0.15*up), chest=5*coil-12*up+0.8*wave(ms,90)*cry, neck=-22*coil+22*up, head=8*coil-30*up+1.5*wave(ms,90)*cry, neck_yaw=26*wave(ms,1040,0.68)*cry, head_roll=6*wave(ms,520)*cry,
                gape=-2*coil+42*cry, tail=-10*coil+26*up, tail_yaw=26*wave(ms,520)*up, whip=8*wave(ms,520,0.25)*up, open=0.95*up, flap=up*(24+7*wave(ms,260)), up=0.4*up if self.hover else 0, sway=14*cry)
        self.play(name, f, extra, fold)
    def bite(self, name, reach=1.2, low=0.5, dip=34, side=12, gape=46, extra=None, fold=0.0):
        """Un coup de gueule par passage de la fiche : le cou se replie, la gueule s'ouvre, il se détend. reach : bond en avant ; dip : la tête plonge d'autant."""
        def f(ms, a):
            keys, jaw, sway, prev = [(0, 0.0)], [(0, 4)], [(0, 0)], 0
            for i, (b, e) in enumerate(a['active']):
                back = max(prev + 60, b - 700); last = i == len(a['active'])-1
                keys += [(back + (b-back)*0.45, -1.0), (b-90, -1.05), (b+10, 1.0), (e + (450 if last else 120), 1.0)]; jaw += [(max(prev+20, b-430), 4), (b-280, gape*0.9), (b-20, gape), (b+50, 3)]; s = side*(1 if i%2 else -1); sway += [(b-150, s), (b+20, -s*0.4)]; prev = e+120
            keys += [(a['end'], 0.0)]; jaw += [(a['end'], 4)]; sway += [(a['end'], 0)]
            k = track(keys, ms); out, back = max(0, k), max(0, -k)
            return add(dict(hips=(0, 0.55*back-reach*out, -0.12*back-low*out), pitch=-4*back+6*out, chest=-10*back+8*out, neck=26*back-dip*out, curl=14*back-6*out, head=4*back+dip*0.5*out, neck_yaw=track(sway, ms), gape=track(jaw, ms), tail=10*out, tail_yaw=-1.5*track(sway, ms), whip=4*wave(ms,1400)), self.keep(reach*out))
        self.play(name, f, extra, fold)
    def keep(self, forth):
        """Les pattes avant suivent un peu quand le corps avance."""
        cy = self.rig.bones['root'][0][1]; return {n: (0, -0.45*forth, 0) for n, pts in self.limbs.items() if pts[0][1] < cy}
    def slam(self, name, who='hand', up=2.4, out=0.2, forth=0.9, rear=24, stuck=350, gape=26, extra=None, fold=0.0):
        """Il se dresse, une paire de pattes (ou bras) levée, puis l'abat au début de chaque passage."""
        def f(ms, a):
            keys, prev = [(0, 0.0)], 0
            for i, (b, e) in enumerate(a['active']): keys += [(max(prev+80, b-450), 1.0), (b-110, 1.06), (b, -0.25), (e+stuck, -0.2)]; prev = e+stuck*0.5
            k = track(keys + [(a['end'], 0.0)], ms); u, d = max(0, k), max(0, -4*k)
            return add(dict(pitch=-rear*u+5*d, hips=(0, 0.45*u-0.3*d, 0.25*u-0.25*self.low*d), chest=-rear*0.5*u+9*d, neck=12*u-14*d, head=-8*u+8*d, gape=gape*u+8*d, tail=-12*u+14*d, tail_yaw=8*wave(ms,1300), sway=10*u, open=0.5*u, flap=20*u), self.both(who, out*u, -forth*(0.45*u+d), up*u, -28*u))
        self.play(name, f, extra, fold)
    def swipe(self, name, who='hand', first='R', wide=1.6, up=1.3, forth=1.4, lean=26, extra=None, fold=0.0):
        """Un coup de patte (ou de bras) qui fauche de l'extérieur vers l'intérieur, un côté puis l'autre à chaque passage."""
        def f(ms, a):
            out, prev = [], 0
            for i, (b, e) in enumerate(a['active']):
                side = first if i%2 == 0 else {'L': 'R', 'R': 'L'}[first]; s = 1 if side == 'L' else -1; last = i == len(a['active'])-1
                arm = bump(ms, max(prev, b-650), b-230, b-60, b+30); cut = track([(b-60, 0), (e, 1)], ms) * (1 - track([(e+(280 if last else 60), 0), (min(a['end'], e+(900 if last else 330)), 1)], ms)); prev = e
                out.append(add(dict(hips=(-0.2*s*arm+0.15*s*cut, 0.2*arm-0.35*cut, -0.12*arm-0.2*cut), twist=lean*s*arm-1.2*lean*s*cut, roll=5*s*arm, chest=-8*arm+8*cut, neck_yaw=14*s*arm-10*s*cut, gape=12*arm+20*cut, head_roll=-8*s*arm, tail_yaw=26*s*arm-26*s*cut),
                    {f'{who}_{side}': (s*(wide*arm - wide*0.9*cut), 0.3*arm - forth*cut, up*arm + 0.15*cut, -20*arm, 34*s*arm-46*s*cut)}))
            return add(*out)
        self.play(name, f, extra, fold)
    def sweep_tail(self, name, first=1, coil=80, lash=70, low=16, extra=None, fold=0.0):
        """La queue s'enroule d'un côté (first : 1 = sa gauche), puis fauche de l'autre pendant le passage. Avec `spin` dans la fiche, tout le corps suit."""
        def f(ms, a):
            b, e = a['active'][0]; s = first; hop = lambda sh: 0.3*max(0, wave(ms, 400, sh))*bump(ms, b-60, b+60, e-60, e+60) if a.get('spin') else 0
            arm = track([(0,0),(b-350,1),(b-50,1.06),(b+0.35*(e-b),0.8),(e,0),(a['end'],0)], ms); cut = track([(b,0),(e,1),(e+350,1.05),(a['end'],0)], ms)
            legs = {n: (0,0,hop(self.gait.get(n,0))) for n in self.limbs}
            return add(dict(hips=(0,0.1*arm,-0.22*self.low*(arm+0.6*cut)), roll=-6*s*arm+4*s*cut, pitch=-3*arm, twist=14*s*arm-10*s*cut, neck_yaw=26*s*arm-30*s*cut, neck=-8*arm, gape=8*arm+22*cut, tail=-low*(arm+cut)*0.9, tail_yaw=s*(-coil*arm+lash*cut), whip=0), legs)
        self.play(name, f, extra, fold)
    def charge(self, name, stoop=26, gallop=0.9, beat=400, gape=14, extra=None, fold=0.0):
        """Il gratte le sol et baisse la tête, galope de rush.from à rush.to (le jeu l'avance), puis dérape et souffle."""
        def f(ms, a):
            r = a['rush']; t0, t1 = r['from'], r['to']; end = a['end']; low = track([(0,0),(t0*0.5,1),(t1+r['skid'],1),(end,0)], ms); run = bump(ms, t0-60, t0+60, t1, t1+180); skid = bump(ms, t1, t1+160, t1+r['skid'], t1+r['skid']+350)
            ph = 2*math.pi*(ms-t0)/beat; c, d = math.cos(ph), math.sin(ph); coil = bump(ms, t0*0.45, t0*0.9, t0*0.9, t0+20); paw = max(0, wave(ms, 230))*bump(ms, t0*0.4, t0*0.5, t0*0.75, t0*0.85); legs = {}
            cy = self.rig.bones['root'][0][1]; first = next(iter(self.limbs), None)
            for i, (n, pts) in enumerate(self.limbs.items()):
                front = pts[0][1] < cy; many = len(self.limbs) != 4; q = ph + 2*math.pi*self.gait.get(n, 0) if many else ph + (0 if front else math.pi*0.9)
                legs[n] = (0, gallop*math.cos(q)*run - 0.6*skid - (0.5*paw if n == first else 0), self.lift*1.2*max(0, math.sin(q))*run + (0.4*paw if n == first else 0))
            return add(dict(pitch=6*d*run*(0.4 if self.hover else 1)-9*skid+4*coil, hips=(0, 0.45*coil+0.3*skid, (-0.3*self.low)*low+0.2*max(0,d)*run-0.12*skid), chest=5*low-4*d*run, neck=-stoop*low, head=stoop*0.35*low, gape=gape*run+14*skid+3*wave(ms,500)*low, tail=14*run+18*skid, tail_yaw=10*wave(ms,700)*run, whip=4*wave(ms,600)*run, tilt=12*run if self.hover else 0, open=0.35*skid, flap=16*skid, sway=6*run), legs)
        self.play(name, f, extra, fold)
    def leap(self, name, height=4.0, crouch=0.5, tuck=0.7, wings=False, nose=24, extra=None, fold=0.0):
        """Il se tapit, bondit (flight.from), plane au-dessus de sa cible (le jeu l'y mène) et s'écrase à flight.to."""
        def f(ms, a):
            t0, lock, t1 = a['flight']['from'], a['flight']['lock'], a['flight']['to']; end = a['end']
            down = bump(ms, 0, t0*0.75, t0*0.85, t0+60); air = bump(ms, t0, t0+260, t1-60, t1); land = track([(t1-40,0),(t1+60,1),(t1+420,0.85),(end,0)], ms)
            rise = clamp((ms-t0)/max(1, 0.45*(lock-t0))); fall = clamp((ms-lock)/(t1-lock)); z = height*(1-(1-rise)**2)*(1-fall**2.4) if t0 < ms < t1 else 0
            flapping = wave(ms, 520)*air*(1-fall) if wings else 0
            return add(dict(up=z + 0.35*flapping, hips=(0, 0.2*down, -crouch*self.low*down-0.75*crouch*self.low*land), pitch=4*down+7*land, tilt=nose*air*(fall*1.6-0.5), chest=4*down-8*air+8*land, neck=-14*down+10*air-16*land, head=6*land, gape=8+22*air*fall+10*land, tail=16*air+8*land, tail_yaw=10*wave(ms,900)*air, open=(1.0 if wings else 0.3)*bump(ms, t0*0.5, t0, t1, t1+700)*(1-0.55*fall*air), flap=(30*flapping if wings else 0)+20*fall*air, sway=8*air),
                {n: ((0.25 if pts[2][0] > 0 else -0.25)*land, (tuck if pts[0][1] < self.rig.bones['root'][0][1] else -tuck*0.4)*air*(1-0.6*fall), tuck*0.9*air*(1-0.7*fall)) for n, pts in self.limbs.items()})
        self.play(name, f, extra, fold)
    def dig(self, name, depth=5.0, extra=None, fold=0.0):
        """Il s'enfonce dans le sol (flight.from), passe dessous, et jaillit à flight.to sous sa cible."""
        def f(ms, a):
            t0, t1 = a['flight']['from'], a['flight']['to']; end = a['end']; dive = track([(t0*0.35,0),(t0,1)], ms); out = track([(t1-110,0),(t1+90,1)], ms); over = bump(ms, t1-60, t1+140, t1+260, t1+700); sunk = dive*(1-out)
            return add(dict(up=-(depth+self.hover)*sunk+1.1*over, tilt=30*dive*(1-track([(t0,0),(t0+200,1)], ms))-26*bump(ms, t1-160, t1, t1+120, t1+600), root=18*wave(ms,160)*0.25*bump(ms,t0*0.3,t0*0.5,t0*0.8,t0), gape=34*over, chest=-10*over, neck=16*over, sway=10*over), self.splay(over, 0.3))
        self.play(name, f, extra, fold)
    def spit(self, name, back=22, throw=26, gape=50, sky=False, extra=None, fold=0.0):
        """Un coup de cou par salve de la fiche. sky : il crache vers le ciel."""
        def f(ms, a):
            keys, jaw, prev = [(0, 0.0)], [(0, 4)], 0; vs = [v['at'] for v in a['shoots']['volleys']]
            for i, b in enumerate(vs): keys += [(max(prev+60, b-330), -1.0), (b-90, -1.05), (b, 1.0), (b+110, 0.9)]; jaw += [(max(prev+40, b-360), 5), (b-230, gape*0.5), (b-20, gape), (b+90, gape*0.8), (b+190, 6)]; prev = b+110
            keys += [(vs[-1]+600, 0.5), (a['end'], 0.0)]; jaw += [(a['end'], 4)]; jaw.sort(key=lambda x: x[0]); k = track(keys, ms); o, b = max(0, k), max(0, -k); up = bump(ms, 0, vs[0]*0.7, vs[-1]+100, a['end']) if sky else 0
            return add(dict(hips=(0, 0.35*b-0.35*o, -0.1*b-0.15*o), pitch=-4*b+3*o-10*up, chest=-9*b+6*o-10*up, neck=back*b-throw*(0.4 if sky else 1)*o+34*up, curl=10*b-4*o, head=-6*b+4*o-46*up, gape=track(jaw, ms), tail=8*o, tail_yaw=18*wave(ms,1300), open=0.4*up, flap=16*up, sway=6*o))
        self.play(name, f, extra, fold)
    def breath(self, name, yaw=44, turn=20, dip=26, side=1, gape=46, extra=None, fold=0.0):
        """Jet continu pendant le passage : il inspire, tête sur un côté, puis balaie régulièrement jusqu'à l'autre."""
        def f(ms, a):
            t0, t1 = a['active'][0]; end = a['end']; k = clamp((ms-t0)/(t1-t0)); s = side*(track([(0,0),(t0*0.65,1),(t0,1)], ms) - 2*k) if ms < t1 else side*track([(t1,-1),(t1+300,-0.85),(end,0)], ms)
            full = bump(ms, 100, t0*0.65, t0-160, t0); low = track([(t0*0.7,0),(t0,1),(t1+500,1),(end,0)], ms); pant = wave(ms,520)*bump(ms, t1+80, t1+280, end-300, end)
            return dict(root=turn*s, neck_yaw=yaw*s, head_roll=-8*s, hips=(0, 0.45*full-0.25*low, -0.1*full-0.2*self.low*low), chest=-14*full+6*low+1.5*pant, neck=24*full-dip*low, head=-4*full+8*low+3*pant, curl=8*full, gape=track([(0,4),(t0*0.8,6),(t0-40,gape),(t1,gape),(t1+150,18),(end,4)], ms)+4*pant, tail_yaw=-26*s, tail=-6*low, sway=8*low)
        self.play(name, f, extra, fold)
    def stomp(self, name, rise=0.6, extra=None, fold=0.0):
        """Il se soulève et retombe de tout son poids, une fois par passage."""
        def f(ms, a):
            keys, prev = [(0, 0.0)], 0
            for i, (b, e) in enumerate(a['active']): keys += [(max(prev+60, b-620), -0.5), (b-190, 1.0), (b-90, 1.05), (b, -1.0), (e+160, -0.9)]; prev = e+160
            k = track(keys + [(prev+300, -0.8), (a['end'], 0.0)], ms); u, d = max(0, k), max(0, -k); cy = self.rig.bones['root'][0][1]
            return add(dict(hips=(0,0,rise*u-0.6*self.low*d), pitch=-9*u+2*d, chest=-10*u+5*d, neck=14*u-12*d, gape=8+24*u, tail=-8*u+14*d, up=-0.7*self.hover*d+0.5*u*bool(self.hover), sway=10*d, open=0.4*u, flap=18*u), {n: ((0.25 if pts[2][0] > 0 else -0.25)*d, 0, (0.75*rise*2 if pts[0][1] < cy else 0)*u) for n, pts in self.limbs.items()})
        self.play(name, f, extra, fold)
    def spin(self, name, turns=1, wide=0.7, who=None, extra=None, fold=0.0):
        """Tout le corps tourne sur lui-même (l'animation tourne, pas les règles). Un passage court (ce qu'il faut si tout autour de lui blesse) : le tour commence 250 ms avant et finit 250 ms après."""
        def f(ms, a):
            b, e = a['active'][0][0], a['active'][-1][1]; wide_ = 250 if e-b < 300 else 0; b, e = b-wide_, e+wide_; arm = bump(ms, 0, b-250, b-60, b+80); go = clamp((ms-b)/(e-b)); go = go*go*(3-2*go) if turns == 1 else go; run = bump(ms, b-80, b+60, e-60, e+200)
            hop = {n: (0,0,0.35*max(0, wave(ms, 300, self.gait.get(n,0)))*run) for n in self.limbs}
            return add(dict(root=-24*arm+360*turns*go if ms < e else 0, hips=(0,0,-0.25*self.low*(arm+run)), chest=6*run, twist=-20*arm+16*run, neck_yaw=-18*arm+14*run, gape=22*run, tail_yaw=-40*arm+30*run, open=0.9*run, flap=6*run, sway=12*run), hop, self.both(who, wide*(0.5*arm+run), 0, 0.3*run) if who else {})
        self.play(name, f, extra, fold)
    def gust(self, name, rear=26, extra=None, fold=0.0):
        """Il se cabre, ailes dressées, et les abat au passage : un souffle tout autour."""
        def f(ms, a):
            b, _ = a['active'][0]; up = track([(0,0),(b*0.62,1),(b-120,1.06),(b,-0.12),(b+150,0),(a['end'],0)], ms); wing = track([(0,fold),(b*0.55,1),(b+700,1),(a['end'],fold)], ms) - fold; u = max(0, up); flat = bump(ms, b-60, b, b+600, a['end'])
            return add(dict(pitch=-rear*u, hips=(0,0.6*u,0.35*u-0.2*self.low*flat), chest=-10*u+6*flat, neck=16*u-18*flat, head=-4*u, gape=10*u+30*flat, tail=-10*u+10*flat, open=wing, flap=58*u-22*flat, up=0.8*u-0.4*flat if self.hover else 0), {n: (0,0.2*u,0.75*u) for n, pts in self.limbs.items() if len(self.limbs) > 2 and pts[0][1] < self.rig.bones['root'][0][1]})
        self.play(name, f, extra, fold)

    # ------------------------------------------------------------
    def finish(self, report=()):
        """Vérifie que chaque attaque a son geste, mesure où sont les os demandés à l'instant où ça touche (en mètres, comme la fiche), puis exporte."""
        missing = [a for a in self.attacks if a not in self.made]
        if missing: raise SystemExit(f'{self.name} : attaques sans animation {missing}')
        k = self.sheet['size']
        for name, a in self.attacks.items():
            for b, e in a['active'][:4]:
                t = (b+e)/2; self.rig.show(name, t); print(f'  {name} {round(t)} ms :', ', '.join(f'{n} (x {p[0]*k:.1f}, devant {-p[1]*k:.1f}, haut {p[2]*k:.1f})' for n in (report or ('head',)) if n in self.rig.pb for p in [self.rig.where(n, True)]))
        self.rig.export(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'client/src/maquette3d/assets/monstres', self.name + '.glb'))
