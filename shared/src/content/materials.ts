// Les matériaux que laissent les monstres. Ce que chacun donne est dans sa fiche (bosses.ts) ; les règles sont dans loot.ts.
/** from : comment l'obtenir, en clair. soon : son monstre n'est pas encore dans le jeu, personne ne peut en avoir. */
export interface Material { name: string; from: string; soon?: true }

export const MATERIALS: Record<string, Material> = {
  corne: { name: 'Corne de Vouivre', from: 'Casse ses cornes' },
  membrane: { name: 'Membrane d’aile', from: 'Casse ses ailes' },
  aiguillon: { name: 'Aiguillon de Vouivre', from: 'Tranche sa queue' },
  ecaille: { name: 'Écaille de Vouivre', from: 'Terrasse la Vouivre' },
  cuir: { name: 'Cuir de Béhémoth', from: 'Terrasse le Béhémoth' },
  jade: { name: 'Écaille de jade', from: 'Le Long, monstre à venir', soon: true },
  perle: { name: 'Perle du Long', from: 'Le Long, monstre à venir', soon: true },
  eclat: { name: 'Éclat d’astre', from: 'La Bête céleste, monstre à venir', soon: true },
  coeur: { name: 'Cœur d’astre', from: 'La Bête céleste, monstre à venir', soon: true },
};
