import { BASILIC } from '../../../../shared/src/content/monstres/basilic.ts';
import { type Cue, bone, flat, heading } from '../signatures.ts';
import { type Bete, STONE, bones, both, front, gouges, impact, moves, nothing, under, zones } from './gestes.ts';

const m = moves(BASILIC, { head: ['head', 1.75], feet: ['leg1_L', 'leg1_R', 'leg3_L', 'leg3_R'] });
const PALE = 0xb0e8ff, SAND = 0xd8c79a;
const legs = [1, 2, 3].flatMap((i) => ['L', 'R'].map((s) => `leg${i}_${s}`));
const sweep = bones([['neck2', 0], ['head', 0], ['head', 1.9]], 1);
const blade: [[string, number], [string, number]][] = [[['head', -0.6], ['head', 1.9]]];
/** Ses yeux s'allument : deux points pâles qui grossissent, et des anneaux qui se referment dessus. */
const eyes: Cue[] = [
  { from: 350, to: 1560, every: 35, draw: (fx, on, ms) => { const at = bone(on, 'head', 0.8); const k = (ms - 350) / 1200; fx.sparks({ x: at.x, y: at.y + 0.4, z: at.z }, 2, 3 + 5 * k, 0.1 + 0.16 * k, k > 0.7 ? 0xffffff : PALE); } },
  { from: 500, to: 1500, every: 200, draw: (fx, on) => fx.ring(bone(on, 'head', 1), 2.4 * on.size, 0.3, 380, PALE, { way: heading(on), wide: 0.12 }) },
  { at: [1600], draw: (fx, on) => { // l'éclair : tout ce qui est devant lui est balayé
    const [at, way] = [bone(on, 'head', 1), heading(on)];
    for (const i of [0, 1, 2]) fx.ring(at, 0.5, 7 + 2 * i, 520, i ? PALE : 0xffffff, { way, wide: 0.16, drift: 16 + 6 * i, delay: 50 * i });
    for (let i = 0; i < 90; i++) { const a = Math.atan2(way.x, way.z) + 2.4 * (Math.random() - 0.5); const v = 28 + 34 * Math.random(); fx.bit('streak', { x: at.x, y: 0.4 + 2.6 * Math.random(), z: at.z }, [Math.sin(a) * v, 0, Math.cos(a) * v], 0.12, 480, i % 3 ? PALE : 0xffffff); }
  } },
];
/** La poussière sous ses pattes. */
const dust = (at: number[], names = legs): Cue => ({ at, draw: (fx, on) => { for (const n of names) fx.roll(flat(bone(on, n)), 0.2, 0.9 * on.size, 5, { r: 0.4, life: 700 }); } });

