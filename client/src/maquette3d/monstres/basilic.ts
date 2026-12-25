import { BASILIC } from '../../../../shared/src/content/monstres/basilic.ts';
import { bone } from '../signatures.ts';
import { type Bete, cloud, gouges, impact, moves, zones } from './gestes.ts';

const m = moves(BASILIC, { head: ['head', 1.75], feet: ['leg1_L', 'leg1_R', 'leg3_L', 'leg3_R'] });
const legs = [1, 2, 3].flatMap((i) => ['L', 'R'].map((s) => `leg${i}_${s}`));
export const basilic: Bete = {
  name: 'le Basilic',
  blurb: 'Six pattes, une couronne d’os, des yeux pâles. Son souffle endort, il crache de la pierre, et il roule comme un tronc.',
  voice: { of: 'serpent', rate: 0.9 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.7]], 0.75]], bare: 1.75 },
    dos: { lines: [[[['hips', 1], ['spine', 1], ['chest', 1]], 0.55]], factor: 1.1, bare: 1.4 },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0], ['head', 0]], 1],
      [[['tail1', 0], ['tail3', 0], ['tail5', 0], ['tail6', 0.9]], 0.35],
      ...legs.map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.3]),
    ] },
  }),
  breaks: {
    tête: { layer: 'couronne', cry: 'COURONNE BRISÉE !', falls: true, bone: 'head', sound: 'casse_cornes' },
    dos: { layer: 'epines', cry: 'ÉPINES BRISÉES !', falls: true, bone: 'spine', sound: 'casse_cornes' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, dos: { name: 'dos', bones: ['spine'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    happe: m.claw('happe', 'Happée de côté', 'La tête part loin sur un côté, gueule ouverte, puis fauche devant lui. Roule à travers, ou recule.', { blades: [[['head', -0.6], ['head', 1.9]]], r: 1.1, color: 0xb0e8ff }),
    regard: m.breath('regard', 'Regard endormant', 'Il se dresse, les yeux grands, et balance la tête : un souffle qui endort balaie devant lui. Passe sur le côté ou sous son menton.', { flame: 'sommeil', reach: 12.5, wide: 1.15, cues: [
      cloud([1400, 2350], 0xa9bcff, 120),
      { from: 250, to: 1300, every: 110, draw: (fx, on) => fx.ring(bone(on, 'head', 0.9), 0.3, 2.2 * on.size, 400, 0xb0e8ff, { way: bone(on, 'head', 2).sub(bone(on, 'head')).normalize(), wide: 0.14, drift: 3 }) }] }),
    tonneau: m.stomp('tonneau', 'Tonneau', 'Trop près : il se ramasse sur un flanc, puis roule sur lui-même, pattes écartées. Éloigne-toi, ou roule au dernier moment.', { r: 4.4, color: 0x9fdcd8, sounds: [[850, 'queue']], cues: [impact([1260], { rocks: 30 }), gouges([1400], legs)] }),
    crachat: m.spit('crachat', 'Crachat pétrifiant', 'La tête recule, queue dressée : un bloc de pierre, puis trois en éventail. Passe entre eux.', { flame: 'pierre' }),
    ondulation: m.charge('ondulation', 'Ruée ondulante', 'Il se tord en ressort, puis file vers toi en serpentant. Roule loin sur le côté au départ.', { r: 1.3, color: 0x8fb0a0 }),
    rage: m.rage(),
  },
};
