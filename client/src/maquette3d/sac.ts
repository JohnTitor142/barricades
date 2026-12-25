// L'écran d'équipement du menu : le chasseur et ses emplacements à gauche, l'inventaire à onglets à droite, glisser-déposer
// de l'un à l'autre. Un clic montre la fiche de l'objet, un double clic l'équipe. Annonce aussi le butin pendant le combat.
import { type Kit, PIECES, type Worn, kitOf } from '../../../shared/src/content/armor.ts';
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { SLOTS, SPELLS, type Slot } from '../../../shared/src/content/spells.ts';
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import { WEAPONS } from '../../../shared/src/content/weapons.ts';
import { type Bag, addLoot, canMake, comingSoon, costOf, make, owns, wear } from '../../../shared/src/loot.ts';
import type { Vault } from './coffre.ts';
import { icon } from './icones.ts';

const find = (id: string) => document.getElementById(id)!;
const DRAG_PX = 6; // en deçà, c'est un clic
type Change = 'forge' | 'porte' | 'arme';
type Tab = 'armes' | 'armure' | 'materiaux';
/** Un emplacement du chasseur : une pièce d'armure, ou son arme. */
type Place = Slot | 'arme';
const isArm = (id: string) => Object.hasOwn(ARMS, id);
const placeOf = (id: string): Place => (isArm(id) ? 'arme' : PIECES[id].slot);
const nameOf = (id: string) => (ARMS[id] ?? PIECES[id] ?? MATERIALS[id]).name;
/** Comment se joue chaque type d'arme, quel que soit le modèle. */
const STYLES: Record<string, string> = { epee: 'lente et brutale, charge tes coups', lames: 'rapides, roule à travers les attaques', lance: 'solide, tiens la garde puis riposte', arc: 'de loin, bande en marchant' };
/** Rareté, de 1 à 5 : la couleur de la case. Une pièce ou un matériau prend celle des armes du même monstre. */
const RANKS: Record<string, number> = { cuir: 2, corne: 3, membrane: 3, aiguillon: 3, ecaille: 3, jade: 4, perle: 4, eclat: 5, coeur: 5 };
const rank = (id: string) => ARMS[id]?.level ?? RANKS[id] ?? (id.startsWith('vouivre_') ? 3 : 1);
const stars = (n: number) => `<i class="stars" aria-hidden="true">${'★'.repeat(n)}</i>`;
const attack = (id: string) => Math.round(100 * ARMS[id].power);

export class Satchel {
  private won: Bag = {}; // gagné dans ce combat
  private trial: Partial<Record<Place, string>> = {}; // objets pas encore fabriqués, mis à l'essai pour l'entraînement
  private tab: Tab = 'armes';
  private picked: Record<Tab, string>; // l'objet dont on lit la fiche
  private readonly vault: Vault;
  private readonly changed: (what: Change) => void;
  /** Peut-on changer d'arme maintenant ? Pas en plein combat à plusieurs. */
  private readonly mayArm: () => boolean;

  constructor(vault: Vault, mayArm: () => boolean, changed: (what: Change) => void) {
    this.vault = vault;
    this.mayArm = mayArm;
    this.changed = changed;
    this.picked = { armes: vault.save.weapon, armure: 'vouivre_casque', materiaux: 'corne' };
    for (const el of document.querySelectorAll<HTMLElement>('[data-ico]')) el.innerHTML = icon(el.dataset.ico!);
    find('tabs').onclick = (e) => { const tab = (e.target as HTMLElement).closest('button')?.dataset.tab; if (tab) this.open(tab as Tab); };
    find('doll').addEventListener('click', (e) => {
      const place = (e.target as HTMLElement).closest<HTMLElement>('.slot')?.dataset.slot as Place | undefined;
      if (!place) return;
      const tab = place === 'arme' ? 'armes' : 'armure';
      this.picked[tab] = this.look[place];
      this.open(tab);
    });
    const cell = (e: Event) => (e.target as HTMLElement).closest<HTMLButtonElement>('.cell')?.value;
    find('stash').addEventListener('click', (e) => {
      const id = cell(e);
      if (id) { // sans tout redessiner : un double clic doit retrouver la même case
        this.picked[this.tab] = id;
        for (const el of find('stash').querySelectorAll<HTMLButtonElement>('.cell')) el.classList.toggle('picked', el.value === id);
        find('card').innerHTML = this.card();
      }
      const act = (e.target as HTMLElement).closest<HTMLButtonElement>('#card [data-act]');
      if (act?.dataset.act === 'forge') this.forge(act.value);
      else if (act) this.equip(act.value);
    });
    find('stash').addEventListener('dblclick', (e) => { const id = cell(e); if (id && !Object.hasOwn(MATERIALS, id)) this.equip(id); });
    find('try-all').onclick = () => { for (const slot of SLOTS) if (!owns(vault.save, `vouivre_${slot}`)) this.trial[slot] = `vouivre_${slot}`; this.show(); this.changed('porte'); };
    this.dragging();
    this.open(this.tab);
  }

