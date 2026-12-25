// Les icônes du menu : des photos de nos modèles 3D, rangées sur une seule image. Pour les refaire : node tools/icones.mjs.
import sheet from './assets/icones.png?inline';
import map from './assets/icones.json';
import faces from './assets/portraits.png?inline';
import crowd from './assets/portraits.json';

const places = map.places as unknown as Record<string, [number, number]>;
const style = document.documentElement.style;
style.setProperty('--icones', `url(${sheet})`);
style.setProperty('--colonnes', String(map.columns));
style.setProperty('--rangees', String(map.rows));

/** L'icône d'une arme, d'une pièce, d'un matériau ou d'une potion. Sa taille vient du CSS (--s). */
export function icon(id: string): string {
  const [x, y] = places[id] ?? [99, 99]; // pas encore photographiée : une case vide (shared/test/monstres.test.ts vérifie qu'il n'en manque pas)
  return `<span class="ico" style="--x:${x};--y:${y}" aria-hidden="true"></span>`;
}

/** Le portrait d'un monstre, même planche et même outil. */
style.setProperty('--portraits', `url(${faces})`);
style.setProperty('--troupe', String(crowd.columns));
style.setProperty('--files', String(crowd.rows));
export function portrait(id: string): string {
  const [x, y] = (crowd.places as unknown as Record<string, [number, number]>)[id] ?? [0, 0];
  return `<span class="face" style="--x:${x};--y:${y}" aria-hidden="true"></span>`;
}
