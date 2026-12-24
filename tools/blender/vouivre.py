# La Vouivre de cendre, silhouette fixe (ni squelette ni animation pour l'instant).
# Usage : python tools/blender/vouivre.py sortie.glb [marche|ailes|queue]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
pose = sys.argv[2] if len(sys.argv) > 2 else 'marche'

SKIN, DARK, BELLY = mat('peau', (104,104,120)), mat('dos', (62,60,74)), mat('ventre', (186,160,128))
WING, HORN, EMBER, MOUTH = mat('membrane', (158,58,40)), mat('corne', (228,210,170)), mat('braise', (255,140,40), 4), mat('gueule', (120,26,24))

# --- tronc : poitrail profond, taille fine, hanches puissantes
flesh('tronc', [
    [((0,1.9,2.75),(0.72,0.8,0.7)), ((0,0.9,2.85),(0.85,0.9,0.85)), ((0,-0.3,3.1),(1.05,1,1.2)), ((0,-1.3,3.35),(0.95,0.9,1.1)), ((0,-2.0,3.75),(0.65,0.6,0.7))],
    [((0.75,-0.9,3.9),(0.6,0.8,0.55))], [((-0.75,-0.9,3.9),(0.6,0.8,0.55))], [((0,-1.6,2.75),(0.5,0.6,0.6))]], SKIN, 0.11, 2600, BELLY)

# --- cou en S et queue, plus de la moitié de la longueur
low = pose == 'queue'
NECK = [(0,-1.5,3.6), (0,-2.4,4.3), (0,-3.0,5.2), (0,-3.7,5.75), (0,-4.4,5.7)] if not low else [(0,-1.5,3.6), (0.2,-2.5,3.9), (0.7,-3.4,3.7), (1.1,-4.2,3.4), (1.3,-4.8,3.3)]
tube('cou', NECK, [0.82, 0.66, 0.54, 0.5, 0.48], SKIN, BELLY, 0.36, 0.1, dark=DARK)
TAIL = {'marche': [(0,1.6,2.8), (0,2.9,2.5), (0.4,4.6,1.8), (1.4,6.4,1.25), (1.9,8.3,1.2), (1.2,10.2,1.9)],
        'ailes': [(0,1.6,2.8), (0,2.9,2.4), (-0.4,4.6,1.55), (-1.5,6.2,1.2), (-3.4,7.3,1.5), (-5.2,7.6,2.8)],
        'queue': [(0,1.6,2.8), (-0.4,2.9,2.4), (-1.9,4.2,1.6), (-4.2,4.5,1.2), (-6.4,3.4,1.15), (-7.9,1.5,1.3)]}[pose]
FAT = [0.92, 0.84, 0.72, 0.58, 0.46, 0.32]
tube('queue', TAIL, FAT, SKIN, BELLY, 0.42, 0.12, dark=DARK)
# hallebarde au bout de la queue : des lames des deux côtés, c'est elle qui fauche
for s in (-1, 1):
    for t, l, r in ((1.0,2.5,0.56), (0.92,1.75,0.42), (0.84,1.15,0.32)):
        p, d, x, z = frame(TAIL, t-0.005); spike(p, p + x*s*l*0.85 + d*l*0.75, r, HORN, 6, d*-0.3 + x*s*0.3, 6, 0.3, d)
p, d, x, z = frame(TAIL, 0.99); spike(p, p+d*2.1, 0.36, HORN, 6, thin=0.5, wide=x)

# --- crête : grandes plaques du cou au bout de la queue
def crest(pts, radii, n, size, t0=0.0, t1=1.0):
    for i in range(n):
        t = t0 + (t1-t0)*(i+0.5)/n; p, d, x, z = frame(pts, t); h = curve(size, t); r = curve(radii, t)
        back = d if pts is TAIL or pts is BACK else -d
        spike(p + z*r*0.8, p + z*(r+h) + back*h*0.75, h*0.5, DARK, 6, back*-0.12*h, 4, 0.35, d)
