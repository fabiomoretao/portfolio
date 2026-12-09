import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { usePen, INK as PEN_INK, PARCHMENT, CHALK, type Crop } from './Plate';
import { gsap } from 'gsap';
import CircularGallery from './reactbits/CircularGallery/CircularGallery';
import { tr } from '../i18n';

/* A prancha de cada projeto, no estilo do livro (tinta sobre o papel, carmim só como rubrica):
     Turismo Timburi, Bancada e MindFlow → a primeira tela desenhada a bico de pena, com a galeria das telas
     Detecção de Encontros               → diagrama do algoritmo (Haversine) */

const INK = '#1a1712';
const SOFT = 'rgba(26,23,18,.62)';
const RED = '#b3061f';
const SERIF = "'Cormorant Garamond', Garamond, Georgia, serif";
const ITAL: CSSProperties = { fontFamily: SERIF, fontStyle: 'italic', fontWeight: 600 };

// a estrela de quatro pontas do site (cursor, marca do nome), num quadro de 24 × 24
const STAR = 'M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z';

const useInk = () => 'pv' + useId().replace(/[^a-zA-Z0-9]/g, '');

// hachura diagonal em carmim (a faixa da janela de latitude)
function Defs({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={`${id}-r`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <line x1="0" y1="0" x2="0" y2="4" stroke={RED} strokeWidth=".8" opacity=".75" />
      </pattern>
    </defs>
  );
}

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
  amman: { ar: 1224 / 1640, crop: [0.02, 0.02, 0.98, 0.95] },
  aquedutos: { ar: 1920 / 1360, crop: [0.02, 0.2, 0.98, 0.84] },
  celeste: { ar: 1, crop: [0, 0, 1, 1] }
};

// o vídeo de cada projeto funcionando (public/videos), aberto na mesma sala da galeria
type Film = { src: string; poster: string; cap: string; bg: string };
const FILMS: Record<string, Film> = {
  timburi: { src: './videos/timburi.mp4', poster: './videos/timburi.jpg', bg: 'merian', cap: tr('O portal pelo visitante: mapa, pontos turísticos, guias, artesanato e eventos', "The portal from the visitor's side: map, attractions, guides, crafts and events") },
  bancada: { src: './videos/bancada.mp4', poster: './videos/bancada.jpg', bg: 'amman', cap: tr('Da entrada à entrega: orçamento, revisão pedida pelo cliente, aprovação e reparo', 'From intake to delivery: quote, revision requested by the customer, approval and repair') },
  mindflow: { src: './videos/mindflow.mp4', poster: './videos/mindflow.jpg', bg: 'aquedutos', cap: tr('Cadastro de paciente com a primeira sessão, agenda e financeiro (API simulada)', 'Registering a patient with their first session, schedule and finances (mock API)') },
  encontros: { src: './videos/encontros.mp4', poster: './videos/encontros.jpg', bg: 'celeste', cap: tr('Dataset conferido com o gabarito e 1 milhão de registros em 0,3 s', 'Dataset checked against the answer key, and 1 million records in 0.3 s') }
};

const rectOf = (el: Element | null): Box | null => {
  const r = el?.getBoundingClientRect();
  return r ? { t: r.top, r: window.innerWidth - r.right, b: window.innerHeight - r.bottom, l: r.left } : null;
};

