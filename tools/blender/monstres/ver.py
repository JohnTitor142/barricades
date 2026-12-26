# Le Ver des sables : un colosse annelé sans pattes, ocre et bordeaux, l'avant dressé, une gueule ronde à trois mâchoires pleines de dents.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from bete import *

SAND, PALE, WINE = mat('anneau', (214,156,70)), mat('ventre', (240,204,134)), mat('bordeaux', (136,30,50))
MAW, TOOTH, THROAT, ROCK, ROCK2 = mat('gueule', (84,12,28)), mat('dent', (246,238,208)), mat('gorge', (255,116,40), 3.5), mat('pierre', (140,122,104)), mat('pierre_claire', (184,164,134))

BODY = [(0,1.5,0.85), (0,0.35,1.05), (0,-0.35,1.95), (0,-0.75,3.0)]
NECK = [(0,-0.75,3.0), (0,-1.35,3.7), (0,-2.2,3.65)]
TAIL = [(0,1.5,0.85), (0.55,2.8,0.78), (0.55,4.25,0.68), (-0.25,5.45,0.58), (-0.6,6.7,0.5), (-0.2,7.9,0.46)]

def rings(path, radii, step=0.52, t0=0.0, t1=1.0, spikes=True):
    """Des anneaux emboîtés : un segment ocre, un joint bordeaux, et une crête de chaque côté du dos."""
    n = max(1, round(length(path)*(t1-t0)/step))
    for i in range(n):
        a, b = t0+(t1-t0)*i/n, t0+(t1-t0)*(i+1)/n
        p, q = curve(path, a), curve(path, b); r, s = curve(radii, a), curve(radii, b); m = p.lerp(q, 0.72)
        tube('seg', [p, m], [r*0.94, r*1.08], SAND, PALE, 2.0, 0.02, 14, 0.94)
        tube('joint', [m, q+(q-p)*0.12], [r*0.98, s*0.86], WINE, WINE, 2.0, 0.0, 14, 0.94)
        if spikes:
            _, d, x, z = frame(path, (a+b)/2)
            for side in (-1,1): o = x*side*0.62+z*0.8; spike(m-d*0.1+o*r*0.9, m-d*0.55+o*(r+0.38*r+0.1), 0.17*r, WINE, 5, o*0.1, 4)

follow(['hips','spine','chest']); rings([BODY[0], BODY[1], BODY[2], BODY[3]], [0.92,0.98,0.98,0.9])
follow(['chest','neck1','neck2']); rings(NECK, [0.9,0.84,0.82], 0.45)
follow(['hips','tail1','tail2','tail3']); rings([TAIL[0], TAIL[1], TAIL[2], TAIL[3]], [0.92,0.84,0.72,0.6])
follow(['tail3','tail4']); rings(TAIL[2:5], [0.66,0.55,0.45], 0.45, 0.45)
# --- le dard de pierre
tip = V(TAIL[4]); end = V(TAIL[5])
layer('queue'); follow(['tail5'])
flesh('massue', [[(tip+V((0,0.15,0)),0.4), (tip+V((0,0.75,0)),0.62), (end+V((0,0.25,0)),0.34)]], ROCK, 0.09, 420, rough=0.09)
spike(end+V((0,0.1,0)), end+V((0,1.7,0.25)), 0.34, ROCK2, 6, (0,0,0.15))
for k in range(5): a = k*1.256; o = V((math.sin(a),0,math.cos(a))); spike(tip+V((0,0.75,0))+o*0.4, tip+V((0,1.1,0))+o*1.1, 0.22, ROCK2, 5)
layer('queue_casse'); follow(['tail5']); spike(tip+V((0,-0.1,0)), tip+V((0,0.55,0.05)), 0.44, ROCK, 6, steps=2); ball(tip+V((0,0.12,0)), 0.34, MAW)
layer()

# --- la tête : un bourrelet, deux couronnes de dents, la gorge qui rougeoie, trois mâchoires
H = at((0,-2.2,3.65), 42, 0, 0, 1.12)
ring = lambda a, r, y: V((math.sin(a)*r, y, math.cos(a)*r))
def circle(name, r, y, thick, m, sides=18):
    for i in range(sides): tube(name, [ring(2*math.pi*i/sides, r, y), ring(2*math.pi*(i+1)/sides, r, y)], [thick, thick], m, m, 2.0, 0, 7)