BACK = [(0,-1.5,4.25), (0,-0.6,4.35), (0,0.6,3.8), (0,1.7,3.45)]
crest(NECK, [0.7, 0.55, 0.5, 0.48], 6, [0.8, 0.6, 0.45, 0.35], 0.12, 0.92)
crest(BACK, [0.05, 0.05], 4, [0.95, 1.05, 0.95, 0.8]); crest(TAIL, FAT, 11, [0.9, 0.8, 0.65, 0.5, 0.35], 0.06, 0.84)

# --- pattes arrière puissantes, sur les doigts
for s in (-1, 1):
    flesh('cuisse', [[((s*0.7,1.35,2.85),(0.6,0.9,0.85)), ((s*1.2,0.85,2.15),(0.55,0.72,0.75)), ((s*1.4,0.35,1.55),0.42)],
        [((s*1.4,0.35,1.55),0.42), ((s*1.45,1.1,1.15),(0.32,0.42,0.36)), ((s*1.45,1.75,0.85),0.24)],
        [((s*1.45,1.75,0.85),0.24), ((s*1.45,1.35,0.4),0.21), ((s*1.45,0.95,0.22),(0.34,0.36,0.2))]], SKIN, 0.09, 1300)
    for dx in (-0.36, 0, 0.36):
        flesh('doigt', [[((s*1.45+dx*0.5,0.9,0.2),0.18), ((s*1.45+dx,0.35,0.15),0.13)]], SKIN, 0.07, 90, rough=0)
        spike((s*1.45+dx,0.4,0.18), (s*1.45+dx*1.3,-0.3,0.02), 0.14, HORN, bend=(0,0,0.18))
    spike((s*1.4,0.1,1.6), (s*1.6,-0.65,2.0), 0.2, DARK); spike((s*1.45,1.85,0.85), (s*1.5,2.5,1.1), 0.15, HORN)

# --- ailes : bras, poignet griffu, quatre doigts et leurs membranes
for s in (-1, 1):
    P = lambda x, y, z: V((s*x, y, z))
    shoulder = P(0.85,-1.0,4.0)
    if pose == 'ailes':
        elbow, wrist = P(2.6,-0.2,5.3), P(4.4,-1.1,6.9)
        tips = [P(8.2,-0.6,10.6), P(9.9,0.3,7.2), P(8.3,1.0,3.9), P(5.2,1.6,2.0)]; arch = V((s*0.5,-0.3,0.8)); flank = [elbow, P(1.7,0.9,4.2), P(0.75,2.3,3.1)]
    else:  # repliées : il marche sur ses poignets, les doigts pointent vers l'arrière
        elbow, wrist = P(2.6,0.1,4.7), P(3.0,-1.75,0.7)
        tips = [P(3.7,4.6,4.9), P(3.4,4.3,3.9), P(3.0,3.8,3.0), P(2.4,3.2,2.4)]; arch = V((s*0.75,0.1,1.1)); flank = [elbow, P(1.7,0.9,4.0), P(0.8,2.2,3.0)]
    flesh('bras', [[(shoulder,0.55), (shoulder.lerp(elbow,0.5)+V((0,0,0.1)),0.42), (elbow,0.3)], [(elbow,0.32), (elbow.lerp(wrist,0.4),(0.32,0.36,0.32)), (wrist,0.24)]], SKIN, 0.09, 900)
    fingers = []
    for i, tip in enumerate(tips):
        mid = wrist.lerp(tip, 0.45) + arch*(1-0.15*i); f = [wrist, mid, tip]; fingers.append(f)
        flesh('os', [[(wrist,0.17), (mid,0.12), (tip,0.07)]], DARK, 0.06, 260, rough=0); 
        spike(curve(f,0.97), tip+(tip-mid).normalized()*0.45, 0.09, HORN)
    for a, b in zip(fingers, fingers[1:]): web(a, b, WING, 0.22 if pose == 'ailes' else 0.12, V((0,0.45,-0.1)) if pose == 'ailes' else V((s*-0.25,0,0)))
    web(fingers[-1], [wrist.lerp(elbow,0.02)] + flank, WING, 0.18, (0,0,-0.15))
    web([shoulder, shoulder.lerp(elbow,0.6), elbow], [shoulder, shoulder.lerp(wrist,0.5)+V((0,-0.15,0)), wrist], WING, 0.0, (0,0,0))
    spike(elbow, elbow+P(0.35,0.75,0.55), 0.2, DARK)
    for dx, dy in ((-0.3,-0.75), (0.1,-0.95), (0.5,-0.7)):  # griffes du poignet : le sol en marche, l'air ailes ouvertes
        d = V((s*dx,dy,-0.65 if pose != 'ailes' else 0.35)); spike(wrist, wrist+d*1.05, 0.17, HORN, bend=(0,-0.1,0.25))

