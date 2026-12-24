// Maquette 3D jetable : juger la profondeur, la lisibilité des attaques et la taille du monstre.
// Aucune règle de jeu définitive ici (les vraies iront dans shared/).
import * as THREE from 'three';
import { ARENA, addGhost, buildArena, createPixelRenderer, loadActors } from './scene.ts';
import { WINDUPS, createPoser } from './windups.ts';

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;

type Shape = { half: number; circle?: boolean };
type Attack = { id: string; name: string; clip: string; windup: number; strike: number; recovery: number; leap?: boolean; shape: Shape; tell: string };
const ATTACKS: Attack[] = [
  { id: 'chop', name: 'Coup de hache', clip: '2H_Melee_Attack_Chop', windup: 1000, strike: 180, recovery: 900, shape: { half: 25 }, tell: 'La hache monte au-dessus de la tête : sors de la ligne, sur le côté.' },
  { id: 'slice', name: 'Balayage', clip: '2H_Melee_Attack_Slice', windup: 900, strike: 220, recovery: 800, shape: { half: 85 }, tell: 'La hache part sur le côté, le torse tourne : recule ou passe dans son dos.' },
  { id: 'spin', name: 'Tourbillon', clip: '2H_Melee_Attack_Spin', windup: 1100, strike: 450, recovery: 1100, shape: { half: 180 }, tell: 'Tout le corps se ramasse : éloigne-toi, aucun angle n’est sûr.' },
  { id: 'leap', name: 'Saut écrasant', clip: '1H_Melee_Attack_Jump_Chop', windup: 1100, strike: 250, recovery: 1200, leap: true, shape: { half: 180, circle: true }, tell: 'Il fléchit les jambes puis décolle : quitte le point de chute.' },
];

