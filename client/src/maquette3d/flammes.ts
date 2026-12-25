// Les couleurs de ce que crachent et font exploser les monstres : six aplats, du cœur à la fumée, un jeu par élément ou matière.
import * as THREE from 'three';

const RAMPS = {
  feu: [0xfff3b0, 0xffc23d, 0xff8a1f, 0xe2451a, 0x7a2416, 0x3a2a2a],
  eau: [0xf2fcff, 0xa6e4ff, 0x4fb0ff, 0x2a72d8, 0x1d4a8c, 0x2b3a55],
  foudre: [0xffffff, 0xfff27a, 0xffd21f, 0xc9a2ff, 0x6a4fc2, 0x33305a],
  glace: [0xffffff, 0xdff6ff, 0xa9e2f5, 0x74bfe0, 0x4d86b0, 0x3b5570],
  dragon: [0xffe6ff, 0xff8ad8, 0xd43bd0, 0x8a1fb8, 0x47186e, 0x241a33],
  poison: [0xf3ffc9, 0xc8f06a, 0x9a5fd8, 0x7a38b8, 0x4c2478, 0x2c2238],
  paralysie: [0xffffe0, 0xfff06a, 0xf0c419, 0xb88a12, 0x6e5414, 0x3a321f],
  sommeil: [0xffffff, 0xdfe8ff, 0xa9bcff, 0x7c8ce0, 0x515aa0, 0x353a5c],
  explosion: [0xfff6c0, 0xffd84a, 0xff7a2a, 0xb8401c, 0x5e2a1c, 0x2e2624],
  pierre: [0xb7aa95, 0xa09380, 0x8b7f6d, 0x786d5d, 0x5f564a, 0x474038],
  soie: [0xffffff, 0xf3efe4, 0xe2dccb, 0xcfc7b2, 0xb3ab97, 0x8f887a],
};
export type Flame = keyof typeof RAMPS;
const COLORS = Object.fromEntries(Object.entries(RAMPS).map(([id, colors]) => [id, colors.map((c) => new THREE.Color(c))])) as Record<Flame, THREE.Color[]>;

/** heat : 0 = cœur, 1 = fumée. Des aplats, pas de dégradé. */
export const flameColor = (kind: Flame, heat: number): THREE.Color => COLORS[kind][Math.floor(Math.max(0, Math.min(0.999, heat)) * 6)];
/** Sa couleur vive, pour les anneaux et les éclats. */
export const flameHue = (kind: Flame): number => RAMPS[kind][2];
