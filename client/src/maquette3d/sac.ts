// L'écran d'équipement du menu : le chasseur et ses emplacements à gauche, l'inventaire à onglets à droite, glisser-déposer
// de l'un à l'autre (un clic fait pareil). Annonce aussi le butin pendant le combat.
import { type Kit, PIECES, type Worn, kitOf } from '../../../shared/src/content/armor.ts';
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { SLOTS, SPELLS, type Slot } from '../../../shared/src/content/spells.ts';
import { WEAPONS } from '../../../shared/src/content/weapons.ts';
import { type Bag, addLoot, canMake, make, owns, wear } from '../../../shared/src/loot.ts';
import type { Vault } from './coffre.ts';
import { icon } from './icones.ts';

const find = (id: string) => document.getElementById(id)!;
const DRAG_PX = 6; // en deçà, c'est un clic
type Change = 'forge' | 'porte' | 'arme';

export class Satchel {
  private won: Bag = {}; // gagné dans ce combat
  private trial: Partial<Worn> = {}; // pièces pas encore fabriquées, mises à l'essai pour l'entraînement
  private tab = 'armure';
  private readonly vault: Vault;
  private readonly changed: (what: Change) => void;
  /** Peut-on changer d'arme maintenant ? Pas en plein combat à plusieurs. */
  private readonly mayArm: () => boolean;

