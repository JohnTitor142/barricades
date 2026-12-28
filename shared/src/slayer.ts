// Le chasseur de la version 3D : coups engagés, enchaînements, charge, garde, esquive parfaite, arme rangée ou sortie.
// L'arme n'est qu'une fiche de valeurs (content/). PUR : il ne connaît pas le monstre. L'appelant demande la zone de
// la lame (blade) et signale les touches (struck, hurtSlayer) et les attaques traversées en roulant (grazeSlayer).
import { type Coat, fromQuiver } from './content/coats.ts';
import { DUEL, type Duel, strain } from './content/duel.ts';
import { type ArrowSheet, FELLED, SLAYER, TIRED, type Hit, type Move, type Weapon } from './content/weapon.ts';
import { type Kit, LEATHER, kitOf } from './content/armor.ts';
import { CARVE } from './content/harvest.ts';
import { SMOKE, TRAPS, type Tool, type TrapKind, fullGear } from './content/traps.ts';
import { DRINK, type Flask, POTIONS } from './content/potions.ts';
import { ROAR, SCALES, SLOTS, SPELLS, type Slot, VAULT } from './content/spells.ts';
import { STEED } from './content/steed.ts';
import { DT, msOf, ticks, turnToward } from './math.ts';
import type { Shape } from './shapes.ts';
import { type Steed, comeBack, comeTo, release, steer, stepLoose } from './steed.ts';

/** roll / left / right = « vient d'être appuyé ». */
export interface SlayerInput {
  mx: number;
  my: number;
  aim: number;
  pitch?: number; // hauteur de la visée (radians, + vers le haut) : arc
  roll: boolean;
  left: boolean;
  right: boolean;
  leftHeld: boolean;
  rightHeld: boolean;
  sprint: boolean;
  cast?: Slot | null; // sort demandé, vient d'être appuyé
  drink?: Flask | null; // potion demandée, vient d'être appuyée
  tool?: Tool | null; // piège ou fumigène, vient d'être appuyé
  burst?: boolean; // Rupture, vient d'être appuyée
  ultimate?: boolean; // coup ultime, même touche : la page choisit, elle sait s'il y a une plaie à portée
  call?: boolean; // appeler sa monture, ou en descendre ; vient d'être appuyé
  mark?: boolean; // flèche traçante, vient d'être appuyée (au doigt ; à la souris, clic droit en bandant)
  load?: Coat | 'same' | null; // recharger, vient d'être appuyé : l'enduit voulu, ou le même qu'avant
  carve?: boolean; // dépecer, vient d'être appuyé : la page a vérifié qu'il y a de quoi
}
export const noInput = (aim = 0): SlayerInput => ({ mx: 0, my: 0, aim, roll: false, left: false, right: false, leftHeld: false, rightHeld: false, sprint: false });

type Strike = 'left' | 'right' | 'burst' | 'ultimate' | 'mark';
type Press = 'roll' | 'carve' | 'load' | Strike | Slot | Flask | Tool;


export interface Slayer {
  weapon: Weapon;
  kit: Kit; // ce que donne son équipement
  x: number;
  y: number;
  facing: number;
  pitch: number;
  hp: number;
  stamina: number;
  staminaWait: number;
  drawn: boolean;
  action: 'idle' | 'duel' | 'roll' | 'attack' | 'guard' | 'sheathe' | 'hurt' | 'dead' | 'cast' | 'vault' | 'drink' | 'stumble' | 'winded' | 'felled' | 'carve' | 'mount' | 'reload' | 'trap' | 'throw';
  t: number; // ticks dans l'action (la charge n'y compte pas)
  move: string | null;
  charge: number; // ticks de charge
  after: string; // coup qui suivra une charge d'épaule
  struck: number[]; // frappes de ce coup qui ont déjà touché
  dirX: number;
  dirY: number;
  grace: number;
  guardRest: number; // tant qu'il n'est pas à 0, relever la garde ne donne pas de garde parfaite
  parried: boolean; // cette garde a été parfaite : on peut la relever sans repos
  slide: number; // recul après un coup bloqué
  riposte: number; // ticks restants pour riposter
  reply: number; // de même après un coup simplement bloqué
  meter: number; // jauge du coup ultime ou de la fureur, de 0 à 1
  fury: boolean; // en furie : la jauge est le temps qui reste
  lull: number; // ticks avant que la fureur retombe
  slice: boolean; // sa roulade traverse une attaque : ses lames tranchent
  /** À l'arc. left : tirs restants ; coat : ce que portent ces flèches ; wish : l'enduit choisi, repris tant qu'il reste des doses ; stock : doses en réserve, la suivante comprise en partie ; calm : ticks sans blesser personne. */
  quiver: { left: number; coat: Coat; wish: Coat; stock: number; calm: number } | null;
  trace: number; // jauge de la flèche traçante, de 0 à 1
  primed: number; // ticks de charge déjà acquises par le coup suivant (charge d'épaule, duel de force)
  clashed: boolean; // ce coup a gagné un duel de force : la suite peut partir aussitôt
  duel: Duel | null; // il tient le monstre au bout de sa lame
  settled: { won: boolean; lost: number } | null; // le duel vient de finir, à ce pas ; lost : points de vie perdus
  shell: number; // ticks restants d'Écailles
  stone: number; // ticks restants à moitié pétrifié : il marche deux fois moins vite
  rest: Record<Slot, number>; // ticks avant de pouvoir relancer chaque sort
  flasks: Record<Flask, number>; // potions restantes
  thirst: Flask | null; // celle qu'il boit, ou qu'il boira une fois l'arme rangée
  gear: Record<Tool, number>; // pièges et fumigènes restants
  tool: Tool | null; // ce qu'il pose ou lance, ou fera une fois l'arme rangée
  knife: boolean; // il dépècera une fois l'arme rangée
  grazed: boolean; // cette roulade a déjà traversé une attaque
  rolls: number; // roulades d'affilée
  calm: number; // ticks sans rouler avant d'être de nouveau frais
  tired: boolean; // la roulade en cours est la deuxième d'affilée
  fling: number; // mètres dont le coup le projette
  steed: Steed | null; // sa monture, si elle est là
  buffer: { press: Press; left: number } | null;
}