function Lightbox({ title, shots, film, bg, from, onClose }: { title: string; shots?: Shot[]; film?: Film; bg: string; from: Box | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<'from' | 'in' | 'out'>('from');
  const closing = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  // o vídeo começa quando a sala termina de abrir e para ao fechar
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (state === 'in') {
      const t = window.setTimeout(() => v.play().catch(() => {}), 900);
      return () => window.clearTimeout(t);
    }
    if (state === 'out') v.pause();
  }, [state]);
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
  const items = (shots ?? []).map((s, i) => ({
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
      aria-label={film ? `${title}: ${tr('vídeo', 'video')}` : `${title}: ${tr('telas', 'screens')}`}
      style={{ '--t': `${box.t}px`, '--r': `${box.r}px`, '--b': `${box.b}px`, '--l': `${box.l}px` } as CSSProperties}
    >
      {/* ao fundo, a gravura da época desenhada a giz enquanto a sala abre, como o mapa do céu no hero */}
      <div className="hall__bg" aria-hidden="true">
        <canvas ref={bgRef} className="pen hall__pen" />
      </div>
      <header className="hall__top">
        <p className="hall__title">{title}</p>
        <button type="button" className="hall__close" onClick={close}>
          {tr('Fechar', 'Close')} <span aria-hidden="true">✕</span>
        </button>
      </header>
      {film ? (
        <figure className="hall__gallery hall__film">
          {/* sem som: começa sozinho quando a sala termina de abrir e repete */}
          <video ref={videoRef} src={film.src} poster={film.poster} muted loop playsInline controls preload="auto" />
          <figcaption>{film.cap}</figcaption>
        </figure>
      ) : (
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
      )}
      {!film && (
        <p className="hall__hint" aria-hidden="true">
          {tr('Arraste ou role · clique numa tela para abrir', 'Drag or scroll · click a screen to open it')}
        </p>
      )}
    </dialog>
  );
}

// "Ver em vídeo": abre o vídeo do projeto na sala, crescendo a partir da prancha
function FilmButton({ id, title, anchor }: { id: string; title: string; anchor: { current: Element | null } }) {
  const film = FILMS[id];
  const [from, setFrom] = useState<Box | null | undefined>(undefined);
  if (!film) return null;
  return (
    <>
      <button type="button" className="engr__more engr__film" onClick={() => setFrom(rectOf(anchor.current))}>
        {tr('Ver em vídeo', 'Watch video')} <span aria-hidden="true">▶</span>
      </button>
      {from !== undefined && <Lightbox title={title} film={film} bg={film.bg} from={from} onClose={() => setFrom(undefined)} />}
    </>
  );
}

function ScreenPlate({ pen, shots, label, title, bg, id }: Screens & { id: string }) {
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
    setFrom(rectOf(plate.current));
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
      <button ref={plate} type="button" className="engr__plate engr__open" style={{ aspectRatio: 16 / 9 }} onClick={show} aria-label={`${label}: ${tr('abrir as telas em tamanho grande', 'open the screens full size')}`}>
        <canvas ref={ref} className="pen engr__pen" />
      </button>
      <div className="engr__row">
        <p className="engr__credit">Fig. 1: {shots[0].cap}</p>
        <span className="engr__links">
          <button type="button" className="engr__more" onClick={show}>
            {tr(`Ver as ${shots.length} telas`, `See all ${shots.length} screens`)} <span aria-hidden="true">↗</span>
          </button>
          <FilmButton id={id} title={title} anchor={plate} />
        </span>
      </div>
      {open !== null && <Lightbox title={title} shots={shots} bg={bg} from={from} onClose={() => setOpen(null)} />}
    </div>
  );
}

const TIMBURI_SCREENS: Screens = {
  pen: 'timburi-1',
  title: 'Turismo Timburi',
  bg: 'merian',
  label: tr('Telas do Turismo Timburi', 'Turismo Timburi screens'),
  shots: [
    { src: './shots/timburi-1.jpg', cap: tr('página inicial do portal', 'portal home page') },
    { src: './shots/timburi-2.jpg', cap: tr('pontos turísticos, com filtros por categoria', 'attractions, with category filters') },
    { src: './shots/timburi-3.jpg', cap: tr('mapa do município com os pontos marcados', 'map of the town with the places marked') },
    { src: './shots/timburi-4.jpg', cap: tr('onde ficar e comer', 'where to stay and eat') },
    { src: './shots/timburi-5.jpg', cap: tr('artesanato e artesãos locais', 'local crafts and artisans') }
  ]
};

