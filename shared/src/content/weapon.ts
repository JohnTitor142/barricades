// Ce qu'est une arme de la version 3D. Distances en MÈTRES (P0 est en pixels), temps en ms.
// Un coup = préparation (windup) -> charge éventuelle, tant que le bouton est tenu -> frappes -> récupération.
// chain = temps après la dernière frappe à partir duquel le coup suivant (mémorisé), une garde ou une roulade peut partir.

/** Commun à tous les chasseurs. */
export const SLAYER = {
  radius: 0.3,
  hp: 100,
  run: 6.5, // arme rangée
  sprint: 9, // arme rangée seulement
  power: 0.85, // part des dégâts écrits dans les fiches d'armes : règle toutes les armes d'un coup
  staminaRegen: 40, // par seconde ; le maximum dépend de l'armure (armor.ts)
  staminaDelay: 600,
  bufferMs: 200, // un appui un peu trop tôt est gardé ce temps-là
  hurtMs: 350,
  hurtPush: 7.7, // m/s
  graceMs: 900, // après un petit coup : la salve suivante ne l’enchaîne pas
  respawnMs: 2000,
  respawnGraceMs: 1500,
  armorFactor: 0.5, // dégâts reçus pendant une charge d'épaule
  brokenFactor: 0.5, // dégâts reçus quand la garde cède, faute d'endurance
};

/** L'esquive s'use : la première roulade est entière, la suivante protège moins, puis il trébuche. */
export const TIRED = {
  restMs: 1000, // sans rouler, et il est de nouveau frais
  iframeCut: 70, // 2e roulade d'affilée : invulnérable d'autant de moins…
  slowMs: 150, // …et il met d'autant plus à se relever
  stumbleMs: 850, // 3e et suivantes : faux pas, sans aucune protection
  stumbleReach: 0.55, // part de la distance d'une roulade
  windedMs: 1000, // la roulade a vidé son endurance : il reprend son souffle
  windedSpeed: 2,
};
/** Mis à terre par un gros coup (`fells` des fiches de monstres) : intouchable du choc jusqu'à `graceMs` après s'être relevé. */
export const FELLED = { flyMs: 450, upMs: 1100, ms: 1600, graceMs: 600 }; // en l'air jusqu'à flyMs, se relève à partir de upMs

export interface Hit { from: number; to: number; power: number } // ms depuis la fin de la préparation

/** Ce que tire un arc. */
export interface ArrowSheet {
  count: number;
  fan: number; // écart entre deux flèches (radians)
  speed: number; // m/s
  range: number;
  best: [number, number]; // bonne distance (m)
  near: number; // force en deçà, à la bonne distance, et au plus loin
  sweet: number;
  far: number;
  pierce: number; // touches possibles en traversant
  bursts?: boolean; // voir Move
  /** Flèche-balise : plantée dans une partie, elle attire les flèches suivantes pendant `ms`, puis éclate. Chaque flèche qui touche entre-temps lui ajoute
   *  `share` de ses dégâts ; à `cap` fois ses propres dégâts, elle éclate aussitôt. */
  marks?: { ms: number; share: number; cap: number };
  /** Trait de baliste : dans la chair, il ne va plus qu'à `slow` m/s et blesse tous les `every` mètres, tant qu'il y en a. */
  bore?: { slow: number; every: number };
}

export interface Move {
  name: string;
  windup: number;
  hits: Hit[];
  chain: number;
  recovery: number;
  damage: number;
  reach: number;
  half: number; // demi-angle (radians)
  lunge: number; // avancée pendant la frappe
  turn: number; // rad/s : on corrige sa visée pendant la préparation et la charge
  charges?: boolean;
  stamina?: number;
  armor?: boolean; // encaisse sans broncher pendant la préparation et la frappe
  cancel?: boolean; // une roulade ou la garde peut interrompre la préparation ; à l'arc, la roulade interrompt aussi la charge
  walk?: number; // m/s : on marche en préparant et en chargeant
  arrows?: ArrowSheet; // tire au lieu de trancher
  bursts?: boolean; // Rupture : fait éclater une plaie ouverte (wound.ts). Ailleurs, un coup lent et moyen
  blunt?: number; // Rupture sans plaie ouverte : part des dégâts
  guards?: boolean; // reste derrière son bouclier pendant la préparation et la frappe
  pierces?: boolean; // traverse le monstre au lieu de buter contre lui
}

export interface Choice { left: string; right: string } // clic gauche, clic droit

