// Le bourg : une rivière qui serpente, un village sur chaque rive, trois ponts. Mètres ; angles : voir ville.ts.
// Chaque lieu est décrit dans son propre repère, façade vers l'avant (z positif), puis posé et tourné d'un bloc.
import { type Floor, type Point, type Solid, type Station, type Town, type Villager, curve, fromLocal } from '../ville.ts';

const [WOOD, DARK, STONE, GRASS] = ['7a5638', '5a3d28', '6d655b', '56663f'];

// ---- La rivière
const MIDDLE = curve([[-200, -40], [-130, -22], [-95, -6], [-70, 6], [-46, 12], [-24, 6], [0, 2], [22, -4], [44, -2], [66, 10], [95, 16], [140, 8], [200, 30]]);
const flow = (i: number): Point => { // le sens du courant
  const [[ax, az], [bx, bz]] = [MIDDLE[Math.max(0, i - 1)], MIDDLE[Math.min(MIDDLE.length - 1, i + 1)]];
  const far = Math.hypot(bx - ax, bz - az);
  return [(bx - ax) / far, (bz - az) / far];
};
const side = (way: 1 | -1): Point[] => MIDDLE.map(([x, z], i) => { const [a, b] = flow(i); const half = 5.4 + 0.8 * Math.sin(i * 0.9 + way); return [x - way * b * half, z + way * a * half]; });
const river = { north: side(-1), south: side(1) };
const along = (edge: Point[]) => edge.filter(([x]) => Math.abs(x) < 62);

/** Un pont, posé en travers du courant à cet endroit. */
function bridge(x: number, name: string, wide: number, rise: number, tint: string): Floor[] {
  const i = MIDDLE.reduce((best, p, k) => (Math.abs(p[0] - x) < Math.abs(MIDDLE[best][0] - x) ? k : best), 0);
  const [a, b] = flow(i);
  const turn = (Math.atan2(-b, a) * 180) / Math.PI;
  const at = (z: number) => fromLocal(MIDDLE[i], turn, 0, z);
  return [
    { name, type: 'ramp', at: at(-9), wide, deep: 4, turn, y: 0, end: rise, tint },
    { name, type: 'bridge', at: at(0), wide, deep: 14, turn, y: rise, tint },
    { name, type: 'ramp', at: at(9), wide, deep: 4, turn, y: rise, end: 0, tint },
  ];
}

// ---- De quoi poser les choses
const box = (at: Point, turn: number, wide: number, deep: number, y: number, top: number, name: string, more: Partial<Solid> = {}): Solid => ({ name, kind: 'box', at, wide, deep, turn, y, top, tint: WOOD, ...more } as Solid);
/** Le repère d'un lieu : `spot(x, z)` donne un point de la carte. */
const frame = (at: Point, turn: number, y = 0) => ({
  spot: (x: number, z: number) => fromLocal(at, turn, x, z),
  put: (name: string, x: number, z: number, wide: number, deep: number, high: number, more: Partial<Solid> = {}, base = 0) => box(fromLocal(at, turn, x, z), turn, wide, deep, y + base, y + base + high, name, more),
  /** Bâtiment dont la façade est au point d'origine. */
  house: (name: string, look: Solid['look'], wide: number, deep: number, high: number, tint: string) => box(fromLocal(at, turn, 0, -deep / 2), turn, wide, deep, y, y + high, name, { kind: 'house', look, tint }),
  station: (id: string, name: string, x: number, z: number, text: string): Station => ({ id, name, at: [...fromLocal(at, turn, x, z), y], text }),
  who: (name: string, x: number, z: number, hello: string, wear: Villager['wear'], color: string, hair: string, size = 1): Villager => ({ name, at: [...fromLocal(at, turn, x, z), y], turn, hello, wear, color, hair, size }),
});
const lamp = (x: number, z: number, y = 0) => box([x, z], 0, 0.4, 0.4, y, y + 3.6, 'Lanterne', { look: 'lanterne' });
const pine = (x: number, z: number, high = 9, y = 0) => box([x, z], 0, 0.8, 0.8, y, y + high, 'Sapin', { kind: 'tree' });
const barrel = (x: number, z: number) => box([x, z], 0, 1.2, 1.2, 0, 1.5, 'Tonneau', { look: 'tonneau' });
const bench = (x: number, z: number, turn: number, y = 0) => box([x, z], turn, 3, 0.8, y, y + 0.7, 'Banc');
const round = (x: number, z: number, r: number): Point[] => Array.from({ length: 6 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 3), z + r * Math.sin((i * Math.PI) / 3)]);
const home = (x: number, z: number, turn: number, wide: number, deep: number, high: number, tint: string) => frame([x, z], turn).house('Maison', 'maison', wide, deep, high, tint);

