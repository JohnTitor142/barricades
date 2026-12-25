import { MEDUSE } from '../../../../shared/src/content/monstres/meduse.ts';
import { type Bete, both, bones, burst, front, moves, zones } from './gestes.ts';

const m = moves(MEDUSE, { head: ['head', 1.5], feet: [] });
export const meduse: Bete = {
  name: 'la Méduse',
  blurb: 'Elle flotte, un œil unique sous l’ombrelle. Ses filaments paralysent, ses orages tombent là où tu étais.',
  voice: { of: 'spectre', rate: 1.1 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 1.5]], 1]], factor: 1.4, bare: 1.65 },
    bras: { lines: ['L', 'R'].map((s) => [[[`whip_${s}1`, 0], [`whip_${s}`, 0], [`whip_${s}`, 1.6]], 0.45]), bare: 1.2 },
    corps: { lines: [[[['hips', 0], ['spine', 0], ['chest', 0]], 1.2], ...[0, 2, 4, 6].map((k): [[string, number][], number] => [[[`fil${k}_1`, 0], [`fil${k}_4`, 0.6]], 0.35])] },
  }),
  breaks: {
    tête: { layer: 'ombrelle', cry: 'OMBRELLE PERCÉE !', falls: false, bone: 'head', sound: 'casse_ailes' },
    bras: { layer: 'bras', cry: 'FILAMENTS TRANCHÉS !', falls: true, bone: 'chest', sound: 'casse_queue' },
  },
  sores: { tête: { name: 'ombrelle', bones: ['head'] }, bras: { name: 'filaments', bones: ['whip_L', 'whip_R'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    fouet: m.claw('fouet', 'Double fouet', 'Les deux filaments partent loin derrière, puis claquent devant en se croisant. Roule à travers, ou recule.', { blades: [[['whip_L', 0], ['whip_R', 1.8]]], discs: both(bones([['whip_L', 0], ['whip_L', 1.8]], 0.9), bones([['whip_R', 0], ['whip_R', 1.8]], 0.9), front(3, 1.6)), color: 0xf2d24a }),
    decharge: m.stomp('decharge', 'Décharge', 'Elle s’élève, puis s’affaisse deux fois : la foudre court au sol autour d’elle. Garde une roulade pour la seconde.', { r: 3.6, color: 0xfff27a, cues: [burst([1300, 1900], 'foudre')] }),
    chute: m.leap('chute', 'Chute lente', 'Elle monte et te suit. Son ombre se fige : elle va tomber, sors de dessous.', { discs: front(0, 3.1), color: 0xff8ad8 }),
    bulles: m.spit('bulles', 'Bulles brûlantes', 'Elle souffle des bulles paralysantes : trois, une, trois. Passe entre elles.', { flame: 'paralysie' }),
    orage: m.spit('orage', 'Orage abyssal', 'Filaments au ciel : la foudre tombe là où tu étais. Ne t’arrête pas.', { flame: 'foudre', sky: true }),
    rage: m.rage('Blessée, elle hurle : ce cri ne blesse pas, frappe ! Ensuite, elle enchaîne.', 0xff8ad8),
  },
};
