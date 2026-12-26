// Grande épée : lente, lourde, tout est dans la CHARGE (demande du 26/12/2026). Un coup sec ne vaut presque rien ; une charge pleine, dix fois plus.
// Elle se prépare avant l'ouverture, et peut se lâcher dans l'attaque du monstre pour la briser : le duel de force.
import { DEG, type Weapon } from './weapon.ts';

/** La lame prend son élan pendant `from` ms, puis elle touche jusqu'à `to`. */
const once = (from: number, to: number) => [{ from, to, power: 1 }];

export const GREATSWORD: Weapon = {
  id: 'epee',
  name: 'Grande épée',
  help: 'Clic gauche : entaille faible, à maintenir pour charger (3 niveaux, jusqu’à 10 fois plus fort), puis à enchaîner · Clic droit : balayage ; pendant une charge, charge d’épaule qui encaisse et garde la moitié de la charge · Duel de force : lâche une charge au moment où le monstre frappe, son attaque se brise ; à pleine charge, il est renversé · F : jauge pleine, le Brise-montagne',
  drawnSpeed: 4.2,
  sheatheMs: 450,
  dodge: { ms: 500, iframeFrom: 40, iframeTo: 290, distance: 5.6, stamina: 25, chain: 420 },
  heavy: true,
  charge: { at: [0, 350, 750, 1200], power: [1, 2.6, 5.6, 10], max: 1900, overLevel: 2 },
  clash: { level: 1, ms: 260, half: 80 * DEG, prime: 750 },
  ultimate: { move: 'cross', fill: [0, 0.05, 0.11, 0.2], preshot: 0.08, clash: 0.25 },
  moves: { // reach = là où arrive la pointe qu'on voit, mesuré par tools/allonge.mjs
    draw: { name: 'Entaille dégainée', windup: 500, hits: once(80, 170), chain: 360, recovery: 950, damage: 19, reach: 3.4, half: 38 * DEG, lunge: 1.4, charges: true, turn: 3 },
    chop: { name: 'Entaille', windup: 540, hits: once(80, 170), chain: 360, recovery: 950, damage: 19, reach: 3.4, half: 38 * DEG, lunge: 0.7, charges: true, turn: 3 },
    strong: { name: 'Entaille puissante', windup: 480, hits: once(80, 190), chain: 400, recovery: 1050, damage: 26, reach: 3.2, half: 60 * DEG, lunge: 1, charges: true, turn: 2.5 },
    true: { name: 'Vraie entaille', windup: 540, hits: [{ from: 50, to: 150, power: 0.3 }, { from: 620, to: 740, power: 1 }], chain: 620, recovery: 1500, damage: 43, reach: 3.6, half: 42 * DEG, lunge: 1.8, charges: true, turn: 2 },
    sweep: { name: 'Balayage', windup: 420, hits: once(60, 200), chain: 340, recovery: 750, damage: 14, reach: 3, half: 100 * DEG, lunge: 0.5, turn: 3 },
    rise: { name: 'Remontée', windup: 400, hits: once(60, 180), chain: 340, recovery: 750, damage: 16, reach: 3.1, half: 45 * DEG, lunge: 0.4, turn: 3 },
    tackle: { name: 'Charge d’épaule', windup: 180, hits: [{ from: 0, to: 180, power: 1 }], chain: 60, recovery: 380, damage: 10, reach: 1.4, half: 70 * DEG, lunge: 1.8, turn: 0, armor: true },
    rupture: { name: 'Rupture', windup: 600, hits: once(60, 150), chain: 400, recovery: 950, damage: 40, reach: 3.7, half: 26 * DEG, lunge: 2.4, turn: 3, bursts: true, blunt: 0.45 },
    cross: { name: 'Brise-montagne', windup: 700, hits: [{ from: 70, to: 190, power: 0.35 }, { from: 720, to: 850, power: 1 }], chain: 750, recovery: 1600, damage: 460, reach: 3.7, half: 65 * DEG, lunge: 2.6, turn: 2.5, armor: true },
  },
  drawn: { left: 'chop', right: 'sweep' },
  sheathed: { left: 'draw', right: 'sweep' },
  next: {
    draw: { left: 'strong', right: 'sweep' },
    chop: { left: 'strong', right: 'sweep' },
    strong: { left: 'true', right: 'sweep' },
    true: { left: 'chop', right: 'sweep' },
    sweep: { left: 'strong', right: 'rise' },
    rise: { left: 'strong', right: 'sweep' },
    rupture: { left: 'chop', right: 'sweep' },
    cross: { left: 'chop', right: 'sweep' },
  },
  burst: 'rupture',
  tackle: { move: 'tackle', after: { draw: 'strong', chop: 'strong', strong: 'true', true: 'true' }, keep: 0.5 },
};
