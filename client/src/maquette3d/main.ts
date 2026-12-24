// Maquette 3D jetable : juger la profondeur, la lisibilité des attaques et la taille des monstres.
// Aucune règle de jeu définitive ici (les vraies iront dans shared/).
import * as THREE from 'three';
import { type Attack, type Foe, behemoth, vouivre } from './foes.ts';
import { ARENA, RUN, SPRINT, addDropShadow, addGhost, buildArena, createPixelRenderer, loadActors, moveSun } from './scene.ts';

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;
const TICK = 1000 / 60;
const HERO_RADIUS = 0.3;
const PUSH_MS = 450; // durée d'une poussée : le joueur ne contrôle plus son chevalier

/** Un monstre, ses animations et sa place dans l'arène. */
class Actor {
  readonly foe: Foe;
  readonly pos = new THREE.Vector3();
  facing = 0;
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<string, THREE.AnimationAction>();
  private current: THREE.AnimationAction | null = null;
  private readonly bodies: THREE.Mesh[] = [];
  private readonly shadows: THREE.Mesh[];

  constructor(foe: Foe) {
    this.foe = foe;
    this.mixer = new THREE.AnimationMixer(foe.model.scene);
    foe.model.scene.traverse((o) => { if (o instanceof THREE.Mesh) this.bodies.push(o); });
    this.shadows = addDropShadow(foe.model.scene);
    this.fly(false);
    for (const clip of foe.model.animations) this.actions.set(clip.name, this.mixer.clipAction(clip));
    for (const name of ['idle', 'walk', ...foe.attacks.flatMap((a) => a.clips)]) this.action(name);
  }

  private action(name: string): THREE.AnimationAction {
    const found = this.actions.get(name);
    if (!found) throw new Error(`animation absente : ${name}`);
    return found;
  }

  loop(name: string, speed: number, dt: number): void {
    const next = this.action(name);
    if (next !== this.current) {
      next.reset().setEffectiveWeight(1).play();
      if (this.current) next.crossFadeFrom(this.current, 0.2, false);
      this.current = next;
    }
    next.setEffectiveTimeScale(speed);
    this.mixer.update(dt);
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

  end(): void { this.mixer.stopAllAction(); }

  place(size: number): void {
    const root = this.foe.model.scene;
    root.position.copy(this.pos);
    root.rotation.y = this.facing;
    root.scale.setScalar(size);
  }
}

async function start(): Promise<void> {
  const canvas = $<HTMLCanvasElement>('view');
  const pixels = createPixelRenderer(canvas);
  const scene = new THREE.Scene();
  const sun = buildArena(scene);

  const models = await loadActors();
  const { knight, long } = models;
  const actors: Record<string, Actor> = { vouivre: new Actor(vouivre(models.vouivre)), behemoth: new Actor(behemoth(models.behemoth)) };
  scene.add(knight.scene, long, ...Object.values(actors).map((a) => a.foe.model.scene));
  long.position.set(34, 0, 4);
  const ghosts = addGhost(knight.scene);

  let boss = actors.vouivre;
  const hero = { pos: new THREE.Vector3(0, 0, 15), facing: Math.PI, rollT: -1, dir: new THREE.Vector3(0, 0, -1), pushT: -1, push: new THREE.Vector3() };
  const heroMixer = new THREE.AnimationMixer(knight.scene);
  const heroClip = (name: string) => {
    const clip = THREE.AnimationClip.findByName(knight.animations, name);
    if (!clip) throw new Error(`animation absente : ${name}`);
    return heroMixer.clipAction(clip);
  };
  const heroIdle = heroClip('Idle');
  const heroRun = heroClip('Running_A');
  const heroRoll = heroClip('Dodge_Forward');
  const heroPushed = heroClip('Hit_A');
  let heroAction: THREE.AnimationAction | null = null;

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
  let yaw = 0;
  // Le chevalier du modèle Blender mesure 0,72 fois celui affiché ici : 1,39 rend les mêmes proportions.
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
  // Flèche au sol autour du chevalier : où est le monstre quand il est hors de l'image.
  const arrow = flatDisc(new THREE.CircleGeometry(0.9, 3).rotateX(-Math.PI / 2).scale(1.7, 1, 0.75), 0xff9a3c, 0.9);

  const discs = () => {
    boss.place(size());
    boss.foe.model.scene.updateMatrixWorld(true);
    return attack ? attack.discs(boss.foe.model.scene, size()) : [];
  };
  const flying = () => Boolean(attack?.flight && time >= attack.flight.from && time < attack.flight.to);
  const window = (ms: number) => attack?.active.findIndex(([a, b]) => ms >= a && ms < b) ?? -1;

  function begin(next: Attack): void {
    attack = next;
    time = 0;
    paused = false;
    touched = new Set();
    boss.begin(next);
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
    $('name').textContent = `Face à ${boss.foe.name}`;
  }
  function choose(id: string): void {
    if (attack) finish();
    boss = actors[id];
    lastTwo = [];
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
    $('name').textContent = `Face à ${boss.foe.name}`;
  }
  $<HTMLSelectElement>('foe').onchange = () => { choose($('foe').value); $('foe').blur(); };
  $('pause').onclick = () => { paused = !paused; $('pause').blur(); };
  $('time').oninput = () => {
    if (!attack) begin(boss.foe.attacks[0]);
    paused = true;
    time = (Number($('time').value) / 1000) * attack!.total;
  };

  const keys = new Set<string>();
  addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space' && hero.rollT < 0 && hero.pushT < 0) hero.rollT = 0;
    if (e.code === 'KeyQ') yaw -= Math.PI / 4;
    if (e.code === 'KeyE') yaw += Math.PI / 4;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160);
  const focus = new THREE.Vector3();
  canvas.addEventListener('pointerdown', (e) => {
    const box = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const at = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (at) hero.pos.copy(at);
  });

