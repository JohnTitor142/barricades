// Jouer au doigt : joystick flottant à gauche, boutons sous le pouce droit, le reste de l'écran tourne la vue.
// Le DOIGT active ces commandes (pas la taille de l'écran) : une tablette ou un PC tactile y ont droit, et reprendre la souris les range.
// La taille de l'écran, elle, ne change que la mise en page : voir « Petit écran » dans index.html.
const find = (id: string) => document.getElementById(id)!;
const RIM = 46; // px : rayon du joystick, déjà à fond bien avant
const DEAD = 9; // px : en deçà, le pouce est posé, pas poussé
const SPRINT = 92; // px : poussé jusque-là, il court (l'arme se range : ce doit être voulu)
const LEASH = 112; // px : au-delà, le joystick suit le pouce, pour pouvoir repartir aussitôt dans l'autre sens
const SPRINT_MS = 180;
const LEFT_SIDE = 0.42; // part de l'écran où le pouce gauche pose le joystick
const SLIP = 8; // px : un appui qui glisse moins que ça ne tourne pas la vue
const REST_MS = 700; // le pouce a lâché la vue depuis ce temps : elle peut se remettre à suivre le monstre
const TURN = 2.1; // un doigt parcourt moins de chemin qu'une souris

export type Press = 'left' | 'right' | 'roll' | 'burst' | 'mark' | 'load'; // mark : flèche traçante ; load : recharger, glisser choisit l'enduit
interface Wires {
  press: (what: Press, down: boolean) => void;
  look: (dx: number, dy: number) => void;
  zoom: (times: number) => void;
  /** Le doigt vient de remplacer la souris, ou l'inverse. */
  changed: () => void;
}
interface Finger { x: number; y: number; from: [number, number]; slid: boolean; bare: boolean } // bare : posé sur l'image, pas sur un bouton

export class Tactile {
  on = false;
  /** Le joystick, de -1 à 1, relatif à la caméra. */
  readonly stick = { x: 0, y: 0 };
  sprint = false;
  /** La caméra suit le monstre. */
  track = true;
  private readonly wires: Wires;
  private thumb: { id: number; x: number; y: number; since: number } | null = null; // since : poussé à fond depuis
  private readonly fingers = new Map<number, Finger>(); // ceux qui tournent la vue, boutons d'attaque compris
  private looked = -1e9;

  constructor(canvas: HTMLElement, wires: Wires) {
    this.wires = wires;
    try { this.track = localStorage.getItem('suivi') !== 'non'; } catch { /* réglage par défaut */ }
    this.use(navigator.maxTouchPoints > 0 && matchMedia('(pointer: coarse)').matches);
    addEventListener('pointerdown', (e) => { if (e.pointerType !== 'pen') this.use(e.pointerType === 'touch'); }, { capture: true });

    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      e.preventDefault(); // sinon le navigateur imite ensuite un clic de souris, donc une attaque
      canvas.setPointerCapture(e.pointerId);
      if (!this.thumb && e.clientX < innerWidth * LEFT_SIDE) {
        this.thumb = { id: e.pointerId, x: e.clientX, y: e.clientY, since: 0 };
        this.drawStick(0, 0);
      } else this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], slid: true, bare: true });
    });
    canvas.addEventListener('pointermove', (e) => { if (e.pointerId === this.thumb?.id) this.push(e.clientX, e.clientY); else this.slide(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) canvas.addEventListener(type, (e) => {
      if (e.pointerId === this.thumb?.id) this.drop();
      this.lift(e.pointerId);
    });

    for (const button of find('pad').querySelectorAll<HTMLElement>('[data-press]')) {
      const what = button.dataset.press as Press;
      button.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        button.setPointerCapture(e.pointerId);
        button.classList.add('down');
        // Glisser depuis un bouton d'attaque vise : on bande l'arc, on ajuste et on lâche, du même doigt.
        if (what === 'left' || what === 'right' || what === 'load') this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, from: [e.clientX, e.clientY], slid: false, bare: false });
        wires.press(what, true);
      });
      button.addEventListener('pointermove', (e) => this.slide(e));
      const up = (e: PointerEvent) => { this.lift(e.pointerId); if (!button.classList.contains('down')) return; button.classList.remove('down'); wires.press(what, false); };
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) button.addEventListener(type, up);
    }
    const follow = find('pad-track');
    const mark = () => follow.setAttribute('aria-pressed', String(this.track));
    follow.addEventListener('click', () => {
      this.track = !this.track;
      this.looked = -1e9;
      try { localStorage.setItem('suivi', this.track ? 'oui' : 'non'); } catch { /* le réglage ne sera pas retenu */ }
      mark();
    });
    mark();
    // Un appui long ouvrirait le menu du navigateur en plein combat, deux doigts agrandiraient la page.
    addEventListener('contextmenu', (e) => { if (this.on && !(e.target instanceof HTMLInputElement)) e.preventDefault(); });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
  }

  /** Le pouce tient la vue, ou vient de la lâcher : la caméra ne doit pas la lui reprendre. */
  get aiming(): boolean { return performance.now() - this.looked < REST_MS || [...this.fingers.values()].some((f) => f.slid); }

  /** Menu ouvert, fenêtre quittée : plus rien n'est tenu. */
  reset(): void {
    this.drop();
    this.fingers.clear();
    for (const button of find('pad').querySelectorAll<HTMLElement>('[data-press].down')) { button.classList.remove('down'); this.wires.press(button.dataset.press as Press, false); }
  }

  private use(touch: boolean): void {
    if (touch === this.on) return;
    this.on = touch;
    document.body.classList.toggle('touch', touch);
    if (!touch) this.reset();
    this.wires.changed();
  }
  private push(x: number, y: number): void {
    const t = this.thumb!;
    const far = Math.hypot(x - t.x, y - t.y);
    if (far > LEASH) { const k = 1 - LEASH / far; t.x += (x - t.x) * k; t.y += (y - t.y) * k; }
    const [dx, dy] = [x - t.x, y - t.y];
    const len = Math.hypot(dx, dy);
    t.since = len > SPRINT ? t.since || performance.now() : 0;
    this.sprint = t.since > 0 && (this.sprint || performance.now() - t.since > SPRINT_MS);
    Object.assign(this.stick, len > DEAD ? { x: dx / len, y: dy / len } : { x: 0, y: 0 });
    this.drawStick(dx, dy);
  }
  /** À chaque pas : un pouce tenu à fond sans bouger n'envoie plus d'évènement. */
  tick(): void {
    if (!this.thumb?.since || this.sprint || performance.now() - this.thumb.since < SPRINT_MS) return;
    this.sprint = true;
    find('stick').classList.add('sprint');
  }
  private drop(): void {
    this.thumb = null;
    this.sprint = false;
    Object.assign(this.stick, { x: 0, y: 0 });
    const el = find('stick');
    el.className = '';
    el.style.transform = '';
    (el.firstElementChild as HTMLElement).style.transform = '';
  }
  private drawStick(dx: number, dy: number): void {
    const el = find('stick');
    const k = Math.min(1, RIM / (Math.hypot(dx, dy) || 1));
    el.className = `held${this.sprint ? ' sprint' : ''}`;
    el.style.transform = `translate(${this.thumb!.x}px, ${this.thumb!.y}px)`;
    (el.firstElementChild as HTMLElement).style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }
  private slide(e: PointerEvent): void {
    const f = this.fingers.get(e.pointerId);
    if (!f) return;
    if (!f.slid) {
      if (Math.hypot(e.clientX - f.from[0], e.clientY - f.from[1]) < SLIP) return;
      Object.assign(f, { slid: true, x: e.clientX, y: e.clientY }); // la vue ne saute pas de ces quelques pixels
    }
    const free = f.bare ? [...this.fingers.entries()].filter(([id, g]) => id !== e.pointerId && g.bare) : [];
    const [dx, dy] = [e.clientX - f.x, e.clientY - f.y];
    if (free.length === 1) { // deux doigts : pincer recule ou avance la vue
      const [, g] = free[0];
      const was = Math.hypot(f.x - g.x, f.y - g.y);
      const is = Math.hypot(e.clientX - g.x, e.clientY - g.y);
      if (was > 20 && is > 20) this.wires.zoom(was / is);
    } else this.wires.look(dx * TURN, dy * TURN);
    Object.assign(f, { x: e.clientX, y: e.clientY });
    this.looked = performance.now();
  }
  private lift(id: number): void {
    if (this.fingers.get(id)?.slid) this.looked = performance.now();
    this.fingers.delete(id);
  }
}