export function createSlayer(weapon: Weapon, x: number, y: number, facing = 0, kit: Kit = kitOf(LEATHER)): Slayer {
  return { weapon, kit, x, y, facing, pitch: 0, hp: SLAYER.hp, stamina: kit.stamina, staminaWait: 0, drawn: false, action: 'idle', t: 0, move: null, charge: 0,
    after: '', struck: [], dirX: 1, dirY: 0, grace: 0, guardRest: 0, parried: false, slide: 0, riposte: 0, reply: 0, meter: 0, fury: false, lull: 0, slice: false, stone: 0, quiver: weapon.quiver ? { left: weapon.quiver.size, coat: 'simple', wish: 'simple', stock: weapon.quiver.stock, calm: 0 } : null, trace: 1, primed: 0, clashed: false, duel: null, settled: null, shell: 0,
    rest: { casque: 0, plastron: 0, bottes: 0 }, flasks: { petite: POTIONS.petite.count, grande: POTIONS.grande.count }, thirst: null, gear: fullGear(), tool: null, knife: false, grazed: false, rolls: 0, calm: 0, tired: false, fling: 0, steed: null, buffer: null };
}

export type SlayerPhase = 'windup' | 'charge' | 'strike' | 'recovery';

export function moveOf(s: Slayer): Move | null {
  if (s.action !== 'attack' || !s.move) return null;
  const m = s.weapon.moves[s.move];
  if (!m) throw new Error(`coup inconnu : ${s.move}`);
  return m;
}
/** Sa roulade du moment. */
export const dodgeOf = (s: Slayer): Weapon['dodge'] => (s.fury ? s.weapon.fury!.dodge : s.weapon.dodge);
const lastHit = (m: Move): Hit => m.hits.at(-1)!;
/** Tick à partir duquel on peut enchaîner, garder ou rouler. */
const chainTick = (m: Move) => ticks(m.windup) + ticks(lastHit(m).to + m.chain);
const ready = (s: Slayer, m: Move): boolean => s.t >= (s.clashed ? ticks(m.windup) + ticks(lastHit(m).to) : chainTick(m));

export function slayerPhase(s: Slayer): SlayerPhase | null {
  const m = moveOf(s);
  if (!m) return null;
  const start = ticks(m.windup);
  if (s.t < start) return 'windup';
  if (s.t === start && m.charges) return 'charge'; // armé : la lame ne part qu'une fois le bouton relâché
  return s.t < start + ticks(lastHit(m).to) ? 'strike' : 'recovery';
}

export function chargeLevel(s: Slayer): number {
  const c = s.weapon.charge;
  if (!c) return 0;
  const ms = msOf(s.charge);
  return ms >= c.max ? c.overLevel : c.at.filter((at) => ms >= at).length - 1;
}

/** Numéro de la frappe en cours, ou -1. */
export function currentHit(s: Slayer): number {
  const m = moveOf(s);
  if (!m || slayerPhase(s) !== 'strike') return -1;
  const since = s.t - ticks(m.windup);
  return m.hits.findIndex((h) => since >= ticks(h.from) && since < ticks(h.to));
}

/** La même, dès que la lame part : elle prend son élan avant de toucher (affichage et sons). */
export function swinging(s: Slayer): number {
  const m = moveOf(s);
  return m && slayerPhase(s) === 'strike' && s.t - ticks(m.windup) < ticks(m.hits[0].to) ? 0 : currentHit(s);
}

/** Zone de la lame et dégâts, tant que la frappe en cours n'a pas déjà touché. */
export function blade(s: Slayer): Blade | null {
  const { slice } = s.weapon;
  const cut = s.action === 'roll' && s.slice && slice ? { hit: 0, shape: { kind: 'circle' as const, x: s.x, y: s.y, r: slice.reach }, damage: Math.round(SLAYER.power * s.kit.power * slice.damage) } : sweep(s);
  return cut && !s.struck.includes(cut.hit) ? cut : null;
}
export interface Blade { hit: number; shape: Shape; damage: number }
/** La même, qu'elle ait déjà touché ou non : pour bousculer un allié qui se trouve aussi dans l'arc. */
export function sweep(s: Slayer): Blade | null {
  const hit = currentHit(s);
  const m = moveOf(s);
  if (!m || m.arrows || hit < 0) return null;
  return { hit, shape: { kind: 'sector', x: s.x, y: s.y, r: m.reach, angle: s.facing, half: m.half }, damage: Math.round(force(s, m, hit)) };
}
const force = (s: Slayer, m: Move, hit: number): number =>
  SLAYER.power * s.kit.power * m.damage * m.hits[hit].power * (s.weapon.charge?.power[chargeLevel(s)] ?? 1);
/** L'arc lâche la corde : ce qui part, qu'on l'ait déjà fait partir (struck) ou non. */
export function nock(s: Slayer): { hit: number; sheet: ArrowSheet; damage: number } | null {
  const hit = currentHit(s);
  const m = moveOf(s);
  return m?.arrows && hit >= 0 ? { hit, sheet: m.arrows, damage: force(s, m, hit) } : null;
}

const holding = (s: Slayer, what: 'armor' | 'guards'): boolean => {
  const phase = slayerPhase(s);
  return Boolean(moveOf(s)?.[what]) && (phase === 'windup' || phase === 'strike');
};
export const guarding = (s: Slayer): boolean => (s.action === 'guard' && msOf(s.t) >= s.weapon.guard!.raiseMs) || holding(s, 'guards');

export const slayerInvincible = (s: Slayer): boolean =>
  s.grace > 0 || s.action === 'duel' || s.action === 'hurt' || s.action === 'felled' || s.action === 'dead' || rolledThrough(s);
const rolledThrough = (s: Slayer): boolean => s.action === 'roll' && msOf(s.t) >= dodgeOf(s).iframeFrom && msOf(s.t) < dodgeOf(s).iframeTo - (s.tired ? TIRED.iframeCut : 0);

function spend(s: Slayer, stamina: number): void {
  s.stamina = Math.max(0, s.stamina - stamina);
  s.staminaWait = ticks(SLAYER.staminaDelay);
}
function leaveGuard(s: Slayer): void { if (s.action === 'guard') s.guardRest = s.parried ? 0 : ticks(s.weapon.guard!.restMs); }