  const delta = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  const turn = (from: number, to: number, max: number) => from + Math.max(-max, Math.min(max, delta(from, to)));
  const sprinting = () => keys.has('ShiftLeft') || keys.has('ShiftRight');

  /** Un pas de 1/60 s au plus : à 500°/s, la queue sauterait par-dessus le chevalier avec des pas plus longs. */
  function step(ms: number): void {
    const dt = ms / 1000;
    // Chevalier : déplacement relatif à la caméra.
    const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
    const move = new THREE.Vector3(x, 0, z).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    if (hero.pushT >= 0) {
      hero.pos.addScaledVector(hero.push, (2 / PUSH_MS) * (1 - hero.pushT / PUSH_MS) * ms); // part vite, puis freine
      hero.pushT += ms;
      if (hero.pushT >= PUSH_MS) hero.pushT = -1;
    } else if (hero.rollT >= 0) {
      hero.rollT += ms;
      hero.pos.addScaledVector(hero.dir, 11 * dt);
      if (hero.rollT > 500) hero.rollT = -1;
    } else if (move.lengthSq()) {
      hero.pos.addScaledVector(move, (sprinting() ? SPRINT : RUN) * dt);
      hero.dir.copy(move);
      hero.facing = turn(hero.facing, Math.atan2(move.x, move.z), 14 * dt);
    }
    hero.pos.clampLength(0, ARENA - 0.8);
    const toHero = hero.pos.clone().sub(boss.pos).setY(0);
    const distance = toHero.length();
    const want = Math.atan2(toHero.x, toHero.z);
    const body = 1.7 * size();
    if (distance < body && !flying()) hero.pos.addScaledVector(toHero.clone().normalize(), body - distance);

    if (attack) {
      if (attack.aims(time)) {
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
      const walking = distance > boss.foe.stopAt;
      // Provisoire : loin de sa cible, il accélère (sinon il ne la rattrape jamais dans une si grande arène).
      const stride = boss.foe.walkSpeed * size();
      const pace = Math.min(6.5, Math.max(stride, (distance - 8) / 2));
      if (walking) boss.pos.addScaledVector(toHero.normalize(), pace * dt);
      const out = boss.pos.length() - (ARENA - 6); // un piqué le long du mur peut finir trop près : il s'en écarte sans sauter
      if (out > 0) boss.pos.setLength(boss.pos.length() - Math.min(out, 7 * dt));
      boss.loop(walking ? 'walk' : 'idle', walking ? pace / stride : 1, dt);
      cooldown -= ms;
      if ($('auto').checked && cooldown <= 0) {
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

    const next = hero.pushT >= 0 ? heroPushed : hero.rollT >= 0 ? heroRoll : move.lengthSq() ? heroRun : heroIdle;
    if (next !== heroAction) {
      next.reset().play();
      if (heroAction) next.crossFadeFrom(heroAction, 0.15, false);
      heroAction = next;
    }
    heroRun.timeScale = sprinting() ? SPRINT / RUN : 1;
    heroRoll.timeScale = heroRoll.getClip().duration / 0.5;
    heroMixer.update(dt);

    if (attack && !paused) {
      const pass = window(time);
      const safe = hero.rollT >= 40 && hero.rollT <= 290; // invulnérable au début de la roulade
      if (pass >= 0 && !safe && !touched.has(pass) && discs().some((d) => Math.hypot(hero.pos.x - d.x, hero.pos.z - d.z) < d.r + HERO_RADIUS)) {
        touched.add(pass);
        flash = 300;
        hits++;
        if (attack.push) {
          hero.push.copy(hero.pos).sub(boss.pos).setY(0).setLength(attack.push);
          hero.facing = Math.atan2(-hero.push.x, -hero.push.z); // il recule face au monstre
          hero.pushT = 0;
          hero.rollT = -1;
        }
      }
      const before = time;
      time += ms;
      if (attack.shakes.some((t) => before < t && time >= t)) {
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
  }

  function draw(): void {
    for (const actor of Object.values(actors)) actor.fly(actor === boss && flying());
    knight.scene.position.copy(hero.pos);
    knight.scene.rotation.y = hero.facing;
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
    // La caméra se décale vers le monstre, mais jamais au point de perdre le chevalier.
    const view = Number($('view-width').value); // largeur de sol visible, en mètres
    const toBoss = boss.pos.clone().sub(hero.pos);
    if (flying()) toBoss.multiplyScalar(0.6); // en vol, il est déjà plus haut dans l'image
    focus.copy(toBoss).multiplyScalar(0.55).clampLength(0, view / 5).add(hero.pos).setY(2.2); // marge en haut quand il se dresse
    arrow.visible = toBoss.length() > view * 0.5;
    arrow.rotation.y = Math.atan2(-toBoss.z, toBoss.x);
    arrow.position.copy(toBoss).setLength(3).add(hero.pos).setY(0.1);
    Object.assign(camera, { left: -view / 2, right: view / 2, top: view / 3, bottom: -view / 3 });
    camera.updateProjectionMatrix();
    moveSun(sun, focus);
    const tilt = THREE.MathUtils.degToRad(Number($('tilt').value));
    camera.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)).multiplyScalar(70).add(focus);
    camera.lookAt(focus);
    if (shake > 0 && !paused) camera.position.y += Math.sin(shake / 18) * shake / 1200; // secousse à l'impact
    scene.background = new THREE.Color(flash > 0 ? 0x5a1a14 : 0x1b1714);
    pixels.render(scene, camera, $('outline').checked);
    const last = attack?.active.at(-1)?.[1] ?? 0;
    $('clock').textContent = attack ? `${Math.round(time)} ms · ${window(time) >= 0 ? 'ça touche' : time < last ? 'préparation' : 'récupération : frappe !'}` : '';
    $('time').value = String(attack ? Math.round((time / attack.total) * 1000) : 0);
    $('score').textContent = `Touché ${hits} · Évité ${dodges}${flash > 0 ? ' · TOUCHÉ !' : ''}`;
  }

  const resize = () => pixels.resize(Number($('res').value));
  $('res').onchange = resize;
  resize();
  choose('vouivre');

  let last = performance.now();
  let rest = 0;
  let stopped = false; // les mesures automatiques avancent le temps elles-mêmes
  const frame = (now: number) => {
    if (!stopped) {
      rest += Math.min(100, now - last) * Number($('speed').value);
      for (; rest >= TICK; rest -= TICK) step(TICK);
    }
    last = now;
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Pour les captures et les mesures automatiques.
  const attackNamed = (id: string) => boss.foe.attacks.find((a) => a.id === id)!;
  Object.assign(globalThis, { maquette3d: {
    step, keys, hero, choose,
    stop() { stopped = true; },
    begin: (id: string) => begin(attackNamed(id)),
    show(id: string, ms: number) { begin(attackNamed(id)); time = ms; paused = true; },
    place(hx: number, hz: number, bx: number, bz: number, facing: number) { hero.pushT = -1; hero.pos.set(hx, 0, hz); boss.pos.set(bx, 0, bz); boss.facing = facing; },
    boss: () => boss.pos,
    state: () => ({ attack: attack?.id, time, touched: [...touched], hits, dodges }),
  } });
}

start().catch((e: unknown) => {
  $('error').textContent = `La scène 3D n’a pas pu démarrer : ${e instanceof Error ? e.message : String(e)}`;
  console.error(e);
});