/** Plein écran et paysage, si le téléphone le permet (Android). Doit partir d'un appui. */
export async function goWide(): Promise<void> {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await (screen.orientation as ScreenOrientation & { lock?: (way: string) => Promise<void> }).lock?.('landscape');
  } catch { /* iPhone : pas de plein écran pour une page ; il faut l'ajouter à l'écran d'accueil */ }
}

/** Les aides parlent de souris et de clavier : les mêmes phrases, pour le doigt. */
export const thumbs = (text: string): string => text
  .replace('Clic droit PENDANT que tu bandes : flèche', 'Bouton « Traçante » : flèche')
  .replace('R recharge ; tiens R pour choisir l’enduit', 'le bouton du carquois recharge ; tiens-le et glisse pour choisir l’enduit')
  .replace(/: F lance/, ': le bouton Rupture lance')
  .replace(/Clic (gauche|droit)/g, (_, side) => (side === 'gauche' ? 'Gros bouton' : 'Petit bouton'))
  .replace(/clic (gauche|droit)/g, (_, side) => (side === 'gauche' ? 'gros bouton' : 'petit bouton'));

export const TOUCH_HELP = (weapon: string[], spells: string[]): string[] => [
  'Pouce gauche : bouger ; le joystick apparaît où tu le poses. Pousse-le bien plus loin pour ranger l’arme et courir',
  'Gros et petit boutons : tes coups. Tu frappes la partie du monstre la plus proche, vers où pousse le joystick',
  ...weapon.map(thumbs),
  'Glisser depuis un bouton d’attaque : viser sans lâcher la charge',
  'Glisser sur la droite de l’écran : tourner la vue ; pincer : reculer ou avancer',
  'Bouton « Suivre » : la caméra garde le monstre devant toi ; éteins-le pour la tourner toi-même',
  'Roulade : d’affilée, elle protège moins, puis tu trébuches (1 s de repos suffit)',
  'Rupture : sur une plaie ouverte, énormes dégâts et le monstre chancelle. Sans plaie à portée et jauge pleine, il devient le coup ultime de l’arme. Près d’un allié à terre, le bouton devient « Relever » : tiens-le',
  'Monstre vaincu : approche-toi, le bouton Rupture devient « Dépecer » (3 fois). Une queue tranchée se dépèce aussi, même en plein combat',
  ...spells,
  'Fer à cheval, en haut à gauche : ton cheval arrive en 1,5 s et tu montes. Joystick à fond pour galoper ; attaquer ou rouler fait descendre',
  'Potions, en haut à gauche : 2 s, l’arme se range ; un coup reçu interrompt',
  'Un gros coup te renverse : intouchable, le temps de te relever',
  'Barre jaune sous ses PV : pleine, un coup à la tête l’étourdit',
  'iPhone : Partager, puis « Sur l’écran d’accueil », pour jouer en plein écran',
];
