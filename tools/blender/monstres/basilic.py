# Le Basilic : un lézard cuirassé à six pattes, très bas et très long, couronne d'épines d'os, deux yeux bleu pâle.
# python tools/blender/monstres/basilic.py [sortie.glb]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SKIN, DARK, BELLY = mat('ecaille', (30,128,134)), mat('cuirasse', (18,70,88)), mat('ventre', (164,190,158))
BONE, OLD, EYE = mat('os', (232,220,186)), mat('os_vieux', (182,162,122)), mat('oeil', (130,206,255), 1.6)
PUPIL, TONGUE, MOUTH = mat('pupille', (30,50,90)), mat('langue', (226,90,130), 0.3), mat('gueule', (110,36,60))

BODY = [(0,2.5,1.2), (0,0.9,1.35), (0,-0.7,1.4), (0,-2.1,1.45)]
NECK = [(0,-2.1,1.45), (0,-2.8,1.75), (0,-3.45,2.0)]
TAIL = [(0,2.5,1.2), (0,3.7,1.05), (0,4.9,0.8), (0,6.1,0.6), (0,7.2,0.5), (0,8.2,0.55), (0,9.1,0.75)]
HEAD = at(NECK[-1], 4, 0, 0, 1.3)

follow(['hips','spine','chest'])
flesh('tronc', [[((0,2.6,1.2),(0.75,0.7,0.6)), ((0,1.6,1.3),(1.15,0.8,0.72)), ((0,0.3,1.35),(1.0,0.9,0.66)), ((0,-1.2,1.45),(1.2,0.9,0.76)), ((0,-2.1,1.5),(0.8,0.6,0.62))]], SKIN, 0.1, 1700, BELLY, under=-0.35)
follow(['chest','neck1','neck2'])
flesh('cou', [[((0,-2.0,1.45),(0.78,0.7,0.62)), ((0,-2.8,1.75),(0.55,0.55,0.48)), ((0,-3.4,2.0),(0.55,0.5,0.45))]], SKIN, 0.08, 500, BELLY, under=-0.4)
# --- la cuirasse : deux rangs de plaques sombres, et au milieu les grandes épines (elles cassent)
def back(y): return track([(-2.6,2.05),(-1.2,2.18),(0.3,1.95),(1.6,2.0),(2.6,1.75)], y)
for i in range(9):
    y = -2.2+0.6*i; follow(['chest'] if y < -0.7 else ['spine'] if y < 0.9 else ['hips']); z = back(y); w = track([(-2.2,0.55),(-1.2,0.75),(0.3,0.62),(1.6,0.72),(2.6,0.45)], y)
    for s in (-1,1):
        spike((s*w*0.3,y-0.35,z-0.08), (s*(w+0.55),y+0.4,z-0.42), 0.42, DARK, 5, (0,0,0.3), 4, 0.35, (0,1,0))
    h = track([(-2.2,0.8),(-1.2,1.35),(0.0,0.95),(1.2,1.25),(2.6,0.6)], y)
    layer('epines')
    for s in (-1,1): spike((s*0.24,y,z-0.15), (s*0.55,y+0.55,z+h*(1 if i%2 else 0.7)), 0.24, BONE if i%2 else OLD, 5, (0,-0.2,0.12), 5, 0.6, (0,1,0))
    layer('epines_casse')
    for s in (-1,1): spike((s*0.24,y,z-0.1), (s*0.32,y+0.14,z+0.22+0.1*(i%3)), 0.2, OLD, 5, steps=2)
    layer()
follow(['hips','tail1','tail2','tail3','tail4','tail5','tail6'])
tube('queue', TAIL, [0.68,0.52,0.4,0.3,0.22,0.15,0.07], SKIN, BELLY, 0.46, 0.14, 10, 0.85, DARK)
for i in range(14):
    t = 0.04+0.065*i; p, d, x, z = frame(TAIL, t); r = curve([0.68,0.52,0.4,0.3,0.22,0.15,0.07], t); spike(p+z*r*0.7, p+z*(r+0.55-0.025*i)+d*0.45, 0.16-0.005*i, BONE if i%3 == 0 else DARK, 4, thin=0.45, wide=d)

