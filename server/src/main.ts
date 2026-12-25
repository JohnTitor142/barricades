import { join } from 'node:path';
import { createApp } from './app.ts';
import { fingerprint } from './empreinte.ts';

const port = Number(process.env.PORT ?? 8000);
const server = createApp(fingerprint(), join(process.env.DATA_DIR ?? 'data', 'boss.db'));
server.listen(port, '0.0.0.0', () => console.log(`serveur sur le port ${port}`));
// Dans Docker, Node est le processus n° 1 : sans cela, l'arrêt du conteneur attend 10 s (parties en cours comprises).
process.on('SIGTERM', () => process.exit(0));
