// Les matériaux que laissent les monstres. Ce que chacun donne est dans sa fiche (bosses.ts) ; les règles sont dans loot.ts.
export interface Material { name: string; from: string } // from : comment l'obtenir, en clair

export const MATERIALS: Record<string, Material> = {
  corne: { name: 'Corne de Vouivre', from: 'Casse ses cornes' },
  membrane: { name: 'Membrane d’aile', from: 'Casse ses ailes' },
  aiguillon: { name: 'Aiguillon de Vouivre', from: 'Tranche sa queue' },
  ecaille: { name: 'Écaille de Vouivre', from: 'Terrasse la Vouivre' },
  cuir: { name: 'Cuir de Béhémoth', from: 'Terrasse le Béhémoth' },
};
