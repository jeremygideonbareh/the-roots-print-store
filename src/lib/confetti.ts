/**
 * Paper confetti for the hero: small cut-paper pieces in the brand's tints drift down, tumble,
 * and lean with the pointer. Redraws every frame only while running; pauses off screen.
 */
type Piece = { x: number; y: number; w: number; h: number; vy: number; vx: number; rot: number; vr: number; flip: number; vf: number; c: string };

const COLORS = ['#f3ede4', '#e9d6c4', '#d98a63', '#b4603f', '#efe8df', '#c9b2c8'];

export class Confetti {
  private ctx: CanvasRenderingContext2D;
  private pieces: Piece[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private raf = 0;
  private running = false;
  private wind = 0;
  private windTarget = 0;
  private onResize = () => this.resize();

  constructor(private canvas: HTMLCanvasElement, private count = 46, maxDpr = 1.5) {
    this.ctx = canvas.getContext('2d')!;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.resize();
    window.addEventListener('resize', this.onResize);
  }

  private spawn(initial = false): Piece {
    const s = 5 + Math.random() * 9;
    return {
      x: Math.random() * this.w,
      y: initial ? Math.random() * this.h : -20 - Math.random() * 60,
      w: s,
      h: s * (0.45 + Math.random() * 0.5),
      vy: 0.35 + Math.random() * 0.75,
      vx: (Math.random() - 0.5) * 0.3,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.04,
      flip: Math.random() * Math.PI * 2,
      vf: 0.02 + Math.random() * 0.05,
      c: COLORS[(Math.random() * COLORS.length) | 0],
    };
  }

  resize() {
    const b = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, b.width);
    this.h = Math.max(1, b.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    if (!this.pieces.length) this.pieces = Array.from({ length: this.count }, () => this.spawn(true));
  }

  setWind(v: number) {
    this.windTarget = v;
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.step();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  private step() {
    const { ctx, dpr } = this;
    this.wind += (this.windTarget - this.wind) * 0.03;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    for (let i = 0; i < this.pieces.length; i++) {
      const p = this.pieces[i];
      p.y += p.vy;
      p.x += p.vx + this.wind * 0.9 + Math.sin(p.flip) * 0.25;
      p.rot += p.vr;
      p.flip += p.vf;
      if (p.y > this.h + 20 || p.x < -40 || p.x > this.w + 40) this.pieces[i] = this.spawn();
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.flip)); // the paper turning over as it falls
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.onResize);
  }
}
