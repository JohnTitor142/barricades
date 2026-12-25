// Les routes des comptes : /api/register, /api/login, /api/logout, /api/me, /api/save. Du JSON dans les deux sens.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { AccountError, type Accounts, Limiter, keyOf } from './accounts.ts';

const MAX_BODY = 16_384;
const WINDOW = 600_000;

async function body(req: IncomingMessage): Promise<Record<string, unknown>> {
  const parts: Buffer[] = [];
  let size = 0;
  for await (const part of req as AsyncIterable<Buffer>) {
    size += part.length;
    if (size > MAX_BODY) throw new AccountError('Message trop long.');
    parts.push(part);
  }
  try { return Object(JSON.parse(Buffer.concat(parts).toString() || '{}')); } catch { throw new AccountError('Message illisible.'); }
}

export function createApi(accounts: Accounts): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  const tries = new Limiter(30, WINDOW); // inscriptions et connexions, par adresse
  const fails = new Limiter(10, WINDOW); // mots de passe faux, par pseudo
  return async (req, res) => {
    const send = (status: number, data: unknown) => { res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(data)); };
    try {
      const route = `${req.method} ${req.url?.split('?')[0]}`;
      const token = /^Bearer ([\w-]{20,64})$/.exec(req.headers.authorization ?? '')?.[1] ?? '';
      if (route === 'POST /api/register' || route === 'POST /api/login') {
        const { name, password } = await body(req);
        if (typeof name !== 'string' || typeof password !== 'string' || name.length > 64) return send(400, { why: 'Pseudo ou mot de passe manquant.' });
        // En ligne, Traefik (Coolify) met l'adresse du joueur dans X-Real-Ip, et Caddy la transmet.
        const from = String(req.headers['x-real-ip'] ?? req.socket.remoteAddress);
        const now = Date.now();
        if (tries.blocked(from, now) || fails.blocked(keyOf(name), now)) return send(429, { why: 'Trop d’essais : réessaie dans quelques minutes.' });
        tries.hit(from, now);
        if (route === 'POST /api/register') return send(200, await accounts.register(name, password));
        try { return send(200, await accounts.login(name, password)); } catch (e) {
          if (e instanceof AccountError) { fails.hit(keyOf(name), now); return send(401, { why: e.message }); }
          throw e;
        }
      }
      if (route === 'POST /api/logout') { if (token) accounts.logout(token); return send(200, {}); }
      if (route !== 'GET /api/me' && route !== 'PUT /api/save') return send(404, { why: 'Route inconnue.' });
      const account = token ? accounts.who(token) : null;
      if (account === null) return send(401, { why: 'Non connecté.' });
      if (route === 'GET /api/me') return send(200, accounts.read(account));
      const { rev, save } = await body(req);
      if (!Number.isInteger(rev) || typeof save !== 'object' || !save) return send(400, { why: 'Sauvegarde illisible.' });
      const written = accounts.write(account, rev as number, save);
      return send(written ? 200 : 409, accounts.read(account)); // 409 : un autre appareil a avancé, voici où il en est
    } catch (e) {
      if (e instanceof AccountError) return send(400, { why: e.message });
      console.error(e);
      if (!res.headersSent) send(500, { why: 'Le serveur a eu un problème.' });
    }
  };
}
