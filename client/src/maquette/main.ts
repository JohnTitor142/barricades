// Maquette de lisibilité : regarder un grand monstre préparer ses attaques, sans règles de combat.
import { ATTACKS, type Attack, type AttackId, REST, type Zone, build, duration, mix, poseAt } from './colossus.ts';
import { type Ball, DOWN, type V, createRaster, limb } from './raster.ts';

const W = 600;
const H = 400;
const canvas = document.getElementById('view') as HTMLCanvasElement;
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d')!;
const raster = createRaster(W, H);
const OX = W / 2;
const OY = H / 2 + 24;

// Fond : dalles de pierre, tirées une fois (graine fixe).
const back = ctx.createImageData(W, H);
let seed = 7;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const slabs = Array.from({ length: 400 }, () => rand());
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const row = Math.floor(y / 25);
  const col = Math.floor((x + (row % 2) * 16) / 32);
  const gap = y % 25 === 0 || (x + (row % 2) * 16) % 32 === 0;
  const k = gap ? -9 : slabs[(row * 17 + col) % 400] * 10 + (rand() < 0.05 ? 8 : 0);
  back.data.set([48 + k, 42 + k, 40 + k, 255], (y * W + x) * 4);
}

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const hero = { x: 170, y: 40 };
const boss = { x: -80, y: 0, facing: 0 };
let attack: Attack | null = null;
let ms = 0;
let hidden = false;
let paused = false;
let dragging = false;
let last = performance.now();
let clock = 0;
let recover = { from: REST, k: 1 };
const dust: { x: number; y: number; vx: number; vy: number; age: number }[] = [];

function start(id: AttackId, secret = false): void {
  // Le monstre revient d'abord à portée, face au chevalier.
  boss.x = -80;
  boss.y = 0;
  boss.facing = Math.atan2(hero.y - boss.y, hero.x - boss.x);
  attack = ATTACKS[id];
  ms = 0;
  hidden = secret;
  paused = false;
  el('name').textContent = secret ? '? ? ?' : attack.name;
  el('tell').textContent = secret ? 'Devine avant la frappe, puis clique « Réponse ».' : attack.tell;
}

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-attack]')) {
  button.onclick = () => start(button.dataset.attack as AttackId);
}
el('random').onclick = () => { const ids = Object.keys(ATTACKS) as AttackId[]; start(ids[Math.floor(Math.random() * ids.length)], true); };
el('answer').onclick = () => { if (!attack) return; hidden = false; el('name').textContent = attack.name; el('tell').textContent = attack.tell; };
el('pause').onclick = () => { paused = !paused; };
el<HTMLInputElement>('time').oninput = (e) => {
  if (!attack) return;
  paused = true;
  ms = (Number((e.target as HTMLInputElement).value) / 1000) * duration(attack);
};

const point = (e: PointerEvent) => {
  const r = canvas.getBoundingClientRect();
  hero.x = Math.max(-285, Math.min(285, ((e.clientX - r.left) / r.width) * W - OX));
  hero.y = Math.max(-190, Math.min(190, (((e.clientY - r.top) / r.height) * H - OY) / DOWN));
};
canvas.onpointerdown = (e) => { dragging = true; canvas.setPointerCapture(e.pointerId); point(e); };
canvas.onpointermove = (e) => { if (dragging) point(e); };
canvas.onpointerup = () => { dragging = false; };

function knight(x: number, y: number): Ball[] {
  const b: Ball[] = [];
  const to = Math.atan2(boss.y - y, boss.x - x);
  const c = Math.cos(to);
  const s = Math.sin(to);
  const at = (f: number, side: number, z: number): V => [x + f * c - side * s, y + f * s + side * c, z];
  for (const k of [-1, 1]) limb(b, at(0, k * 3, 9), at(0, k * 4, 1.5), 2.6, 2.2, 3);
  limb(b, at(0, 0, 10), at(0.5, 0, 18), 4.6, 5.2, 5);
  b.push({ p: at(0, 0, 26), r: 4.6, m: 6 });
  limb(b, at(2, 7, 16), at(9, 8, 16), 1.8, 1.6, 5);
  limb(b, at(10, 8, 17), at(24, 9, 26), 1.7, 0.9, 6);
  b.push({ p: at(4, -7, 15), r: 5, m: 6 });
  return b;
}