LEGS = {}
for s, n in ((1,'L'),(-1,'R')):  # six pattes en équerre, coudes hauts
    P = lambda x,y,z: V((s*x,y,z))
    for k, (y, reach, spread) in enumerate(((-1.6,-0.75,2.35), (0.25,0.1,2.55), (2.0,0.55,2.3))):
        q = LEGS[f'leg{k+1}_{n}'] = [P(0.75,y,1.25), P(1.85,y+reach*0.2,1.6), P(2.1,y+reach*0.7,0.5), P(spread,y+reach,0.1)]
        own = 'chest' if y < 0.9 else 'hips'
        follow([own, f'leg{k+1}_{n}1', f'leg{k+1}_{n}2']); flesh('cuisse', [[(q[0],0.45),(q[1],0.26)],[(q[1],0.26),(q[2],0.18)]], SKIN, 0.08, 330)
        spike(q[1], q[1]+V((s*0.35,0.25,0.45)), 0.15, BONE, 4)
        follow([f'leg{k+1}_{n}']); tube('pied', [q[2], q[3]], [0.19,0.23], DARK, BELLY, 0.3, 0.1, 7)
        for a in (-55,0,55):
            o = V((math.sin(math.radians(a))*0.75+s*0.15, -math.cos(math.radians(a))*0.75, 0)); spike(q[3], q[3]+o*0.62+V((0,0,-0.05)), 0.14, DARK, 5, (0,0,0.2)); spike(q[3]+o*0.55+V((0,0,0.03)), q[3]+o*1.05+V((0,0,-0.08)), 0.08, BONE, 4, (0,0,0.1))

follow(['head'])
with place(HEAD):  # tête large et plate, en fer de lance
    flesh('crane', [[((0,0.0,0.05),(0.66,0.55,0.45)), ((0,-0.6,0.08),(0.72,0.5,0.36)), ((0,-1.25,0.0),(0.38,0.45,0.24)), ((0,-1.6,-0.04),(0.24,0.25,0.17))]], SKIN, 0.05, 700, rough=0.01)
    for s in (-1,1):
        flesh('orbite', [[((s*0.5,-0.72,0.27),(0.25,0.3,0.2))]], DARK, 0.05, 90, rough=0)
        ball((s*0.58,-0.82,0.34), 0.23, EYE); spike((s*0.68,-1.0,0.18), (s*0.72,-1.0,0.55), 0.12, PUPIL, 4, thin=0.5, wide=(1,-0.6,0))
        spike((s*0.3,-0.55,0.52), (s*0.95,-0.4,0.55), 0.14, DARK, 5, (0,0,0.14), thin=0.6)
        for k in range(4): y = -0.45-0.32*k; spike((s*(0.55-0.09*k),y,-0.14), (s*(0.62-0.1*k),y-0.05,-0.5), 0.07, BONE, 4)
    spike((0,-1.55,0.05), (0,-1.85,0.42), 0.12, BONE, 5, (0,-0.1,0))
    layer('couronne')
    for k, (a, h) in enumerate(((-105,0.9), (-70,1.35), (-34,1.6), (0,1.9), (34,1.6), (70,1.35), (105,0.9))):
        o = V((math.sin(math.radians(a)), 0, math.cos(math.radians(a)))); base = V((o.x*0.45, 0.1, 0.1+o.z*0.3))
        spike(base, base+o*h*0.8+V((0,h*0.62,0)), 0.19, BONE, 6, o*0.15+V((0,-0.2,0)), 6, 0.7)
        spike(base+V((0,-0.12,0)), base+o*h*0.42+V((0,0.15,0)), 0.14, OLD, 5)
    layer('couronne_casse')
    for a in (-90,-45,0,45,90):
        o = V((math.sin(math.radians(a)), 0, math.cos(math.radians(a)))); base = V((o.x*0.45, 0.1, 0.1+o.z*0.3)); spike(base, base+o*0.35+V((0,0.2,0)), 0.18, OLD, 6, steps=2)
    layer()
    follow(['jaw'])
    flesh('mandibule', [[((0,-0.1,-0.3),(0.52,0.45,0.2)), ((0,-0.8,-0.33),(0.42,0.45,0.16)), ((0,-1.45,-0.27),(0.18,0.25,0.11))]], BELLY, 0.05, 260, rough=0.01)
    spike((0,-0.3,-0.16), (0,-1.35,-0.17), 0.24, MOUTH, 5, thin=0.35, wide=(1,0,0))
    for s in (-1,1):
        for k in range(3): y = -0.65-0.3*k; spike((s*(0.36-0.07*k),y,-0.25), (s*(0.42-0.08*k),y-0.03,0.05), 0.06, BONE, 4)

