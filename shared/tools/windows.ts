// Mesure : pour chaque attaque et chaque direction de roulade, à quels instants peut-on appuyer sans être touché ?
//   npm run windows
import { ATTACKS, type AttackId } from '../src/content/brute.ts';
import { DT } from '../src/math.ts';
import { attackLength, rollAt } from './robot.ts';

const DIRS: [string, number, number][] = [['vers le boss', 1, 0], ['en arrière', -1, 0], ['de côté', 0, 1]];
const STEP = DT * 1000;

for (const id of Object.keys(ATTACKS) as AttackId[]) {
  const gap = id === 'charge' ? 250 : 60;
  console.log(`\n${ATTACKS[id].name} (joueur immobile à ${gap} px, annonce ${ATTACKS[id].warn} ms)${id === 'slam' ? ', sort de l’ombre à pied puis roule' : ''}`);
  for (const [label, mx, my] of DIRS) {
    const spans: [number, number][] = [];
    for (let i = 0; i * STEP <= attackLength(id); i++) {
      const ms = i * STEP;
      if (rollAt(id, gap, ms, mx, my)) continue;
      const last = spans.at(-1);
      if (last && ms - last[1] < STEP * 1.5) last[1] = ms;
      else spans.push([ms, ms]);
    }
    const text = spans.map(([a, b]) => `${Math.round(a)}-${Math.round(b)} ms`).join(', ');
    console.log(`  roulade ${label.padEnd(13)} ${text || 'jamais'}`);
  }
}
