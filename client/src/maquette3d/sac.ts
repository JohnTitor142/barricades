// L'écran d'équipement du menu : le chasseur et ses emplacements à gauche, l'inventaire à onglets à droite, glisser-déposer
// de l'un à l'autre. Un clic montre la fiche de l'objet, un double clic l'équipe. Annonce aussi le butin pendant le combat.
import { type Kit, PIECES, SETS, type Worn, fullSet, kitOf } from '../../../shared/src/content/armor.ts';
import { FOODS } from '../../../shared/src/content/vivres.ts';
import { MATERIALS } from '../../../shared/src/content/materials.ts';
import { SLOTS, SPELLS } from '../../../shared/src/content/spells.ts';
import { CHARMS, type Charms, FAMILIES, type Trinket } from '../../../shared/src/content/trinkets.ts';
import { ARMS } from '../../../shared/src/content/arsenal.ts';
import { auraOf } from '../../../shared/src/content/elements.ts';
import { WEAPONS } from '../../../shared/src/content/weapons.ts';
import { mealOf } from '../../../shared/src/content/repas.ts';
import { type Bag, type Place, addLoot, canMake, comingSoon, costOf, larder, make, owns, placeOf, priceOf, sourceOf, takeOff, wear } from '../../../shared/src/loot.ts';
import type { Look } from './armes.ts';
import type { Vault } from './coffre.ts';
import { icon } from './icones.ts';
import { showOrders } from './primes.ts';
import { dish, effectOf, showTavern } from './taverne.ts';

const find = (id: string) => document.getElementById(id)!;
const DRAG_PX = 6; // en deçà, c'est un clic
const FINGER_PX = 10; // un doigt est moins précis
const HOLD_MS = 220; // doigt posé sans bouger : il prend la carte
type Change = 'forge' | 'porte' | 'essai' | 'chasse'; // chasse : il veut voir le monstre qui laisse ce matériau
/** Au bourg, chaque lieu ne montre que sa part : la forge ce qui reste à fabriquer, le coffre ce qu'on a. */
export type Lieu = 'forge' | 'coffre';
type Tab = 'armes' | 'armure' | 'accessoires' | 'materiaux';
const isArm = (id: string) => Object.hasOwn(ARMS, id);
const tabOf = (place: Place): Tab => (place === 'arme' ? 'armes' : place === 'anneau' || place === 'amulette' ? 'accessoires' : 'armure');
const nameOf = (id: string) => (ARMS[id] ?? PIECES[id] ?? CHARMS[id] ?? MATERIALS[id] ?? FOODS[id]).name;
const isFood = (id: string) => Object.hasOwn(FOODS, id);
/** L'image d'un matériau ou d'un vivre. */
const art = (id: string) => (isFood(id) ? dish(id) : icon(id));
const EMPTY: Partial<Record<Place, string>> = { anneau: 'Pas d’anneau', amulette: 'Pas d’amulette' };
/** Tout ce qui se fabrique. */
const GOODS = [ARMS, PIECES, CHARMS].flatMap((x) => Object.keys(x));
/** Comment se joue chaque type d'arme, quel que soit le modèle. */
const STYLES: Record<string, string> = { epee: 'lente et brutale, charge tes coups', lames: 'rapides, roule à travers les attaques', lance: 'solide, tiens la garde puis riposte', arc: 'de loin, bande en marchant' };
/** Rareté, de 1 à 5 : la couleur de la case. Un matériau prend celle des armes du même monstre. */
const RANKS: Record<string, number> = { cuir: 2, corne: 3, membrane: 3, aiguillon: 3, ecaille: 3, jade: 4, perle: 4, eclat: 5, coeur: 5, ...Object.fromEntries(Object.entries(MATERIALS).flatMap(([id, m]) => (m.look ? [[id, m.look.rank]] : []))) };
const levelOf = (id: string): number | undefined => (PIECES[id] ? SETS[PIECES[id].set] : ARMS[id] ?? CHARMS[id])?.level;
const rank = (id: string) => levelOf(id) ?? RANKS[id] ?? 1;
const stars = (n: number) => `<i class="stars" aria-hidden="true">${'★'.repeat(n)}</i>`;
const attack = (id: string) => Math.round(100 * ARMS[id].power);
/** « +5 % », « −10 % », ou « = » : ce que l'équipement change, en pour cent. */
const change = (times: number) => { const n = Math.round(100 * times - 100); return n ? `${n > 0 ? '+' : '−'}${Math.abs(n)} %` : '='; };

