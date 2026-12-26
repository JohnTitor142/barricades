// Le choix du monstre dans le menu : ton niveau, une grille par rang, et la fiche de celui qu'on regarde (ce qui le blesse, ce qu'il laisse).
import { AILMENTS, ELEMENTS } from '../../../shared/src/content/elements.ts';
import { BOSSES, HUNTED } from '../../../shared/src/content/bosses.ts';
import { CARVE } from '../../../shared/src/content/harvest.ts';
import { FLESH, FOODS } from '../../../shared/src/content/vivres.ts';
import { MATERIALS, gemOf } from '../../../shared/src/content/materials.ts';
import { type Save, meat } from '../../../shared/src/loot.ts';
import { ORDERS, pending } from '../../../shared/src/primes.ts';
import { LEVEL_XP, OPENS, gainOf, levelOf, openFoes, payOf, rankAt } from '../../../shared/src/rank.ts';
import { REVIEW, openNotes } from './carnet.ts';
import { portrait } from './icones.ts';
import { BETES } from './monstres/index.ts';

const FIRST: Record<string, { name: string; blurb: string }> = {
  behemoth: { name: 'le Béhémoth', blurb: 'Un colosse lent : quatre attaques bien annoncées, une pour chaque place autour de lui.' },
  vouivre: { name: 'la Vouivre', blurb: 'Couchée sur l’horizontale, elle prévient puis frappe d’un éclair, et enchaîne. Cornes, ailes et queue se cassent.' },
};
export const ALL = { ...FIRST, ...BETES };
export const bare = (name: string) => name.replace(/^(l[ae] |l’)/, '').replace(/^./, (c) => c.toUpperCase());
export const foeName = (id: string): string => bare(ALL[id].name);
/** « 4 min 05 ». */
export const clock = (ms: number): string => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`; };

export interface Bestiary {
  /** La fiche de ce monstre. */
  show(id: string): void;
  /** Le niveau, et les cadenas. `host` : les monstres ouverts par le premier du salon, qui valent pour tous. */
  open(save: Save, host?: string[]): void;
  /** Peut-on le combattre ? */
  has(id: string): boolean;
}

export function mountBestiary(root: HTMLElement): Bestiary {
  // Du plus fragile au plus coriace : la grille se lit comme une progression.
  const ids = [...HUNTED].sort((a, b) => BOSSES[a].hp - BOSSES[b].hp);
  const best = (id: string) => Object.entries(BOSSES[id].weak).filter(([, stars]) => stars === 3).map(([kind]) => ELEMENTS[kind as keyof typeof ELEMENTS]);
  const card = (id: string) => `<button value="${id}" aria-pressed="false">${portrait(id)}<b>${foeName(id)}</b><span>${best(id).map((e) => `<i style="background:${e.color}" title="Craint : ${e.name}"></i>`).join('')}</span><svg viewBox="0 0 24 24" aria-label="Fermé"><path d="M7 11V8a5 5 0 0 1 10 0v3"/><path class="body" d="M5 11h14v10H5z"/></svg></button>`;
  root.innerHTML = `<div id="lair"><div id="level"></div><div id="beasts">${OPENS.map((_, i) => `<h3 data-rank="${i + 1}">Rang ${i + 1}<small></small></h3>${ids.filter((id) => BOSSES[id].rank === i + 1).map(card).join('')}`).join('')}</div></div><aside id="beast" aria-live="polite"></aside>`;
  const find = (what: string) => root.querySelector<HTMLElement>(what)!;
  let save: Save;
  let allowed: string[] = [];
  let looked = '';
  const noted = (id: string) => REVIEW || (save?.kills[id] ?? 0) > 0;
  find('#beast').onclick = (e) => {
    if (!(e.target as HTMLElement).closest('[data-notes]')) return;
    e.stopPropagation(); // la page prendrait ce bouton pour le choix d'un monstre
    openNotes(looked, ids.filter(noted));
  };
  const show = (id: string) => {
    looked = id;
    const { weak, frail, parts, trophy, rank } = BOSSES[id];
    const chips = (table: Record<string, { name: string; color: string }>, stars: Record<string, number>) => Object.entries(table).map(([kind, { name, color }]) => `<li style="--tint:${color}"${stars[kind] ? '' : ' class="none"'}>${name} <em>${stars[kind] ? '★'.repeat(stars[kind]) : '×'}</em></li>`).join('');
    const gives = (bag: Record<string, number>) => Object.entries(bag).map(([m, n]) => `${MATERIALS[m].name}${n > 1 ? ` ×${n}` : ''}`).join(', ');
    const { main, others } = meat(BOSSES[id], 'corps');
    const sure = CARVE.sure - (save?.dry[id] ?? 0);
    const knife = `<b>Au couteau</b>, 3 fois${parts.some((p) => p.id === 'queue') ? ' et sur la queue tranchée' : ''} : au hasard ${[...new Set([main, ...others])].map((m) => MATERIALS[m].name).join(', ')} ou <b class="gem">${MATERIALS[gemOf(id)].name}</b> (${100 * CARVE.gem} %, sûre ${sure > 1 ? `dans ${sure} victoires au plus` : 'à la prochaine victoire'})${BOSSES[id].keeps ? `, ou <b class="gem">${MATERIALS[gemOf(BOSSES[id].keeps)].name}</b> (${100 * CARVE.kept} %)` : ''}${FLESH[id] ? `, et chaque fois 1 <b>${FOODS[FLESH[id]!].name}</b>` : ' ; rien ne s’y mange'}`;
    const past = save?.kills[id] ? `Vaincu ${save.kills[id]} fois · record ${clock(save.best[id])}` : 'Jamais vaincu';
    find('#beast').innerHTML = `<h3>${foeName(id)}</h3><p class="kind">Rang ${rank} · prime ${payOf({ foe: id, won: true, share: 1 })} écus · ${past}</p>${allowed.includes(id) ? '' : `<p class="shut">S’ouvre au niveau ${OPENS[rank - 1]}. L’entraînement, lui, est libre.</p>`}<p>${ALL[id].blurb}</p>${noted(id) ? '<button data-notes>Carnet : ses attaques</button>' : '<p class="kind">Carnet fermé : vaincs-le une fois pour revoir toutes ses attaques.</p>'}${(save ? pending(save) : []).filter((m) => ORDERS[m].foe === id).map((m) => `<p class="wanted">Commande : ${MATERIALS[m].name} ${save.bag[m] ?? 0}/${ORDERS[m].n}, ${ORDERS[m].pay} écus</p>`).join('')}
      <ul class="chips" aria-label="Éléments">${chips(ELEMENTS, weak)}</ul><ul class="chips" aria-label="Altérations">${chips(AILMENTS, frail)}</ul>
      <p class="kind">${[...parts.map((p) => `<b>${p.name}</b> : ${gives(p.gives)}`), `<b>Vaincu</b> : ${gives(trophy)}`].join(' · ')}</p><p class="kind">${knife}</p>`;
  };
  if (REVIEW) openNotes('', ids);
  return {
    show,
    has: (id) => allowed.includes(id),
    open(now, host) {
      save = now;
      allowed = host ?? openFoes(now);
      const level = levelOf(now.xp);
      const next = OPENS[rankAt(now.xp)];
      const xp = now.xp % LEVEL_XP;
      find('#level').innerHTML = `<b>Niveau ${level}</b><div class="bar" title="${xp} / ${LEVEL_XP} d’expérience"><i style="width:${(100 * xp) / LEVEL_XP}%"></i></div><small>${next ? `rang ${rankAt(now.xp) + 1} au niveau ${next}` : 'tous les rangs sont ouverts'}</small>`;
      for (const h of root.querySelectorAll<HTMLElement>('#beasts h3')) {
        const rank = Number(h.dataset.rank);
        const open = host ? ids.some((id) => BOSSES[id].rank === rank && host.includes(id)) : rank <= rankAt(now.xp);
        h.className = open ? '' : 'shut';
        h.querySelector('small')!.textContent = open ? '' : `niveau ${OPENS[rank - 1]}`;
      }
      for (const b of root.querySelectorAll<HTMLButtonElement>('#beasts button')) {
        const open = allowed.includes(b.value);
        b.classList.toggle('shut', !open);
        b.classList.toggle('new', open && !now.kills[b.value]);
        b.title = open ? `Une victoire : +${gainOf(now.xp, { foe: b.value, won: true, share: 1, ms: 0 })} d’expérience` : `Niveau ${OPENS[BOSSES[b.value].rank - 1]}`;
      }
      if (looked) show(looked);
    },
  };
}
