// Les sorts : un par pièce d'armure. L'arme donne le style, l'armure donne les sorts. Temps en ms, distances en mètres.
// Quelle pièce donne quoi : armor.ts.

export type Slot = 'casque' | 'plastron' | 'bottes';
export interface Spell { id: string; name: string; help: string; cooldownMs: number }

/** Casque : un cri qui remplit sa jauge d'étourdissement. Immobile et sans défense pendant le cri. */
export const ROAR = { castMs: 700, atMs: 350, range: 14, fill: 0.25 };
/** Plastron : une partie des dégâts en moins, pendant un court moment. Se lance à tout moment, même en plein coup chargé. */
export const SCALES = { ms: 2500, taken: 0.7 };
/** Bottes : un bond, qui peut couper n'importe quel geste (la roulade, elle, attend la fin du coup). En l'air, tout ce qui passe au ras du sol passe dessous ; une gueule ou une boule de feu, non. */
export const VAULT = { ms: 900, fromMs: 100, toMs: 780, chainMs: 780, distance: 8, height: 3.4 };

export const SPELLS: Record<Slot, Spell> = {
  casque: { id: 'rugissement', name: 'Rugissement', cooldownMs: 40_000, help: 'Remplit d’un quart sa jauge d’étourdissement, à moins de 14 m. Tu es immobile pendant le cri.' },
  plastron: { id: 'ecailles', name: 'Écailles', cooldownMs: 25_000, help: 'Pendant 2,5 s, tu reçois 30 % de dégâts en moins.' },
  bottes: { id: 'envol', name: 'Envol', cooldownMs: 14_000, help: 'Un bond de 8 m, même en plein milieu d’un coup, par-dessus ce qui rase le sol : queue, bourrasque, pluie de braises. Pas la gueule, le jet de feu ni les boules.' },
};
export const SLOTS = Object.keys(SPELLS) as Slot[];
