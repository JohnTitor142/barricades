import { GOLEM } from '../../../../shared/src/content/monstres/golem.ts';
import { type Bete, DUST, STONE, around, bones, burst, front, impact, moves, nothing, under, waves, zones } from './gestes.ts';

const m = moves(GOLEM, { head: ['head', 0.9], feet: ['foot_L', 'foot_R'] });
/** Un bloc flottant (os « nom_1 ») : la zone le suit, même tombé au sol. */
const block = (name: string, r: number): [[string, number][], number] => [[[`${name}_1`, -0.15], [`${name}_1`, 0.3]], r];
const pair = (name: string, r: number) => ['L', 'R'].map((s) => block(`${name}${s}`, r));
export const golem: Bete = {
  name: 'le Golem',
  blurb: 'Des blocs de pierre qui flottent autour d’une braise. Ses poings pèsent des tonnes, et quand il se disloque, il faut fuir.',
  voice: { of: 'pierre', rate: 0.7 },
  parts: zones({
    tête: { lines: [block('tete', 0.45)] },
    noyau: { lines: [block('coeur', 0.55), block('plaque', 0.45)], factor: 1.2, bare: 1.8 },
    poings: { lines: pair('poing', 0.75), bare: 1.25 },
    corps: { lines: [block('bassin', 0.55), block('ventre', 0.45), block('dos', 0.8), ...pair('flanc', 0.45), block('collier', 0.5), ...pair('epaule', 0.55), ...pair('biceps', 0.38), ...pair('bras', 0.48), ...pair('cuisse', 0.38), ...pair('jambe', 0.46), ...pair('pied', 0.5)], factor: 0.9 },
  }),
  breaks: {
    poings: { layer: 'poings', cry: 'POINGS BRISÉS !', falls: true, bone: 'chest', sound: 'casse_cornes' },
    noyau: { layer: 'noyau', cry: 'NOYAU À NU !', falls: true, bone: 'chest', sound: 'casse_ailes' },
  },
  sores: { tête: { name: 'tête', bones: ['tete_1'] }, poings: { name: 'poings', bones: ['poingL_1', 'poingR_1'] }, noyau: { name: 'noyau', bones: ['coeur_1'] }, corps: { name: 'dos', bones: ['dos_1'] } },
  looks: {
    jet: m.spit('jet', 'Jet de blocs', 'Un bloc libre file dans son poing, qu’il arme par-dessus l’épaule : un rocher, puis trois. Passe entre eux.', { flame: 'pierre', discs: nothing }),
    poings: m.slam('poings', 'Marteau de pierre', 'Les deux poings se rejoignent au-dessus de sa tête. Écarte-toi de côté, puis frappe le noyau pendant qu’il se redresse.', {
      discs: (...at) => [...under('poingL_1', 0.9)(...at), ...under('poingR_1', 0.9)(...at), ...front(2.5, 1.3)(...at)], color: 0xffa040, rocks: 52,
    }),
    revers: m.claw('revers', 'Revers de poing', 'Un poing part loin sur le côté et balaie tout le devant. Roule à travers, ou colle-toi à ses jambes.', {
      blades: [[['hand_R2', 0.3], ['hand_R', 1]]], r: 0.8, color: 0xb9a8ff, discs: bones([['hand_R2', 0.3], ['hand_R', 0], ['hand_R', 1.1]], 0.8),
    }),
    eclatement: m.stomp('eclatement', 'Dislocation', 'Ses blocs s’écartent lentement, puis se referment d’un coup : l’onde part. Éloigne-toi, ou roule quand ils claquent.', {
      r: 3.3, color: 0xcfc6b4, sounds: [[900, 'inspire']],
      cues: [{ from: 1200, to: 1800, every: 60, draw: (fx, on) => { const c = on.root.getObjectByName('coeur_1')!.getWorldPosition(on.root.position.clone()); for (let i = 0; i < 3; i++) { const a = Math.random() * 6.3; const from = { x: c.x + 7 * Math.cos(a), y: c.y + 5 * (Math.random() - 0.5), z: c.z + 7 * Math.sin(a) }; fx.bit('streak', from, [(c.x - from.x) * 2.4, (c.y - from.y) * 2.4, (c.z - from.z) * 2.4], 0.14, 380, 0xcfc6b4); } } }, impact([1900], { color: STONE, rocks: 36 })],
    }),
    surchauffe: m.stomp('surchauffe', 'Surchauffe', 'Ramassé sur son noyau, il tremble et rougeoie : tout va sauter. Fuis loin, ou roule au dernier instant. Ensuite il est épuisé.', {
      discs: around(3.7), color: 0xff6a1a, flame: 'explosion',
      cues: [
        { from: 500, to: 2750, every: 70, draw: (fx, on, ms) => { const c = on.root.getObjectByName('coeur_1')!.getWorldPosition(on.root.position.clone()); for (let i = 0; i < 1 + ms / 700; i++) fx.bit('fire', { x: c.x + 2 * (Math.random() - 0.5), y: c.y + 2 * (Math.random() - 0.5), z: c.z + 2 * (Math.random() - 0.5) }, [0, 2 + 3 * Math.random(), 0], 0.2 + 0.25 * (ms / 2750), 450, 0xffffff, 0, 'explosion'); } },
        { at: [1400, 2100], draw: (fx, on) => fx.ring({ x: on.root.position.x, z: on.root.position.z, y: 0.12 }, 3.7 * on.size, 1, 600, 0xff6a1a, { wide: 0.08 }) },
        burst([2800], 'explosion'), waves([2800], 0xffd070),
        { at: [2800], draw: (fx, on) => { for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; fx.blast({ x: on.root.position.x + Math.cos(a) * 2.6 * on.size, z: on.root.position.z + Math.sin(a) * 2.6 * on.size }, 1.1 * on.size, false, 'explosion'); } } },
      ],
    }),
    rage: m.rage('Fissuré, il gronde et ses blocs s’agitent : ce cri ne blesse pas, frappe ! Ensuite, il enchaîne.', DUST),
  },
};
