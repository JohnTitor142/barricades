// Les armes qu'on collectionne. Un modèle garde les coups et la portée de son type (weapons.ts) : seules changent sa force et son allure.
import type { Charge } from '../ailments.ts';

export interface Arm {
  kind: string; // type d'arme : une clé de WEAPONS
  level: number; // de 1 à 5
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
]);
