// Le tutoriel : une consigne à la fois contre une Vouivre docile, validée quand le geste est RÉUSSI.
// Ici, les leçons et leur ordre ; main.ts prête la scène (`Stage`) et dessine le bandeau. Un robot les finit toutes : tools/lecons.mjs.
import type { Boss } from '../../../shared/src/boss.ts';
import { SLAYER } from '../../../shared/src/content/weapon.ts';
import { angleDiff } from '../../../shared/src/math.ts';
import type { Slayer } from '../../../shared/src/slayer.ts';
import { createStagger, needed } from '../../../shared/src/stagger.ts';
import type { Tally } from '../../../shared/src/tally.ts';
import { createWounds } from '../../../shared/src/wound.ts';

export type Kind = 'epee' | 'lames' | 'lance' | 'arc';
export const KINDS: Kind[] = ['epee', 'lames', 'lance', 'arc'];
export const TEACHER = 'vouivre';
/** Ce que les leçons lisent du combat, et ce qu'elles peuvent y provoquer. */
export interface Stage {
  readonly h: Slayer;
  readonly sim: Boss;
  readonly gap: { distance: number; angle: number }; // du chasseur au monstre, et écart à l'axe du monstre
  readonly speed: number; // m/s, au dernier pas
  readonly tally: Tally;
  readonly blocks: number; // coups arrêtés par la garde, parfaite ou non
  readonly carved: number; // morceaux dépecés
  readonly tail: boolean; // une queue tranchée est par terre
  readonly struck: readonly { move: string; level: number; part: string }[]; // tous les coups portés
  attack(id: string): void;
}
/** Ce que ce monstre laisse faire pendant la leçon : le reste (jauge, plaies, parties) est remis à zéro sans cesse. */
type Allows = 'tete' | 'plaie' | 'queue';
export interface Lesson {
  id: string;
  title: string;
  say: [string, string]; // au clavier et à la souris, puis au doigt
  goal: number; // combien de fois
  count: (s: Stage) => number; // ce qu'on compte, depuis toujours : seule la hausse pendant la leçon vaut
  allows?: Allows;
  foe?: string; // il attaque avec ça, encore et encore 
  cue?: { before: number; say: [string, string] }; // tant de ms avant chaque coup, le bandeau dit d'agir
  ready?: (s: Stage) => void; // au début
  each?: (s: Stage) => void; // à chaque pas
}

let ran = 0; // mètres parcourus, et en sprint : remis à zéro à chaque leçon
const hit = (s: Stage, ok: (x: Stage['struck'][number]) => boolean) => s.struck.filter(ok).length;
const BITE = { foe: 'bite', cue: { before: 420, say: ['Roule !', 'Roule !'] as [string, string] } };
const near = 'Tiens-toi devant elle, à portée de gueule. ';

const BASICS: Lesson[] = [
  { id: 'marche', title: 'Bouger', say: ['ZQSD ou les flèches pour bouger, la souris pour tourner la vue.', 'Pose le pouce gauche sur l’écran et pousse : le joystick apparaît dessous. Glisse à droite pour tourner la vue.'], goal: 6, count: () => ran, each: (s) => { ran += s.speed / 60; } },
  { id: 'sprint', title: 'Courir', say: ['Tiens Maj en bougeant : tu ranges ton arme et tu cours.', 'Pousse le joystick bien plus loin : tu ranges ton arme et tu cours.'], goal: 10, count: () => ran, each: (s) => { if (s.speed > SLAYER.run + 0.5 && s.h.action === 'idle') ran += s.speed / 60; } },
  { id: 'roulade', title: 'Rouler', say: ['Espace pour rouler. Attends une seconde entre deux : d’affilée, tu te fatigues et tu trébuches.', 'Bouton « Roulade ». Attends une seconde entre deux : d’affilée, tu te fatigues et tu trébuches.'], goal: 2, count: (s) => Number(rolled(s)) },
];
let rolls = 0;
let rolling = false;
/** Roulades entières depuis le début de la leçon. */
function rolled(s: Stage): number {
  const now = s.h.action === 'roll' && !s.h.tired;
  if (now && !rolling) rolls++;
  rolling = now;
  return rolls;
}

