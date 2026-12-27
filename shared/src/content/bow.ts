// Arc : fort à la bonne distance, fragile de près. On bande en marchant (ça use l'endurance), on vise en hauteur aussi.
import { DEG, type Weapon } from './weapon.ts';

const once = (to: number) => [{ from: 0, to, power: 1 }];
// Tir tendu : aucune chute, mais un temps de vol (0,13 s à 14 m). Au-delà de `range`, la flèche s'évanouit sans toucher.
const LONG = { speed: 110, range: 36, best: [9, 19] as [number, number], near: 0.8, sweet: 1.3, far: 0.4 };

export const BOW: Weapon = {
  id: 'arc',
  name: 'Arc',
  help: 'Clic gauche : tir, à maintenir pour bander (3 niveaux, use l’endurance) ; tu peux marcher en visant · Clic droit : salve en reculant, faite pour les monstres tout proches ; pendant un enchaînement, trait perforant · Clic droit PENDANT que tu bandes : flèche traçante, si sa barre bleue est pleine ; plantée où tu vises, elle attire tes flèches pendant 10 s, puis éclate · Carquois de 10 tirs : R recharge ; tiens R pour choisir l’enduit (puissance, perforant, contact, poison, paralysie). Un carquois enduit coûte une dose ; elles reviennent avec le temps, et plus vite en blessant · Bonne distance : entre 9 et 19 m, tes flèches font 30 % de plus (viseur doré) ; au-delà de 36 m, hors de portée · Roulade : elle coupe le tir que tu bandes ; garde le clic tenu et il repart aussitôt, à moitié bandé. À TRAVERS une attaque, tu gardes toute ta tension et retrouves du souffle · Tirer à bonne distance remplit la jauge : F lance la baliste, un trait énorme et lent à armer qui laboure le monstre tant qu’il le traverse : vise-le dans la longueur',
  drawnSpeed: 5,
  sheatheMs: 350,
  dodge: { ms: 420, iframeFrom: 40, iframeTo: 290, distance: 5.2, stamina: 20, chain: 290, primed: 350 },
  steady: { prime: 750, stamina: 25, meter: 0.08, trace: 0.25 },
  quiver: { size: 10, ms: 900, speed: 3.4, stock: 3, restMs: 60_000, worth: 1300 },
  trace: { move: 'tracer', restMs: 20_000, sweet: 0.03 },
  ultimate: { move: 'ballista', sweet: [0.01, 0.025, 0.045, 0.075] },
  charge: { at: [0, 350, 750, 1200], power: [1, 2.1, 3.4, 5], max: 4000, overLevel: 3, drain: 8 },
  moves: {
    shot: { name: 'Tir', windup: 260, hits: once(80), chain: 140, recovery: 380, damage: 15, reach: 0, half: 0, lunge: 0, turn: 9, charges: true, cancel: true, walk: 3.4, arrows: { ...LONG, count: 1, fan: 0, pierce: 1 } },
    power: { name: 'Tir puissant', windup: 300, hits: once(80), chain: 200, recovery: 480, damage: 7, reach: 0, half: 0, lunge: 0, turn: 9, charges: true, cancel: true, walk: 2.6, arrows: { ...LONG, count: 3, fan: 1.2 * DEG, pierce: 1 } },
    volley: { name: 'Salve de recul', windup: 240, hits: once(120), chain: 160, recovery: 420, damage: 10, reach: 0, half: 0, lunge: -2.6, turn: 6, stamina: 18, arrows: { count: 5, fan: 7 * DEG, speed: 90, range: 22, best: [0, 9], near: 1, sweet: 1, far: 0.3, pierce: 1 } },
    pierce: { name: 'Trait perforant', windup: 900, hits: once(120), chain: 420, recovery: 900, damage: 26, reach: 0, half: 0, lunge: -0.7, turn: 2.5, stamina: 35, arrows: { ...LONG, speed: 140, count: 1, fan: 0, pierce: 5 } },
    tracer: { name: 'Traçante', windup: 240, hits: once(100), chain: 120, recovery: 380, damage: 25, reach: 0, half: 0, lunge: -0.3, turn: 9, walk: 2.6, arrows: { ...LONG, speed: 120, count: 1, fan: 0, pierce: 1, marks: { ms: 10_000, share: 0.25, cap: 6 } } },
    ballista: { name: 'Baliste', windup: 1900, hits: once(140), chain: 700, recovery: 1100, damage: 42, reach: 0, half: 0, lunge: -2, turn: 3, cancel: true, walk: 1.4, arrows: { count: 1, fan: 0, speed: 130, range: 45, best: [0, 45], near: 1, sweet: 1, far: 1, pierce: 1, bore: { slow: 10, every: 0.7 } } },
    rupture: { name: 'Rupture', windup: 720, hits: once(100), chain: 320, recovery: 700, damage: 31, reach: 0, half: 0, lunge: -0.5, turn: 5, bursts: true, arrows: { ...LONG, speed: 140, count: 1, fan: 0, pierce: 1, bursts: true } },
  },
  drawn: { left: 'shot', right: 'volley' },
  sheathed: { left: 'shot', right: 'volley' },
  next: {
    shot: { left: 'power', right: 'pierce' },
    power: { left: 'shot', right: 'pierce' },
    volley: { left: 'shot', right: 'pierce' },
    pierce: { left: 'shot', right: 'volley' },
    rupture: { left: 'shot', right: 'pierce' },
    tracer: { left: 'shot', right: 'pierce' },
    ballista: { left: 'shot', right: 'volley' },
  },
  burst: 'rupture',
};
