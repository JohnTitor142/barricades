# Les armures des monstres : ce que porte le chasseur, et ce qu'on voit sur les icônes du menu.
# Usage : python tools/blender/armures.py client/src/maquette3d/assets/armures.glb
# Un maillage par pièce et par os, « vouivre_casque__head », posé sur le corps commun (hero.py) : le jeu l'attache à cet os et retire
# ce que le chasseur portait au même endroit (client/src/maquette3d/armes.ts). Face vers -Y, sa gauche en +X.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge import *

SIDES = ((1, 'L'), (-1, 'R'))
def helm(m, wide=1.0):
    """Coque qui couvre la tête et les cheveux."""
    F('coque', [[((0,0.02,2.17),(0.235*wide,0.255,0.17)), ((0,0.05,2.03),(0.215*wide,0.21,0.19))]], m, 0.03, 380)
def eyes(m, dark, z=2.09, tip=10):
    """Fente du regard, et deux yeux qui luisent."""
    block((0,-0.225,z), (0.33,0.06,0.085), dark, None, 0.015)
    for s in (-1, 1): block((s*0.082,-0.26,z), (0.09,0.03,0.04), m, tilt(roll=s*tip), 0.008)
def cuirass(m, belly, collar):
    F('cuirasse', [[((0,0,1.36),(0.255,0.215,0.1)), ((0,0,1.5),(0.33,0.235,0.15)), ((0,0,1.65),(0.31,0.205,0.09))]], m, 0.035, 520)
    block((0,-0.2,1.42), (0.3,0.1,0.26), belly, tilt(-7), 0.04, 1.25); rod([(0,0.01,1.69), (0,0,1.8)], [0.21,0.17], collar, sides=10)
def sleeve(s, m, cuff):
    """La manche, de l'épaule au coude : elle remplace celle du chasseur."""
    rod([(s*0.28,0,1.63), (s*0.42,0.04,1.45), (s*0.51,0.07,1.29)], [0.13,0.115,0.1], m, sides=9, lip=0.04); ring((s*0.49,0.065,1.33), (s*0.2,0.07,-0.3), 0.1, 0.028, cuff, 9)
def shin(s, m, knee):
    rod([(s*0.19,-0.035,0.57), (s*0.2,0.02,0.3), (s*0.2,0.05,0.08)], [0.135,0.13,0.115], m, sides=9, step=0.16); block((s*0.19,-0.15,0.53), (0.17,0.1,0.19), knee, tilt(-8), 0.035)
def foot(s, m, sole):
    F('pied', [[((s*0.2,0.07,0.1),(0.115,0.12,0.09)), ((s*0.215,-0.16,0.08),(0.12,0.16,0.075))]], m, 0.035, 200); block((s*0.21,-0.05,0.025), (0.23,0.42,0.05), sole, None, 0.015)

# ---------------------------------------------------------------- Béhémoth : peau sombre, carapace, défenses
SKIN = mat('peau_b', (92,66,78)); SKIN2 = mat('peau_b2', (64,48,60))
with piece('behemoth_casque__head'):
    helm(SKIN, 1.05); block((0,0.0,2.3), (0.34,0.4,0.14), B['roche'], tilt(-6), 0.05, 0.75); eyes(B['R'], SKIN2)
    block((0,-0.2,1.95), (0.26,0.14,0.12), B['os_'], None, 0.035)
    for s in (-1, 1):
        spike((s*0.2,0.0,2.2), (s*0.3,-0.42,2.36), 0.1, B['os_'], 8, (s*0.24,0.02,-0.1), 8)  # ses cornes, tournées vers l'avant
        spike((s*0.1,-0.24,1.93), (s*0.13,-0.33,2.05), 0.035, B['os_'], 5); block((s*0.21,-0.04,2.0), (0.09,0.26,0.24), B['roche'], None, 0.03)
    for y in (-0.02, 0.14): spike((0,y,2.33), (0,y+0.12,2.52), 0.07, SKIN2, 5)