export class Satchel {
  private won: Bag = {}; // gagné dans ce combat
  private trial: Partial<Record<Place, string>> = {}; // objets pas encore fabriqués, mis à l'essai pour l'entraînement
  private tab: Tab = 'armes';
  private lieu: Lieu | null = null;
  private forged = new Set<string>(); // fabriqué pendant cette visite : quitte la grille, sa fiche reste sous les yeux
  private picked: Record<Tab, string>; // l'objet dont on lit la fiche
  private readonly vault: Vault;
  private readonly changed: (what: Change) => void;
  /** Peut-on changer d'arme maintenant ? Pas en plein combat à plusieurs. */
  private readonly mayArm: () => boolean;

  constructor(vault: Vault, mayArm: () => boolean, changed: (what: Change) => void) {
    this.vault = vault;
    this.mayArm = mayArm;
    this.changed = changed;
    this.picked = { armes: vault.save.weapon, armure: 'behemoth_casque', accessoires: 'force', materiaux: 'corne' };
    for (const el of document.querySelectorAll<HTMLElement>('[data-ico]')) el.innerHTML = icon(el.dataset.ico!);
    find('tabs').onclick = (e) => { const tab = (e.target as HTMLElement).closest('button')?.dataset.tab; if (tab) this.open(tab as Tab); };
    find('doll').addEventListener('click', (e) => {
      const place = (e.target as HTMLElement).closest<HTMLElement>('.slot')?.dataset.slot as Place | undefined;
      if (!place) return;
      const tab = tabOf(place);
      const id = this.on[place];
      if (id) this.picked[tab] = id;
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
      const prey = (e.target as HTMLElement).closest<HTMLElement>('#card [data-hunt]')?.dataset.hunt;
      if (prey) this.hunt(prey);
      const act = (e.target as HTMLElement).closest<HTMLButtonElement>('#card [data-act]');
      if (act?.dataset.act === 'forge') this.forge(act.value);
      else if (act?.dataset.act === 'set') this.trySet(act.value);
      else if (act?.dataset.act === 'off') this.remove(act.value);
      else if (act) this.equip(act.value);
    });
    find('stash').addEventListener('dblclick', (e) => { const id = cell(e); if (id && !Object.hasOwn(MATERIALS, id) && !isFood(id)) this.equip(id); });
    this.dragging();
    this.hovering();
    this.open(this.tab);
  }

  /** Ce qu'il a sur lui à l'écran : ce qu'il porte, et par-dessus ce qu'il essaie. */
  private get on(): Record<'arme' | keyof Worn, string> & Charms { const { worn, weapon } = this.vault.save; return { ...worn, arme: weapon, ...this.trial }; }
  /** Ce que donne son équipement. Les essais ne comptent qu'à l'entraînement, et le repas qu'à la vraie chasse. */
  kit(training = false): Kit {
    const { arme, ...worn } = this.on;
    if (training) return kitOf(worn, ARMS[arme].power);
    const { save } = this.vault;
    const kit = kitOf(save.worn, ARMS[save.weapon].power);
    if (save.meal) mealOf(save.meal)!.gives(kit);
    return kit;
  }
  /** L'arme en main ; `shown`, celle qu'on voit au menu et à l'entraînement, essais compris. */
  get weapon(): string { return this.vault.save.weapon; }
  get shown(): string { return this.on.arme; }
  /** Ce qu'on voit sur lui ; `shown`, essais compris. */
  look(shown = false): Look { return { weapon: shown ? this.shown : this.weapon, worn: this.armor(shown) }; }
  armor(shown = false): Worn { const { casque, plastron, bottes } = shown ? this.on : this.vault.save.worn; return { casque, plastron, bottes }; }

