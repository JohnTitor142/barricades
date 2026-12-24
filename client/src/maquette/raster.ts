// Rendu « 3D -> pixel art » (même principe que tools/build_drake.py de Commandants, mais calculé en direct) :
// le monstre est fait de boules posées sur un squelette, projetées en vue 3/4, puis réduites à 4 tons avec contour.
export const DOWN = 0.78; // profondeur à l'écran
export const UP = 0.62; // hauteur à l'écran

export type V = [number, number, number]; // x, y au sol, z en hauteur (1 unité = 1 pixel)
export interface Ball { p: V; r: number; m: number }

/** Matières : 4 tons du plus sombre au plus clair. */
export const TONES: number[][][] = [
  [[34, 26, 38], [58, 40, 54], [88, 58, 68], [122, 82, 82]], // 0 cuir
  [[84, 56, 52], [120, 82, 66], [156, 112, 82], [190, 146, 104]], // 1 ventre
  [[112, 96, 80], [164, 146, 116], [208, 192, 154], [242, 232, 200]], // 2 corne, griffes
  [[30, 22, 30], [44, 30, 40], [64, 44, 52], [86, 60, 66]], // 3 crinière, membres du fond
  [[150, 40, 16], [214, 82, 20], [255, 160, 50], [255, 232, 140]], // 4 yeux, braise
  [[40, 58, 96], [58, 88, 140], [92, 128, 184], [150, 186, 226]], // 5 armure du chevalier
  [[96, 100, 112], [144, 150, 164], [196, 202, 214], [240, 244, 250]], // 6 acier
];

const L = (() => { const v = [-0.35, -0.45, 0.82]; const n = Math.hypot(...v); return v.map((c) => c / n); })();

export function createRaster(w: number, h: number) {
  const depth = new Float32Array(w * h);
  const mat = new Int8Array(w * h);
  const tone = new Uint8Array(w * h);
  return {
    w, h,
    /** Dessine les boules dans `out` (RGBA, w x h) par-dessus le fond, centre du sol en (ox, oy). */
    draw(balls: Ball[], out: Uint8ClampedArray, ox: number, oy: number, flash = false): void {
      depth.fill(-1e9);
      mat.fill(-1);
      for (const b of balls) {
        const sx = ox + b.p[0];
        const sy = oy + b.p[1] * DOWN - b.p[2] * UP;
        const dp = b.p[1] * UP + b.p[2] * DOWN;
        const r = b.r;
        for (let py = Math.max(0, Math.floor(sy - r)); py <= Math.min(h - 1, Math.ceil(sy + r)); py++) {
          const v = (py + 0.5 - sy) / r;
          for (let px = Math.max(0, Math.floor(sx - r)); px <= Math.min(w - 1, Math.ceil(sx + r)); px++) {
            const u = (px + 0.5 - sx) / r;
            const rr = u * u + v * v;
            if (rr > 1) continue;
            const q = Math.sqrt(1 - rr);
            const i = py * w + px;
            const d = dp + q * r;
            if (d <= depth[i]) continue;
            depth[i] = d;
            mat[i] = b.m;
            const lum = b.m === 4 ? 0.8 : 0.1 + 0.9 * Math.max(0, u * L[0] + (v * DOWN + q * UP) * L[1] + (q * DOWN - v * UP) * L[2]);
            tone[i] = Math.min(3, Math.floor(lum * 4.3));
          }
        }
      }
      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const i = y * w + x;
          const near = [i - 1, i + 1, i - w, i + w];
          let c: number[];
          if (mat[i] < 0) {
            if (!near.some((j) => mat[j] >= 0)) continue;
            c = [14, 10, 16]; // contour extérieur
          } else {
            // Ligne intérieure là où un membre passe devant le corps : indispensable pour lire les gestes.
            const edge = near.some((j) => mat[j] >= 0 && depth[j] - depth[i] > 7);
            c = TONES[mat[i]][edge ? 0 : tone[i]];
            if (flash && mat[i] !== 4) c = [255, 255, 255];
          }
          out[i * 4] = c[0];
          out[i * 4 + 1] = c[1];
          out[i * 4 + 2] = c[2];
          out[i * 4 + 3] = 255;
        }
      }
    },
  };
}

/** Membre : chapelet de boules de a à b, rayon de ra à rb. */
export function limb(balls: Ball[], a: V, b: V, ra: number, rb: number, m: number): void {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / Math.max(1, Math.min(ra, rb) * 0.45)));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    balls.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], r: ra + (rb - ra) * t, m });
  }
}
