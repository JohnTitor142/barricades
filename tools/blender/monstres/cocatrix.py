# Le Cocatrix : un coq géant sur deux échasses, crête et caroncules énormes, petites ailes, longue queue de reptile.
# python tools/blender/monstres/cocatrix.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

GREEN, DEEP, GOLD = mat('plumage', (34,150,84)), mat('vert_nuit', (20,84,70)), mat('or', (240,184,40))
RED, BEAK, LEG = mat('crete', (226,28,36), 0.35), mat('bec', (255,208,60)), mat('patte', (226,158,48))
CLAW, EYE, PUPIL, SCALE, BELLY = mat('ergot', (60,44,40)), mat('oeil', (255,150,30), 3), mat('pupille', (20,10,10)), mat('ecaille', (44,104,62)), mat('ventre', (214,182,96))

BODY = [(0,1.3,3.1), (0,0.55,3.3), (0,-0.2,3.55), (0,-0.85,3.85)]
NECK = [(0,-0.85,3.85), (0,-1.45,4.45), (0,-1.4,5.2), (0,-1.8,5.85)]
TAIL = [(0,1.3,3.1), (0,2.3,2.55), (0,3.2,1.6), (0,4.2,0.95), (0,5.3,0.75), (0,6.3,1.1), (0,6.9,2.0)]
HEAD = at(NECK[-1], 6, 0, 0, 1.3)