  /** Équipe ce qu'il possède ; met le reste à l'essai, ou l'enlève s'il y était. */
  private equip(id: string): void {
    const place = placeOf(id);
    const mine = owns(this.vault.save, id);
    if (mine && place === 'arme' && !this.mayArm()) return;
    const tried = this.trial[place] === id;
    delete this.trial[place];
    if (mine) this.vault.save = wear(this.vault.save, id);
    else if (!tried) this.trial[place] = id;
    this.picked[tabOf(place)] = id;
    this.show();
    this.changed(mine ? 'porte' : 'essai');
  }
  /** Les trois pièces d'un monstre d'un coup : portées si elles sont à lui, à l'essai sinon. */
  private trySet(set: string): void {
    for (const slot of SLOTS) {
      const id = `${set}_${slot}`;
      delete this.trial[slot];
      if (owns(this.vault.save, id)) this.vault.save = wear(this.vault.save, id);
      else this.trial[slot] = id;
    }
    this.show();
    this.changed('porte');
  }
  private remove(id: string): void {
    this.vault.save = takeOff(this.vault.save, placeOf(id) as Trinket);
    this.show();
    this.changed('porte');
  }
  private forge(id: string): void {
    const { save } = this.vault;
    if (!canMake(save, id)) return;
    if (isArm(id) && !this.mayArm()) return;
    delete this.trial[placeOf(id)];
    this.forged.add(id);
    this.vault.save = make(save, id);
    this.show();
    this.changed('forge');
  }

  /** Nouveau combat. */
  fresh(): void { this.won = {}; find('loot').replaceChildren(); this.show(); }
  /** food : vivres, rangés à part. */
  earn(loot: Bag, food: Bag = {}): void {
    const all = { ...loot, ...food };
    if (!Object.keys(all).length) return;
    const { save } = this.vault;
    this.vault.save = { ...save, bag: addLoot(save.bag, loot), food: addLoot(save.food, food) };
    this.won = addLoot(this.won, all);
    for (const [id, n] of Object.entries(all)) {
      const line = document.createElement('div');
      line.className = id.endsWith('_gemme') ? 'gem' : '';
      line.innerHTML = `${art(id)}<b>+${n}</b> ${nameOf(id)}`;
      find('loot').append(line);
      setTimeout(() => line.remove(), 5000);
    }
    this.show();
  }