const MINDFLOW_SCREENS: Screens = {
  pen: 'mindflow-1',
  title: 'MindFlow',
  bg: 'aquedutos',
  label: tr('Telas do MindFlow', 'MindFlow screens'),
  shots: [
    { src: './shots/mindflow-1.jpg', cap: tr('painel da clínica: indicadores e agenda do dia', "clinic dashboard: metrics and today's schedule") },
    { src: './shots/mindflow-2.jpg', cap: tr('pacientes, com busca e situação do cadastro', 'patients, with search and registration status') },
    { src: './shots/mindflow-3.jpg', cap: tr('cadastro em etapas, já agendando a primeira sessão', 'step-by-step registration, already booking the first session') },
    { src: './shots/mindflow-4.jpg', cap: tr('agenda com calendário e pagamentos pendentes', 'schedule with calendar and pending payments') },
    { src: './shots/mindflow-5.jpg', cap: tr('financeiro: receitas, despesas e lucro do período', 'finances: income, expenses and profit for the period') }
  ]
};

const BANCADA_SCREENS: Screens = {
  pen: 'bancada-1',
  title: 'Bancada',
  bg: 'amman',
  label: tr('Telas do Bancada', 'Bancada screens'),
  shots: [
    { src: './shots/bancada-1.jpg', cap: tr('fila da oficina e detalhe da ordem de serviço', 'workshop queue and work order details') },
    { src: './shots/bancada-2.jpg', cap: tr('diagnóstico e orçamento', 'diagnosis and quote') },
    { src: './shots/bancada-3.jpg', cap: tr('link privado para o cliente acompanhar', 'private link for the customer to follow along') },
    { src: './shots/bancada-4.jpg', cap: tr('andamento do reparo até a entrega', 'repair progress through to delivery') }
  ]
};

function Haversine() {
  const plate = useRef<HTMLDivElement>(null);
  return (
    <div className="engr engr--diagram">
      <div ref={plate}>
        <HaversineDiagram />
      </div>
      <div className="engr__row">
        <p className="engr__credit">Fig. 1: {tr('pontos de um mesmo instante e a janela de latitude', 'points at the same instant and the latitude window')}</p>
        <FilmButton id="encontros" title={tr('Detecção de Encontros', 'Encounter Detection')} anchor={plate} />
      </div>
    </div>
  );
}

function HaversineDiagram() {
  const id = useInk();
  // pontos fixos (pseudoaleatórios) num mesmo timestamp
  const pts = [
    [40, 60], [92, 150], [130, 44], [168, 210], [205, 120], [232, 128], [262, 70], [300, 182], [338, 96], [372, 220], [410, 140], [446, 58]
  ];
  return (
    <svg viewBox="0 0 480 280" role="img" aria-label={tr('Pontos de um mesmo instante, janela de latitude e um par a menos de 20 metros', 'Points at the same instant, the latitude window and a pair less than 20 meters apart')}>
      <Defs id={id} />
      <rect x="0" y="104" width="480" height="40" fill={`url(#${id}-r)`} opacity=".55" />
      <line x1="0" y1="104" x2="480" y2="104" stroke={RED} strokeDasharray="2 4" />
      <line x1="0" y1="144" x2="480" y2="144" stroke={RED} strokeDasharray="2 4" />
      <text x="8" y="97" fill={RED} fontSize="14" style={ITAL}>{tr('janela de latitude', 'latitude window')}</text>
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
      <text x="254" y="168" fill={RED} fontSize="14" style={ITAL}>d &lt; 20 m: {tr('encontro', 'encounter')}</text>
      <text x="8" y="258" fill={INK} fontSize="15" style={ITAL}>a = sin²(Δφ/2) + cos φ₁ · cos φ₂ · sin²(Δλ/2)</text>
      <text x="8" y="277" fill={SOFT} fontSize="14" style={ITAL}>d = 2R · asin(√a),  R = {tr('6.371.000', '6,371,000')} m</text>
    </svg>
  );
}

// a prancha de cada projeto, pelo id do projeto (data.ts)
export default function ProjectVisual({ id }: { id: string }) {
  switch (id) {
    case 'timburi':
      return <ScreenPlate {...TIMBURI_SCREENS} id="timburi" />;
    case 'bancada':
      return <ScreenPlate {...BANCADA_SCREENS} id="bancada" />;
    case 'mindflow':
      return <ScreenPlate {...MINDFLOW_SCREENS} id="mindflow" />;
    case 'encontros':
      return <Haversine />;
    default:
      return null;
  }
}