with piece('behemoth_plastron__chest'):
    cuirass(SKIN, B['os_'], B['cuir_']); block((0,0.17,1.56), (0.5,0.14,0.36), B['roche'], tilt(8), 0.06)
    for z in (1.36, 1.46, 1.56): block((0,-0.27,z), (0.22,0.04,0.035), B['cuir_'], None, 0.01)
    for x in (-0.15, 0.15): spike((x,0.2,1.62), (x*1.3,0.42,1.76), 0.09, SKIN2, 5)
    spike((0,-0.27,1.68), (0,-0.29,1.58), 0.05, B['R'], 4)
for s, n in SIDES:
    with piece(f'behemoth_plastron__upperarm_{n}'):
        sleeve(s, SKIN, B['cuir_']); block((s*0.47,0,1.72), (0.36,0.42,0.24), B['roche'], tilt(roll=s*20), 0.08)
        for y in (-0.12, 0.1): spike((s*0.52,y,1.8), (s*0.76,y*1.4,2.0), 0.08, B['os_'], 6, (s*0.05,0,-0.05))
    with piece(f'behemoth_bottes__shin_{n}'):
        shin(s, SKIN, B['roche']); ring((s*0.2,0.03,0.2), (0,0,1), 0.13, 0.03, B['cuir_'], 9); spike((s*0.19,-0.2,0.56), (s*0.2,-0.32,0.7), 0.055, B['os_'], 6)
    with piece(f'behemoth_bottes__foot_{n}'):
        foot(s, SKIN, SKIN2)
        for x in (-0.075, 0, 0.075): spike((s*0.215+x,-0.26,0.09), (s*0.215+x*1.2,-0.42,0.03), 0.045, B['os_'], 5)

# ---------------------------------------------------------------- Vouivre : écailles noires, cornes ivoire, membranes rouges
with piece('vouivre_casque__head'):
    helm(W['S']); eyes(W['R'], W['noir'], 2.09, 16); spike((0,-0.16,2.05), (0,-0.36,1.93), 0.11, W['S'], 6)  # museau
    block((0,-0.02,2.32), (0.07,0.36,0.08), W['noir'], tilt(-8), 0.02)
    for s in (-1, 1):
        spike((s*0.15,0.02,2.26), (s*0.34,0.24,2.62), 0.085, W['corne_'], 7, (s*0.14,0.1,-0.03), 7); spike((s*0.2,-0.04,2.08), (s*0.36,0.16,2.12), 0.06, W['corne_'], 5)
        block((s*0.2,-0.08,1.98), (0.08,0.22,0.2), W['noir'], None, 0.03)
    for k in range(3): spike((0,0.02+k*0.09,2.36-k*0.05), (0,0.16+k*0.12,2.54-k*0.09), 0.065, W['aile'], 5)
with piece('vouivre_plastron__chest'):
    cuirass(W['noir'], W['S'], W['aile'])
    for z, c in ((1.62,4), (1.5,3), (1.38,2)):
        for i in range(c): x = (i-(c-1)/2)*0.14; spike((x,-0.2,z+0.08), (x,-0.3,z-0.1), 0.085, W['aile'] if (i+c) % 2 else W['S'], 5, thin=0.5, wide=(1,0,0))
    for s in (-1, 1): spike((s*0.12,0.2,1.62), (s*0.3,0.4,1.86), 0.07, W['corne_'], 6)
    spike((0,-0.28,1.7), (0,-0.29,1.58), 0.05, W['R'], 4)
