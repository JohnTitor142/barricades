// Le jeu en 3D : affichage, commandes, menu, et combat contre un monstre. F2 ouvre les outils d'essai.
// Les règles du chasseur viennent de shared/ ; celles des monstres sont encore des essais, ici et dans foes.ts.
import * as THREE from 'three';
import { GREATSWORD } from '../../../shared/src/content/greatsword.ts';
import { LANCE } from '../../../shared/src/content/lance.ts';
import { TWINBLADES } from '../../../shared/src/content/twinblades.ts';
import { SLAYER } from '../../../shared/src/content/weapon.ts';
import { type SlayerInput, blade, chargeLevel, currentHit, grazeSlayer, hurtSlayer, moveOf, noInput, slayerInvincible, slayerPhase } from '../../../shared/src/slayer.ts';
import { msOf, ticks } from '../../../shared/src/math.ts';
import { hits as shapeHits } from '../../../shared/src/shapes.ts';
import { type Attack, type Disc, type Foe, behemoth, vouivre } from './foes.ts';
import { Chasseur, LEVEL_COLORS } from './chasseur.ts';
import { createSound, heroSounds } from './sons.ts';
import { ARENA, addDropShadow, addGhost, buildArena, createPixelRenderer, loadActors, moveSun } from './scene.ts';

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
const TICK = 1000 / 60;
const HERO_RADIUS = 0.3;
const BLADE_TOP = 3.4; // hauteur (m) que l'épée atteint : une tête levée est hors de portée
const LIVES = 3;
const PUSH_MS = 450; // durée d'une poussée : le joueur ne contrôle plus son chasseur

/** Un monstre, ses animations et sa place dans l'arène. */
class Actor {
  readonly foe: Foe;
  readonly pos = new THREE.Vector3();
  facing = 0;
  hp: number;
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<string, THREE.AnimationAction>();
  private current: THREE.AnimationAction | null = null;
  private readonly bodies: THREE.Mesh[] = [];
  private readonly shadows: THREE.Mesh[];

  constructor(foe: Foe) {
    this.foe = foe;
    this.hp = foe.hp;
    this.mixer = new THREE.AnimationMixer(foe.model.scene);
    foe.model.scene.traverse((o) => { if (o instanceof THREE.Mesh) this.bodies.push(o); });
    this.shadows = addDropShadow(foe.model.scene);
    this.fly(false);
    for (const clip of foe.model.animations) this.actions.set(clip.name, this.mixer.clipAction(clip));
    for (const name of ['idle', 'walk', 'death', ...foe.attacks.flatMap((a) => a.clips)]) this.action(name);
  }

  private action(name: string): THREE.AnimationAction {
    const found = this.actions.get(name);
    if (!found) throw new Error(`animation absente : ${name}`);
    return found;
  }

  /** Vrai quand une patte se pose : deux fois par cycle de marche. */
  loop(name: string, speed: number, dt: number): boolean {
    const next = this.action(name);
    const half = next.getClip().duration / 2;
    const from = Math.floor(next.time / half);
    if (next !== this.current) {
      next.reset().setEffectiveWeight(1).play();
      if (this.current) next.crossFadeFrom(this.current, 0.2, false);
      this.current = next;
    }
    next.setEffectiveTimeScale(speed);
    this.mixer.update(dt);
    return name === 'walk' && Math.floor(next.time / half) !== from;
  }

  begin(attack: Attack): void {
    this.mixer.stopAllAction();
    this.current = null;
    for (const clip of attack.clips) this.action(clip).reset().play();
  }

  /** near : 0 = version de loin, 1 = version de près. */
  show(attack: Attack, ms: number, near: number): void {
    attack.clips.forEach((name, i) => {
      const action = this.action(name);
      action.time = Math.min(ms / 1000, action.getClip().duration - 1e-4);
      action.setEffectiveWeight(attack.clips.length === 1 ? 1 : i ? near : 1 - near);
    });
    this.mixer.update(0);
  }

  /** En vol, l'ombre du soleil laisse la place à l'ombre verticale. */
  fly(on: boolean): void {
    for (const m of this.bodies) m.castShadow = !on;
    for (const m of this.shadows) m.visible = on;
  }

  end(): void { this.mixer.stopAllAction(); this.current = null; }

  die(): void {
    this.end();
    const action = this.action('death').reset();
    action.setLoop(THREE.LoopOnce, 1).clampWhenFinished = true;
    action.setEffectiveWeight(1).setEffectiveTimeScale(1).play();
  }
  advance(dt: number): void { this.mixer.update(dt); }

  /** Blanchit un instant quand il est touché. */
  glow(k: number): void {
    for (const m of this.bodies) {
      const material = m.material as THREE.MeshToonMaterial;
      material.userData.base ??= material.emissive.clone();
      material.emissive.copy(material.userData.base).lerp(new THREE.Color(0xffffff), k);
    }
  }

  place(size: number): void {
    const root = this.foe.model.scene;
    root.position.copy(this.pos);
    root.rotation.y = this.facing;
    root.scale.setScalar(size);
  }
}

