/**
 * Desenho a bico de pena de uma gravura, num <canvas>, guiado por um progresso de 0 a 1.
 *   1. contornos: as formas da gravura, traçadas por várias "canetas" ao mesmo tempo (extraídas em Python)
 *   2. hachuras: linhas paralelas onde a gravura é escura, depois a hachura cruzada e a terceira camada
 *      (geradas aqui, a partir dos tons da própria imagem)
 *   3. revelação: a gravura de verdade aparece por cima, e o desenho vira a impressão
 * Nada roda sozinho: quem chama set(p) é a rolagem (GSAP). Os dados só carregam perto da tela.
 */

export type Crop = [number, number, number, number]; // x0, y0, x1, y1 em fração da prancha

type Range = [number, number];

export type PenOptions = {
  name: string; // public/plates/<name>.jpg e <name>.pen.json
  file?: string; // outro arquivo de traços (as janelas têm contornos mais finos do recorte)
  ar: number; // largura / altura da prancha
  crop?: Crop;
  fit?: 'meet' | 'slice';
  color: string; // cor do traço
  line?: number; // espessura do contorno (px CSS)
  hatchLine?: number; // espessura da hachura (px CSS)
  gap?: number; // distância entre linhas de hachura (px CSS)
  streams?: number; // quantas canetas desenham os contornos ao mesmo tempo
  lineAlpha?: number;
  hatchAlpha?: number;
  phases?: { c: Range; h: Range | null; d: Range | null }; // contornos, hachuras, revelação (null = pula a etapa)
  clip?: (w: number, h: number) => Path2D | null; // recorte em px do canvas (a janela gótica)
  invert?: boolean; // desenho de linha sobre o escuro: o papel vira a cor do fundo e a tinta vira traço claro
  paper?: string; // cor da página onde o desenho está: o branco da gravura vira essa cor (sem depender de blend)
  art?: string; // imagem pronta para a revelação (ex.: a versão desenho de linha), no lugar da gravura
  bg?: string; // cor do fundo quando invert
};

const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

type Stream = { lines: Float32Array[]; lens: number[]; total: number; done: number; doneLen: number };

const W = 1000;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (p: number, r: Range | null) => (r ? clamp01((p - r[0]) / (r[1] - r[0])) : 0);

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function polyLen(l: Float32Array) {
  let t = 0;
  for (let i = 2; i < l.length; i += 2) t += Math.hypot(l[i] - l[i - 2], l[i + 1] - l[i - 1]);
  return t;
}

/**
 * Acrescenta ao path uma polilinha suavizada (curvas pelos pontos médios).
 * Se `full` for falso, para no comprimento `upto`: é a ponta da caneta avançando.
 */
function addPoly(ctx: CanvasRenderingContext2D, l: Float32Array, upto: number, full: boolean) {
  let n = l.length / 2;
  let ex = l[l.length - 2];
  let ey = l[l.length - 1];
  if (!full) {
    let walked = 0;
    for (let i = 1; i < n; i++) {
      const ax = l[i * 2 - 2];
      const ay = l[i * 2 - 1];
      const d = Math.hypot(l[i * 2] - ax, l[i * 2 + 1] - ay);
      if (walked + d >= upto) {
        const t = d > 0 ? (upto - walked) / d : 0;
        ex = ax + (l[i * 2] - ax) * t;
        ey = ay + (l[i * 2 + 1] - ay) * t;
        n = i + 1;
        break;
      }
      walked += d;
    }
  }
  const X = (i: number) => (i === n - 1 ? ex : l[i * 2]);
  const Y = (i: number) => (i === n - 1 ? ey : l[i * 2 + 1]);
  ctx.moveTo(l[0], l[1]);
  for (let i = 1; i < n - 1; i++) ctx.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2);
  ctx.lineTo(ex, ey);
}