function start(s: Slayer, id: string, aim: number): void {
  const tackle = s.weapon.tackle;
  const gained = s.weapon.moves[id].charges ? s.primed : 0;
  s.primed = 0;
  if (tackle && id === tackle.move) {
    s.after = tackle.after[s.move!];
    s.primed = Math.round(s.charge * (tackle.keep ?? 0));
  } else s.facing = aim; // la charge d'épaule part droit devant
  const cost = s.weapon.moves[id].stamina;
  if (cost) spend(s, cost);
  if (id === s.weapon.guard?.counter) s.riposte = 0;
  s.reply = 0;
  if (id === s.weapon.ultimate?.move && !s.weapon.moves[id].arrows) s.meter = 0; // à l'arc, elle n'est dépensée qu'au lâcher : interrompu, on ne perd rien
  if (id === s.weapon.fury?.enter) s.fury = true;
  if (id === s.weapon.fury?.finale) settleDown(s);
  leaveGuard(s);
  Object.assign(s, { action: 'attack', move: id, t: 0, charge: gained, struck: [], drawn: true, clashed: false });
}

/** Sa furie est finie : tout est à refaire. */
function settleDown(s: Slayer): void { if (s.fury) Object.assign(s, { fury: false, meter: 0 }); }
/** Ce que ferait la touche du coup ultime, jauge pleine. */
function topMove(s: Slayer): string | null {
  const { fury, ultimate } = s.weapon;
  if (s.fury) return s.move === fury!.enter ? null : fury!.finale; // appuyer deux fois ne la gâche pas
  return s.meter < 1 ? null : fury ? (s.stamina >= fury.breath ? fury.enter : null) : ultimate?.move ?? null;
}

/** Coup que donnera cet appui, dès que l'action en cours le permettra. */
function following(s: Slayer, press: Strike): string | null {
  const w = s.weapon;
  if (press === 'mark' || (press === 'right' && drawing(s) && moveOf(s)!.charges && w.trace)) {
    return w.trace && s.trace >= 1 && (s.action === 'idle' || s.action === 'sheathe' || inDodge(s) || moveOf(s)) ? w.trace.move : null;
  }
  if (press === 'burst' || press === 'ultimate') {
    const id = press === 'burst' ? w.burst : topMove(s);
    return s.action === 'idle' || s.action === 'sheathe' || s.action === 'guard' || inDodge(s) || (moveOf(s) && slayerPhase(s) !== 'charge') ? id : null;
  }
  if (press === 'left' && (s.action === 'guard' || s.action === 'idle')) {
    if (s.riposte > 0) return w.guard!.counter;
    if (s.reply > 0) return w.guard!.reply;
  }
  if (s.action === 'guard') return press === 'left' ? w.guard!.poke : null;
  if (s.action === 'idle' || s.action === 'sheathe' || s.action === 'roll' || s.action === 'vault') return (s.fury ? w.fury!.drawn : s.drawn ? w.drawn : w.sheathed)[press];
  if (!moveOf(s)) return null;
  if (slayerPhase(s) === 'charge') return press === 'right' ? w.tackle?.move ?? null : null;
  if (s.fury) return (w.fury!.next[s.move!] ?? w.fury!.drawn)[press];
  return s.move === w.tackle?.move ? (press === 'left' ? s.after : w.drawn.right) : w.next[s.move!][press];
}

/** Coup que donnerait cet appui maintenant, ou null s'il faut encore attendre. */
function answer(s: Slayer, press: Strike): string | null {
  if (inDodge(s) && !dodged(s)) return null;
  const m = moveOf(s);
  if ((press === 'mark' || press === 'right') && drawing(s) && m!.charges) return following(s, press); // la traçante remplace le tir qu'il bandait
  if (m && (slayerPhase(s) === 'charge' ? s.charge === 0 : !ready(s, m))) return null;
  const id = following(s, press);
  return id && s.weapon.moves[id].stamina && s.stamina <= 0 ? null : id;
}

/** Pour l'aide aux combos : ce que fera un bouton, et si c'est possible tout de suite. move = null : la garde. */
export interface Option { move: string | null; ready: boolean }
export function options(s: Slayer): { left: Option | null; right: Option | null; burst: Option | null; ultimate: Option | null; mark: Option | null; roll: boolean } {
  const of = (press: Strike): Option | null => {
    const move = following(s, press);
    return move ? { move, ready: answer(s, press) !== null } : null;
  };
  const guard = s.action === 'guard' || s.action === 'hurt' || s.action === 'felled' || s.action === 'dead' ? null : { move: null, ready: canGuard(s) };
  return { left: of('left'), right: s.weapon.guard ? guard : of('right'), burst: of('burst'), ultimate: of('ultimate'), mark: of('mark'), roll: canRoll(s) };
}

