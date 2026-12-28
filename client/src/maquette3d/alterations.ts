// Poison, paralysie, sommeil et explosion à l'écran : jauges sous sa barre de vie, éclat quand ça se déclenche, et ce qui flotte autour de lui ensuite.
import type { Ailing, AilingView, Hold } from '../../../shared/src/ailments.ts';
import { type Ailment, auraOf } from '../../../shared/src/content/elements.ts';
import { TRAPS } from '../../../shared/src/content/traps.ts';
import type { Spot, Volumes } from './volumes.ts';

const hex = (kind: Ailment) => Number(`0x${auraOf(kind).color.slice(1)}`);

/** Le nom et la couleur de ce qui le tient : une altération, ou un piège. */
const badge = (kind: Ailment | Hold): { name: string; color: string } => (kind === 'fosse' ? { name: TRAPS.fosse.name, color: '#c9a46a' } : kind === 'foudre' ? { name: TRAPS.foudre.name, color: '#ffe34a' } : auraOf(kind));

/** Une jauge par altération en cours ; pleine, elle montre le temps qu'il reste. */
export function showAilments(box: HTMLElement, view: AilingView | null): void {
  const rows = new Map<Ailment | Hold, [share: number, on: boolean]>(view?.gauges.map(([kind, share]) => [kind, [share, false]]));
  if (view?.poison) rows.set('poison', [Math.min(1, view.poison / 15_000), true]);
  if (view?.held) rows.set(view.held[0], [view.held[1] / view.held[2], true]);
  const names = [...rows.keys()].join();
  if (box.dataset.shown !== names) {
    box.dataset.shown = names;
    box.replaceChildren(...[...rows.keys()].map((kind) => {
      const chip = document.createElement('span');
      chip.style.setProperty('--tint', badge(kind).color);
      chip.append(badge(kind).name, document.createElement('i'));
      return chip;
    }));
  }
  [...rows.values()].forEach(([share, on], i) => {
    const chip = box.children[i] as HTMLElement;
    chip.className = on ? 'on' : '';
    (chip.lastElementChild as HTMLElement).style.width = `${100 * share}%`;
  });
}

/** L'instant où l'altération se déclenche. */
export function showFlare(fx: Volumes, kind: Ailment, at: Spot & { y: number }, size: number): void {
  const color = hex(kind);
  if (kind === 'explosion') {
    fx.blast(at, 2.2 * size);
    fx.sparks(at, 40, 20, 0.16, color, 700);
    return;
  }
  fx.ring({ x: at.x, z: at.z }, 0.5, 3.6 * size, 520, color, { wide: 0.12 });
  fx.sparks(at, 30, 13, 0.14, color, 700);
}

/** Tant que ça dure : bulles violettes, éclairs jaunes ou souffle endormi. */
export function wisps(fx: Volumes, a: Ailing, pos: Spot, size: number, ms: number): void {
  const spread = () => (Math.random() - 0.5) * 2.4 * size;
  const often = (perSecond: number) => Math.random() < (perSecond * ms) / 1000;
  const at = () => ({ x: pos.x + spread(), y: (0.6 + 2 * Math.random()) * size, z: pos.z + spread() });
  if (a.poison > 0 && often(16)) fx.bit('fire', at(), [0, 1.6, 0], 0.16 + 0.14 * Math.random(), 800, hex('poison'));
  if (a.held?.kind === 'paralysie' && often(45)) { const s = () => 12 * (Math.random() - 0.5); fx.bit('streak', at(), [s(), s(), s()], 0.1, 160, hex('paralysie')); }
  if (a.held?.kind === 'sommeil' && often(7)) fx.bit('dust', { ...at(), y: 1.4 * size }, [0.4, 1.5, 0], 0.3, 1500, hex('sommeil'));
}
