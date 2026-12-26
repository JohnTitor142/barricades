// Les repas de la taverne : un seul à la fois, il vaut pour la prochaine chasse, gagnée ou perdue, et s'ajoute à l'équipement.
// Plus tard : cuisiner soi-même (viandes des monstres, légumes et épices du village).
import type { Kit } from './armor.ts';

export interface Meal { name: string; help: string; blurb: string; price: number; gives: (k: Kit) => void }
export const MEALS: Record<string, Meal> = {
  ragout: { name: 'Ragoût du chasseur', help: '+5 % d’attaque', blurb: 'Il a mijoté toute la nuit.', price: 30, gives: (k) => { k.power *= 1.05; } },
  tourte: { name: 'Tourte de l’armurière', help: '8 % de dégâts reçus en moins', blurb: 'La croûte arrêterait une flèche.', price: 30, gives: (k) => { k.taken *= 0.92; } },
  brochette: { name: 'Brochettes du coureur', help: '+15 d’endurance', blurb: 'Se mange en marchant.', price: 30, gives: (k) => { k.stamina += 15; } },
  soupe: { name: 'Soupe au miel', help: 'les potions rendent 20 % de plus', blurb: 'Douce, et elle tient chaud.', price: 30, gives: (k) => { k.heal *= 1.2; } },
  tisane: { name: 'Tisane du mage', help: 'les sorts reviennent 12 % plus vite', blurb: 'Amère. Ne sert qu’avec une armure qui donne un sort.', price: 30, gives: (k) => { k.rest *= 0.88; } },
};