/** Libre d'enchaîner sur autre chose : roulade ou garde. */
function free(s: Slayer): boolean {
  if (s.action === 'idle' || s.action === 'sheathe' || s.action === 'guard') return true;
  const m = moveOf(s);
  return m !== null && ready(s, m);
}
const inDodge = (s: Slayer): boolean => s.action === 'roll' || s.action === 'vault';
/** Fin de roulade ou de bond : il peut déjà enchaîner. À bout de souffle, non. */
const dodged = (s: Slayer): boolean => (s.action === 'roll' ? s.stamina > 0 && msOf(s.t) >= dodgeOf(s).chain + (s.tired ? TIRED.slowMs : 0) : s.action === 'vault' && msOf(s.t) >= VAULT.chainMs);
const canGuard = (s: Slayer): boolean => canLeave(s) || dodged(s);
const canLeave = (s: Slayer): boolean => free(s) || Boolean(moveOf(s)?.cancel && slayerPhase(s) === 'windup') || drawing(s);
/** Il bande son arc : une roulade peut l'interrompre. */
const drawing = (s: Slayer): boolean => Boolean(moveOf(s)?.arrows && moveOf(s)!.cancel && (slayerPhase(s) === 'windup' || slayerPhase(s) === 'charge'));
const canRoll = (s: Slayer): boolean => s.stamina > 0 && (canLeave(s) || s.action === 'drink' || s.action === 'carve' || s.action === 'mount' || s.action === 'reload' || s.action === 'trap' || s.action === 'throw'); // on peut toujours fuir : la potion est perdue, le morceau reste
/** Ce que donnerait la prochaine roulade : 0 entière, 1 moins protégée, 2 faux pas. */
export const weariness = (s: Slayer): number => Math.min(2, s.rolls);
/** Ce sort peut-il partir maintenant ? */
export function canCast(s: Slayer, slot: Slot): boolean {
  if (!s.kit.spells.includes(slot) || s.rest[slot] > 0 || s.action === 'hurt' || s.action === 'felled' || s.action === 'dead') return false;
  if (slot === 'bottes') return s.action !== 'vault' || dodged(s); // coupe tout, c'est son intérêt
  return slot === 'plastron' || canLeave(s) || dodged(s);
}
/** Peut-il boire (ou ranger son arme pour boire) maintenant ? */
export const canDrink = (s: Slayer, flask: Flask): boolean => s.flasks[flask] > 0 && s.hp < SLAYER.hp && !s.thirst && (free(s) || dodged(s));
function drink(s: Slayer, flask: Flask): void {
  leaveGuard(s);
  Object.assign(s, { thirst: flask, move: null, charge: 0 });
  if (s.drawn) { if (s.action !== 'sheathe') Object.assign(s, { action: 'sheathe', t: 0 }); return; }
  s.flasks[flask]--;
  Object.assign(s, { action: 'drink', t: 0 });
}
/** Peut-il poser un piège ou lancer une fumigène (ou ranger son arme pour) maintenant ? */
export const canUse = (s: Slayer, tool: Tool): boolean => s.gear[tool] > 0 && !s.tool && (free(s) || dodged(s));
/** Arme rangée. L'objet n'est dépensé qu'à l'instant où il quitte sa main : interrompu avant, on le garde. */
function use(s: Slayer, tool: Tool): void {
  leaveGuard(s);
  Object.assign(s, { tool, thirst: null, move: null, charge: 0 });
  if (!s.drawn) Object.assign(s, { action: tool === 'fumi' ? 'throw' : 'trap', t: 0 });
  else if (s.action !== 'sheathe') Object.assign(s, { action: 'sheathe', t: 0 });
}
const useSheet = (tool: Tool): { ms: number; atMs: number } => (tool === 'fumi' ? SMOKE : TRAPS[tool]);
/** Le piège est posé à cet instant précis. */
export const lays = (s: Slayer): TrapKind | null => (s.action === 'trap' && s.tool && s.tool !== 'fumi' && s.t === ticks(TRAPS[s.tool].atMs) ? s.tool : null);
/** La fumigène quitte sa main à cet instant précis. */
export const lobs = (s: Slayer): boolean => s.action === 'throw' && s.t === ticks(SMOKE.atMs);
/** Dépecer : arme rangée, un genou à terre, sans pouvoir bouger. */
function skin(s: Slayer): void {
  leaveGuard(s);
  Object.assign(s, { knife: s.drawn, move: null, charge: 0 });
  if (!s.drawn) Object.assign(s, { action: 'carve', t: 0 });
  else if (s.action !== 'sheathe') Object.assign(s, { action: 'sheathe', t: 0 });
}
/** Le morceau vient à cet instant précis. */
export const carves = (s: Slayer): boolean => s.action === 'carve' && s.t === ticks(CARVE.atMs);

// ---- Le carquois ----
/** Ce coup demande une flèche, et il n'y en a plus. */
export const dry = (s: Slayer, id: string): boolean => { const { arrows } = s.weapon.moves[id]; return Boolean(s.quiver && arrows && fromQuiver(arrows) && s.quiver.left <= 0); };
/** Ce que donnerait un rechargement maintenant. */
export const nextCoat = (s: Slayer): Coat => (s.quiver && s.quiver.stock >= 1 ? s.quiver.wish : 'simple');
/** Utile, et possible tout de suite. */
export const canLoad = (s: Slayer): boolean => Boolean(s.quiver && (s.quiver.left < s.weapon.quiver!.size || nextCoat(s) !== s.quiver.coat) && (canLeave(s) || dodged(s)));
function load(s: Slayer): void { Object.assign(s, { action: 'reload', t: 0, move: null, charge: 0, drawn: true }); }
/** Le carquois est plein. */
function loaded(s: Slayer): void {
  const coat = nextCoat(s);
  Object.assign(s.quiver!, { left: s.weapon.quiver!.size, coat, stock: s.quiver!.stock - (coat === 'simple' ? 0 : 1) });
}
/** La corde est lâchée : la flèche vient du carquois, ou d'une jauge. */
function spent(s: Slayer, arrows: ArrowSheet): void {
  if (s.quiver && fromQuiver(arrows)) s.quiver.left = Math.max(0, s.quiver.left - 1);
  if (s.move === s.weapon.trace?.move) s.trace = 0;
  if (s.move === s.weapon.ultimate?.move) s.meter = 0;
}
/** Il a blessé le monstre. Des flèches simples rendent des doses d'enduit ; tout le reste ne fait qu'interrompre leur retour au repos. */
export function earn(s: Slayer, damage: number, arrow?: { coat: Coat; sheet: ArrowSheet }): void {
  const q = s.weapon.quiver;
  if (!q) return;
  s.quiver!.calm = 0;
  if (arrow?.coat === 'simple' && fromQuiver(arrow.sheet)) s.quiver!.stock = Math.min(q.stock, s.quiver!.stock + damage / (SLAYER.power * s.kit.power * q.worth));
}