  /** Ce qu'il a sur lui à l'écran : ce qu'il porte, et par-dessus ce qu'il essaie. */
  private get look(): Record<Place, string> { const { worn, weapon } = this.vault.save; return { ...worn, arme: weapon, ...this.trial }; }
  /** Ce que donne son équipement. Les essais ne comptent qu'à l'entraînement. */
  kit(training = false): Kit { const { arme, ...worn } = this.look; return training ? kitOf(worn as Worn, ARMS[arme].power) : kitOf(this.vault.save.worn, ARMS[this.weapon].power); }
  /** L'arme en main ; `shown`, celle qu'on voit au menu et à l'entraînement, essais compris. */
  get weapon(): string { return this.vault.save.weapon; }
  get shown(): string { return this.look.arme; }

  /** Équipe ce qu'il possède ; met le reste à l'essai, ou l'enlève s'il y était. */
  private equip(id: string): void {
    const place = placeOf(id);
    const mine = owns(this.vault.save, id);
    if (mine && place === 'arme' && !this.mayArm()) return;
    const tried = this.trial[place] === id;
    delete this.trial[place];
    if (mine) this.vault.save = wear(this.vault.save, id);
    else if (!tried) this.trial[place] = id;
    this.picked[place === 'arme' ? 'armes' : 'armure'] = id;
    this.show();
    this.changed(mine && place === 'arme' ? 'arme' : 'porte');
  }
  private forge(id: string): void {
    const { save } = this.vault;
    if (!canMake(save, id)) return;
    if (isArm(id) && !this.mayArm()) return;
    delete this.trial[placeOf(id)];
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

  private open(tab: Tab): void {
    this.tab = tab;
    for (const b of find('tabs').querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    for (const p of find('stash').querySelectorAll<HTMLElement>('[role=tabpanel]')) p.hidden = p.id !== `tab-${tab}`;
    this.show();
  }

  /** La case d'une arme ou d'une pièce. */
  private cell(id: string): string {
    const { save } = this.vault;
    const place = placeOf(id);
    const on = this.look[place] === id;
    const [state, badge] = on ? (owns(save, id) ? ['porté', '✓'] : ['à l’essai', '']) : owns(save, id) ? ['à toi', ''] : canMake(save, id) ? ['à fabriquer', '+'] : comingSoon(id) ? ['à venir', '?'] : ['manque', ''];
    return `<button class="cell r${rank(id)}${id === this.picked[this.tab] ? ' picked' : ''}" value="${id}" data-state="${state}" aria-pressed="${on}" aria-label="${nameOf(id)}, ${state}" title="${nameOf(id)}">${icon(id)}${isArm(id) ? stars(ARMS[id].level) : ''}${badge ? `<b>${badge}</b>` : ''}</button>`;
  }

  /** La fiche de l'objet choisi. */
  private card(): string {
    const { save } = this.vault;
    const id = this.picked[this.tab];
    const head = (kind: string, name = nameOf(id)) => `<div class="photo r${rank(id)}">${icon(id)}</div><h3>${name}</h3><p class="kind">${kind}</p>`;
    if (this.tab === 'materiaux') {
      const uses = [...Object.keys(ARMS), ...Object.keys(PIECES)].filter((x) => costOf(x)?.[id]);
      return `${head(`Matériau · tu en as ${save.bag[id] ?? 0}`)}<p>${MATERIALS[id].from}.</p><p class="kind">Sert à fabriquer</p><div class="uses">${uses.map((x) => `<span title="${nameOf(x)}">${icon(x)}</span>`).join('')}</div>`;
    }
    const mine = owns(save, id);
    const place = placeOf(id);
    const on = this.look[place] === id;
    const arm = ARMS[id];
    const gap = arm ? attack(id) - attack(save.weapon) : 0;
    const what = arm
      ? `${head(`${WEAPONS[arm.kind].name} ${stars(arm.level)}`)}<p class="force">Attaque <b>${attack(id)}</b>${gap ? `<em class="${gap > 0 ? 'more' : 'less'}">${gap > 0 ? '+' : '−'}${Math.abs(gap)}</em>` : ''}</p><p>${arm.help}</p>`
      : `${head(`Armure · ${place}`)}<p>${PIECES[id].help}</p>`;
    if (mine) return `${what}<div class="acts"><button data-act="equip" value="${id}"${on || (arm && !this.mayArm()) ? ' disabled' : ''}>${on ? (arm ? 'En main' : 'Porté') : 'Équiper'}</button></div>`;
    const cost = Object.entries(costOf(id)!).map(([m, n]) => `<li class="${(save.bag[m] ?? 0) >= n ? '' : 'short'}">${icon(m)}<span>${nameOf(m)}<small>${MATERIALS[m].from}</small></span><b>${save.bag[m] ?? 0}/${n}</b></li>`).join('');
    return `${what}<ul class="cost">${cost}</ul><div class="acts">${comingSoon(id) ? '' : `<button data-act="forge" value="${id}"${canMake(save, id) ? '' : ' disabled'}>Fabriquer</button>`}<button data-act="try" value="${id}">${on ? 'Finir l’essai' : 'Essayer'}</button></div>`;
  }

  show(): void {
    const { save } = this.vault;
    const { bag } = save;
    const { look, trial } = this;

    // Les emplacements autour du chasseur
    for (const el of find('doll').querySelectorAll<HTMLElement>('[data-slot]')) {
      const place = el.dataset.slot as Place;
      const id = look[place];
      const tried = Object.hasOwn(trial, place);
      el.className = `slot r${rank(id)}${tried ? ' trial' : ''}`;
      el.innerHTML = `${icon(id)}<span>${nameOf(id)}${tried ? '<em>à l’essai</em>' : ''}</span>`;
    }
    const kit = this.kit(true);
    const facts = [['Attaque', attack(look.arme)], ['Endurance', kit.stamina], ['Dégâts reçus', kit.taken < 1 ? `−${Math.round(100 - 100 * kit.taken)} %` : 'normaux'], ['Vitesse', kit.speed > 1 ? `+${Math.round(100 * kit.speed - 100)} %` : 'normale'],
      ['Sorts', kit.spells.map((s) => SPELLS[s].name).join(', ') || 'aucun']];
    find('stats').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    find('trial-note').hidden = !Object.keys(trial).length;

    // L'inventaire et la fiche
    const arms = Object.keys(ARMS);
    const pieces = Object.keys(PIECES);
    find('hunter').innerHTML = Object.values(WEAPONS).map((w) => `<div class="shelf"><h3>${w.name}<small>${STYLES[w.id]}</small></h3>${arms.filter((id) => ARMS[id].kind === w.id).map((id) => this.cell(id)).join('')}</div>`).join('');
    find('gear').innerHTML = SLOTS.map((slot) => `<div class="shelf"><h3>${slot}</h3>${pieces.filter((id) => PIECES[id].slot === slot).map((id) => this.cell(id)).join('')}</div>`).join('');
    find('satchel').innerHTML = Object.keys(MATERIALS).map((id) => `<button class="cell r${rank(id)}${id === this.picked.materiaux ? ' picked' : ''}" value="${id}" data-state="${bag[id] ? 'à toi' : 'manque'}" aria-label="${nameOf(id)} : ${bag[id] ?? 0}" title="${nameOf(id)}">${icon(id)}<b>${bag[id] ?? 0}</b>${this.won[id] ? `<em>+${this.won[id]}</em>` : ''}</button>`).join('');
    find('card').innerHTML = this.card();
    find('try').hidden = pieces.every((id) => owns(save, id));

    const badge = (tab: Tab, text: string) => { find('tabs').querySelector(`[data-tab=${tab}] i`)!.textContent = text; };
    const gained = Object.values(this.won).reduce((a, b) => a + b, 0);
    const ready = (ids: string[]) => { const n = ids.filter((id) => canMake(save, id)).length; return n ? `${n} à fabriquer` : ''; };
    badge('materiaux', gained ? `+${gained}` : '');
    badge('armes', ready(arms));
    badge('armure', ready(pieces));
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
      const card = (e.target as HTMLElement).closest<HTMLButtonElement>('#gear .cell, #hunter .cell');
      if (card && e.button === 0) held = { id: card.value, x: e.clientX, y: e.clientY, ghost: null, pointer: e.pointerId };
    });
    addEventListener('pointermove', (e) => {
      if (!held || e.pointerId !== held.pointer) return;
      if (!held.ghost) {
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < DRAG_PX) return;
        held.ghost = document.createElement('div');
        held.ghost.id = 'carried';
        held.ghost.innerHTML = `${icon(held.id)}${nameOf(held.id)}`;
        document.body.append(held.ghost);
        doll.classList.add('aimed');
        doll.querySelector(`[data-slot=${placeOf(held.id)}]`)!.classList.add('goal');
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
      if (ghost && over(e) && this.trial[placeOf(id)] !== id) this.equip(id);
    });
    addEventListener('pointercancel', drop);
    addEventListener('blur', drop);
  }
}
