// Les icônes du menu : des photos de nos modèles 3D, rangées sur une seule image. Pour les refaire : node tools/icones.mjs.
import sheet from './assets/icones.png?inline';
import map from './assets/icones.json';

const places = map.places as unknown as Record<string, [number, number]>;
const style = document.documentElement.style;
style.setProperty('--icones', `url(${sheet})`);
style.setProperty('--colonnes', String(map.columns));
style.setProperty('--rangees', String(map.rows));

/** L'icône d'une arme, d'une pièce, d'un matériau ou d'une potion. Sa taille vient du CSS (--s). */
export function icon(id: string): string {
  const [x, y] = places[id];
  return `<span class="ico" style="--x:${x};--y:${y}" aria-hidden="true"></span>`;
}
