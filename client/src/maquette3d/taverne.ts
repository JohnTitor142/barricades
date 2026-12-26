// La taverne (la carte, et les fourneaux), l'échoppe et la bourse. Les dessins sont de petites grilles de pixels : une lettre par couleur, un point pour le vide.
import { MEALS, STATS, dishId, mealOf } from '../../../shared/src/content/repas.ts';
import { FOODS, type Kind, ofKind } from '../../../shared/src/content/vivres.ts';
import { type Save, buy, cook, larder, order } from '../../../shared/src/loot.ts';
import type { Vault } from './coffre.ts';

const INK: Record<string, string> = { k: '#2a1c14', b: '#6b4226', w: '#a8713d', y: '#f1cf7a', o: '#d98a2b', r: '#a83a26', g: '#6fa052', c: '#efe3c8', s: '#8a8578', t: '#4f8f86', h: '#fff6d8' };
const ART: Record<string, string[]> = {
  ecu: ['....kkkk....', '..kkyyyykk..', '.kyyhhyyyok.', '.kyhyyyyook.', 'kyyhykkyyook', 'kyhyykkyyook', 'kyyyykkyyook', 'kyyyykkyyook', '.kyyyyyyook.', '.kyyyyyoook.', '..kkooookk..', '....kkkk....'],
  ragout: ['...c...c....', '....c...c...', '...c...c....', '............', '.kkkkkkkkkk.', 'kbrrgboorbbk', 'kbbrboggbrbk', 'kskkkkkkkksk', '.ksssssssck.', '.kssssssssk.', '..kssssssk..', '...kkkkkk...'],
  tourte: ['............', '............', '....kkkk....', '..kkwyywkk..', '.kwyywwyywk.', 'kwywkwwkwywk', 'kywwwyywwwyk', 'kkkkkkkkkkkk', '.kwowowowok.', '.kowowowowk.', '..kkkkkkkk..', '............'],
  brochette: ['..........kk', '.........kwk', '.......kkbk.', '......krrk..', '.....krork..', '....kggkk...', '...kggk.....', '..krrk......', '.krork......', '.kbkk.......', 'kwk.........', 'kk..........'],
  soupe: ['.........kk.', '........kwbk', '.......kwbk.', '......kwbk..', '.kkkkkwbkkk.', 'kyyhyybyyyyk', 'koyyyyyyhyok', 'kckkkkkkkkck', '.kcccccccck.', '..kccccssk..', '...kccssk...', '....kkkk....'],
  rouge: ['............', '......kkkk..', '....kkrrrrk.', '...krrrrrrrk', '..krrcccrrrk', '.krrckkkcrrk', '.krrckhkcrrk', '.krrrcccrrk.', '.kcrrrrrrk..', '..kccrrkk...', '...kkkk.....', '............'],
  volaille: ['............', '...kkkk.....', '..kwwwwkk...', '.kwhwwwwwk..', '.kwhwwwwwok.', '.kwwwwwwook.', '..kwwwwook..', '...kkoookk..', '.....kkkck..', '........kcck', '.........kck', '..........k.'],
  reptile: ['............', '............', '..kkkkkkkk..', '.kggggggggk.', 'kgtggtggtggk', 'kggggggggggk', 'kcccccccccck', 'kcrccrccrcck', 'kcccccccccck', '.kkkkkkkkkk.', '............', '............'],
  carapace: ['............', '..kkk..kkk..', '.kook..kook.', 'kook....kook', 'kok.kkkk.kok', 'kookooookook', '.kkohooookk.', '..koooooork.', '.kkoooorrkk.', 'kkckrrrrkckk', '.kk.kkkk.kk.', '............'],
  carotte: ['.....g..g.g.', '......gggg..', '.......kgkg.', '.....kkookk.', '....koyook..', '...koooook..', '..kooyook...', '..kooook....', '.kooook.....', '.kook.......', 'kkk.........', '............'],
  chou: ['............', '...kkkkkk...', '..kggggggk..', '.kgghggghgk.', 'kgghgghgghgk', 'kghggghgggtk', 'kgghgghgghtk', 'kgggghgggttk', '.kghggghgtk.', '..kgggttkk..', '...kkkkkk...', '............'],
  champignon: ['............', '...kkkkkk...', '..krrrrcrk..', '.krrcrrrrrk.', 'krrrrrrcrrrk', 'krcrrrrrrrrk', 'kkkkkkkkkkkk', '...kchcsk...', '...kchcsk...', '...kccccsk..', '....kkkkk...', '............'],
  piment: ['.........gg.', '........gk..', '......kggk..', '.....krrrk..', '....krhrrk..', '....krrrk...', '...krhrrk...', '...krrrk....', '..krrrk.....', '.krrkk......', 'krkk........', 'kk..........'],
  thym: ['......g.....', '....g.kg.g..', '.....gkg.g..', '..g.g.kgg...', '...gg.kg..g.', '....ggkg.g..', '..g..gkgg...', '...gggkg....', '......k.....', '.....rrr....', '......k.....', '.....k.k....'],
  sel: ['............', '....kkkk....', '....khhk....', '...kkkkkk...', '..kccccwwk..', '.kcchccccwk.', '.kccccccwwk.', '.kcchhcccwk.', '.kchhhhccwk.', '..kcccccwk..', '...kkkkkk...', '............'],
  tisane: ['...h..h.....', '....h..h....', '...h..h.....', '............', '.kkkkkkkk...', '.kttgttttkk.', '.kckkkkkck.k', '.kcccccsck.k', '.kcctccsckk.', '.kccccssck..', '..kcccssk...', '...kkkkk....'],
};
/** Un dessin de la taverne, ou un écu. Sa taille vient du CSS. */
export function dish(id: string): string {
  const dots = ART[id].flatMap((row, y) => [...row].flatMap((c, x) => (INK[c] ? [`<path fill="${INK[c]}" d="M${x} ${y}h1.02v1.02h-1.02z"/>`] : [])));
  return `<svg class="dish" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${dots.join('')}</svg>`;
}