# --- la langue fourchue, qui ondule toute seule
CH = {'langue': [tuple(HEAD@V(p)) for p in ((0,-1.45,-0.14), (0,-1.95,-0.24), (0,-2.4,-0.2))]}
follow(['langue_1','langue_2']); tube('langue', CH['langue'], [0.1,0.08,0.05], TONGUE, TONGUE, 0.25, 0.03, 6, 0.45)
for s in (-1,1): follow(['langue_2']); spike(CH['langue'][-1], V(CH['langue'][-1])+V((s*0.28,-0.42,0.04)), 0.07, TONGUE, 4, thin=0.5)

b = Beast('basilic', BODY, NECK, (HEAD@V((0,0,0)), HEAD@V((0,-1.65,0))), (HEAD@V((0,-0.1,-0.25)), HEAD@V((0,-1.45,-0.3))), TAIL, LEGS, chains=CH, hang={'langue': 'jaw'}, low=0.8, walk_ms=1100, lift=0.6, topple=12,
    gait={f'leg{i+1}_{n}': 0.5*((i + (n == 'R')) % 2) for i in range(3) for n in 'LR'})
def slither(ms, period, k=1.0):  # il marche en ondulant : la croupe d'un côté, l'épaule de l'autre
    s = wave(ms, period); c = wave(ms, period, 0.25)
    return {'yaw': 9*k*s, 'side': 0.22*k*c, 'neck_yaw': -12*k*s, 'head_yaw': 6*k*s, 'tail_yaw': -40*k*c, 'whip': 9*k*wave(ms, period, 0.5)}
b.basics(idle=lambda ms: {'neck_yaw': 16*wave(ms,3000), 'head_roll': 7*wave(ms,3000,0.3), 'neck': 6*wave(ms,1500,0.2), 'tail_yaw': 14*wave(ms,3000,0.4), 'sway': 4+22*bump(ms,1800,1950,2300,2500)},
    walk=lambda ms: add(slither(ms, 1100), {'sway': 8}), slump={'tail': 14, 'neck': 30, 'head': -6}, dead={'neck': 6, 'roll': 12})

def lurch(ms, a):  # le cou se replie en S, tout le poids recule ; puis la tête part droit devant, au ras du sol
    t, e = a['active'][0]; end = a['end']; coil = track([(60,0),(t-280,1),(t-90,1.08),(t,0)], ms); go = track([(t-90,0),(t+10,1),(e+320,0.95),(end,0)], ms); chew = wave(ms,240)*bump(ms, e+120, e+220, e+500, e+650)
    return add(dict(hips=(0,0.55*coil-1.35*go,-0.2*coil-0.35*go), pitch=-7*coil+5*go, chest=-6*coil+6*go, neck=20*coil-20*go, curl=30*coil-6*go, head=-6*coil+8*go, head_roll=8*coil+4*chew, gape=track([(0,4),(t-330,8),(t-110,50),(t-10,52),(e,5),(end,4)], ms)+3*chew, tail=12*coil-4*go, tail_yaw=26*coil-16*go, sway=6*go), b.keep(1.1*go))
