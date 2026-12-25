// L'empreinte du serveur : 12 caractères qui changent dès qu'un fichier de son code change.
// Le serveur la donne dans /health ; la CI calcule la sienne et attend la même pour dire « c'est en ligne ».
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '../..');

/** Ce que le Dockerfile du serveur copie : son code, les règles du jeu et la liste des paquets installés. */
export function fingerprint(root = ROOT): string {
  const files = ['server/src', 'shared/src'].flatMap((folder) => (readdirSync(join(root, folder), { recursive: true }) as string[])
    .filter((f) => f.endsWith('.ts')).map((f) => `${folder}/${f}`));
  const all = createHash('sha256');
  for (const f of ['package-lock.json', ...files].sort()) all.update(`${f}\0`).update(readFileSync(join(root, f))).update('\0');
  return all.digest('hex').slice(0, 12);
}
