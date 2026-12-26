// Le panneau des primes : mes commandes, ce que j'en ai déjà, livrer ou refuser. Les règles sont dans shared/src/primes.ts.
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import type { Save } from '../../../shared/src/loot.ts';
import { ORDERS, deliver, ready, refuse } from '../../../shared/src/primes.ts';
import { foeName } from './bestiaire.ts';
import type { Vault } from './coffre.ts';
import { icon, portrait } from './icones.ts';
import { dish } from './taverne.ts';

const find = (id: string) => document.getElementById(id)!;
export function showOrders(save: Save): void {
  find('orders').innerHTML = save.orders.map((id) => {
    if (!id) return '<div class="order empty"><p>Place libre.<br>Une nouvelle commande arrive après ta prochaine victoire.</p></div>';
    const { foe, n, pay } = ORDERS[id];
    const done = ready(save, id);
    return `<div class="order${done ? ' done' : ''}"><div class="who">${portrait(foe)}<div><b>${foeName(foe)}</b><small>${MATERIALS[id].from}</small></div></div>
      <div class="want">${icon(id)}<span>${MATERIALS[id].name}</span><b>${save.bag[id] ?? 0}/${n}</b></div>
      <p class="pay">${dish('ecu')} ${pay} écus</p>
      <div class="acts"><button value="${id}" data-do="${done ? 'deliver' : 'hunt'}">${done ? 'Livrer' : 'Chasser'}</button><button value="${id}" data-do="refuse">Refuser</button></div></div>`;
  }).join('');
}
/** paid : une commande vient d'être livrée. hunt : il veut voir ce monstre au comptoir. */
export function mountOrders(vault: Vault, acted: (paid: boolean) => void, hunt: (foe: string) => void): void {
  find('orders').addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest('button');
    if (!button) return;
    const { value: id } = button;
    if (button.dataset.do === 'hunt') { hunt(ORDERS[id].foe); return; }
    const paid = button.dataset.do === 'deliver';
    vault.save = (paid ? deliver : refuse)(vault.save, id);
    acted(paid);
  });
}