b.play('croc', lurch)
def scythe(ms, beats, end, shiver=0.0, hold=None):
    """La tête part très loin sur un côté (s : 1 = sa gauche), puis fauche de travers en claquant ; elle peut recommencer de l'autre. hold : elle reste armée de… à…"""
    arm = track([(0,0)]+[k for i, (t, e, s) in enumerate(beats) for k in (((hold[0] if hold else t-330), s), (t-60, 1.08*s), (t+20, 0))]+[(end,0)], ms)
    t, e, s = beats[-1]; cuts = [(0,0)]
    for t, e, s in beats: cuts += [(t-60, cuts[-1][1]*(0 if len(cuts) > 1 else 1)), (t+60,-0.5*s), (e,-s), (e+200,-0.95*s)]
    cut = track(cuts+[(beats[-1][1]+350,-0.95*beats[-1][2]),(end,0)], ms); go = max(bump(ms, t-100, t+30, e+200, e+700) for t, e, s in beats); up = abs(arm)
    mouth = [(0,4)]
    for t, e, s in beats: mouth += [(max(mouth[-1][0]+20, (hold[0] if hold else t-500)), 6), (max(mouth[-1][0]+60, t-200), 52), (t,54), (e,4)]
    return add(dict(hips=(-0.3*arm-0.3*cut, 0.3*up-1.2*go, 0.25*up-0.25*go), pitch=-5*up+3*go, twist=26*arm+34*cut, neck_yaw=82*arm+70*cut, head_yaw=30*arm+36*cut, head_roll=-22*arm-28*cut+5*shiver, neck=12*up-16*go+3*shiver, head=-8*up+6*go,
        gape=track(mouth+[(end,4)], ms)+(9+4*shiver)*bool(shiver), tail_yaw=50*arm+55*cut, tail=8*up, sway=6*go), b.keep(0.9*go))
b.play('happe', lambda ms, a: scythe(ms, [(*a['active'][0], 1)], a['end']))
b.play('double', lambda ms, a: scythe(ms, [(*a['active'][0], 1), (*a['active'][1], -1)], a['end']))
def held(ms, a):  # le même départ ; il reste tordu et siffle, la tête tremble, puis elle fauche
    t, e = a['active'][0]; on = bump(ms, 900, 1000, t-160, t-70)
    return scythe(ms, [(t, e, 1)], a['end'], shiver=wave(ms, 130)*on, hold=(670, t))
b.play('retenue', held)
def stamp(ms, a):  # il se soulève sur ses six pattes, puis les abat toutes, bien écartées
    t = a['active'][0][0]; end = a['end']; up = track([(100,0),(t-260,1),(t-90,1.1),(t,0)], ms); down = track([(t-60,0),(t+20,1),(t+380,0.8),(end,0)], ms); legs = {}
    for i in (1,2,3):
        for n, sn in (('L',1),('R',-1)): beat = max(0, wave(ms, 260, 0.17*i + (0.5 if n == 'R' else 0)))*bump(ms, 80, 200, t-420, t-280); legs[f'leg{i}_{n}'] = (sn*(0.3*up+0.55*down), 0, 1.0*up+0.3*beat)
    return add(dict(hips=(0,0,0.45*up-0.45*down), chest=-5*up+4*down, neck=14*up-14*down, head=-6*up+6*down, gape=10*up+26*down, tail=22*up-6*down, whip=8*wave(ms,200)*up, sway=14*up), legs)
