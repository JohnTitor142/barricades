// Maquette 3D jetable : juger la profondeur, la lisibilité des attaques et la taille du monstre.
// Aucune règle de jeu définitive ici (les vraies iront dans shared/).
import * as THREE from 'three';
import { ARENA, RUN, SPRINT, addGhost, buildArena, createPixelRenderer, loadActors, loadStatues, moveSun } from './scene.ts';

const $ = <T extends HTMLElement = HTMLInputElement>(id: string) => document.getElementById(id) as T;

// Les temps (ms) viennent de l'animation « slam » écrite dans tools/blender/behemoth.py.
const SLAM = { windup: 1150, fall: 200, recovery: 1650 };
const IMPACT = SLAM.windup + SLAM.fall;
const TOTAL = IMPACT + SLAM.recovery - SLAM.fall;
const LOCK = 900; // il cesse de te suivre ici, 450 ms avant l'impact
const ZONE = { forward: 2.9, radius: 2.3 }; // en unités du modèle : là où tombent les poings, plus l'onde de choc

async function start(): Promise<void> {
  const canvas = $<HTMLCanvasElement>('view');
  const pixels = createPixelRenderer(canvas);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1b1714);
  const sun = buildArena(scene);

  const [{ knight, monster }, statues] = await Promise.all([loadActors(), loadStatues()]);
  scene.add(knight.scene, monster.scene, ...statues);
  statues[0].position.set(-34, 0, 4);
  statues[1].position.set(34, 0, 4);
  const ghosts = addGhost(knight.scene);

  const boss = { pos: new THREE.Vector3(0, 0, -5), facing: 0 };
  const hero = { pos: new THREE.Vector3(0, 0, 9), facing: Math.PI, rollT: -1, dir: new THREE.Vector3(0, 0, -1) };
  const bossMixer = new THREE.AnimationMixer(monster.scene);
  const heroMixer = new THREE.AnimationMixer(knight.scene);
  const loop = (mixer: THREE.AnimationMixer, clips: THREE.AnimationClip[], name: string) => {
    const clip = THREE.AnimationClip.findByName(clips, name);
    if (!clip) throw new Error(`animation absente : ${name}`);
    return mixer.clipAction(clip);
  };
  const bossIdle = loop(bossMixer, monster.animations, 'idle');
  const bossWalk = loop(bossMixer, monster.animations, 'walk');
  const bossSlam = loop(bossMixer, monster.animations, 'slam');
  const heroIdle = loop(heroMixer, knight.animations, 'Idle');
  const heroRun = loop(heroMixer, knight.animations, 'Running_A');
  const heroRoll = loop(heroMixer, knight.animations, 'Dodge_Forward');
  let bossAction: THREE.AnimationAction | null = null;
  let heroAction: THREE.AnimationAction | null = null;
  const swap = (current: THREE.AnimationAction | null, next: THREE.AnimationAction) => {
    if (current === next) return next;
    next.reset().play();
    if (current) next.crossFadeFrom(current, 0.15, false);
    return next;
  };

  let attacking = false;
  let time = 0;
  let paused = false;
  let wasHit = false;
  let hits = 0;
  let dodges = 0;
  let cooldown = 1500;
  let flash = 0;
  let shake = 0;
  let yaw = 0;
  // Le chevalier du modèle Blender mesure 0,72 fois celui affiché ici : 1,39 rend les mêmes proportions.
  const size = () => (Number($('size').value) / 32) * 1.39;

  const flatDisc = (geometry: THREE.BufferGeometry, color: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }));
    mesh.renderOrder = 0.5;
    scene.add(mesh);
    return mesh;
  };
  const zone = flatDisc(new THREE.CircleGeometry(ZONE.radius, 40).rotateX(-Math.PI / 2), 0xff9a3c);
  const wave = flatDisc(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), 0xe8d6b0); // poussière de l'impact
  // Flèche au sol autour du chevalier : où est le monstre quand il est hors de l'image.
  const arrow = flatDisc(new THREE.CircleGeometry(0.9, 3).rotateX(-Math.PI / 2).scale(1.7, 1, 0.75), 0xff9a3c);
  arrow.material.opacity = 0.9;
  const zoneCentre = () => new THREE.Vector3(Math.sin(boss.facing), 0, Math.cos(boss.facing)).multiplyScalar(ZONE.forward * size()).add(boss.pos);

  function begin(): void {
    attacking = true;
    time = 0;
    paused = false;
    wasHit = false;
    bossAction = null;
    bossMixer.stopAllAction();
    bossSlam.reset().play();
    $('phases').innerHTML = ([['#c98a2b', SLAM.windup], ['#d4402f', SLAM.fall], ['#4d7896', TOTAL - IMPACT]] as const)
      .map(([color, ms]) => `<i style="background:${color};flex:${ms}"></i>`).join('');
    $('name').textContent = 'Écrasement des deux poings';
  }
  function finish(): void {
    attacking = false;
    bossMixer.stopAllAction();
    cooldown = 1500;
    $('name').textContent = 'Le Béhémoth approche';
  }
  $('slam').onclick = () => { begin(); $('slam').blur(); };
  $('pause').onclick = () => { paused = !paused; $('pause').blur(); };
  $('time').oninput = () => {
    if (!attacking) begin();
    paused = true;
    time = (Number($('time').value) / 1000) * TOTAL;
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

  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 160);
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

  const sprinting = () => keys.has('ShiftLeft') || keys.has('ShiftRight');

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
      hero.pos.addScaledVector(move, (sprinting() ? SPRINT : RUN) * dt);
      hero.dir.copy(move);
      hero.facing = turn(hero.facing, Math.atan2(move.x, move.z), 14 * dt);
    }
    hero.pos.clampLength(0, ARENA - 0.8);
    const toHero = hero.pos.clone().sub(boss.pos).setY(0);
    const distance = toHero.length();
    const body = 1.7 * size();
    if (distance < body) hero.pos.addScaledVector(toHero.clone().normalize(), body - distance);

    let walking = false;
    if (attacking) {
      if (time < LOCK) boss.facing = turn(boss.facing, Math.atan2(toHero.x, toHero.z), 2.2 * dt);
      bossSlam.time = Math.min(time / 1000, bossSlam.getClip().duration - 1e-4);
      bossMixer.update(0);
    } else {
      boss.facing = turn(boss.facing, Math.atan2(toHero.x, toHero.z), 1.6 * dt);
      walking = distance > 4 * size();
      // Provisoire : loin de sa cible, il accélère (sinon il ne la rattrape jamais dans une si grande arène).
      const pace = Math.min(6, Math.max(2.2, (distance - 8) / 2));
      bossWalk.timeScale = Math.sqrt(pace / 2.2);
      if (walking) boss.pos.addScaledVector(toHero.normalize(), pace * dt);
      boss.pos.clampLength(0, ARENA - 6);
      bossAction = swap(bossAction, walking ? bossWalk : bossIdle);
      bossMixer.update(dt);
      cooldown -= ms;
      if ($('auto').checked && cooldown <= 0 && distance < 6 * size()) begin();
    }

    heroAction = swap(heroAction, hero.rollT >= 0 ? heroRoll : move.lengthSq() ? heroRun : heroIdle);
    heroRun.timeScale = sprinting() ? SPRINT / RUN : 1;
    heroRoll.timeScale = heroRoll.getClip().duration / 0.5;
    heroMixer.update(dt);

    if (attacking && !paused) {
      const before = time;
      time += ms;
      if (before < IMPACT && time >= IMPACT) {
        shake = 350;
        const safe = hero.rollT >= 40 && hero.rollT <= 290; // invulnérable au début de la roulade
        if (!safe && hero.pos.distanceTo(zoneCentre()) < ZONE.radius * size() + 0.3) {
          wasHit = true;
          flash = 300;
          hits++;
        }
      }
      if (time >= TOTAL) {
        if (!wasHit) dodges++;
        finish();
      }
    }
    shake = Math.max(0, shake - ms);
    flash = Math.max(0, flash - ms);
  }

  function draw(): void {
    knight.scene.position.copy(hero.pos);
    knight.scene.rotation.y = hero.facing;
    monster.scene.position.copy(boss.pos);
    monster.scene.rotation.y = boss.facing;
    monster.scene.scale.setScalar(size());
    for (const s of statues) s.scale.setScalar(size());
    for (const g of ghosts) g.visible = $('ghost').checked;
    zone.visible = attacking && $('zones').checked;
    zone.position.copy(zoneCentre()).setY(0.05);
    zone.scale.setScalar(size());
    const since = time - IMPACT;
    wave.visible = attacking && since >= 0 && since < 350;
    if (wave.visible) {
      wave.position.copy(zoneCentre()).setY(0.1);
      wave.scale.setScalar(ZONE.radius * size() * (0.35 + since / 500));
      wave.material.opacity = 0.8 * (1 - since / 350);
    }
    // La caméra se décale vers le monstre, mais jamais au point de perdre le chevalier.
    const view = Number($('view-width').value); // largeur de sol visible, en mètres
    const toBoss = boss.pos.clone().sub(hero.pos);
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
    $('clock').textContent = attacking ? `${Math.round(time)} ms · ${time < SLAM.windup ? 'préparation' : time < IMPACT ? 'frappe' : 'récupération (il est coincé)'}` : '';
    $('time').value = String(attacking ? Math.round((time / TOTAL) * 1000) : 0);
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
    show(ms: number) { begin(); time = ms; paused = true; },
    step, keys, hero, // chronométrer une traversée sans attendre 20 vraies secondes
    place(hx: number, hz: number, bx: number, bz: number, facing: number) { hero.pos.set(hx, 0, hz); boss.pos.set(bx, 0, bz); boss.facing = facing; },
  };
}

start().catch((e: unknown) => {
  $('error').textContent = `La scène 3D n’a pas pu démarrer : ${e instanceof Error ? e.message : String(e)}`;
  console.error(e);
});
