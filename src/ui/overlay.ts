import { coverFit, toScreen, toVideo, type Cover, type Pt } from '../core/geometry';
import { zoneAt, type Body, type Zone } from '../core/zones';
import { rgba } from '../core/skins';
import { BlasterView } from './blaster';
import { $ } from './dom';

const MINT = 'rgba(62,230,181,.9)', MINT_SOFT = 'rgba(62,230,181,.25)', CORAL = '#ff5a4e', CORAL_FILL = 'rgba(255,90,78,.35)';

/** Hit zones of each body, with the one under `aim` highlighted. */
export function paintBodies(g: CanvasRenderingContext2D, c: Cover, bodies: readonly Body[], aim: Pt): void {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const b of bodies) {
    const z = zoneAt(b, aim);
    poly(g, c, b.torso, z === 'torso', false);
    poly(g, c, b.crit, z === 'crit', true);
    const hc = toScreen(c, b.head);
    g.beginPath(); g.arc(hc.x, hc.y, b.hr * c.s, 0, Math.PI * 2);
    if (z === 'head') { g.fillStyle = CORAL_FILL; g.fill(); }
    g.lineWidth = 3; g.strokeStyle = z === 'head' ? CORAL : MINT; g.stroke();
    for (const [limbs, name] of [[b.arms, 'arm'], [b.legs, 'leg']] as const) for (const l of limbs) {
      g.beginPath();
      l.pts.map(p => toScreen(c, p)).forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
      g.lineWidth = Math.max(3, l.w * 2 * c.s);
      g.strokeStyle = z === (name as Zone) ? 'rgba(255,90,78,.45)' : MINT_SOFT;
      g.stroke();
    }
  }
}
function poly(g: CanvasRenderingContext2D, c: Cover, pts: readonly Pt[], hot: boolean, dashed: boolean): void {
  g.beginPath();
  pts.map(p => toScreen(c, p)).forEach((q, i) => (i ? g.lineTo(q.x, q.y) : g.moveTo(q.x, q.y)));
  g.closePath();
  if (hot) { g.fillStyle = CORAL_FILL; g.fill(); }
  g.setLineDash(dashed ? [6, 6] : []);
  g.lineWidth = 3; g.strokeStyle = hot ? CORAL : MINT; g.stroke();
  g.setLineDash([]);
}

/** Everything drawn over the camera: body zones, crosshair state, laser beam, hit flash, blaster. */
export class Overlay {
  private ctx: CanvasRenderingContext2D;
  private w = 0; private h = 0;
  /** hit zones stay hidden while playing; Settings can show them to debug */
  showZones = false;
  readonly blaster = new BlasterView($<HTMLCanvasElement>('blaster'));
  constructor(private canvas: HTMLCanvasElement, private video: HTMLVideoElement) {
    this.ctx = canvas.getContext('2d')!;
  }
  cover(): Cover {
    return coverFit(this.canvas.clientWidth, this.canvas.clientHeight, this.video.videoWidth, this.video.videoHeight);
  }
  /** The crosshair (screen center) in video pixels. */
  aim(): Pt { const c = this.cover(); return toVideo(c, { x: c.W / 2, y: c.H / 2 }); }
  resized(): boolean { return this.canvas.clientWidth !== this.w || this.canvas.clientHeight !== this.h; }

  draw(bodies: readonly Body[]): void {
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.w = this.canvas.clientWidth; this.h = this.canvas.clientHeight;
    if (this.canvas.width !== this.w * dpr) { this.canvas.width = this.w * dpr; this.canvas.height = this.h * dpr; }
    const g = this.ctx, c = this.cover(), aim = this.aim();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, this.w, this.h);
    if (this.showZones) paintBodies(g, c, bodies, aim);
    const locked = bodies.some(b => zoneAt(b, aim));
    $('cross').classList.toggle('lock', locked);
  }
  beam(hit: boolean): void {
    const W = innerWidth, H = innerHeight, svg = $('beam'), m = this.blaster.muzzle();
    const from = { x: W / 2 + m.x, y: H / 2 + m.y };
    const col = hit ? CORAL : rgba(this.blaster.skin.energy);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML =
      `<line x1="${from.x}" y1="${from.y}" x2="${W / 2}" y2="${H / 2}" stroke="${col}" stroke-width="8" stroke-linecap="round"/>` +
      `<line x1="${from.x}" y1="${from.y}" x2="${W / 2}" y2="${H / 2}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
      `<circle cx="${from.x}" cy="${from.y}" r="22" fill="${col}" opacity=".45"/><circle cx="${from.x}" cy="${from.y}" r="11" fill="#fff"/>` +
      (hit ? `<circle cx="${W / 2}" cy="${H / 2}" r="26" fill="none" stroke="${col}" stroke-width="6"/>` : '');
    setTimeout(() => { svg.innerHTML = ''; }, 90);
    this.blaster.kick();
  }
  /** Full-screen flash on each countdown beat; the last one is another color. */
  pulse(go: boolean): void {
    const p = $('pulse');
    p.className = '';
    void p.offsetWidth; // restart the animation
    p.className = go ? 'go' : 'beat';
  }
  flash(): void {
    const f = $('flash');
    f.classList.add('on');
    setTimeout(() => f.classList.remove('on'), 120);
  }
}
