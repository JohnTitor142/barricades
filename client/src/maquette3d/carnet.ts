// Le carnet de chasse : toutes les attaques d'un monstre, filmées dans le vrai jeu (tools/carnet.mjs). Il s'ouvre après une première victoire.
// Avec ?carnet=tout dans l'adresse, il est ouvert pour tous et montre une vue d'ensemble : ce qui distingue chaque monstre du modèle, la Vouivre.
import type { BossAttack } from '../../../shared/src/content/bosses.ts';
import { BOSSES } from '../../../shared/src/content/bosses.ts';
import { type Note, blows, noteOf } from '../../../shared/src/notes.ts';
import { ALL, foeName } from './bestiaire.ts';
import { BEHEMOTH_LOOKS, type Look, VOUIVRE_LOOKS } from './foes.ts';
import { portrait } from './icones.ts';
import { BETES } from './monstres/index.ts';
import index from './assets/carnet/films.json';

interface Filmed { rest: Record<string, number>; films: Record<string, number[]> }
const films = index as unknown as Record<string, Filmed>;
const sheets = import.meta.glob<string>('./assets/carnet/*.webp', { query: '?url', import: 'default', eager: true });
const BLADE = 3.4; // hauteur que l'épée atteint (BLADE_TOP de main.ts)
export const REVIEW = new URLSearchParams(location.search).get('carnet') === 'tout';

const find = (id: string) => document.getElementById(id)!;
const looksOf = (id: string): Record<string, Look> => (id === 'vouivre' ? VOUIVRE_LOOKS : id === 'behemoth' ? BEHEMOTH_LOOKS : BETES[id].looks);
const sec = (ms: number) => `${(ms / 1000).toFixed(ms < 1000 ? 2 : 1).replace('.', ',')} s`;
const from = ([a, b]: [number, number]) => (b >= 60 ? (a < 2 ? 'à toute distance' : `à plus de ${a} m`) : a < 2 ? `à moins de ${b} m` : `de ${a} à ${b} m`);
const attacksOf = (id: string) => BOSSES[id].attacks.filter((a) => a.id !== BOSSES[id].rage?.cry);

/** Quand il la tente, en une phrase. */
function when(a: BossAttack, { ahead, behind }: Note): string {
  const place = ahead && behind ? (ahead.join() === behind.join() ? `Où que tu sois, ${from(ahead)}` : `Devant lui ${from(ahead)}, derrière ${from(behind)}`)
    : ahead ? `Devant lui, ${from(ahead)}` : behind ? `Derrière lui, ${from(behind)}` : 'Seulement à la suite d’un autre coup, ou sur ses flancs';
  return place + (a.after ? ', après sa première rage' : '');
}

function card(id: string, a: BossAttack, row: number): string {
  const { name, tell } = looksOf(id)[a.id];
  const n = noteOf(BOSSES[id], a);
  const names = (list: string[]) => [...new Set(list)].map((to) => looksOf(id)[to].name).join(', ');
  const chips = [
    a.damage ? `<b>${a.damage}</b> dégâts${n.hits > 1 ? ` × ${n.hits}` : ''}` : 'Sans dégâts',
    n.hits ? `Annonce <b>${sec(n.warn)}</b>` : '',
    n.strike ? `Frappe <b>${sec(n.strike)}</b>` : a.shoots ? 'Projectiles' : '',
    `Ouverture <b>${sec(n.open)}</b>`,
    a.fells ? 'Met à terre' : '', a.low ? 'Rase le sol' : '', a.broken ? `Partie cassée : ${a.broken.within ? 'plus rare' : 'plus jamais'}` : '',
  ].filter(Boolean);
  return `<article><div class="film" data-row="${row}" data-id="${a.id}" role="img" aria-label="${name}, filmé"><i></i></div><div>
    <h3>${name}</h3><p>${tell}</p><ul>${chips.map((c) => `<li>${c}</li>`).join('')}</ul>
    <small>${when(a, n)}.${n.next.length ? ` Enchaîne sur : ${names(n.next)}.` : ''}${n.angry.length ? ` En rage : ${names(n.angry)}.` : ''}</small></div></article>`;
}

/** Fait tourner les films à la vraie vitesse, ou au ralenti ; la bande sous l'image rougit pendant les coups. */
function roll(id: string, slow: boolean): void {
  const { films: reels } = films[id];
  const [columns, rows] = [Math.max(...Object.values(reels).map((t) => t.length - 1)), Object.keys(reels).length];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const box of find('notes-body').querySelectorAll<HTMLElement>('.film')) {
    const a = BOSSES[id].attacks.find((x) => x.id === box.dataset.id)!;
    const times = reels[a.id];
    const end = times.at(-1)!;
    const at = (column: number) => `${(100 * column) / (columns - 1)}% ${(100 * Number(box.dataset.row)) / (rows - 1)}%`;
    const hits = blows(a);
    const bar = box.firstElementChild as HTMLElement;
    for (const old of [...box.getAnimations(), ...bar.getAnimations()]) old.cancel();
    box.style.backgroundImage = `url(${sheets[`./assets/carnet/${id}.webp`]})`;
    box.style.backgroundSize = `${100 * columns}% ${100 * rows}%`;
    box.style.backgroundPosition = at(still ? Math.max(0, times.findIndex((t) => t > (hits[0]?.[0] ?? 0))) : 0);
    bar.style.background = `linear-gradient(90deg,#c98a2b ${(100 * (hits[0]?.[0] ?? end)) / end}%,#4d7896 0)`;
    bar.innerHTML = hits.map(([a, b]) => `<b style="left:${(100 * a) / end}%;width:${(100 * Math.min(b - a, end - a)) / end}%"></b>`).join('') + '<u></u>';
    if (still) continue;
    const timing = { duration: end * (slow ? 3 : 1) + 500, iterations: Infinity }; // une demi-seconde d'arrêt avant de reprendre
    const whole = end + 500 / (slow ? 3 : 1);
    box.animate([...times.slice(0, -1).map((t, i) => ({ backgroundPosition: at(i), offset: t / whole, easing: 'steps(1, end)' })), { backgroundPosition: at(times.length - 2), offset: 1 }], timing);
    bar.lastElementChild!.animate([{ left: '0%', offset: 0 }, { left: '100%', offset: end / whole }, { left: '100%', offset: 1 }], timing);
  }
}

