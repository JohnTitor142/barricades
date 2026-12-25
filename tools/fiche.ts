// Donne la fiche d'un monstre en JSON à tools/blender/bete.py : les temps des animations viennent d'ici, écrits une seule fois.
// node tools/fiche.ts <monstre>
import { BOSSES } from '../shared/src/content/bosses.ts';
import { clipTime } from '../shared/src/boss.ts';

const sheet = BOSSES[process.argv[2]];
if (!sheet) throw new Error(`monstre inconnu : ${process.argv[2]}`);
const attacks = Object.fromEntries(sheet.attacks.map((a) => {
  let aim = 0;
  while (aim < a.total && a.aims(aim)) aim += 10;
  return [a.id, { ...a, aim, end: Math.round(clipTime(a, a.total)) }]; // end : durée de l'animation, sans le repos
}));
console.log(JSON.stringify({ ...sheet, attacks }));
