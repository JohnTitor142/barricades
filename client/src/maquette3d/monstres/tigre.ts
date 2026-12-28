import { TIGRE } from '../../../../shared/src/content/monstres/tigre.ts';
import { type Bete, DUST, STONE, around, bones, both, burst, fangs, front, impact, moves, nothing, waves, zones } from './gestes.ts';
import { type Cue, bone, flat, heading } from '../signatures.ts';

const m = moves(TIGRE, { head: ['head', 1.3], feet: ['hand_L', 'foot_R'] });
const BOLT = 0xfff27a, AZURE = 0x8fd8ff;
/** Des étincelles le long de la crinière pendant qu'elle se charge. */
const crackle = (from: number, to: number): Cue => ({ from, to, every: 45, draw: (fx, on) => {
  const at = bone(on, ['maneA_1', 'maneB_1', 'maneC_1'][Math.floor(Math.random() * 3)], 0.7 * Math.random());
  fx.sparks(at, 3, 7, 0.11, Math.random() < 0.5 ? BOLT : AZURE);
} });

/** Il file si vite qu'il laisse des traits de foudre derrière lui. */
const streaks = (from: number, to: number): Cue => ({ from, to, every: 15, draw: (fx, on) => {
  const way = heading(on);
  for (const name of ['chest', 'hips', 'neck1']) { const at = bone(on, name); fx.bit('streak', { x: at.x + Math.random() - 0.5, y: at.y * (0.4 + 0.7 * Math.random()), z: at.z + Math.random() - 0.5 }, [way.x * 14, 0, way.z * 14], 0.13, 340, Math.random() < 0.5 ? BOLT : AZURE); }
} });
/** Il prend appui ou se pose : la poussière part tout autour. */
const puff = (at: number[]): Cue => ({ at, draw: (fx, on) => fx.roll(flat(on.root.position), 0.7, 1.7 * on.size, 16, { r: 0.45, life: 650 }) });
const stab = both(bones([['head', 0], ['head', 1.5]], 1.1), front(3.7, 1.45));