for s, n in SIDES:
    with piece(f'vouivre_plastron__upperarm_{n}'):
        sleeve(s, W['noir'], W['aile'])
        for k in range(3): spike((s*(0.34+k*0.07),0,1.82-k*0.06), (s*(0.6+k*0.03),0,1.62-k*0.13), 0.17-k*0.02, W['S'] if k % 2 == 0 else W['aile'], 6, thin=0.75, wide=(0,1,0))
        spike((s*0.42,0,1.78), (s*0.66,0.06,2.06), 0.07, W['corne_'], 6, (s*0.09,0,-0.02))
    with piece(f'vouivre_bottes__shin_{n}'):
        shin(s, W['S'], W['aile'])
        with place(Matrix.Translation(V((s*0.3,0.08,0.42))) @ Matrix.Rotation(math.radians(-90+s*25), 4, 'Z')): flat([(0,0), (0.2,0.36), (0.38,0.44), (0.3,0.2), (0.44,0.12), (0.28,0.0), (0.3,-0.14), (0.08,-0.14)] if s > 0 else [(0,0), (-0.2,0.36), (-0.38,0.44), (-0.3,0.2), (-0.44,0.12), (-0.28,0.0), (-0.3,-0.14), (-0.08,-0.14)], 0.035, W['aile'])
        ring((s*0.2,0.03,0.2), (0,0,1), 0.13, 0.025, W['noir'], 9)
    with piece(f'vouivre_bottes__foot_{n}'):
        foot(s, W['S'], W['noir'])
        for x in (-0.07, 0.07): spike((s*0.215+x,-0.26,0.09), (s*0.215+x*1.3,-0.4,0.03), 0.045, W['corne_'], 5)
        spike((s*0.2,0.15,0.12), (s*0.2,0.3,0.2), 0.05, W['corne_'], 5)

# ---------------------------------------------------------------- Long : jade, or coulé, crinière blanche
with piece('long_casque__head'):
    helm(L['S'], 0.98); eyes(L['R'], L['fonce'], 2.09, 8); spike((0,-0.2,2.22), (0,-0.24,2.44), 0.09, L['or_'], 5); ball((0,-0.25,2.22), 0.05, L['R'])
    ring((0,0.0,2.15), (0,0.12,1), 0.235, 0.032, L['or_'], 14)
    for s in (-1, 1):
        rod([(s*0.12,0.0,2.3), (s*0.24,0.08,2.48), (s*0.22,0.2,2.66)], [0.045,0.038,0.018], L['or_'], sides=6); spike((s*0.22,0.05,2.45), (s*0.36,0.04,2.58), 0.035, L['or_'], 5)  # bois
        rod([(s*0.1,-0.24,1.98), (s*0.26,-0.32,1.9), (s*0.34,-0.24,1.76)], [0.026,0.022,0.01], L['or_'], sides=5)  # moustaches
    for k in range(5): x = (k-2)*0.09; spike((x,0.2,2.26-abs(x)), (x*1.7,0.42,1.86-abs(x)*0.6), 0.075, L['crin'], 5, (0,0.06,0.04))
with piece('long_plastron__chest'):
    cuirass(L['S'], L['fonce'], L['crin']); ring((0,-0.265,1.55), (0,1,-0.1), 0.095, 0.028, L['or_'], 12); ball((0,-0.27,1.55), 0.07, L['R'])
    for s in (-1, 1): rod([(s*0.1,-0.27,1.55), (s*0.2,-0.25,1.64), (s*0.29,-0.18,1.6)], [0.028,0.026,0.012], L['or_'], sides=5); rod([(s*0.03,-0.26,1.44), (s*0.13,-0.25,1.36), (s*0.22,-0.2,1.42)], [0.028,0.026,0.012], L['or_'], sides=5)
    for k in range(7): a = math.pi*(k/6); spike((0.17*math.cos(a),0.02+0.13*math.sin(a),1.78), (0.32*math.cos(a),0.02+0.3*math.sin(a),1.62), 0.075, L['crin'], 5)