async function start(): Promise<void> {
  const canvas = $<HTMLCanvasElement>('view');
  const sound = createSound();
  const pixels = createPixelRenderer(canvas);
  const scene = new THREE.Scene();
  const sun = buildArena(scene);

  const models = await loadActors();
  const { hunters, long } = models;
  const actors: Record<string, Actor> = { vouivre: new Actor(vouivre(models.vouivre)), behemoth: new Actor(behemoth(models.behemoth)) };
  scene.add(...Object.values(hunters).map((x) => x.scene), long, ...Object.values(actors).map((a) => a.foe.model.scene));
  long.position.set(34, 0, 4);
  const ghosts = Object.values(hunters).flatMap((x) => addGhost(x.scene));

  let boss = actors.vouivre;
  const heroes: Record<string, Chasseur> = Object.fromEntries([GREATSWORD, TWINBLADES, LANCE].map((weapon) => {
    const { scene: root, animations } = hunters[weapon.id as keyof typeof hunters];
    return [weapon.id, new Chasseur(weapon, root, animations)];
  }));
  let hero = heroes.epee;
  let heard = heroSounds(sound, hero);
  let pain = 0; // dégâts depuis le dernier cri de douleur du monstre
  /** Ce qu'un bon joueur cherche avec cette arme. */
  const FEATS: Record<string, string> = { epee: 'Preshots', lames: 'Esquives parfaites', lance: 'Gardes parfaites' };
  let lives = LIVES;
  let pushT = -1; // poussée d'un souffle, en plus du recul normal
  const push = new THREE.Vector3();
  let over: 'won' | 'lost' | null = null;

  let attack: Attack | null = null;
  let time = 0;
  let near = 0;
  let paused = false;
  let touched = new Set<number>(); // passages de l'attaque en cours qui ont touché
  let hits = 0;
  let dodges = 0;
  let cooldown = 1500;
  let lastTwo: string[] = [];
  let flash = 0;
  let shake = 0;
  let glow = 0; // éclat du monstre touché (ms)
  let freeze = 0; // arrêt à l'impact (ms) : le temps se fige un instant, le coup pèse
  let slashAge = 1e9;
  let lastHit = -1; // frappe en cours, pour lancer la trace une fois par frappe
  let level = 0;
  let pulseAge = 1e9;
  let early = false; // le coup en cours a-t-il été lancé avant l'ouverture du monstre ?
  let feats = 0; // preshots, esquives ou gardes parfaites selon l'arme
  let blocks = 0;
  const struck: { ms: number; attack: string | null; time: number; damage: number; part: string }[] = []; // pour les mesures
  let yaw = 0;
  // Le chasseur du modèle Blender mesure 0,72 fois celui affiché ici : 1,39 rend les mêmes proportions.
  const size = () => (Number($('size').value) / 32) * 1.39;

  const flatDisc = (geometry: THREE.BufferGeometry, color: number, opacity: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
    mesh.renderOrder = 0.5;
    scene.add(mesh);
    return mesh;
  };
  const zones = Array.from({ length: 40 }, () => flatDisc(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), 0xff9a3c, 0.3));
  const wave = flatDisc(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), 0xe8d6b0, 0.8); // poussière d'un impact
  let waveAge = 1e9;
  // Poussière chassée par un souffle : elle s'arrête au bord de la zone qui touche.
  const dust = Array.from({ length: 36 }, (_, i) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xc9b48c, transparent: true, opacity: 0.45, depthWrite: false }));
    puff.userData.angle = ((i + 0.5 * (i % 3)) / 36) * Math.PI * 2;
    puff.visible = false;
    scene.add(puff);
    return puff;
  });
  // Flèche au sol autour du chasseur : où est le monstre quand il est hors de l'image.
  const arrow = flatDisc(new THREE.CircleGeometry(0.9, 3).rotateX(-Math.PI / 2).scale(1.7, 1, 0.75), 0xff9a3c, 0.9);

  // Trace de la lame : dessinée exactement là où elle touche.
  const slash = flatDisc(new THREE.BufferGeometry(), 0xfff2d0, 0.6);
  slash.material.depthTest = false; // visible même sous le ventre du monstre
  slash.renderOrder = 3;
  // Anneau au sol à chaque niveau de charge atteint.
  const pulse = flatDisc(new THREE.RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2), 0xffffff, 0.9);
  // Frise du chasseur, à la même échelle de temps que celle du monstre juste au-dessus.
  const track = $<HTMLCanvasElement>('track').getContext('2d')!;
  const COLORS: Record<string, string> = { windup: '#c98a2b', strike: '#c264ff', recovery: '#4d5a66', roll: '#6fa052', guard: '#3f86d8', hurt: '#d4402f', dead: '#6a1a14' };
  function trace(): void {
    if (!attack || paused) return;
    const phase = slayerPhase(hero.h);
    const key = phase === 'charge' ? `#${LEVEL_COLORS[chargeLevel(hero.h)].toString(16).padStart(6, '0')}` : COLORS[phase ?? hero.h.action];
    if (!key) return;
    track.fillStyle = key;
    track.fillRect((time / attack.total) * track.canvas.width, 0, Math.ceil((TICK / attack.total) * track.canvas.width) + 1, track.canvas.height);
  }
  /** Moment où l'attaque du monstre ne peut plus toucher : son ouverture commence. */
  const opening = () => attack?.active.at(-1)?.[1] ?? 0;
  const sparks = Array.from({ length: 14 }, () => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: 0xffd27a, depthTest: false }));
    mesh.renderOrder = 3;
    mesh.visible = false;
    scene.add(mesh);
    return { mesh, v: new THREE.Vector3(), age: 1e9 };
  });
  const project = (at: THREE.Vector3) => at.clone().project(camera);
  /** Chiffre de dégâts qui monte au-dessus du point touché. */
  function popup(text: string, at: THREE.Vector3, kind: string): void {
    const p = project(at);
    const span = document.createElement('span');
    span.textContent = text;
    span.className = `pop ${kind}`;
    span.style.left = `${(p.x + 1) * 50}%`;
    span.style.top = `${(1 - p.y) * 50}%`;
    $('hud').append(span);
    setTimeout(() => span.remove(), 900);
  }

  /** Le coup en cours touche-t-il ? La tête compte en premier : c'est le point faible. */
  function strike(): void {
    const h = hero.h;
    const cut = over ? null : blade(h);
    if (!cut) return;
    boss.place(size());
    boss.foe.model.scene.updateMatrixWorld(true);
    const reached = (d: Disc) => (d.y ?? 0) - d.r < BLADE_TOP && shapeHits(cut.shape, d.x, d.z, d.r);
    const parts = boss.foe.parts(boss.foe.model.scene, size()).sort((a, b) => b.factor - a.factor);
    const part = parts.find((p) => p.discs.some(reached));
    if (!part) return;
    h.struck.push(cut.hit);
    const damage = Math.round(cut.damage * part.factor);
    const heavy = damage >= 80;
    boss.hp = Math.max(0, boss.hp - damage);
    struck.push({ ms: msOf(h.charge), attack: attack?.id ?? null, time, damage, part: part.name });
    glow = 90;
    freeze = 45 + Math.min(150, damage * 0.45); // plus le coup est chargé, plus il pèse
    const [weapon, spot] = [hero.weapon.id, { x: hero.pos.x, z: hero.pos.z }];
    sound.play(heavy ? 'touche_lourd' : weapon === 'lance' ? 'touche_pique' : 'touche', { at: spot, gain: heavy ? 1 : 0.6 + Math.min(0.4, damage / 100) });
    if (part.factor > 1) sound.play('tete', { at: spot, gain: heavy ? 1 : 0.6 });
    pain += damage;
    if (pain > boss.foe.hp * 0.08 && boss.hp > 0) {
      pain = 0;
      sound.play(`${boss.foe.id}_mal`, { at: boss.pos });
    }
    if (heavy) shake = Math.max(shake, 120 + Math.min(230, damage * 0.6));
    // Point d'impact : sur le bord touché, du côté du chasseur.
    const d = part.discs.filter(reached).sort((a, b) => Math.hypot(a.x - hero.pos.x, a.z - hero.pos.z) - Math.hypot(b.x - hero.pos.x, b.z - hero.pos.z))[0];
    const at = new THREE.Vector3(d.x, 0, d.z);
    at.add(hero.pos.clone().sub(at).clampLength(0, d.r)).setY(Math.max(0.8, Math.min(2.4, d.y ?? 1.4)));
    popup(String(damage), at, part.factor > 1 ? 'weak' : heavy ? 'big' : '');
    sparks.forEach((spark, i) => {
      if (i >= (heavy ? 14 : 8)) return;
      spark.age = 0;
      spark.mesh.position.copy(at);
      spark.v.set(Math.random() - 0.5, 0.3 + Math.random() * 0.6, Math.random() - 0.5).multiplyScalar(11);
    });
    if (attack && early && moveOf(h)?.charges && time >= opening()) {
      early = false;
      feats++;
      sound.play('preshot');
      popup('PRESHOT', at.clone().setY(4.2), 'pre');
    }
    if (attack) {
      track.fillStyle = '#ffcf4a';
      track.fillRect((time / attack.total) * track.canvas.width - 1, 0, 5, track.canvas.height);
    }
    if (boss.hp <= 0) end('won');
  }

  function end(result: 'won' | 'lost'): void {
    over = result;
    sound.calm(true);
    setTimeout(() => sound.play(result === 'won' ? 'victoire' : 'defaite'), result === 'won' ? 900 : 500);
    if (result === 'won') {
      attack = null;
      boss.fly(false);
      boss.die();
      sound.play(`${boss.foe.id}_mort`, { at: boss.pos });
      freeze = 220;
    }
    setTimeout(() => { if (over === result) openMenu(); }, 2600);
    $('banner').textContent = result === 'won' ? 'VICTOIRE' : 'VAINCU';
    $('banner').className = result;
    $('name').textContent = result === 'won' ? `Tu as terrassé ${boss.foe.name}` : `${boss.foe.name.replace(/^l/, 'L')} t’a vaincu`;
  }

  /** Le chasseur est touché : dégâts et recul viennent de shared/. */
  function hurt(by: Attack): void {
    const away = Math.atan2(hero.pos.z - boss.pos.z, hero.pos.x - boss.pos.x);
    const training = $('training').checked;
    const hp = hero.h.hp;
    if (training) hero.h.hp = SLAYER.hp; // l'endurance, elle, compte aussi à l'entraînement
    const { outcome, lost } = hurtSlayer(hero.h, by.damage, away);
    if (training) hero.h.hp = hp;
    const safe = outcome === 'guard' || outcome === 'perfect';
    const label = { armor: 'encaissé', guard: 'bloqué', perfect: 'GARDE PARFAITE', broken: 'garde brisée', hurt: '', dead: '' }[outcome];
    popup([label, training || !lost ? '' : `-${lost}`].filter(Boolean).join(' ') || 'touché', hero.pos.clone().setY(2.6), outcome === 'perfect' ? 'pre' : safe ? '' : 'hurt');
    if (safe) blocks++;
    else {
      hits++;
      flash = 300;
    }
    if (outcome === 'perfect') {
      feats++;
      freeze = 120;
      pulseAge = 0;
    }
    const recoil = outcome === 'hurt' || outcome === 'broken' ? (SLAYER.hurtPush * SLAYER.hurtMs) / 2000 : 0; // déjà donné par shared/
    const pushed = (by.push ?? 0) * { armor: 0, perfect: 0, guard: 0.35, broken: 1, hurt: 1, dead: 1 }[outcome] - recoil;
    if (pushed > 0) {
      push.set(Math.cos(away), 0, Math.sin(away)).multiplyScalar(pushed);
      pushT = 0;
    }
    if (hero.h.action === 'dead' && --lives <= 0) end('lost');
  }

  const discs = () => {
    boss.place(size());
    boss.foe.model.scene.updateMatrixWorld(true);
    return attack ? attack.discs(boss.foe.model.scene, size()) : [];
  };
  const flying = () => Boolean(attack?.flight && time >= attack.flight.from && time < attack.flight.to);
  const window = (ms: number) => attack?.active.findIndex(([a, b]) => ms >= a && ms < b) ?? -1;

  function begin(next: Attack): void {
    if (over) return;
    attack = next;
    time = 0;
    paused = false;
    touched = new Set();
    boss.begin(next);
    track.clearRect(0, 0, track.canvas.width, track.canvas.height);
    early = hero.h.action === 'attack';
    const parts: string[] = [];
    let from = 0;
    for (const [a, b] of next.active) {
      parts.push(`<i style="background:#c98a2b;flex:${a - from}"></i><i style="background:#d4402f;flex:${b - a}"></i>`);
      from = b;
    }
    $('phases').innerHTML = `${parts.join('')}<i style="background:#4d7896;flex:${next.total - from}"></i>`;
    $('name').textContent = next.name;
    $('tell').textContent = next.tell;
  }
  function finish(): void {
    attack = null;
    boss.end();
    cooldown = 1200;
    $('name').textContent = `Face à ${boss.foe.name}`.replace('à le ', 'au ');
  }
  /** Choix fait dans le menu : la carte enfoncée. */
  const chosen = (group: string) => document.querySelector<HTMLButtonElement>(`#${group} [aria-pressed=true]`)!.value;
  function press(group: string, value: string): void {
    for (const card of document.querySelectorAll<HTMLButtonElement>(`#${group} button`)) card.setAttribute('aria-pressed', String(card.value === value));
  }
  function showControls(): void {
    const lines = ['ZQSD ou flèches : bouger', 'Souris : viser', ...heroes[chosen('hunter')].weapon.help.split(' · '), 'Espace : roulade', 'Maj : ranger l’arme et sprinter', 'A / E : tourner la caméra', 'M : couper le son', 'Échap : pause'];
    $('controls').replaceChildren(...lines.map((line) => {
      const [key, ...what] = line.split(' : ');
      const [li, b] = [document.createElement('li'), document.createElement('b')];
      b.textContent = what.length ? key : '';
      li.append(b, what.length ? ` : ${what.join(' : ')}` : line);
      return li;
    }));
  }
  function pick(id: string): void {
    hero = heroes[id];
    heard = heroSounds(sound, hero);
    for (const other of Object.values(heroes)) other.show(other === hero);
    hits = blocks = dodges = feats = 0;
    press('hunter', id);
    showControls();
    choose(chosen('foe'));
  }
  function choose(id: string): void {
    if (attack) finish();
    press('foe', id);
    boss = actors[id];
    lastTwo = [];
    over = null;
    pain = 0;
    lives = LIVES;
    cooldown = 1500;
    pushT = -1;
    $('banner').textContent = '';
    boss.end();
    for (const actor of Object.values(actors)) actor.hp = actor.foe.hp;
    hero.pos.set(0, 0, 15);
    hero.reset();
    $('boss-name').textContent = boss.foe.name.replace(/^l[ae] /, '');
    for (const other of Object.values(actors)) if (other !== boss) { other.pos.set(-34, 0, 4); other.facing = 0; }
    boss.pos.set(0, 0, -4);
    boss.facing = 0;
    $('attacks').replaceChildren(...boss.foe.attacks.map((a) => {
      const button = document.createElement('button');
      button.textContent = a.name;
      button.onclick = () => { begin(a); button.blur(); };
      return button;
    }));
    $('tell').textContent = boss.foe.attacks[0].tell;
    $('name').textContent = `Face à ${boss.foe.name}`.replace('à le ', 'au ');
  }

  let halted = true; // menu ouvert : le temps est arrêté
  let playing = false; // un combat est commencé et pas fini
  function openMenu(): void {
    halted = true;
    sound.calm(true);
    playing &&= !over;
    $('title').textContent = playing ? 'Pause' : 'Boss coop';
    $('resume').hidden = !playing;
    press('hunter', hero.weapon.id);
    showControls();
    $('menu').hidden = false;
  }
  function closeMenu(): void {
    keys.clear();
    pressed.roll = pressed.left = pressed.right = mouse.left = mouse.right = false;
    $('menu').hidden = true;
    halted = false;
    sound.calm(false);
    globalThis.focus(); // dans un cadre, le clavier ne vient qu'à la page active
  }
  function play(training: boolean): void {
    $('training').checked = training;
    $('trainer').hidden = $('timeline').hidden = !training;
    $('keys').hidden = training;
    $('auto').checked = true;
    $('speed').value = '1';
    const foe = chosen('foe');
    pick(chosen('hunter'));
    choose(foe);
    playing = true;
    closeMenu();
    sound.play(`${boss.foe.id}_cri`, { at: boss.pos });
  }
  for (const group of ['hunter', 'foe']) $(group).onclick = (e) => {
    const card = (e.target as HTMLElement).closest('button');
    if (card) { press(group, card.value); sound.play('clic'); }
    showControls();
  };
  $('fight').onclick = () => play(false);
  $('train').onclick = () => play(true);
  $('resume').onclick = () => { // les choix faits pendant la pause ne valent que pour un nouveau combat
    press('foe', Object.keys(actors).find((id) => actors[id] === boss)!);
    closeMenu();
  };
  for (const id of ['auto', 'speed']) $(id).addEventListener('change', () => $(id).blur());
  for (const id of ['bruits', 'musique'] as const) {
    $(id).value = String(sound.volume[id] * 100);
    $(id).oninput = () => sound.set(id, Number($(id).value) / 100);
    $(id).onchange = () => { if (id === 'bruits') sound.play('touche'); $(id).blur(); };
  }
  $('pause').onclick = () => { paused = !paused; $('pause').blur(); };
  $('time').oninput = () => {
    if (!attack) begin(boss.foe.attacks[0]);
    if (!attack) return;
    paused = true;
    time = (Number($('time').value) / 1000) * attack.total;
  };

  let stopped = false; // les mesures automatiques avancent le temps elles-mêmes
  const keys = new Set<string>();
  const pressed = { roll: false, left: false, right: false }; // appuis gardés jusqu'au prochain pas
  const mouse = { x: 0, y: 0, seen: false, left: false, right: false };
  let script: Partial<SlayerInput> | null = null; // les mesures automatiques jouent à la place du clavier
  addEventListener('keydown', (e) => {
    if (e.code === 'F2') {
      e.preventDefault();
      $('lab').hidden = !$('lab').hidden;
      $('timeline').hidden = $('lab').hidden && $('trainer').hidden;
    }
    if (e.code === 'Escape' && !e.repeat) {
      if (!halted) openMenu();
      else if (playing) $('resume').click();
    }
    if (e.key.toLowerCase() === 'm' && !e.repeat) popup(sound.mute() ? 'son coupé' : 'son remis', hero.pos.clone().setY(2.6), '');
    if (halted) return; // le menu garde ses touches
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space') pressed.roll = true;
    if (e.code === 'KeyQ') yaw -= Math.PI / 4;
    if (e.code === 'KeyE') yaw += Math.PI / 4;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => { // sans clavier, on ne laisse pas le monstre frapper
    keys.clear();
    mouse.left = mouse.right = false;
    if (!halted && !stopped && !over) openMenu();
  });

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160);
  const focus = new THREE.Vector3();
  addEventListener('pointermove', (e) => Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true }));
  // « mousedown » et non « pointerdown » : ce dernier ne signale pas un 2e bouton appuyé pendant que le 1er est tenu.
  canvas.addEventListener('mousedown', (e) => {
    // Pas de preventDefault : dans un cadre, il empêcherait la page de recevoir le clavier.
    globalThis.focus();
    Object.assign(mouse, { x: e.clientX, y: e.clientY, seen: true });
    if (e.button === 0) pressed.left = mouse.left = true;
    if (e.button === 2) pressed.right = mouse.right = true;
  });
  addEventListener('mouseup', (e) => { if (e.button === 0) mouse.left = false; if (e.button === 2) mouse.right = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  /** Direction de la souris au sol, vue du chasseur (angle de shared/). */
  function aim(): number {
    const box = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((mouse.x - box.left) / box.width) * 2 - 1, 1 - ((mouse.y - box.top) / box.height) * 2), camera);
    const at = mouse.seen ? ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -1), new THREE.Vector3()) : null;
    return at ? Math.atan2(at.z - hero.pos.z, at.x - hero.pos.x) : hero.h.facing;
  }
  function read(): SlayerInput {
    const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
    const move = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); // relatif à la caméra
    const input: SlayerInput = { ...noInput(script ? hero.h.facing : aim()), mx: move.x, my: move.z, ...pressed, leftHeld: mouse.left, rightHeld: mouse.right, sprint: sprinting(), ...script };
    pressed.roll = pressed.left = pressed.right = false;
    if (script) script = { ...script, roll: false, left: false, right: false };
    return input;
  }

  const delta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const turn = (from: number, to: number, max: number) => from + Math.max(-max, Math.min(max, delta(from, to)));
  const sprinting = () => keys.has('ShiftLeft') || keys.has('ShiftRight');

  /** Un pas de 1/60 s au plus : à 500°/s, la queue sauterait par-dessus le chasseur avec des pas plus longs. */
  function step(ms: number): void {
    const dt = ms / 1000;
    const before = hero.h.move;
    hero.step(read());
    if (hero.h.action === 'attack' && (hero.h.move !== before || (hero.h.t <= 1 && !hero.h.charge))) early = Boolean(attack && time < opening());
    const now = hero.h.action === 'attack' ? chargeLevel(hero.h) : 0;
    if (now > level && slayerPhase(hero.h) === 'charge') pulseAge = 0;
    level = now;
    if (pushT >= 0) {
      hero.pos.addScaledVector(push, (2 / PUSH_MS) * (1 - pushT / PUSH_MS) * ms); // part vite, puis freine
      pushT += ms;
      if (pushT >= PUSH_MS) pushT = -1;
    }
    if (hero.h.action === 'dead' && !over && msOf(hero.h.t) >= SLAYER.respawnMs) { // il revient à distance, face au monstre
      const back = boss.pos.lengthSq() > 1 ? boss.pos.clone().multiplyScalar(-1) : new THREE.Vector3(0, 0, 1);
      hero.pos.copy(boss.pos).add(back.setLength(16));
      hero.reset();
      hero.h.grace = ticks(SLAYER.respawnGraceMs);
    }
    hero.pos.clampLength(0, ARENA - 0.8);
    const toHero = hero.pos.clone().sub(boss.pos).setY(0);
    const distance = toHero.length();
    const want = Math.atan2(toHero.x, toHero.z);
    const body = 1.7 * size();
    if (distance < body && !flying()) hero.pos.addScaledVector(toHero.clone().normalize(), body - distance);

    if (over === 'won') boss.advance(dt);
    else if (attack) {
      if (attack.aims(time) && hero.h.action !== 'dead') {
        const flight = flying() ? attack.flight : undefined;
        if (!flight || distance > 4) boss.facing = turn(boss.facing, want, 2.2 * dt); // presque à la verticale : il ne pivote plus
        if (flight && time < flight.lock) {
          const goal = new THREE.Vector3(Math.sin(boss.facing), 0, Math.cos(boss.facing)).multiplyScalar(-flight.ahead * size()).add(hero.pos).sub(boss.pos);
          boss.pos.add(goal.clampLength(0, flight.speed * dt));
        }
        near = THREE.MathUtils.clamp((11 * (size() / 1.39) - distance) / 2.3, 0, 1); // morsure : du museau à 11 m jusqu'à 8,7 m
      }
      boss.show(attack, time, near);
    } else {
      boss.facing = turn(boss.facing, want, 1.6 * dt);
      const walking = distance > boss.foe.stopAt && hero.h.action !== 'dead';
      // Provisoire : loin de sa cible, il accélère (sinon il ne la rattrape jamais dans une si grande arène).
      const stride = boss.foe.walkSpeed * size();
      const pace = Math.min(6.5, Math.max(stride, (distance - 8) / 2));
      if (walking) boss.pos.addScaledVector(toHero.normalize(), pace * dt);
      const out = boss.pos.length() - (ARENA - 6); // un piqué le long du mur peut finir trop près : il s'en écarte sans sauter
      if (out > 0) boss.pos.setLength(boss.pos.length() - Math.min(out, 7 * dt));
      if (boss.loop(walking ? 'walk' : 'idle', walking ? pace / stride : 1, dt)) sound.play('pas_monstre', { at: boss.pos });
      cooldown -= ms;
      if ($('auto').checked && cooldown <= 0 && !over && hero.h.action !== 'dead') {
        const angle = Math.abs(delta(boss.facing, want));
        const options = boss.foe.attacks.filter((a) => a.range(distance, angle));
        const fresh = options.filter((a) => lastTwo.length < 2 || lastTwo.some((id) => id !== a.id)); // pas trois fois de suite…
        const from = fresh.length ? fresh : options; // …sauf s'il n'a rien d'autre
        if (from.length) {
          const next = from[Math.floor(Math.random() * from.length)];
          lastTwo = [...lastTwo, next.id].slice(-2);
          begin(next);
        }
      }
    }
    for (const other of Object.values(actors)) if (other !== boss) other.loop('idle', 1, dt);

    strike();
    const hit = currentHit(hero.h);
    if (hit >= 0 && hit !== lastHit) slashAge = 0;
    lastHit = hit;
    trace();
    heard();

    if (attack && !paused) {
      const pass = window(time);
      if (pass >= 0 && hero.h.action !== 'dead' && !touched.has(pass) && discs().some((d) => Math.hypot(hero.pos.x - d.x, hero.pos.z - d.z) < d.r + HERO_RADIUS)) {
        if (!slayerInvincible(hero.h)) {
          touched.add(pass);
          hurt(attack);
        } else if (grazeSlayer(hero.h)) {
          feats++;
          pulseAge = 0;
          popup('ÉLAN', hero.pos.clone().setY(2.6), 'pre');
        }
      }
      const from = time;
      time += ms;
      for (const [at, name] of attack.sounds) if (from <= at && time > at) sound.play(name, { at: boss.pos });
      if (attack.shakes.some((t) => from < t && time >= t)) {
        shake = 350;
        waveAge = 0;
        const at = discs().at(-1)!;
        wave.position.set(at.x, 0.1, at.z);
        wave.userData.r = at.r * (attack.push ? 0.85 : 1.2);
        wave.userData.dust = attack.push ? at.r : 0;
      }
      if (time >= attack.total) {
        dodges += attack.active.length - touched.size;
        finish();
      }
    }
    shake = Math.max(0, shake - ms);
    flash = Math.max(0, flash - ms);
    waveAge += ms;
    slashAge += ms;
    pulseAge += ms;
    glow = Math.max(0, glow - ms);
    for (const spark of sparks) {
      spark.age += ms;
      spark.v.y -= 30 * dt;
      spark.mesh.position.addScaledVector(spark.v, dt);
    }
  }

  /** Coup en cours, et ce que donneraient les deux boutons. */
  function describe(): [string, string] {
    const { h, weapon: w } = hero;
    const m = moveOf(h);
    const named = (id: string) => w.moves[id].name.toLowerCase();
    const both = (left: string, right: string) => `G ${named(left)} · D ${w.guard ? 'garde' : named(right)}`;
    const flow = h.flow > 0 ? ` · ÉLAN ${Math.ceil(msOf(h.flow) / 1000)} s` : '';
    if (h.riposte > 0) return ['Garde parfaite', 'G RIPOSTE !'];
    if (h.action === 'guard') return ['Garde', `G ${named(w.guard!.poke)} · relâche D pour baisser l’écu`];
    if (!m) return [(h.drawn ? 'Arme sortie' : 'Arme rangée') + flow, both((h.drawn ? w.drawn : w.sheathed).left, (h.drawn ? w.drawn : w.sheathed).right)];
    const title = m.name + (m.charges ? ` ${'◆'.repeat(level)}${'◇'.repeat(3 - level)}` : '') + flow;
    if (slayerPhase(h) === 'charge') return [title, `relâche pour frapper · D ${named(w.tackle!.move)}`];
    const next = h.move === w.tackle?.move ? { left: h.after, right: w.drawn.right } : w.next[h.move!];
    return [title, both(next.left, next.right)];
  }

  function draw(): void {
    for (const actor of Object.values(actors)) actor.fly(actor === boss && flying());
    hero.place();
    boss.glow(0.16 * (glow / 90)); // discret : il revient à chaque coup
    slash.visible = slashAge < 200 && moveOf(hero.h) !== null;
    if (slash.visible) {
      const m = moveOf(hero.h)!;
      const span = m.hits[Math.max(0, lastHit)];
      const k = Math.min(1, slashAge / (span.to - span.from));
      slash.geometry.dispose(); // l'arc s'ouvre dans le sens du coup, puis s'efface
      slash.geometry = new THREE.RingGeometry(m.reach * 0.45, m.reach, 24, 1, -m.half, 2 * m.half * k + 0.01).rotateX(-Math.PI / 2);
      slash.material.color.set(LEVEL_COLORS[Math.max(1, hero.heat)]);
      slash.position.copy(hero.pos).setY(1.3);
      slash.rotation.y = -hero.h.facing;
      slash.material.opacity = 0.65 * Math.max(0, 1 - slashAge / 200);
    }
    pulse.visible = pulseAge < 320;
    pulse.position.copy(hero.pos).setY(0.12);
    pulse.scale.setScalar(0.5 + (pulseAge / 320) * (1.2 + 0.5 * hero.heat));
    pulse.material.color.set(LEVEL_COLORS[hero.heat]);
    pulse.material.opacity = 0.9 * Math.max(0, 1 - pulseAge / 320);
    for (const { mesh, age } of sparks) { mesh.visible = age < 380; mesh.scale.setScalar(Math.max(0.01, 1 - age / 380)); }
    $('boss-hp').style.width = $('boss-lost').style.width = `${(100 * boss.hp) / boss.foe.hp}%`;
    $('hero-hp').style.width = `${(100 * hero.h.hp) / SLAYER.hp}%`;
    $('stamina').style.width = `${(100 * hero.h.stamina) / SLAYER.stamina}%`;
    const [title, hint] = describe();
    $('move').textContent = title;
    $('next').textContent = hint;
    $('move').style.color = `#${LEVEL_COLORS[hero.heat].toString(16).padStart(6, '0')}`;
    $('lives').textContent = '♥'.repeat(lives) + '♡'.repeat(LIVES - lives);
    for (const actor of Object.values(actors)) actor.place(size());
    long.scale.setScalar(size());
    for (const g of ghosts) g.visible = $('ghost').checked;
    const shown = $('zones').checked && attack ? discs() : [];
    zones.forEach((mesh, i) => {
      const d = shown[i];
      mesh.visible = Boolean(d);
      if (!d) return;
      mesh.position.set(d.x, 0.05, d.z);
      mesh.scale.setScalar(d.r);
      mesh.material.color.set(window(time) >= 0 ? 0xff3a1c : 0xff9a3c);
    });
    wave.visible = waveAge < 350;
    wave.scale.setScalar((wave.userData.r ?? 1) * (0.4 + waveAge / 450));
    wave.material.opacity = 0.8 * Math.max(0, 1 - waveAge / 350);
    dust.forEach((puff, i) => {
      const k = waveAge / 800;
      puff.visible = Boolean(wave.userData.dust) && k < 1;
      const r = wave.userData.dust * (0.6 + 0.4 * (1 - (1 - Math.min(1, k)) ** 2)) * (1 - 0.13 * ((i * 7) % 4) / 3);
      puff.position.set(wave.position.x + Math.cos(puff.userData.angle) * r, 0.25 + 0.8 * k, wave.position.z + Math.sin(puff.userData.angle) * r);
      const wide = (0.6 + 0.2 * ((i * 5) % 4)) * (0.7 + 0.6 * k); // s'étale en se dissipant
      puff.scale.set(wide, wide * 0.55, wide);
      puff.material.opacity = 0.45 * Math.max(0, 1 - k);
    });
    sound.listen({ x: hero.pos.x, z: hero.pos.z }, yaw);
    // La caméra se décale vers le monstre, mais jamais au point de perdre le chasseur.
    const view = Number($('view-width').value); // largeur de sol visible, en mètres
    const toBoss = boss.pos.clone().sub(hero.pos);
    if (flying()) toBoss.multiplyScalar(0.6); // en vol, il est déjà plus haut dans l'image
    focus.copy(toBoss).multiplyScalar(0.55).clampLength(0, view / 5).add(hero.pos).setY(2.2); // marge en haut quand il se dresse
    const half = (view / 3) * (canvas.width / canvas.height); // hauteur visible fixe : un écran large voit plus sur les côtés
    arrow.visible = toBoss.length() > Math.min(half, view * 0.6);
    arrow.rotation.y = Math.atan2(-toBoss.z, toBoss.x);
    arrow.position.copy(toBoss).setLength(3).add(hero.pos).setY(0.1);
    Object.assign(camera, { left: -half, right: half, top: view / 3, bottom: -view / 3 });
    camera.updateProjectionMatrix();
    moveSun(sun, focus);
    const tilt = THREE.MathUtils.degToRad(Number($('tilt').value));
    camera.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)).multiplyScalar(70).add(focus);
    camera.lookAt(focus);
    camera.updateMatrixWorld();
    if (shake > 0 && !paused) camera.position.y += Math.sin(shake / 18) * shake / 1200; // secousse à l'impact
    scene.background = new THREE.Color(flash > 0 ? 0x5a1a14 : 0x1b1714);
    pixels.render(scene, camera, $('outline').checked);
    const last = attack?.active.at(-1)?.[1] ?? 0;
    $('clock').textContent = attack ? `${Math.round(time)} ms · ${window(time) >= 0 ? 'ça touche' : time < last ? 'préparation' : 'récupération : frappe !'}` : '';
    $('time').value = String(attack ? Math.round((time / attack.total) * 1000) : 0);
    $('score').textContent = `Touché ${hits} · Bloqué ${blocks} · Évité ${dodges} · ${FEATS[hero.weapon.id]} ${feats}${flash > 0 ? ' · TOUCHÉ !' : ''}`;
  }

  // Chaque pixel du jeu couvre un nombre entier de pixels d'écran : ils restent tous carrés et égaux.
  const resize = () => {
    const [w, h] = [canvas.clientWidth * devicePixelRatio, canvas.clientHeight * devicePixelRatio];
    const zoom = Math.max(1, Math.round(h / ((Number($('res').value) * 2) / 3)));
    pixels.resize(Math.max(1, Math.round(w / zoom)), Math.max(1, Math.round(h / zoom)));
  };
  $('res').onchange = resize;
  addEventListener('resize', resize);
  resize();
  pick('epee');

  let last = performance.now();
  let rest = 0;
  let shown = 0;
  let since = last;
  const frame = (now: number) => {
    if (!stopped && !halted) {
      if (freeze > 0) freeze -= now - last;
      else rest += Math.min(100, now - last) * Number($('speed').value);
      for (; rest >= TICK; rest -= TICK) step(TICK);
    }
    last = now;
    shown++;
    if (now - since > 500) {
      $('fps').textContent = `${Math.round((shown * 1000) / (now - since))} images/s`;
      shown = 0;
      since = now;
    }
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  $('fight').textContent = 'Combattre';
  $('fight').disabled = $('train').disabled = false;

  // Pour les captures et les mesures automatiques.
  const attackNamed = (id: string) => boss.foe.attacks.find((a) => a.id === id)!;
  Object.assign(globalThis, { maquette3d: {
    step, keys, choose, pick, struck, sound,
    get hero() { return hero; },
    kill() { boss.hp = 1; },
    play(input: Partial<SlayerInput> | null) { script = input; },
    stop() { stopped = true; $('menu').hidden = true; },
    begin: (id: string) => begin(attackNamed(id)),
    show(id: string, ms: number) { begin(attackNamed(id)); time = ms; paused = true; },
    place(hx: number, hz: number, bx: number, bz: number, facing: number) { pushT = -1; hero.pos.set(hx, 0, hz); hero.reset(); boss.pos.set(bx, 0, bz); boss.facing = facing; },
    boss: () => boss.pos,
    parts() { boss.place(size()); boss.foe.model.scene.updateMatrixWorld(true); return boss.foe.parts(boss.foe.model.scene, size()); },
    state: () => ({ halted, hp: boss.hp, lives, over, active: attack?.active, total: attack?.total, hero: hero.h.hp, action: hero.h.action, attack: attack?.id, time, touched: [...touched], hits, dodges, blocks, feats, cooldown, phase: slayerPhase(hero.h), level }),
  } });
}

start().catch((e: unknown) => {
  $('fight').textContent = 'Indisponible';
  $('error').textContent = `La scène 3D n’a pas pu démarrer : ${e instanceof Error ? e.message : String(e)}`;
  console.error(e);
});
