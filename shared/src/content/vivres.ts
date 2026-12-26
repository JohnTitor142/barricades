// Les vivres. Viandes : une à chaque coup de couteau, EN PLUS du matériau tiré au hasard (Save.food). Légumes et épices : achetés à l'échoppe
// (Save.grocery ; plus tard, cueillis à cheval dans une zone ouverte). Un de chaque fait un plat (repas.ts). Rangés à part du sac, et chacun dans son champ :
// une page restée sur une ancienne version ne peut pas effacer ce qu'elle ne connaît pas.
export type Kind = 'viande' | 'legume' | 'epice';
/** Ce qu'un repas change (repas.ts). */
export type Stat = 'power' | 'taken' | 'stamina' | 'heal' | 'rest';
export interface Food {
  kind: Kind; name: string; help: string;
  dish: string; // son mot dans le nom du plat
  gives?: [Stat, number]; // viande : l'effet principal ; légume : un petit effet
  boost?: [number, number]; // épice : multiplie celui de la viande, et celui du légume
  price?: number; // à l'échoppe
}
export const FOODS: Record<string, Food> = {
  rouge: { kind: 'viande', name: 'Viande rouge', help: 'Des grosses bêtes à poil et à cornes', dish: 'Rôti', gives: ['power', 6] },
  volaille: { kind: 'viande', name: 'Volaille', help: 'De tout ce qui a des plumes', dish: 'Fricassée', gives: ['stamina', 18] },
  reptile: { kind: 'viande', name: 'Chair de reptile', help: 'Des bêtes à écailles ou à peau froide', dish: 'Civet', gives: ['taken', 10] },
  carapace: { kind: 'viande', name: 'Chair de carapace', help: 'Il faut casser la coquille d’abord', dish: 'Bisque', gives: ['heal', 24] },
  carotte: { kind: 'legume', name: 'Carotte', help: 'Croquante, tirée du talus', dish: 'aux carottes', gives: ['stamina', 8], price: 10 },
  chou: { kind: 'legume', name: 'Chou', help: 'Pommé, dur comme un bouclier', dish: 'au chou', gives: ['taken', 4], price: 10 },
  champignon: { kind: 'legume', name: 'Champignon', help: 'Cueilli près du moulin, sans danger', dish: 'aux champignons', gives: ['rest', 8], price: 10 },
  piment: { kind: 'epice', name: 'Piment', help: 'Il réveille la viande', dish: 'au piment', boost: [1.5, 1], price: 20 },
  thym: { kind: 'epice', name: 'Thym', help: 'Il fait chanter les légumes', dish: 'au thym', boost: [1, 2], price: 20 },
  sel: { kind: 'epice', name: 'Sel gris', help: 'Un peu de tout, un peu partout', dish: 'au sel gris', boost: [1.25, 1.5], price: 20 },
};
export const ofKind = (kind: Kind): string[] => Object.keys(FOODS).filter((id) => FOODS[id].kind === kind);
/** La viande de chaque monstre ; null : rien à manger (pierre, bois, esprit, ou trop proche de nous). */
export const FLESH: Record<string, string | null> = {
  behemoth: 'rouge', minotaure: 'rouge', tigre: 'rouge', cerbere: 'rouge', mammouth: 'rouge',
  cocatrix: 'volaille', strige: 'volaille', griffon: 'volaille', phenix: 'volaille',
  crapaud: 'reptile', vouivre: 'reptile', basilic: 'reptile', long: 'reptile', salamandre: 'reptile', hydre: 'reptile', tortue: 'reptile',
  karkinos: 'carapace', scorpion: 'carapace', mante: 'carapace', tisseuse: 'carapace', ver: 'carapace',
  treant: null, golem: null, meduse: null, spectre: null, cyclope: null, astre: null,
};
