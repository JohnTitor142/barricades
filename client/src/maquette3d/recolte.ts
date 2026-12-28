// La récolte d'après victoire : une minute pour dépecer, un compte à rebours, et un vote (tenir G) pour finir plus tôt.
// À plusieurs, c'est le serveur qui tient le temps et les votes ; seul, c'est ici.
import * as THREE from 'three';
import { CARVE, HARVEST } from '../../../shared/src/content/harvest.ts';

const FALL_MS = 2200; // il finit de tomber : pas de couteau avant
const DONE_MS = 2600; // plus rien à prendre : le temps de voir ce qu'on a eu, puis on vote tout seul
const find = (id: string) => document.getElementById(id)!;

export class Harvest {
  left = HARVEST.ms;
  cuts = CARVE.body; // fois où je peux encore dépecer le corps
  votes: number[] = [];
  voted = false;
  haul = 0; // capturé : morceaux reçus d'un coup, rien à dépecer
  private age = 0;
  private held = 0;
  private idle = 0;

  /** Le corps est à terre. */
  get ready(): boolean { return this.age >= FALL_MS; }
  /** holding : il tient la touche ; nothing : il ne reste rien pour lui. Vrai quand il vient de voter. */
  step(ms: number, holding: boolean, nothing: boolean): boolean {
    this.age += ms;
    this.left = Math.max(0, this.left - ms);
    this.held = holding && !this.voted ? this.held + ms : 0;
    this.idle = nothing ? this.idle + ms : 0;
    if (this.voted || (this.held < HARVEST.voteMs && this.idle < DONE_MS)) return false;
    return (this.voted = true);
  }
  /** team : combien ils sont ; tail : une queue tranchée attend encore. */
  draw(team: number, tail: boolean, touch: boolean): void {
    const text = (id: string, s: string) => { if (find(id).textContent !== s) find(id).textContent = s; };
    const s = Math.ceil(this.left / 1000);
    text('harvest-time', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    text('harvest-left', this.haul && !tail ? `Capturé : ${this.haul} morceaux d’un coup` : !this.ready ? 'Il tombe…' : this.cuts || tail ? `À dépecer : ${[this.cuts ? `le corps ×${this.cuts}` : '', tail ? 'la queue' : ''].filter(Boolean).join(', ')}` : 'Tu as tout pris');
    const count = team > 1 ? ` · ${this.votes.length}/${team}` : '';
    text('harvest-done', this.voted ? `En attente des autres${count}` : `${touch ? 'Terminer (tenir)' : 'Tiens G pour terminer'}${count}`);
    find('harvest-done').style.setProperty('--held', String(this.held / HARVEST.voteMs));
    find('harvest').classList.toggle('late', this.left < 10_000);
  }
}

/** Quelques points de la surface d'un morceau tombé, dans son repère : assez pour savoir si on est à côté, même s'il est long. */
export function skinOf(piece: THREE.Object3D): THREE.Vector3[] {
  piece.updateMatrixWorld(true);
  const points: THREE.Vector3[] = [];
  piece.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const at = o.geometry.getAttribute('position');
    const pace = Math.max(1, Math.floor(at.count / 30));
    for (let i = 0; i < at.count; i += pace) points.push(piece.worldToLocal(o.localToWorld(new THREE.Vector3().fromBufferAttribute(at, i))));
  });
  return points;
}
/** Le point du morceau le plus proche de lui, au sol, et sa distance. */
export function nearestSkin(piece: THREE.Object3D, skin: THREE.Vector3[], from: THREE.Vector3): { at: THREE.Vector3; gap: number } {
  piece.updateMatrixWorld(true);
  let best = { at: piece.position.clone(), gap: Infinity };
  for (const p of skin) {
    const at = piece.localToWorld(p.clone());
    const gap = Math.hypot(at.x - from.x, at.z - from.z);
    if (gap < best.gap) best = { at, gap };
  }
  return best;
}