export interface Weapon {
  id: string;
  name: string;
  help: string;
  drawnSpeed: number;
  sheatheMs: number;
  dodge: { ms: number; iframeFrom: number; iframeTo: number; distance: number; stamina: number; chain: number; primed?: number }; // primed : ms de charge déjà acquises par le coup qui suit
  moves: Record<string, Move>;
  drawn: Choice; // premier coup, arme sortie
  sheathed: Choice; // premier coup, arme rangée
  next: Record<string, Choice>;
  burst: string; // la Rupture, depuis n'importe quel coup fini
  /** Niveaux atteints après `at` ms tenues. Au-delà de `max`, le coup part tout seul, retombé à `overLevel`. */
  charge?: { at: number[]; power: number[]; max: number; overLevel: number; drain?: number }; // drain : endurance par seconde ; à sec, le coup part
  /** Clic droit pendant une charge : remplace le coup chargé et fait avancer l'enchaînement d'un cran. */
  tackle?: { move: string; after: Record<string, string>; keep?: number }; // keep : part de la charge gardée pour le coup qui suit
  /** Duel de force : une charge d'au moins `level` lâchée DANS l'attaque du monstre la brise, si elle arrive dans les `ms` qui suivent.
   *  Aucun dégât, il recule ; au dernier niveau, il est renversé. Le coup suivant part aussitôt, déjà chargé de `prime` ms. */
  clash?: { level: number; ms: number; half: number; prime: number };
  /** Coup ultime (même touche que la Rupture), jauge pleine. `fill` : part de jauge par charge réussie, selon son niveau ; `preshot` : en plus, si elle était préparée avant l'ouverture ; `clash` : par duel de force ;
   *  `block`, `perfect` : par coup bloqué, et par garde parfaite ; `sweet` : par tir qui touche à la bonne distance, selon sa charge. */
  ultimate?: { move: string; fill?: number[]; preshot?: number; clash?: number; block?: number; perfect?: number; sweet?: number[] };
  heavy?: boolean; // l'affichage appuie ses coups : lame qui prend son élan, long arrêt à l'impact, poussière
  /** Clic droit tenu : bloque de face. Levée moins de `perfectMs` avant l'impact : garde parfaite, gratuite, qui repousse le monstre et ouvre une riposte.
   *  `restMs` : repos avant une autre garde parfaite, contre le martèlement ; aucun après une garde parfaite réussie, on les enchaîne à volonté. */
  guard?: {
    raiseMs: number; perfectMs: number; restMs: number; half: number; speed: number; turn: number;
    chip: number; // part des dégâts qui passe
    cost: number; // endurance perdue par point de dégât bloqué
    poke: string; counter: string; counterMs: number;
    reply: string; replyMs: number; // riposte plus courte, après un coup simplement bloqué
  };
  /** Esquive parfaite à l'arc : rouler À TRAVERS une attaque garde la charge en cours (au moins `prime` ms), rend de l'endurance et remplit les jauges. */
  steady?: { prime: number; stamina: number; meter: number; trace: number };
  /** Carquois : `size` tirs, puis il faut recharger (`ms`, en marchant à `speed`), en choisissant l'enduit (coats.ts). Réserve de `stock` doses ; une revient
   *  en `restMs`, plus vite en blessant (`worth` : dégâts qui en valent une, hors force de l'équipement). */
  quiver?: { size: number; ms: number; speed: number; stock: number; restMs: number; worth: number };
  /** Flèche traçante : sa propre jauge, pleine au départ, revient en `restMs`, plus vite par tir à la bonne distance (`sweet`). */
  trace?: { move: string; restMs: number; sweet: number };
  /** Rouler À TRAVERS une attaque : les lames tranchent ce qui passe à moins de `reach` m, une fois par roulade. */
  slice?: { damage: number; reach: number };
  /** Furie : frapper remplit la jauge, qui retombe si on s'arrête. Pleine, la touche du coup ultime la déclenche : d'autres coups, une autre roulade, et
   *  l'endurance fond sans revenir. La jauge devient le temps qui reste ; la même touche finit la furie par `finale`. */
  fury?: {
    fill: number; // part de jauge par coup porté
    graze: number; // par attaque traversée en roulant, avant la furie
    waitMs: number; // sans frapper, la jauge tient ce temps-là,
    fade: number; // puis perd cette part par seconde
    ms: number; // durée, si l'endurance suit
    extend: number; // part de jauge rendue par une attaque traversée pendant la furie ; la roulade ne coûte alors rien
    drain: number; // endurance par seconde
    breath: number; // endurance qu'il faut pour la déclencher
    speed: number; // m/s, arme sortie
    dodge: Weapon['dodge'];
    enter: string;
    finale: string;
    drawn: Choice;
    next: Record<string, Choice>; // sinon, `drawn`
  };
}

export const DEG = Math.PI / 180;