  /** Il manque un matériau : on montre le monstre qui le laisse. */
  hunt(foe: string): void {
    this.changed('chasse');
    const page = find('pages').querySelector<HTMLElement>('[data-go=chasse]')!;
    if (page.checkVisibility()) page.click();
    const beast = find('foe').querySelector<HTMLElement>(`[value=${foe}]`)!;
    beast.click();
    beast.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  /** Limite l'inventaire à ce lieu, et s'ouvre sur ce qu'on y cherche ; null : tout. */
  at(lieu: Lieu | null): void {
    if (lieu === this.lieu) return;
    this.lieu = lieu;
    this.forged.clear();
    if (lieu === 'coffre') this.trial = {}; // ici, seulement ce qu'on possède : un essai s'arrête à la porte
    if (lieu === 'coffre') for (const id of Object.values(this.on)) if (id) this.picked[tabOf(placeOf(id))] = id; // d'abord ce qu'on porte
    if (lieu !== 'forge') { this.show(); return; }
    const ready = GOODS.find((id) => canMake(this.vault.save, id));
    if (ready) this.picked[tabOf(placeOf(ready))] = ready;
    this.open(ready ? tabOf(placeOf(ready)) : this.tab === 'materiaux' ? 'armes' : this.tab);
  }
  private kept(id: string): boolean {
    const { save } = this.vault;
    if (isFood(id)) return !this.lieu || (this.lieu === 'coffre' && Boolean(larder(save)[id])); // la forge n'en fait rien
    if (Object.hasOwn(MATERIALS, id)) return !this.lieu || Boolean(save.bag[id]);
    return !this.lieu || owns(save, id) === (this.lieu === 'coffre');
  }

  /** L'objet choisi sous les yeux, sans faire défiler la page. */
  reveal(): void {
    const seen = find('shelves').firstElementChild!;
    const mine = seen.querySelector<HTMLElement>(`#tab-${this.tab} .picked`);
    if (mine) seen.scrollTop += mine.getBoundingClientRect().top - seen.getBoundingClientRect().top - seen.clientHeight / 3;
  }
  private open(tab: Tab): void {
    this.tab = tab;
    for (const b of find('tabs').querySelectorAll('button')) b.setAttribute('aria-selected', String(b.dataset.tab === tab));
    for (const p of find('stash').querySelectorAll<HTMLElement>('[role=tabpanel]')) p.hidden = p.id !== `tab-${tab}`;
    this.show();
    this.reveal();
  }

  /** La case d'une arme ou d'une pièce. */
  private cell(id: string): string {
    const { save } = this.vault;
    const place = placeOf(id);
    const on = this.on[place] === id;
    const [state, badge] = on ? (owns(save, id) ? ['porté', '✓'] : ['à l’essai', '']) : owns(save, id) ? ['à toi', ''] : canMake(save, id) ? ['à fabriquer', '+'] : comingSoon(id) ? ['à venir', '?'] : ['manque', ''];
    return `<button class="cell r${rank(id)}${id === this.picked[this.tab] ? ' picked' : ''}" value="${id}" data-state="${state}" aria-pressed="${on}" aria-label="${nameOf(id)}, ${state}" title="${nameOf(id)}">${icon(id)}${stars(rank(id))}${badge ? `<b>${badge}</b>` : ''}</button>`;
  }

  /** Ce qu'est un objet : image, titre, stats. `lone` : sans bouton, pour le panneau au survol. */
  private about(id: string, lone = false): string {
    const head = (kind: string) => `<div class="name"><div class="photo r${rank(id)}">${icon(id)}</div><div><h3>${nameOf(id)}</h3><p class="kind">${kind}</p></div></div>`;
    const arm = ARMS[id];
    if (!arm) return CHARMS[id] ? `${head(`${FAMILIES[CHARMS[id].family].name} ${stars(rank(id))}`)}<p>${CHARMS[id].help}</p>` : this.pieceCard(id, head, lone);
    const gap = attack(id) - attack(this.vault.save.weapon);
    return `${head(`${WEAPONS[arm.kind].name} ${stars(arm.level)}`)}<p class="force">Attaque <b>${attack(id)}</b>${gap ? `<em class="${gap > 0 ? 'more' : 'less'}">${gap > 0 ? '+' : '−'}${Math.abs(gap)}</em>` : ''}</p>${arm.charge ? `<p class="force" style="color:${auraOf(arm.charge.kind).color}" title="${auraOf(arm.charge.kind).help}">${auraOf(arm.charge.kind).name} <b>${arm.charge.value}</b></p>` : ''}<p>${arm.help}</p>`;
  }

  /** Le panneau au survol (ou au clavier) d'un emplacement du chasseur, à côté de lui. */
  private hovering(): void {
    const [doll, tip] = [find('doll'), find('tip')];
    const open = (e: Event) => {
      const slot = (e.target as HTMLElement).closest<HTMLElement>('.slot');
      if (!slot || doll.classList.contains('aimed')) { tip.hidden = true; return; }
      const place = slot.dataset.slot as Place;
      const id = this.on[place];
      tip.innerHTML = id ? `${Object.hasOwn(this.trial, place) ? '<p class="tried">À l’essai</p>' : ''}${this.about(id, true)}` : `<p>${EMPTY[place]}</p>`;
      tip.hidden = false;
      const [s, t] = [slot.getBoundingClientRect(), tip.getBoundingClientRect()];
      const x = s.right + 10 + t.width < innerWidth ? s.right + 10 : Math.max(8, s.left - 10 - t.width);
      tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(Math.max(8, Math.min(s.top, innerHeight - t.height - 8)))}px)`;
    };
    const close = () => { tip.hidden = true; };
    doll.addEventListener('pointerover', (e) => { if (e.pointerType !== 'touch') open(e); });
    doll.addEventListener('pointerleave', close);
    doll.addEventListener('focusin', (e) => { if ((e.target as HTMLElement).matches(':focus-visible')) open(e); });
    doll.addEventListener('focusout', close);
    doll.addEventListener('click', close); // la fiche complète s'ouvre à droite
    addEventListener('scroll', close, { capture: true, passive: true });
    addEventListener('blur', close);
  }

  /** La fiche de l'objet choisi. */
  private card(): string {
    const { save } = this.vault;
    const id = this.picked[this.tab];
    if (!this.kept(id) && !this.forged.has(id)) return ''; // ce rayon est vide
    if (isFood(id)) return `<div class="name"><div class="photo r1">${dish(id)}</div><div><h3>${nameOf(id)}</h3><p class="kind">Vivres · tu en as ${larder(save)[id] ?? 0}</p></div></div><p>${FOODS[id].help}.</p><p>Dans un plat : ${effectOf(id)}.</p><p class="kind">${FOODS[id].price ? 'S’achète à l’échoppe' : 'Une part à chaque coup de couteau'}. Se cuisine à la taverne.</p>`;
    if (this.tab === 'materiaux') {
      const uses = GOODS.filter((x) => costOf(x)?.[id]);
      return `<div class="name"><div class="photo r${rank(id)}">${icon(id)}</div><div><h3>${nameOf(id)}</h3><p class="kind">Matériau · tu en as ${save.bag[id] ?? 0}</p></div></div><p>${MATERIALS[id].from}.</p><p class="kind">Sert à fabriquer</p><div class="uses">${uses.map((x) => `<span title="${nameOf(x)}">${icon(x)}</span>`).join('')}</div>`;
    }
    const mine = owns(save, id);
    const place = placeOf(id);
    const on = this.on[place] === id;
    const arm = ARMS[id];
    const what = this.about(id);
    if (mine) return `${what}${this.lieu === 'forge' ? '<p class="set full">Fabriqué ! Il t’attend à l’armurerie, ou équipe-le tout de suite.</p>' : ''}<div class="acts"><button data-act="equip" value="${id}"${on || (arm && !this.mayArm()) ? ' disabled' : ''}>${on ? (arm ? 'En main' : 'Porté') : 'Équiper'}</button>${on && CHARMS[id] ? `<button data-act="off" value="${id}">Retirer</button>` : ''}</div>`;
    const cost = Object.entries(costOf(id)!).map(([m, n]) => `<li ${(save.bag[m] ?? 0) >= n ? '' : `class="short" data-hunt="${sourceOf(m)}" title="Choisir ce monstre"`}>${icon(m)}<span>${nameOf(m)}<small>${MATERIALS[m].from}</small></span><b>${save.bag[m] ?? 0}/${n}</b></li>`).join('');
    return `${what}<ul class="cost">${cost}</ul><div class="acts">${comingSoon(id) ? '' : `<button data-act="forge" value="${id}"${canMake(save, id) ? '' : ' disabled'}>Fabriquer<small${save.gold >= priceOf(id) ? '' : ' class="less" title="Chaque chasse rapporte des écus"'}>${save.gold >= priceOf(id) ? '' : `${save.gold}/`}${priceOf(id)} ${dish('ecu')}</small></button>`}<button data-act="try" value="${id}">${on ? 'Finir l’essai' : 'Essayer'}</button></div>`;
  }

  /** Une pièce d'armure : sa protection, ce qu'elle donne, et le bonus des trois ensemble. */
  private pieceCard(id: string, head: (kind: string) => string, lone: boolean): string {
    const p = PIECES[id];
    const { help, name } = SETS[p.set];
    const worn = SLOTS.filter((s) => PIECES[this.on[s]].set === p.set).length;
    const gap = p.defense - PIECES[this.vault.save.worn[p.slot]].defense;
    const bonus = help ? `<p class="set${worn === 3 ? ' full' : ''}">${name}, ${worn}/3 : ${help}.${worn < 3 && !lone && (this.lieu !== 'coffre' || SLOTS.every((s) => owns(this.vault.save, `${p.set}_${s}`))) ? ` <button data-act="set" value="${p.set}">Mettre les trois</button>` : ''}</p>` : '';
    return `${head(`${p.slot} ${stars(rank(id))}`)}<p class="force">Défense <b>${p.defense}</b>${gap ? `<em class="${gap > 0 ? 'more' : 'less'}">${gap > 0 ? '+' : '−'}${Math.abs(gap)}</em>` : ''}</p><p>${p.help}</p>${bonus}`;
  }

  show(): void {
    const { save } = this.vault;
    const { bag } = save;
    const { on, trial } = this;

    // Les emplacements autour du chasseur
    for (const el of find('doll').querySelectorAll<HTMLElement>('[data-slot]')) {
      const place = el.dataset.slot as Place;
      const id = on[place];
      const tried = Object.hasOwn(trial, place);
      el.className = `slot ${id ? `r${rank(id)}` : 'empty'}${tried ? ' trial' : ''}`;
      el.innerHTML = id ? icon(id) : '<i class="hole"></i>'; // l'image seule : le reste se lit au survol
      el.setAttribute('aria-label', `${id ? nameOf(id) : EMPTY[place]}${tried ? ', à l’essai' : ''}`);
    }
    const kit = this.kit(true);
    const whole = fullSet(on);
    const facts = [['Attaque', Math.round(100 * kit.power)], ['Dégâts reçus', change(kit.taken)], ['Endurance', kit.stamina], ['Vitesse', change(kit.speed)], ['Potions', change(kit.heal)], ['Attente des sorts', change(kit.rest)],
      ['Sorts', kit.spells.map((s) => SPELLS[s].name).join(', ') || 'aucun'], ['Trois pièces', whole?.help || 'pas de bonus'], ['Repas', save.meal ? mealOf(save.meal)!.help : 'aucun']];
    find('stats').innerHTML = facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    find('trial-note').hidden = !Object.keys(trial).length;

    // L'inventaire et la fiche
    const kept = (all: object) => Object.keys(all).filter((id) => this.kept(id));
    const [arms, pieces, charms, stuff, food] = [ARMS, PIECES, CHARMS, MATERIALS, FOODS].map(kept);
    for (const [tab, ids] of Object.entries({ armes: arms, armure: pieces, accessoires: charms, materiaux: [...stuff, ...food] }) as [Tab, string[]][]) if (ids.length && !ids.includes(this.picked[tab]) && !this.forged.has(this.picked[tab])) this.picked[tab] = ids[0];
    /** Un rayon, sauf s'il est vide. */
    const shelf = (title: string, ids: string[]) => (ids.length ? `<div class="shelf"><h3>${title}</h3>${ids.map((id) => this.cell(id)).join('')}</div>` : '');
    const orNone = (html: string) => html || `<p class="none">${this.lieu === 'forge' ? 'Tu as déjà tout fabriqué ici.' : 'Rien pour l’instant. La forge en fabrique, avec ce que laissent les monstres.'}</p>`;
    find('hunter').innerHTML = orNone(Object.values(WEAPONS).map((w) => shelf(`${w.name}<small>${STYLES[w.id]}</small>`, arms.filter((id) => ARMS[id].kind === w.id).sort((a, b) => ARMS[a].level - ARMS[b].level))).join(''));
    find('gear').innerHTML = orNone(SLOTS.map((slot) => shelf(slot, pieces.filter((id) => PIECES[id].slot === slot))).join(''));
    find('trinkets').innerHTML = orNone(Object.entries(FAMILIES).map(([family, f]) => shelf(f.name, charms.filter((id) => CHARMS[id].family === family))).join(''));
    // Ce qu'on a d'abord : avec tous les monstres, il y en a plus de soixante-dix
    const had = { ...bag, ...larder(save) };
    const pile = (ids: string[]) => ids.map((id) => `<button class="cell r${rank(id)}${id === this.picked.materiaux ? ' picked' : ''}" value="${id}" data-state="${had[id] ? 'à toi' : 'manque'}" aria-label="${nameOf(id)} : ${had[id] ?? 0}" title="${nameOf(id)}">${art(id)}<b>${had[id] ?? 0}</b>${this.won[id] ? `<em>+${this.won[id]}</em>` : ''}</button>`).join('');
    find('satchel').innerHTML = `${food.length ? `<h3>Vivres</h3>${pile(food)}${stuff.length ? '<h3>Matériaux</h3>' : ''}` : ''}${pile(stuff.sort((a, b) => Number(Boolean(bag[b])) - Number(Boolean(bag[a])) || rank(a) - rank(b)))}` || '<p class="none">Aucun matériau pour l’instant : les monstres en laissent.</p>';
    find('card').innerHTML = this.card();

    const badge = (tab: Tab, text: string) => { find('tabs').querySelector(`[data-tab=${tab}] i`)!.innerHTML = text; };
    const gained = Object.values(this.won).reduce((a, b) => a + b, 0);
    const ready = (ids: string[]) => { const n = ids.filter((id) => canMake(save, id)).length; return n ? `${n}<span> à fabriquer</span>` : ''; };
    badge('materiaux', gained ? `+${gained}` : '');
    badge('armes', ready(arms));
    badge('armure', ready(pieces));
    badge('accessoires', ready(charms));
    const all = GOODS.filter((id) => canMake(save, id)).length;
    find('pages').querySelector('[data-go=equipement] i')!.textContent = all ? String(all) : '';
    find('unsaved').hidden = !this.vault.refused;
    showTavern(save);
    showOrders(save);
  }

  /**
   * Prendre une carte et la lâcher sur le chasseur. À la souris : dès qu'elle bouge. Au doigt, il faut aussi pouvoir faire défiler la liste :
   * un doigt posé un instant, ou qui part de côté, prend la carte ; un doigt qui part vers le haut ou le bas fait défiler.
   */
  private dragging(): void {
    let held: { id: string; x: number; y: number; ghost: HTMLElement | null; pointer: number; finger: boolean; moved: boolean; wait: number } | null = null;
    const doll = find('doll');
    const over = (e: PointerEvent) => { const r = doll.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; };
    const drop = () => {
      clearTimeout(held?.wait);
      held?.ghost?.remove();
      held = null;
      doll.classList.remove('aimed', 'over');
      for (const s of doll.querySelectorAll('.slot')) s.classList.remove('goal');
    };
    const place = (x: number, y: number) => { if (held?.ghost) held.ghost.style.transform = held.finger ? `translate(${x}px, ${y - 14}px) translate(-50%, -100%)` : `translate(${x + 10}px, ${y + 8}px)`; }; // au-dessus du doigt, sinon il la cache
    const lift = () => {
      if (!held || held.ghost) return;
      clearTimeout(held.wait);
      held.ghost = document.createElement('div');
      held.ghost.id = 'carried';
      held.ghost.classList.toggle('finger', held.finger);
      held.ghost.innerHTML = `${icon(held.id)}${nameOf(held.id)}`;
      document.body.append(held.ghost);
      doll.classList.add('aimed');
      doll.querySelector(`[data-slot=${placeOf(held.id)}]`)!.classList.add('goal');
      place(held.x, held.y);
    };
    find('stash').addEventListener('pointerdown', (e) => {
      const card = (e.target as HTMLElement).closest<HTMLButtonElement>('#gear .cell, #hunter .cell, #trinkets .cell');
      if (!card || e.button !== 0 || held) return;
      const finger = e.pointerType === 'touch';
      held = { id: card.value, x: e.clientX, y: e.clientY, ghost: null, pointer: e.pointerId, finger, moved: false, wait: finger ? window.setTimeout(() => { const mine = held; requestAnimationFrame(() => { if (!mine || held !== mine || mine.ghost) return; lift(); navigator.vibrate?.(15); }); }, HOLD_MS) : 0 }; // à l'image suivante : sur un téléphone lent, le mouvement du doigt arrive après le délai
    });
    // Une fois la carte en main, le doigt ne doit plus faire défiler.
    addEventListener('touchmove', (e) => { if (held?.ghost && e.cancelable) e.preventDefault(); }, { passive: false });
    addEventListener('pointermove', (e) => {
      if (!held || e.pointerId !== held.pointer) return;
      if (!held.ghost) {
        const [dx, dy] = [Math.abs(e.clientX - held.x), Math.abs(e.clientY - held.y)];
        if (Math.hypot(dx, dy) < (held.finger ? FINGER_PX : DRAG_PX)) return;
        if (held.finger && dy > dx) { drop(); return; } // il fait défiler la liste
        lift();
      }
      held.moved ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) >= DRAG_PX;
      place(e.clientX, e.clientY);
      doll.classList.toggle('over', over(e));
    });
    addEventListener('pointerup', (e) => {
      if (!held || e.pointerId !== held.pointer) return;
      const { id, ghost, moved } = held;
      if (ghost && moved) { // le navigateur envoie encore un clic : si on a lâché sur la carte elle-même, il ne doit rien faire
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
