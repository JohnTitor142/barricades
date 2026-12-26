// Le bloc « compte » en haut du menu : invité, créer un compte, se connecter, se déconnecter.
import { same, readSave } from '../../../shared/src/loot.ts';
import { Refused, type Vault } from './coffre.ts';

export function mountAccount(box: HTMLElement, vault: Vault, changed: () => void): () => void {
  let form: 'register' | 'login' | null = null;
  let note = '';
  let busy = false;
  let typed = '';
  const make = (tag: string, text = '', attributes: Record<string, string> = {}) => {
    const el = document.createElement(tag);
    el.textContent = text;
    for (const [k, v] of Object.entries(attributes)) el.setAttribute(k, v);
    return el;
  };
  const button = (text: string, act: string, attributes: Record<string, string> = {}) => make('button', text, { type: 'button', 'data-act': act, ...attributes });

  function draw(): void {
    const { name, expired, offline } = vault;
    const rows: HTMLElement[] = [];
    if (form || expired) {
      const register = form === 'register';
      const el = make('form');
      const who = make('input', '', { type: 'text', name: 'name', placeholder: 'Pseudo', 'aria-label': 'Pseudo', autocomplete: 'username', maxlength: '16', required: '' }) as HTMLInputElement;
      who.value = typed || name || '';
      who.readOnly = expired && !form;
      const word = make('input', '', { type: 'password', name: 'password', placeholder: 'Mot de passe', 'aria-label': 'Mot de passe', autocomplete: register ? 'new-password' : 'current-password', maxlength: '128', minlength: register ? '6' : '1', required: '' });
      const go = make('button', busy ? '…' : register ? 'Créer le compte' : 'Se connecter', { type: 'submit' }) as HTMLButtonElement;
      go.disabled = busy;
      el.append(who, word, go, expired && !form ? button('Oublier ce compte ici', 'forget') : button('Annuler', 'cancel'));
      rows.push(el);
      note ||= expired && !form ? 'Session expirée : redonne ton mot de passe.' : register ? 'Ta progression actuelle est reprise. Pas d’adresse demandée : un mot de passe oublié ne se retrouve pas.' : '';
    } else if (name) {
      const line = make('span', 'Connecté : ');
      line.append(make('b', name));
      rows.push(line, button('Se déconnecter', 'logout'));
      if (offline) note ||= 'Serveur injoignable : tes gains sont gardés ici et partiront dès que possible.';
    } else rows.push(make('span', 'Tu joues en invité, ta progression reste dans ce navigateur.'), button('Créer un compte', 'register'), button('Se connecter', 'login'));
    if (note) rows.push(make('small', note, { role: 'status' }));
    note = '';
    box.replaceChildren(...rows);
  }
  const say = (e: unknown) => { if (!(e instanceof Refused)) throw e; note = e.message; };

  box.addEventListener('click', async (e) => {
    const act = (e.target as HTMLElement).closest('button')?.dataset.act;
    if (!act) return;
    if (act === 'logout' || act === 'forget') { try { await vault.logout(); changed(); } catch (x) { say(x); } }
    form = act === 'register' || act === 'login' ? act : null;
    typed = '';
    draw();
    if (form) box.querySelector('input')!.focus();
  });
  box.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const data = new FormData(e.target as HTMLFormElement);
    typed = String(data.get('name'));
    const register = form === 'register';
    const guest = !vault.name && !same({ ...vault.guest, taught: [], weapon: 'epee' }, readSave(null)); // avoir fermé le tutoriel n'est pas une progression
    busy = true;
    box.querySelector<HTMLButtonElement>('[type=submit]')!.disabled = true;
    try {
      await vault[register ? 'register' : 'login'](typed, String(data.get('password')));
      form = null;
      typed = '';
      if (!register && guest) note = 'Ce que tu avais en invité reste à part dans ce navigateur ; tu le retrouves en te déconnectant.';
      changed();
    } catch (x) { say(x); }
    busy = false;
    draw();
    box.querySelector<HTMLInputElement>('[type=password]')?.focus();
  });
  draw();
  return () => { if (!busy && !form) draw(); };
}
