import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import { fingerprint } from '../src/empreinte.ts';

test('/health renvoie l’empreinte du serveur ; le reste répond 404', async () => {
  const server = createApp('abc123').listen(0);
  const base = `http://localhost:${(server.address() as AddressInfo).port}`;
  try {
    assert.deepEqual(await (await fetch(`${base}/health`)).json(), { ok: true, version: 'abc123' });
    assert.equal((await fetch(`${base}/autre`)).status, 404);
  } finally {
    server.close();
  }
});

test('empreinte : la même pour le même code, une autre dès qu’un fichier change, s’ajoute ou change de nom', () => {
  const root = mkdtempSync(join(tmpdir(), 'boss-'));
  const put = (path: string, text: string) => writeFileSync(join(root, path), text);
  try {
    for (const f of ['server/src', 'shared/src/content']) mkdirSync(join(root, f), { recursive: true });
    put('package-lock.json', '{}');
    put('server/src/a.ts', '1');
    put('shared/src/content/b.ts', '2');
    const seen = [fingerprint(root)];
    assert.equal(fingerprint(root), seen[0]);
    assert.match(seen[0], /^[0-9a-f]{12}$/);
    for (const change of [() => put('shared/src/content/b.ts', '3'), () => put('package-lock.json', '{ }'), () => put('server/src/c.ts', ''), () => { rmSync(join(root, 'server/src/c.ts')); put('server/src/d.ts', ''); }]) {
      change();
      seen.push(fingerprint(root));
    }
    assert.equal(new Set(seen).size, seen.length);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