const OWN: Record<Kind, Lesson[]> = {
  epee: [
    { id: 'epee-charge', title: 'La charge', say: ['Un clic sec ne fait presque rien. Tiens le clic gauche près d’elle : la lame passe trois paliers. Relâche au rouge, avant que ça retombe : dix fois plus fort.', 'Un appui sec ne fait presque rien. Tiens le gros bouton près d’elle : l’anneau passe trois paliers. Relâche au rouge, avant que ça retombe : dix fois plus fort.'], goal: 1, count: (s) => hit(s, (x) => x.level === 3) },
    { id: 'epee-suite', title: 'L’enchaînement', say: ['Trois clics gauches de suite : le troisième, la Vraie entaille, est le plus fort. Tiens celui-là pour le charger, et touche.', 'Trois appuis de suite sur le gros bouton : le troisième, la Vraie entaille, est le plus fort. Tiens celui-là pour le charger, et touche.'], goal: 1, count: (s) => hit(s, (x) => x.move === 'true' && x.level > 0) },
    { id: 'epee-epaule', title: 'La charge d’épaule', say: ['Pendant que tu charges (clic gauche tenu), clic droit : tu encaisses ce qui vient, et le coup suivant garde la moitié de la charge.', 'Pendant que tu charges (gros bouton tenu), appuie sur le petit : tu encaisses ce qui vient, et le coup suivant garde la moitié de la charge.'], goal: 1, count: (s) => did(s, 'tackle') },
    { id: 'epee-duel', title: 'Le duel de force', say: [`${near}Charge AVANT qu’elle morde, tourné vers elle, et relâche quand sa gueule arrive : vous voilà lame contre gueule. Clique alors du gauche le plus vite possible pour la renverser !`, `${near}Charge AVANT qu’elle morde, et relâche quand sa gueule arrive : vous voilà lame contre gueule. Tape alors le gros bouton le plus vite possible pour la renverser !`], goal: 1, count: (s) => s.tally.perfect, foe: 'bite', cue: { before: 230, say: ['Relâche !', 'Relâche !'] } },
    { id: 'epee-ultime', title: 'Le Brise-montagne', say: ['Tes charges remplissent la barre orange, sous ta vie. La voilà pleine : F (ou clic molette) près d’elle, ton plus gros coup.', 'Tes charges remplissent la barre orange, sous ta vie. La voilà pleine : le bouton Rupture devient « Brise-montagne ». Appuie près d’elle.'], goal: 1, count: (s) => hit(s, (x) => x.move === 'cross'), each: (s) => { if (s.h.action !== 'attack') s.h.meter = 1; } },
  ],
  lames: [
    { id: 'lames-suite', title: 'L’enchaînement', say: ['Clics gauches de suite, collé à elle : le troisième coup, les Ciseaux, frappe deux fois.', 'Appuie plusieurs fois sur le gros bouton, collé à elle : le troisième coup, les Ciseaux, frappe deux fois.'], goal: 1, count: (s) => hit(s, (x) => x.move === 'cut3') },
    { id: 'lames-danse', title: 'La danse des lames', say: ['Pendant un enchaînement, clic droit : une pluie de coups, mais tu ne peux plus t’arrêter.', 'Pendant un enchaînement, petit bouton : une pluie de coups, mais tu ne peux plus t’arrêter.'], goal: 3, count: (s) => hit(s, (x) => x.move === 'dance') },
    { id: 'lames-tranche', title: 'La roulade tranchante', say: [`${near}Roule au moment où elle mord : tes lames la tranchent au passage, et ta fureur (barre orange) monte d’un quart.`, `${near}Roule au moment où elle mord : tes lames la tranchent au passage, et ta fureur (barre orange) monte d’un quart.`], goal: 1, count: (s) => s.tally.dodges, ...BITE },
    { id: 'lames-furie', title: 'La furie', say: ['Frapper remplit la fureur ; la voilà pleine. F (ou clic molette) près d’elle : la furie. Coups et roulade changent, mais ton endurance fond.', 'Frapper remplit la fureur ; la voilà pleine. Le bouton Rupture devient « Furie » : appuie près d’elle. Coups et roulade changent, mais ton endurance fond.'], goal: 6, count: (s) => hit(s, (x) => ['fang1', 'fang2', 'whirl', 'dash'].includes(x.move)), each: (s) => { s.h.meter = 1; s.h.stamina = Math.max(s.h.stamina, 50); } },
    { id: 'lames-tempete', title: 'La Tempête de lames', say: ['Avant que la barre rouge ou ton souffle soit vide, F de nouveau : la Tempête finit la furie, ton plus gros coup.', 'Avant que la barre rouge ou ton souffle soit vide, le même bouton : la Tempête finit la furie, ton plus gros coup.'], goal: 5, count: (s) => hit(s, (x) => x.move === 'storm'), each: (s) => { if (s.h.action !== 'attack') Object.assign(s.h, { drawn: true, fury: true, meter: 0.4 }); s.h.stamina = Math.max(s.h.stamina, 50); } },
  ],
  lance: [
    { id: 'lance-garde', title: 'La garde', say: [`${near}Tiens le clic droit, tourné vers elle : ton écu arrête ses morsures, et use ton endurance.`, `${near}Tiens le petit bouton, tourné vers elle : ton écu arrête ses morsures, et use ton endurance.`], goal: 2, count: (s) => s.blocks, foe: 'bite', cue: { before: 600, say: ['Tiens ta garde !', 'Tiens ta garde !'] } },
    { id: 'lance-parfaite', title: 'La garde parfaite', say: [`${near}Baisse l’écu, et ne le lève qu’au dernier moment : aucun dégât, et elle chancelle.`, `${near}Baisse l’écu, et ne le lève qu’au dernier moment : aucun dégât, et elle chancelle.`], goal: 1, count: (s) => s.tally.perfect, foe: 'bite', cue: { before: 420, say: ['Lève l’écu !', 'Lève l’écu !'] } },
    { id: 'lance-revers', title: 'Le Revers', say: [`${near}Coup bloqué, garde toujours tenue ? Clic gauche aussitôt : tu le lui rends, à l’abri derrière l’écu.`, `${near}Coup bloqué, garde toujours tenue ? Gros bouton aussitôt : tu le lui rends, à l’abri derrière l’écu.`], goal: 1, count: (s) => hit(s, (x) => x.move === 'reply'), foe: 'bite', cue: { before: 600, say: ['Tiens ta garde !', 'Tiens ta garde !'] } },
    { id: 'lance-riposte', title: 'La triple riposte', say: ['Juste après une garde parfaite, clic gauche trois fois : le dernier coup, l’Empalement, est le plus fort.', 'Juste après une garde parfaite, gros bouton trois fois : le dernier coup, l’Empalement, est le plus fort.'], goal: 1, count: (s) => hit(s, (x) => x.move === 'counter3'), foe: 'bite', cue: { before: 420, say: ['Lève l’écu !', 'Lève l’écu !'] } },
    { id: 'lance-ultime', title: 'Le Perce-rempart', say: ['Chaque coup arrêté par ton écu remplit la barre orange. La voilà pleine : F (ou clic molette) face à elle, et tu la traverses de part en part.', 'Chaque coup arrêté par ton écu remplit la barre orange. La voilà pleine : le bouton Rupture devient « Perce-rempart ». Appuie, face à elle.'], goal: 3, count: (s) => hit(s, (x) => x.move === 'drive'), each: (s) => { if (s.h.action !== 'attack') s.h.meter = 1; } },
  ],
  arc: [
    { id: 'arc-tir', title: 'Viser', say: ['Vise la tête et tire (clic gauche). La bonne distance : 9 à 19 m, le viseur te le dit.', 'Glisse depuis le gros bouton pour viser la tête, puis lâche. La bonne distance : 9 à 19 m, le viseur te le dit.'], goal: 2, count: (s) => hit(s, (x) => x.part === 'tête') },
    { id: 'arc-bande', title: 'Bander l’arc', say: ['Tiens le clic gauche jusqu’au rouge, puis relâche : cinq fois plus fort. Tu peux marcher en visant.', 'Tiens le gros bouton jusqu’au rouge, puis lâche : cinq fois plus fort. Tu peux marcher en visant.'], goal: 1, count: (s) => hit(s, (x) => x.level === 3) },
    { id: 'arc-perce', title: 'Le trait perforant', say: ['Pendant un enchaînement (juste après un tir), clic droit : le trait traverse tout le corps.', 'Pendant un enchaînement (juste après un tir), petit bouton : le trait traverse tout le corps.'], goal: 1, count: (s) => hit(s, (x) => x.move === 'pierce') },
    { id: 'arc-tendue', title: 'La corde tendue', say: [`${near}Tiens le clic gauche, et quand la gueule plonge, roule SANS le lâcher : ta corde reste tendue. Relâche une fois debout.`, `${near}Tiens le gros bouton, et quand la gueule plonge, roule SANS le lâcher : ta corde reste tendue. Relâche une fois debout.`], goal: 1, count: tautShots, foe: 'bite', cue: { before: 420, say: ['Roule !', 'Roule !'] } },
    { id: 'arc-tracante', title: 'La flèche traçante', say: ['Clic droit PENDANT que tu bandes (clic gauche tenu) : une flèche traçante se plante où tu vises. Tire ensuite où tu veux : tes flèches la rejoignent, puis elle éclate. Sa barre bleue revient vite.', 'Bouton « Traçante » : elle se plante où tu vises. Tire ensuite où tu veux : tes flèches la rejoignent, puis elle éclate. Sa barre bleue revient vite.'], goal: 1, count: (s) => hit(s, (x) => x.move === 'tracer' && x.level === 3) },
    { id: 'arc-enduit', title: 'Recharger, choisir l’enduit', say: ['Ton carquois tient dix tirs. Tiens R, pousse la souris vers « Puissance », lâche. Un appui bref reprend le même enduit ; chaque carquois enduit coûte une des trois doses.', 'Ton carquois tient dix tirs. Tiens le bouton du carquois, glisse vers « Puissance », lâche. Un appui bref reprend le même enduit ; chaque carquois enduit coûte une des trois doses.'], goal: 1, count: dyed, ready: (s) => { Object.assign(s.h.quiver!, { left: 3, coat: 'simple', wish: 'simple', stock: 3 }); } },
    { id: 'arc-baliste', title: 'La baliste', say: ['Tirer à bonne distance remplit la barre orange. La voilà pleine : F (ou clic molette). Le trait est long à armer, puis il laboure le monstre tant qu’il le traverse : vise dans la longueur.', 'Tirer à bonne distance remplit la barre orange. La voilà pleine : le bouton Rupture devient « Baliste ». Le trait est long à armer, puis il laboure le monstre tant qu’il le traverse : vise dans la longueur.'], goal: 4, count: (s) => hit(s, (x) => x.move === 'ballista'), each: (s) => { if (s.h.action !== 'attack') s.h.meter = 1; } },
  ],
};
let dips = 0;
let dipping = false;
/** Carquois enduits depuis le début : il rechargeait, et ses flèches portent maintenant quelque chose. */
function dyed(s: Stage): number {
  const now = s.h.action === 'reload';
  if (dipping && !now && s.h.quiver && s.h.quiver.coat !== 'simple' && s.h.quiver.left >= 9) dips++;
  dipping = now;
  return dips;
}
let taut = 0;
let kept = -1; // coups portés quand il a traversé l'attaque en bandant, ou -1
/** Tirs bien bandés, partis juste après une esquive parfaite faite en bandant. */
function tautShots(s: Stage): number {
  if (s.h.action === 'roll' && s.h.grazed && s.h.kept?.draws) kept = s.struck.length;
  else if (kept >= 0 && s.struck.length > kept) { if (s.struck.at(-1)!.level >= 2) taut++; kept = -1; }
  return taut;
}
let swung = '';
let swings = 0;
/** Fois où il a lancé ce coup depuis le début de la leçon. */
function did(s: Stage, move: string): number {
  const now = s.h.action === 'attack' ? s.h.move ?? '' : '';
  if (now === move && swung !== move) swings++;
  swung = now;
  return swings;
}

