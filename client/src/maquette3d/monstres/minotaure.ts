import { MINOTAURE } from '../../../../shared/src/content/monstres/minotaure.ts';
import { type Bete, DUST, both, bones, front, gouges, moves, slash, zones } from './gestes.ts';

const m = moves(MINOTAURE, { head: ['head', 1.35], feet: ['foot_L', 'foot_R'] });
// La hache : « fer_1 » part du pommeau, « fer_2 » du poing droit jusqu'aux fers, « fer_3 » jusqu'à la pointe.
const blade = bones([['fer_2', 0.9], ['fer_3', 0], ['fer_3', 0.8]], 0.75);
export const minotaure: Bete = {
  name: 'le Minotaure',
  blurb: 'Un buste énorme sur des sabots, une hache de pierre à deux mains. Il frappe lourd, et s’essouffle après sa charge.',
  voice: { of: 'behemoth', rate: 1.35 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.3]], 0.65]], bare: 1.7 },
    hache: { lines: [[[['fer_1', 0], ['fer_2', 0], ['fer_3', 0], ['fer_3', 0.7]], 0.55]] },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['chest', 0.7]], 1],
      ...['hand_L', 'hand_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.42]),
      ...['foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 0.45]], 0.4]),
    ] },
  }),
  breaks: {
    tête: { layer: 'cornes', cry: 'CORNES BRISÉES !', falls: true, bone: 'head', sound: 'casse_cornes' },
    hache: { layer: 'hache', cry: 'HACHE FENDUE !', falls: true, bone: 'hand_R', sound: 'casse_cornes' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, hache: { name: 'poings', bones: ['hand_R', 'hand_L'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    hache: m.slam('hache', 'Hache du bourreau', 'Il lève sa hache très haut et se cambre : elle va fendre le sol devant lui. Pas de côté, puis frappe tant qu’elle est plantée.', {
      discs: both(blade, front(3.3, 1.1)), color: 0xffa838, rocks: 40,
      cues: [slash([[1400, 1500]], ['fer_2', 0.4], ['fer_3', 0.8], 0xffa838, 200), gouges([1400], ['fer_3'])],
    }),
    fauche: m.claw('fauche', 'Fauche double', 'La hache part de côté et fauche à plat, puis revient en revers. Roule à travers les deux, ou recule loin.', { blades: [[['fer_2', 0], ['fer_3', 0.8]]], r: 0.8, color: 0xff5a30 }),
    tournoiement: m.gust('tournoiement', 'Grand tour', 'Il arme sa hache loin en arrière, puis tourne sur lui-même. Roule à travers, ou sors du cercle.', {
      r: 3.5, color: 0xffe6b0, sounds: [[1100, 'queue']], cues: [slash([[1150, 1600]], ['fer_2', 0], ['fer_3', 0.8], 0xffe6b0, 100)],
    }),
    charge: m.charge('charge', 'Cornes basses', 'Il gratte le sol, tête baissée, et fonce. Roule sur le côté : il s’arrête plié en deux, à bout de souffle.', {
      r: 1.2, color: 0xc0784a,
      cues: [{ from: 2800, to: 4400, every: 430, draw: (fx, on) => { const at = on.root.getObjectByName('jaw')!.localToWorld(on.root.position.clone().set(0, 0.8, 0)); for (let i = 0; i < 10; i++) fx.bit('dust', at, [3 * (Math.random() - 0.5), Math.random() - 0.3, 3 * (Math.random() - 0.5)], 0.3, 600, 0xe8e4dc); } }],
    }),
    bond: m.leap('bond', 'Bond du fendeur', 'Il saute, hache levée, et te suit. Son ombre se fige : sors-en, le sol éclate devant lui.', { discs: both(blade, front(3, 2)), color: DUST }),
    rage: m.rage(),
  },
};