/** Points de vie rendus après t ticks à boire. */
const drunk = (flask: Flask, t: number, bonus: number): number => Math.round(SLAYER.hp * POTIONS[flask].heal * bonus * Math.min(1, t / ticks(DRINK.ms)));
function cast(s: Slayer, slot: Slot, input: SlayerInput): void {
  s.rest[slot] = Math.round(ticks(SPELLS[slot].cooldownMs) * s.kit.rest);
  if (slot === 'plastron') { s.shell = ticks(SCALES.ms); return; } // sans quitter le geste en cours
  leaveGuard(s);
  Object.assign(s, { move: null, charge: 0, t: 0 });
  if (slot === 'casque') Object.assign(s, { action: 'cast', facing: input.aim });
  else { head(s, input); s.action = 'vault'; }
}
/** Le cri porte à cet instant précis. */
export const roars = (s: Slayer): boolean => s.action === 'cast' && s.t === ticks(ROAR.atMs);
/** En l'air : ce qui rase le sol passe dessous. */
/** Une nappe le ronge : ni recul ni chute, et il lui reste toujours au moins 1 point de vie. Renvoie ce qu'il perd. */
export function corrode(s: Slayer, damage: number): number {
  const lost = Math.max(0, Math.min(s.hp - 1, Math.max(1, Math.round(damage * s.kit.taken))));
  s.hp -= lost;
  return lost;
}
export const airborne = (s: Slayer): boolean => s.action === 'vault' && msOf(s.t) >= VAULT.fromMs && msOf(s.t) < VAULT.toMs;
/** Hauteur de ses pieds (m), pour l'affichage. */
export const heightOf = (s: Slayer): number => (s.action === 'vault' ? VAULT.height * Math.sin(Math.PI * Math.min(1, msOf(s.t) / VAULT.toMs)) : 0);
/** Il part dans la direction demandée, ou droit devant. */
function head(s: Slayer, input: SlayerInput): void {
  const len = Math.hypot(input.mx, input.my);
  s.dirX = len ? input.mx / len : Math.cos(input.aim);
  s.dirY = len ? input.my / len : Math.sin(input.aim);
  s.facing = Math.atan2(s.dirY, s.dirX);
}

// ---- La monture ----
export const riding = (s: Slayer): boolean => s.steed?.stage === 'ride';
const gap = (s: Slayer): number => Math.hypot(s.steed!.x - s.x, s.steed!.y - s.y);
/** Il quitte la selle ; elle s'en va. */
export function dismount(s: Slayer): void { if (riding(s)) release(s.steed!); }
/** Il a mieux à faire que monter : elle l'attend. */
function forget(s: Slayer): void { dismount(s); if (s.steed) s.steed.wants = false; }
/** L'appelle ; à côté d'elle, monte ; en selle, descend. from, aside : là où la place manque (le bourg). */
export function whistle(s: Slayer, aim: number, from?: number, aside?: number): void {
  const { steed } = s;
  if (s.action === 'dead' || s.action === 'mount') return;
  if (riding(s)) dismount(s);
  else if (!steed || steed.stage === 'leave') s.steed = comeTo(s.x, s.y, aim, from, aside);
  else if (steed.stage === 'wait' && gap(s) > STEED.reach) comeBack(steed, s.x, s.y);
  else steed.wants = true;
}
/** Un tick de sa monture tant qu'il est à pied, et le saut en selle. */
export function stepSteed(s: Slayer): void {
  const { steed } = s;
  if (!steed || riding(s)) return;
  if (s.thirst || s.knife || s.tool || s.action === 'drink') steed.wants = false; // la potion passe d'abord
  if (s.action === 'mount') {
    const left = ticks(STEED.mountMs) - s.t;
    s.x += (steed.x - s.x) / left;
    s.y += (steed.y - s.y) / left;
    if (++s.t < ticks(STEED.mountMs)) return;
    Object.assign(steed, { stage: 'ride', t: 0, speed: 0 });
    Object.assign(s, { action: 'idle', t: 0 });
    return;
  }
  if (!stepLoose(steed, s.x, s.y)) { s.steed = null; return; }
  if (steed.stage === 'wait' && steed.wants && (s.action === 'idle' || s.action === 'sheathe') && gap(s) <= STEED.reach) Object.assign(s, { action: 'mount', t: 0, drawn: false });
}

function consume(s: Slayer, input: SlayerInput): void {
  const press = s.buffer?.press;
  if (!press) return;
  if (press === 'roll') {
    if (!canRoll(s)) return;
    dismount(s); // il plonge de sa selle
    head(s, input);
    spend(s, dodgeOf(s).stamina);
    leaveGuard(s);
    const worn = weariness(s);
    Object.assign(s, { action: worn > 1 ? 'stumble' : 'roll', t: 0, move: null, charge: 0, struck: [], slice: false, grazed: false, tired: worn === 1, rolls: s.rolls + 1, calm: ticks(TIRED.restMs), stone: Math.max(0, s.stone - ticks(STONE.rollMs)) });
  } else if (press === 'petite' || press === 'grande') {
    if (!canDrink(s, press)) return;
    drink(s, press);
  } else if (press === 'fosse' || press === 'foudre' || press === 'fumi') {
    if (!canUse(s, press)) return;
    forget(s);
    if (press === 'fumi') s.facing = input.aim;
    use(s, press);
  } else if (press === 'carve') {
    if (!free(s) && !dodged(s)) return;
    forget(s);
    s.facing = input.aim;
    skin(s);
  } else if (press === 'load') {
    if (!canLoad(s)) return;
    forget(s);
    load(s);
  } else if (press !== 'left' && press !== 'right' && press !== 'burst' && press !== 'ultimate' && press !== 'mark') {
    if (!canCast(s, press)) return;
    if (press !== 'plastron') forget(s);
    cast(s, press, input);
  } else {
    const id = answer(s, press);
    if (!id) return;
    forget(s);
    if (dry(s, id)) load(s); // carquois vide : le clic recharge
    else start(s, id, input.aim);
  }
  s.buffer = null;
}

/** Le regard du Basilic. Une roulade fait tomber une partie de la pierre. */
export const STONE = { ms: 3000, speed: 0.5, rollMs: 1000 };
export function petrify(s: Slayer): void { s.stone = ticks(STONE.ms); }
function walk(s: Slayer, input: SlayerInput, speed: number): void {
  const len = Math.hypot(input.mx, input.my);
  if (!len) return;
  if (s.stone > 0) speed *= STONE.speed;
  s.x += (input.mx / len) * speed * s.kit.speed * DT;
  s.y += (input.my / len) * speed * s.kit.speed * DT;
}

/** Fin d'esquive : s'il y a laissé son dernier souffle, il doit le reprendre. */
function landed(s: Slayer): void { Object.assign(s, { action: s.stamina > 0 ? 'idle' : 'winded', t: 0, tired: false }); }
/** Il glisse de `metres` en `ms`, vite puis de moins en moins. */
function slideOn(s: Slayer, metres: number, ms: number): void {
  const n = ticks(ms);
  if (s.t >= n) return;
  const step = (metres * 2 * (n - s.t - 0.5)) / (n * n);
  s.x += s.dirX * step;
  s.y += s.dirY * step;
}

