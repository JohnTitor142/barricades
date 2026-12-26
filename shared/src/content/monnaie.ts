// Les écus : une chasse les rapporte, la forge et la taverne les prennent. Règle voulue : UNE victoire paie toujours une arme de ce monstre
// ET un repas (vérifié dans monnaie.test.ts). L'or ne doit jamais forcer à refaire une chasse que les matériaux ne demandaient pas.
/** Une victoire, selon le rang du monstre (1 à 4). */
export const PAY = [120, 180, 260, 360];
/** Une défaite : cette part de la prime au plus, selon les dégâts faits. */
export const LOST_PAY = 0.3;
/** Prix d'une arme, selon son niveau (1 à 5) ; une pièce d'armure et un accessoire en coûtent une part. */
export const ARM_PRICE = [40, 90, 150, 220, 300];
export const PIECE_SHARE = 0.5;
export const CHARM_SHARE = 0.4;
/** La bourse d'un nouveau chasseur : deux repas. */
export const START_GOLD = 60;
export const MOST_GOLD = 99_999;
/** Une commande du panneau des primes : cette part de la prime d'une victoire sur ce monstre (primes.ts). */
export const ORDER_SHARE = 0.8;
export const TROPHY_SHARE = 0.5; // son trophée, sûr à chaque victoire
/** Changer une commande : ce prix la première fois de la journée, puis autant de plus à chaque fois. */
export const SWAP_PRICE = 10;