b.play('pietine', stamp)
b.sweep_tail('fouet', first=1, coil=85, lash=95, low=16, extra=lambda ms, a: {'gape': 14*bump(ms, 150, 500, 900, 1200)})
def about(ms, a):  # il se redresse et piétine sur place, d'un bloc : le jeu le tourne vers sa cible
    k = bump(ms, 60, 220, 880, 1080); legs = {}
    for i in (1,2,3):
        for n, sn in (('L',1),('R',-1)): legs[f'leg{i}_{n}'] = (sn*0.15*k, 0.35*wave(ms, 270, 0.5*((i+(n=='R'))%2))*k, 0.65*max(0, wave(ms, 270, 0.25+0.5*((i+(n=='R'))%2)))*k)
    return add(dict(hips=(0,0,0.22*k), chest=-8*k, neck=16*k, head=-4*k, gape=16*k, head_yaw=6*wave(ms,270)*k, tail=14*k, whip=10*wave(ms,540)*k, sway=10*k), legs)
b.play('volte', about)
def stare(ms, a):  # il se dresse sur les pattes arrière, tout se fige et se tend ; puis la tête se jette en avant, gueule grande ouverte
    t = a['gaze']['at']; end = a['end']; up = track([(0,0),(t*0.45,1),(t+350,1),(end-500,0),(end,0)], ms); tense = track([(t*0.45,0),(t-120,1),(t-20,0)], ms); out = track([(t-90,0),(t+20,1),(t+420,0.85),(end-500,0),(end,0)], ms); tremble = wave(ms, 85)*tense
    legs = {f'leg1_{n}': (0.45*up*sn, 0.35*up-0.5*out, 0.5*up-0.3*out) for n, sn in (('L',1),('R',-1))}
    return add(dict(pitch=-20*up+7*out, hips=(0, 0.45*up-0.5*out, 0.7*up-0.15*out), chest=-8*up+4*out, neck=26*up-22*out, curl=16*tense, head=2*up+2*out, head_roll=2.5*tremble, neck_yaw=1.5*tremble, gape=track([(0,4),(t*0.5,3),(t-80,2),(t+20,48),(t+400,36),(end-600,4),(end,4)], ms), tail=-6*up+10*out, tail_yaw=8*wave(ms,900)*up, whip=5*tremble, sway=16*tense), legs)
b.play('regard', stare)
def barrel(ms, a):  # il se ramasse, puis roule sur lui-même comme un crocodile, pattes écartées
    t, e = a['active'][0]; end = a['end']; coil = bump(ms, 100, t-500, t-330, t-150); k = clamp((ms-(t-300))/(e+250-(t-300))); k = k*k*(3-2*k); turn = 360*k; th = math.radians(turn); h = 1.35; run = math.sin(math.pi*k)
    return dict(bank=turn if k < 1 else 0, side=-h*math.sin(th), up=h*(1-math.cos(th))+0.5*run, hips=(0,0,-0.3*coil), roll=-24*coil, twist=14*coil, neck_yaw=-30*coil+20*run, neck=-10*coil+14*run, gape=30*run+10*coil,
        tail=8*run, tail_yaw=34*coil-60*run, whip=16*run, **{f'leg{i}_{n}': ((0.45*coil+0.55*run)*sn, 0, 0.35*run) for i in (1,2,3) for n, sn in (('L',1),('R',-1))})
b.play('tonneau', barrel)
b.spit('crachat', back=34, throw=30, gape=56, extra=lambda ms, a: {'tail': 26*bump(ms,200,700,2100,2800), 'tail_yaw': 20*wave(ms,500)*bump(ms,200,700,2100,2800), 'hips': (0,0,-0.3*bump(ms,200,800,1900,2500)),
    'leg1_L': (0.5*bump(ms,200,700,2100,2700),0,0), 'leg1_R': (-0.5*bump(ms,200,700,2100,2700),0,0)})