/** Un tick à boire. */
function sip(s: Slayer): void {
  s.hp = Math.min(SLAYER.hp, s.hp + drunk(s.thirst!, s.t + 1, s.kit.heal) - drunk(s.thirst!, s.t, s.kit.heal));
  if (++s.t >= ticks(DRINK.ms)) Object.assign(s, { action: 'idle', t: 0, thirst: null });
}

/** Un tick de 1/60 s. */
export function stepSlayer(s: Slayer, input: SlayerInput): void {
  for (const slot of SLOTS) if (s.rest[slot] > 0) s.rest[slot]--; // même à terre
  s.settled = null;
  if (s.action === 'duel') { struggle(s, input); return; }
  if (s.action === 'dead') { s.t++; if (s.steed && !stepLoose(s.steed, s.x, s.y)) s.steed = null; return; }
  const w = s.weapon;
  if (s.buffer && --s.buffer.left < 0) s.buffer = null;
  const press: Press | null = input.cast ?? input.drink ?? input.tool ?? (input.roll ? 'roll' : input.carve ? 'carve' : input.load && s.quiver ? 'load' : input.mark ? 'mark' : input.ultimate ? 'ultimate' : input.burst ? 'burst' : input.right && !w.guard ? 'right' : input.left ? 'left' : null);
  if (input.load && input.load !== 'same' && s.quiver) s.quiver.wish = input.load;
  if (press) s.buffer = { press, left: ticks(SLAYER.bufferMs) };
  if (s.grace > 0) s.grace--;
  if (s.guardRest > 0) s.guardRest--;
  if (s.riposte > 0) s.riposte--;
  if (s.reply > 0) s.reply--;
  if (s.shell > 0) s.shell--;
  if (s.stone > 0) s.stone--;
  if (w.quiver && ++s.quiver!.calm > ticks(w.quiver.calmMs)) s.quiver!.stock = Math.min(w.quiver.stock, s.quiver!.stock + (1000 * DT) / w.quiver.restMs);
  if (w.trace) s.trace = Math.min(1, s.trace + (1000 * DT) / w.trace.restMs);
  if (s.action !== 'sheathe' && s.action !== 'drink') s.thirst = null; // un autre geste : il ne boira plus
  if (s.action !== 'sheathe') s.knife = false;
  if (s.action !== 'sheathe' && s.action !== 'trap' && s.action !== 'throw') s.tool = null;
  if (s.action !== 'attack') s.primed = 0;
  if (input.call) whistle(s, input.aim);
  if (s.calm > 0 && s.action !== 'roll' && s.action !== 'stumble' && s.action !== 'winded' && --s.calm === 0) s.rolls = 0;
  if (s.staminaWait > 0) s.staminaWait--;
  else if (!s.fury && s.action !== 'roll' && s.action !== 'stumble' && s.action !== 'guard') s.stamina = Math.min(s.kit.stamina, s.stamina + SLAYER.staminaRegen * s.kit.recover * DT);

  consume(s, input);
  if (w.trace && s.move === w.trace.move && input.leftHeld && !s.buffer && !dry(s, w.drawn.left) && ready(s, moveOf(s)!)) { // clic resté tenu : il rebande après la traçante
    s.primed = ticks(w.trace.primed);
    start(s, w.drawn.left, input.aim);
  }
  rage(s);
  const seated = s.action === 'mount';
  stepSteed(s);
  if (seated || s.action === 'mount') return;

  if (w.guard && input.rightHeld && s.action !== 'guard' && canGuard(s)) {
    forget(s);
    if (s.buffer?.press === 'left') s.buffer = null; // un clic d'avant la garde n'en fait pas sortir : elle doit pouvoir être parfaite
    Object.assign(s, { action: 'guard', t: s.guardRest > 0 ? ticks(w.guard.perfectMs) : 0, move: null, charge: 0, drawn: true, slide: 0, parried: false, facing: input.aim });
  }
  if (s.action === 'guard') {
    if (!input.rightHeld) { leaveGuard(s); Object.assign(s, { action: 'idle', t: 0 }); }
    else {
      const g = w.guard!;
      s.facing = turnToward(s.facing, input.aim, g.turn * DT);
      if (s.slide > 0) { s.slide--; s.x += s.dirX * 4 * DT; s.y += s.dirY * 4 * DT; }
      else walk(s, input, g.speed);
      s.t++;
      return;
    }
  }
  if (riding(s) && (s.action === 'idle' || s.action === 'drink')) { // boire ne la ralentit pas
    const steed = s.steed!;
    steer(steed, input.mx, input.my, input.sprint);
    s.x += Math.cos(steed.facing) * steed.speed * DT;
    s.y += Math.sin(steed.facing) * steed.speed * DT;
    Object.assign(steed, { x: s.x, y: s.y });
    s.facing = steed.facing;
    if (s.action === 'drink') sip(s);
    return;
  }
  if (s.action === 'idle') {
    const sprint = input.sprint && (input.mx !== 0 || input.my !== 0);
    if (sprint && s.drawn && !s.fury) Object.assign(s, { action: 'sheathe', t: 0 }); // pour sprinter, il range d'abord son arme
    walk(s, input, s.fury ? w.fury!.speed : s.drawn ? w.drawnSpeed : sprint ? SLAYER.sprint : SLAYER.run);
    s.facing = input.aim;
    return;
  }
  if (s.action === 'sheathe') {
    walk(s, input, w.drawnSpeed);
    s.facing = input.aim;
    if (++s.t < ticks(w.sheatheMs)) return;
    Object.assign(s, { action: 'idle', t: 0, drawn: false });
    if (s.thirst) drink(s, s.thirst);
    else if (s.tool) use(s, s.tool);
    else if (s.knife) skin(s);
    return;
  }
  if (s.action === 'drink') {
    walk(s, input, DRINK.speed);
    s.facing = input.aim;
    sip(s);
    return;
  }
  if (s.action === 'reload') {
    walk(s, input, w.quiver!.speed);
    s.facing = input.aim;
    if (++s.t < ticks(w.quiver!.ms)) return;
    loaded(s);
    Object.assign(s, { action: 'idle', t: 0 });
    if (input.leftHeld && !s.buffer) start(s, w.drawn.left, input.aim); // clic tenu : le tir suit
    return;
  }
  if (s.action === 'trap' || s.action === 'throw') { // un genou à terre pour poser ; en marche lente pour lancer
    const tool = s.tool!;
    if (s.action === 'throw') { walk(s, input, DRINK.speed); if (s.t < ticks(SMOKE.atMs)) s.facing = input.aim; }
    const { ms, atMs } = useSheet(tool);
    if (++s.t === ticks(atMs)) s.gear[tool]--;
    if (s.t >= ticks(ms)) Object.assign(s, { action: 'idle', t: 0, tool: null });
    return;
  }
  if (s.action === 'carve') {
    s.facing = turnToward(s.facing, input.aim, 6 * DT);
    if (++s.t >= ticks(CARVE.ms)) Object.assign(s, { action: 'idle', t: 0 });
    return;
  }
  if (s.action === 'roll') {
    const { distance, ms } = dodgeOf(s);
    const speed = distance / (ms / 1000);
    if (s.t < ticks(ms)) {
      s.x += s.dirX * speed * DT;
      s.y += s.dirY * speed * DT;
    }
    if (++s.t >= ticks(ms + (s.tired ? TIRED.slowMs : 0))) landed(s);
    return;
  }
  if (s.action === 'stumble') {
    slideOn(s, w.dodge.distance * TIRED.stumbleReach, 0.6 * TIRED.stumbleMs);
    if (++s.t >= ticks(TIRED.stumbleMs)) landed(s);
    return;
  }
  if (s.action === 'winded') {
    walk(s, input, TIRED.windedSpeed);
    s.facing = input.aim;
    if (++s.t >= ticks(TIRED.windedMs)) Object.assign(s, { action: 'idle', t: 0, rolls: 1 }); // il n'est pas encore tout à fait frais
    return;
  }
  if (s.action === 'felled') {
    slideOn(s, s.fling, FELLED.flyMs);
    if (++s.t >= ticks(FELLED.ms)) Object.assign(s, { action: 'idle', t: 0, grace: ticks(FELLED.graceMs) });
    return;
  }
  if (s.action === 'cast') {
    if (++s.t >= ticks(ROAR.castMs)) Object.assign(s, { action: 'idle', t: 0 });
    return;
  }
  if (s.action === 'vault') {
    s.x += (s.dirX * VAULT.distance * DT) / (VAULT.toMs / 1000) * Number(msOf(s.t) < VAULT.toMs);
    s.y += (s.dirY * VAULT.distance * DT) / (VAULT.toMs / 1000) * Number(msOf(s.t) < VAULT.toMs);
    if (++s.t >= ticks(VAULT.ms)) Object.assign(s, { action: 'idle', t: 0 });
    return;
  }
  if (s.action === 'hurt') {
    const left = 1 - msOf(s.t) / SLAYER.hurtMs;
    s.x += s.dirX * SLAYER.hurtPush * left * DT;
    s.y += s.dirY * SLAYER.hurtPush * left * DT;
    if (++s.t >= ticks(SLAYER.hurtMs)) Object.assign(s, { action: 'idle', t: 0, grace: ticks(SLAYER.graceMs) });
    return;
  }

  const m = moveOf(s)!;
  const begin = ticks(m.windup);
  if (s.t <= begin) {
    s.facing = turnToward(s.facing, input.aim, m.turn * DT);
    s.pitch = input.pitch ?? 0;
    if (m.walk) walk(s, input, m.walk);
  }
  const drain = w.charge?.drain ?? 0;
  if (m.charges && s.t === begin && input.leftHeld && msOf(s.charge) < w.charge!.max && (!drain || s.stamina > 0)) {
    s.charge++;
    if (drain) spend(s, drain * DT);
    return;
  }
  if (s.t === begin && m.arrows) spent(s, m.arrows);
  const end = begin + ticks(lastHit(m).to);
  if (s.t >= begin && s.t < end) {
    s.x += (Math.cos(s.facing) * m.lunge) / (end - begin);
    s.y += (Math.sin(s.facing) * m.lunge) / (end - begin);
  }
  if (++s.t >= end + ticks(m.recovery)) Object.assign(s, { action: 'idle', t: 0, move: null, charge: 0 });
}

