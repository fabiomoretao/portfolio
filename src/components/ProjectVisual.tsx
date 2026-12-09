import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import type { Visual } from '../data';
import { usePen, INK as PEN_INK, PARCHMENT, CHALK, type Crop } from './Plate';
import { gsap } from 'gsap';
import CircularGallery from './reactbits/CircularGallery/CircularGallery';

/* Diagramas próprios de cada projeto: mostram o mecanismo, não um print.
   Desenhados como pranchas de tratado antigo: tinta sobre o papel, hachura no lugar de
   preenchimento chapado, molduras de traço duplo, legendas em itálico e o carmim só
   como rubrica (o que importa no diagrama). As animações seguem as mesmas. */

const INK = '#1a1712';
const SOFT = 'rgba(26,23,18,.62)';
const FAINT = 'rgba(26,23,18,.28)';
const RED = '#b3061f';
const PAPER: CSSProperties = { fill: 'var(--bg)' };
const SERIF = "'Cormorant Garamond', Garamond, Georgia, serif";
const ITAL: CSSProperties = { fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600 };
const CAPS: CSSProperties = { fontFamily: SERIF, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase' };

// a estrela de quatro pontas do site (cursor, marca do nome), num quadro de 24 × 24
const STAR = 'M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z';

const useInk = () => 'pv' + useId().replace(/[^a-zA-Z0-9]/g, '');

// hachuras de gravura: diagonal em tinta, diagonal em carmim e cruzada
function Defs({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={`${id}-h`} width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="4.5" stroke={INK} strokeWidth=".7" opacity=".5" />
      </pattern>
      <pattern id={`${id}-r`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <line x1="0" y1="0" x2="0" y2="4" stroke={RED} strokeWidth=".8" opacity=".75" />
      </pattern>
      <pattern id={`${id}-x`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <line x1="0" y1="0" x2="0" y2="5" stroke={INK} strokeWidth=".6" opacity=".45" />
        <line x1="0" y1="0" x2="5" y2="0" stroke={INK} strokeWidth=".6" opacity=".45" />
      </pattern>
    </defs>
  );
}

// caixa de prancha: sombra hachurada, papel e moldura de traço duplo
function Box({ id, x, y, w, h, red = false, fill }: { id: string; x: number; y: number; w: number; h: number; red?: boolean; fill?: 'r' | 'h' }) {
  const c = red ? RED : INK;
  return (
    <g>
      <rect x={x + 5} y={y + 5} width={w} height={h} fill={`url(#${id}-h)`} />
      <rect x={x} y={y} width={w} height={h} style={PAPER} stroke={c} strokeWidth="1.1" />
      {fill && <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill={`url(#${id}-${fill})`} />}
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} fill="none" stroke={c} strokeWidth=".5" opacity=".75" />
    </g>
  );
}

// marco feito a compasso: círculo, miolo e cruz de construção
function Node({ x, y, r = 8, red = false }: { x: number; y: number; r?: number; red?: boolean }) {
  const c = red ? RED : INK;
  return (
    <g>
      <line x1={x - r - 6} y1={y} x2={x + r + 6} y2={y} stroke={FAINT} strokeWidth=".6" />
      <line x1={x} y1={y - r - 6} x2={x} y2={y + r + 6} stroke={FAINT} strokeWidth=".6" />
      <circle cx={x} cy={y} r={r} style={PAPER} stroke={c} strokeWidth="1.2" />
      <circle cx={x} cy={y} r={r * 0.38} fill={c} />
    </g>
  );
}

// folha com a ponta dobrada (as versões do orçamento)
function Folio({ id, x, y, w, h, red, label, dim }: { id: string; x: number; y: number; w: number; h: number; red?: boolean; label: string; dim?: boolean }) {
  const c = red ? RED : INK;
  const k = 10;
  const body = `M${x} ${y} H${x + w - k} L${x + w} ${y + k} V${y + h} H${x} Z`;
  return (
    <g opacity={dim ? 0.5 : 1}>
      <path d={body} transform="translate(4 4)" fill={`url(#${id}-h)`} />
      <path d={body} style={PAPER} stroke={c} strokeWidth="1" />
      <path d={`M${x + w - k} ${y} V${y + k} H${x + w} Z`} fill={`url(#${id}-x)`} stroke={c} strokeWidth=".8" />
      {[0, 1, 2].map(i => (
        <line key={i} x1={x + 8} y1={y + 24 + i * 7} x2={x + w - 14 - i * 9} y2={y + 24 + i * 7} stroke={FAINT} strokeWidth="1.2" />
      ))}
      <text x={x + 8} y={y + 15} fill={c} fontSize="13" style={ITAL}>
        {label}
      </text>
    </g>
  );
}


/* ---------- GRAVURAS: a cena de verdade, desenhada a bico de pena, com chave e legenda ----------
   Como nas pranchas antigas: letras em carmim marcam a cena e a legenda explica cada uma.
   A gravura é desenhada pela rolagem (ver App.tsx, .engr) e os fluxos em carmim correm sobre ela. */

type Key = { k: string; x: number; y: number }; // posição em fração do recorte
type Engr = {
  name: string;
  ar: number; // largura / altura da prancha inteira
  crop: Crop;
  keys: Key[];
  flows?: string[]; // caminhos em coordenadas do recorte (largura 1000)
  pulse?: [number, number, number]; // anel que pulsa: x, y (fração) e raio (de 1000)
  legend: [string, string][];
  credit: string;
  label: string;
};

function Engraving({ name, ar, crop, credit, label }: Engr) {
  const ref = useRef<HTMLCanvasElement>(null);
  usePen(ref, {
    name,
    file: `${name}.f.pen.json`,
    ar,
    crop,
    fit: 'slice',
    color: PEN_INK,
    paper: PARCHMENT,
    line: 1,
    hatchLine: 0.6,
    hatchAlpha: 0.55,
    gap: 4.5,
    streams: 7,
    // só o desenho: contornos e hachura, em tinta (sem revelar a imagem no fim)
    phases: { c: [0, 0.55], h: [0.35, 1], d: null }
  });
  const car = ((crop[2] - crop[0]) * ar) / (crop[3] - crop[1]);
  return (
    <div className="engr" role="img" aria-label={label}>
      <div className="engr__plate" style={{ aspectRatio: car }}>
        <canvas ref={ref} className="pen engr__pen" />
      </div>
      <p className="engr__credit">{credit}</p>
    </div>
  );
}

// Turismo Timburi: os visitantes olham a cidade; os parceiros trazem o que é deles
const TIMBURI: Engr = {
  name: 'merian',
  ar: 1758 / 1301,
  crop: [0.02, 0.27, 0.98, 0.97],
  keys: [
    { k: 'A', x: 0.25, y: 0.6 },
    { k: 'B', x: 0.405, y: 0.17 },
    { k: 'C', x: 0.5, y: 0.7 }
  ],
  flows: ['M262 330 C 290 250, 330 205, 368 168', 'M470 372 C 500 300, 540 250, 585 205'],
  legend: [
    ['A', 'Visitantes navegam sem criar conta: pontos turísticos, serviços, eventos, guias e artesanato.'],
    ['B', 'A cidade inteira numa base só: Supabase com Postgres, login e arquivos.'],
    ['C', 'Parceiros (gestores, guias e artesãos) entram e editam só o que é deles.']
  ],
  credit: 'Matthäus Merian, vista de Unna, 1647',
  label: 'Gravura de uma cidade vista do campo: visitantes olham a cidade (A), a cidade (B) e um trabalhador que leva sua carga até ela (C)'
};

// Bancada: o cliente traz o relógio para a bancada do mestre
const BANCADA: Engr = {
  name: 'amman',
  ar: 1224 / 1640,
  crop: [0.03, 0.2, 0.97, 0.78],
  keys: [
    { k: 'A', x: 0.9, y: 0.2 },
    { k: 'B', x: 0.37, y: 0.36 },
    { k: 'C', x: 0.215, y: 0.72 }
  ],
  flows: ['M842 330 C 760 300, 640 330, 520 400'],
  pulse: [0.445, 0.52, 70],
  legend: [
    ['A', 'Entrada: o cliente deixa o aparelho e acompanha tudo por um link privado, sem criar conta.'],
    ['B', 'A ordem de serviço anda por diagnóstico, orçamento, andamento e entrega, numa máquina de estados que vale no front e na API.'],
    ['C', 'Orçamento com versões, para saber qual está valendo.']
  ],
  credit: 'Jost Amman, O relojoeiro, 1568',
  label: 'Xilogravura de uma oficina: o cliente (A) traz um relógio para a bancada (B), onde está o desenho do orçamento (C)'
};

// MindFlow: três águas no mesmo aqueduto, cada uma no seu canal
const MINDFLOW: Engr = {
  name: 'aquedutos',
  ar: 1920 / 1360,
  crop: [0.5, 0.09, 0.93, 0.72],
  keys: [
    { k: 'A', x: 0.465, y: 0.77 },
    { k: 'B', x: 0.945, y: 0.3 }
  ],
  flows: ['M440 150 H 700', 'M440 306 H 700', 'M440 462 H 700'],
  legend: [
    ['A', 'Uma porta só: toda chamada passa por um cliente HTTP central, que só fala com endpoints documentados.'],
    ['B', 'Três canais no mesmo aqueduto (1, 2 e 3), e a água nunca se mistura: cada clínica com seus profissionais, pacientes, agenda e financeiro.']
  ],
  credit: 'G. B. Piranesi, aquedutos Giulia, Tepula e Marcia, 1756',
  label: 'Gravura de um aqueduto com três canais numerados, um sobre o outro (B), sobre um arco de passagem (A)'
};

/* ---------- TELAS: o sistema de verdade, desenhado a bico de pena ----------
   A primeira tela é traçada em tinta (contornos e hachura) enquanto o case sobe e fica como desenho.
   "Ver as telas" abre os prints em cores, emoldurados como pinturas de museu. */

type Shot = { src: string; cap: string };
type Screens = { pen: string; shots: Shot[]; label: string; title: string; bg: string };

// Galeria: a Circular Gallery do React Bits, numa sala escura em tela cheia.
// As telas correm numa curva; clicar numa delas a abre grande, com a legenda.
type Box = { t: number; r: number; b: number; l: number };

// gravuras do fundo da galeria: a prancha inteira (sem títulos impressos e rodapés)
const HALL_BG: Record<string, { ar: number; crop: Crop }> = {
  merian: { ar: 1758 / 1301, crop: [0, 0.25, 1, 1] },
  amman: { ar: 1224 / 1640, crop: [0.02, 0.02, 0.98, 0.95] }
};

function Lightbox({ title, shots, bg, from, onClose }: { title: string; shots: Shot[]; bg: string; from: Box | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<'from' | 'in' | 'out'>('from');
  const closing = useRef(false);
  // a gravura do fundo é desenhada a giz enquanto a sala se abre, e se apaga ao fechar
  const bgRef = useRef<HTMLCanvasElement>(null);
  const plateBg = HALL_BG[bg] ?? HALL_BG.merian;
  usePen(bgRef, {
    name: bg,
    file: `${bg}.bg.pen.json`,
    ar: plateBg.ar,
    crop: plateBg.crop,
    fit: 'slice',
    color: CHALK,
    line: 0.9,
    hatchLine: 0.55,
    lineAlpha: 0.9,
    hatchAlpha: 0.5,
    gap: 5.5,
    streams: 12,
    // contornos, hachura e, no fim, a gravura inteira em traço claro (papel vira o escuro da sala)
    invert: true,
    bg: '#0c0a08',
    phases: { c: [0, 0.5], h: [0.3, 0.8], d: [0.65, 1] }
  });
  const draw = useRef({ p: 0 });
  useEffect(() => {
    const canvas = bgRef.current as (HTMLCanvasElement & { pen?: { set: (p: number) => void } }) | null;
    if (state === 'from') return;
    const to = state === 'in' ? 1 : 0;
    const tw = gsap.to(draw.current, {
      p: to,
      // a pintura começa no retângulo pequeno e termina junto com a abertura (0,3 s + 0,95 s do recorte)
      duration: 1.25,
      ease: state === 'in' ? 'power1.out' : 'power1.in',
      onUpdate: () => canvas?.pen?.set(draw.current.p)
    });
    return () => {
      tw.kill();
    };
  }, [state]);
  useEffect(() => {
    ref.current?.showModal();
    // abre a partir da prancha, mas só quando a gravura do fundo está pronta para ser pintada:
    // assim o desenho começa já no retângulo pequeno (espera no máximo 0,9 s)
    const canvas = bgRef.current as (HTMLCanvasElement & { pen?: { isReady: boolean } }) | null;
    const t0 = performance.now();
    let id = 0;
    const wait = () => {
      if (canvas?.pen?.isReady || performance.now() - t0 > 900) setState('in');
      else id = requestAnimationFrame(wait);
    };
    id = requestAnimationFrame(() => requestAnimationFrame(wait));
    return () => cancelAnimationFrame(id);
  }, []);
  const reduce = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    if (reduce) {
      ref.current?.close();
      return;
    }
    setState('out');
    // o inverso da abertura: as telas saem, a sala encolhe de volta para a prancha enquanto a
    // gravura se desfaz, e o retângulo pequeno some por último
    window.setTimeout(() => ref.current?.close(), 1500);
  };
  const items = shots.map((s, i) => ({
    image: s.src,
    text: `Fig. ${i + 1}`,
    description: s.cap.charAt(0).toUpperCase() + s.cap.slice(1),
    alt: s.cap
  }));
  const box = from ?? { t: 40, r: 40, b: 40, l: 40 };
  return (
    <dialog
      ref={ref}
      className={`hall is-${state}`}
      data-lenis-prevent
      onClose={onClose}
      onCancel={e => {
        e.preventDefault();
        close();
      }}
      aria-label={`${title}: telas`}
      style={{ '--t': `${box.t}px`, '--r': `${box.r}px`, '--b': `${box.b}px`, '--l': `${box.l}px` } as CSSProperties}
    >
      {/* ao fundo, a gravura da época desenhada a giz enquanto a sala abre, como o mapa do céu no hero */}
      <div className="hall__bg" aria-hidden="true">
        <canvas ref={bgRef} className="pen hall__pen" />
      </div>
      <header className="hall__top">
        <p className="hall__title">{title}</p>
        <button type="button" className="hall__close" onClick={close}>
          Fechar <span aria-hidden="true">✕</span>
        </button>
      </header>
      <div className="hall__gallery">
        <CircularGallery
          items={items}
          bend={1.4}
          textColor="#ebe6da"
          borderRadius={0.02}
          font="italic 600 30px 'Cormorant Garamond'"
          itemAspect={16 / 9}
          itemSize={0.72}
          gap={0.12}
          scrollSpeed={2}
          scrollEase={0.06}
          shadow={0.35}
          fadeEdges={0.16}
        />
      </div>
      <p className="hall__hint" aria-hidden="true">
        Arraste ou role · clique numa tela para abrir
      </p>
    </dialog>
  );
}

function ScreenPlate({ pen, shots, label, title, bg }: Screens) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState<number | null>(null);
  const plate = useRef<HTMLButtonElement>(null);
  const [from, setFrom] = useState<Box | null>(null);
  // deixa a gravura do fundo da galeria já baixada, para ela ser pintada desde o primeiro quadro
  useEffect(() => {
    const warm = () => {
      fetch(`./plates/${bg}.bg.pen.json`).catch(() => {});
      const im = new Image();
      im.src = `./plates/${bg}.jpg`;
    };
    const el = plate.current;
    if (!el) return;
    const io = new IntersectionObserver(es => {
      if (es.some(e => e.isIntersecting)) {
        warm();
        io.disconnect();
      }
    }, { rootMargin: '100% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [bg]);
  const show = () => {
    const r = plate.current?.getBoundingClientRect();
    if (r) setFrom({ t: r.top, r: window.innerWidth - r.right, b: window.innerHeight - r.bottom, l: r.left });
    setOpen(0);
  };
  usePen(ref, {
    name: pen,
    file: `${pen}.f.pen.json`,
    ar: 16 / 9,
    fit: 'slice',
    color: PEN_INK,
    paper: PARCHMENT,
    line: 0.9,
    hatchLine: 0.55,
    hatchAlpha: 0.5,
    gap: 4.5,
    streams: 7,
    // só o desenho: contornos e hachura, em tinta (sem revelar o print no fim)
    phases: { c: [0, 0.55], h: [0.35, 1], d: null }
  });
  return (
    <div className="engr engr--screens">
      <button ref={plate} type="button" className="engr__plate engr__open" style={{ aspectRatio: 16 / 9 }} onClick={show} aria-label={`${label}: abrir as telas em tamanho grande`}>
        <canvas ref={ref} className="pen engr__pen" />
      </button>
      <div className="engr__row">
        <p className="engr__credit">Fig. 1: {shots[0].cap}</p>
        <button type="button" className="engr__more" onClick={show}>
          Ver as {shots.length} telas <span aria-hidden="true">↗</span>
        </button>
      </div>
      {open !== null && <Lightbox title={title} shots={shots} bg={bg} from={from} onClose={() => setOpen(null)} />}
    </div>
  );
}

const TIMBURI_SCREENS: Screens = {
  pen: 'timburi-1',
  title: 'Turismo Timburi',
  bg: 'merian',
  label: 'Telas do Turismo Timburi',
  shots: [
    { src: './shots/timburi-1.jpg', cap: 'página inicial do portal' },
    { src: './shots/timburi-2.jpg', cap: 'pontos turísticos, com filtros por categoria' },
    { src: './shots/timburi-3.jpg', cap: 'mapa do município com os pontos marcados' },
    { src: './shots/timburi-4.jpg', cap: 'onde ficar e comer' },
    { src: './shots/timburi-5.jpg', cap: 'artesanato e artesãos locais' }
  ]
};

const BANCADA_SCREENS: Screens = {
  pen: 'bancada-1',
  title: 'Bancada',
  bg: 'amman',
  label: 'Telas do Bancada',
  shots: [
    { src: './shots/bancada-1.jpg', cap: 'fila da oficina e detalhe da ordem de serviço' },
    { src: './shots/bancada-2.jpg', cap: 'diagnóstico e orçamento' },
    { src: './shots/bancada-3.jpg', cap: 'link privado para o cliente acompanhar' },
    { src: './shots/bancada-4.jpg', cap: 'andamento do reparo até a entrega' }
  ]
};

function Haversine() {
  const id = useInk();
  // pontos fixos (pseudoaleatórios) num mesmo timestamp
  const pts = [
    [40, 60], [92, 150], [130, 44], [168, 210], [205, 120], [232, 128], [262, 70], [300, 182], [338, 96], [372, 220], [410, 140], [446, 58]
  ];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Pontos de um mesmo instante, janela de latitude e um par a menos de 20 metros">
      <Defs id={id} />
      <rect x="0" y="104" width="480" height="40" fill={`url(#${id}-r)`} opacity=".55" />
      <line x1="0" y1="104" x2="480" y2="104" stroke={RED} strokeDasharray="2 4" />
      <line x1="0" y1="144" x2="480" y2="144" stroke={RED} strokeDasharray="2 4" />
      <text x="8" y="97" fill={RED} fontSize="14" style={ITAL}>janela de latitude</text>
      {pts.map(([x, y], i) => {
        const pair = i === 4 || i === 5;
        // cada posição é uma estrela de quatro pontas, a mesma do cursor do site
        const size = pair ? 15 : 12;
        return (
          <path
            key={i}
            d={STAR}
            transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}
            fill={pair ? RED : INK}
            opacity={y > 104 && y < 144 ? 1 : 0.45}
          />
        );
      })}
      <circle cx="218.5" cy="124" r="30" fill="none" stroke={RED} strokeWidth="1" className="pulse-ring" />
      <line x1="205" y1="120" x2="232" y2="128" stroke={RED} strokeWidth="1.4" />
      <text x="254" y="168" fill={RED} fontSize="14" style={ITAL}>d &lt; 20 m: encontro</text>
      <text x="8" y="258" fill={INK} fontSize="15" style={ITAL}>a = sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2)</text>
      <text x="8" y="277" fill={SOFT} fontSize="14" style={ITAL}>d = 2R · asin(√a),  R = 6.371.000 m</text>
    </svg>
  );
}

function Transport() {
  const id = useInk();
  const o = [60, 140, 220];
  const d = [40, 106, 172, 238];
  const flows: [number, number, number][] = [
    [0, 0, 5], [0, 1, 2], [1, 1, 4], [1, 2, 6], [2, 2, 1], [2, 3, 5]
  ];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Diagrama de fluxo entre três origens e quatro destinos">
      <Defs id={id} />
      {flows.map(([a, b, w], i) => {
        const p = `M118 ${o[a]} C 220 ${o[a]}, 260 ${d[b]}, 362 ${d[b]}`;
        return (
          <g key={i}>
            <path d={p} fill="none" stroke={RED} strokeWidth={w} opacity=".18" />
            <path d={p} fill="none" stroke={INK} strokeWidth=".6" opacity=".55" />
            <path d={p} fill="none" stroke={RED} strokeWidth="1.6" strokeLinecap="round" className="flow" style={{ animationDelay: `${i * -0.3}s` }} />
          </g>
        );
      })}
      {o.map((y, i) => (
        <g key={i}>
          <Box id={id} x={34} y={y - 16} w={84} h={32} />
          <text x="76" y={y + 5} textAnchor="middle" fill={INK} fontSize="15" style={ITAL}>
            origem {i + 1}
          </text>
        </g>
      ))}
      {d.map((y, i) => (
        <g key={i}>
          <Box id={id} x={362} y={y - 14} w={84} h={28} />
          <text x="404" y={y + 5} textAnchor="middle" fill={INK} fontSize="15" style={ITAL}>
            destino {i + 1}
          </text>
        </g>
      ))}
      <text x="34" y="276" fill={INK} fontSize="15" style={ITAL}>min Σᵢ Σⱼ cᵢⱼ · xᵢⱼ   s.a. oferta e demanda</text>
    </svg>
  );
}

function Workflow() {
  const id = useInk();
  const steps = ['Entrada', 'Diagnóstico', 'Orçamento', 'Andamento', 'Entrega'];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Ordem de serviço passando da entrada até a entrega, com versões de orçamento">
      <Defs id={id} />
      <line x1="40" y1="110" x2="440" y2="110" stroke={INK} strokeWidth=".8" opacity=".45" />
      <line x1="40" y1="113" x2="440" y2="113" stroke={INK} strokeWidth=".5" opacity=".3" />
      <line x1="40" y1="110" x2="440" y2="110" stroke={RED} strokeWidth="2" className="draw-line" />
      {steps.map((s, i) => {
        const x = 40 + i * 100;
        return (
          <g key={s}>
            <Node x={x} y={110} r={9} red={i === 2} />
            <text x={x} y={i % 2 ? 150 : 80} textAnchor="middle" fill={i === 2 ? RED : INK} fontSize="15" style={ITAL}>
              {s}
            </text>
          </g>
        );
      })}
      <path d="M240 122 C 240 140, 232 150, 226 166" fill="none" stroke={RED} strokeWidth=".8" strokeDasharray="2 3" />
      {['v1', 'v2', 'v3'].map((v, i) => (
        <Folio key={v} id={id} x={190 + i * 14} y={168 + i * 10} w={76} h={52} label={v} red={i === 2} dim={i < 2} />
      ))}
      <text x="40" y="276" fill={SOFT} fontSize="15" style={ITAL}>o cliente responde pelo link privado</text>
    </svg>
  );
}

