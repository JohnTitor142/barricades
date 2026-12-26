// Les comptes : pseudo, mot de passe et sauvegarde, dans une petite base SQLite (fournie avec Node, rien à installer).
// - Le mot de passe n'est jamais gardé, seulement son empreinte scrypt, lente exprès pour décourager les essais en masse.
// - Se connecter donne un jeton au hasard ; la base n'en garde que l'empreinte.
// - La sauvegarde porte un numéro (rev) : qui écrit doit partir de la dernière, sinon il la reçoit et fusionne (loot.ts, merge).
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { type Save, LATER, readSave, writeSave } from '../../shared/src/loot.ts';

const DAY = 86_400_000;
const SESSION_DAYS = 60; // un jeton inutilisé aussi longtemps expire
const PASSWORD = { min: 6, max: 128 };
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 2 ** 26 }; // environ 200 ms par essai, hors du fil du jeu

/** Erreur à montrer telle quelle au joueur. */
export class AccountError extends Error {}
export interface Session { token: string; name: string; rev: number; save: Save }

const digest = (token: string) => createHash('sha256').update(token).digest('hex');
const hash = (password: string, salt: Buffer) => new Promise<Buffer>((done, fail) => { scrypt(password.normalize('NFKC'), salt, 32, COST, (e, key) => (e ? fail(e) : done(key))); });
export const tidy = (name: string) => name.normalize('NFKC').replace(/\s+/g, ' ').trim();
/** « Élan » et « élan » sont le même joueur. */
export const keyOf = (name: string) => tidy(name).toLowerCase();

export class Accounts {
  private readonly db: DatabaseSync;
  private readonly now: () => number;

  constructor(path: string, now: () => number = Date.now) {
    this.now = now;
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 2000;
      CREATE TABLE IF NOT EXISTS accounts (id INTEGER PRIMARY KEY, key TEXT NOT NULL UNIQUE, name TEXT NOT NULL, salt BLOB NOT NULL, hash BLOB NOT NULL,
        created INTEGER NOT NULL, rev INTEGER NOT NULL DEFAULT 0, save TEXT NOT NULL DEFAULT '{}');
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, used INTEGER NOT NULL);`);
  }
  close(): void { this.db.close(); }
  /** Écrit toute la base dans un nouveau fichier, sans arrêter le jeu (2 ms pour 1000 comptes). */
  copy(path: string): void { this.db.prepare('VACUUM INTO ?').run(path); }

  async register(given: string, password: string): Promise<Session> {
    const name = tidy(given);
    if (!/^[\p{L}\p{N}_\- ]{3,16}$/u.test(name)) throw new AccountError('Pseudo : 3 à 16 lettres, chiffres, espaces, _ ou -.');
    if (password.length < PASSWORD.min || password.length > PASSWORD.max) throw new AccountError(`Mot de passe : au moins ${PASSWORD.min} caractères.`);
    const taken = () => this.db.prepare('SELECT 1 FROM accounts WHERE key = ?').get(keyOf(name));
    if (taken()) throw new AccountError('Ce pseudo est déjà pris.');
    const salt = randomBytes(16);
    const key = await hash(password, salt);
    if (taken()) throw new AccountError('Ce pseudo est déjà pris.'); // pendant le calcul
    const { lastInsertRowid } = this.db.prepare('INSERT INTO accounts (key, name, salt, hash, created) VALUES (?, ?, ?, ?, ?)').run(keyOf(name), name, salt, key, this.now());
    return this.open(Number(lastInsertRowid));
  }

  async login(name: string, password: string): Promise<Session> {
    const row = this.db.prepare('SELECT id, salt, hash FROM accounts WHERE key = ?').get(keyOf(name)) as { id: number; salt: Uint8Array; hash: Uint8Array } | undefined;
    // Même durée pour un pseudo inconnu : on ne révèle pas qui a un compte.
    const key = await hash(password.slice(0, PASSWORD.max), Buffer.from(row?.salt ?? randomBytes(16)));
    if (!row || !timingSafeEqual(key, row.hash)) throw new AccountError('Pseudo ou mot de passe incorrect.');
    return this.open(row.id);
  }

  private open(account: number): Session {
    const token = randomBytes(32).toString('base64url');
    this.db.prepare('DELETE FROM sessions WHERE used < ?').run(this.now() - SESSION_DAYS * DAY);
    this.db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(digest(token), account, this.now());
    return { token, ...this.read(account) };
  }
  logout(token: string): void { this.db.prepare('DELETE FROM sessions WHERE token = ?').run(digest(token)); }

  /** Le compte d'un jeton, ou null. */
  who(token: string): number | null {
    const row = this.db.prepare('SELECT account, used FROM sessions WHERE token = ?').get(digest(token)) as { account: number; used: number } | undefined;
    if (!row || this.now() - row.used > SESSION_DAYS * DAY) return null;
    if (this.now() - row.used > DAY) this.db.prepare('UPDATE sessions SET used = ? WHERE token = ?').run(this.now(), digest(token));
    return row.account;
  }

  read(account: number): { name: string; rev: number; save: Save } {
    const row = this.db.prepare('SELECT name, rev, save FROM accounts WHERE id = ?').get(account) as { name: string; rev: number; save: string };
    return { name: row.name, rev: row.rev, save: readSave(row.save) };
  }
  /** Vrai si la sauvegarde est écrite ; faux si un autre appareil est passé avant. */
  write(account: number, rev: number, save: unknown): boolean {
    const given = { ...Object(save) };
    const { save: had } = this.read(account);
    for (const key of LATER) if (given[key] === undefined) Object.assign(given, { [key]: had[key] }); // une page restée ouverte sur l'ancienne version n'efface ni les niveaux ni les écus
    const clean = writeSave(readSave(JSON.stringify(given))); // jamais ce que la page envoie tel quel
    return this.db.prepare('UPDATE accounts SET save = ?, rev = rev + 1 WHERE id = ? AND rev = ?').run(clean, account, rev).changes === 1;
  }
}

/** Au plus `limit` événements par clé sur `ms` millisecondes. */
export class Limiter {
  private readonly seen = new Map<string, number[]>();
  private readonly limit: number;
  private readonly ms: number;
  constructor(limit: number, ms: number) { this.limit = limit; this.ms = ms; }
  private recent(key: string, now: number): number[] { return (this.seen.get(key) ?? []).filter((t) => now - t < this.ms); }
  blocked(key: string, now: number): boolean { return this.recent(key, now).length >= this.limit; }
  hit(key: string, now: number): void {
    if (this.seen.size > 5000) for (const k of this.seen.keys()) if (!this.recent(k, now).length) this.seen.delete(k);
    this.seen.set(key, [...this.recent(key, now), now]);
  }
}
