// Lance et grand bouclier : un mur qui riposte. Lent à bouger, il reste au contact, bloque de face et rend chaque coup : c'est là que sont ses dégâts.
import { DEG, type Weapon } from './weapon.ts';

const once = (to: number) => [{ from: 0, to, power: 1 }];

export const LANCE: Weapon = {
  id: 'lance',
  name: 'Lance et bouclier',
  help: 'Clic droit maintenu : garde de face (use l’endurance), même au milieu d’un estoc. Un coup bloqué, puis clic gauche : Revers · Garde levée au dernier moment : garde parfaite, puis clic gauche trois fois : triple riposte, tes plus gros coups · Clic gauche : estocs, longue portée · Chaque coup bloqué remplit la jauge ; pleine, F : Perce-rempart, tu traverses le monstre · Arme rangée, clic gauche : ruée',
  drawnSpeed: 4.4,
  sheatheMs: 500,
  dodge: { ms: 440, iframeFrom: 40, iframeTo: 290, distance: 4, stamina: 30, chain: 360 },
  guard: { raiseMs: 60, perfectMs: 260, restMs: 400, half: 75 * DEG, speed: 2.4, turn: 5, chip: 0.12, cost: 0.9, poke: 'poke', counter: 'counter', counterMs: 1000, reply: 'reply', replyMs: 700 },
  ultimate: { move: 'drive', block: 0.08, perfect: 0.2 },
  moves: {
    thrust1: { name: 'Estoc', windup: 240, hits: once(80), chain: 120, recovery: 460, damage: 17, reach: 4.2, half: 9 * DEG, lunge: 0.4, turn: 4, cancel: true },
    thrust2: { name: 'Estoc haut', windup: 220, hits: once(80), chain: 120, recovery: 460, damage: 17, reach: 4.2, half: 9 * DEG, lunge: 0.4, turn: 4, cancel: true },
    thrust3: { name: 'Double estoc', windup: 320, hits: [{ from: 0, to: 80, power: 0.8 }, { from: 180, to: 270, power: 1.4 }], chain: 220, recovery: 640, damage: 18, reach: 4.4, half: 10 * DEG, lunge: 0.9, turn: 3, cancel: true },
    reply: { name: 'Revers', windup: 180, hits: once(110), chain: 160, recovery: 520, damage: 52, reach: 4.3, half: 24 * DEG, lunge: 1.4, turn: 5, guards: true },
    poke: { name: 'Estoc en garde', windup: 260, hits: once(80), chain: 140, recovery: 420, damage: 18, reach: 4, half: 8 * DEG, lunge: 0, turn: 3, guards: true },
    counter: { name: 'Riposte', windup: 140, hits: once(110), chain: 90, recovery: 620, damage: 60, reach: 4.4, half: 36 * DEG, lunge: 2.4, turn: 6, guards: true },
    counter2: { name: 'Seconde riposte', windup: 170, hits: once(110), chain: 90, recovery: 620, damage: 60, reach: 4.4, half: 30 * DEG, lunge: 0.8, turn: 5, guards: true },
    counter3: { name: 'Empalement', windup: 380, hits: once(140), chain: 320, recovery: 900, damage: 130, reach: 4.7, half: 26 * DEG, lunge: 1.8, turn: 4, guards: true },
    drive: {
      name: 'Perce-rempart', windup: 620, chain: 420, recovery: 1200, damage: 90, reach: 4.6, half: 180 * DEG, lunge: 12, turn: 2.5, armor: true, guards: true, pierces: true,
      hits: [{ from: 0, to: 100, power: 0.5 }, { from: 180, to: 280, power: 0.5 }, { from: 360, to: 460, power: 0.5 }, { from: 540, to: 640, power: 0.5 }, { from: 760, to: 880, power: 2 }],
    },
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
    reply: { left: 'thrust2', right: 'thrust2' },
    counter: { left: 'counter2', right: 'counter2' },
    counter2: { left: 'counter3', right: 'counter3' },
    counter3: { left: 'thrust1', right: 'thrust1' },
    drive: { left: 'thrust1', right: 'thrust1' },
    rush: { left: 'thrust1', right: 'thrust1' },
    rupture: { left: 'thrust1', right: 'thrust1' },
  },
  burst: 'rupture',
};