for s, n in SIDES:
    with piece(f'long_plastron__upperarm_{n}'):
        sleeve(s, L['fonce'], L['or_'])
        for k in range(3): F('ecaille', [[((s*(0.38+k*0.065),0,1.74-k*0.09),(0.15,0.19-k*0.015,0.075))]], L['S'] if k % 2 == 0 else L['or_'], 0.03, 130)
        spike((s*0.4,0,1.78), (s*0.62,0,1.96), 0.05, L['or_'], 5, (s*0.06,0,-0.05)); ball((s*0.47,-0.17,1.7), 0.045, L['R'])
    with piece(f'long_bottes__shin_{n}'):
        shin(s, L['S'], L['or_']); ring((s*0.19,-0.03,0.55), (0,0,1), 0.14, 0.03, L['or_'], 10); ring((s*0.2,0.04,0.14), (0,0,1), 0.125, 0.022, L['or_'], 10)
        for z in (0.44, 0.3): spike((s*0.3,0.05,z), (s*0.42,0.14,z+0.12), 0.05, L['crin'], 5)
    with piece(f'long_bottes__foot_{n}'): foot(s, L['fonce'], L['or_']); spike((s*0.215,-0.26,0.09), (s*0.215,-0.4,0.2), 0.05, L['or_'], 5)

# ---------------------------------------------------------------- céleste : nuit, croissants de lune, cristaux
with piece('astre_casque__head'):
    helm(A['nuit']); block((0,-0.215,2.08), (0.25,0.07,0.26), A['S'], None, 0.04, 1.15); eyes(A['R'], A['nuit'], 2.1, -14); spike((0,-0.25,2.02), (0,-0.27,1.92), 0.03, A['R'], 4)
    rod([(-0.42,0.02,2.6), (-0.3,0.0,2.36), (0,-0.02,2.27), (0.3,0.0,2.36), (0.42,0.02,2.6)], [0.012,0.04,0.055,0.04,0.012], A['lune'], sides=6)  # couronne en croissant
    for x, h in ((-0.13,0.2), (0,0.3), (0.13,0.2)): spike((x,-0.02,2.3), (x*1.3,0.0,2.32+h), 0.055, A['R'], 5)
with piece('astre_plastron__chest'):
    cuirass(A['nuit'], A['S'], A['lune'])
    for k in range(8): a = math.pi*k/4; d = V((math.sin(a),0,math.cos(a))); spike(V((0,-0.26,1.54)) + d*0.05, V((0,-0.27,1.54)) + d*(0.19 if k % 2 == 0 else 0.12), 0.045, A['lune'], 4)  # étoile
    spike((0,-0.2,1.54), (0,-0.35,1.54), 0.075, A['R'], 6)
    for s in (-1, 1): spike((s*0.14,0.2,1.55), (s*0.34,0.36,1.96), 0.08, A['R'], 5); spike((s*0.2,0.18,1.45), (s*0.44,0.34,1.68), 0.06, A['S'], 5)
for s, n in SIDES:
    with piece(f'astre_plastron__upperarm_{n}'):
        sleeve(s, A['nuit'], A['lune']); F('epaule', [[((s*0.43,0,1.7),(0.19,0.21,0.13))]], A['S'], 0.03, 190)
        rod([(s*0.36,-0.2,1.86), (s*0.56,-0.12,1.72), (s*0.6,0.04,1.7), (s*0.54,0.18,1.76), (s*0.36,0.22,1.9)], [0.01,0.035,0.045,0.035,0.01], A['lune'], sides=6)
        spike((s*0.44,0,1.76), (s*0.58,0.02,2.08), 0.075, A['R'], 5); spike((s*0.52,0.05,1.74), (s*0.74,0.08,1.94), 0.055, A['R'], 5)
    with piece(f'astre_bottes__shin_{n}'):
        shin(s, A['nuit'], A['S']); ring((s*0.19,-0.03,0.42), (0,0.1,1), 0.137, 0.024, A['lune'], 10); spike((s*0.19,-0.19,0.6), (s*0.19,-0.2,0.44), 0.05, A['R'], 4); spike((s*0.3,0.03,0.4), (s*0.42,0.12,0.62), 0.05, A['R'], 5)
    with piece(f'astre_bottes__foot_{n}'): foot(s, A['S'], A['nuit']); spike((s*0.215,-0.26,0.1), (s*0.215,-0.42,0.06), 0.06, A['lune'], 5)
save(sys.argv[1])