def rush(ms, a):  # il part en serpentant de tout le corps, ventre au ras du sol
    r = a['rush']; t0, t1 = r['from'], r['to']; end = a['end']; run = bump(ms, t0-80, t0+120, t1, t1+200); coil = bump(ms, 150, t0*0.6, t0-120, t0+30); skid = bump(ms, t1, t1+160, t1+r['skid'], t1+r['skid']+350)
    s = wave(ms-t0, 560); c = wave(ms-t0, 560, 0.25); p = {}
    for i in (1,2,3):
        for n, sn in (('L',1),('R',-1)):
            q = 2*math.pi*((ms-t0)/280*0.5 + 0.5*((i-1 + (n == 'R')) % 2))
            p[f'leg{i}_{n}'] = (sn*0.35*skid, 0.8*math.cos(q)*run-0.5*skid, 0.7*max(0, math.sin(q))*run)
    return add(dict(yaw=20*s*run+26*coil, side=0.6*c*run, twist=-12*s*run-30*coil, neck_yaw=-30*s*run-20*coil, head_yaw=10*s*run, neck=-14*run+10*coil, head=6*run, hips=(0, 0.6*coil+0.3*skid, -0.25*run-0.35*coil),
        gape=30*run+10*skid, tail_yaw=-85*c*run+70*coil, whip=26*wave(ms-t0,560,0.5)*run, sway=10*run), p)
b.play('ondulation', rush)
def dazed(ms, a):  # la tête dans le bloc : elle rebondit, puis il s'affale, pattes écartées, et dodeline
    end = a['end']; hit = bump(ms, -1, 60, 140, 420); down = track([(120,0),(430,1),(end-650,1),(end-150,0),(end,0)], ms); shake = wave(ms,150)*bump(ms, end-560, end-440, end-240, end-120); s = wave(ms, 1100)*down
    legs = {f'leg{i}_{n}': (sn*0.6*down, 0.3*down*(i-2), 0) for i in (1,2,3) for n, sn in (('L',1),('R',-1))}
    return add(dict(hips=(0, 0.9*hit+0.2*down, 0.25*hit-0.6*down), pitch=-14*hit+3*down, chest=-12*hit+4*down, neck=40*hit-26*down+4*s, head=-22*hit+6*down, head_roll=20*hit+16*s, neck_yaw=22*s+26*shake, gape=44*hit+16*down+4*wave(ms,370)*down, tail=26*hit-10*down, tail_yaw=20*s, roll=5*s+4*shake, sway=18*down), legs)
b.play('sonne', dazed)
def quake(ms, a):  # il se dresse et abat ses pattes avant, une fois par vague ; à la fin il est vidé
    end = a['end']; vs = [v['at'] for v in a['shoots']['volleys']]; ups = [(0,0)]; downs = [(0,0)]
    for i, t in enumerate(vs): ups += [(t-(330 if i == 0 else 400),1), (t-120,1.08), (t,0)]; downs += [(t-60,0), (t+20,1), (t+(180 if i < len(vs)-1 else 500),0.7)]
    up = track(ups, ms); down = track(downs+[(end-900,0.35),(end,0)], ms); pant = wave(ms,520)*bump(ms, vs[-1]+500, vs[-1]+750, end-450, end-100)
    legs = add({f'leg1_{n}': (0.4*(up+down)*sn, 0.5*up-0.25*down, 1.5*up) for n, sn in (('L',1),('R',-1))}, {f'leg2_{n}': (0.25*down*sn, 0, 0.35*up) for n, sn in (('L',1),('R',-1))})
    return add(dict(pitch=-21*up+7*down, hips=(0, 0.45*up-0.2*down, 0.8*up-0.4*down), chest=-9*up+5*down+2*pant, neck=22*up-20*down, head=-16*up+12*down+3*pant, gape=44*up+18*down+5*pant, tail=-8*up+20*down, whip=6*down, sway=12*up), legs)
b.play('avalanche', quake)
b.finish(('head','tail3','tail6','leg2_L'))
