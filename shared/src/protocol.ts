// Messages entre la page et le serveur, en JSON. Changer PROTOCOL à chaque changement incompatible : la page périmée est invitée à se recharger.
import type { AilingView } from './ailments.ts';
import { COAT_IDS } from './content/coats.ts';
import type { Worn } from './content/armor.ts';
import type { Shot } from './shots.ts';
import type { Slayer } from './slayer.ts';
import type { Ailment } from './content/elements.ts';
import { type Steed, type SteedView, packSteed, unpackSteed, validSteed } from './steed.ts';
import type { Smoke } from './gear.ts';
import type { TrapKind } from './content/traps.ts';
import type { Hunter, Own } from './tally.ts';

export const PROTOCOL = 32;

/** Ce que les autres voient de mon chasseur, en tableau pour rester court (30 fois par seconde). */
export type Pose = [x: number, y: number, facing: number, hp: number, stamina: number, drawn: number, action: number, t: number, move: string,
  charge: number, fury: number, riposte: number, slide: number, dirX: number, dirY: number, mx: number, my: number, sprint: number, lifting: number, shell: number, pitch: number, push: number, coat: number, stone: number, ...steed: SteedView]; // stone : pétrifié ; push : duel de force ; coat : enduit de ses flèches
const POSE = 24; // avant la monture
const ACTIONS: Slayer['action'][] = ['idle', 'roll', 'attack', 'guard', 'sheathe', 'hurt', 'dead', 'cast', 'vault', 'drink', 'stumble', 'winded', 'felled', 'carve', 'mount', 'duel', 'reload', 'trap', 'throw'];
const round = (v: number) => Math.round(v * 100) / 100;

/** lifting : identifiant de l'allié que je relève, 0 sinon. */
export function pack(s: Slayer, mx: number, my: number, sprint: boolean, lifting: number): Pose {
  return [round(s.x), round(s.y), round(s.facing), s.hp, Math.round(s.stamina), Number(s.drawn), ACTIONS.indexOf(s.action), s.t, s.move ?? '',
    s.charge, Number(s.fury), s.riposte, s.slide, round(s.dirX), round(s.dirY), round(mx), round(my), Number(sprint), lifting, s.shell, round(s.pitch), round(s.duel?.push ?? 0), COAT_IDS.indexOf(s.quiver?.coat ?? 'simple'), s.stone, ...packSteed(s.steed)];
}
export function unpack(s: Slayer, p: Pose): { mx: number; my: number; sprint: boolean } {
  const [x, y, facing, hp, stamina, drawn, action, t, move, charge, fury, riposte, slide, dirX, dirY, mx, my, sprint, , shell, pitch, push, coat, stone, ...steed] = p;
  const known = move in s.weapon.moves; // un coup d'une autre arme (changement en cours de route) est ignoré
  Object.assign(s, { x, y, facing, hp, stamina, drawn: Boolean(drawn), action: ACTIONS[action] === 'attack' && !known ? 'idle' : ACTIONS[action], t, move: known ? move : null, charge, fury: Boolean(fury), riposte, slide, dirX, dirY, shell, stone, pitch, duel: ACTIONS[action] === 'duel' ? { push } : null, steed: unpackSteed(steed) });
  if (s.quiver) s.quiver.coat = COAT_IDS[coat];
  return { mx, my, sprint: Boolean(sprint) };
}
export const isDrinking = (p: Pose): boolean => ACTIONS[p[6]] === 'drink';
/** Il vient de prendre un coup, ou de le bloquer. */
export const isStruck = (s: Pick<Slayer, 'action' | 'slide'>): boolean => ['hurt', 'felled', 'dead'].includes(s.action) || s.slide > 0;
export const wasStruck = (p: Pose): boolean => isStruck({ action: ACTIONS[p[6]], slide: p[12] });
/** Un petit coup le fait broncher en ce moment : ni garde, ni chute. */
export const isReeling = (p: Pose): boolean => ACTIONS[p[6]] === 'hurt';
export const isDown = (p: Pose): boolean => ACTIONS[p[6]] === 'dead';
export function validPose(p: unknown): p is Pose {
  return Array.isArray(p) && p.length === POSE + 5 && validSteed(p.slice(POSE)) && p.every((v, i) => (i === 8 ? typeof v === 'string' && v.length < 16 : Number.isFinite(v))) && p[6] in ACTIONS && p[22] in COAT_IDS
    && Math.abs(p[0] as number) < 500 && Math.abs(p[1] as number) < 500;
}

/** Un promeneur au bourg (20 fois par seconde). ready : il attend les autres au portail. */
export type Walk = [x: number, z: number, y: number, facing: number, mx: number, my: number, sprint: number, ready: number, seat: number, ...steed: SteedView]; // seat : ticks du saut en selle, 0 sinon
const WALK = 9;
export const packWalk = (at: { x: number; z: number; y: number }, facing: number, mx: number, my: number, sprint: boolean, ready: boolean, seat = 0, steed: Steed | null = null): Walk =>
  [round(at.x), round(at.z), round(at.y), round(facing), round(mx), round(my), Number(sprint), Number(ready), seat, ...packSteed(steed)];