follow(['hips','spine','chest'])
flesh('tronc', [[((0,1.3,3.05),(0.6,0.6,0.55)), ((0,0.5,3.2),(0.95,0.85,0.85)), ((0,-0.35,3.45),(1.05,0.85,1.05)), ((0,-0.9,3.75),(0.7,0.65,0.8))]], GREEN, 0.1, 1500, GOLD)
follow(['chest','neck1','neck2','neck3'])
flesh('cou', [[((0,-0.8,3.75),(0.68,0.62,0.7)), ((0,-1.45,4.45),(0.42,0.44,0.48)), ((0,-1.4,5.2),0.34), ((0,-1.75,5.8),0.36)]], GREEN, 0.08, 800)
for i in range(30):  # camail : de longues plumes d'or qui retombent sur le cou
    t = 0.06 + 0.86*(i//3)/9; p, d, x, z = frame(NECK, t); r = 0.62-0.26*t; a = (i*2.15) % (2*math.pi); o = x*math.cos(a)+z*math.sin(a)
    spike(p+o*r*0.75, p+o*(r+0.22)-d*0.95+V((0,0,-0.15)), 0.24, GOLD, 5, o*0.14, 4, 0.3, x*-math.sin(a)+z*math.cos(a))
for s in (-1,1):  # plastron et flancs
    for i in range(5): spike((s*(0.5+0.09*i),-0.95+0.38*i,3.75-0.04*i), (s*(1.0+0.05*i),-0.3+0.42*i,2.75), 0.3, DEEP if i%2 else GREEN, 5, (s*0.2,0,0), 4, 0.25, (0,1,0.3))
# --- faucilles : les grandes plumes arquées du coq, au départ de la queue
follow(['hips'])
for i in range(9):
    s = (i%3)-1; h = 1.0+0.22*(i//3); a = V((s*0.28,1.15,3.3)); c = V((s*(0.55+0.1*(i//3)), 2.6+0.35*(i//3), 3.2+0.4*(i//3)))
    spike(a, c, 0.34, (GOLD, DEEP, GREEN)[(i+i//3)%3], 5, (s*0.2,-0.3,h*1.1), 7, 0.22, (1,0,0))
# --- queue de reptile, anneaux d'écailles ; la moitié du bout part quand elle est tranchée
follow(['hips','tail1','tail2','tail3'])
tube('queue', TAIL[:4], [0.55,0.44,0.34,0.29], SCALE, BELLY, 0.42, 0.14, 10)
for i in range(5): t = 0.15+0.17*i; p, d, x, z = frame(TAIL[:4], t); spike(p+z*0.3, p+z*(0.85-0.04*i)+d*0.35, 0.16, GOLD, 4, thin=0.4, wide=d)
layer('queue')
follow(['tail4','tail5','tail6'])
tube('bout', TAIL[3:], [0.29,0.24,0.18,0.11], SCALE, BELLY, 0.42, 0.14, 10)
for i in range(4): t = 0.12+0.2*i; p, d, x, z = frame(TAIL[3:], t); spike(p+z*0.2, p+z*(0.65-0.05*i)+d*0.35, 0.13, GOLD, 4, thin=0.4, wide=d)
follow(['tail6']); e = V(TAIL[-1]); flesh('pique', [[(e,(0.16,0.2,0.2)), (e+V((0,0.15,0.35)),(0.3,0.22,0.3))]], SCALE, 0.06, 120)
for dx, dz in ((0,1.25),(0.55,0.8),(-0.55,0.8)): spike(e+V((0,0.15,0.3)), e+V((dx,0.25,dz+0.3)), 0.24, RED, 5, (0,0.15,0), 4, 0.35, (1,0,0))
layer('queue_casse'); follow(['tail3']); flesh('moignon', [[(V(TAIL[3]),(0.3,0.28,0.3))]], RED, 0.07, 120, rough=0.05)
layer()

LEGS, WINGS = {}, {}
for s, n in ((1,'L'),(-1,'R')):
    P = lambda x,y,z: V((s*x,y,z))
    q = LEGS[f'foot_{n}'] = [P(0.62,0.25,3.0), P(0.85,-0.5,2.05), P(0.85,0.35,1.0), P(0.85,-0.15,0.14)]
    follow(['hips', f'foot_{n}1', f'foot_{n}2']); flesh('pilon', [[(q[0],(0.42,0.6,0.55)), (q[1],0.27)], [(q[1],0.27),(q[1].lerp(q[2],0.3),0.18)]], GREEN, 0.08, 420)
    for i in range(5): a = i*1.3; o = V((math.cos(a)*s,math.sin(a),0)); spike(q[0].lerp(q[1],0.55)+o*0.25, q[1]+o*0.34+V((0,0.15,-0.3)), 0.2, GOLD if i%2 else DEEP, 4, thin=0.35)
    follow([f'foot_{n}1', f'foot_{n}2', f'foot_{n}']); tube('echasse', [q[1], q[2]], [0.19,0.15], LEG, LEG, 0.3, 0.12, 8); tube('canon', [q[2], q[3]], [0.17,0.15], LEG, LEG, 0.3, 0.12, 8)
    follow([f'foot_{n}'])
    spike(q[2].lerp(q[3],0.35), q[2].lerp(q[3],0.35)+V((s*0.1,0.85,0.05)), 0.17, CLAW, 6, (0,0.05,0.25))  # l'éperon
    for dx, dy in ((-0.55,-0.75),(0,-1.0),(0.55,-0.75)):
        tip = V((q[3].x+dx, q[3].y+dy, 0.1)); tube('doigt', [q[3], tip], [0.17,0.11], LEG, LEG, 0.3, 0.1, 7); spike(tip, tip+V((dx*0.35,-0.45,-0.07)), 0.11, CLAW, 5, (0,0,0.15))
    spike(q[3], q[3]+V((0,0.6,-0.08)), 0.13, LEG, 5)
    w = WINGS[f'wing_{n}'] = [P(0.75,-0.45,3.95), P(1.55,-0.3,4.5), P(2.25,-0.55,4.6), P(3.0,-0.25,4.45)]
    names = [f'wing_{n}{i}' for i in (1,2,3)]
    follow(['chest', *names]); flesh('aile', [[(w[0],0.3),(w[1],0.2),(w[2],0.14),(w[3],0.07)]], DEEP, 0.07, 240)
    for i in range(9):
        t = i/8; follow([names[min(2, int(t*3))]]); p = curve(w, t); long = 0.9+0.9*t; d = V((s*(0.1+0.9*max(0,t-0.4)**1.2), 0.7, -0.6+0.3*t)).normalized()
        spike(p, p+d*long, 0.27, GOLD if i%2 else GREEN, 5, (0,0,0.12), 4, 0.18, (1,0,0))
        spike(p+V((0,-0.1,0.06)), p+d*long*0.45+V((0,0,0.08)), 0.24, RED if i%3==0 else DEEP, 5, (0,0,0.06), 3, 0.2, (1,0,0))

follow(['head'])
with place(HEAD):
    flesh('crane', [[((0,0.1,0.05),(0.42,0.46,0.45)), ((0,-0.4,0.06),(0.37,0.4,0.38))]], GREEN, 0.05, 480, rough=0.01)
    spike((0,-0.6,0.08), (0,-1.75,-0.2), 0.33, BEAK, 7, (0,-0.1,0.32), 7, 0.85, (1,0,0))
    for s in (-1,1):
        ball((s*0.34,-0.4,0.18), 0.17, EYE); ball((s*0.49,-0.45,0.18), 0.07, PUPIL); spike((s*0.3,-0.7,0.33), (s*0.52,0.0,0.52), 0.13, RED, 5, thin=0.5)
        spike((s*0.3,0.0,-0.05), (s*0.55,0.55,-0.45), 0.24, RED, 6, thin=0.35, wide=(0,1,0))  # oreillons
    layer('crete')
    for i, (y, h) in enumerate(((-0.72,0.75), (-0.4,1.25), (-0.02,1.5), (0.35,1.2), (0.65,0.75))):
        flesh('lobe', [[((0,y,0.35),(0.13,0.24,0.2)), ((0,y+0.1,0.35+h*0.62),(0.12,0.2,0.2)), ((0,y+0.24,0.35+h),(0.1,0.11,0.11))]], RED, 0.05, 130, rough=0)
    layer('crete_casse')
    for i, y in enumerate((-0.6,-0.2,0.2,0.55)): spike((0,y,0.38), (0.05*(i%2),y+0.1,0.62+0.12*(i%2)), 0.2, RED, 5, steps=2, thin=0.4, wide=(0,1,0))
    layer()
    follow(['jaw']); spike((0,-0.45,-0.2), (0,-1.35,-0.34), 0.22, BEAK, 6, (0,0,-0.08), 5, 0.6, (1,0,0))
    for s in (-1,1): flesh('caroncule', [[((s*0.16,-0.6,-0.3),(0.13,0.24,0.18)), ((s*0.27,-0.55,-0.9),(0.19,0.36,0.38)), ((s*0.3,-0.45,-1.35),(0.16,0.3,0.26))]], RED, 0.05, 180, rough=0)

# ------------------------------------------------------------ sa posture : un coq de combat, le cou bas tendu vers toi, la tête à hauteur d'épée
def feet(l=(0.1,-0.3,0), r=(-0.1,0.4,0)): return dict(foot_L=l, foot_R=r)
STOOP = dict(pitch=22, chest=6, neck=-32, curl=12, head=4, hips=(0,0.3,-0.85), tail=20, gape=4, open=0.12, **feet())
class Coq(Beast):
    """Les gestes communs (bete.py) partent du corps droit : on y revient ici depuis la posture basse, puis on y retourne à la fin."""
    until = {}  # geste -> (il a quitté la posture à, il commence à y revenir à) ; absent : il la garde du début à la fin
    own = set()  # ceux dont les poses comprennent déjà la posture
    def clip(self, name, ms, pose, every=2):
        def low(t):
            if name in self.own: return pose(t)
            k = 1.0
            if name in self.until: a, b = self.until[name]; k = track([(0,1),(a,0),(b,0),(ms,1)], t) if b < ms else track([(0,1),(a,0)], t)
            return add(times(STOOP, k), pose(t))
        super().clip(name, ms, low, every)

b = Coq('cocatrix', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-1.6,-0.15))), (HEAD@V((0,-0.3,-0.2)), HEAD@V((0,-1.3,-0.35))), TAIL, LEGS, wings=WINGS, low=1.7, walk_ms=760, lift=1.0, topple=14,
    gait={'foot_L': 0.0, 'foot_R': 0.5})
A = b.attacks
b.until = {'reel': (130,1050), 'stun': (300,3300), 'death': (300,3000), 'rage': (420,A['rage']['end']-500), 'souffle': (500,2700), 'fouet': (500,2050), 'battement': (350,1750), 'eperons': (600,2550)}
b.own = {'bec','retenu','picorage','ergot','aile','course','danse','plante'}
# Il avance le cou par saccades ; au repos il te fixe d'un œil, puis de l'autre.
b.basics(idle=lambda ms: {'neck_yaw': track([(0,0),(350,14),(1000,14),(1150,-14),(1900,-14),(2100,0),(3000,0)], ms), 'head_roll': track([(0,0),(1100,0),(1200,16),(1800,16),(1950,0),(3000,0)], ms), 'tail': 6*wave(ms,1500),
        'foot_R': (0, 0.5*bump(ms,2150,2350,2450,2650), 0.45*max(0, wave(ms,250))*bump(ms,2100,2250,2550,2700))},
    walk=lambda ms: {'curl': 12*wave(ms,380), 'neck': -8*wave(ms,380,0.25), 'head': 6*wave(ms,380,0.1), 'tail': 8*wave(ms,380)}, slump={'open': 0.9, 'neck': 6, 'head': -4, 'tail': 14, 'tails': [15,4,-4,-14,-18,-14]}, dead={'neck': 6, 'head': -6})

# ------------------------------------------------------------ ses attaques (les temps viennent de la fiche)
COCK = dict(pitch=2, chest=-8, neck=20, curl=26, head=-6, hips=(0,0.75,-0.45), tail=4, gape=38, open=0.45, flap=16, **feet())             # le cou armé en S
STAB = dict(pitch=25, chest=12, neck=-56, curl=-6, head=30, hips=(0,-0.75,-0.75), tail=30, gape=6, open=0.2, **feet((0.1,-0.9,0),(-0.1,0.2,0)))  # détendu, le bec à hauteur de poitrine
GROUND = dict(pitch=25, chest=16, neck=-56, curl=-10, head=58, hips=(0,0.1,-0.95), tail=34, gape=4, open=0.25, **feet((0.25,-0.5,0),(-0.25,0.4,0)))    # le bec planté dans le sol
def jab(ms, a):  # un coup de bec, sec
    t, e = a['active'][0]
    return tween([(0,STOOP), (t*0.55,COCK), (t-110,COCK), (t+15,STAB), (e+130,STAB), (e+420,STOOP), (a['end'],STOOP)], ms)
b.play('bec', jab)
def feint(ms, a):  # le même départ ; il suspend son geste, penche la tête et te toise, puis pique
    t, e = a['active'][0]; HIGH = but(COCK, pitch=-6, chest=-14, neck=34, curl=34, hips=(0,0.95,-0.2), gape=10, open=0.8, flap=34, head_roll=26, neck_yaw=-14)
    on = bump(ms, 760, 860, t-260, t-160)
    return add(tween([(0,STOOP), (440,COCK), (640,COCK), (840,HIGH), (t-230,HIGH), (t-110,but(HIGH, head_roll=0, neck_yaw=0, gape=40)), (t+15,STAB), (e+260,STAB), (a['end']-300,STOOP), (a['end'],STOOP)], ms), dict(flap=9*wave(ms,130)*on, head_roll=4*wave(ms,220)*on))
b.play('retenu', feint)
def peck(ms, a):  # trois coups de bec au sol, en avançant ; le dernier s'enfonce
    keys, prev = [(0,STOOP)], 0; H = a['active']
    for i, (t, e) in enumerate(H):
        k = (0,-16,16)[i]; arm = but(COCK, neck_yaw=k, hips=(0,0.6,-0.3)); last = i == len(H)-1; keys += [(max(prev+90, t-330), arm), (t-110,arm), (t+10,GROUND), (e+(420 if last else 40),GROUND)]; prev = e+40
    hop = sum(math.sin(math.pi*clamp((ms-f)/(g-f))) for f, g in a['hops']['spans'])
    return add(tween(keys+[(a['end']-150,STOOP), (a['end'],STOOP)], ms), dict(up=0.35*hop, foot_L=(0,0,0.25*hop), foot_R=(0,0,0.25*hop)))
b.play('picorage', peck)
def stuck(ms, a):  # le bec coincé : il tire, bat des ailes, s'arrache
    pull = sum(bump(ms, t, t+120, t+170, t+350) for t in (250, 700, 1130, 1520)); OUT = but(COCK, pitch=-12, chest=-16, neck=36, head=-30, gape=50, hips=(0,1.0,-0.2)); end = a['end']; loop = bump(ms, 150, 300, 1750, 1850); shake = bump(ms, 1950, 2020, 2250, 2400)
    return add(tween([(0,GROUND), (1780,GROUND), (1930,OUT), (2080,OUT), (end-60,STOOP), (end,STOOP)], ms), dict(hips=(0,0.35*pull,0.35*pull), pitch=7*pull, neck=-6*pull, open=0.65*loop, flap=34*wave(ms,190)*loop, tail_yaw=26*wave(ms,430)*loop, head_yaw=24*wave(ms,150)*shake,
        foot_R=(0,0.5*wave(ms,220)*pull,0.3*pull), roll=4*wave(ms,380)*pull))
b.play('plante', stuck)
def kick(ms, a):  # il se renverse et lance une patte droit devant, ergot en avant
    t, e = a['active'][0]
    LOAD = but(STOOP, pitch=26, hips=(0,0.6,-1.15), neck=-10, curl=26, open=0.5, flap=30, foot_R=(0,0.7,0.55,30)); OUT = dict(pitch=-24, chest=-10, neck=10, curl=16, head=14, hips=(0,0.1,0.15), tail=0, gape=40, open=1.0, flap=20, foot_L=(-0.45,-0.3,0), foot_R=(0.35,-3.0,1.5,-70))
    return tween([(0,STOOP), (t*0.5,LOAD), (t-160,LOAD), (t+10,OUT), (e+90,OUT), (e+330,but(STOOP, hips=(0,-0.3,-1.0), foot_R=(0,-0.9,0))), (a['end'],STOOP)], ms)
b.play('ergot', kick)
def buffet(ms, a):  # tapi, les ailes au ciel, il gifle le sol des deux côtés
    t, e = a['active'][0]
    LIFT = but(STOOP, pitch=8, chest=-4, neck=-4, curl=24, hips=(0,0.2,-0.5), open=1.0, flap=62, gape=30); SLAP = but(STOOP, pitch=20, chest=8, hips=(0,0,-1.75), neck=-6, head=0, open=1.0, flap=-46, gape=44, tail=34, **feet((0.35,-0.4,0),(-0.35,0.3,0)))
    return add(tween([(0,STOOP), (t*0.6,LIFT), (t-90,LIFT), (t+40,SLAP), (e+130,SLAP), (e+420,STOOP), (a['end'],STOOP)], ms), dict(flap=8*wave(ms,120)*bump(ms,200,350,t-170,t-100)))
b.play('aile', buffet)
def skip(ms, a):  # un bond de côté, sans te quitter des yeux
    f, t = a['leap']['from'], a['leap']['to']; k = clamp((ms-f)/(t-f)); air = bump(ms, f, f+80, t-80, t); dip = bump(ms, 0, f-20, f, f+60) + bump(ms, t-20, t+60, t+120, t+320)
    return dict(up=1.3*math.sin(math.pi*k), hips=(0,0,-0.45*dip), open=0.75*air, flap=36*wave(ms,190)*air, curl=10*air, neck=6*air, tail=-10*air, foot_L=(0.25*air,0,0.7*air), foot_R=(-0.25*air,-0.3*air,0.6*air))
b.play('pas', skip)
def frenzy(ms, a):  # cou tendu au ras du sol, il court en battant des ailes, puis reprend son souffle
    r = a['rush']; t0, t1 = r['from'], r['to']; end = a['end']; run = bump(ms, t0-80, t0+80, t1, t1+200); pant = bump(ms, t1+500, t1+700, end-350, end-50); REAR = but(COCK, pitch=-10, neck=30, open=0.9, flap=40); RUN = but(STOOP, pitch=26, neck=-48, curl=0, head=14, hips=(0,0,-0.5), gape=34, open=0.75, foot_L=(0,0,0), foot_R=(0,0,0)); PUFF = but(STOOP, neck=-44, head=24, hips=(0,0.2,-1.1), open=0.5, flap=-14, gape=24)
    return add(tween([(0,STOOP), (420,REAR), (650,REAR), (t0-120,but(RUN, hips=(0,0.6,-0.8))), (t0+60,RUN), (t1+80,RUN), (t1+500,PUFF), (end-350,PUFF), (end,STOOP)], ms), dict(neck=10*wave(ms,240)*run, curl=14*wave(ms,240,0.25)*run, flap=36*wave(ms,160)*run + 8*wave(ms,130)*bump(ms,300,420,650,750), chest=4*wave(ms,400)*pant, gape=12*wave(ms,400)*pant))
b.charge('course', stoop=0, gallop=1.25, beat=240, extra=frenzy)
def dance(ms, a):  # trois petits bonds, les deux ergots en avant à chaque chute
    keys, up, kick_, prev = [(0,STOOP)], 0, 0, 0
    CROUCH = but(STOOP, hips=(0,0.3,-1.35), pitch=18, neck=0, curl=26, open=0.7, flap=30); AIR = dict(pitch=-26, chest=-6, neck=16, curl=14, head=20, hips=(0,0.2,-0.2), tail=20, gape=40, open=1.0, flap=20); LAND = but(STOOP, hips=(0,0,-1.3), neck=-12, open=0.8, flap=-20)
    for (f, g), (t, e) in zip(a['hops']['spans'], a['active']):
        keys += [(max(prev+60, f-260), CROUCH), (f-20,CROUCH), (f+150,AIR), (t+20,AIR), (e+60,LAND), (e+150,LAND)]; prev = e+150
        k = clamp((ms-f)/(t+30-f)); up += 2.6*math.sin(math.pi*k)**0.8*(0.35+0.65*math.sin(math.pi*min(1,k))) if 0 < k < 1 else 0; kick_ += bump(ms, t-190, t-40, e, e+120)
    end = a['end']; pant = wave(ms,420)*bump(ms, prev+200, prev+350, end-400, end-100); air = 1 if up > 0.05 else 0
    return add(tween(keys+[(prev+260,but(STOOP, neck=-42, head=24, hips=(0,0.2,-1.15), gape=26)), (end-350,but(STOOP, neck=-42, head=24, hips=(0,0.2,-1.15), gape=26)), (end,STOOP)], ms), dict(up=up, flap=30*wave(ms,170)*min(1,up), chest=4*pant, foot_L=(0.05*kick_,-2.3*kick_,0.75*kick_+0.4*min(1,up)*(1-kick_),-60*kick_), foot_R=(-0.05*kick_,-2.3*kick_,0.75*kick_+0.4*min(1,up)*(1-kick_),-60*kick_)))
b.play('danse', dance)

def spurs(ms, a):  # il se tasse, bondit, se renverse en arrière et lance les deux éperons en avant
    t0, t1 = a['flight']['from'], a['flight']['to']; end = a['end']
    down = bump(ms, 0, t0*0.7, t0*0.9, t0+80); air = bump(ms, t0, t0+200, t1-120, t1+40); kick = bump(ms, t1-380, t1-140, t1+350, t1+750); land = track([(t1+350,0),(t1+600,1),(t1+900,0.7),(end,0)], ms)
    k = clamp((ms-t0)/(t1-t0)); z = 4.6*math.sin(math.pi*min(1, k*0.92))**0.8*(1-k**6) if t0 < ms < t1 else 0
    legs = {n: (s*0.15*kick, -2.6*kick+0.3*down, 1.25*kick+0.7*air*(1-kick), -70*kick, 0, 0) for n, s in (('foot_L',1),('foot_R',-1))}
    return add(dict(up=z, hips=(0, 0.25*down+0.2*kick, -0.9*down-0.5*land-0.25*kick), pitch=16*down-36*air*(1-kick*0.3)-20*kick+10*land, chest=4*down-6*kick, neck=-25*down+18*air-16*land, head=12*down+34*kick, gape=8+34*kick, tail=-6*down+34*kick-10*land,
        open=bump(ms, t0*0.5, t0, t1+400, t1+1000), flap=34*wave(ms,300)*air+20*kick), legs)
b.play('eperons', spurs)
b.breath('souffle', yaw=38, turn=14, dip=44, gape=52, extra=lambda ms, a: {'open': 0.8*bump(ms,300,900,2300,2900), 'flap': 8*wave(ms,180)*bump(ms,1100,1250,2200,2400), 'curl': -10*bump(ms,1000,1200,2300,2600), 'tail': 26*bump(ms,400,900,2300,2900)})
def whip(ms, a):  # volte-face en sautillant (le jeu le retourne), et la longue queue balaie à ras du sol
    t0, t1 = a['active'][0]; go, stop = a['spin']['from'], a['spin']['to']; arm = track([(0,0),(go-100,1),(t0-100,0.8),(t1,0),(a['end'],0)], ms); cut = track([(t0-100,0),(t1+100,1),(t1+450,0.9),(a['end'],0)], ms)
    hop = bump(ms, go, go+200, stop-250, stop); low = track([(0,0),(go,0.5),(t0,1),(t1+500,1),(a['end'],0)], ms); look = bump(ms, stop, stop+300, stop+700, a['end']-300)
    return dict(up=1.1*math.sin(math.pi*clamp((ms-go)/(stop-go))), hips=(0, 0, -0.55*low-0.4*arm*(1-hop)), pitch=-6*arm-8*low, twist=14*arm-12*cut, neck_yaw=-30*arm+75*look, head_yaw=40*look, head=10*look, neck=-12*arm, gape=26*arm+10*cut,
        tail=-22*low, tail_yaw=-70*arm+62*cut, open=hop+0.4*cut, flap=26*wave(ms,300)*hop, foot_L=(0.3*low, 0, 0.8*hop), foot_R=(-0.3*low, 0, 0.6*hop))
b.play('fouet', whip)
def beat(ms, a):  # dressé sur ses ergots, il bat frénétiquement de ses petites ailes, puis les claque
    t = a['active'][0][0]; up = track([(0,0),(t*0.55,1),(t-100,1.1),(t+20,-0.3),(t+500,-0.2),(a['end'],0)], ms); u = max(0,up); d = max(0,-up); frantic = bump(ms, 150, 350, t-160, t-60)
    return dict(hips=(0, 0.3*u, 0.5*u-1.6*d), pitch=-24*u+12*d, chest=-10*u+10*d, neck=20*u-30*d, head=-20*u+26*d, gape=44*u+30*d, tail=-12*u+20*d, open=bump(ms,0,300,t+700,a['end']), flap=40*wave(ms,210)*frantic+55*u*(1-frantic)-40*d,
        neck_yaw=10*wave(ms,210)*frantic, foot_L=(0.5*d, 0, 0), foot_R=(-0.5*d, 0, 0))
b.play('battement', beat)
b.rig.show('idle', 0); print('repos : tête', b.rig.where('head'), b.rig.where('head', True))
b.finish(('head','foot_R','wing_L3','tail4','tail6'))