function Tenants() {
  const id = useInk();
  const names = ['Clínica A', 'Clínica B', 'Clínica C'];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Três clínicas isoladas consumindo a mesma API">
      <Defs id={id} />
      {names.map((n, i) => {
        const x = 20 + i * 152;
        return <path key={n} d={`M240 58 C 240 88, ${x + 66} 80, ${x + 66} 106`} stroke={RED} strokeWidth=".9" fill="none" opacity=".8" />;
      })}
      <Box id={id} x={162} y={14} w={156} h={44} red />
      <text x="240" y="41" textAnchor="middle" fill={RED} fontSize="13" style={CAPS}>
        Cliente HTTP
      </text>
      {names.map((n, i) => {
        const x = 20 + i * 152;
        return (
          <g key={n}>
            <Box id={id} x={x} y={106} w={132} h={140} />
            <text x={x + 14} y={133} fill={INK} fontSize="17" style={ITAL}>
              {n}
            </text>
            <line x1={x + 14} y1={142} x2={x + 118} y2={142} stroke={INK} strokeWidth=".6" />
            {[0, 1, 2, 3].map(r => (
              <line key={r} x1={x + 14} y1={160 + r * 20} x2={x + 14 + 100 - r * 16} y2={160 + r * 20} stroke={r === 0 ? RED : FAINT} strokeWidth={r === 0 ? 2.2 : 1.6} strokeLinecap="round" />
            ))}
          </g>
        );
      })}
      {/* as fronteiras entre as clínicas */}
      {[1, 2].map(i => (
        <line key={i} x1={20 + i * 152 - 10} y1="100" x2={20 + i * 152 - 10} y2="256" stroke={RED} strokeWidth=".7" strokeDasharray="1.5 3.5" />
      ))}
      <text x="20" y="276" fill={SOFT} fontSize="15" style={ITAL}>nenhum dado cruza a fronteira</text>
    </svg>
  );
}

