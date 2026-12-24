// Clavier et souris -> intentions. Touches lues par leur POSITION PHYSIQUE (e.code) : KeyW = Z sur un AZERTY.
import type { Input } from '../../shared/src/hunter.ts';

export function createInput(canvas: HTMLCanvasElement, onKey: (code: string) => void) {
  const held = new Set<string>();
  const mouse = { x: 0, y: 0, right: false };
  // Appuis en attente : gardés jusqu'au prochain tick (même pendant l'arrêt à l'impact ou la pause).
  let roll = false;
  let light = false;
  let heavy = false;

  window.addEventListener('keydown', (e) => {
    if (['Space', 'F2', 'F4'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    held.add(e.code);
    if (e.code === 'Space') roll = true;
    else onKey(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); mouse.right = false; });
  window.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) light = true;
    if (e.button === 2) { heavy = true; mouse.right = true; }
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 2) mouse.right = false; });
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  const axis = (neg: string, pos: string) => (held.has(pos) ? 1 : 0) - (held.has(neg) ? 1 : 0);

  return {
    mouse,
    read(aim: number): Input {
      const out: Input = { mx: axis('KeyA', 'KeyD'), my: axis('KeyW', 'KeyS'), aim, roll, light, heavy, heavyHeld: mouse.right };
      roll = light = heavy = false;
      return out;
    },
  };
}