  constructor(vault: Vault, mayArm: () => boolean, changed: (what: Change) => void) {
    this.vault = vault;
    this.mayArm = mayArm;
    this.changed = changed;
    for (const card of find('hunter').querySelectorAll('button')) card.insertAdjacentHTML('afterbegin', icon(card.value));
    find('tabs').onclick = (e) => { const tab = (e.target as HTMLElement).closest('button')?.dataset.tab; if (tab) this.open(tab); };
    find('doll').addEventListener('click', (e) => { const slot = (e.target as HTMLElement).closest<HTMLElement>('.slot')?.dataset.slot; if (slot) this.open(slot === 'arme' ? 'armes' : 'armure'); });
    find('gear').addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (button?.className === 'make') this.forge(button.value);
      else if (button) this.equip(button.value);
    });
    find('hunter').addEventListener('click', (e) => { const card = (e.target as HTMLElement).closest('button'); if (card) this.equip(card.value); });
    find('try-all').onclick = () => { for (const slot of SLOTS) if (!owns(vault.save, `vouivre_${slot}`)) this.trial[slot] = `vouivre_${slot}`; this.show(); this.changed('porte'); };
    this.dragging();
    this.open(this.tab);
  }

  /** Ce qu'il a sur lui à l'écran : ce qu'il porte, et par-dessus ce qu'il essaie. */
  private get look(): Worn { return { ...this.vault.save.worn, ...this.trial }; }
  /** Ce que donne son armure. Les essais ne comptent qu'à l'entraînement. */
  kit(training = false): Kit { return kitOf(training ? this.look : this.vault.save.worn); }
  get weapon(): string { return this.vault.save.weapon; }

  private equip(id: string): void {
    if (Object.hasOwn(WEAPONS, id)) {
      if (!this.mayArm()) return;
      this.vault.save = { ...this.vault.save, weapon: id };
      this.show();
      this.changed('arme');
      return;
    }
    const { slot } = PIECES[id];
    delete this.trial[slot];
    if (owns(this.vault.save, id)) this.vault.save = wear(this.vault.save, id);
    else this.trial[slot] = id;
    this.show();
    this.changed('porte');
  }
  private forge(id: string): void {
    const { save } = this.vault;
    if (!canMake(save, id)) return;
    delete this.trial[PIECES[id].slot];
    this.vault.save = make(save, id);
    this.show();
    this.changed('forge');
  }

  /** Nouveau combat. */
  fresh(): void { this.won = {}; find('loot').replaceChildren(); this.show(); }
  earn(loot: Bag): void {
    if (!Object.keys(loot).length) return;
    const { save } = this.vault;
    this.vault.save = { ...save, bag: addLoot(save.bag, loot) };
    this.won = addLoot(this.won, loot);
    for (const [id, n] of Object.entries(loot)) {
      const line = document.createElement('div');
      line.innerHTML = `${icon(id)}<b>+${n}</b> ${MATERIALS[id].name}`;
      find('loot').append(line);
      setTimeout(() => line.remove(), 5000);
    }
    this.show();
  }

  private open(tab: string): void {
    this.tab = tab;
    for (const b of find('tabs').querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    for (const p of find('stash').querySelectorAll<HTMLElement>('[role=tabpanel]')) p.hidden = p.id !== `tab-${tab}`;
  }

  show(): void {
    const { save } = this.vault;
    const { bag } = save;
    const { look, trial } = this;

    // Les emplacements autour du chasseur
    for (const el of find('doll').querySelectorAll<HTMLElement>('[data-slot]')) {
      const slot = el.dataset.slot!;
      const id = slot === 'arme' ? save.weapon : look[slot as Slot];
      const name = slot === 'arme' ? WEAPONS[id].name : PIECES[id].name;
      const tried = Object.hasOwn(trial, slot);
      el.classList.toggle('trial', tried);
      el.innerHTML = `${icon(id)}<span>${name}${tried ? '<em>à l’essai</em>' : ''}</span>`;
    }
    const kit = kitOf(look);
    const facts = [['Endurance', kit.stamina], ['Dégâts reçus', kit.taken < 1 ? `−${Math.round(100 - 100 * kit.taken)} %` : 'normaux'], ['Vitesse', kit.speed > 1 ? `+${Math.round(100 * kit.speed - 100)} %` : 'normale'],
      ['Sorts', kit.spells.map((s) => SPELLS[s].name).join(', ') || 'aucun']];
    find('stats').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    find('trial-note').hidden = !Object.keys(trial).length;

    // Équipement
    const all = Object.entries(PIECES);
    find('gear').replaceChildren(...SLOTS.flatMap((slot) => all.filter(([, p]) => p.slot === slot).map(([id, p]) => {
      const mine = owns(save, id);
      const item = document.createElement('div');
      item.className = `item${mine ? '' : ' locked'}`;
      const on = look[slot] === id;
      const state = on ? (mine ? 'porté' : 'à l’essai') : mine ? '' : 'à fabriquer';
      item.innerHTML = `<button value="${id}" aria-pressed="${on}">${icon(id)}<b>${p.name}</b><em>${state}</em><small>${p.help}</small></button>`;
      if (!mine) {
        const cost = Object.entries(p.cost!).map(([m, n]) => `<span class="${(bag[m] ?? 0) >= n ? '' : 'short'}" title="${MATERIALS[m].name} : ${MATERIALS[m].from}">${icon(m)}${bag[m] ?? 0}/${n}</span>`).join('');
        item.insertAdjacentHTML('beforeend', `<div class="cost">${cost}<button class="make" value="${id}"${canMake(save, id) ? '' : ' disabled'}>Fabriquer</button></div>`);
      }
      return item;
    })));
    find('try').hidden = all.every(([id]) => owns(save, id));
    for (const card of find('hunter').querySelectorAll('button')) card.setAttribute('aria-pressed', String(card.value === save.weapon));

    // Matériaux
    find('satchel').replaceChildren(...Object.entries(MATERIALS).map(([id, m]) => {
      const card = document.createElement('div');
      card.className = bag[id] ? '' : 'none';
      card.dataset.id = id;
      card.innerHTML = `${icon(id)}<b>${bag[id] ?? 0}</b><span>${m.name}<small>${m.from}</small></span>${this.won[id] ? `<em>+${this.won[id]}</em>` : ''}`;
      return card;
    }));
    const badge = (tab: string, text: string) => { find('tabs').querySelector(`[data-tab=${tab}] i`)!.textContent = text; };
    const gained = Object.values(this.won).reduce((a, b) => a + b, 0);
    const ready = all.filter(([id]) => canMake(save, id)).length;
    badge('materiaux', gained ? `+${gained}` : '');
    badge('armure', ready ? `${ready} à fabriquer` : '');
    find('unsaved').hidden = !this.vault.refused;
  }

  /** Prendre une carte et la lâcher sur le chasseur. Évènements « pointer » : souris, stylet et doigt pareil. */
  private dragging(): void {
    let held: { id: string; x: number; y: number; ghost: HTMLElement | null; pointer: number } | null = null;
    const doll = find('doll');
    const over = (e: PointerEvent) => { const r = doll.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
    const drop = () => {
      held?.ghost?.remove();
      held = null;
      doll.classList.remove('aimed', 'over');
      for (const s of doll.querySelectorAll('.slot')) s.classList.remove('goal');
    };
    find('stash').addEventListener('pointerdown', (e) => {
      const card = (e.target as HTMLElement).closest<HTMLButtonElement>('#gear .item > button, #hunter button');
      if (card && e.button === 0) held = { id: card.value, x: e.clientX, y: e.clientY, ghost: null, pointer: e.pointerId };
    });
    addEventListener('pointermove', (e) => {
      if (!held || e.pointerId !== held.pointer) return;
      if (!held.ghost) {
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < DRAG_PX) return;
        const weapon = WEAPONS[held.id];
        held.ghost = document.createElement('div');
        held.ghost.id = 'carried';
        held.ghost.innerHTML = `${icon(held.id)}${(weapon ?? PIECES[held.id]).name}`;
        document.body.append(held.ghost);
        doll.classList.add('aimed');
        doll.querySelector(`[data-slot=${weapon ? 'arme' : PIECES[held.id].slot}]`)!.classList.add('goal');
      }
      held.ghost.style.transform = `translate(${e.clientX + 10}px, ${e.clientY + 8}px)`;
      doll.classList.toggle('over', over(e));
    });
    addEventListener('pointerup', (e) => {
      if (!held || e.pointerId !== held.pointer) return;
      const { id, ghost } = held;
      if (ghost) { // le navigateur envoie encore un clic : si on a lâché sur la carte elle-même, il ne doit rien faire
        const swallow = (c: Event) => c.stopPropagation();
        addEventListener('click', swallow, { capture: true });
        setTimeout(() => removeEventListener('click', swallow, { capture: true }), 0);
      }
      drop();
      if (ghost && over(e)) this.equip(id);
    });
    addEventListener('pointercancel', drop);
    addEventListener('blur', drop);
  }
}
