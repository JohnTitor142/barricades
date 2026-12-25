// Dessins 34 x 34 des matériaux, des pièces et des armes, dans le style de ceux des sorts.
const ICONS: Record<string, string> = {
  corne: '<path d="M7 28q2-17 21-23q-8 9-9 23zM8 23l11 1M11 17l9 1M16 11l7 1"/>',
  membrane: '<path d="M4 9q12-6 26 0q-4 5-3 11q-5-3-8 1q-2-4-7-1q0-8-8-11zM17 7l2 14M9 8l3 12M25 8l2 12"/>',
  aiguillon: '<path d="M17 3l6 13l-3 1l5 9l-8 5l-8-5l5-9l-3-1zM17 9v17"/>',
  ecaille: '<path d="M17 4q11 3 11 13q0 9-11 14Q6 26 6 17Q6 7 17 4zM17 10q6 2 6 8q0 5-6 8q-6-3-6-8q0-6 6-8z"/>',
  cuir: '<path d="M8 5l5 3h8l5-3l3 6l-4 4v6l4 5l-6 3l-6-3l-6 3l-6-3l4-5v-6L5 11z"/>',
  cuir_casque: '<path d="M17 3q10 3 10 15q4 4 4 12H3q0-8 4-12Q7 6 17 3zM17 9q6 3 6 9q0 5-6 7q-6-2-6-7q0-6 6-9zM17 25v5"/>',
  vouivre_casque: '<path d="M10 14Q4 13 3 4q3 5 10 5M24 14q6-1 7-10q-3 5-10 5M10 13q0-6 7-6t7 6v10l-4 7h-6l-4-7zM10 18h14M17 18v11"/>',
  cuir_plastron: '<path d="M10 5l-5 4l2 8l3-1v14h14V16l3 1l2-8l-5-4q-7 6-14 0zM17 9v21M14 14h6M14 19h6"/>',
  vouivre_plastron: '<path d="M9 5L4 10l3 7l2-1l1 12l7 3l7-3l1-12l2 1l3-7l-5-5q-8 6-16 0zM10 16q3.500 4 7 0q3.500 4 7 0M10 22q3.500 4 7 0q3.500 4 7 0"/>',
  cuir_bottes: '<path d="M9 5h10v14l9 5v5H9zM9 10h10M9 25h19"/>',
  vouivre_bottes: '<path d="M12 6h9v13l8 5v5H12zM12 24h17M12 9Q6 4 2 6q2 2 2 5q-2 1-1 3q3 0 5 2q2-1 4 0"/>',
  epee: '<path d="M29 4l-2 9L14 24l-4-4L21 7zM7 17l10 10M11 23l-6 6"/>',
  lames: '<path d="M27 4q3 9-7 17l-3-3Q26 11 27 4zM7 4q-3 9 7 17l3-3Q8 11 7 4zM20 21l5 8M14 21l-5 8"/>',
  lance: '<path d="M31 3l-3 8l-5-5zM25 9L5 29M7 9h13v7q0 8-6.500 11Q7 24 7 16z"/>',
  arc: '<path d="M8 4q17 2 21 22q-3 0-4-3Q20 9 8 8zM8 6l19 19M5 29L22 12M22 12l-6 1M22 12l-1 6M5 29l1-5M5 29l5-1"/>',
};
export const icon = (id: string) => `<svg viewBox="0 0 34 34" aria-hidden="true">${ICONS[id]}</svg>`;
