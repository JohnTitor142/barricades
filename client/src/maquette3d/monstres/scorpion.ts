import { SCORPION } from '../../../../shared/src/content/monstres/scorpion.ts';
import { type Bete, moves, under, zones } from './gestes.ts';

const legs = [1, 2, 3, 4].flatMap((i) => ['L', 'R'].map((s) => `leg${i}_${s}`));
const m = moves(SCORPION, { head: ['head', 1], feet: legs.filter((_, i) => i % 3 === 0) });
export const scorpion: Bete = {
  name: 'le Scorpion',
  blurb: 'Bas et cuirassé. Ses pinces fauchent, son dard passe par-dessus sa tête, et il disparaît sous les dalles.',
  voice: { of: 'insecte', rate: 0.9 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 0.9]], 0.55]] },
    pinces: { lines: ['L', 'R'].map((s) => [[[`claw_${s}1`, 0], [`claw_${s}`, 0], [`claw_${s}`, 1.4]], 0.5]), bare: 1.2 },
    queue: { lines: [[[['tail1', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail5', 1.4]], 0.5]] },
    corps: { lines: [[[['hips', 0], ['spine', 0], ['chest', 0], ['head', 0]], 1.1], ...legs.map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.3])] },
  }),
  breaks: {
    pinces: { layer: 'pinces', cry: 'PINCES BRISÉES !', falls: true, bone: 'chest', sound: 'casse_cornes' },
    queue: { layer: 'queue', cry: 'QUEUE TRANCHÉE !', falls: true, bone: 'tail3' },
  },
  sores: { pinces: { name: 'pinces', bones: ['claw_L', 'claw_R'] }, queue: { name: 'queue', bones: ['tail2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    pinces: m.claw('pinces', 'Pinces croisées', 'Une pince s’écarte, fauche, puis l’autre. Roule à travers la première, puis encore.', { blades: [[['claw_R', 0], ['claw_R', 1.8]], [['claw_L', 0], ['claw_L', 1.8]]], r: 0.8, color: 0xc9a2ff }),
    dard: m.slam('dard', 'Dard', 'La queue se replie loin derrière, puis se plante devant lui. Un pas de côté suffit : le dard reste coincé.', { discs: under('tail5', 1.5, 1.6), color: 0xffd21f, flame: 'paralysie' }),
    toupie: m.gust('toupie', 'Toupie', 'Tu es sur son flanc : il tourne sur lui-même, pinces écartées. Roule à travers, ou éloigne-toi.', { r: 4.6, color: 0x9a7fd0, sounds: [[1150, 'queue']] }),
    galerie: m.dig('galerie', 'Galerie', 'Il s’enterre. La terre se soulève au-dessus de lui : quand elle s’arrête sous toi, sors du cercle.', { r: 2.3, color: 0xffb03a }),
    ruee: m.charge('ruee', 'Ruée', 'Pinces en avant, il fonce tout droit. Roule sur le côté au départ.', { r: 1.1 }),
    rage: m.rage(),
  },
};