follow(['head'])
with place(H):
    tube('crane', [(0,0.25,0), (0,-0.35,0), (0,-0.85,0)], [0.82,1.1,0.98], SAND, PALE, 0.45, 0.07, 16)
    circle('levre', 0.9, -0.9, 0.2, WINE)
    flesh('palais', [[((0,-0.84,0),(0.76,0.1,0.76))]], MAW, 0.06, 200, rough=0)
    ball((0,-0.8,0), 0.3, THROAT)
    for k in range(14): a = 2*math.pi*k/14; spike(ring(a,0.74,-0.92), ring(a,0.45,-1.28), 0.11, TOOTH, 5)
    for k in range(10): a = 2*math.pi*(k+0.5)/10; spike(ring(a,0.45,-0.9), ring(a,0.27,-1.08), 0.07, TOOTH, 4)
    for k in range(9): a = 2*math.pi*k/9; spike(ring(a,0.9,-0.25), ring(a,1.38,0.45), 0.19, WINE, 5, ring(a,0.1,0))
def petal(a, broken):
    """Une mâchoire : un grand croc courbe qui se referme sur la gueule, garni de dents."""
    o = ring(a, 1, 0); side = V((math.cos(a),0,-math.sin(a))); base = o*0.82+V((0,-0.85,0))
    if broken: spike(base, base+o*0.15+V((0,-0.6,0)), 0.42, SAND, 6, o*0.05, 3, 0.45, side); return
    end = o*1.3+V((0,-2.3,0)); bend = o*0.65
    spike(base-o*0.05, end, 0.66, SAND, 8, bend, 8, 0.45, side); spike(base+o*0.17, end+V((0,0.02,0))+o*0.03, 0.34, WINE, 6, bend*1.12, 8, 0.45, side)
    spike(end+V((0,0.3,0))+o*0.1, end+V((0,-0.32,0))-o*0.14, 0.13, TOOTH, 5)
    for k in range(4):
        u = 0.2+0.17*k; p = base.lerp(end, u)+bend*2*u*(1-u)-o*0.18
        for w in (-1,1): spike(p+side*w*0.22*(1-u), p+side*w*0.16*(1-u)-o*0.36+V((0,-0.12,0)), 0.09, TOOTH, 4)
ANGLES = {'jaw': math.pi, 'mach_L': math.pi/3, 'mach_R': -math.pi/3}
for name, a in ANGLES.items():
    follow(['jaw' if name == 'jaw' else f'{name}_1'])
    for lay, broken in (('machoires', False), ('machoires_casse', True)):
        layer(lay)
        with place(H): petal(a, broken)
    layer()
jaws = {n: [tuple(H@(ring(a,0.82,-0.85))), tuple(H@(ring(a,1.3,-2.2)))] for n, a in ANGLES.items() if n != 'jaw'}

b = Beast('ver', BODY, NECK, (H@V((0,0,0)), H@V((0,-1.6,0))), (H@V((0,-0.85,-0.85)), H@V((0,-2.2,-1.3))), TAIL, {}, chains=jaws, hang={n: 'head' for n in jaws}, low=0.75, walk_ms=1600, topple=22)
raw = b.pose
def pose(ms=0.0, **p):  # les deux mâchoires du haut s'ouvrent avec celle du bas
    g = p.get('gape', 0.0); p['chains'] = {'mach_L': (-0.5*g, 0.87*g, 0), 'mach_R': (-0.5*g, -0.87*g, 0)}; p.setdefault('sway', 1.0); raw(ms, **p)
b.pose = pose
crawl = lambda ms, T, k: {'wave': (k, 2*math.pi*ms/T), 'heave': (0.25*k, 4*math.pi*ms/T)}
b.basics(idle=lambda ms: add(crawl(ms, 3000, 4), {'neck_yaw': 14*wave(ms,3000), 'up': 0.07*wave(ms,1500), 'gape': 5+6*wave(ms,1500,0.25), 'head_roll': 8*wave(ms,3000,0.3)}),
    walk=lambda ms: add(crawl(ms, b.walk_ms, 15), {'side': 0.35*wave(ms,1600), 'yaw': 7*wave(ms,1600,0.2), 'neck_yaw': -10*wave(ms,1600,0.3), 'chest': 7*wave(ms,800), 'forth': 0.18*wave(ms,800,0.2)}),
    slump={'pitch': 6, 'chest': 12, 'neck': -16, 'head': 14, 'gape': 20, 'head_roll': 20, 'tail': -16, 'wave': (7, 1.2)}, dead={'head_roll': 30, 'gape': 30, 'wave': (13, 2.4), 'neck': -8, 'chest': 8, 'tail': -34})