export const validWalk = (p: unknown): p is Walk => Array.isArray(p) && p.length === WALK + 5 && validSteed(p.slice(WALK)) && p.every((v) => Number.isFinite(v)) && p.slice(0, 3).every((v) => Math.abs(v) < 500);

/** weapon : son modèle d'arme (arsenal.ts). worn : ses trois pièces d'armure. */
export interface Member { id: number; name: string; weapon: string; worn: Worn }
export type ToServer =
  | { t: 'join'; v: number; code: string; name: string; weapon: string; worn: Worn; open: string[] } // code vide : créer un salon ; open : monstres que son niveau lui ouvre
  | { t: 'choose'; weapon?: string; worn?: Worn; foe?: string; open?: string[] }
  | { t: 'start' }
  | { t: 'pose'; p: Pose }
  | { t: 'walk'; p: Walk } // au bourg
  | { t: 'hit'; damage: number; part: string; back: boolean; x: number; y: number; h: number; burst?: boolean; dose?: [Ailment, number] } // dose : ce que dépose l'enduit d'une flèche ; back : dans le dos ; burst : Rupture sur une plaie
  | { t: 'parry'; serial: number } // garde parfaite contre cette attaque
  | { t: 'duel'; serial: number } // duel de force contre cette attaque
  | { t: 'settle'; won: boolean } // il est fini
  | { t: 'roar' }
  | { t: 'trap'; kind: TrapKind; x: number; y: number } // je viens de poser un piège
  | { t: 'smoke'; x: number; y: number } // je viens de lancer une fumigène, qui tombera là
  | { t: 'own'; own: Own } // pour le bilan : ce que seule ma page sait
  | { t: 'done' } // j'ai fini de récolter
  | { t: 'shove'; to: number; x: number; y: number } // déplacement en mètres
  | { t: 'ping'; at: number };
/** Un projectile, en tableau lui aussi ; age à l'heure `clock`. */
export type PackedShot = [id: number, from: string, kind: number, x: number, y: number, tx: number, ty: number, age: number];
const KINDS: Shot['kind'][] = ['ball', 'drop', 'pool', 'bolt', 'block'];
export const packShot = (s: Shot): PackedShot => [s.id, s.from, KINDS.indexOf(s.kind), round(s.x), round(s.y), Math.round(s.tx * 1e4) / 1e4, Math.round(s.ty * 1e4) / 1e4, Math.round(s.age)];
export const unpackShot = ([id, from, kind, x, y, tx, ty, age]: PackedShot, late: number): Shot => ({ id, from, kind: KINDS[kind], x, y, tx, ty, age: age + late });

export interface World {
  t: 'world';
  clock: number; // heure du combat (ms), pour caler les pages dessus
  boss: [x: number, y: number, facing: number, hp: number, attack: string, serial: number, time: number, near: number, walking: number, target: number,
    stun: number, gauge: number, whole: number, wear: number[], pivot: [by: number, t: number, ms: number] | 0, rage: 0 | 1 | 2, keep: number, wound: [zone: string, left: number, sore: number], reel: [t: number, ms: number] | 0, ailing: AilingView]; // wound : voir woundView ; keep : part gardée du repos de cette attaque ; pivot : à-coup en cours ; stun : ms restantes sur whole ; gauge : de 0 à 1 ; wear : usure des parties, dans l'ordre de la fiche
  // rage : 1 en rage, 2 épuisé
  shots: PackedShot[];
  traps: [id: number, kind: TrapKind, x: number, y: number][];
  players: [id: number, pose: Pose, down: number, lift: number][]; // down : ms restantes à terre ; lift : relevé de 0 à 1
  lives: number;
  duel: [by: number, won: number]; // by : qui le tient, 0 sinon ; won : duels qu'il a perdus
}
export type ToClient =
  | { t: 'room'; code: string; you: number; members: Member[]; foe: string; fighting: boolean; host: number; open: string[] } // host : le plus ancien du salon ; open : les monstres que son niveau ouvre à tous
  | { t: 'go'; foe: string; hp: number; x: number; y: number }
  | World
  | { t: 'town'; walks: [id: number, walk: Walk][]; ready: number[]; waiting: number[]; left: number | null } // waiting : ceux qu'on attend ; left : ms avant le départ, quand tous sont prêts
  | { t: 'hit'; by: number; damage: number; part: string; x: number; y: number; h: number; burst: boolean }
  | { t: 'parry'; by: number }
  | { t: 'duel'; by: number }
  | { t: 'settle'; by: number; won: boolean }
  | { t: 'roar'; by: number; heard: boolean } // heard : à portée du monstre
  | { t: 'smoke'; by: number } & Pick<Smoke, 'x' | 'y'>
  | { t: 'shove'; by: number; x: number; y: number }
  | { t: 'up'; hp: number; x: number; y: number; lifted: boolean } // debout : relevé sur place, ou revenu à distance
  | { t: 'end'; won: boolean; caught: boolean; team: Hunter[] } // gagné : la récolte commence ; perdu : le salon est de nouveau libre
  | { t: 'harvest'; left: number; votes: number[]; players: World['players'] } // left : ms restantes ; votes : ceux qui ont fini
  | { t: 'over' } // fin de la récolte
  | { t: 'pong'; at: number }
  | { t: 'refused'; why: string };
