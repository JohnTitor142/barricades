// Le sac de matériaux : gardé dans le navigateur, montré dans le menu, et annoncé pendant le combat.
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { type Bag, addLoot, readBag, writeBag } from '../../../shared/src/loot.ts';

const KEY = 'sac';
const ICONS: Record<string, string> = { // dessins 34 x 34, comme ceux des sorts
  corne: '<path d="M7 28q2-17 21-23q-8 9-9 23zM8 23l11 1M11 17l9 1M16 11l7 1"/>',
  membrane: '<path d="M4 9q12-6 26 0q-4 5-3 11q-5-3-8 1q-2-4-7-1q0-8-8-11zM17 7l2 14M9 8l3 12M25 8l2 12"/>',
  aiguillon: '<path d="M17 3l6 13l-3 1l5 9l-8 5l-8-5l5-9l-3-1zM17 9v17"/>',
  ecaille: '<path d="M17 4q11 3 11 13q0 9-11 14Q6 26 6 17Q6 7 17 4zM17 10q6 2 6 8q0 5-6 8q-6-3-6-8q0-6 6-8z"/>',
  cuir: '<path d="M8 5l5 3h8l5-3l3 6l-4 4v6l4 5l-6 3l-6-3l-6 3l-6-3l4-5v-6L5 11z"/>',
};
const icon = (id: string) => `<svg viewBox="0 0 34 34" aria-hidden="true">${ICONS[id]}</svg>`;

export class Satchel {
  private kept: Bag = {}; // si le navigateur refuse d'enregistrer
  private refused = false;
  private won: Bag = {}; // gagné dans ce combat
  private readonly shelf: HTMLElement;
  private readonly news: HTMLElement;

  constructor(shelf: HTMLElement, news: HTMLElement) {
    this.shelf = shelf;
    this.news = news;
    globalThis.addEventListener('storage', (e) => { if (e.key === KEY) this.show(); }); // un autre onglet du jeu
    this.show();
  }

  get bag(): Bag {
    if (this.refused) return this.kept;
    try { return readBag(localStorage.getItem(KEY)); } catch { this.refused = true; return this.kept; }
  }
  /** Nouveau combat. */
  open(): void { this.won = {}; this.news.replaceChildren(); this.show(); }
  earn(loot: Bag): void {
    if (!Object.keys(loot).length) return;
    const bag = addLoot(this.bag, loot); // relu à chaque fois : deux onglets ne s'effacent pas l'un l'autre
    this.kept = bag;
    if (!this.refused) try { localStorage.setItem(KEY, writeBag(bag)); } catch { this.refused = true; }
    this.won = addLoot(this.won, loot);
    for (const [id, n] of Object.entries(loot)) {
      const line = document.createElement('div');
      line.innerHTML = `${icon(id)}<b>+${n}</b> ${MATERIALS[id].name}`;
      this.news.append(line);
      setTimeout(() => line.remove(), 5000);
    }
    this.show();
  }
  private show(): void {
    const { bag } = this;
    this.shelf.replaceChildren(...Object.entries(MATERIALS).map(([id, m]) => {
      const card = document.createElement('div');
      card.className = bag[id] ? '' : 'none';
      card.dataset.id = id;
      card.innerHTML = `${icon(id)}<b>${bag[id] ?? 0}</b><span>${m.name}<small>${m.from}</small></span>${this.won[id] ? `<em>+${this.won[id]}</em>` : ''}`;
      return card;
    }));
    if (!this.refused) return;
    const note = document.createElement('p');
    note.textContent = 'Ton navigateur refuse d’enregistrer : ce sac sera perdu quand tu fermeras la page.';
    this.shelf.append(note);
  }
}