const find = (id: string) => document.getElementById(id)!;
const KINDS: [Kind, string][] = [['viande', 'Viande'], ['legume', 'Légume'], ['epice', 'Épice']];
const chosen = { viande: '', legume: '', epice: '' }; // ce qui est devant le feu
let hearth = false; // l'onglet « Cuisiner »

/** Ce qu'un ingrédient apporte à un plat. */
export function effectOf(id: string): string {
  const { gives, boost } = FOODS[id];
  if (gives) return STATS[gives[0]].says(gives[1]);
  const [meat, veg] = boost!.map((x) => Math.round(100 * x - 100));
  return [meat ? `viande +${meat} %` : '', veg ? `légume +${veg} %` : ''].filter(Boolean).join(', ');
}
/** Sous le titre « Viande », « Chair de reptile » se dit « Reptile ». */
const brief = (id: string) => FOODS[id].name.replace(/^(Viande|Chair de) (.)/, (_, _word, first: string) => first.toUpperCase());
const price = (n: number, gold: number) => `${dish('ecu')}${n}${n > gold ? ` · manque ${n - gold}` : ''}`;

/** La bourse, en haut du menu, la carte de la taverne, ses fourneaux et l'étal de l'échoppe. */
export function showTavern(save: Save): void {
  const has = larder(save);
  find('purse').innerHTML = `${dish('ecu')}<b>${save.gold}</b> écus`;
  find('meals').innerHTML = Object.entries(MEALS).map(([id, m]) => {
    const taken = save.meal === id;
    return `<button value="${id}" aria-pressed="${taken}"${!taken && m.price > save.gold ? ' disabled' : ''}>${dish(id)}<b>${m.name}</b><em>${m.help}</em><small>${m.blurb}</small><span>${taken ? 'Servi, bonne chasse !' : price(m.price, save.gold)}</span></button>`;
  }).join('');
  find('goods').innerHTML = [...ofKind('legume'), ...ofKind('epice')].map((id) => `<button value="${id}"${FOODS[id].price! > save.gold ? ' disabled' : ''}>${dish(id)}<b>${FOODS[id].name}</b><em>${effectOf(id)}</em><small>${FOODS[id].help}</small><span>${price(FOODS[id].price!, save.gold)}<i>tu en as ${has[id] ?? 0}</i></span></button>`).join('');

  for (const b of find('tavern-tabs').querySelectorAll('button')) b.setAttribute('aria-selected', String((b.value === 'hearth') === hearth));
  find('meals').hidden = hearth;
  find('hearth').hidden = !hearth;
  for (const [kind] of KINDS) chosen[kind] ||= ofKind(kind).find((id) => has[id]) ?? '';
  find('pantry').innerHTML = KINDS.map(([kind, title]) => `<h3>${title}</h3><div>${ofKind(kind).map((id) => `<button value="${id}" aria-pressed="${chosen[kind] === id}" class="${has[id] ? '' : 'none'}" title="${effectOf(id)}">${dish(id)}<span>${brief(id)}</span><b>${has[id] ?? 0}</b></button>`).join('')}</div>`).join('');
  const { viande, legume, epice } = chosen;
  const picks = [viande, legume, epice];
  const id = dishId(viande, legume, epice);
  const meal = picks.every(Boolean) ? mealOf(id) : null;
  const lacking = picks.filter((x) => x && !has[x]);
  const where = lacking.map((x) => `${FOODS[x].name} : ${FOODS[x].price ? 'à l’échoppe' : 'au couteau, sur un monstre'}`);
  const served = meal && save.meal === id;
  find('plate').innerHTML = `<div class="pot">${picks.map((x) => (x ? dish(x) : '<i></i>')).join('')}</div>
    <h3>${meal?.name ?? 'Choisis de quoi cuisiner'}</h3>${meal ? `<em>${meal.help}</em>` : '<p>Une viande, un légume et une épice.</p>'}${served ? '' : where.map((w) => `<p class="less">${w}</p>`).join('')}
    <button id="cook"${!meal || served || lacking.length ? ' disabled' : ''}>${served ? 'Servi, bonne chasse !' : 'Cuisiner'}</button>`;
}

/** acted : la sauvegarde a changé (paid), ou seulement ce qu'on regarde. */
export function mountTavern(vault: Vault, acted: (paid: boolean) => void): void {
  const on = (box: string, what: (id: string, save: Save) => Save | null) => {
    find(box).addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest('button');
      if (!button) return;
      const { save } = vault;
      const next = what(button.value, save);
      if (next === save) return; // impossible, ou déjà fait
      if (next) vault.save = next;
      acted(Boolean(next));
    });
  };
  on('meals', (id, save) => order(save, id));
  on('goods', (id, save) => buy(save, id));
  on('tavern-tabs', (id) => { hearth = id === 'hearth'; return null; });
  on('pantry', (id) => { chosen[FOODS[id].kind] = id; return null; });
  on('plate', (_, save) => cook(save, chosen.viande, chosen.legume, chosen.epice));
}