export class Pen {
  private ctx: CanvasRenderingContext2D;
  private o: Required<Omit<PenOptions, 'clip' | 'crop'>> & Pick<PenOptions, 'clip'> & { crop: Crop };
  private H: number;
  private img: HTMLImageElement | null = null;
  private art: CanvasImageSource | null = null; // a gravura como será revelada (linha, invertida ou no papel)
  private streams: Stream[] = [];
  private hatch: Float32Array = new Float32Array(0);
  private hatchCount = 0;
  private clipPath: Path2D | null = null;
  // as linhas já terminadas ficam guardadas aqui: a cada quadro só se desenha o que está em andamento
  private cache: HTMLCanvasElement = document.createElement('canvas');
  private w = 0;
  private h = 0;
  private a = 1; // px do canvas por unidade da prancha
  private ox = 0;
  private oy = 0;
  private dpr = 1;
  private p: number;
  private ready = false;
  private loading = false;
  private io: IntersectionObserver;
  private ro: ResizeObserver;

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, opts: PenOptions) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.o = {
      file: '',
      invert: false,
      paper: '',
      art: '',
      bg: '#121212',
      crop: [0, 0, 1, 1],
      fit: 'meet',
      line: 1.1,
      hatchLine: 0.7,
      gap: 6,
      streams: 5,
      lineAlpha: 0.92,
      hatchAlpha: 0.62,
      phases: { c: [0, 0.45], h: [0.3, 0.8], d: [0.72, 1] },
      ...opts
    } as Pen['o'];
    this.H = W / opts.ar;
    // sem animação (movimento reduzido) o desenho já nasce pronto
    this.p = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(es => es.some(e => e.isIntersecting) && this.load(), { rootMargin: '150% 0px' });
    this.io.observe(canvas);
  }

  destroy() {
    this.ro.disconnect();
    this.io.disconnect();
  }

  /** os traços e a imagem já carregaram (dá para começar a desenhar) */
  get isReady() {
    return this.ready;
  }

  set(p: number) {
    if (Math.abs(p - this.p) < 1e-4) return;
    this.p = p;
    this.render();
  }

  private async load() {
    if (this.loading) return;
    this.loading = true;
    this.io.disconnect();
    const img = new Image();
    img.decoding = 'async';
    img.src = `./plates/${this.o.name}.jpg`;
    const ready: HTMLImageElement | null = this.o.art ? new Image() : null;
    if (ready) {
      ready.decoding = 'async';
      ready.src = this.o.art;
    }
    const [data] = await Promise.all([
      fetch(`./plates/${this.o.file || this.o.name + '.pen.json'}`).then(r => r.json() as Promise<{ c: number[][] }>),
      img.decode().catch(() => undefined),
      ready?.decode().catch(() => undefined)
    ]);
    this.img = img;
    if (ready?.naturalWidth) this.art = ready;
    else if (this.o.invert && img.naturalWidth) this.art = this.inverted(img);
    else if (this.o.paper && img.naturalWidth) this.art = this.onPaper(img, this.o.paper);
    this.prepareLines(data.c);
    this.ready = true;
    this.resize(true);
  }

  /** A gravura impressa na cor da página: multiplica o papel branco pela cor do pergaminho. */
  private onPaper(img: HTMLImageElement, color: string) {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const x = c.getContext('2d')!;
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    return c;
  }

  /** Papel → cor do fundo do site, tinta → cor do traço; o carmim da rubrica continua carmim. */
  private inverted(img: HTMLImageElement) {
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true })!;
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, w, h);
    const px = d.data;
    const bg = hex(this.o.bg);
    const fg = hex(this.o.color);
    const red = [214, 40, 62];
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i];
      const g = px[i + 1];
      const b = px[i + 2];
      const ink = 1 - (0.3 * r + 0.59 * g + 0.11 * b) / 255;
      const rubric = r - Math.max(g, b) > 60;
      const to = rubric ? red : fg;
      const t = rubric ? Math.min(1, ink * 1.6) : ink;
      px[i] = bg[0] + (to[0] - bg[0]) * t;
      px[i + 1] = bg[1] + (to[1] - bg[1]) * t;
      px[i + 2] = bg[2] + (to[2] - bg[2]) * t;
    }
    x.putImageData(d, 0, 0);
    return c;
  }

  /** Decodifica os contornos (deltas inteiros), descarta os que ficam fora do recorte e divide entre as canetas. */
  private prepareLines(raw: number[][]) {
    const [cx0, cy0, cx1, cy1] = this.o.crop;
    const bx0 = cx0 * W - 20;
    const by0 = cy0 * this.H - 20;
    const bx1 = cx1 * W + 20;
    const by1 = cy1 * this.H + 20;
    const lines: Float32Array[] = [];
    for (const d of raw) {
      const l = new Float32Array(d.length);
      let x = 0;
      let y = 0;
      let inside = false;
      for (let i = 0; i < d.length; i += 2) {
        x += d[i];
        y += d[i + 1];
        l[i] = x;
        l[i + 1] = y;
        if (x > bx0 && x < bx1 && y > by0 && y < by1) inside = true;
      }
      if (inside && l.length >= 4) lines.push(l);
    }
    const n = Math.max(1, this.o.streams);
    this.streams = Array.from({ length: n }, () => ({ lines: [], lens: [], total: 0, done: 0, doneLen: 0 }));
    lines.forEach((l, i) => {
      const s = this.streams[i % n];
      const len = polyLen(l);
      s.lines.push(l);
      s.lens.push(len);
      s.total += len;
    });
  }

  private resize(force = false) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(this.canvas.clientWidth * dpr);
    const h = Math.round(this.canvas.clientHeight * dpr);
    if (!force && w === this.w && h === this.h) return;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = w;
    this.canvas.height = h;
    this.cache.width = w;
    this.cache.height = h;
    this.resetCache();
    const [cx0, cy0, cx1, cy1] = this.o.crop;
    const vx = cx0 * W;
    const vy = cy0 * this.H;
    const vw = (cx1 - cx0) * W;
    const vh = (cy1 - cy0) * this.H;
    this.a = this.o.fit === 'slice' ? Math.max(w / vw, h / vh) : Math.min(w / vw, h / vh);
    this.ox = (w - vw * this.a) / 2 - vx * this.a;
    this.oy = (h - vh * this.a) / 2 - vy * this.a;
    this.clipPath = this.o.clip ? this.o.clip(w, h) : null;
    if (this.ready) this.makeHatch();
    this.render();
  }

  private resetCache() {
    this.cache.getContext('2d')!.clearRect(0, 0, this.cache.width, this.cache.height);
    for (const s of this.streams) {
      s.done = 0;
      s.doneLen = 0;
    }
  }

  /** Guarda no cache as linhas que terminaram até o comprimento pedido em cada caneta. */
  private commit(pc: number) {
    if (this.streams.some(s => s.doneLen > s.total * pc + 1e-6)) this.resetCache(); // voltou: refaz
    const c = this.cache.getContext('2d')!;
    c.setTransform(this.a, 0, 0, this.a, this.ox, this.oy);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = this.o.color;
    c.lineWidth = (this.o.line * this.dpr) / this.a;
    c.globalAlpha = this.o.lineAlpha;
    let any = false;
    c.beginPath();
    for (const s of this.streams) {
      const target = s.total * pc;
      while (s.done < s.lines.length && s.doneLen + s.lens[s.done] <= target + 1e-6) {
        addPoly(c, s.lines[s.done], 0, true);
        s.doneLen += s.lens[s.done];
        s.done++;
        any = true;
      }
    }
    if (any) c.stroke();
  }

  /** Hachuras a partir dos tons da imagem: só onde está escuro, em trechos curtos e levemente tortos. */
  private makeHatch() {
    const img = this.img;
    if (!img || !img.naturalWidth) return;
    const cell = 3 * this.dpr;
    const tw = Math.ceil(this.w / cell);
    const th = Math.ceil(this.h / cell);
    const off = document.createElement('canvas');
    off.width = tw;
    off.height = th;
    const octx = off.getContext('2d', { willReadFrequently: true })!;
    octx.setTransform(this.a / cell, 0, 0, this.a / cell, this.ox / cell, this.oy / cell);
    octx.drawImage(img, 0, 0, W, this.H);
    const px = octx.getImageData(0, 0, tw, th).data;
    let tone = new Float32Array(tw * th);
    const has = new Uint8Array(tw * th);
    for (let i = 0; i < tw * th; i++) {
      const al = px[i * 4 + 3] / 255;
      has[i] = al > 0.5 ? 1 : 0;
      tone[i] = al * (1 - (0.3 * px[i * 4] + 0.59 * px[i * 4 + 1] + 0.11 * px[i * 4 + 2]) / 255);
    }
    // dois passes de desfoque em caixa: a hachura segue a mancha, não o risco miúdo
    for (let pass = 0; pass < 2; pass++) {
      const out = new Float32Array(tw * th);
      for (let y = 0; y < th; y++)
        for (let x = 0; x < tw; x++) {
          let s = 0;
          let c = 0;
          for (let dy = -1; dy <= 1; dy++)
            for (let dx = -1; dx <= 1; dx++) {
              const xx = x + dx;
              const yy = y + dy;
              if (xx < 0 || yy < 0 || xx >= tw || yy >= th) continue;
              s += tone[yy * tw + xx];
              c++;
            }
          out[y * tw + x] = s / c;
        }
      tone = out;
    }
    // normaliza pelos percentis da área da imagem
    const vals: number[] = [];
    for (let i = 0; i < tone.length; i += 3) if (has[i]) vals.push(tone[i]);
    vals.sort((p, q) => p - q);
    const lo = vals[Math.floor(vals.length * 0.03)] ?? 0;
    const hi = vals[Math.floor(vals.length * 0.97)] ?? 1;
    const span = Math.max(1e-3, hi - lo);
    const at = (x: number, y: number) => {
      const i = Math.floor(y / cell) * tw + Math.floor(x / cell);
      return has[i] ? (tone[i] - lo) / span : 0;
    };

    const r = rng(this.o.name.length * 7919 + Math.round(this.o.crop[0] * 1000));
    const layers = [
      { deg: 45, thr: 0.3, gap: this.o.gap },
      { deg: -45, thr: 0.55, gap: this.o.gap },
      { deg: 8, thr: 0.76, gap: this.o.gap * 1.1 }
    ];
    const out: number[] = [];
    const step = 1.5 * this.dpr;
    for (const L of layers) {
      const ang = (L.deg * Math.PI) / 180;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const nx = -dy;
      const ny = dx;
      const proj = [0, this.w * nx, this.h * ny, this.w * nx + this.h * ny];
      const tLo = Math.min(...proj);
      const tHi = Math.max(...proj);
      const gap = L.gap * this.dpr;
      for (let t = tLo + gap * r(); t < tHi; t += gap * (0.85 + 0.3 * r())) {
        const bx = nx * t;
        const by = ny * t;
        // recorte da reta no retângulo do canvas
        let s0 = -1e9;
        let s1 = 1e9;
        for (const [pc, dc, mx] of [
          [bx, dx, this.w],
          [by, dy, this.h]
        ]) {
          if (Math.abs(dc) < 1e-9) {
            if (pc < 0 || pc > mx) s1 = -1e9;
            continue;
          }
          const a1 = (0 - pc) / dc;
          const a2 = (mx - pc) / dc;
          s0 = Math.max(s0, Math.min(a1, a2));
          s1 = Math.min(s1, Math.max(a1, a2));
        }
        if (s1 <= s0) continue;
        let runStart = -1;
        for (let s = s0; s <= s1 + step; s += step) {
          const on = s <= s1 && at(bx + dx * s, by + dy * s) > L.thr;
          if (on && runStart < 0) runStart = s;
          if (!on && runStart >= 0) {
            // trecho escuro: vira traços curtos, com pequenas folgas, como à mão
            let a = runStart;
            while (a < s - step) {
              const len = (14 + 34 * r()) * this.dpr;
              const b = Math.min(s - step, a + len);
              if (b - a > 4 * this.dpr) {
                const j0 = (r() - 0.5) * this.dpr;
                const j1 = (r() - 0.5) * this.dpr;
                out.push(bx + dx * a + nx * j0, by + dy * a + ny * j0, bx + dx * b + nx * j1, by + dy * b + ny * j1);
              }
              a = b + (2 + 4 * r()) * this.dpr;
            }
            runStart = -1;
          }
        }
      }
    }
    this.hatch = new Float32Array(out);
    this.hatchCount = out.length / 4;
  }

  private render() {
    const { ctx } = this;
    if (!this.w) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    if (!this.ready) return;
    const ph = this.o.phases;
    const pc = seg(this.p, ph.c);
    const pH = seg(this.p, ph.h);
    const pd = seg(this.p, ph.d);
    if (pc <= 0 && pd <= 0) {
      if (this.streams.some(s => s.doneLen > 0)) this.resetCache();
      return;
    }

    ctx.save();
    if (this.clipPath) ctx.clip(this.clipPath);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = this.o.color;

    // 1. contornos: o que já terminou vem do cache; cada caneta só desenha a linha em andamento
    this.commit(pc);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(this.cache, 0, 0);
    if (pc > 0 && pc < 1) {
      ctx.setTransform(this.a, 0, 0, this.a, this.ox, this.oy);
      ctx.lineWidth = (this.o.line * this.dpr) / this.a;
      ctx.globalAlpha = this.o.lineAlpha;
      ctx.beginPath();
      for (const s of this.streams) {
        const left = s.total * pc - s.doneLen;
        if (s.done < s.lines.length && left > 0) addPoly(ctx, s.lines[s.done], left, false);
      }
      ctx.stroke();
    }

    // 2. hachuras, camada por camada, varrendo a imagem
    if (pH > 0 && this.hatchCount) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.lineWidth = this.o.hatchLine * this.dpr;
      ctx.globalAlpha = this.o.hatchAlpha;
      const exact = pH * this.hatchCount;
      const n = Math.floor(exact);
      const hs = this.hatch;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        ctx.moveTo(hs[i * 4], hs[i * 4 + 1]);
        ctx.lineTo(hs[i * 4 + 2], hs[i * 4 + 3]);
      }
      if (n < this.hatchCount) {
        const f = exact - n;
        const k = n * 4;
        ctx.moveTo(hs[k], hs[k + 1]);
        ctx.lineTo(hs[k] + (hs[k + 2] - hs[k]) * f, hs[k + 1] + (hs[k + 3] - hs[k + 1]) * f);
      }
      ctx.stroke();
    }

    // 3. revelação: a gravura impressa por cima do desenho
    if (pd > 0 && this.img?.naturalWidth) {
      ctx.setTransform(this.a, 0, 0, this.a, this.ox, this.oy);
      ctx.globalAlpha = pd;
      ctx.drawImage(this.art ?? this.img, 0, 0, W, this.H);
    }
    ctx.restore();
  }
}
