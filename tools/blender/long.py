# Le Long des marées, silhouette fixe (ni squelette ni animation pour l'instant).
# Usage : python tools/blender/long.py sortie.glb [ondule|traverse]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
pose = sys.argv[2] if len(sys.argv) > 2 else 'ondule'

SKIN, DARK, BELLY = mat('ecailles', (36,134,132)), mat('dos', (24,78,102)), mat('ventre', (226,184,96))
MANE, HORN, PEARL, MOUTH, EYE = mat('criniere', (238,232,214)), mat('bois', (196,142,82)), mat('perle', (150,240,255), 3), mat('gueule', (150,34,40)), mat('oeil', (255,214,70), 4)

# Le corps suit une seule courbe, de la nuque au bout de la queue : en jeu, chaque os suivra le chemin de la tête.
BODY = {'ondule': [(0,-4.6,4.3), (0.2,-3.4,4.0), (1.0,-2.3,2.6), (2.7,-1.7,1.2), (4.4,-0.6,1.6), (4.3,1.3,2.8), (2.2,2.2,2.3), (-0.4,2.3,1.1), (-2.9,2.9,1.3),
                   (-3.7,4.7,2.4), (-2.0,6.0,2.0), (0.4,6.3,1.2), (2.4,7.4,2.4)],
        'traverse': [(0,-11.5,3.5), (0.1,-9.9,3.3), (0.9,-7.9,2.2), (1.3,-5.6,1.2), (0.4,-3.4,1.2), (-0.9,-1.2,1.9), (-1.2,1.0,2.2), (-0.2,3.2,1.6), (1.1,5.4,1.1), (1.2,7.6,1.5), (0.1,9.8,2.1), (-0.8,11.6,1.9), (-0.3,13.4,2.3)]}[pose]
FAT = [0.5, 0.56, 0.66, 0.7, 0.72, 0.72, 0.7, 0.66, 0.6, 0.52, 0.42, 0.3, 0.14]
tube('corps', BODY, FAT, SKIN, BELLY, 0.36, 0.11, 12, 1.08, DARK)
print('longueur du corps', round(length(BODY), 1))

n = round(length(BODY)/0.62)  # nageoire dorsale : flammes d'écume couchées vers l'arrière
for i in range(n):
    t = 0.05 + 0.92*i/n; p, d, x, z = frame(BODY, t); r = curve(FAT, t); h = 0.62*(0.5+r) * (1.15 if i%2 else 0.8)
    spike(p + z*r*0.85, p + z*(r*1.05+h*0.75) + d*h*1.15, h*0.5, MANE, 6, z*0.22*h, 5, 0.35, d)
for k in range(9):  # panache de queue
    p, d, x, z = frame(BODY, 0.985); a = k/8*math.pi - math.pi/2; l = 1.9 - 0.9*abs(math.sin(a))
    spike(p - d*0.2, p + d*l + z*math.sin(a)*1.35 + x*0.25*(k%2-0.5), 0.27, MANE, 5, z*math.sin(a)*0.35, 6, 0.5, z)

for t, reach in ((0.2, 1), (0.6, -1)):  # deux paires de petites pattes griffues
    for s in (-1, 1):
        p, d, x, z = frame(BODY, t); r = curve(FAT, t); o = x*s; hip = p + o*r*0.75 - z*0.15
        knee = hip + o*0.75 + d*0.35*reach - V((0,0,0.1)); foot = knee + o*0.25 - d*0.75*reach - V((0,0,0.75)); foot.z = max(foot.z, 0.35)
        flesh('patte', [[(hip,0.38), (knee,0.24), (foot,0.17)]], SKIN, 0.07, 420, rough=0.01)
        spike(knee, knee + o*0.5 + d*0.7 + V((0,0,0.35)), 0.2, MANE, 5, thin=0.5)
        for a in (-0.9, -0.3, 0.3, 0.9): v = (-d*math.cos(a) + x*math.sin(a)); spike(foot, foot + v*0.62 - V((0,0,0.3)), 0.12, HORN, 5, v*0.1 + V((0,0,0.22)))
        spike(foot, foot + d*0.45 - V((0,0,0.25)), 0.11, HORN, 5, (0,0,0.15))

# --- la perle : le point faible, tenue contre le corps
t, out = (0.27, 1) if pose == 'ondule' else (0.42, -1); p, d, x, z = frame(BODY, t); x = x*out; r = curve(FAT, t); c = p + x*(r+0.12) + z*0.25; ball(c, 0.44, PEARL)
for k in range(6): a = k*math.pi/3; v = d*math.cos(a) + z*math.sin(a); spike(c + v*0.4 - x*0.15, c + v*0.8 + x*0.3, 0.14, HORN, 5, v*0.15)