/** Ce qui manque à un monstre pour valoir la Vouivre revue : corps à portée, frappes brèves, suites, variété, actes. */
export function reviewOf(id: string) {
  const sheet = BOSSES[id];
  const list = attacksOf(id).filter((a) => a.damage).map((a) => ({ a, n: noteOf(sheet, a) }));
  const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / Math.max(1, values.length);
  const high = Object.entries(films[id].rest).filter(([, y]) => y >= BLADE).map(([name]) => name);
  const facts = {
    attacks: list.length, warn: mean(list.map(({ n }) => n.warn)), open: mean(list.map(({ n }) => n.open)), pause: sheet.pauseMs ?? 1200,
    chain: sheet.combos ? sheet.combos.max.join(' puis ') : sheet.rage ? '1 puis 2' : '1', high, acts: list.filter(({ a }) => a.after).length,
  };
  const good = [!high.length, facts.pause <= 900, Boolean(sheet.combos), facts.attacks >= 10, facts.acts > 0];
  return { ...facts, good, score: good.filter(Boolean).length };
}

const overview = (): string => {
  const mark = (ok: boolean, text: string | number) => `<td class="${ok ? 'fine' : 'poor'}">${text}</td>`;
  const lines = Object.keys(films).map((id) => ({ id, r: reviewOf(id) })).sort((a, b) => a.r.score - b.r.score || a.r.attacks - b.r.attacks || b.r.warn - a.r.warn);
  return `<p class="lead">Chaque colonne compare au modèle, la Vouivre revue ; en rouge, ce qui reste à faire. Les moins avancés d’abord. Clique un monstre pour voir ses attaques.</p>
    <table><thead><tr><th>Monstre</th><th>Hors d’épée au repos</th><th>Attaques</th><th>Coups de suite (calme puis rage)</th><th>Pause entre deux coups</th><th>Attaques réservées à la rage</th><th>Annonce moyenne</th><th>Ouverture moyenne</th></tr></thead>
    <tbody>${lines.map(({ id, r }) => `<tr><th><button data-foe="${id}">${portrait(id)}${foeName(id)}</button></th>${mark(r.good[0], r.high.join(', ') || 'rien')}${mark(r.good[3], r.attacks)}${mark(r.good[2], r.chain)}${mark(r.good[1], sec(r.pause))}${mark(r.good[4], r.acts || 'aucune')}<td>${sec(r.warn)}</td><td>${sec(r.open)}</td></tr>`).join('')}</tbody></table>`;
};

let open = '';
let slow = false;
let shelf: string[] = []; // les monstres dont le carnet est ouvert
/** id vide : la vue d'ensemble. */
export function openNotes(id: string, known: string[]): void {
  shelf = known;
  open = id;
  const [count, at] = [shelf.length, shelf.indexOf(id)];
  find('notes-head').innerHTML = `${id ? `${portrait(id)}<div><h2>${foeName(id)}</h2><p>${attacksOf(id).length} attaques · ${ALL[id].blurb}</p></div>` : '<div><h2>Tous les monstres</h2></div>'}
    <nav>${id ? `<button data-do="slow" aria-pressed="${slow}">Ralenti</button>` : ''}${id && REVIEW ? '<button data-do="all">Vue d’ensemble</button>' : ''}${id && count > 1 ? `<button data-foe="${shelf[(at + count - 1) % count]}" aria-label="Monstre précédent">‹</button><button data-foe="${shelf[(at + 1) % count]}" aria-label="Monstre suivant">›</button>` : ''}<button data-do="close">Fermer</button></nav>`;
  const rows = id ? BOSSES[id].attacks : [];
  find('notes-body').innerHTML = id ? `<div class="reels">${rows.map((a, row) => card(id, a, row)).join('')}</div>` : overview();
  find('notes-body').scrollTop = 0;
  if (id) roll(id, slow);
  find('notes').hidden = false;
  find('menu').inert = true;
}
/** Vrai s'il était ouvert. */
export function closeNotes(): boolean {
  const was = !find('notes').hidden;
  if (!was) return false;
  find('notes').hidden = true;
  find('notes-body').innerHTML = ''; // arrête les films
  find('menu').inert = false;
  return true;
}
find('notes').onclick = (e) => {
  const { foe, do: what } = (e.target as HTMLElement).closest('button')?.dataset ?? {};
  if (foe) openNotes(foe, shelf);
  if (what === 'close') closeNotes();
  if (what === 'all') openNotes('', shelf);
  if (what === 'slow') { slow = !slow; find('notes-head').querySelector('[data-do=slow]')!.setAttribute('aria-pressed', String(slow)); roll(open, slow); }
};
