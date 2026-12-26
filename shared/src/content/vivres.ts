// Les vivres : de quoi cuisiner, plus tard. Pour l'instant des viandes, une à chaque coup de couteau, EN PLUS du matériau tiré au hasard.
// Rangés à part du sac (Save.food) : une page restée sur l'ancienne version ne peut pas les effacer.
export interface Food { name: string; help: string }
export const FOODS: Record<string, Food> = {
  rouge: { name: 'Viande rouge', help: 'Des grosses bêtes à poil et à cornes' },
  volaille: { name: 'Volaille', help: 'De tout ce qui a des plumes' },
  reptile: { name: 'Chair de reptile', help: 'Des bêtes à écailles ou à peau froide' },
  carapace: { name: 'Chair de carapace', help: 'Il faut casser la coquille d’abord' },
};
/** La viande de chaque monstre ; null : rien à manger (pierre, bois, esprit, ou trop proche de nous). */
export const FLESH: Record<string, string | null> = {
  behemoth: 'rouge', minotaure: 'rouge', tigre: 'rouge', cerbere: 'rouge', mammouth: 'rouge',
  cocatrix: 'volaille', strige: 'volaille', griffon: 'volaille', phenix: 'volaille',
  crapaud: 'reptile', vouivre: 'reptile', basilic: 'reptile', long: 'reptile', salamandre: 'reptile', hydre: 'reptile', tortue: 'reptile',
  karkinos: 'carapace', scorpion: 'carapace', mante: 'carapace', tisseuse: 'carapace', ver: 'carapace',
  treant: null, golem: null, meduse: null, spectre: null, cyclope: null, astre: null,
};
