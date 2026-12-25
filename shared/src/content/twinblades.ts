// Lames jumelles : rapides, courtes, toujours en mouvement. On roule À TRAVERS les attaques pour frapper plus fort.
import { DEG, type Weapon } from './weapon.ts';

export const TWINBLADES: Weapon = {
  id: 'lames',
  name: 'Lames jumelles',
  help: 'Clic gauche : entailles rapides, à enchaîner · Clic droit : bond tranchant ; pendant un enchaînement, danse des lames (longue, engagée) · Roule à travers une attaque : Élan, tes coups font 35 % de plus pendant 5 s',
  drawnSpeed: 5.8,
  sheatheMs: 250,
  dodge: { ms: 400, iframeFrom: 40, iframeTo: 290, distance: 4.8, stamina: 18, chain: 290 },
  flow: { ms: 5000, power: 1.35 },
  moves: {
    cut1: { name: 'Entaille gauche', windup: 130, hits: [{ from: 0, to: 70, power: 1 }], chain: 70, recovery: 380, damage: 13, reach: 2.05, half: 55 * DEG, lunge: 0.5, turn: 6, cancel: true },
    cut2: { name: 'Entaille droite', windup: 130, hits: [{ from: 0, to: 70, power: 1 }], chain: 70, recovery: 380, damage: 13, reach: 2.05, half: 55 * DEG, lunge: 0.5, turn: 6, cancel: true },
    cut3: { name: 'Ciseaux', windup: 180, hits: [{ from: 0, to: 70, power: 1 }, { from: 140, to: 210, power: 1 }], chain: 110, recovery: 460, damage: 15, reach: 2.3, half: 45 * DEG, lunge: 0.8, turn: 5, cancel: true },
    leap: { name: 'Bond tranchant', windup: 220, hits: [{ from: 0, to: 110, power: 1 }, { from: 160, to: 260, power: 1 }], chain: 120, recovery: 420, damage: 14, reach: 2.3, half: 50 * DEG, lunge: 3.8, turn: 5, stamina: 12 },
    dance: {
      name: 'Danse des lames', windup: 260, chain: 280, recovery: 620, damage: 14, reach: 2.3, half: 70 * DEG, lunge: 1.2, turn: 4, stamina: 30,
      hits: [...[0, 150, 300, 450, 600].map((from) => ({ from, to: from + 70, power: 1 })), { from: 820, to: 920, power: 2.4 }],
    },
    rupture: { name: 'Rupture', windup: 400, hits: [{ from: 0, to: 110, power: 1 }], chain: 260, recovery: 600, damage: 33, reach: 2.6, half: 40 * DEG, lunge: 2.8, turn: 4, bursts: true },
  },
  drawn: { left: 'cut1', right: 'leap' },
  sheathed: { left: 'leap', right: 'leap' },
  next: {
    cut1: { left: 'cut2', right: 'dance' },
    cut2: { left: 'cut3', right: 'dance' },
    cut3: { left: 'cut1', right: 'dance' },
    leap: { left: 'cut1', right: 'dance' },
    dance: { left: 'cut1', right: 'leap' },
    rupture: { left: 'cut1', right: 'dance' },
  },
  burst: 'rupture',
};
