// Le dépeçage et la récolte d'après combat. Les tirages sont dans loot.ts, le geste dans slayer.ts.
export const CARVE = {
  ms: 2200, atMs: 1700, // le geste, et l'instant où le morceau vient
  body: 3, // fois où chacun peut dépecer le corps ; une queue tranchée, une seule
  gem: 0.17, main: 0.6, // chances d'une gemme et du matériau principal ; le reste va aux autres
  kept: 0.15, // chances de la gemme d'un monstre mis de côté, chez celui qui la donne (`keeps`), prises sur les autres matériaux
  sure: 5, // à la cinquième victoire d'affilée sans gemme, le premier geste sur le corps en donne une
  reach: 1.8, // distance au corps ou au morceau (m)
};
export const HARVEST = { ms: 60_000, voteMs: 1000 }; // voteMs : combien de temps tenir pour voter la fin
