// Le cerveau d'un monstre : à qui il s'en prend, comment il s'approche, quelle attaque il lance. PUR.
// Seul, il tourne dans la page ; à plusieurs, sur le serveur. Il ne sait pas qui est touché : voir coop.ts.
import { BOSS_SIZE, type BossAttack, type BossSheet } from './content/bosses.ts';
import { SLAYER } from './content/weapon.ts';
import { angleDiff, clamp, nextRandom, turnToward } from './math.ts';

// Rayon de l'arène : la traverser en sprintant prend 20 secondes.
export const ARENA = (SLAYER.sprint * 20) / 2 + 1;
const REST_MS = 1200; // pause entre deux attaques
const FIRST_MS = 1500;

/** Un chasseur vu par le monstre. `y` = profondeur (z dans l'affichage 3D). */
export interface Prey { id: number; x: number; y: number; alive: boolean }

export interface Boss {
  sheet: BossSheet;
  x: number;
  y: number;
  facing: number; // 0 = vers +y, comme l'affichage 3D (et non comme les chasseurs)
  hp: number;
  attack: BossAttack | null;
  serial: number; // change à chaque nouvelle attaque
  time: number; // ms dans l'attaque
  near: number; // 0 = version de loin, 1 = version de près
  cooldown: number;
  lastTwo: string[];
  walking: number; // vitesse de marche (m/s), 0 = immobile
  target: number;
  threat: Record<number, number>; // dégâts récents de chaque joueur
  size: number;
  seed: number;
}

export function createBoss(sheet: BossSheet, seed: number, players = 1, hpScale = 1): Boss {
  return { sheet, x: 0, y: -4, facing: 0, hp: Math.round(sheet.hp * hpScale), attack: null, serial: 0, time: 0, near: 0, cooldown: FIRST_MS + (players - 1) * 500,
    lastTwo: [], walking: 0, target: 0, threat: {}, size: BOSS_SIZE, seed };
}

export const flying = (b: Boss): boolean => Boolean(b.attack?.flight && b.time >= b.attack.flight.from && b.time < b.attack.flight.to);
/** Numéro du passage qui touche en ce moment, ou -1. */
export const activePass = (b: Boss): number => b.attack?.active.findIndex(([from, to]) => b.time >= from && b.time < to) ?? -1;
/** Distance en dessous de laquelle on est repoussé par son corps. */
export const bodyRadius = (b: Boss): number => 1.7 * b.size;

export function beginAttack(b: Boss, id: string): void {
  const attack = b.sheet.attacks.find((a) => a.id === id);
  if (!attack) throw new Error(`attaque inconnue : ${id}`);
  Object.assign(b, { attack, time: 0, walking: 0, serial: b.serial + 1 });
}
export function endAttack(b: Boss): void { Object.assign(b, { attack: null, time: 0, cooldown: REST_MS }); }

export function hurtBoss(b: Boss, damage: number, by: number): void {
  b.hp = Math.max(0, b.hp - damage);
  b.threat[by] = (b.threat[by] ?? 0) + damage;
}

/** Il s'en prend plutôt à qui est près et à qui frappe fort, avec un peu de hasard pour que chacun y passe. */
function pickTarget(b: Boss, prey: Prey[]): void {
  let best = -1;
  for (const p of prey) {
    const score = ((1 + (b.threat[p.id] ?? 0) / 400) / (Math.hypot(p.x - b.x, p.y - b.y) + 6)) * (p.id === b.target ? 0.75 : 1) * (0.7 + 0.6 * nextRandom(b));
    if (score > best) { best = score; b.target = p.id; }
  }
}

/** Se tourner, marcher, voler, choisir. `auto` = faux : il ne lance rien de lui-même. */
export function moveBoss(b: Boss, prey: Prey[], ms: number, auto = true): void {
  const dt = ms / 1000;
  for (const id in b.threat) b.threat[id] *= Math.exp(-dt / 12);
  const alive = prey.filter((p) => p.alive);
  let target = alive.find((p) => p.id === b.target);
  if (!target && alive.length) { pickTarget(b, alive); target = alive.find((p) => p.id === b.target); }
  const seen = target ?? prey.find((p) => p.id === b.target) ?? prey[0];
  b.walking = 0;
  if (!seen) return;
  const [dx, dy] = [seen.x - b.x, seen.y - b.y];
  const distance = Math.hypot(dx, dy);
  const want = Math.atan2(dx, dy);
  const a = b.attack;
  if (a) {
    if (!a.aims(b.time) || !target) return;
    const flight = flying(b) ? a.flight : undefined;
    if (!flight || distance > 4) b.facing = turnToward(b.facing, want, 2.2 * dt); // presque à la verticale : il ne pivote plus
    if (flight && b.time < flight.lock) {
      const gx = seen.x - Math.sin(b.facing) * flight.ahead * b.size - b.x;
      const gy = seen.y - Math.cos(b.facing) * flight.ahead * b.size - b.y;
      const k = Math.min(1, (flight.speed * dt) / (Math.hypot(gx, gy) || 1));
      b.x += gx * k;
      b.y += gy * k;
    }
    b.near = clamp((11 * (b.size / BOSS_SIZE) - distance) / 2.3, 0, 1); // morsure : du museau à 11 m jusqu'à 8,7 m
    return;
  }
  b.facing = turnToward(b.facing, want, 1.6 * dt);
  if (distance > b.sheet.stopAt && target) { // loin de sa cible, il accélère : sinon il ne la rattrape jamais dans une si grande arène
    b.walking = Math.min(6.5, Math.max(b.sheet.walkSpeed * b.size, (distance - 8) / 2));
    b.x += (dx / distance) * b.walking * dt;
    b.y += (dy / distance) * b.walking * dt;
  }
  const far = Math.hypot(b.x, b.y);
  const out = far - (ARENA - 6); // un piqué le long du mur peut finir trop près : il s'en écarte sans sauter
  if (out > 0) { const k = 1 - Math.min(out, 7 * dt) / far; b.x *= k; b.y *= k; }
  b.cooldown -= ms;
  if (!auto || b.cooldown > 0 || !target) return;
  const angle = Math.abs(angleDiff(want, b.facing));
  const options = b.sheet.attacks.filter((x) => x.range(distance, angle, () => nextRandom(b)));
  const fresh = options.filter((x) => b.lastTwo.length < 2 || b.lastTwo.some((id) => id !== x.id)); // pas trois fois de suite…
  const from = fresh.length ? fresh : options; // …sauf s'il n'a rien d'autre
  if (!from.length) return;
  const next = from[Math.floor(nextRandom(b) * from.length)];
  b.lastTwo = [...b.lastTwo, next.id].slice(-2);
  beginAttack(b, next.id);
}

/** Avance l'attaque en cours. Vrai quand elle vient de finir. */
export function tickAttack(b: Boss, ms: number, prey: Prey[] = []): boolean {
  if (!b.attack) return false;
  b.time += ms;
  if (b.time < b.attack.total) return false;
  endAttack(b);
  pickTarget(b, prey.filter((p) => p.alive));
  return true;
}