function drawZone(zone: Zone, live: boolean): void {
  ctx.save();
  ctx.translate(OX + boss.x, OY + boss.y * DOWN);
  ctx.scale(1, DOWN);
  ctx.rotate(boss.facing);
  ctx.beginPath();
  if (zone.kind === 'sector') { ctx.moveTo(0, 0); ctx.arc(0, 0, zone.r, zone.from, zone.to); ctx.closePath(); }
  else if (zone.kind === 'circle') ctx.arc(zone.at, 0, zone.r, 0, Math.PI * 2);
  else ctx.rect(0, -zone.half, zone.length, zone.half * 2);
  ctx.fillStyle = live ? 'rgba(255,90,50,.55)' : 'rgba(220,150,40,.22)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,80,.8)';
  ctx.stroke();
  ctx.restore();
}

function frame(now: number): void {
  const speed = Number(el<HTMLSelectElement>('speed').value);
  const dt = Math.min(100, now - last) * (paused ? 0 : speed);
  last = now;
  clock += dt;
  let pose = REST;
  if (attack) {
    ms = Math.min(duration(attack), ms + dt);
    pose = poseAt(attack, ms);
    if (ms < attack.lock) boss.facing = Math.atan2(hero.y - boss.y, hero.x - boss.x);
    recover = { from: pose, k: 0 };
    if (ms >= duration(attack) && !paused) {
      // Fin : le monstre reste où son élan l'a mené.
      boss.x += Math.cos(boss.facing) * pose.forward;
      boss.y += Math.sin(boss.facing) * pose.forward;
      boss.x = Math.max(-200, Math.min(200, boss.x));
      boss.y = Math.max(-90, Math.min(90, boss.y));
      recover = { from: { ...pose, forward: 0 }, k: 0 };
      attack = null;
    }
    if (attack && ms > attack.windup - 800 && attack === ATTACKS.charge && ms < attack.windup && Math.random() < dt / 30) {
      const c = Math.cos(boss.facing);
      const s = Math.sin(boss.facing);
      dust.push({ x: boss.x + c * 26 - s * 40, y: boss.y + s * 26 + c * 40, vx: -c * 50 + Math.random() * 20 - 10, vy: -s * 50 + Math.random() * 20 - 10, age: 0 });
    }
  } else {
    recover.k = Math.min(1, recover.k + dt / 500);
    pose = mix(recover.from, REST, recover.k);
    const want = Math.atan2(hero.y - boss.y, hero.x - boss.x);
    const diff = Math.atan2(Math.sin(want - boss.facing), Math.cos(want - boss.facing));
    boss.facing += Math.max(-dt / 500, Math.min(dt / 500, diff));
  }

  ctx.putImageData(back, 0, 0);
  if (attack && el<HTMLInputElement>('zones').checked) drawZone(attack.zone, ms >= attack.windup && ms < attack.strike);
  ctx.fillStyle = 'rgba(0,0,0,.4)';
  const shadow = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.ellipse(OX + x, OY + y * DOWN, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill(); };
  const c = Math.cos(boss.facing);
  const s = Math.sin(boss.facing);
  shadow(boss.x + c * pose.forward, boss.y + s * pose.forward, 76 - pose.height * 0.4);
  shadow(hero.x, hero.y, 10);
  const image = ctx.getImageData(0, 0, W, H);
  raster.draw([...build(pose, boss.x, boss.y, boss.facing, clock), ...knight(hero.x, hero.y)], image.data, OX, OY);
  ctx.putImageData(image, 0, 0);
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i];
    d.age += dt / 1000;
    d.x += d.vx * (dt / 1000);
    d.y += d.vy * (dt / 1000);
    if (d.age > 0.6) { dust.splice(i, 1); continue; }
    ctx.fillStyle = `rgba(170,150,125,${0.8 - d.age})`;
    ctx.fillRect(Math.round(OX + d.x), Math.round(OY + d.y * DOWN), 3, 3);
  }

  // Frise : préparation / frappe / récupération
  const bar = el('phases');
  if (attack) {
    const total = duration(attack);
    bar.style.background = `linear-gradient(90deg, #c98a2b 0 ${(attack.windup / total) * 100}%, #d8432f 0 ${(attack.strike / total) * 100}%, #4f7a9a 0)`;
    el<HTMLInputElement>('time').value = String(Math.round((ms / total) * 1000));
    el('clock').textContent = `${Math.round(ms)} ms · ${ms < attack.windup ? 'préparation' : ms < attack.strike ? 'FRAPPE' : 'récupération'}`;
    if (hidden && ms >= attack.strike) el('tell').textContent = 'Tu avais deviné ? Clique « Réponse ».';
  } else el('clock').textContent = 'au repos';
  requestAnimationFrame(frame);
}

// Pour les captures automatiques : figer une attaque à un instant.
Object.assign(window, { maquette: { show(id: AttackId, at: number) { start(id); ms = at; paused = true; } } });
requestAnimationFrame(frame);