function Stepper() {
  const id = useInk();
  const s = ['Dados', 'Identidade', 'Redes', 'E-sports'];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Cadastro em quatro etapas">
      <Defs id={id} />
      {s.map((label, i) => {
        const x = 30 + i * 112;
        const on = i < 3;
        return (
          <g key={label}>
            <Box id={id} x={x} y={86} w={96} h={96} red={on} fill={on ? 'r' : undefined} />
            <text x={x + 14} y="124" fill={on ? RED : INK} fontSize="30" style={{ fontFamily: "'Gloock', serif" }}>
              {i + 1}
            </text>
            <text x={x + 14} y="170" fill={INK} fontSize="15" style={ITAL}>
              {label}
            </text>
          </g>
        );
      })}
      <line x1="30" y1="216" x2="462" y2="216" stroke={INK} strokeWidth=".8" opacity=".45" />
      <rect x="30" y="214.5" width="320" height="3" fill={RED} className="grow-bar" />
      <text x="30" y="250" fill={SOFT} fontSize="15" style={ITAL}>etapa 3 de 4</text>
    </svg>
  );
}

function Stock() {
  const id = useInk();
  const bars = [62, 38, 8, 51, 27, 5, 44];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Barras de estoque com dois itens abaixo de 10 unidades em destaque">
      <Defs id={id} />
      <line x1="30" y1="214" x2="450" y2="214" stroke={INK} strokeWidth="1" />
      <line x1="30" y1={214 - 10 * 2.6} x2="450" y2={214 - 10 * 2.6} stroke={RED} strokeDasharray="2 4" />
      <text x="452" y={214 - 10 * 2.6 - 7} textAnchor="end" fill={RED} fontSize="14" style={ITAL}>
        limite 10
      </text>
      {bars.map((b, i) => {
        const low = b < 10;
        return (
          <rect key={i} x={46 + i * 58} y={214 - b * 2.6} width="34" height={b * 2.6} fill={`url(#${id}-${low ? 'r' : 'h'})`} stroke={low ? RED : INK} strokeWidth=".9" className="rise" style={{ animationDelay: `${i * 0.08}s` }} />
        );
      })}
      <text x="30" y="250" fill={SOFT} fontSize="15" style={ITAL}>2 itens pedindo reposição</text>
    </svg>
  );
}

