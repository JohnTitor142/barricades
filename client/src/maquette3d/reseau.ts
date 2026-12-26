// Connexion au serveur de salons. `?retard=100` dans l'adresse simule un aller-retour de 100 ms de plus, avec gigue.
import type { Look } from './armes.ts';
import { PROTOCOL, type ToClient, type ToServer } from '../../../shared/src/protocol.ts';

const SILENCE_MS = 6000;
export interface Link { send: (m: ToServer) => void; close: () => void; readonly ping: number; readonly best: number } // best : le trajet le plus rapide des dernières secondes

export function connect(join: { code: string; name: string; open: string[] } & Look, receive: (m: ToClient) => void, lost: () => void): Link {
  const lag = Number(new URLSearchParams(location.search).get('retard')) || 0;
  const socket = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  let ping = 0;
  const trips: number[] = [];
  let closed = false;
  /** Retarde sans changer l'ordre, comme un vrai réseau. */
  const delayed = <T>(act: (x: T) => void) => {
    if (!lag) return act;
    let due = 0;
    const queue: T[] = []; // chaque minuteur livre le plus ancien : arrondis à la ms, deux minuteurs proches peuvent sonner dans le désordre
    return (x: T) => {
      const now = performance.now();
      due = Math.max(due, now + (lag / 2) * (0.8 + Math.random() * 0.4));
      queue.push(x);
      setTimeout(() => act(queue.shift()!), due - now);
    };
  };
  const send = delayed((m: ToServer) => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(m)); });
  const take = delayed((data: string) => {
    if (closed) return;
    const m = JSON.parse(data) as ToClient;
    if (m.t !== 'pong') return receive(m);
    trips.push(performance.now() - m.at);
    if (trips.length > 7) trips.shift();
    ping = [...trips].sort((x, y) => x - y)[trips.length >> 1]; // médiane : un à-coup ne compte pas
  });
  let heard = performance.now();
  const end = () => { clearInterval(beat); if (!closed) { closed = true; lost(); } };
  const beat = setInterval(() => {
    if (performance.now() - heard > SILENCE_MS) { socket.close(); end(); } // coupure sans adieu : le navigateur ne la voit qu'après de longues minutes
    else send({ t: 'ping', at: performance.now() });
  }, 1000);
  socket.onopen = () => {
    send({ t: 'join', v: PROTOCOL, ...join });
    send({ t: 'ping', at: performance.now() });
  };
  socket.onmessage = (e) => { heard = performance.now(); take(String(e.data)); };
  socket.onclose = end;
  return { send, close() { closed = true; clearInterval(beat); socket.close(); }, get ping() { return ping; }, get best() { return trips.length ? Math.min(...trips) : 0; } };
}
