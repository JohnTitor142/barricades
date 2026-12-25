// Les sorts : un par pièce d'armure. L'arme donne le style, l'armure donne les sorts. Temps en ms, distances en mètres.
// Pour l'instant chacun porte les trois mêmes ; l'équipement (butin, fabrication, choix) viendra par-dessus.

export type Slot = 'casque' | 'plastron' | 'bottes';
export interface Spell { id: string; name: string; help: string; cooldownMs: number }

/** Casque : un cri qui remplit sa jauge d'étourdissement. Immobile et sans défense pendant le cri. */
export const ROAR = { castMs: 700, atMs: 350, range: 14, fill: 0.25 };
/** Plastron : le prochain coup reçu ne fait rien. Se lance à tout moment, même en plein coup chargé. */
export const SCALES = { ms: 4000, graceMs: 300 };
/** Bottes : un bond. En l'air, tout ce qui passe au ras du sol passe dessous ; une gueule ou une boule de feu, non. */
export const VAULT = { ms: 900, fromMs: 100, toMs: 780, chainMs: 780, distance: 8, height: 3.4 };

export const SPELLS: Record<Slot, Spell> = {
  casque: { id: 'rugissement', name: 'Rugissement', cooldownMs: 40_000, help: 'Remplit d’un quart sa jauge d’étourdissement, à moins de 14 m. Tu es immobile pendant le cri.' },
  plastron: { id: 'ecailles', name: 'Écailles', cooldownMs: 25_000, help: 'Pendant 4 s, le prochain coup reçu ne fait rien et ne t’interrompt pas.' },
  bottes: { id: 'envol', name: 'Envol', cooldownMs: 14_000, help: 'Un bond de 8 m par-dessus ce qui rase le sol : queue, bourrasque, pluie de braises. Pas la gueule, le jet de feu ni les boules.' },
};
export const SLOTS = Object.keys(SPELLS) as Slot[];
