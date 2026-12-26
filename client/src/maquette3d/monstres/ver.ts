import { VER } from '../../../../shared/src/content/monstres/ver.ts';
import type { Cue } from '../signatures.ts';
import { mouth } from '../signatures.ts';
import { type Bete, DUST, STONE, around, bones, both, impact, moves, zones } from './gestes.ts';

const m = moves(VER, { head: ['head', 1.6], feet: [] });
const spine: [string, number][] = [['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0], ['neck2', 0], ['head', 0], ['head', 1.9]];
/** L'aspiration : le sable et les cailloux filent vers la gueule. */
const suck: Cue = { from: 250, to: 1300, every: 30, draw: (fx, on) => {
  const { at, way } = mouth(on);
  for (let i = 0; i < 3; i++) {
    const [d, side, up] = [5 + 7 * Math.random(), 7 * (Math.random() - 0.5), 4 * Math.random() - 2];
    const from = { x: at.x + way.x * d - way.z * side, y: Math.max(0.2, at.y + up), z: at.z + way.z * d + way.x * side };
    fx.bit(i ? 'streak' : 'dust', from, [(at.x - from.x) * 2.6, (at.y - from.y) * 2.6, (at.z - from.z) * 2.6], i ? 0.12 : 0.4, 360, i ? 0xffd9a0 : DUST);
  }
} };
export const ver: Bete = {
  name: 'le Ver des sables',
  blurb: 'Un colosse annelé à trois mâchoires. Il s’abat de tout son long, avale le sable et jaillit sous tes pieds.',
  voice: { of: 'serpent', rate: 0.6 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.7]], 0.8]] },
    queue: { lines: [[[['tail4', 0], ['tail5', 0], ['tail5', 1.8]], 0.55]], bare: 1.2 },
    corps: { lines: [[[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0], ['head', 0]], 0.95], [[['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail4', 0]], 0.65]], factor: 1.15 }, // chair molle entre les anneaux : la tête est loin devant, il faut que le corps vaille le coup
  }),
  breaks: {
    tête: { layer: 'machoires', cry: 'MÂCHOIRES BRISÉES !', falls: true, bone: 'head', sound: 'casse_cornes' },
    queue: { layer: 'queue', cry: 'QUEUE TRANCHÉE !', falls: true, bone: 'tail5' },
  },
  sores: { tête: { name: 'gueule', bones: ['head'] }, queue: { name: 'queue', bones: ['tail4'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    morsure: m.bite('morsure', 'Gueule béante', 'Sa tête recule et les trois mâchoires s’ouvrent : elle claque droit devant. Un pas de côté, puis frappe.', { r: 1.05, color: 0xff8a3a }),
    abat: m.slam('abat', 'Tronc abattu', 'Il se dresse très haut et tangue : il va s’abattre de tout son long. Quitte le couloir, puis punis-le à terre.', { discs: bones(spine, 1.05), color: 0xffd08a, rocks: 50, cues: [impact([1600], { color: 0xffd08a, rocks: 20 })] }),
    plongee: m.dig('plongee', 'Plongée des sables', 'Il s’enfonce. Le sable se soulève au-dessus de lui : quand il s’arrête sous toi, sors du cercle.', { r: 2, color: 0xc8933c }),
    rochers: m.spit('rochers', 'Souffle de pierre', 'Il aspire le sable, puis crache des rochers : trois, un, cinq. Glisse-toi entre deux.', { flame: 'pierre', cues: [suck] }),
    queue: m.tail('queue', 'Coup de dard', 'La queue se replie, dard levé, puis fauche tout autour. Saute-la ou roule à travers.', { blade: [['tail1', 0], ['tail5', 1.8]], r: 0.85, color: STONE, chips: 3, discs: both(bones([['hips', 0], ['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail5', 1.8]], 0.85), around(2)) }),
    rage: m.rage('Blessé, il rugit : ce cri ne blesse pas, frappe ! Ensuite, il enchaîne.', 0xff6a2a),
  },
};