export const tigre: Bete = {
  name: 'le Tigre-foudre',
  blurb: 'Le chasseur, c’est lui. Il rampe, rôde autour de toi, puis tout part d’un coup. Où il frappe, la foudre retombe une seconde plus tard.',
  voice: { of: 'fauve', rate: 1.1 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.2]], 0.65], [[['jaw', 0.4], ['jaw', 1]], 0.4]], bare: 1.75 },
    queue: { lines: [[[['tail2', 0], ['tail3', 0], ['tail4', 0], ['tail5', 0], ['tail5', 1.4]], 0.45]] },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0], ['head', 0]], 0.85],
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.35]),
    ] },
  }),
  breaks: {
    tête: { layer: 'sabres', cry: 'SABRES BRISÉS !', falls: true, bone: 'head', sound: 'casse_cornes' },
    queue: { layer: 'queue', cry: 'QUEUE TRANCHÉE !', falls: true, bone: 'tail3' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, queue: { name: 'queue', bones: ['tail2'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    patte: m.claw('patte', 'Coup de patte', 'Il lève une patte et fauche aussitôt. Roule, puis frappe la tête : il l’a baissée.', {
      blades: [[['hand_R2', 0.4], ['hand_R', 0.9]]], color: AZURE, discs: both(bones([['hand_R2', 0], ['hand_R', 0.9]], 0.9), front(3.4, 1.5)),
    }),
    griffes: m.claw('griffes', 'Double griffe', 'Il lève une patte, puis l’autre : deux fauchages rapides. Une roulade par patte.', {
      blades: [[['hand_R2', 0.4], ['hand_R', 0.9]], [['hand_L2', 0.4], ['hand_L', 0.9]]], color: BOLT,
      discs: (root, s, ms) => both(bones(ms < 1200 ? [['hand_R2', 0], ['hand_R', 0.9]] : [['hand_L2', 0], ['hand_L', 0.9]], 0.9), front(3.6, 1.7))(root, s, ms, () => false),
    }),
    sabres: m.slam('sabres', 'Sabres', 'Il se dresse, gueule ouverte, et plante ses sabres devant lui. Sors de côté : sa tête reste au sol. Puis la foudre tombe au même endroit.', {
      discs: stab, color: 0xfff0c0, rocks: 14, sounds: [[500, 'gueule'], [985, 'croc']], cues: [fangs([1000], ['head', 1.5], 0xfff0c0)],
    }),
    retenus: m.slam('retenus', 'Sabres retenus', 'Le même départ que les sabres… mais il reste dressé et gronde. Ne roule pas : attends qu’il morde.', {
      discs: stab, color: 0xff7a4a, rocks: 14, sounds: [[500, 'gueule'], [950, '~grogne'], [1685, 'croc']], cues: [fangs([1700], ['head', 1.5], 0xff7a4a), crackle(900, 1500)],
    }),
    flanc: m.bite('flanc', 'Pas de côté', 'Il se coule sur un côté, tout plié : il revient mordre en travers. Roule quand les sabres se lèvent.', {
      r: 1.1, color: AZURE, discs: bones([['chest', 0], ['head', 0], ['head', 1.6]], 1.1),
      sounds: [[0, '~grogne'], [200, 'queue', 1.3]],
      cues: [{ from: 180, to: 700, every: 40, draw: (fx, on) => fx.roll(flat(bone(on, 'chest')), 0.3, 1.4, 4, { r: 0.45, life: 600 }) }],
    }),
    recule: { name: 'Saut arrière', tell: 'Il se dégage d’un bond sans te quitter des yeux. Il ne recule que pour chasser : tiens-toi prêt.', clips: ['recule'], shakes: [], discs: nothing, sounds: [[170, 'envol']], cues: [puff([180, 580])] },
    rodeur: { name: 'Rôdeur', tell: 'Il tourne autour de toi, le ventre au ras du sol. Frappe-le assez fort et il trébuche ; sinon il attaque par ton flanc.', clips: ['rodeur'], shakes: [], discs: nothing, sounds: [[150, '~grogne'], [450, 'pas_monstre'], [930, 'pas_monstre'], [1410, 'pas_monstre'], [1780, '~grogne', 1.2]], cues: [
      { from: 300, to: 1750, every: 90, draw: (fx, on) => { const at = flat(bone(on, Math.random() < 0.5 ? 'foot_L' : 'foot_R')); fx.roll(at, 0.2, 0.7, 3, { r: 0.3, life: 550 }); if (Math.random() < 0.6) fx.sparks({ ...at, y: 0.25 }, 3, 5, 0.1, AZURE); } }, crackle(1500, 2050)] },
    trebuche: { name: 'Trébuché', tell: 'Tu l’as cueilli en pleine course ! Il est à terre deux secondes : frappe la tête.', clips: ['trebuche'], shakes: [330], discs: nothing, sounds: [[20, '~grogne'], [330, 'ecrasement', 1.2], [2100, 'roulade']], cues: [
      { at: [330], draw: (fx, on) => { const at = flat(bone(on, 'chest')); fx.rocks(at, 18, { speed: 7, r: 0.2, spread: on.size, color: STONE }); fx.roll(at, 0.8, 2.6 * on.size, 26, { r: 0.6, life: 900 }); fx.ring({ ...at, y: 0.2 }, 0.6, 3 * on.size, 380, BOLT, { wide: 0.14 }); } }] },
    ruee: m.charge('ruee', 'Ruée éclair', 'Il se tapit, crinière dressée, et frémit. Écarte-toi de côté : il te traverse d’un trait, et la foudre suit sa trace.', {
      r: 1, color: DUST, shakes: [1000], sounds: [[500, 'inspire'], [990, 'queue', 0.8]], cues: [crackle(450, 1000), streaks(1000, 1420)],
    }),
    bond: m.leap('bond', 'Bond foudroyant', 'Il se tapit et saute sur toi. Son ombre se fige : sors-en, puis quitte aussi les trois marques.', {
      color: BOLT, discs: both(bones([['hips', 0], ['chest', 0], ['head', 1]], 1.2), front(3, 2)), cues: [burst([1700], 'foudre')],
    }),
    decharge: m.stomp('decharge', 'Crinière d’orage', 'Il se ramasse, crinière hérissée et crépitante. Quand il se cambre, la foudre éclate tout autour : roule, ou sors du cercle.', {
      r: 4.4, color: BOLT, discs: around(4.4), sounds: [[500, 'inspire'], [1480, 'souffle']], shakes: [1500],
      cues: [crackle(300, 1900), burst([1500], 'foudre'), waves([1500], AZURE), impact([1500], { color: BOLT, flame: 'foudre' }),
        { at: [1500], draw: (fx, on) => { const d = on.discs().at(-1)!; for (let i = 0; i < 10; i++) { const [a, k] = [(i / 10) * 6.3, d.r * (0.35 + 0.6 * Math.random())]; fx.blast({ x: d.x + Math.cos(a) * k, z: d.z + Math.sin(a) * k }, 0.9, false, 'foudre'); } } }],
    }),
    orage: m.slam('orage', 'Chasse à l’orage', 'Blessé, il te traverse trois fois de suite. Une roulade de côté pour chaque ruée ; ensuite il est à bout de souffle.', {
      discs: bones([['hips', 0], ['chest', 0], ['head', 0], ['head', 1.3]], 1), color: BOLT, rocks: 8,
      sounds: [[300, 'inspire'], [1190, 'queue', 0.8], [2340, 'queue', 0.8], [3490, 'queue', 0.8], [4300, 'souffle']],
      cues: [crackle(500, 1200), ...[1200, 2350, 3500].map((t) => streaks(t, t + 310)), puff([1520, 2670, 3820])],
    }),
    fouet: m.tail('fouet', 'Fouet de queue', 'Dans son dos, sa queue s’enroule, puis il se retourne d’un bond en fauchant. Roule à travers, ou saute.', { blade: [['tail2', 0], ['tail5', 1.3]], r: 0.9, color: BOLT }),
    rage: m.rage('Blessé, il hurle, crinière dressée : ce cri ne blesse pas, frappe ! Ensuite il enchaîne sans souffler.', BOLT),
  },
};
