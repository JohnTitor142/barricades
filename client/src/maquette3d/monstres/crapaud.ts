import { CRAPAUD } from '../../../../shared/src/content/monstres/crapaud.ts';
import { type Bete, STONE, around, bones, both, burst, cloud, fangs, front, impact, moves, nothing, waves, zones } from './gestes.ts';
import { type Cue, bone, flat, heading } from '../signatures.ts';

const m = moves(CRAPAUD, { head: ['head', 1.9], feet: ['hand_L', 'hand_R'] });
const TONGUE: [string, number][] = [['tongue_1', 0], ['tongue_2', 0], ['tongue_3', 0], ['tongue_4', 0], ['tongue_5', 0], ['tongue_6', 0], ['tongue_6', 0.45]];
const PINK = 0xff6f9a, VENOM = 0xb45ae6, LIME = 0xd8f07a;
const maw = both(bones([['head', 0.2], ['head', 1.8]], 1.35), front(3.6, 1.5));
const flop = both(bones([['hips', 0], ['chest', 0], ['head', 1.2]], 1.8), front(0, 2.6));
/** La langue laisse des gouttes roses. */
const drool = (from: number, to: number): Cue => ({ from, to, every: 20, draw: (fx, on) => { const d = on.discs().at(-1)!; fx.sparks({ x: d.x, y: 0.6, z: d.z }, 4, 10, 0.12, PINK); } });
/** Il prend appui : la poussière part derrière lui. */
const hop = (at: number[]): Cue => ({ at, draw: (fx, on) => fx.roll(flat(on.root.position), 0.8, 1.7 * on.size, 14, { r: 0.4, life: 600 }) });
/** De petites bouffées de venin qui fuient de son dos pendant qu'il enfle. */
const leaks: Cue = { from: 700, to: 2380, every: 110, draw: (fx, on, ms) => {
  const at = bone(on, 'puffT_1');
  const k = ms / 2400;
  fx.bit('dust', at, [5 * (Math.random() - 0.5), 1.5 + 2 * Math.random(), 5 * (Math.random() - 0.5)], 0.25 + 0.4 * k, 700, VENOM);
  if (ms > 1300) fx.ring({ ...flat(on.root.position), y: 0.12 }, 4.2 * on.size * 0.97, 4.2 * on.size, 160, VENOM, { wide: 0.05 }); // le bord exact du nuage à venir
} };

