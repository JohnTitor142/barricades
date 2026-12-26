// Les armes qu'on collectionne. Un modèle garde les coups et la portée de son type (weapons.ts) : seuls changent sa force, son élément et son allure.
import type { Charge } from '../ailments.ts';
import { gemOf } from './materials.ts';
import { MONSTRES } from './monstres/index.ts';

export interface Arm {
  kind: string; // type d'arme : une clé de WEAPONS
  level: number; // de 1 à 5 : sa rareté
  power: number; // multiplie tous ses dégâts
  charge: Charge | null; // élément ou altération, avec le chiffre de sa fiche
  name: string;
  help: string;
  cost: Record<string, number> | null; // matériaux ; null : on l'a dès le départ
}
/** Ce que chaque niveau multiplie. L'écart grandit : la dernière arme doit se sentir. */
export const POWERS = [1, 1.12, 1.25, 1.4, 1.6];

type Row = [name: string, help: string, cost: Record<string, number> | null];
/** L'élément du monstre d'origine. Les armes rapides frappent plus souvent : leur chiffre est plus petit, comme dans Monster Hunter. */
const GIFTS: (Charge['kind'] | null)[] = [null, null, 'feu', 'eau', 'dragon'];
const TOUCH: Record<string, number> = { epee: 300, lames: 100, lance: 180, arc: 100 };
const RISE = [0, 0, 1, 1.2, 1.5];
/** Un modèle par niveau, du premier au dernier : la fin de son identifiant dit de quel monstre il vient. */
const ORIGINS = ['', '_behemoth', '_vouivre', '_long', '_astre'];
const line = (kind: string, rows: Row[]): [string, Arm][] =>
  rows.map(([name, help, cost], i) => [kind + ORIGINS[i], { kind, level: i + 1, power: POWERS[i], charge: GIFTS[i] && { kind: GIFTS[i]!, value: Math.round((TOUCH[kind] * RISE[i]) / 10) * 10 }, name, help, cost }]);

/** Les armes tirées d'un seul monstre, hors de la grille : chacune a son équilibre entre force et élément, et demande ses parties cassées. */
type Prize = [monster: string, kind: string, level: number, power: number, charge: Charge['kind'] | null, dose: number, name: string, help: string, take: number[]];
// dose : 1 = l'élément d'une arme de niveau 3 de ce type. take : matériaux du trophée, puis de chaque partie de sa fiche, dans l'ordre.
const PRIZES: Prize[] = [
  ['cocatrix', 'epee', 2, 1.08, 'poison', 0.9, 'Crête du Cocatrix', 'Un fer d’écailles sous une crête rouge. Le venin coule tout seul.', [3, 2, 1]],
  ['minotaure', 'epee', 2, 1.24, null, 0, 'Hache du labyrinthe', 'Aucun élément, aucune finesse : du poids, et deux tranchants.', [3, 2, 2]],
  ['treant', 'epee', 3, 1.2, 'sommeil', 1, 'Racine-mère', 'Trois racines tressées, encore vivantes. Ses spores endorment.', [3, 3, 1]],
  ['golem', 'epee', 4, 1.38, 'explosion', 1.1, 'Lame du gardien', 'Des blocs que seul le noyau tient ensemble. Ils éclatent au contact.', [3, 3, 2]],
  ['mammouth', 'epee', 4, 1.36, 'glace', 1.35, 'Défense du glacier', 'Une défense entière, prise dans sa glace.', [3, 4, 1]],
  ['cyclope', 'epee', 5, 1.55, 'foudre', 1.6, 'Massue du tonnerre', 'Un tronc cerclé de fer. L’orage est resté dedans.', [4, 3, 3]],
  ['basilic', 'lames', 3, 1.18, 'sommeil', 1.1, 'Épines du Basilic', 'Un œil par poignée. Il ne faut pas le regarder.', [3, 2, 2]],
  ['scorpion', 'lames', 3, 1.2, 'paralysie', 1.1, 'Pinces d’obsidienne', 'Une pince par main, et une goutte de venin au talon.', [2, 3, 2]],
  ['tigre', 'lames', 3, 1.22, 'foudre', 1.15, 'Sabres du Tigre', 'Deux dents longues comme le bras, rayées d’éclairs.', [3, 3, 1]],
  ['tisseuse', 'lames', 4, 1.3, 'glace', 1.4, 'Crochets de la Tisseuse', 'Si fins qu’on les croirait filés. Le froid vient après.', [3, 3, 1]],
  ['cerbere', 'lames', 4, 1.42, 'feu', 1.15, 'Crocs du Cerbère', 'Trois crocs par lame, et la chaîne qu’il a rompue.', [3, 3, 2]],
  ['salamandre', 'lames', 4, 1.32, 'explosion', 1.35, 'Braises jumelles', 'Des poches de feu sous la peau. Elles finissent toujours par sauter.', [3, 1, 3]],
  ['mante', 'lames', 4, 1.36, 'dragon', 1.4, 'Faux de la Mante', 'Deux faux courtes, dentées. Le geste compte plus que la force.', [3, 4, 1]],
  ['griffon', 'lance', 3, 1.22, 'foudre', 1, 'Bec de tempête', 'Un bec pour percer, une aile repliée pour s’abriter.', [2, 2, 2]],
  ['karkinos', 'lance', 3, 1.24, 'eau', 1, 'Pince du rempart', 'Un doigt de pince, et la ruine qu’il portait sur le dos.', [3, 2, 2]],
  ['ver', 'lance', 4, 1.54, null, 0, 'Foreuse des sables', 'Pas d’élément : elle traverse, c’est tout. La gueule sert d’écu.', [3, 3, 2]],
  ['spectre', 'lance', 5, 1.5, 'glace', 1.7, 'Serment du Spectre', 'Une lance de givre, et un heaume que personne n’habite.', [4, 3, 2]],
  ['hydre', 'lance', 5, 1.52, 'poison', 1.5, 'Trident de l’Hydre', 'Trois gueules au bout d’une hampe. Une seule suffit.', [4, 2, 4]],
  ['tortue', 'lance', 5, 1.58, 'explosion', 1.4, 'Cratère', 'Un volcan au bout d’une hampe, son cratère pour écu.', [4, 4, 2]],
  ['crapaud', 'arc', 2, 1.08, 'poison', 0.9, 'Arc du marais', 'Gras, souple, un peu répugnant. Les pustules sont pleines.', [3, 1, 2]],
  ['strige', 'arc', 3, 1.18, 'sommeil', 1.1, 'Œil de la Strige', 'Des plumes de nuit. La flèche ne fait aucun bruit.', [2, 1, 3]],
  ['tigre', 'arc', 3, 1.22, 'foudre', 1.1, 'Arc à sabres', 'Deux sabres liés par un nerf. Il claque comme l’orage.', [3, 2, 2]],
  ['meduse', 'arc', 4, 1.32, 'paralysie', 1.3, 'Voile d’abysse', 'Une ombrelle tendue sur un filament. Ses flèches figent.', [2, 2, 3]],
  ['spectre', 'arc', 5, 1.5, 'glace', 1.65, 'Regret du Spectre', 'Le givre remonte le long des doigts.', [4, 2, 3]],
  ['phenix', 'arc', 5, 1.56, 'feu', 1.6, 'Aube du Phénix', 'Des plumes qui brûlent sans se consumer.', [4, 4, 2]],
];
function prize([monster, kind, level, power, charge, dose, name, help, take]: Prize): [string, Arm][] {
  const sheet = MONSTRES.find((m) => m.sheet.id === monster)?.sheet;
  if (!sheet) return [];
  const cost: Record<string, number> = {};
  [sheet.trophy, ...sheet.parts.map((p) => p.gives)].forEach((bag, i) => { if (take[i]) cost[Object.keys(bag)[0]] = take[i]; });
  cost[gemOf(monster)] = 1; // sa panoplie n'existe pas encore : la gemme du set est sur l'arme (une seule par set, vérifié dans harvest.test.ts)
  return [[`${kind}_${monster}`, { kind, level, power, charge: charge && { kind: charge, value: Math.round((TOUCH[kind] * dose) / 10) * 10 }, name, help, cost }]];
}