const guild = frame([3, -40], -5, 3);
const gate = frame([16.6, -38], -28, 3);
const board = frame([-11.5, -38], 28, 3);
const tavern = frame([-14, -17], 55);
const forge = frame([-12, 19], 65);
const store = frame([-9, 33], 105);
const shop = frame([17, 21], -80);
const mill = frame([12.5, 11.6], 12);

export const BOURG: Town = {
  name: 'Bourg des chasseurs',
  player: { height: 2.44, radius: 0.4, step: 0.35 },
  start: [4, 30, 0],
  river,
  floors: [
    { name: 'Rive de la guilde', y: 0, tint: GRASS, outline: [...along(river.north), [67, -8], [64, -28], [52, -42], [36, -48], [23, -56], [2, -58], [-18, -55], [-32, -46], [-50, -44], [-64, -30], [-67, -10]] },
    { name: 'Rive des artisans', y: 0, tint: GRASS, outline: [...along(river.south), [68, 20], [66, 40], [52, 50], [32, 55], [8, 57], [-14, 58], [-36, 57], [-54, 48], [-66, 34], [-67, 18]] },
    ...bridge(0, 'Grand pont', 5.4, 1.2, '8d8272'), ...bridge(-42, 'Pont des quais', 3.2, 0.8, WOOD), ...bridge(46, 'Pont du moulin', 3.2, 0.8, WOOD),
    { name: 'Terrasse de la guilde', y: 3, tint: '746a5e', outline: [[-17, -30], [-10, -26.5], [-2, -25], [8, -25], [17, -27], [23, -33], [22, -44], [12, -50], [-8, -50], [-19, -43]] },
    { name: 'Escalier de la guilde', type: 'stairs', at: [3, -21.6], wide: 9, deep: 7.6, turn: 0, y: 3, end: 0, tint: '8d8272' },
    { name: 'Belvédère', y: 4, tint: '746a5e', outline: [[42, 24], [50, 19], [60, 21], [62, 32], [56, 40], [46, 39], [41, 32]] },
    { name: 'Montée du belvédère', type: 'stairs', at: [37.4, 27.5], wide: 5, deep: 9, turn: -97.1, y: 4, end: 0, tint: '8d8272' },
    { name: 'Ponton', type: 'bridge', at: [-27.5, 11.6], wide: 2.6, deep: 6, turn: 14, y: 0.1, tint: WOOD },
  ],
  solids: [
    // Rive nord : la guilde sur sa butte, dans l'axe du grand pont.
    guild.house('Guilde', 'guilde', 16, 6.5, 12, '8a5a44'), guild.put('Comptoir', 0, 2.9, 8, 1, 1.3, { look: 'comptoir' }),
    guild.put('Poteau', -5, 4.1, 0.4, 0.4, 3.6, { tint: DARK }), guild.put('Poteau', 5, 4.1, 0.4, 0.4, 3.6, { tint: DARK }),
    gate.put('Portail', -2.3, 0, 1.6, 1.6, 7.4, { tint: '6a6470' }), gate.put('Portail', 2.3, 0, 1.6, 1.6, 7.4, { tint: '6a6470' }),
    gate.put('Portail', 0, 0, 7, 2, 1.6, { tint: '6a6470' }, 7.4), gate.put('Voile du portail', 0, 0, 3, 0.4, 7.4, { look: 'voile' }),
    board.put('Panneau des primes', 0, 0, 4, 0.4, 3.6, { look: 'panneau', tint: DARK }),
    tavern.house('Taverne', 'taverne', 11, 7.5, 11, 'a5835a'), tavern.put('Table', -3.6, 2.6, 2.4, 1.3, 1.1), tavern.put('Tonneau', 4.4, 0.8, 1.2, 1.2, 1.5, { look: 'tonneau' }),
    // Rive sud : les artisans autour de la place du marché.
    forge.house('Forge', 'forge', 10, 5.5, 9, STONE), forge.put('Foyer', -3.2, 1.1, 2.6, 2.1, 1.3, { look: 'foyer', tint: '4b4038' }), forge.put('Enclume', 1.2, 2.5, 1.2, 0.8, 1.1, { look: 'enclume' }),
    forge.put('Poteau', -4.6, 4, 0.4, 0.4, 3.6, { tint: DARK }), forge.put('Poteau', 4.6, 4, 0.4, 0.4, 3.6, { tint: DARK }),
    store.house('Armurerie', 'coffre', 9, 6.5, 9, '7c6a58'), store.put('Coffre', 2.8, 0.8, 2.2, 1.3, 1.4, { look: 'malle' }),
    shop.house('Échoppe', 'echoppe', 9, 6.5, 8.6, '5f7a72'), shop.put('Étal', 0, 1.5, 5.8, 1, 1.2, { look: 'etal' }),
    mill.house('Moulin', 'moulin', 6, 5, 9.5, 'b09a78'),
    box([0, 0], 0, 1, 1, 0, 0.9, 'Fontaine', { look: 'fontaine', tint: '9fa6ab', outline: round(3, 20, 2.6) } as Partial<Solid>),
    box([0, 0], 0, 1, 1, 0, 1, 'Puits', { look: 'puits', tint: '8d8272', outline: round(-38.6, -13, 1.6) } as Partial<Solid>),
    box([54, 25.5], 14, 6, 6, 4, 19, 'Tour de guet', { kind: 'tower', look: 'tour', tint: '7a7480' }),
    // Les maisons : façade au bord du chemin, jamais deux tournées pareil.
    home(-30.5, -10.5, 8, 7, 6.8, 9.4, 'a08a68'), home(-50, -5, 52, 7, 6.6, 9, 'b09a78'), home(-51, -18, 84, 7.4, 6.8, 10.4, '8a6a50'), home(-36, -24, -80, 7, 6.4, 8.6, 'a5835a'), home(-49, -31, 58, 7, 7, 9.6, '7c6a58'), home(-37, -36, 14, 8, 6.6, 10.6, '96705a'),
    home(15.5, -17.5, -6, 6.6, 6, 9.2, 'b09a78'), home(24, -19, 9, 6.6, 6.6, 10.4, '8f8068'), home(39, -18, -8, 7.4, 6.8, 9, '96705a'), home(51, -16, -32, 7, 6.6, 10, 'a08a68'), home(29.6, -29.5, 66, 7, 6, 8.8, '8a6a50'), home(42, -28, -72, 6.8, 6.6, 9.6, 'b09a78'), home(34, -39.5, 20, 7.4, 6, 9.8, 'a5835a'),
    home(-25.5, 23, 6, 6.6, 5.4, 9, 'a5835a'), home(-34.5, 24.4, -8, 7, 6, 10.2, '7c6a58'), home(-19.5, 31.6, 172, 7, 6.4, 8.8, 'b09a78'), home(-29, 34, 188, 6.4, 5.4, 9.6, '8f8068'), home(-54, 23, 70, 7, 6.6, 9, '96705a'), home(-48.5, 37, 112, 7.4, 6.8, 10.8, 'a08a68'),
    home(-34, 46, 200, 7, 6.8, 9.2, '8a6a50'), home(-22.5, 48, 176, 7.4, 6.6, 10, 'a5835a'), home(-8, 48, 158, 7, 6.6, 8.8, 'a08a68'), home(17, 46, 192, 7.2, 6.8, 9, 'b09a78'), home(29.5, 44, 216, 7, 6.6, 9.8, '7c6a58'),
    home(26.8, 32, 96, 6.8, 5.8, 9.4, 'a08a68'), home(25, 11, 4, 6.8, 5.6, 8.8, '8a6a50'), home(34.4, 12, -14, 6.6, 5.4, 9.8, 'a5835a'),
    lamp(-4.5, 14.5), lamp(6.6, 14), lamp(-6.2, -9), lamp(3.6, -9), lamp(-3.4, -17), lamp(9.4, -16.4), lamp(-4, -29, 3), lamp(10, -29, 3), lamp(-24, -3.6), lamp(-44, -9), lamp(28, -10.6), lamp(44, -14), lamp(-20, 25), lamp(-38, 27), lamp(11, 38), lamp(29.6, 24), lamp(-16, 41), lamp(43.6, 36.4, 4), lamp(41, 11),
    pine(-60, -26, 10), pine(-42, -41, 11), pine(-25, -38, 9), pine(-24, -27, 8), pine(-55, -37), pine(26, -45, 11), pine(48, -39, 10), pine(58, -27), pine(60, -8, 8), pine(33, -25, 7), pine(-16, -46, 8, 3), pine(20, -31, 7, 3),
    pine(-60, 38, 10), pine(-44, 49, 9), pine(-15, 53, 11), pine(-2, 52, 8), pine(42, 45, 10), pine(23, 51, 9), pine(-58, 30, 8), pine(-14, 27.5, 7), pine(13, 29, 9), pine(58, 36, 7, 4),
    barrel(-22, 26), barrel(8.6, 9.2), barrel(31, -22), bench(8, 24.5, -130), bench(-3.6, 24, 120), bench(-36, -16.4, 180), bench(46.5, 35.6, 200, 4), bench(-15, 14.6, 0), bench(9, -11, 180),
  ],
  stations: [
    guild.station('quetes', 'Comptoir de quête', 0, 4.8, 'Choisir un monstre, réunir l’équipe et préparer la chasse.'),
    gate.station('portail', 'Portail', 0, 2.8, 'Partir : toute l’équipe prête passe ici vers l’arène.'),
    board.station('primes', 'Panneau des primes', 0, 1.8, 'Des commandes rien que pour toi : rapporte des parties de monstres, le panneau les achète.'),
    forge.station('forge', 'Forge', 1.2, 4.6, 'Fabriquer armes, armures et accessoires.'),
    store.station('coffre', 'Armurerie et coffre', 0, 2.8, 'Changer d’équipement. Plus tard : ranger accessoires et objets.'),
    shop.station('echoppe', 'Échoppe', 0, 3.4, 'Légumes et épices, pour cuisiner à la taverne.'),
    tavern.station('taverne', 'Taverne', 0, 2.6, 'Un repas, servi ou cuisiné soi-même, donne des forces pour la prochaine chasse.'),
  ],
  people: [
    guild.who('Réceptionniste', 0, 1.5, 'Bienvenue à la guilde !', 'robe', 'a23b32', 'c9763a'),
    gate.who('Garde du portail', -4.4, 1.6, 'Reviens entier.', 'garde', '4f6b8a', '3a2a20'),
    tavern.who('Tavernier', 2, 1.2, 'Ah, te voilà !', 'tablier', 'b0752f', '8d8675', 1.05),
    forge.who('Forgeron', 1.2, 1.2, 'Salut ! Attention, c’est chaud.', 'tablier', '6b4a2f', '2c2422', 1.1),
    store.who('Armurière', -2.4, 1.1, 'Bonjour, chasseur.', 'tablier', '4f6b8a', '7a3b22'),
    shop.who('Marchande', 0, 0.55, 'Bien le bonjour !', 'robe', '3f8a72', 'e0c070'),
    ...([
      ['Garde', -3.2, -17.8, 0, 'Bonne chasse !', 'garde', '4f6b8a', '5a3d28'], ['Garde', 9.2, -17.8, 0, 'Rien à signaler.', 'garde', '4f6b8a', 'c9a568'],
      ['Meunier', 7.6, 12.6, 200, 'La farine est fraîche.', 'tablier', 'c8bfa8', '8d8675'], ['Voisine', 9.4, 26.4, -120, 'Bonjour !', 'robe', '8a5a7a', '5a3d28'],
      ['Voisin', 7.8, 27.2, 60, 'Tiens, un chasseur !', 'cape', '7a6a40', '2c2422'], ['Enfant', 0.4, 24.6, 30, 'Ouah, ton arme !', 'robe', 'c08a3a', 'c9763a', 0.62],
      ['Pêcheuse', -27, 9.7, 194, 'Chut… ça mord. Bonjour.', 'cape', '3f6a7a', '8d8675', 1, 0.1], ['Voisin', -28.6, 28.4, 90, 'Bonsoir.', 'tablier', '8a7a50', '7a3b22'],
      ['Ancienne', -41, -11.4, 40, 'Que la chance t’accompagne.', 'robe', '6a5a6a', 'd8d2c4', 0.9], ['Enfant', -37.4, -9.8, -100, 'Moi aussi je serai chasseur !', 'cape', 'a23b32', '5a3d28', 0.6],
      ['Voisine', -43.4, -24, 120, 'Belle soirée, non ?', 'robe', '5f7a9a', 'e0c070'], ['Bûcheron', 32, -20, -30, 'Salut !', 'tablier', '7a4a3a', '3a2a20', 1.08],
      ['Voisin', 36.4, -14.4, 60, 'Bonjour, bonjour !', 'cape', '58784f', 'c9763a'], ['Voisine', -13.4, 45.4, 200, 'Tu as mangé, au moins ?', 'robe', 'a2683a', '2c2422'],
      ['Jardinier', 11.6, 41.4, -20, 'Attention aux salades !', 'tablier', '58784f', '8d8675'], ['Guetteur', 48, 22.6, -150, 'D’ici, on voit tout le bourg.', 'cape', '5a4a6a', '3a2a20', 1, 4],
    ] as [string, number, number, number, string, Villager['wear'], string, string, number?, number?][]).map(([name, x, z, turn, hello, wear, color, hair, size, y = 0]): Villager => ({ name, at: [x, z, y], turn, hello, wear, color, hair, size })),
  ],
  roads: [
    { wide: 20, path: [[3, 20]] }, { wide: 15, path: [[0, -13.4]] },
    { wide: 6, path: [[4, 38], [4.4, 30], [3, 20], [2.4, 12.4], [-2.4, -8.6], [0.4, -13], [3, -18]] },
    { wide: 3.6, path: [[3, 22], [-7, 27], [-20, 27.8], [-34, 29.4], [-44, 28], [-41, 22]] },
    { wide: 3.6, path: [[-43.6, 1], [-41, -6], [-28, -6], [-12, -8], [0, -12]] },
    { wide: 3.4, path: [[-41, -6], [-45, -14], [-43, -26], [-41, -33]] },
    { wide: 3.6, path: [[0, -13], [14, -13.4], [28, -14], [40, -13.4], [45.6, -12]] },
    { wide: 3.2, path: [[29, -14], [34.6, -24], [36, -36]] },
    { wide: 3.6, path: [[4, 15.6], [16, 14.8], [28, 15.6], [40, 13.6], [45.6, 9]] },
    { wide: 3.6, path: [[36, 15], [31, 26], [30, 38], [16, 41], [4, 38]] },
    { wide: 3.4, path: [[4, 38], [-8, 43], [-24, 43], [-38, 38], [-41, 29]] },
  ],
};
