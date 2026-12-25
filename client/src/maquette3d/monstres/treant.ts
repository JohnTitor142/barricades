import { TREANT } from '../../../../shared/src/content/monstres/treant.ts';
import { type Bete, DUST, around, bones, burst, front, gouges, impact, inTurn, moves, nothing, under, zones } from './gestes.ts';

const m = moves(TREANT, { head: ['head', 1], feet: ['foot_L', 'foot_R'] });
const arm = (s: string): [string, number][] => [[`hand_${s}1`, 1], [`hand_${s}2`, 0], [`hand_${s}`, 0], [`hand_${s}`, 0.9]];
// Les racines : trois près de lui (2,8 unités devant), puis trois plus loin (4,6). « z » est devant lui.
const near = [front(2.8, 0.85), front(2.55, 0.75, 1), front(2.55, 0.75, -1)];
const far = [front(4.65, 0.85), front(4.35, 0.75, 1.05), front(4.35, 0.75, -1.05)];
export const treant: Bete = {
  name: 'le Tréant',
  blurb: 'Un arbre plus vieux que les murs. Lent, mais ses branches portent loin et ses racines sortent sous tes pieds.',
  voice: { of: 'pierre', rate: 0.9 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1]], 0.85]], bare: 1.7 },
    bras: { lines: ['L', 'R'].map((s) => [arm(s), 0.38]) },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['chest', 0.8]], 0.85],
      ...['foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 0.6]], 0.42]),
    ] },
  }),
  breaks: {
    bras: { layer: 'bras', cry: 'BRANCHES BRISÉES !', falls: true, bone: 'chest', sound: 'casse_cornes' },
    tête: { layer: 'couronne', cry: 'COURONNE DÉPOUILLÉE !', falls: true, bone: 'head', sound: 'casse_ailes' },
  },
  sores: { bras: { name: 'branches', bones: ['hand_L2', 'hand_R2'] }, tête: { name: 'visage', bones: ['head'] }, corps: { name: 'tronc', bones: ['chest'] } },
  looks: {
    gifle: m.claw('gifle', 'Gifle de branche', 'Une branche part très loin derrière lui, puis balaie tout le devant. Roule à travers, ou passe tout contre le tronc.', {
      blades: [[['hand_R2', 0], ['hand_R', 1]]], r: 0.7, color: 0xd9a05a, discs: bones([['hand_R2', 0], ['hand_R', 0], ['hand_R', 1.1]], 0.7),
    }),
    racines: m.slam('racines', 'Racines', 'Il plante ses branches dans le sol : les racines jaillissent devant lui, près puis loin. Écarte-toi sur le côté.', {
      discs: inTurn([2000, (...at) => near.flatMap((f) => f(...at))], [Infinity, (...at) => far.flatMap((f) => f(...at))]), color: 0x8fdc5a, rocks: 40,
      cues: [{ at: [950], draw: (fx, on) => { for (const n of ['hand_L', 'hand_R']) { const p = under(n, 1)(on.root, on.size, 0, () => false)[0]; fx.roll({ x: p.x, z: p.z }, 0.3, 2, 16, { r: 0.5, life: 900 }); } } }],
    }),
    abattre: m.slam('abattre', 'Chêne abattu', 'Les deux branches montent au ciel, puis s’écrasent devant lui. Pas de côté, et frappe pendant qu’il les dégage.', {
      discs: (...at) => [...bones([['hand_L', 0], ['hand_L', 1]], 0.85)(...at), ...bones([['hand_R', 0], ['hand_R', 1]], 0.85)(...at), ...front(2.6, 1.5)(...at)], color: 0xf0c060, cues: [gouges([1500], ['hand_L', 'hand_R'])],
    }),
    secousse: m.stomp('secousse', 'Couronne secouée', 'Il se tord d’un côté, de l’autre : tout ce qui pend va tomber autour de lui. Roule au dernier moment ou éloigne-toi.', {
      r: 3.3, color: 0xff8a2a,
      cues: [
        { from: 450, to: 2300, every: 70, draw: (fx, on) => { const top = on.root.getObjectByName('head')!.localToWorld(on.root.position.clone().set(0, 1.4, 0)); for (let i = 0; i < 3; i++) fx.bit('streak', { x: top.x + 8 * (Math.random() - 0.5), y: top.y + 2 * Math.random(), z: top.z + 8 * (Math.random() - 0.5) }, [6 * (Math.random() - 0.5), -4 - 4 * Math.random(), 6 * (Math.random() - 0.5)], 0.3, 700, [0xe2742a, 0xb23824, 0xf0b432][i]); } },
        impact([1900], { color: 0xff8a2a, rocks: 30 }),
      ],
      discs: around(3.3),
    }),
    spores: m.spit('spores', 'Spores dormantes', 'Couronne au ciel, il souffle trois nuées : elles retombent là où tu étais. Ne t’arrête pas, elles endorment.', { flame: 'sommeil', sky: true, discs: nothing, cues: [burst([2600, 3200, 3800], 'sommeil')] }),
    rage: m.rage('Blessé, il rugit et ses racines se dressent : ce cri ne blesse pas, frappe ! Ensuite, il enchaîne.', DUST),
  },
};
