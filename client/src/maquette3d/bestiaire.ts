// Le choix du monstre dans le menu : une grille, et la fiche de celui qu'on regarde (ce qui le blesse, ce qu'il laisse).
import { AILMENTS, ELEMENTS } from '../../../shared/src/content/elements.ts';
import { BOSSES } from '../../../shared/src/content/bosses.ts';
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { portrait } from './icones.ts';
import { BETES } from './monstres/index.ts';

const FIRST: Record<string, { name: string; blurb: string }> = {
  behemoth: { name: 'le Béhémoth', blurb: 'Un colosse lent : quatre attaques bien annoncées, une pour chaque place autour de lui. Parfait pour débuter.' },
  vouivre: { name: 'la Vouivre', blurb: 'Huit attaques, de près, de loin et des airs. Cornes, ailes et queue se cassent.' },
};
const ALL = { ...FIRST, ...BETES };
const bare = (name: string) => name.replace(/^(l[ae] |l’)/, '').replace(/^./, (c) => c.toUpperCase());

/** Remplit la grille ; rend de quoi afficher la fiche d'un monstre. */
export function mountBestiary(root: HTMLElement): (id: string) => void {
  // Du plus fragile au plus coriace : la grille se lit comme une progression.
  const ids = Object.keys(ALL).sort((a, b) => Number(b === 'behemoth') - Number(a === 'behemoth') || BOSSES[a].hp - BOSSES[b].hp);
  const best = (id: string) => Object.entries(BOSSES[id].weak).filter(([, stars]) => stars === 3).map(([kind]) => ELEMENTS[kind as keyof typeof ELEMENTS]);
  root.innerHTML = `<div id="beasts">${ids.map((id) => `<button value="${id}" aria-pressed="false">${portrait(id)}<b>${bare(ALL[id].name)}</b><span>${best(id).map((e) => `<i style="background:${e.color}" title="Craint : ${e.name}"></i>`).join('')}</span></button>`).join('')}</div><aside id="beast" aria-live="polite"></aside>`;
  return (id) => {
    const { weak, frail, parts, trophy } = BOSSES[id];
    const chips = (table: Record<string, { name: string; color: string }>, stars: Record<string, number>) => Object.entries(table).map(([kind, { name, color }]) => `<li style="--tint:${color}"${stars[kind] ? '' : ' class="none"'}>${name} <em>${stars[kind] ? '★'.repeat(stars[kind]) : '×'}</em></li>`).join('');
    const gives = (bag: Record<string, number>) => Object.entries(bag).map(([m, n]) => `${MATERIALS[m].name}${n > 1 ? ` ×${n}` : ''}`).join(', ');
    root.querySelector('#beast')!.innerHTML = `<h3>${bare(ALL[id].name)}</h3><p>${ALL[id].blurb}</p>
      <ul class="chips" aria-label="Éléments">${chips(ELEMENTS, weak)}</ul><ul class="chips" aria-label="Altérations">${chips(AILMENTS, frail)}</ul>
      <p class="kind">${[...parts.map((p) => `<b>${p.name}</b> : ${gives(p.gives)}`), `<b>Vaincu</b> : ${gives(trophy)}`].join(' · ')}</p>`;
  };
}
