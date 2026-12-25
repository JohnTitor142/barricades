// Lance et grand bouclier : lent à bouger, mais reste au contact. Il bloque de face et riposte au lieu d'esquiver.
import { DEG, type Weapon } from './weapon.ts';

const once = (to: number) => [{ from: 0, to, power: 1 }];

export const LANCE: Weapon = {
  id: 'lance',
  name: 'Lance et bouclier',
  help: 'Clic gauche : estocs, longue portée, à enchaîner · Clic droit maintenu : garde de face (use l’endurance) ; levée au dernier moment, garde parfaite, puis clic gauche : riposte · Arme rangée, clic gauche : ruée',
  drawnSpeed: 4.4,
  sheatheMs: 500,
  dodge: { ms: 440, iframeFrom: 40, iframeTo: 290, distance: 4, stamina: 30, chain: 360 },
  guard: { raiseMs: 60, perfectMs: 260, restMs: 400, half: 75 * DEG, speed: 2.4, turn: 5, chip: 0.12, cost: 0.9, poke: 'poke', counter: 'counter', counterMs: 1000 },
  moves: {
    thrust1: { name: 'Estoc', windup: 240, hits: once(80), chain: 120, recovery: 460, damage: 23, reach: 4.2, half: 9 * DEG, lunge: 0.4, turn: 4 },
    thrust2: { name: 'Estoc haut', windup: 220, hits: once(80), chain: 120, recovery: 460, damage: 23, reach: 4.2, half: 9 * DEG, lunge: 0.4, turn: 4 },
    thrust3: { name: 'Double estoc', windup: 320, hits: [{ from: 0, to: 80, power: 0.8 }, { from: 180, to: 270, power: 1.4 }], chain: 220, recovery: 640, damage: 24, reach: 4.4, half: 10 * DEG, lunge: 0.9, turn: 3 },
    poke: { name: 'Estoc en garde', windup: 260, hits: once(80), chain: 140, recovery: 420, damage: 18, reach: 4, half: 8 * DEG, lunge: 0, turn: 3, guards: true },
    counter: { name: 'Riposte', windup: 140, hits: once(120), chain: 260, recovery: 620, damage: 130, reach: 4.4, half: 36 * DEG, lunge: 3.4, turn: 6, guards: true },
    rush: { name: 'Ruée', windup: 260, hits: [{ from: 0, to: 140, power: 0.7 }, { from: 200, to: 340, power: 0.7 }, { from: 400, to: 520, power: 1.6 }], chain: 180, recovery: 640, damage: 20, reach: 4.2, half: 16 * DEG, lunge: 6, turn: 3, stamina: 20 },
    rupture: { name: 'Rupture', windup: 460, hits: once(120), chain: 280, recovery: 700, damage: 37, reach: 4.5, half: 14 * DEG, lunge: 2, turn: 3, bursts: true },
  },
  drawn: { left: 'thrust1', right: 'thrust1' }, // le clic droit est la garde
  sheathed: { left: 'rush', right: 'rush' },
  next: {
    thrust1: { left: 'thrust2', right: 'thrust2' },
    thrust2: { left: 'thrust3', right: 'thrust3' },
    thrust3: { left: 'thrust1', right: 'thrust1' },
    poke: { left: 'poke', right: 'poke' },
    counter: { left: 'thrust2', right: 'thrust2' },
    rush: { left: 'thrust1', right: 'thrust1' },
    rupture: { left: 'thrust1', right: 'thrust1' },
  },
  burst: 'rupture',
};