/** Un tick de fureur : en furie, le temps et l'endurance s'écoulent ; sinon, elle retombe si on ne frappe plus. */
function rage(s: Slayer): void {
  const { fury } = s.weapon;
  if (!fury) return;
  if (!s.fury) {
    if (s.lull > 0) s.lull--;
    else if (s.meter < 1) s.meter = Math.max(0, s.meter - fury.fade * DT); // pleine, elle attend
    return;
  }
  s.meter = Math.max(0, s.meter - (1000 * DT) / fury.ms);
  spend(s, fury.drain * DT);
  if (!s.meter || !s.stamina || !s.drawn) settleDown(s);
}

/** Ce coup vient de toucher : la jauge du coup ultime monte avec la charge, davantage s'il était préparé avant l'ouverture. La fureur, à chaque coup. */
export function feed(s: Slayer, preshot = false): void {
  const m = moveOf(s);
  const level = chargeLevel(s);
  const { fury } = s.weapon;
  if (fury && m && !s.fury && s.move !== fury.finale) { s.meter = Math.min(1, s.meter + fury.fill); s.lull = ticks(fury.waitMs); }
  if (m?.charges) fillMeter(s, ((s.weapon.ultimate?.fill?.[level] ?? 0) + (preshot && level ? s.weapon.ultimate?.preshot ?? 0 : 0)) * m.hits[Math.max(0, currentHit(s))].power);
}
/** Une de ses flèches touche à la bonne distance : la jauge monte. `share` : part du tir qu'elle représente. */
export function feedSweet(s: Slayer, level: number, share: number): void {
  fillMeter(s, (s.weapon.ultimate?.sweet?.[level] ?? 0) * share);
  s.trace = Math.min(1, s.trace + (s.weapon.trace?.sweet ?? 0) * share);
}
function fillMeter(s: Slayer, share: number): void { if (s.weapon.ultimate) s.meter = Math.min(1, s.meter + share); }

