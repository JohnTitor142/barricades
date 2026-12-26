// La taverne et la bourse. Les dessins sont de petites grilles de pixels : une lettre par couleur, un point pour le vide.
import { MEALS } from '../../../shared/src/content/repas.ts';
import { type Save, order } from '../../../shared/src/loot.ts';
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
  tisane: ['...h..h.....', '....h..h....', '...h..h.....', '............', '.kkkkkkkk...', '.kttgttttkk.', '.kckkkkkck.k', '.kcccccsck.k', '.kcctccsckk.', '.kccccssck..', '..kcccssk...', '...kkkkk....'],
};
/** Un dessin de la taverne, ou un écu. Sa taille vient du CSS. */
export function dish(id: string): string {
  const dots = ART[id].flatMap((row, y) => [...row].flatMap((c, x) => (INK[c] ? [`<path fill="${INK[c]}" d="M${x} ${y}h1.02v1.02h-1.02z"/>`] : [])));
  return `<svg class="dish" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${dots.join('')}</svg>`;
}

const find = (id: string) => document.getElementById(id)!;
/** La bourse, en haut du menu, et la carte de la taverne. */
export function showTavern(save: Save): void {
  find('purse').innerHTML = `${dish('ecu')}<b>${save.gold}</b> écus`;
  find('meals').innerHTML = Object.entries(MEALS).map(([id, m]) => {
    const taken = save.meal === id;
    const short = m.price - save.gold;
    return `<button value="${id}" aria-pressed="${taken}"${!taken && short > 0 ? ' disabled' : ''}>${dish(id)}<b>${m.name}</b><em>${m.help}</em><small>${m.blurb}</small><span>${taken ? 'Servi, bonne chasse !' : `${dish('ecu')}${m.price}${short > 0 ? ` · manque ${short}` : ''}`}</span></button>`;
  }).join('');
}
/** eaten : un repas vient d'être payé. */
export function mountTavern(vault: Vault, eaten: () => void): void {
  find('meals').onclick = (e) => {
    const id = (e.target as HTMLElement).closest('button')?.value;
    if (!id) return;
    const { save } = vault;
    const next = order(save, id);
    if (next === save) return;
    vault.save = next;
    eaten();
  };
}
