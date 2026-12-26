// Lames jumelles : rapides, courtes, toujours en mouvement. Rester au contact remplit la fureur ; la furie donne le gros des dégâts, et vide l'endurance.
import { DEG, type Weapon } from './weapon.ts';

export const TWINBLADES: Weapon = {
  id: 'lames',
  name: 'Lames jumelles',
  help: 'Clic gauche : entailles rapides, à enchaîner · Clic droit : bond tranchant ; pendant un enchaînement, danse des lames (longue, engagée) · Roule à travers une attaque : tes lames tranchent au passage · Tes coups remplissent la fureur : pleine, F lance la furie (plus rapide, mais ton endurance fond), et F de nouveau la finit par la Tempête de lames',
  drawnSpeed: 5.8,
  sheatheMs: 250,
  dodge: { ms: 400, iframeFrom: 40, iframeTo: 290, distance: 4.8, stamina: 18, chain: 290 },
  slice: { damage: 30, reach: 2.8 },
  fury: {
    fill: 0.035, graze: 0.25, waitMs: 4000, fade: 0.03, ms: 12_000, extend: 0.12, drain: 5, breath: 30, speed: 6.8,
    dodge: { ms: 340, iframeFrom: 40, iframeTo: 290, distance: 5.4, stamina: 15, chain: 290 },
    enter: 'unleash', finale: 'storm', drawn: { left: 'fang1', right: 'dash' },
    next: { fang1: { left: 'fang2', right: 'dash' }, fang2: { left: 'whirl', right: 'dash' }, whirl: { left: 'fang1', right: 'dash' }, dash: { left: 'fang1', right: 'whirl' }, unleash: { left: 'fang1', right: 'dash' } },
  },
  moves: {
    cut1: { name: 'Entaille gauche', windup: 130, hits: [{ from: 0, to: 70, power: 1 }], chain: 70, recovery: 380, damage: 11, reach: 2.05, half: 55 * DEG, lunge: 0.5, turn: 6, cancel: true },
    cut2: { name: 'Entaille droite', windup: 130, hits: [{ from: 0, to: 70, power: 1 }], chain: 70, recovery: 380, damage: 11, reach: 2.05, half: 55 * DEG, lunge: 0.5, turn: 6, cancel: true },
    cut3: { name: 'Ciseaux', windup: 180, hits: [{ from: 0, to: 70, power: 1 }, { from: 140, to: 210, power: 1 }], chain: 110, recovery: 460, damage: 13, reach: 2.3, half: 45 * DEG, lunge: 0.8, turn: 5, cancel: true },
    leap: { name: 'Bond tranchant', windup: 220, hits: [{ from: 0, to: 110, power: 1 }, { from: 160, to: 260, power: 1 }], chain: 120, recovery: 420, damage: 12, reach: 2.3, half: 50 * DEG, lunge: 3.8, turn: 5, stamina: 12 },
    dance: {
      name: 'Danse des lames', windup: 260, chain: 280, recovery: 620, damage: 12, reach: 2.3, half: 70 * DEG, lunge: 1.2, turn: 4, stamina: 30,
      hits: [...[0, 150, 300, 450, 600].map((from) => ({ from, to: from + 70, power: 1 })), { from: 820, to: 920, power: 2.4 }],
    },
    rupture: { name: 'Rupture', windup: 400, hits: [{ from: 0, to: 110, power: 1 }], chain: 260, recovery: 600, damage: 33, reach: 2.6, half: 40 * DEG, lunge: 2.8, turn: 4, bursts: true },
    // en furie
    unleash: { name: 'Furie', windup: 240, hits: [{ from: 0, to: 90, power: 1 }], chain: 60, recovery: 360, damage: 20, reach: 2.4, half: 100 * DEG, lunge: 0.6, turn: 6, cancel: true },
    fang1: { name: 'Croc gauche', windup: 90, hits: [{ from: 0, to: 60, power: 1 }, { from: 110, to: 170, power: 1 }], chain: 40, recovery: 320, damage: 16, reach: 2.2, half: 60 * DEG, lunge: 0.6, turn: 8, cancel: true },
    fang2: { name: 'Croc droit', windup: 90, hits: [{ from: 0, to: 60, power: 1 }, { from: 110, to: 170, power: 1 }], chain: 40, recovery: 320, damage: 16, reach: 2.2, half: 60 * DEG, lunge: 0.6, turn: 8, cancel: true },
    whirl: { name: 'Tourbillon', windup: 130, hits: [{ from: 0, to: 60, power: 1 }, { from: 120, to: 180, power: 1 }, { from: 240, to: 320, power: 1.6 }], chain: 70, recovery: 380, damage: 17, reach: 2.4, half: 110 * DEG, lunge: 1.2, turn: 6, cancel: true },
    dash: { name: 'Ruée tranchante', windup: 140, hits: [0, 90, 180, 270].map((from) => ({ from, to: from + 60, power: 1 })), chain: 60, recovery: 360, damage: 13, reach: 2.2, half: 80 * DEG, lunge: 4.6, turn: 6, stamina: 6 },
    storm: {
      name: 'Tempête de lames', windup: 240, chain: 360, recovery: 800, damage: 25, reach: 2.6, half: 120 * DEG, lunge: 1.6, turn: 5, armor: true,
      hits: [...[0, 120, 240, 360, 480, 600, 720].map((from) => ({ from, to: from + 60, power: 1 })), { from: 980, to: 1090, power: 5 }],
    },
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
    ...Object.fromEntries(['unleash', 'fang1', 'fang2', 'whirl', 'dash', 'storm'].map((id) => [id, { left: 'cut1', right: 'dance' }])), // la furie vient de finir
  },
  burst: 'rupture',
};