export const ARMS: Record<string, Arm> = Object.fromEntries([
  ...line('epee', [
    ['Lame du mercenaire', 'De l’acier honnête, une garde de cuivre. Elle a déjà servi.', null],
    ['Brise-roc', 'Un pan de carapace à peine taillé, serré entre deux défenses.', { cuir: 5 }],
    ['Croc de Vouivre', 'Des écailles noires, un fil de braise. Le dos est encore hérissé.', { corne: 2, ecaille: 5 }],
    ['Marée de jade', 'Une seule courbe, coulée d’or. Elle siffle avant de tomber.', { jade: 5, perle: 1 }],
    ['Fin du jour', 'Deux lames noires autour d’un éclat qui n’est pas d’ici.', { eclat: 6, coeur: 1 }],
  ]),
  ...line('lames', [
    ['Croissants d’éclaireur', 'Du bronze léger, un anneau à chaque poignée.', null],
    ['Défenses jumelles', 'Deux défenses fendues en long et cerclées de cuir.', { cuir: 5 }],
    ['Griffes de braise', 'Trois griffes par main, encore chaudes.', { aiguillon: 2, ecaille: 4 }],
    ['Moustaches du Long', 'Fines comme l’eau, avec des glands de crin blanc.', { jade: 4, perle: 1 }],
    ['Éclipses jumelles', 'Deux lunes noires mordues de violet.', { eclat: 5, coeur: 1 }],
  ]),
  ...line('lance', [
    ['Lance du rempart', 'Une hampe cerclée et un écu à cœur de braise.', null],
    ['Bélier du colosse', 'Une défense entière, et une dalle d’os pour s’abriter.', { cuir: 6 }],
    ['Dard et écaille', 'L’aiguillon de la Vouivre, et son poitrail pour écu.', { aiguillon: 1, corne: 2, ecaille: 4 }],
    ['Lance du fleuve', 'Un fer en feuille d’or, un disque de jade qui tourne le vent.', { jade: 5, perle: 1 }],
    ['Étoile du matin', 'Un éclat dressé, et une étoile noire pour écu.', { eclat: 6, coeur: 1 }],
  ]),
  ...line('arc', [
    ['Arc de la garde', 'Du bois clair, des viroles d’acier.', null],
    ['Arc à défenses', 'Deux défenses liées dos à dos. Il faut des bras pour le tendre.', { cuir: 5 }],
    ['Aile-tempête', 'Les doigts d’une aile, avec un peu de membrane.', { membrane: 3, ecaille: 3 }],
    ['Souffle du Long', 'Il ondule même au repos.', { jade: 4, perle: 1 }],
    ['Croissant noir', 'Un morceau de nuit, hérissé de cristaux.', { eclat: 5, coeur: 1 }],
  ]),
  ...PRIZES.flatMap(prize),
]);
