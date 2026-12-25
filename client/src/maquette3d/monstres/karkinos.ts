import { KARKINOS } from '../../../../shared/src/content/monstres/karkinos.ts';
import { type Bete, around, bones, both, burst, front, impact, moves, slash, under, zones } from './gestes.ts';

const legs = [1, 2, 3].flatMap((i) => ['L', 'R'].map((s) => `leg${i}_${s}`));
const m = moves(KARKINOS, { head: ['head', 0.9], feet: legs.filter((_, i) => i % 2 === 0) });
export const karkinos: Bete = {
  name: 'le Karkinos',
  blurb: 'Un crabe qui porte une tour en ruine. Une pince énorme qui écrase, et des bulles qui balaient la salle.',
  voice: { of: 'insecte', rate: 0.7 },
  parts: zones({
    tête: { lines: [[[['head', 0], ['head', 0.8]], 0.8]] },
    pinces: { lines: [[[['claw_L1', 0.7], ['claw_L', 0], ['claw_L', 2.1]], 0.75]], bare: 1.2 },
    carapace: { lines: [[[['hips', 0], ['spine', 0], ['chest', 0]], 1.7]], bare: 1.3 },
    corps: { lines: [[[['claw_R1', 0], ['claw_R', 0], ['claw_R', 1.2]], 0.45], ...legs.map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 1.2]], 0.4])] },
  }),
  breaks: {
    pinces: { layer: 'pinces', cry: 'PINCE BRISÉE !', falls: true, bone: 'claw_L2', sound: 'casse_cornes' },
    carapace: { layer: 'carapace', cry: 'LA TOUR S’ÉCROULE !', falls: true, bone: 'chest' },
  },
  sores: { pinces: { name: 'grande pince', bones: ['claw_L'] }, carapace: { name: 'carapace', bones: ['spine'] }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    ecrasement: m.slam('ecrasement', 'Masse de la grande pince', 'La grande pince monte plus haut que la tour, puis tombe devant lui. Écarte-toi de côté : elle reste plantée.', { discs: both(under('claw_L', 2.2, 1.6), bones([['claw_L', 0], ['claw_L', 2.2]], 0.9)), color: 0xff8a5c, rocks: 36 }),
    cisaille: m.claw('cisaille', 'Cisaille', 'La grande pince s’ouvre et fauche, puis la petite répond de l’autre côté. Roule à travers la première, puis encore.', { blades: [[['claw_L', 0], ['claw_L', 2.3]], [['claw_R', 0], ['claw_R', 1.5]]], r: 0.95, color: 0xffd0a0 }),
    crabe: m.tail('crabe', 'Pas de crabe', 'Il se baisse et file de côté, pince au ras du sol, puis repart dans l’autre sens. Saute-le ou roule deux fois.', { blade: [['claw_L', 0], ['claw_L', 2.3]], color: 0xff5c7a, discs: both(bones([['claw_R', 1.2], ['claw_R', 0], ['chest', 0], ['claw_L', 0], ['claw_L', 2.2]], 1), front(1.8, 1.5)), sounds: [[900, 'galop'], [1700, 'galop']], shakes: [1100, 1950], cues: [slash([[1100, 1230], [1950, 2080]], ['claw_L', 0], ['claw_L', 2.3], 0xff5c7a), impact([1230, 2080], { color: 0xff5c7a, rocks: 14 })] }),
    toupie: m.gust('toupie', 'Manège', 'Tu es sur son flanc ou dans son dos : il pivote, pinces ouvertes. Roule à travers, ou éloigne-toi.', { discs: around(5.2), color: 0xffb070, sounds: [[1150, 'queue']] }),
    bulles: m.breath('bulles', 'Jet de bulles', 'Il se gonfle, pinces levées, puis crache un jet de bulles qui balaie. Passe dans son dos ou sur le côté de départ.', { flame: 'eau' }),
    geyser: m.spit('geyser', 'Geyser', 'Les deux pinces au ciel : l’eau retombe là où tu étais. Ne t’arrête pas.', { flame: 'eau', sky: true, cues: [burst([1000, 2500], 'eau')] }),
    rage: m.rage(),
  },
};
