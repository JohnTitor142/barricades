import { SALAMANDRE } from '../../../../shared/src/content/monstres/salamandre.ts';
import { bone, flat } from '../signatures.ts';
import { type Bete, around, bones, burst, fangs, moves, zones } from './gestes.ts';

const m = moves(SALAMANDRE, { head: ['head', 1.7], feet: ['hand_L', 'hand_R', 'foot_L', 'foot_R'] });
const spin = m.of('demitour').spin!;
const boom = m.of('eruption').active[0][0];
export const salamandre: Bete = {
  name: 'la Salamandre',
  blurb: 'Plate, noire et tachée de braise. Elle gobe, glisse sur le ventre, et les poches de son dos explosent.',
  voice: { of: 'behemoth', rate: 1.3 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.6]], 1]] },
    queue: { lines: [[[['tail1', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail5', 1]], 0.55]], factor: 1.1, bare: 1.3 },
    dos: { lines: [[[['hips', 0.6], ['spine', 0.6], ['chest', 0.6]], 0.75]], factor: 1.15, bare: 1.45 },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0], ['head', 0]], 1.35],
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.45]),
    ] },
  }),
  breaks: {
    queue: { layer: 'crete', cry: 'CRÊTE TRANCHÉE !', falls: true, bone: 'tail3', sound: 'casse_queue' },
    dos: { layer: 'poches', cry: 'POCHES CREVÉES !', falls: false, bone: 'spine', sound: 'casse_ailes' },
  },
  sores: { queue: { name: 'queue', bones: ['tail2'] }, dos: { name: 'dos', bones: ['spine'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    gueule: m.slam('gueule', 'Gueule béante', 'Elle recule, la gueule grande ouverte, puis se jette dessus et claque. Roule sur le côté, et punis sa tête à terre.', { color: 0xff6a3a,
      discs: bones([['head', 0], ['head', 1.8]], 1.35), sounds: [[0, '~grogne'], [500, 'gueule'], [900, 'croc']], cues: [fangs([1000], ['head', 1.3])] }),
    souffle: m.breath('souffle', 'Souffle rasant', 'Le menton au sol, elle promène un large souffle de feu. Passe derrière la flamme, ou contre son flanc.', { flame: 'feu', reach: 12, wide: 1.5 }),
    demitour: m.tail('demitour', 'Volte de feu', 'La queue se dresse toute en flammes, puis elle fait demi-tour d’un bond : le feu rase le sol. Roule à travers, au dernier moment.', { blade: [['tail1', 0], ['tail5', 1]], r: 1.1, color: 0xffa02a, chips: 3, shakes: [spin.to - 150],
      cues: [{ from: 200, to: spin.to + 200, every: 35, draw: (fx, on) => {
        for (const n of ['tail2', 'tail3', 'tail4', 'tail5']) { const at = bone(on, n, 0.4); fx.bit('fire', { x: at.x, y: at.y + 0.8 * on.size, z: at.z }, [Math.random() - 0.5, 2 + 2 * Math.random(), Math.random() - 0.5], 0.14 + 0.2 * Math.random(), 420, 0xffffff, 0, 'feu'); }
      } }] }),
    glissade: m.charge('glissade', 'Glissade', 'Elle piétine sur place, puis se jette à plat ventre et glisse jusqu’à toi. Roule loin sur le côté au départ.', { r: 1.6, color: 0x6a4a48 }),
    eruption: m.stomp('eruption', 'Éruption', 'Elle se gonfle et se hisse sur ses pattes en tremblant : les poches de son dos vont éclater. Sors du cercle, ou roule au dernier moment.', { r: 4.3, color: 0xffb02a, flame: 'explosion', discs: around(4.3),
      sounds: [[200, 'inspire'], [boom, 'ecrasement']], cues: [burst([boom], 'explosion'), { at: [boom, boom + 130, boom + 260], draw: (fx, on) => {
        fx.print('scorch', flat(on.root.position), 3.6 * on.size, 3.6 * on.size, Math.random() * 6, 2600, 0x1d1513);
        for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * Math.PI; const c = flat(on.root.position); fx.blast({ x: c.x + Math.cos(a) * 3.8 * on.size, z: c.z + Math.sin(a) * 3.8 * on.size }, 1.3 * on.size, true, 'explosion'); }
      } }, { from: 300, to: boom, every: 90, draw: (fx, on) => { for (const n of ['chest', 'spine', 'hips']) { const at = bone(on, n, 0.5); fx.bit('fire', { x: at.x + Math.random() - 0.5, y: at.y + 1.4 * on.size, z: at.z + Math.random() - 0.5 }, [0, 3, 0], 0.18, 450, 0xffffff, 0, 'explosion'); } } }] }),
    braises: m.spit('braises', 'Semis de braises', 'La queue fouette en l’air et sème des braises qui explosent là où tu étais. Ne t’arrête pas.', { flame: 'explosion', sky: true, cues: [{ at: m.of('braises').shoots!.volleys.map((v) => v.at), draw: (fx, on) => fx.blast(bone(on, 'tail5', 0.8), 1.1 * on.size, false, 'explosion') }] }),
    rage: m.rage('Blessée, elle hurle : ce cri ne blesse pas, frappe ! Ensuite, elle enchaîne.', 0xff8a2a),
  },
};
