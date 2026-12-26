// Serveur HTTP : /health (la CI), /api (les comptes, api.ts) et /ws (le jeu à plusieurs). Les règles des salons sont dans rooms.ts.
import { createServer, type Server } from 'node:http';
import { WebSocketServer } from 'ws';
import type { ToClient } from '../../shared/src/protocol.ts';
import { Accounts } from './accounts.ts';
import { createApi } from './api.ts';
import { copyOfDay, lastCopy, restore } from './copies.ts';
import { Rooms, type Seat } from './rooms.ts';

const TICK = 1000 / 60;
const HOUR = 3_600_000;
const MAX_PER_SECOND = 150; // une page en envoie environ 40

/** version : l'empreinte du code (empreinte.ts), montrée par /health. data : fichier des comptes ; par défaut en mémoire, pour les essais. */
export function createApp(version: string, data = ':memory:'): Server & { rooms: Rooms } {
  const onDisk = data !== ':memory:';
  if (onDisk) {
    try { if (restore(data, Date.now())) console.log('comptes : copie de secours remise en place'); }
    catch (e) { console.error('comptes : a-restaurer.db est inutilisable, on garde la base actuelle :', e); }
  }
  const accounts = new Accounts(data);
  let copied = onDisk ? lastCopy(data) : null;
  const backup = () => { // un échec (disque plein…) ne doit jamais arrêter le jeu ; on réessaie dans une heure
    try { copyOfDay(data, Date.now(), (path) => accounts.copy(path)); } catch (e) { console.error('comptes : copie de secours ratée :', e); }
    copied = lastCopy(data);
  };
  if (onDisk) backup();
  const daily = onDisk ? setInterval(backup, HOUR) : undefined; // chaque heure, mais une seule copie par jour
  daily?.unref();
  const api = createApi(accounts);
  const server = createServer((req, res) => {
    if (req.url?.startsWith('/api/')) { void api(req, res); return; }
    const found = req.url?.split('?')[0] === '/health';
    res.writeHead(found ? 200 : 404, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(found ? { ok: true, version, ...(onDisk && { copie: copied }) } : { ok: false }));
  });

  const rooms = new Rooms(Math.floor(Math.random() * 2 ** 31));
  const sockets = new WebSocketServer({ server, path: '/ws', maxPayload: 2048 });
  sockets.on('connection', (socket) => {
    socket.on('error', () => socket.terminate());
    const send = (m: ToClient) => {
      // Une connexion bouchée saute des états du monde plutôt que de les empiler : ils seraient périmés.
      if (socket.readyState === socket.OPEN && ((m.t !== 'world' && m.t !== 'town') || socket.bufferedAmount < 60_000)) socket.send(JSON.stringify(m));
    };
    let seat: Seat | null = null;
    let budget = MAX_PER_SECOND;
    let alive = true;
    socket.on('pong', () => { alive = true; });
    const refill = setInterval(() => { budget = MAX_PER_SECOND; }, 1000);
    const heartbeat = setInterval(() => { // coupure sans adieu (Wi-Fi perdu) : sans cela il resterait dans le salon
      if (!alive) return socket.terminate();
      alive = false;
      socket.ping();
    }, 10_000);
    socket.on('message', (data) => {
      if (--budget < 0) return;
      let m: unknown;
      try { m = JSON.parse(String(data)); } catch { return; }
      if (seat) rooms.receive(seat, m);
      else seat = rooms.join(m, send);
    });
    socket.on('close', () => {
      clearInterval(refill);
      clearInterval(heartbeat);
      if (seat) rooms.leave(seat);
    });
  });

  // Pas fixes : si le minuteur prend du retard, on rattrape, sans dépasser un quart de seconde.
  let last = performance.now();
  let rest = 0;
  const loop = setInterval(() => {
    const now = performance.now();
    rest = Math.min(250, rest + now - last);
    last = now;
    for (; rest >= TICK; rest -= TICK) rooms.step();
  }, 8);
  loop.unref();
  server.on('close', () => { clearInterval(loop); clearInterval(daily); sockets.close(); accounts.close(); });
  return Object.assign(server, { rooms }); // rooms : pour les essais (tools/coop.mjs)
}