export const basilic: Bete = {
  name: 'le Basilic',
  blurb: 'Le gardien de pierre. Long, lourd, patient. Il plante des blocs dans l’arène, et son regard pétrifie : ces blocs te servent autant qu’à lui.',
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
    croc: m.bite('croc', 'Coup de croc', 'Son cou se replie en S, puis la tête part droit devant. Roule, et frappe-la : elle reste basse.', { r: 1, color: SAND, discs: both(bones([['head', 0], ['head', 2]], 1), front(4.6, 1.2)) }),
    happe: m.claw('happe', 'Happée de côté', 'La tête part loin sur sa gauche, gueule ouverte, puis fauche devant lui. Roule à travers.', { blades: blade, r: 1.1, color: PALE, discs: sweep }),
    double: m.claw('double', 'Double happée', 'Il fauche d’un côté, puis revient de l’autre. Une roulade par passage.', { blades: blade, r: 1.1, color: 0x8ff0d0, discs: sweep }),
    retenue: m.claw('retenue', 'Happée retenue', 'Le même départ… mais il reste tordu et siffle, la tête tremblante. Ne roule pas : attends qu’il fauche.', {
      blades: blade, r: 1.1, color: 0xff9a5a, discs: sweep, sounds: [[900, '~grogne', 1.3]],
      cues: [{ from: 900, to: 1600, every: 60, draw: (fx, on) => fx.sparks(bone(on, 'head', 1.5), 2, 4, 0.12, 0xff9a5a) }] }),
    pietine: m.stomp('pietine', 'Piétinement', 'Tu es sur son flanc : il se soulève sur ses six pattes et les abat. Écarte-toi, ou passe devant lui.', {
      color: SAND, sounds: [[250, 'pas_monstre'], [450, 'pas_monstre']], discs: both(...legs.map((n) => under(n, 1.05))), cues: [gouges([900], legs), dust([900])] }),
    fouet: m.tail('fouet', 'Balayage de queue', 'Dans son dos, sa queue s’enroule, puis il se retourne en fauchant. Roule à travers, ou saute.', { blade: [['tail2', 0], ['tail6', 0.9]], r: 0.9, color: SAND }),
    tonneau: m.stomp('tonneau', 'Tonneau', 'Il se ramasse sur un flanc, puis roule sur lui-même. Éloigne-toi. Ses épines brisées, il fait bien moins mal.', { r: 4.4, color: 0x9fdcd8, sounds: [[850, 'queue']], cues: [impact([1260], { rocks: 30 }), gouges([1400], legs)] }),
    volte: { name: 'Volte', tell: 'Tu es dans son dos : il se retourne d’un bloc vers toi, sans te blesser. Reste mobile, la suite arrive.', clips: ['volte'], shakes: [], discs: nothing, sounds: [[0, '~grogne'], [200, 'pas_monstre'], [470, 'pas_monstre'], [740, 'pas_monstre']], cues: [dust([220, 490, 760])] },
    crachat: m.spit('crachat', 'Crachat pétrifiant', 'La tête recule, queue dressée : une pierre, puis trois en éventail. Passe entre elles. Deux se plantent derrière toi : garde ces blocs en tête.', { flame: 'pierre' }),
    ondulation: m.charge('ondulation', 'Ruée ondulante', 'Il se tord en ressort, puis file vers toi. Roule loin sur le côté… ou attire-le dans un bloc.', { r: 1.05, color: 0x8fb0a0 }),
    sonne: { name: 'Sonné', tell: 'Il a foncé dans un bloc ! Il est sonné plus de deux secondes : frappe la tête.', clips: ['sonne'], shakes: [20], discs: nothing, sounds: [[0, 'ecrasement'], [120, '~grogne', 0.8], [2400, 'roulade']], cues: [
      { at: [20], draw: (fx, on) => { const at = flat(bone(on, 'head', 1)); fx.rocks(at, 40, { speed: 11, r: 0.34, spread: 1.4, color: STONE }); fx.ring({ ...at, y: 1.6 }, 0.6, 4 * on.size, 380, 0xffe2b0, { wide: 0.16 }); } },
      { from: 450, to: 2350, every: 90, draw: (fx, on, ms) => { const at = bone(on, 'head', 0.6); const a = ms / 170; fx.sparks({ x: at.x + 1.3 * Math.cos(a), y: at.y + 1.6, z: at.z + 1.3 * Math.sin(a) }, 2, 1.5, 0.14, 0xffe27a); } }] },
    regard: { name: 'Regard de pierre', tell: 'Il se dresse et se fige, ses yeux s’allument. Quand l’éclair part, tourne-lui le dos ou cache-toi derrière un bloc : sinon, tu es à moitié pétrifié. Une roulade casse une partie de la pierre.', clips: ['regard'], shakes: [1600], discs: nothing, sounds: [[100, '~cri', 1.2], [600, 'inspire'], [1580, 'souffle', 1.4]], cues: eyes },
    avalanche: { ...m.spit('avalanche', 'Avalanche', 'Blessé, il frappe le sol : les pierres retombent en trois vagues. Quitte les ombres. Ses épines brisées, il n’y en a plus qu’une.', { flame: 'pierre', sky: true }), heats: [], sounds: [[0, '~cri'], ...[800, 1750, 2700].map((t): [number, string] => [t, 'poings'])], shakes: [800, 1750, 2700],
      cues: [{ at: [800, 1750, 2700], draw: (fx, on) => { const at = flat(bone(on, 'chest', 1)); fx.print('crack', at, 3 * on.size, 3 * on.size, Math.random() * 6, 3000, 0x1f1a18); fx.rocks(at, 26, { speed: 13, r: 0.3, spread: 2, color: STONE }); fx.roll(at, 1, 4 * on.size, 26, { r: 0.7, life: 900 }); fx.ring({ ...at, y: 0.15 }, 1, 6 * on.size, 480, SAND, { wide: 0.12 }); } }] },
    rage: m.rage(),
  },
};
