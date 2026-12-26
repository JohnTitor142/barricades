// Le panneau des primes : mes commandes du jour, ce que j'en ai déjà, livrer ou changer. Les règles sont dans shared/src/primes.ts.
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import type { Save } from '../../../shared/src/loot.ts';
import { ORDERS, daily, deliver, ready, swap, swapPrice } from '../../../shared/src/primes.ts';
import { openFoes } from '../../../shared/src/rank.ts';
import { foeName } from './bestiaire.ts';
import type { Vault } from './coffre.ts';
import { icon, portrait } from './icones.ts';
import { dish } from './taverne.ts';

const find = (id: string) => document.getElementById(id)!;
const DAY = 86_400_000;
const chance = () => Math.floor(Math.random() * 2 ** 31);
/** L'heure du joueur : le panneau change à SON minuit. */
const local = () => Date.now() - new Date().getTimezoneOffset() * 60_000;
/** Le panneau du jour, si on ne l'a pas encore. Vrai s'il vient de changer. */
export function renew(vault: Vault): boolean {
  const { save } = vault;
  const next = daily(save, Math.floor(local() / DAY), openFoes(save), chance());
  if (next === save) return false;
  vault.save = next;
  return true;
}

export function showOrders(save: Save): void {
  const cost = swapPrice(save);
  const wait = Math.ceil((DAY - (local() % DAY)) / 3_600_000);
  find('next-orders').textContent = wait > 1 ? `dans ${wait} heures` : 'dans moins d’une heure';
  find('orders').innerHTML = save.orders.list.map((id) => {
    const { foe, n, pay } = ORDERS[id];
    const head = `<div class="who">${portrait(foe)}<div><b>${foeName(foe)}</b><small>${MATERIALS[id].from}</small></div></div>`;
    if (save.orders.done.includes(id)) return `<div class="order paid">${head}<p>Livrée : ${pay} écus reçus.</p></div>`;
    const done = ready(save, id);
    return `<div class="order${done ? ' done' : ''}">${head}
      <div class="want">${icon(id)}<span>${MATERIALS[id].name}</span><b>${save.bag[id] ?? 0}/${n}</b></div>
      <div class="acts"><button value="${id}" data-do="${done ? 'deliver' : 'hunt'}">${done ? 'Livrer' : 'Chasser'}<small>+${pay} ${dish('ecu')}</small></button><button value="${id}" data-do="swap"${save.gold < cost ? ' disabled' : ''} title="Une autre commande à la place">Changer<small>−${cost} ${dish('ecu')}</small></button></div></div>`;
  }).join('');
}
/** acted : la sauvegarde a changé. hunt : il veut voir ce monstre au comptoir. */
export function mountOrders(vault: Vault, acted: () => void, hunt: (foe: string) => void): void {
  find('orders').addEventListener('click', (e) => {
    const button = (e.target as HTMLElement).closest('button');
    if (!button) return;
    const { value: id } = button;
    if (button.dataset.do === 'hunt') { hunt(ORDERS[id].foe); return; }
    const { save } = vault;
    const next = button.dataset.do === 'deliver' ? deliver(save, id) : swap(save, id, openFoes(save), chance());
    if (next === save) return;
    vault.save = next;
    acted();
  });
}
