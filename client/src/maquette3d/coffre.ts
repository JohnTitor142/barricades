// Où la progression est gardée : dans le navigateur pour un invité ; avec un compte, aussi sur le serveur (server/src/accounts.ts).
// On écrit toujours d'abord ici, puis on envoie : une coupure ne fait rien perdre, ce qui manque part à la reconnexion.
import { type Save, LATER, merge, readSave, same, writeSave } from '../../../shared/src/loot.ts';

const GUEST = 'sac';
const ACCOUNT = 'compte';
const RETRY_MS = 15_000;
/** base : ce que le serveur a, à la version `rev` ; save : ce qu'on a ici. token null : à reconnecter. */
interface Kept { name: string; token: string | null; rev: number; base: Save; save: Save }
interface Remote { name: string; rev: number; save: Save; token?: string }
export class Refused extends Error { readonly status: number; constructor(why: string, status: number) { super(why); this.status = status; } }

async function call(method: string, path: string, token: string | null, data?: unknown): Promise<{ status: number; data: Remote }> {
  let r: Response;
  try {
    r = await fetch(`/api/${path}`, { method, headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) }, body: data ? JSON.stringify(data) : undefined, keepalive: true });
  } catch { throw new Refused('Le serveur ne répond pas.', 0); }
  const answer = await r.json().catch(() => null);
  if (!answer) throw new Refused('Le serveur ne répond pas.', 0); // une page d'erreur du serveur web, pas du jeu
  if (!r.ok && r.status !== 409) throw new Refused(String(answer.why ?? 'Demande refusée.'), r.status);
  return { status: r.status, data: answer };
}

export class Vault {
  private readonly memory = new Map<string, string>(); // si le navigateur refuse d'enregistrer
  refused = false;
  private sending = false;
  private late: ReturnType<typeof setTimeout> | undefined;
  offline = false;
  /** Quelque chose a changé : ici, dans un autre onglet, ou sur le serveur. */
  onchange: () => void = () => {};

  constructor() {
    try { localStorage.setItem('essai', '1'); localStorage.removeItem('essai'); } catch { this.refused = true; } // autant prévenir avant le combat
    globalThis.addEventListener('storage', (e) => { if (e.key === GUEST || e.key === ACCOUNT) this.onchange(); });
    globalThis.addEventListener('online', () => void this.sync());
  }

  /** Relu à chaque fois : deux onglets du jeu ne s'effacent pas l'un l'autre. */
  private get(key: string): string | null {
    if (!this.refused) try { return localStorage.getItem(key); } catch { this.refused = true; }
    return this.memory.get(key) ?? null;
  }
  private put(key: string, text: string | null): void {
    if (text === null) this.memory.delete(key); else this.memory.set(key, text);
    if (!this.refused) try { if (text === null) localStorage.removeItem(key); else localStorage.setItem(key, text); } catch { this.refused = true; }
  }
  /** Écrit par une page d'une version d'avant : on ne sait plus ce que le serveur a, la version -1 oblige à le relire. */
  private get account(): Kept | null {
    try {
      const k = JSON.parse(this.get(ACCOUNT) ?? 'null');
      return typeof k?.name === 'string' && Number.isInteger(k.rev) ? { ...k, rev: LATER.some((key) => Object(k.save)[key] === undefined) ? -1 : k.rev, base: readSave(JSON.stringify(k.base)), save: readSave(JSON.stringify(k.save)) } : null;
    } catch { return null; }
  }
  private set account(k: Kept | null) { this.put(ACCOUNT, k && JSON.stringify(k)); }

  get name(): string | null { return this.account?.name ?? null; }
  /** Le serveur ne reconnaît plus ce navigateur : il faut redonner le mot de passe. */
  get expired(): boolean { return this.account?.token === null; }
  get guest(): Save { return readSave(this.get(GUEST)); }
  get save(): Save { return this.account?.save ?? this.guest; }
  set save(save: Save) {
    const { account } = this;
    if (!account) this.put(GUEST, writeSave(save));
    else { this.account = { ...account, save }; void this.sync(); }
  }

  /** Un compte neuf reprend la progression de l'invité. */
  async register(name: string, password: string): Promise<void> {
    const { data } = await call('POST', 'register', null, { name, password });
    this.account = { name: data.name, token: data.token!, rev: data.rev, base: readSave(null), save: this.guest };
    this.put(GUEST, null);
    this.onchange();
    await this.sync();
  }
  async login(name: string, password: string): Promise<void> {
    const { data } = await call('POST', 'login', null, { name, password });
    const old = this.account;
    const save = readSave(JSON.stringify(data.save));
    if (old?.name === data.name) { this.account = { ...old, token: data.token! }; this.absorb(data.rev, save); } // ce qui n'était pas parti part maintenant
    else this.account = { name: data.name, token: data.token!, rev: data.rev, base: save, save };
    this.onchange();
    await this.sync();
  }
  async logout(): Promise<void> {
    await this.sync();
    const { account } = this;
    if (!account) return;
    if (!same(account.base, account.save) && account.token) throw new Refused('Le serveur ne répond pas : tes derniers gains ne sont pas encore envoyés. Réessaie plus tard.', 0);
    this.account = null;
    this.onchange();
    if (account.token) await call('POST', 'logout', account.token).catch(() => {});
  }

  /** Au démarrage : ce qu'on a gagné sur un autre appareil. */
  async refresh(): Promise<void> {
    const token = this.account?.token;
    if (!token) return;
    try {
      const { data } = await call('GET', 'me', token);
      if (this.account?.token !== token) return;
      this.absorb(data.rev, readSave(JSON.stringify(data.save)));
      this.offline = false;
      this.onchange();
    } catch (e) { this.failed(e, token); }
    await this.sync();
  }

  /** Le serveur est à `rev` : on le suit, sans perdre ce qui a été gagné ici. sent : ce qu'on venait de lui envoyer. */
  private absorb(rev: number, theirs: Save, sent?: Save): void {
    const k = this.account!;
    if (rev === k.rev) return;
    const save = same(k.save, k.base) ? theirs : sent && same(theirs, sent) ? k.save : same(theirs, k.save) ? theirs : merge(k.base, k.save, theirs);
    this.account = { ...k, rev, base: theirs, save };
  }
  private failed(e: unknown, token: string): void {
    if (!(e instanceof Refused)) throw e;
    if (e.status === 401 && this.account?.token === token) this.account = { ...this.account, token: null };
    this.offline = e.status !== 401;
    if (this.offline) { clearTimeout(this.late); this.late = setTimeout(() => void this.sync(), RETRY_MS); }
    this.onchange();
  }
  /** Envoie ce que le serveur n'a pas encore. Un seul envoi à la fois. */
  async sync(): Promise<void> {
    if (this.sending) return;
    this.sending = true;
    try {
      for (let k = this.account; k?.token && !same(k.base, k.save); k = this.account) {
        const { token, save: sent } = k;
        try {
          const { status, data } = await call('PUT', 'save', token, { rev: k.rev, save: sent });
          if (this.account?.token !== token) return; // déconnecté entre-temps
          const theirs = readSave(JSON.stringify(data.save));
          if (status === 200) this.account = { ...this.account, rev: data.rev, base: sent };
          else this.absorb(data.rev, theirs, sent);
          this.offline = false;
          this.onchange();
        } catch (e) { this.failed(e, token); return; }
      }
    } finally { this.sending = false; }
  }
}