const HUNT: Lesson[] = [
  { id: 'esquive', title: 'Traverser un coup', say: [`${near}Quand la gueule plonge, roule : au début d’une roulade, rien ne te touche.`, `${near}Quand la gueule plonge, roule : au début d’une roulade, rien ne te touche.`], goal: 1, count: (s) => s.tally.dodges, ...BITE },
  { id: 'potion', title: 'Boire', say: ['Tu es blessé. Touche 1 : une petite potion. Tu es lent deux secondes, et un coup reçu t’interrompt.', 'Tu es blessé. Touche la potion rouge en haut à gauche. Tu es lent deux secondes, et un coup reçu t’interrompt.'], goal: 1, count: (s) => s.tally.potions, ready: (s) => { s.h.hp = 40; } },
  { id: 'tete', title: 'Étourdir', say: ['La jauge jaune, sous sa vie, est pleine : un coup à la tête, et elle s’écroule. Au repos, elle la tient à ta hauteur : place-toi devant.', 'La jauge jaune, sous sa vie, est pleine : un coup à la tête, et elle s’écroule. Au repos, elle la tient à ta hauteur : place-toi devant.'], goal: 1, count: (s) => s.sim.stagger.stuns, allows: 'tete', foe: 'bite' },
  { id: 'plaie', title: 'Ouvrir une plaie', say: ['Frappe plusieurs fois au même endroit : une plaie s’ouvre.', 'Frappe plusieurs fois au même endroit : une plaie s’ouvre.'], goal: 1, count: (s) => Number(s.sim.wounds.open !== null), allows: 'plaie', ready: (s) => { s.sim.wounds = createWounds(); }, each: (s) => { for (const z of Object.values(s.sim.wounds.zones)) if (z.value > 0) z.value = Math.max(z.value, 0.75); } },
  { id: 'rupture', title: 'La Rupture', say: ['F (ou clic molette) sur la plaie ouverte : elle éclate. Énormes dégâts, et le monstre chancelle.', 'Bouton « Rupture » sur la plaie ouverte : elle éclate. Énormes dégâts, et le monstre chancelle.'], goal: 1, count: (s) => s.tally.bursts, allows: 'plaie', ready: (s) => { if (s.sim.wounds.open) s.sim.wounds.open.zone = 'tête'; /* devant, à hauteur de lame comme de flèche */ }, each: (s) => { const { wounds } = s.sim; if (!wounds.open) wounds.open = { zone: 'tête', left: 30_000, worn: 0 }; else wounds.open.left = 30_000; } },
  { id: 'queue', title: 'Casser une partie', say: ['Cornes, ailes, queue : chaque partie cassée donne ses matériaux. Passe derrière elle et tranche sa queue.', 'Cornes, ailes, queue : chaque partie cassée donne ses matériaux. Passe derrière elle et tranche sa queue.'], goal: 1, count: (s) => Number(s.sim.wear.queue >= 1), allows: 'queue', ready: (s) => { if (s.sim.wear.queue < 1) s.sim.wear.queue = 0.75; } },
  { id: 'depece', title: 'Dépecer', say: ['Approche-toi de la queue tombée et appuie sur F. À la fin d’une chasse, le monstre se dépèce aussi, trois fois.', 'Approche-toi de la queue tombée : le bouton Rupture devient « Dépecer ». À la fin d’une chasse, le monstre se dépèce aussi, trois fois.'], goal: 1, count: (s) => s.carved, allows: 'queue', ready: (s) => { if (!s.tail) s.sim.wear.queue = 1; } },
];

