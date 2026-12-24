import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';

test('/health renvoie le commit déployé ; le reste répond 404', async () => {
  const server = createApp('abc123').listen(0);
  const base = `http://localhost:${(server.address() as AddressInfo).port}`;
  try {
    assert.deepEqual(await (await fetch(`${base}/health`)).json(), { ok: true, commit: 'abc123' });
    assert.equal((await fetch(`${base}/autre`)).status, 404);
  } finally {
    server.close();
  }
});
