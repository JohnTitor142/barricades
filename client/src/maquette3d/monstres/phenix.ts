import { PHENIX } from '../../../../shared/src/content/monstres/phenix.ts';
import { type Bete, around, bones, both, burst, front, gouges, moves, slash, under, zones } from './gestes.ts';

const m = moves(PHENIX, { head: ['head', 1.3], feet: ['foot_L', 'foot_R'] });
const wing = (s: string, r: number) => bones([[`wing_${s}1`, 0.3], [`wing_${s}2`, 0], [`wing_${s}3`, 0], [`wing_${s}3`, 1.6]], r);
const [from, to] = PHENIX.sheet.attacks[2].active[0];
const plumes = [0, 1, 2, 3, 4].map((k) => `traine${k}`);
export const phenix: Bete = {
  name: 'le Phénix',
  blurb: 'Un oiseau de feu à la traîne de paon. Il s’embrase, rase le sol ailes ouvertes et jette ses plumes en roue.',
  voice: { of: 'oiseau', rate: 1.2 },
  parts: zones({
    tête: { lines: [[[['head', -0.1], ['head', 1.2]], 0.5]] },
    ailes: { lines: ['L', 'R'].map((s) => [[[`wing_${s}1`, 0.5], [`wing_${s}2`, 0], [`wing_${s}3`, 0], [`wing_${s}3`, 1.3]], 0.5]) },
    queue: { lines: [1, 2, 3].map((k) => [[[`traine${k}_1`, 0.4], [`traine${k}_2`, 0], [`traine${k}_3`, 0], [`traine${k}_3`, 1.8]], 0.4]), bare: 1.25 },
    corps: { lines: [
      [[['neck1', 0], ['neck2', 0], ['neck3', 0], ['neck4', 0], ['head', 0]], 0.4],
      [[['hips', 0], ['spine', 0], ['chest', 0], ['neck1', 0]], 0.7],
      ...['foot_L', 'foot_R'].map((n): [[string, number][], number] => [[[`${n}1`, 0], [`${n}2`, 0], [n, 0], [n, 0.8]], 0.3]),
    ] },
  }),
  breaks: {
    ailes: { layer: 'ailes', cry: 'AILES DÉCHIRÉES !', falls: false, bone: 'chest' },
    queue: { layer: 'queue', cry: 'TRAÎNE TRANCHÉE !', falls: true, bone: 'hips', sound: 'casse_queue' },
  },
  sores: { tête: { name: 'tête', bones: ['head'] }, ailes: { name: 'ailes', bones: ['wing_L2', 'wing_R2'] }, queue: { name: 'traîne', bones: plumes.slice(1, 4).map((n) => `${n}_1`) }, corps: { name: 'corps', bones: ['chest'] } },
  looks: {
    bec: m.bite('bec', 'Coups de bec', 'Le long cou se replie en arrière, puis pique deux fois devant. Roule de côté au premier.', { r: 0.7, color: 0xffd21f }),
    brasier: m.stomp('brasier', 'Embrasement', 'Il s’enroule dans ses ailes et tremble : il va exploser. Sors du cercle, ou roule quand les ailes s’ouvrent.', {
      r: 4.2, color: 0xff8a1f, cues: [burst([1700], 'feu'), { at: [1700], draw: (fx, on) => {
        const at = under('chest', 1)(on.root, on.size, 0, on.broken)[0];
        for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * Math.PI; fx.blast({ x: at.x + Math.cos(a) * 3.2 * on.size, y: 0.8, z: at.z + Math.sin(a) * 3.2 * on.size }, 0.9 * on.size, false, 'feu'); }
      } }, { from: 500, to: 1650, every: 60, draw: (fx, on) => { // les braises sont aspirées vers lui
        const a = on.root.position, t = Math.random() * 6.3, r = 3.6 * on.size;
        fx.bit('fire', { x: a.x + Math.cos(t) * r, y: 0.3 + 2 * Math.random(), z: a.z + Math.sin(t) * r }, [-Math.cos(t) * r * 2, 2, -Math.sin(t) * r * 2], 0.22, 420, 0xffffff, 0, 'feu');
      } }],
    }),
    rasemottes: m.charge('rasemottes', 'Rase-mottes', 'Il dresse les ailes, puis s’aplatit et traverse l’arène au ras du sol. Roule de côté, à travers une aile.', {
      r: 1, color: 0xff8a1f, discs: both(wing('L', 0.45), wing('R', 0.45), bones([['spine', 0], ['chest', 0.3]], 0.7)),
      cues: [slash([[from, to]], ['wing_L2', 0], ['wing_L3', 1.6], 0xffc23d), slash([[from, to]], ['wing_R2', 0], ['wing_R3', 1.6], 0xffc23d),
        { from, to, every: 55, draw: (fx, on) => fx.blast(under('chest', 0.8)(on.root, on.size, 0, on.broken)[0], 0.55 * on.size, false, 'feu') }],
    }),
    eventail: m.spit('eventail', 'La roue de braises', 'Il fait la roue, puis bat des ailes : cinq plumes de feu, puis sept. Glisse entre deux.', { flame: 'feu' }),
    pique: m.leap('pique', 'Comète', 'Il monte en chandelle et te suit. Quand son ombre se fige, il tombe en flammes : sors-en, ou roule.', {
      wings: true, color: 0xff8a1f, flame: 'feu', discs: both(around(1.8), front(2.8, 1.8)), cues: [gouges([2850], ['foot_L', 'foot_R']), burst([2850], 'feu')],
    }),
    rage: m.rage('Blessé, son plumage flambe : ce cri ne blesse pas, frappe ! Ensuite, il enchaîne.', 0xffa21f),
  },
};
