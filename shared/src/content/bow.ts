// Arc : fort à la bonne distance, fragile de près. On bande en marchant (ça use l'endurance), on vise en hauteur aussi.
import { DEG, type Weapon } from './weapon.ts';

const once = (to: number) => [{ from: 0, to, power: 1 }];
// Tir tendu : aucune chute, mais un temps de vol (0,13 s à 14 m). Au-delà de `range`, la flèche s'évanouit sans toucher.
const LONG = { speed: 110, range: 36, best: [9, 19] as [number, number], near: 0.8, sweet: 1.3, far: 0.4 };

export const BOW: Weapon = {
  id: 'arc',
  name: 'Arc',
  help: 'Clic gauche : tir, à maintenir pour bander (3 niveaux, use l’endurance) ; tu peux marcher en visant · Clic droit : salve en reculant, faite pour les monstres tout proches ; pendant un enchaînement, trait perforant · Bonne distance : entre 9 et 19 m, tes flèches font 30 % de plus (viseur doré) ; au-delà de 36 m, hors de portée (viseur barré) · Roulade : elle coupe le tir que tu bandes ; garde le clic tenu et il repart aussitôt, à moitié bandé. À TRAVERS une attaque, tu gardes toute ta tension et retrouves du souffle · Tirer à bonne distance remplit la jauge : F plante une balise, tes flèches la rejoignent pendant 10 s, puis elle éclate',
  drawnSpeed: 5,
  sheatheMs: 350,
  dodge: { ms: 420, iframeFrom: 40, iframeTo: 290, distance: 5.2, stamina: 20, chain: 290, primed: 350 },
  steady: { prime: 750, stamina: 25, meter: 0.12 },
  ultimate: { move: 'beacon', sweet: [0.02, 0.04, 0.07, 0.12] },
  charge: { at: [0, 350, 750, 1200], power: [1, 2.1, 3.4, 5], max: 4000, overLevel: 3, drain: 8 },
  moves: {
    shot: { name: 'Tir', windup: 260, hits: once(80), chain: 140, recovery: 380, damage: 15, reach: 0, half: 0, lunge: 0, turn: 9, charges: true, cancel: true, walk: 3.4, arrows: { ...LONG, count: 1, fan: 0, pierce: 1 } },
    power: { name: 'Tir puissant', windup: 300, hits: once(80), chain: 200, recovery: 480, damage: 7, reach: 0, half: 0, lunge: 0, turn: 9, charges: true, cancel: true, walk: 2.6, arrows: { ...LONG, count: 3, fan: 1.2 * DEG, pierce: 1 } },
    volley: { name: 'Salve de recul', windup: 240, hits: once(120), chain: 160, recovery: 420, damage: 10, reach: 0, half: 0, lunge: -2.6, turn: 6, stamina: 18, arrows: { count: 5, fan: 7 * DEG, speed: 90, range: 22, best: [0, 9], near: 1, sweet: 1, far: 0.3, pierce: 1 } },
    pierce: { name: 'Trait perforant', windup: 900, hits: once(120), chain: 420, recovery: 900, damage: 26, reach: 0, half: 0, lunge: -0.7, turn: 2.5, stamina: 35, arrows: { ...LONG, speed: 140, count: 1, fan: 0, pierce: 5 } },
    beacon: { name: 'Balise', windup: 420, hits: once(100), chain: 160, recovery: 480, damage: 60, reach: 0, half: 0, lunge: -0.5, turn: 7, arrows: { ...LONG, speed: 120, count: 1, fan: 0, pierce: 1, marks: { ms: 10_000, share: 0.5, cap: 6 } } },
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
    beacon: { left: 'shot', right: 'pierce' },
  },
  burst: 'rupture',
};
