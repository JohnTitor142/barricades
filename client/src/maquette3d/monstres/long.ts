import { LONG } from '../../../../shared/src/content/monstres/long.ts';
import { type Bete, bones, moves, zones } from './gestes.ts';

const m = moves(LONG, { head: ['head', 2.2] });
const SPINE = ['neck1', 'chest', 'spine', 'hips', 'tail1', 'tail2', 'tail3', 'tail4'].map((n): [string, number] => [n, 0]);
export const long: Bete = {
  name: 'le Long',
  blurb: 'Un dragon-fleuve. Son corps ondule au ras du sol : c’est là qu’on le frappe, tant que la tête est haute.',
  voice: { of: 'serpent', rate: 0.7 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 2.2]], 0.7]], bare: 1.75 },
    queue: { lines: [[[['tail4', 0], ['tail5', 0], ['tail6', 0], ['tail7', 0], ['tail7', 1.2]], 0.5]] },
    corps: { lines: [[[['neck1', 0], ['neck2', 0], ['head', 0]], 0.6], [[['chest', 0], ['spine', 0], ['hips', 0], ['tail1', 0], ['tail2', 0], ['tail3', 0], ['tail4', 0]], 0.85]] },
  }),
  breaks: {
    tête: { layer: 'bois', cry: 'BOIS BRISÉS !', falls: true, bone: 'head' },
    queue: { layer: 'queue', cry: 'QUEUE TRANCHÉE !', falls: true, bone: 'tail5', sound: 'casse_queue' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, queue: { name: 'queue', bones: ['tail5'] }, corps: { name: 'corps', bones: ['spine'] } },
  looks: {
    gueule: m.bite('gueule', 'Gueule du fleuve', 'Le cou se replie très haut, gueule ouverte : il va happer loin devant. Roule de côté.', { r: 0.85 }),
    anneau: m.stomp('anneau', 'Anneau du fleuve', 'Il s’enroule sur lui-même, puis se détend d’un tour : tout ce qui est près est balayé. Roule au moment où il se détend.', { r: 4.6, color: 0x7fe8ff }),
    fouet: m.tail('fouet', 'Panache', 'La queue s’enroule d’un côté, puis fauche derrière lui de l’autre. Ne reste pas à sa hauteur.', { blade: [['tail3', 0], ['tail7', 1.6]], r: 0.7, color: 0xf6f0e0 }),
    jet: m.breath('jet', 'Jet du fleuve', 'Il gonfle le cou, tête sur un côté, puis balaie l’arène d’un jet d’eau. Cours dans son sens, ou glisse-toi sous le cou.', { flame: 'eau', reach: 10 }),
    traverse: m.charge('traverse', 'Traversée', 'Il se tasse, puis file droit devant : tout son corps suit. Roule sur le côté, pas en arrière.', { discs: bones([['head', 2], ['head', 0], ...SPINE], 0.95), color: 0x7fe8ff }),
    deluge: m.spit('deluge', 'Déluge', 'Dressé, il souffle vers le ciel : l’eau retombe là où tu étais. Ne t’arrête pas de courir.', { flame: 'eau', sky: true }),
    rage: m.rage('Blessé, il hurle : ce cri ne blesse pas, frappe ! Ensuite, il enchaîne.', 0x7fe8ff),
  },
};
