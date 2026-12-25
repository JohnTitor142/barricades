// Les accessoires : un anneau et une amulette. Au départ, rien. Deux familles pour chacun : c'est un choix, pas seulement un niveau.
import type { Kit } from './armor.ts';

export type Trinket = 'anneau' | 'amulette';
export const TRINKETS: Trinket[] = ['anneau', 'amulette'];
export type Charms = Partial<Record<Trinket, string>>;
export interface Charm { place: Trinket; family: string; level: number; name: string; help: string; cost: Record<string, number>; gives: (k: Kit) => void }

interface Family { name: string; place: Trinket; steps: number[]; help: (n: number) => string; gives: (k: Kit, n: number) => void; names: string[]; costs: Record<string, number>[] }
export const FAMILIES: Record<string, Family> = {
  force: {
    name: 'Anneaux de force', place: 'anneau', steps: [2, 4, 6, 8, 10], help: (n) => `+${n} % d’attaque.`, gives: (k, n) => { k.power *= 1 + n / 100; },
    names: ['Anneau de cuivre', 'Anneau d’os', 'Anneau à griffes', 'Anneau du dragon', 'Anneau de l’éclipse'],
    costs: [{ cuir: 1 }, { cuir: 4 }, { aiguillon: 1, ecaille: 2 }, { jade: 2, perle: 1 }, { eclat: 3, coeur: 1 }],
  },
  souffle: {
    name: 'Anneaux de souffle', place: 'anneau', steps: [5, 10, 15, 20, 30], help: (n) => `+${n} d’endurance.`, gives: (k, n) => { k.stamina += n; },
    names: ['Anneau du marcheur', 'Anneau du colosse', 'Anneau des vents', 'Anneau du courant', 'Anneau sans fin'],
    costs: [{ cuir: 1 }, { cuir: 4 }, { membrane: 2, ecaille: 1 }, { jade: 4 }, { eclat: 5 }],
  },
  vie: {
    name: 'Amulettes de vie', place: 'amulette', steps: [10, 20, 30, 40, 60], help: (n) => `Les potions rendent ${n} % de plus.`, gives: (k, n) => { k.heal *= 1 + n / 100; },
    names: ['Goutte de verre', 'Cœur de pierre', 'Larme de braise', 'Goutte de perle', 'Sang d’étoile'],
    costs: [{ cuir: 1 }, { cuir: 4 }, { corne: 1, ecaille: 2 }, { jade: 2, perle: 1 }, { eclat: 3, coeur: 1 }],
  },
  esprit: {
    name: 'Amulettes d’esprit', place: 'amulette', steps: [5, 10, 15, 20, 30], help: (n) => `Tes sorts reviennent ${n} % plus vite.`, gives: (k, n) => { k.rest *= 1 - n / 100; },
    names: ['Œil de cuivre', 'Œil du colosse', 'Œil de Vouivre', 'Œil du fleuve', 'Œil du vide'],
    costs: [{ cuir: 1 }, { cuir: 4 }, { corne: 2, ecaille: 1 }, { jade: 4 }, { eclat: 5 }],
  },
};
const ORIGINS = ['', '_behemoth', '_vouivre', '_long', '_astre'];
export const CHARMS: Record<string, Charm> = Object.fromEntries(Object.entries(FAMILIES).flatMap(([family, f]) =>
  f.steps.map((n, i) => [family + ORIGINS[i], { place: f.place, family, level: i + 1, name: f.names[i], help: f.help(n), cost: f.costs[i], gives: (k: Kit) => f.gives(k, n) }])));
