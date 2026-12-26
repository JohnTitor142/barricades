import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { LEATHER } from '../../shared/src/content/armor.ts';
import { Accounts } from '../src/accounts.ts';
import { createApp } from '../src/app.ts';
import { copyOfDay, lastCopy, restore } from '../src/copies.ts';

const DAY = 86_400_000;
const START = Date.UTC(2026, 11, 25, 12);
const save = (corne: number) => ({ bag: { corne }, made: [], worn: LEATHER, weapon: 'arc', xp: 0, kills: {}, best: {}, dry: {}, taught: [], gold: 60, meal: null, food: {}, grocery: {}, orders: { day: 0, list: [], done: [], swaps: 0 } });
const within = async (what: (folder: string, base: string) => Promise<void>) => {
  const folder = mkdtempSync(join(tmpdir(), 'boss-'));
  try { await what(folder, join(folder, 'boss.db')); } finally { rmSync(folder, { recursive: true, force: true }); }
};

test('copie : une par jour, les 7 dernières, et rien d’autre n’est effacé', () => within(async (folder, base) => {
  const accounts = new Accounts(base);
  let written = 0;
  const write = (path: string) => { written++; accounts.copy(path); };
  assert.equal(lastCopy(base), null);
  copyOfDay(base, START, write);
  copyOfDay(base, START + 3_600_000, write);
  assert.equal(written, 1);
  writeFileSync(join(folder, 'copies', 'a-moi.db'), 'gardé');
  for (let d = 1; d < 10; d++) copyOfDay(base, START + d * DAY, write);
  assert.deepEqual(readdirSync(join(folder, 'copies')).sort(), ['a-moi.db', ...[28, 29, 30, 31].map((d) => `comptes-2026-12-${d}.db`), ...[1, 2, 3].map((d) => `comptes-2027-01-0${d}.db`)]);
  assert.equal(lastCopy(base), '2027-01-03');
  accounts.close();
}));

test('copie ratée ou abîmée : elle ne prend pas de date et les anciennes restent', () => within(async (_, base) => {
  const accounts = new Accounts(base);
  copyOfDay(base, START, (path) => accounts.copy(path));
  assert.throws(() => copyOfDay(base, START + DAY, () => { throw new Error('disque plein'); }), /disque plein/);
  assert.throws(() => copyOfDay(base, START + DAY, (path) => writeFileSync(path, 'n’importe quoi'.repeat(500))));
  assert.equal(lastCopy(base), '2026-12-25');
  copyOfDay(base, START + DAY, (path) => accounts.copy(path)); // l'essai suivant marche
  assert.equal(lastCopy(base), '2026-12-26');
  accounts.close();
}));

test('restaurer : le compte revient comme à la copie, l’ancienne base est mise de côté avec ses dernières écritures', () => within(async (folder, base) => {
  const accounts = new Accounts(base);
  const { token } = await accounts.register('Élan', 'secret-1234');
  accounts.write(accounts.who(token)!, 0, save(2));
  copyOfDay(base, START, (path) => accounts.copy(path));
  accounts.write(accounts.who(token)!, 1, save(1));
  // Serveur coupé net : ses fichiers tels quels, sans fermeture propre ; les dernières écritures sont encore dans boss.db-wal.
  const cut = join(folder, 'coupure');
  mkdirSync(cut);
  for (const end of ['', '-wal']) copyFileSync(base + end, join(cut, `boss.db${end}`));
  accounts.close();
  copyFileSync(join(folder, 'copies', 'comptes-2026-12-25.db'), join(cut, 'a-restaurer.db'));
  assert.equal(restore(join(cut, 'boss.db'), START), true);
  const back = new Accounts(join(cut, 'boss.db'));
  assert.deepEqual((await back.login('élan', 'secret-1234')).save, save(2));
  back.close();
  const aside = new Accounts(join(cut, 'boss.db.avant-2026-12-25T12-00-00-000Z'));
  assert.deepEqual(aside.read(aside.who(token)!).save, save(1));
  aside.close();
  assert.equal(restore(join(cut, 'boss.db'), START), false); // une seule fois
}));

test('serveur : copie dès le démarrage, visible dans /health ; un a-restaurer.db inutilisable ne le bloque pas', () => within(async (folder, base) => {
  const first = new Accounts(base);
  await first.register('Élan', 'secret-1234');
  first.close();
  writeFileSync(join(folder, 'a-restaurer.db'), 'pas une base');
  const { error } = console;
  let said = '';
  console.error = (...x: unknown[]) => { said += x.join(' '); };
  const app = createApp('abc', base).listen(0);
  console.error = error;
  try {
    assert.match(said, /inutilisable/);
    await new Promise((ok) => app.once('listening', ok));
    const url = `http://localhost:${(app.address() as AddressInfo).port}`;
    assert.deepEqual(await (await fetch(`${url}/health`)).json(), { ok: true, version: 'abc', copie: lastCopy(base) });
    assert.match(lastCopy(base)!, /^\d{4}-\d\d-\d\d$/);
    const r = await fetch(`${url}/api/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Élan', password: 'secret-1234' }) });
    assert.equal(r.status, 200);
  } finally { await new Promise((ok) => { app.closeAllConnections(); app.close(ok); }); }
}));
