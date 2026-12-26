import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { LEATHER } from '../../shared/src/content/armor.ts';
import { Accounts, Limiter } from '../src/accounts.ts';
import { createApp } from '../src/app.ts';

const SAVE = { bag: { corne: 2 }, made: ['vouivre_casque'], worn: { ...LEATHER, casque: 'vouivre_casque' }, weapon: 'arc', xp: 430, kills: { vouivre: 2 }, best: { vouivre: 71_000 }, dry: { vouivre: 1 }, taught: ['arc'], gold: 250, meal: 'soupe', food: { rouge: 3 }, grocery: { chou: 2 }, orders: { day: 20_000, list: ['corne', 'membrane', 'tigre_sabre', 'cuir', 'jade', 'eclat'], done: ['membrane'], swaps: 2 } };

test('compte : créé, retrouvé après un redémarrage ; le mot de passe n’est jamais écrit', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'boss-'));
  try {
    const path = join(folder, 'neuf', 'boss.db');
    const first = new Accounts(path);
    const { token, name, rev } = await first.register('  Élan  Vif ', 'secret-1234');
    assert.deepEqual([name, rev], ['Élan Vif', 0]);
    assert.ok(first.write(first.who(token)!, 0, SAVE));
    first.close();
    assert.ok(!readFileSync(path).includes('secret-1234'));
    assert.ok(!readFileSync(path).includes(token));
    const again = new Accounts(path);
    assert.deepEqual(again.read(again.who(token)!), { name: 'Élan Vif', rev: 1, save: SAVE });
    assert.deepEqual((await again.login('élan vif', 'secret-1234')).save, SAVE);
    await assert.rejects(again.login('élan vif', 'Secret-1234'), /incorrect/);
    await assert.rejects(again.login('inconnu', 'secret-1234'), /incorrect/);
    await assert.rejects(again.register('ÉLAN VIF', 'autre-mdp'), /déjà pris/);
    await assert.rejects(again.register('ab', 'autre-mdp'), /3 à 16/);
    await assert.rejects(again.register('<b>x</b>', 'autre-mdp'), /3 à 16/);
    await assert.rejects(again.register('Correct', '12345'), /6 caractères/);
    again.close();
  } finally { rmSync(folder, { recursive: true }); }
});

test('compte : deux inscriptions au même instant, un seul gagne ; un jeton oublié expire', async () => {
  let now = 0;
  const a = new Accounts(':memory:', () => now);
  const both = await Promise.allSettled([a.register('Double', 'mot-de-passe'), a.register('double', 'mot-de-passe')]);
  assert.deepEqual(both.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
  const { token } = await a.login('Double', 'mot-de-passe');
  now += 59 * 86_400_000;
  assert.ok(a.who(token), 's’en servir le prolonge');
  now += 59 * 86_400_000;
  assert.ok(a.who(token));
  now += 61 * 86_400_000;
  assert.equal(a.who(token), null);
  a.close();
});

test('limite : au plus n par fenêtre, et ça repart ensuite', () => {
  const l = new Limiter(2, 1000);
  l.hit('x', 0); l.hit('x', 500);
  assert.ok(l.blocked('x', 900));
  assert.ok(!l.blocked('y', 900));
  assert.ok(!l.blocked('x', 1100));
});

test('routes : s’inscrire, sauver, conflit entre deux appareils, se déconnecter, essais limités', async () => {
  const server = createApp('').listen(0);
  const base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
  const call = async (method: string, path: string, data?: unknown, token = '') => {
    const r = await fetch(`${base}/${path}`, { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body: data === undefined ? undefined : typeof data === 'string' ? data : JSON.stringify(data) });
    return { status: r.status, ...(await r.json() as Record<string, never>) } as { status: number; token: string; rev: number; save: typeof SAVE; name: string; why: string };
  };
  try {
    const { token, status } = await call('POST', 'register', { name: 'Testeur', password: 'mot-de-passe' });
    assert.equal(status, 200);
    const saved = await call('PUT', 'save', { rev: 0, save: { ...SAVE, bag: { corne: 2, triche: 9 }, intrus: 1 } }, token);
    assert.deepEqual([saved.status, saved.rev, saved.save], [200, 1, SAVE]);
    const late = await call('PUT', 'save', { rev: 0, save: { ...SAVE, weapon: 'lance' } }, token);
    assert.deepEqual([late.status, late.rev, late.save.weapon], [409, 1, 'arc']);
    assert.equal((await call('GET', 'me', undefined, token)).name, 'Testeur');
    for (const bad of ['{', '[]', '{"rev":1}', '{"rev":"1","save":{}}', `{"rev":1,"save":{"x":"${'a'.repeat(20_000)}"}}`]) assert.equal((await call('PUT', 'save', bad, token)).status, 400, bad.slice(0, 30));
    assert.equal((await call('GET', 'me')).status, 401);
    assert.equal((await call('GET', 'autre', undefined, token)).status, 404);
    await call('POST', 'logout', undefined, token);
    assert.equal((await call('GET', 'me', undefined, token)).status, 401);
    const codes = [];
    for (let i = 0; i < 11; i++) codes.push((await call('POST', 'login', { name: 'testeur', password: `essai-${i}` })).status);
    assert.deepEqual(codes, [...Array(10).fill(401), 429]);
    assert.equal((await call('POST', 'login', { name: 'Testeur', password: 'mot-de-passe' })).status, 429, 'même le bon, le temps que ça se calme');
  } finally { server.close(); server.closeAllConnections(); }
});

test('compte : une page restée ouverte sur l’ancienne version ne fait pas perdre les niveaux', async () => {
  const a = new Accounts(':memory:');
  const { token } = await a.register('Ancien', 'mot-de-passe');
  const id = a.who(token)!;
  assert.ok(a.write(id, 0, SAVE));
  const { bag, made, worn, weapon } = SAVE;
  assert.ok(a.write(id, 1, { bag: { ...bag, corne: 5 }, made, worn, weapon }));
  assert.deepEqual(a.read(id).save, { ...SAVE, bag: { corne: 5 } });
  a.close();
});