/** Il vient de lâcher une charge vers `away` + 180° : si l'attaque arrive maintenant, les deux coups se heurtent. */
function clashes(s: Slayer, away: number): boolean {
  const c = s.weapon.clash;
  const m = moveOf(s);
  if (!c || !m?.charges || chargeLevel(s) < c.level) return false;
  const since = s.t - ticks(m.windup);
  return since > 0 && since <= ticks(c.ms) && Math.cos(s.facing - away - Math.PI) >= Math.cos(c.half);
}

/** Un pas de duel : le monstre pousse, chaque appui sur l'attaque repousse. */
function struggle(s: Slayer, input: SlayerInput): void {
  const d = s.duel!;
  s.t++;
  d.since++;
  if (input.left && d.since >= ticks(DUEL.gapMs)) { d.push += DUEL.press; d.since = 0; }
  if (msOf(s.t) > DUEL.graceMs) d.push -= d.drain * DT;
  const late = msOf(s.t) >= DUEL.maxMs;
  if (d.push >= 1 || (late && d.push >= 0.5)) winDuel(s);
  else if (d.push <= 0 || late) loseDuel(s);
}
/** Il l'emporte (ou le monstre lâche prise tout seul) : sa lame achève le coup qu'elle avait commencé, et la suite est déjà chargée. */
export function winDuel(s: Slayer): void {
  const { move, charge, at, struck } = s.duel!;
  const m = s.weapon.moves[move];
  Object.assign(s, { action: 'attack', move, charge, struck, t: Math.max(at, ticks(m.windup) + ticks(lastHit(m).from)), clashed: true, primed: ticks(s.weapon.clash!.prime), grace: ticks(SLAYER.graceMs), buffer: null, duel: null, settled: { won: true, lost: 0 } });
  fillMeter(s, s.weapon.ultimate?.clash ?? 0);
}
function loseDuel(s: Slayer): void {
  const { blow, away, fells } = s.duel!;
  Object.assign(s, { action: 'idle', duel: null });
  s.settled = { won: false, lost: hurtSlayer(s, blow, away, Math.max(fells, DUEL.fells)).lost };
}

/** armor : encaissé ; guard : bloqué ; perfect : garde parfaite ; broken : la garde a cédé ; clash : un duel de force commence. */
export type Outcome = 'clash' | 'armor' | 'guard' | 'perfect' | 'broken' | 'hurt' | 'dead';

/** Une attaque l'atteint et le pousse vers `away`. `solid` : on peut la briser (repels dans boss.ts). `fells` : elle le projette d'autant de mètres et le met à terre. `won` : duels qu'il a déjà perdus. `lost` = points de vie perdus. */
export function hurtSlayer(s: Slayer, blow: number, away: number, fells = 0, solid = false, won = 0): { outcome: Outcome; lost: number } {
  if (solid && clashes(s, away)) {
    s.duel = { push: DUEL.start[chargeLevel(s)], drain: strain(won), since: 0, blow, away, fells, move: s.move!, charge: s.charge, at: s.t, struck: s.struck };
    Object.assign(s, { action: 'duel', t: 0, move: null, charge: 0, buffer: null, facing: away + Math.PI });
    return { outcome: 'clash', lost: 0 };
  }
  const damage = blow * s.kit.taken * (s.shell > 0 ? SCALES.taken : 1);
  const g = s.weapon.guard;
  const before = s.hp;
  const lose = (x: number) => { s.hp = Math.max(0, s.hp - Math.round(x)); return before - s.hp; };
  const facing = g && Math.cos(s.facing - away - Math.PI) >= Math.cos(g.half);
  let factor = 1;
  let outcome: Outcome = 'hurt';
  const blocks = g && facing && guarding(s);
  if (blocks) {
    if (s.action === 'guard' && msOf(s.t) < g.perfectMs) {
      s.riposte = ticks(g.counterMs);
      s.parried = true;
      fillMeter(s, s.weapon.ultimate?.perfect ?? 0);
      return { outcome: 'perfect', lost: 0 };
    }
    const cost = damage * g.cost;
    if (s.stamina >= cost) {
      spend(s, cost);
      const lost = lose(damage * g.chip);
      if (s.hp > 0) {
        fillMeter(s, s.weapon.ultimate?.block ?? 0);
        if (s.action === 'guard') Object.assign(s, { slide: ticks(180), dirX: Math.cos(away), dirY: Math.sin(away), reply: ticks(g.replyMs) });
        return { outcome: 'guard', lost };
      }
    } else {
      spend(s, s.stamina);
      factor = SLAYER.brokenFactor;
      outcome = 'broken';
    }
  } else if (holding(s, 'armor')) {
    const lost = lose(damage * SLAYER.armorFactor);
    if (s.hp > 0) return { outcome: 'armor', lost };
  }
  if (s.hp > 0) lose(damage * factor);
  leaveGuard(s);
  if (!s.hp) settleDown(s);
  if (s.hp > 0) dismount(s); else if (s.steed) release(s.steed); // le coup le jette à bas
  Object.assign(s, { action: s.hp <= 0 ? 'dead' : fells ? 'felled' : 'hurt', fling: fells, t: 0, move: null, charge: 0, buffer: null, riposte: 0, reply: 0, dirX: Math.cos(away), dirY: Math.sin(away) });
  return { outcome: s.hp > 0 ? outcome : 'dead', lost: before - s.hp };
}

/** Une attaque le traverse pendant sa roulade : bien placée, celle-ci ne le fatigue pas. Vrai si ses lames tranchent au passage. */
export function grazeSlayer(s: Slayer): boolean {
  if (s.grazed || !rolledThrough(s)) return false;
  s.grazed = true;
  s.rolls--;
  const { fury, slice, steady } = s.weapon;
  if (steady) {
    s.stamina = Math.min(s.kit.stamina, s.stamina + steady.stamina);
    fillMeter(s, steady.meter);
    s.trace = Math.min(1, s.trace + steady.trace);
  }
  if (fury && s.fury) { s.meter = Math.min(1, s.meter + fury.extend); s.stamina = Math.min(s.kit.stamina, s.stamina + fury.dodge.stamina); }
  else if (fury) { s.meter = Math.min(1, s.meter + fury.graze); s.lull = ticks(fury.waitMs); }
  return s.slice = Boolean(slice);
}
