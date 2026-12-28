// Le bilan d'une chasse, posé par-dessus le menu : durée, expérience, ce que chacun a fait, ce qu'on rapporte et ce qu'on peut en faire.
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import { BOSSES } from '../../../shared/src/content/bosses.ts';
import { CHARMS } from '../../../shared/src/content/trinkets.ts';
import { PIECES } from '../../../shared/src/content/armor.ts';
import { FOODS } from '../../../shared/src/content/vivres.ts';
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { type Bag, type Save, canMake, gemsOf } from '../../../shared/src/loot.ts';
import { mealOf } from '../../../shared/src/content/repas.ts';
import { ORDERS, pending, ready } from '../../../shared/src/primes.ts';
import { LEVEL_XP, levelOf, openFoes, payOf } from '../../../shared/src/rank.ts';
import type { Hunter, Tally } from '../../../shared/src/tally.ts';
import { clock, foeName } from './bestiaire.ts';
import { icon, portrait } from './icones.ts';
import { dish } from './taverne.ts';

export interface Spoils { sure: Bag; corps: Bag; queue: Bag; vivres: Bag }
export const noSpoils = (): Spoils => ({ sure: {}, corps: {}, queue: {}, vivres: {} });
export interface Hunted {
  foe: string; won: boolean; ms: number;
  caught: boolean; // capturé plutôt que tué
  left: number; // part de ses points de vie qui restait
  before: Save; after: Save; // le compte au début du combat, et maintenant
  spoils: Spoils;
  team: (Hunter & { me: boolean; color?: string })[];
}

const LINES: [keyof Tally, string, boolean][] = [ // vrai : plus il y en a, mieux c'est
  ['dealt', 'Dégâts', true], ['top', 'Plus gros coup', true], ['heads', 'Coups à la tête', true], ['broken', 'Parties cassées', true], ['bursts', 'Plaies éclatées', true],
  ['perfect', 'Gardes parfaites et duels', true], ['dodges', 'Attaques traversées', true], ['hits', 'Coups reçus', false], ['taken', 'Dégâts reçus', false], ['falls', 'Fois à terre', false], ['potions', 'Potions bues', false],
];
const ITEMS: Record<string, { name: string }> = { ...ARMS, ...PIECES, ...CHARMS };
const find = (id: string) => document.getElementById(id)!;
const clean = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); // les noms viennent des joueurs

export function showReport(h: Hunted): void {
  const { before, after, foe, won } = h;
  const gained = after.xp - before.xp;
  const [was, level] = [levelOf(before.xp), levelOf(after.xp)];
  const record = won && h.ms < (before.best[foe] ?? Infinity);
  const known = openFoes(before);
  const opened = openFoes(after).filter((id) => !known.includes(id));
  const makes = Object.keys(ITEMS).filter((id) => canMake(after, id) && !canMake(before, id));
  const orders = pending(after).filter((id) => ready(after, id));
  const best = (k: keyof Tally) => Math.max(...h.team.map((p) => p.tally[k]));
  const team = h.team.length > 1;
  const bag = (title: string, loot: Bag) => (Object.keys(loot).length ? `<h4>${title}</h4><ul class="spoils">${Object.entries(loot).map(([id, n]) => `<li${gemsOf(BOSSES[foe]).includes(id) ? ' class="gem"' : ''}>${FOODS[id] ? dish(id) : icon(id)}<span>${(MATERIALS[id] ?? FOODS[id]).name}</span><b>×${n}</b></li>`).join('')}</ul>` : '');
  const loot = bag(won ? 'Sûr' : 'Parties cassées', h.spoils.sure) + bag(h.caught ? 'Prime de capture' : 'Au couteau, sur le corps', h.spoils.corps) + bag('Sur la queue', h.spoils.queue) + bag('Vivres', h.spoils.vivres);
  find('report-body').innerHTML = `
    <header>${portrait(foe)}<div><h2 class="${won ? 'won' : 'lost'}">${h.caught ? 'Capture réussie' : won ? 'Chasse réussie' : 'Chasse perdue'}</h2>
      <p>${foeName(foe)} · ${clock(h.ms)}${record ? ` <em>${before.best[foe] ? `record battu (${clock(before.best[foe])})` : 'première victoire'}</em>` : won ? ` · record ${clock(after.best[foe] ?? h.ms)}` : ` · il lui restait ${Math.max(1, Math.round(100 * h.left))} %`}</p></div>
      <div class="xp"><b>Niveau ${level}${level > was ? ' <em>niveau gagné !</em>' : ''}</b><div class="bar"><i style="width:${(100 * (after.xp % LEVEL_XP)) / LEVEL_XP}%"></i></div><small>+${gained} d’expérience · <em>+${payOf({ foe, won, share: 1 - h.left })} écus</em>${before.meal ? `<br>Repas digéré : ${mealOf(before.meal)!.name}` : ''}</small></div></header>
    <section class="deeds"><table>${team ? `<thead><tr><th></th>${h.team.map((p) => `<th style="color:${p.color}">${clean(p.name)}</th>`).join('')}</tr></thead>` : ''}<tbody>${LINES.map(([k, name, good]) => `<tr><th>${name}</th>${h.team.map((p) => `<td${team && good && p.tally[k] && p.tally[k] === best(k) ? ' class="best"' : ''}>${Math.round(p.tally[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></section>
    <section class="haul">${loot || '<p>Rien rapporté cette fois. Casser une partie paie, même si la chasse est perdue.</p>'}
      ${opened.length ? `<h4>Nouveaux monstres</h4><ul class="spoils foes">${opened.map((id) => `<li>${portrait(id)}<span>${foeName(id)}</span></li>`).join('')}</ul>` : ''}
      ${orders.length ? `<h4>À livrer au panneau des primes</h4><ul class="spoils">${orders.map((id) => `<li>${icon(id)}<span>${MATERIALS[id].name}</span><b>×${ORDERS[id].n}</b></li>`).join('')}</ul>` : ''}
      ${makes.length ? `<h4>Tu peux maintenant fabriquer</h4><ul class="spoils">${makes.map((id) => `<li>${icon(id)}<span>${ITEMS[id].name}</span></li>`).join('')}</ul>` : ''}</section>`;
  find('report-body').scrollTop = 0;
  find('report').hidden = false;
  find('menu').inert = true;
  const close = find('report-close') as HTMLButtonElement;
  close.disabled = true; // il martelait peut-être encore le clic
  setTimeout(() => { close.disabled = false; }, 500);
}
/** Vrai s'il était ouvert. */
export function closeReport(): boolean {
  const open = !find('report').hidden;
  find('report').hidden = true;
  find('menu').inert = false;
  return open;
}
