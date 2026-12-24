// Serveur HTTP. Pour l'instant : /health seulement (la CI attend que le site serve le bon commit).
// Le jeu à plusieurs (WebSocket /ws) arrive à l'étape P1.
import { createServer, type Server } from 'node:http';

export function createApp(commit: string): Server {
  return createServer((req, res) => {
    const found = req.url?.split('?')[0] === '/health';
    res.writeHead(found ? 200 : 404, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    res.end(JSON.stringify(found ? { ok: true, commit } : { ok: false }));
  });
}