/** Les leçons d'une arme, dans l'ordre. `whole` faux : seulement ce qui lui est propre. */
export function lessonsOf(kind: Kind, whole: boolean): Lesson[] {
  const own = OWN[kind];
  return whole ? [...BASICS, ...own, ...HUNT.filter((x) => x.id !== 'esquive' || kind !== 'lames')] : own; // les lames l'ont appris avec la roulade tranchante
}

const PRAISE_MS = 1300;
export class Course {
  kind: Kind;
  readonly done = new Set<string>();
  private readonly missed = new Set<string>();
  readonly whole: boolean;
  private list: Lesson[];
  private base = 0;
  private fresh = true;
  private wait = 0;
  private praise = 0;
  /** Gestes réussis dans la leçon en cours. */
  got = 0;
  now: Lesson | null;

  constructor(kind: Kind, whole: boolean) {
    this.kind = kind;
    this.whole = whole;
    this.list = lessonsOf(kind, whole);
    this.now = this.list[0];
  }
  /** Une autre arme en route : ce qui est déjà appris n'est pas à refaire. */
  change(kind: Kind): void {
    this.kind = kind;
    this.list = lessonsOf(kind, this.whole);
    this.next();
  }
  get rank(): [number, number] { return [this.list.filter((x) => this.done.has(x.id)).length + (this.praise ? 0 : 1), this.list.length]; }
  get praised(): boolean { return this.praise > 0; }
  /** Le monstre ne bouge que si la leçon parle de ses attaques. */
  get lively(): boolean { return Boolean(this.now?.foe); }
  /** La consigne du moment, ou l'ordre d'agir. */
  say(s: Stage, touch: boolean): { text: string; cue: boolean } {
    const { now } = this;
    if (!now) return { text: '', cue: false };
    const cue = this.cued(s);
    return { text: (cue ? now.cue!.say : now.say)[Number(touch)], cue };
  }
  private cued(s: Stage): boolean {
    const { now } = this;
    return Boolean(now?.cue && s.sim.attack?.active.some(([from, to]) => s.sim.time >= from - now.cue!.before && s.sim.time < to));
  }
  /** Leçon passée : elle compte comme faite, mais pas comme apprise. Vrai s'il n'en reste plus. */
  skip(): boolean {
    if (this.now) { if (!this.praise) this.missed.add(this.now.id); this.done.add(this.now.id); this.next(); }
    return !this.now;
  }
  /** Ce que le compte retient : l'arme et les bases, si rien n'en a été passé. */
  get learned(): string[] {
    const all = (list: Lesson[]) => list.every((x) => this.done.has(x.id) && !this.missed.has(x.id));
    return [...KINDS.filter((kind) => all(OWN[kind])), ...(all(BASICS) && all(HUNT.filter((x) => x.id !== 'esquive')) ? ['commun'] : [])];
  }
  private next(): void {
    this.now = this.list.find((x) => !this.done.has(x.id)) ?? null;
    this.fresh = true;
    this.praise = this.got = 0;
  }
  /** Un pas de jeu. Rend « reussi » quand la leçon vient d'être acquise, « fini » après la dernière. */
  step(s: Stage, ms: number): 'reussi' | 'fini' | null {
    const { now } = this;
    if (!now) return null;
    const { sim, h } = s;
    if (this.fresh) {
      this.fresh = false;
      this.wait = 900;
      ran = rolls = swings = 0;
      h.hp = SLAYER.hp;
      now.ready?.(s);
      this.base = now.count(s);
    }
    sim.hp = sim.full; // il ne meurt pas, et n'enrage donc jamais
    for (const id in sim.wear) if (sim.wear[id] < 1 && !(id === 'queue' && now.allows === 'queue')) sim.wear[id] = 0;
    if (now.allows !== 'plaie') sim.wounds = createWounds();
    if (now.allows !== 'tete') { if (!sim.stagger.left) sim.stagger = createStagger(); } else if (!sim.stagger.stuns) sim.stagger.buildup = needed(sim.stagger, sim.rules);
    if (this.praise) {
      if ((this.praise -= ms) > 0) return null;
      this.next();
      return this.now ? null : 'fini';
    }
    now.each?.(s);
    if (now.foe && !sim.attack && !sim.reel && !sim.stagger.left && !sim.pivot) {
      const { distance, angle } = s.gap;
      this.wait -= ms;
      if (this.wait <= 0 && distance > 6 && distance < 13 && Math.abs(angle) < 0.35 && h.action !== 'felled') { this.wait = 1500; s.attack(now.foe); }
    }
    this.got = Math.min(now.goal, now.count(s) - this.base);
    if (this.got < now.goal) return null;
    this.done.add(now.id);
    this.praise = PRAISE_MS;
    return 'reussi';
  }
}
/** Écart entre l'axe du monstre et le chasseur. */
export const aside = (sim: Boss, x: number, y: number): number => angleDiff(Math.atan2(x - sim.x, y - sim.y), sim.facing);