# --- tête (repère local : nuque en 0, museau vers -Y)
gape = {'ondule': 20, 'traverse': 36}[pose]
with place(at(BODY[0], {'ondule': 14, 'traverse': -8}[pose], 0, 0, 1.75)):
    flesh('crane', [[((0,0.05,0),(0.42,0.45,0.42)), ((0,-0.45,0.1),(0.5,0.42,0.38)), ((0,-0.95,0.0),(0.36,0.4,0.24)), ((0,-1.5,-0.03),(0.33,0.32,0.21))],
        [((0,-1.72,0.1),(0.3,0.2,0.22))], [((0.24,-1.68,0.03),(0.15,0.18,0.14))], [((-0.24,-1.68,0.03),(0.15,0.18,0.14))]], SKIN, 0.05, 1300, rough=0.01)
    with place(at((0,-0.2,-0.24), gape)):
        flesh('machoire', [[((0,0.05,0),(0.36,0.3,0.2)), ((0,-0.7,-0.04),(0.3,0.35,0.14)), ((0,-1.3,0),(0.25,0.24,0.13))]], BELLY, 0.05, 450, rough=0.01)
        flesh('langue', [[((0,-0.1,0.1),(0.25,0.3,0.1)), ((0,-1.1,0.14),(0.14,0.2,0.06)), ((0,-1.55,0.3),(0.1,0.12,0.05))]], MOUTH, 0.04, 220, rough=0)
        for s in (-1, 1):
            for i in range(5): spike((s*(0.28-0.012*i),-0.45-0.2*i,0.06), (s*(0.3-0.012*i),-0.47-0.2*i,0.24+(0.16 if i == 4 else 0)), 0.06, MANE, 4)
        for x in (-0.18, -0.06, 0.06, 0.18): spike((x,-1.2,-0.1), (x*1.8,-1.05,-0.95-0.25*(abs(x) < 0.1)), 0.12, MANE, 5, (0,-0.3,0), 6)      # barbe
    for i in range(4): spike((0,-1.35+0.32*i,0.14+0.09*i), (0,-1.0+0.32*i,0.42+0.12*i), 0.15, DARK, 5, thin=0.5, wide=(0,1,0))  # arête du museau
    for s in (-1, 1):
        for i in range(6): spike((s*(0.33-0.01*i),-0.65-0.2*i,-0.13), (s*(0.34-0.01*i),-0.67-0.2*i,-0.34-(0.22 if i == 5 else 0)), 0.065, MANE, 4)
        flesh('joue', [[((s*0.36,-0.25,-0.05),(0.17,0.34,0.26))]], DARK, 0.05, 120, rough=0)
        # bois de cerf ramifiés
        a, m, c = V((s*0.22,-0.1,0.38)), V((s*0.55,0.55,1.15)), V((s*0.75,1.55,1.5))
        spike(a, c, 0.15, HORN, 6, (s*0.1,-0.1,0.35), 8); spike(m, m+V((s*0.5,-0.15,0.65)), 0.1, HORN); spike(m.lerp(c,0.45), m.lerp(c,0.45)+V((s*0.1,0.05,0.7)), 0.09, HORN); spike(a.lerp(m,0.45), a.lerp(m,0.45)+V((s*0.12,-0.45,0.4)), 0.08, HORN)
        ball((s*0.33,-0.8,0.22), 0.1, EYE); spike((s*0.12,-0.55,0.42), (s*0.42,-1.1,0.2), 0.13, DARK, 5, (0,0,0.12), thin=0.6)
        for k in range(3): spike((s*(0.28+0.05*k),-0.85+0.1*k,0.32), (s*(0.6+0.12*k),-0.3+0.15*k,0.75-0.12*k), 0.13, MANE, 5, thin=0.5)      # sourcils
        for k in range(9):  # crinière en collerette
            a = -1.0 + k*0.3; o = V((s*math.cos(a), 0, math.sin(a))); l = 1.25 + 0.45*(k%2)
            spike(V((0,0.05+0.06*(k%3),0)) + o*0.34, V((0,l,0)) + o*(0.85+0.2*(k%2)), 0.23, MANE, 5, o*0.3, 6, 0.5, (0,0,1))
        # longues moustaches
        w = [(s*0.3,-1.65,0.0), (s*0.75,-1.85,0.0), (s*1.15,-1.3,0.15), (s*1.35,-0.4,-0.1), (s*1.85,0.5,0.2)]
        tube('moustache', w, [0.07,0.07,0.06,0.05,0.02], BELLY, BELLY, 0.2, 0, 5)
export(sys.argv[1])
