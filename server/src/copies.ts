// Copie de secours des comptes : une par jour, les 7 dernières gardées, dans le dossier « copies » à côté de la base.
// Elle protège d'une base abîmée ou d'une fausse manœuvre, PAS de la perte du disque : elle est sur le même.
// Pour revenir en arrière : déposer une copie sous le nom a-restaurer.db à côté de la base, puis redémarrer (docs/BOSS.md, « Comptes »).
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const KEEP = 7;
const NAME = /^comptes-(\d{4}-\d\d-\d\d)\.db$/; // on n'efface jamais rien d'autre
const folderOf = (base: string) => join(dirname(base), 'copies');
const days = (folder: string): string[] => (existsSync(folder) ? readdirSync(folder).flatMap((f) => NAME.exec(f)?.[1] ?? []).sort() : []);

/** Le jour de la dernière copie (AAAA-MM-JJ, heure universelle), ou null. */
export const lastCopy = (base: string): string | null => days(folderOf(base)).at(-1) ?? null;

/** Relit une copie en entier ; lève une erreur si elle est abîmée ou si ce n'est pas une base de comptes. */
function check(path: string): void {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const { quick_check: state } = db.prepare('PRAGMA quick_check').get() as { quick_check: string };
    if (state !== 'ok') throw new Error(`copie abîmée : ${state}`);
    db.prepare('SELECT count(*) FROM accounts').get();
  } finally { db.close(); }
}

/** Fait la copie du jour si elle manque, puis efface les plus vieilles. write : écrit la base dans un fichier. */
export function copyOfDay(base: string, now: number, write: (path: string) => void): void {
  const folder = folderOf(base);
  const day = new Date(now).toISOString().slice(0, 10);
  if (days(folder).includes(day)) return;
  mkdirSync(folder, { recursive: true });
  const draft = join(folder, 'en-cours.db'); // elle ne prend son nom qu'une fois relue : une copie datée est une copie saine
  rmSync(draft, { force: true });
  write(draft);
  check(draft);
  renameSync(draft, join(folder, `comptes-${day}.db`));
  for (const old of days(folder).slice(0, -KEEP)) rmSync(join(folder, `comptes-${old}.db`));
}

/** Au démarrage, avant d'ouvrir la base : met en place a-restaurer.db s'il y en a un. L'ancienne base est mise de côté, jamais effacée. */
export function restore(base: string, now: number): boolean {
  const wanted = join(dirname(base), 'a-restaurer.db');
  if (!existsSync(wanted)) return false;
  check(wanted);
  const aside = `${base}.avant-${new Date(now).toISOString().replace(/[:.]/g, '-')}`;
  for (const end of ['-wal', '-shm', '']) if (existsSync(base + end)) renameSync(base + end, aside + end); // -wal : les dernières écritures
  renameSync(wanted, base);
  return true;
}