async function start(): Promise<void> {
  const canvas = $<HTMLCanvasElement>('view');
  const pixels = createPixelRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b1714);
  buildArena(scene);

  const { knight, skeleton, tip } = await loadActors();
  scene.add(knight.scene, skeleton.scene);
  const ghosts = addGhost(knight.scene);

  const poser = createPoser(skeleton.scene);
  let strength = 0; // force de la préparation ajoutée, de 0 à 1
  let squash = 0;
  const boss = { pos: new THREE.Vector3(0, 0, -3), facing: 0, from: new THREE.Vector3(), to: new THREE.Vector3() };
  const hero = { pos: new THREE.Vector3(0, 0, 9), facing: Math.PI, rollT: -1, dir: new THREE.Vector3(0, 0, -1) };
  const bossMixer = new THREE.AnimationMixer(skeleton.scene);
  const heroMixer = new THREE.AnimationMixer(knight.scene);
  const find = (clips: THREE.AnimationClip[], name: string) => {
    const clip = THREE.AnimationClip.findByName(clips, name);
    if (!clip) throw new Error(`animation absente : ${name}`);
    return clip;
  };

  // Pour chaque attaque : l'instant où le bout de la hache va le plus vite (= la frappe) et la portée.
  const measures = new Map(ATTACKS.map((attack) => {
    const clip = find(skeleton.animations, attack.clip);
    const action = bossMixer.clipAction(clip).play();
    const N = 90;
    const points: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      action.time = Math.min(clip.duration - 1e-4, (i / N) * clip.duration);
      bossMixer.update(0);
      skeleton.scene.updateMatrixWorld(true);
      points.push(tip.getWorldPosition(new THREE.Vector3()));
    }
    action.stop();
    const speed = points.map((p, i) => (i ? p.distanceTo(points[i - 1]!) : 0));
    const peak = speed.indexOf(Math.max(...speed));
    let a = peak;
    let b = peak;
    while (a > 1 && speed[a - 1]! > speed[peak]! * 0.4) a--;
    while (b < N && speed[b + 1]! > speed[peak]! * 0.4) b++;
    const reach = Math.max(...points.slice(a - 1, b + 1).map((p) => Math.hypot(p.x, p.z)));
    return [attack.id, { clip, from: ((a - 1) / N) * clip.duration, to: (b / N) * clip.duration, reach }];
  }));

  const loop = (mixer: THREE.AnimationMixer, clips: THREE.AnimationClip[], name: string) => mixer.clipAction(find(clips, name));
  const bossIdle = loop(bossMixer, skeleton.animations, 'Idle_Combat');
  const bossWalk = loop(bossMixer, skeleton.animations, 'Walking_D_Skeletons');
  const heroIdle = loop(heroMixer, knight.animations, 'Idle');
  const heroRun = loop(heroMixer, knight.animations, 'Running_A');
  const heroRoll = loop(heroMixer, knight.animations, 'Dodge_Forward');
  let bossAction: THREE.AnimationAction | null = null;
  let heroAction: THREE.AnimationAction | null = null;
  const swap = (current: THREE.AnimationAction | null, next: THREE.AnimationAction) => {
    if (current === next) return next;
    next.reset().play();
    if (current) next.crossFadeFrom(current, 0.12, false);
    return next;
  };

  let attack: Attack | null = null;
  let time = 0;
  let paused = false;
  let hidden = false;
  let wasHit = false;
  let hits = 0;
  let dodges = 0;
  let cooldown = 1500;
  let flash = 0;
  let yaw = 0;
  const total = (a: Attack) => a.windup + a.strike + a.recovery;
  const size = () => Number($('size').value) / 10;

  const zone = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.3, depthWrite: false }));
  zone.renderOrder = 0.5;
  scene.add(zone);

  function begin(next: Attack, unnamed = false): void {
    attack = next;
    time = 0;
    paused = false;
    hidden = unnamed;
    wasHit = false;
    boss.from.copy(boss.pos);
    boss.to.copy(boss.pos);
    const reach = measures.get(next.id)!.reach * size();
    const half = THREE.MathUtils.degToRad(next.shape.half);
    zone.geometry.dispose();
    // CircleGeometry part de l'axe +X ; après rotation à plat, -90° pointe vers l'avant (+Z).
    zone.geometry = new THREE.CircleGeometry(next.shape.circle ? reach * 0.85 : reach, 40, -Math.PI / 2 - half, half * 2).rotateX(-Math.PI / 2);
    $('phases').innerHTML = ([['#c98a2b', next.windup], ['#d4402f', next.strike], ['#4d7896', next.recovery]] as const)
      .map(([color, ms]) => `<i style="background:${color};flex:${ms}"></i>`).join('');
    label();
  }
  function label(): void {
    $('name').textContent = !attack ? 'Approche du monstre' : hidden ? '???' : attack.name;
    $('tell').textContent = !attack ? 'Lance une attaque, ou passe derrière lui.' : hidden ? 'Devine avant la frappe.' : attack.tell;
  }

  for (const a of ATTACKS) {
    const button = document.createElement('button');
    button.textContent = a.name;
    button.onclick = () => { begin(a); button.blur(); };
    $('attacks').append(button);
  }
  const pickRandom = () => ATTACKS[Math.floor(Math.random() * ATTACKS.length)]!;
  $('random').onclick = () => { begin(pickRandom(), true); $('random').blur(); };
  $('answer').onclick = () => { hidden = false; label(); };
  $('pause').onclick = () => { paused = !paused; $('pause').blur(); };
  $('time').oninput = () => {
    if (!attack) return;
    paused = true;
    time = (Number($('time').value) / 1000) * total(attack);
  };

  const keys = new Set<string>();
  addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    keys.add(e.code);
    if (e.repeat) return;
    if (e.code === 'Space' && hero.rollT < 0) hero.rollT = 0;
    if (e.code === 'KeyQ') yaw -= Math.PI / 4;
    if (e.code === 'KeyE') yaw += Math.PI / 4;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  const view = 30; // largeur de sol visible, en mètres
  const camera = new THREE.OrthographicCamera(-view / 2, view / 2, view / 3, -view / 3, 1, 120);
  const focus = new THREE.Vector3();
  canvas.addEventListener('pointerdown', (e) => {
    const box = canvas.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const at = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    if (at) hero.pos.copy(at);
  });

  const turn = (from: number, to: number, max: number) => {
    const delta = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return from + Math.max(-max, Math.min(max, delta));
  };

  function step(ms: number): void {
    const dt = ms / 1000;
    // Chevalier : déplacement relatif à la caméra.
    const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
    const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
    const move = new THREE.Vector3(x, 0, z).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    if (hero.rollT >= 0) {
      hero.rollT += ms;
      hero.pos.addScaledVector(hero.dir, 11 * dt);
      if (hero.rollT > 500) hero.rollT = -1;
    } else if (move.lengthSq()) {
      hero.pos.addScaledVector(move, 6.5 * dt);
      hero.dir.copy(move);
      hero.facing = turn(hero.facing, Math.atan2(move.x, move.z), 14 * dt);
    }
    hero.pos.clampLength(0, ARENA - 0.8);
    const toHero = hero.pos.clone().sub(boss.pos).setY(0);
    const distance = toHero.length();
    const body = 0.55 * size();
    if (distance < body && !(attack?.leap && time > attack.windup * 0.6 && time < attack.windup)) {
      hero.pos.addScaledVector(toHero.normalize(), body - distance);
    }

    let walking = false;
    if (attack) {
      // Il cesse de te suivre 250 ms avant de frapper (plus tôt pour le saut, qui doit décoller).
      const lock = attack.leap ? attack.windup * 0.6 : attack.windup - 250;
      if (time < lock) boss.facing = turn(boss.facing, Math.atan2(toHero.x, toHero.z), 3.5 * dt);
      if (attack.leap) {
        if (time < lock) { boss.from.copy(boss.pos); boss.to.copy(hero.pos); }
        const k = THREE.MathUtils.clamp((time - lock) / (attack.windup + attack.strike * 0.5 - lock), 0, 1);
        boss.pos.lerpVectors(boss.from, boss.to, k);
      }
    } else {
      boss.facing = turn(boss.facing, Math.atan2(toHero.x, toHero.z), 2 * dt);
      walking = distance > 2.4 * size();
      if (walking) boss.pos.addScaledVector(toHero.normalize(), 2.4 * dt);
      cooldown -= ms;
      if ($('auto').checked && cooldown <= 0) begin(pickRandom(), true);
    }

    if (attack) {
      bossIdle.stop();
      bossWalk.stop();
      const m = measures.get(attack.id)!;
      const action = bossMixer.clipAction(m.clip);
      if (bossAction !== action) { bossMixer.stopAllAction(); bossAction = action.reset().play(); }
      const u = time / attack.windup;
      // Le saut reste accroupi la première moitié de la préparation avant de décoller.
      const rise = attack.leap ? THREE.MathUtils.clamp((u - 0.45) / 0.55, 0, 1) : u;
      // La préparation ralentit en fin de course (l'arme « marque un temps »), la frappe est sèche.
      action.time = u < 1 ? m.from * (1 - (1 - rise) ** 2)
        : time < attack.windup + attack.strike ? THREE.MathUtils.lerp(m.from, m.to, (time - attack.windup) / attack.strike)
        : THREE.MathUtils.lerp(m.to, m.clip.duration - 1e-4, Math.min(1, (time - attack.windup - attack.strike) / attack.recovery));
      const boost = $('boost').checked;
      const release = attack.leap ? (time - attack.windup * 0.45) / 150 : (time - attack.windup) / 100;
      const built = THREE.MathUtils.smoothstep(u, 0, attack.leap ? 0.3 : 0.6);
      strength = boost ? built * THREE.MathUtils.clamp(1 - release, 0, 1) : 0;
      squash = WINDUPS[attack.id]!.squash * strength;
      poser.restore();
      bossMixer.update(0);
      poser.apply(WINDUPS[attack.id]!, strength);
      const striking = time >= attack.windup && time < attack.windup + attack.strike;
      if (striking && !wasHit && !paused) {
        const reach = m.reach * size() * (attack.shape.circle ? 0.85 : 1);
        const d = hero.pos.clone().sub(boss.pos).setY(0);
        const off = Math.abs(Math.atan2(Math.sin(Math.atan2(d.x, d.z) - boss.facing), Math.cos(Math.atan2(d.x, d.z) - boss.facing)));
        const safe = hero.rollT >= 40 && hero.rollT <= 290; // invulnérable au début de la roulade
        if (!safe && d.length() < reach + 0.4 && off <= THREE.MathUtils.degToRad(attack.shape.half)) {
          wasHit = true;
          flash = 300;
          hits++;
        }
      }
    } else {
      poser.restore();
      squash = 0;
      bossAction = swap(bossAction, walking ? bossWalk : bossIdle);
      bossMixer.update(dt);
    }

    heroAction = swap(heroAction, hero.rollT >= 0 ? heroRoll : move.lengthSq() ? heroRun : heroIdle);
    heroRoll.timeScale = heroRoll.getClip().duration / 0.5;
    heroMixer.update(dt);

    if (attack && !paused) {
      time += ms;
      if (time >= total(attack)) {
        if (!wasHit) dodges++;
        attack = null;
        bossAction = null;
        bossMixer.stopAllAction();
        cooldown = 1200;
        hidden = false;
        label();
      }
    }
    flash = Math.max(0, flash - ms);
  }

  function draw(): void {
    knight.scene.position.copy(hero.pos);
    knight.scene.rotation.y = hero.facing;
    skeleton.scene.position.copy(boss.pos);
    skeleton.scene.rotation.y = boss.facing;
    skeleton.scene.scale.set(size() * (1 + squash * 0.4), size() * (1 - squash), size() * (1 + squash * 0.4));
    for (const g of ghosts) g.visible = $('ghost').checked;
    zone.visible = !!attack && $('zones').checked;
    zone.position.copy(attack?.leap ? boss.to : boss.pos).setY(0.05);
    zone.rotation.y = boss.facing;
    focus.copy(hero.pos).lerp(boss.pos, 0.55);
    const tilt = THREE.MathUtils.degToRad(Number($('tilt').value));
    camera.position.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)).multiplyScalar(50).add(focus);
    camera.lookAt(focus);
    scene.background = new THREE.Color(flash > 0 ? 0x5a1a14 : 0x1b1714);
    pixels.render(scene, camera, $('outline').checked);
    $('clock').textContent = attack ? `${Math.round(time)} ms · ${time < attack.windup ? 'préparation' : time < attack.windup + attack.strike ? 'frappe' : 'récupération'}` : '';
    $('time').value = String(attack ? Math.round((time / total(attack)) * 1000) : 0);
    $('score').textContent = `Touché ${hits} · Évité ${dodges}${flash > 0 ? ' · TOUCHÉ !' : ''}`;
  }

  const resize = () => pixels.resize(Number($('res').value));
  $('res').onchange = resize;
  resize();

  let last = performance.now();
  const frame = (now: number) => {
    step(Math.min(50, now - last) * Number($('speed').value));
    last = now;
    draw();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);

  // Pour les captures automatiques.
  (window as { maquette3d?: unknown }).maquette3d = {
    show(id: string, ms: number) { begin(ATTACKS.find((a) => a.id === id)!); time = ms; paused = true; },
    place(hx: number, hz: number, bx: number, bz: number, facing: number) { hero.pos.set(hx, 0, hz); boss.pos.set(bx, 0, bz); boss.facing = facing; },
    measures: () => [...measures].map(([id, m]) => ({ id, duration: m.clip.duration, from: m.from, to: m.to, reach: m.reach })),
  };
}

start().catch((e: unknown) => {
  $('error').textContent = `La scène 3D n’a pas pu démarrer : ${e instanceof Error ? e.message : String(e)}`;
  console.error(e);
});