# --- tête : longue gueule, mâchoire ouverte, couronne de cornes (repère local : cou en 0, museau vers -Y)
gape = {'marche': 16, 'ailes': 34, 'queue': 12}[pose]
with place(at(NECK[-1], {'marche': 12, 'ailes': -4, 'queue': 6}[pose], 0 if not low else 14, 0, 1.18)):
    flesh('crane', [[((0,0.1,0.05),(0.52,0.5,0.46)), ((0,-0.55,0.12),(0.56,0.5,0.42)), ((0,-1.15,0.02),(0.4,0.45,0.29)), ((0,-1.8,-0.05),(0.31,0.35,0.21)), ((0,-2.05,-0.03),(0.3,0.24,0.23))],
        [((0.4,-0.35,-0.12),(0.24,0.4,0.3))], [((-0.4,-0.35,-0.12),(0.24,0.4,0.3))]], SKIN, 0.055, 1300, rough=0.01)
    with place(at((0,-0.25,-0.3), gape)):
        flesh('machoire', [[((0,0.05,0),(0.42,0.32,0.22)), ((0,-0.8,-0.05),(0.35,0.4,0.16)), ((0,-1.65,0.0),(0.24,0.28,0.14))]], DARK, 0.05, 500, rough=0.01)
        flesh('langue', [[((0,-0.1,0.1),(0.3,0.3,0.12)), ((0,-1.35,0.13),(0.16,0.25,0.07))]], MOUTH, 0.05, 200, rough=0)
        for s in (-1, 1):
            for i in range(6): spike((s*(0.33-0.022*i),-0.5-0.22*i,0.05), (s*(0.35-0.022*i),-0.52-0.22*i,0.05+(0.42 if i == 5 else 0.22)), 0.07, HORN, 4)
            spike((s*0.2,-1.3,-0.12), (s*0.26,-1.2,-0.6), 0.1, DARK)
    flesh('palais', [[((0,-0.3,-0.2),(0.36,0.3,0.1)), ((0,-1.7,-0.2),(0.2,0.3,0.06))]], MOUTH, 0.05, 200, rough=0)
    for s in (-1, 1):
        for i in range(7): spike((s*(0.37-0.02*i),-0.7-0.21*i,-0.14), (s*(0.38-0.02*i),-0.74-0.21*i,-0.42-(0.2 if i in (4,6) else 0)), 0.08, HORN, 4)
        spike((s*0.36,-0.2,0.32), (s*0.95,1.5,1.0), 0.23, HORN, 7, (s*0.3,-0.1,-0.35), 9)
        spike((s*0.48,0.0,0.05), (s*1.05,1.05,0.1), 0.16, HORN, 6, (s*0.22,0,-0.15), 6)
        spike((s*0.45,-0.1,-0.25), (s*0.8,0.6,-0.4), 0.13, HORN, 5)
        spike((s*0.3,-1.05,0.22), (s*0.52,-0.15,0.62), 0.17, DARK, 5)                      # arcade
        ball((s*0.42,-0.86,0.17), 0.105, EMBER); spike((s*0.17,-2.0,0.12), (s*0.22,-1.75,0.42), 0.09, DARK)
# --- braises : gorge et flancs fissurés
for t in (0.18, 0.36, 0.54, 0.72):
    p, d, x, z = frame(NECK, t); r = curve([0.82,0.66,0.54,0.5,0.48], t)
    for s in (-1, 1): a = p + x*s*r*0.93 - z*r*0.42; spike(a - d*0.12, a + d*0.24 + z*0.2, 0.08, EMBER, 4)
export(sys.argv[1])
