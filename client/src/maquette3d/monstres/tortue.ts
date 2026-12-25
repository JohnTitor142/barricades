import { TORTUE } from '../../../../shared/src/content/monstres/tortue.ts';
import { type Bete, bones, both, burst, front, moves, under, zones } from './gestes.ts';

const m = moves(TORTUE, { head: ['head', 1.7], feet: ['hand_L', 'hand_R'] });
const legs = ['hand_L', 'hand_R', 'foot_L', 'foot_R'];
export const tortue: Bete = {
  name: 'la Tortue-volcan',
  blurb: 'Une montagne qui marche. Son cratère crache, son cou s’allonge d’un coup, et toute sa masse tournoie ou s’abat.',
  voice: { of: 'pierre', rate: 0.6 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.7]], 0.75]], bare: 1.75 },
    carapace: { lines: [[[['hips', 1.2], ['chest', 0.2]], 1.35]], factor: 0.8, bare: 1.5 },
    corps: { lines: [
      [[['neck1', 0], ['neck2', 0], ['neck3', 0], ['head', 0]], 0.65],
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 1.7],
      [[['tail1', 0], ['tail2', 0.6]], 0.35],
      ...legs.map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.55]),
    ] },
  }),
  breaks: {
    carapace: { layer: 'cratere', cry: 'CRATÈRE FENDU !', falls: true, bone: 'chest', sound: 'casse_cornes' },
    tête: { layer: 'bec', cry: 'BEC BRISÉ !', falls: true, bone: 'head', sound: 'casse_cornes' },
  },
  sores: { carapace: { name: 'cratère', bones: ['chest'] }, tête: { name: 'tête', bones: ['head'] }, corps: { name: 'corps', bones: ['spine'] } },
  looks: {
    bec: m.bite('bec', 'Bec télescope', 'La tête rentre sous la carapace : elle va jaillir très loin devant. Écarte-toi de côté.', {
      r: 0.85, color: 0xffa040, discs: both(bones([['neck2', 0], ['neck3', 0], ['head', 0], ['head', 1.9]], 0.85), front(6, 1)),
    }),
    toupie: m.aura('toupie', 'Toupie de basalte', 'Tête et pattes rentrées, elle tournoie : deux chocs tout autour. Deux roulades, ou sors du cercle.', {
      r: 3.7, color: 0xa08a78, cues: [{ from: 1100, to: 2700, every: 45, draw: (fx, on) => {
        const a = on.root.position, t = Math.random() * 6.3, r = 3.2 * on.size;
        fx.sparks({ x: a.x + Math.cos(t) * r, y: 0.3, z: a.z + Math.sin(t) * r }, 3, 14, 0.14, 0xffa040);
        fx.rocks({ x: a.x + Math.cos(t) * r, z: a.z + Math.sin(t) * r }, 1, { speed: 7, r: 0.3 });
      } }],
    }),
    seisme: m.stomp('seisme', 'Chute de la montagne', 'Elle se hisse très haut, pattes en l’air, puis retombe à plat. Roule au moment où elle touche le sol, ou fuis hors du cercle.', { r: 4.1, color: 0xff7a2a, cues: [burst([1750], 'explosion')] }),
    souffle: m.breath('souffle', 'Souffle de braises', 'Le cou se ramasse, la gueule rougeoie : le jet balaie d’un côté à l’autre. Passe derrière le jet, ou roule à travers.', { flame: 'feu', reach: 8, wide: 0.75 }),
    eruption: m.spit('eruption', 'Éruption', 'Elle s’arc-boute et son cratère crache trois fois : la roche tombe sur les ombres. Ne t’arrête pas.', {
      flame: 'explosion', sky: true,
      cues: [{ at: [1300, 1900, 2500], draw: (fx, on) => {
        const at = under('chest', 1)(on.root, on.size, 0, on.broken)[0];
        const top = { x: at.x, y: 4.1 * on.size, z: at.z };
        fx.blast(top, 1.3 * on.size, true, 'explosion');
        fx.sparks(top, 30, 20, 0.2, 0xffd84a);
        fx.rocks({ x: at.x, z: at.z }, 12, { speed: 12, r: 0.3, spread: 3 * on.size });
      } }],
    }),
    rage: m.rage('Fendue, la montagne gronde : ce cri ne blesse pas, frappe ! Ensuite elle enchaîne.', 0xff7a2a),
  },
};
