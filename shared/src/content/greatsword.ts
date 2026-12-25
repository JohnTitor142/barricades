// Grande épée : lente, engagée, charges à trois niveaux. Encaisse avec la charge d'épaule.
import { DEG, type Weapon } from './weapon.ts';

const once = (to: number) => [{ from: 0, to, power: 1 }];

export const GREATSWORD: Weapon = {
  id: 'epee',
  name: 'Grande épée',
  help: 'Clic gauche : entaille, à maintenir pour charger (3 niveaux), puis à enchaîner · Clic droit : balayage ; pendant une charge, charge d’épaule qui encaisse',
  drawnSpeed: 4.2,
  sheatheMs: 450,
  dodge: { ms: 500, iframeFrom: 40, iframeTo: 290, distance: 5.6, stamina: 25, chain: 420 },
  charge: { at: [0, 350, 750, 1200], power: [1, 1.7, 2.7, 4], max: 1900, overLevel: 2 },
  moves: { // reach = là où arrive la pointe qu'on voit, mesuré par tools/allonge.mjs
    draw: { name: 'Entaille dégainée', windup: 380, hits: once(90), chain: 200, recovery: 700, damage: 34, reach: 3.4, half: 38 * DEG, lunge: 1.4, charges: true, turn: 3 },
    chop: { name: 'Entaille', windup: 420, hits: once(90), chain: 200, recovery: 700, damage: 34, reach: 3.4, half: 38 * DEG, lunge: 0.7, charges: true, turn: 3 },
    strong: { name: 'Entaille puissante', windup: 340, hits: once(110), chain: 240, recovery: 800, damage: 46, reach: 3.2, half: 60 * DEG, lunge: 1, charges: true, turn: 2.5 },
    true: { name: 'Vraie entaille', windup: 420, hits: [{ from: 0, to: 100, power: 0.3 }, { from: 480, to: 600, power: 1 }], chain: 500, recovery: 1300, damage: 75, reach: 3.6, half: 42 * DEG, lunge: 1.8, charges: true, turn: 2 },
    sweep: { name: 'Balayage', windup: 340, hits: once(120), chain: 240, recovery: 560, damage: 26, reach: 3, half: 100 * DEG, lunge: 0.5, turn: 3 },
    rise: { name: 'Remontée', windup: 300, hits: once(100), chain: 260, recovery: 600, damage: 30, reach: 3.1, half: 45 * DEG, lunge: 0.4, turn: 3 },
    tackle: { name: 'Charge d’épaule', windup: 180, hits: once(180), chain: 60, recovery: 380, damage: 14, reach: 1.4, half: 70 * DEG, lunge: 1.8, turn: 0, armor: true },
    rupture: { name: 'Rupture', windup: 520, hits: once(110), chain: 320, recovery: 800, damage: 40, reach: 3.7, half: 26 * DEG, lunge: 2.4, turn: 3, bursts: true },
  },
  drawn: { left: 'chop', right: 'sweep' },
  sheathed: { left: 'draw', right: 'sweep' },
  next: {
    draw: { left: 'strong', right: 'sweep' },
    chop: { left: 'strong', right: 'sweep' },
    strong: { left: 'true', right: 'sweep' },
    true: { left: 'chop', right: 'sweep' },
    sweep: { left: 'chop', right: 'rise' },
    rise: { left: 'strong', right: 'sweep' },
    rupture: { left: 'chop', right: 'sweep' },
  },
  burst: 'rupture',
  tackle: { move: 'tackle', after: { draw: 'strong', chop: 'strong', strong: 'true', true: 'true' } },
};