def morsure(ms, a):  # la tête recule en S, les trois mâchoires s'écartent, et elle claque droit devant
    t, e = a['active'][0]; back = bump(ms, 150, t-350, t-130, t-20); hit = track([(t-110,0),(t,1),(e+450,1),(a['end'],0)], ms)
    return dict(hips=(0, 0.6*back-1.9*hit, -0.15*back-0.15*hit), pitch=-10*back+10*hit, chest=-22*back+17*hit, neck=30*back-18*hit, head=-8*back+4*hit, gape=track([(0,5),(t-420,8),(t-200,50),(t-60,52),(e,-24),(e+500,-20),(a['end'],5)], ms), whip=6*back, wave=(8*(back+hit), ms/90))
b.play('morsure', morsure)
def abat(ms, a):  # il se dresse de toute sa hauteur, tangue, et s'abat à plat devant lui
    t, e = a['active'][0]; up = track([(150,0),(t-550,1),(t-230,1.06),(t,0)], ms) if ms < t else 0; hit = track([(t-200,0),(t,1),(e+900,1),(a['end'],0)], ms); jolt = bump(ms, t, t+70, t+90, t+350); sway_ = wave(ms,420)*bump(ms, t-700, t-500, t-300, t-180)
    return dict(pitch=-36*up+9*hit-4*jolt, hips=(0, 0.5*up-1.7*hit, 0.7*up-0.2*hit), chest=-28*up+22*hit, neck=22*up-22*hit+6*jolt, head=-14*up+4*hit, neck_yaw=8*sway_, head_roll=12*sway_, gape=30*up+4*hit+14*jolt, tails=[-30*up, 6*up], up=0.1*jolt, wave=(5*hit, 2.0))
b.play('abat', abat)
def plongee(ms, a):  # il pique du nez dans le sable, file dessous, jaillit à la verticale et retombe
    t0, t1 = a['flight']['from'], a['flight']['to']; end = a['end']
    dive = track([(t0*0.3,0),(t0,1)], ms); under = dive*(1-track([(t1-130,0),(t1+60,1)], ms)); nose = dive*(1-track([(t0,0),(t0+300,1)], ms)); rise = bump(ms, t1-200, t1+60, t1+260, t1+750); flop = bump(ms, t1+600, t1+780, t1+850, t1+1100)
    return dict(up=-6.6*under+1.3*rise, tilt=42*nose-56*rise, neck=-30*nose+14*rise, chest=14*nose-8*rise, head=10*nose-10*rise, gape=60*rise+6, root=14*wave(ms,200)*bump(ms,t0*0.2,t0*0.4,t0*0.6,t0*0.8), hips=(0,0,0.15*flop), wave=(10*(dive-rise), ms/80))
b.play('plongee', plongee)
def rochers(ms, a):  # il aspire la gueule grande ouverte, gonfle, puis crache la pierre par salves
    vs = [v['at'] for v in a['shoots']['volleys']]; suck = bump(ms, 120, 450, vs[0]-260, vs[0]-120); ready = bump(ms, 150, 600, vs[-1]+200, a['end'])
    shot = sum(bump(ms, t-70, t, t+60, t+320) for t in vs); coil = sum(bump(ms, t-380, t-130, t-80, t) for t in vs[1:])
    return dict(pitch=-7*ready+6*shot, hips=(0, 0.3*suck+0.4*coil-0.55*shot, -0.12*suck), chest=-12*suck-9*coil+11*shot, neck=8*suck+14*coil-13*shot, head=2*suck+10*shot, gape=50*suck+38*(ready-suck)*(shot+0.25), neck_yaw=4*wave(ms,120)*suck, head_roll=6*wave(ms,160)*suck, wave=(7*suck, ms/70))
b.play('rochers', rochers)
def queue(ms, a):  # il enroule la queue d'un côté, dard levé, puis la fauche tout autour de lui
    t, e = a['active'][0]; end = a['end']; arm = track([(0,0),(t-420,1),(t-60,1.08),(e,0)], ms) if ms < e else 0
    cut = track([(t-60,0),(e+40,1),(e+650,1),(end,0)], ms)
    return dict(root=28*arm-150*cut, tail_yaw=62*arm-85*cut, tails=[0, 0, 5*arm, 7*arm, 9*arm], neck_yaw=30*arm+18*cut, hips=(0,0,-0.1*arm), chest=8*arm, gape=10*arm+30*cut, head_roll=-14*arm+10*cut)
b.play('queue', queue)
b.finish(('head','tail3','tail5'))