function Portal() {
  const id = useInk();
  // duas frentes, uma base: o visitante lê sem conta; o parceiro entra e edita o que é dele
  const pages = ['Pontos turísticos', 'Serviços', 'Eventos', 'Guias', 'Artesanato'];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label="Visitantes leem o portal sem conta; parceiros entram e editam o próprio conteúdo; os dois usam a mesma base no Supabase">
      <Defs id={id} />
      <text x="20" y="24" fill={SOFT} fontSize="11" style={CAPS}>
        Visitante · sem conta
      </text>
      {/* o índice do portal, como o sumário de um livro */}
      <line x1="20" y1="34" x2="180" y2="34" stroke={INK} strokeWidth=".6" />
      {pages.map((t, i) => (
        <g key={t}>
          <text x="20" y={56 + i * 26} fill={INK} fontSize="15" style={ITAL}>
            {t}
          </text>
          <line x1="138" y1={53 + i * 26} x2="170" y2={53 + i * 26} stroke={FAINT} strokeDasharray="1 3" />
          <path d={`M176 ${49 + i * 26} l3 4 l-3 4 l-3 -4 Z`} fill={INK} opacity=".6" />
        </g>
      ))}
      <line x1="20" y1="174" x2="180" y2="174" stroke={INK} strokeWidth=".6" />

      <text x="460" y="24" textAnchor="end" fill={RED} fontSize="11" style={CAPS}>
        Parceiro · login
      </text>
      <Box id={id} x={300} y={36} w={160} h={140} red />
      {['Gestor', 'Guia', 'Artesão'].map((t, i) => (
        <g key={t}>
          <Node x={324} y={66 + i * 40} r={5} red />
          <text x="340" y={71 + i * 40} fill={INK} fontSize="15" style={ITAL}>
            {t}
          </text>
          <text x="446" y={71 + i * 40} textAnchor="end" fill={RED} fontSize="13" style={ITAL}>
            edita
          </text>
        </g>
      ))}

      <path d="M100 178 C 100 200, 170 198, 190 210" stroke={INK} fill="none" opacity=".5" strokeDasharray="2 4" />
      <path d="M380 182 C 380 200, 312 198, 292 210" stroke={RED} fill="none" opacity=".45" />
      <path d="M380 182 C 380 200, 312 198, 292 210" stroke={RED} strokeWidth="2" strokeLinecap="round" fill="none" className="flow" />
      <Box id={id} x={150} y={210} w={180} h={44} />
      <text x="240" y="230" textAnchor="middle" fill={INK} fontSize="12" style={CAPS}>
        Supabase
      </text>
      <text x="240" y="246" textAnchor="middle" fill={SOFT} fontSize="13" style={ITAL}>
        Postgres · auth · arquivos
      </text>
      <text x="20" y="276" fill={SOFT} fontSize="15" style={ITAL}>ler é livre; editar, só o que é seu</text>
    </svg>
  );
}

export default function ProjectVisual({ type }: { type: Visual }) {
  switch (type) {
    case 'haversine':
      return <Haversine />;
    case 'transport':
      return <Transport />;
    case 'workflow':
      return <ScreenPlate {...BANCADA_SCREENS} />;
    case 'tenants':
      return <Engraving {...MINDFLOW} />;
    case 'stepper':
      return <Stepper />;
    case 'stock':
      return <Stock />;
    case 'portal':
      return <ScreenPlate {...TIMBURI_SCREENS} />;
  }
}