export const crapaud: Bete = {
  name: 'le Crapaud',
  blurb: 'Un glouton à l’affût. Tassé, il te suit des yeux, puis explose d’un coup. Sa langue t’attrape et te ramène à sa gueule ; quand il enfle, crève-le.',
  voice: { of: 'behemoth', rate: 1.5 },
  parts: zones({
    tête: { lines: [[[['head', 0.2], ['head', 1.7]], 1.1]], bare: 1.75 },
    dos: { lines: [[[['hips', 0], ['puffT_1', 0], ['chest', 0]], 1.1]], factor: 1.2, bare: 1.5 },
    corps: { lines: [
      [[['hips', 0], ['spine', 0], ['chest', 0], ['head', 0]], 1.5],
      [[['jaw', 0.6], ['jaw', 1.9]], 0.9],
      ...['hand_L', 'hand_R', 'foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0]], 0.5]),
    ] },
  }),
  breaks: {
    tête: { layer: 'couronne', cry: 'COURONNE ARRACHÉE !', falls: true, bone: 'head', sound: 'casse_cornes' },
    dos: { layer: 'pustules', cry: 'PUSTULES CREVÉES !', falls: false, bone: 'chest', sound: 'casse_ailes' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, dos: { name: 'dos', bones: ['spine'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    tete: m.slam('tete', 'Coup de tête', 'Il se tasse et se jette d’un appui, le front en avant. Roule, puis frappe la tête.', {
      discs: bones([['head', 0.2], ['head', 1.9]], 1.2), color: 0xffe2b0, rocks: 8, cues: [hop([580])],
    }),
    gifle: m.claw('gifle', 'Gifle palmée', 'Il lève une patte et fauche, puis l’autre. Roule vers la patte qui frappe : elle passe au-dessus de toi.', {
      blades: [[['hand_R2', 0], ['hand_R', 0.9]], [['hand_L2', 0], ['hand_L', 0.9]]], r: 0.85, color: 0x9fe05a,
    }),
    gobe: m.slam('gobe', 'Grande goulée', 'Il rejette la tête, gueule béante, puis plonge pour avaler devant lui. Sors sur le côté : il reste le nez au sol.', {
      discs: maw, color: 0xff9ab0, sounds: [[600, 'gueule'], [980, 'croc']], cues: [fangs([1000], ['head', 1.8], 0xfff0cc)],
    }),
    retenue: m.slam('retenue', 'Goulée retenue', 'Le même départ que la grande goulée… mais il reste dressé, gueule ouverte, et bave. Ne roule pas : attends qu’il plonge.', {
      discs: maw, color: 0xff5a4a, sounds: [[600, 'gueule'], [1050, '~grogne'], [1680, 'croc']], cues: [fangs([1700], ['head', 1.8], 0xff8a6a), { from: 950, to: 1500, every: 90, draw: (fx, on) => { fx.bit('dust', bone(on, 'jaw', 1.8), [Math.random() - 0.5, -3, Math.random() - 0.5], 0.16, 600, PINK); } }],
    }),
    ruade: m.slam('ruade', 'Ruade', 'Tu es dans son dos : il bascule sur ses pattes avant et ses cuisses se détendent. Écarte-toi, ou roule à travers.', {
      discs: both(bones([['foot_L2', 0], ['foot_L', 0], ['foot_L', 0.8]], 0.95), bones([['foot_R2', 0], ['foot_R', 0], ['foot_R', 0.8]], 0.95), front(-3.4, 1.5)), color: 0xc8b070, rocks: 14,
    }),
    langue: m.slam('langue', 'Coup de langue', 'Sa gorge gonfle : la langue va claquer très loin, tout droit. Un pas de côté. Si elle te touche, elle te ramène à sa gueule : roule aussitôt !', {
      discs: bones(TONGUE, 0.55), color: PINK, rocks: 8, sounds: [[150, 'inspire'], [1090, 'queue', 1.5]], cues: [drool(1070, 1270)],
    }),
    balaie: m.slam('balaie', 'Langue balayée', 'Il tourne la tête d’un côté, langue pendante, puis fauche tout devant lui au ras du sol. Roule à travers, ou saute.', {
      discs: bones(TONGUE, 0.55), color: PINK, rocks: 0, shakes: [], sounds: [[250, '~grogne'], [1190, 'queue', 1.2]], cues: [drool(1190, 1450)],
    }),
    saut: { name: 'Saut de côté', tell: 'Il se dégage d’un bond sans te quitter des yeux. Sa langue suit presque toujours : tiens-toi prêt.', clips: ['saut'], shakes: [], discs: nothing, sounds: [[170, 'envol']], cues: [hop([180, 560])] },
    gonfle: m.aura('gonfle', 'Ventre gonflé', 'Il enfle comme une outre. Frappe-le vite et fort : il crève et s’effondre ! Sinon, sors du cercle avant que le nuage parte.', {
      r: 4.2, color: VENOM, discs: around(4.2), sounds: [[500, 'inspire'], [1500, 'inspire', 1.3]], shakes: [2400],
      cues: [leaks, cloud([2420, 3200], 0x8fd04a, 70), burst([2400], 'poison'), waves([2400], VENOM)],
    }),
    creve: { name: 'Ventre crevé', tell: 'Tu l’as crevé ! Il se vide et reste à plat, la langue pendante. Frappe la tête tant qu’il est sonné.', clips: ['creve'], shakes: [20], discs: nothing, sounds: [[0, 'souffle'], [30, 'ecrasement', 1.3], [700, '~grogne']], cues: [
      { at: [20], draw: (fx, on) => { const at = bone(on, 'puffT_1'); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3; const k = 4 + 9 * Math.random(); fx.bit('dust', at, [Math.cos(a) * k, 2 + 6 * Math.random(), Math.sin(a) * k], 0.3 + 0.4 * Math.random(), 900, i % 3 ? VENOM : LIME); } fx.ring({ ...flat(on.root.position), y: 0.2 }, 1, 4 * on.size, 420, LIME, { wide: 0.14 }); } },
      { from: 100, to: 900, every: 60, draw: (fx, on) => fx.bit('streak', bone(on, 'puffT_1'), [3 * (Math.random() - 0.5), 9, 3 * (Math.random() - 0.5)], 0.12, 420, LIME) },
    ] },
    plat: m.leap('plat', 'Plat ventre', 'Il bondit très haut et te suit. Son ombre se fige : sors de dessous avant qu’il s’aplatisse.', {
      color: LIME, discs: flop, cues: [waves([2400], LIME), impact([2400], { color: LIME, rocks: 20 })],
    }),
    crachat: m.spit('crachat', 'Crachats de venin', 'Trois boules de venin tout droit : passe entre elles. Puis il crache en l’air : quitte les ombres, et ne reste pas dans les nappes.', { flame: 'poison' }),
    bonds: m.slam('bonds', 'Trois bonds', 'Blessé, il t’écrase trois fois de suite. Une roulade pour chaque bond, puis il est à bout de souffle.', {
      discs: flop, color: 0xff9a4a, rocks: 16, sounds: [[850, 'envol'], [1650, 'envol'], [2450, 'envol'], [3400, 'souffle']], cues: [hop([850, 1650, 2450]), waves([1300, 2100, 2900], 0xff9a4a, 2), { at: [3400], draw: (fx, on) => { const [at, way] = [bone(on, 'jaw', 1.6), heading(on)]; for (let i = 0; i < 8; i++) fx.bit('dust', at, [way.x * 4 + Math.random() - 0.5, 1, way.z * 4 + Math.random() - 0.5], 0.4, 900, STONE); } }],
    }),
    rage: m.rage(),
  },
};
