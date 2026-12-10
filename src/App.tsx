import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import Statue from './components/Statue';
import Cursor from './components/Cursor';
import Plate, { usePen, CHALK } from './components/Plate';
import Torn from './components/Torn';
import Window from './components/Window';
import { bootDone, onSiteReady } from './lib/boot';
import ProjectVisual from './components/ProjectVisual';
import EchoText from './components/reactbits/EchoText/EchoText';
import LightRays from './components/reactbits/LightRays/LightRays';
import ScrollReveal from './components/reactbits/ScrollReveal/ScrollReveal';
import SpotlightCard from './components/reactbits/SpotlightCard/SpotlightCard';
import ClickSpark from './components/reactbits/ClickSpark/ClickSpark';
import { chapters, cvHref, path, profile, projects, stackGroups } from './data';
import type { Chapter, Project } from './data';
import { tr } from './i18n';

gsap.registerPlugin(ScrollTrigger);

const ACCENT = '#b3061f';

function Star({ size = 14 }: { size?: number }) {
  return (
    <svg className="star" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" fill="currentColor" />
    </svg>
  );
}

function Nav() {
  return (
    <header className="nav">
      <a href="#inicio" className="nav__brand">
        <Star size={12} /> Fábio Moretão
      </a>
      <nav aria-label={tr('Seções', 'Sections')}>
        <a href="#cap-1">{tr('Sobre', 'About')}</a>
        <a href="#cap-2">{tr('Projetos', 'Projects')}</a>
        <a href="#cap-3">{tr('Contato', 'Contact')}</a>
      </nav>
    </header>
  );
}

/**
 * O céu do norte de Dürer (1515) atrás da estátua.
 * Na abertura a caneta traça o mapa; depois ele se apaga quase todo no escuro
 * e só aparece nítido onde a luz do cursor passa (no celular, uma luz passeia sozinha).
 */
// figuras do mapa de Dürer (centro x, y e raio, em fração da imagem) que acendem de tempos em tempos
const FIGURES: [number, number, number][] = [
  [0.11, 0.57, 0.09], // Leão
  [0.27, 0.52, 0.1], // Ursa Maior
  [0.68, 0.36, 0.1], // Pégaso
  [0.73, 0.25, 0.07], // Peixes
  [0.83, 0.53, 0.08], // Capricórnio
  [0.44, 0.14, 0.08], // Áries
  [0.09, 0.45, 0.06], // Câncer
  [0.57, 0.63, 0.07], // Águia
  [0.66, 0.52, 0.05] // Golfinho
];
const POLE = [0.455, 0.505];
// a luz do hero (a mesma que acende o céu e o mármore), em coordenadas da tela;
// r é o raio da claridade que se espalha na rolagem até o hero virar pergaminho
const heroLight = { x: -9999, y: -9999, r: 0, lx: -9999, ly: -9999 };

/** Põe a claridade (um disco de 1024 px, ver .hero__light) no lugar e no tamanho da luz,
 *  só com transform: o navegador compõe, sem repintar o degradê. */
let lightEl: HTMLElement | null = null;
function placeLight() {
  if (!lightEl || !lightEl.isConnected) lightEl = document.querySelector<HTMLElement>('.hero__light');
  if (!lightEl) return;
  const on = heroLight.r > 1;
  lightEl.style.visibility = on ? 'visible' : 'hidden';
  if (on) lightEl.style.transform = `translate3d(${heroLight.lx.toFixed(1)}px, ${heroLight.ly.toFixed(1)}px, 0) scale(${(heroLight.r / 512).toFixed(4)})`;
}

/** A luz cobre a estátua: a estátua some onde a claridade já é papel (máscara inversa da luz),
 *  e o nome, que fica por cima, continua legível. */
function maskStatue() {
  const st = document.querySelector<HTMLElement>('.hero__statue');
  if (!st) return;
  const on = heroLight.r > 1;
  st.classList.toggle('is-lighting', on);
  if (!on) return;
  const rect = st.getBoundingClientRect();
  const sc = rect.width / (st.offsetWidth || 1);
  st.style.setProperty('--mx', `${((heroLight.x - rect.left) / sc).toFixed(1)}px`);
  st.style.setProperty('--my', `${((heroLight.y - rect.top) / sc).toFixed(1)}px`);
  st.style.setProperty('--mr', `${(heroLight.r / sc).toFixed(1)}px`);
}
const FLARE = 'rgb(206, 104, 117)'; // bordô suave: as figuras que acendem sozinhas

// o anel graduado em bordô, fixo, enquanto o céu gira por baixo (como num astrolábio)
const RING = (() => {
  const cx = 455, cy = 505, R = 448; // na borda do mapa, onde ele some no escuro
  let d = '';
  for (let i = 0; i < 72; i++) {
    const a = (i * 5 * Math.PI) / 180;
    const r0 = R - (i % 6 === 0 ? 20 : 9);
    const c = Math.cos(a), s = Math.sin(a);
    d += `M${(cx + c * r0).toFixed(1)} ${(cy + s * r0).toFixed(1)}L${(cx + c * R).toFixed(1)} ${(cy + s * R).toFixed(1)}`;
  }
  return { cx, cy, R, d };
})();

// a imagem branca sobre preto vira linhas bordô (multiplica pela cor); com screen, o preto some
function tint(src: string, color: string) {
  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      c.toBlob(b => (b ? resolve(URL.createObjectURL(b)) : reject()), 'image/jpeg', 0.9);
    };
    img.onerror = reject;
    img.src = src;
  });
}

function Sky() {
  const skyRef = useRef<HTMLDivElement>(null);
  const rotRef = useRef<HTMLDivElement>(null);
  const penRef = useRef<HTMLCanvasElement>(null);
  const litRef = useRef<HTMLImageElement>(null);
  const glintRef = useRef<HTMLImageElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  usePen(penRef, {
    name: 'celeste',
    ar: 1,
    color: CHALK,
    line: 0.8,
    lineAlpha: 0.9,
    streams: 10,
    phases: { c: [0, 0.72], h: null, d: [0.62, 1] }
  });

  useEffect(() => {
    const sky = skyRef.current;
    const rot = rotRef.current;
    const canvas = penRef.current as (HTMLCanvasElement & { pen?: { set: (p: number) => void } }) | null;
    const lit = litRef.current;
    const glint = glintRef.current;
    const ring = ringRef.current;
    if (!sky || !rot || !canvas || !lit || !glint || !ring) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hero = sky.closest<HTMLElement>('.hero')!;

    // a luz do cursor acende o mapa em branco; as figuras que acendem sozinhas usam a versão bordô
    let url = '';
    lit.src = './plates/celeste.jpg';
    tint('./plates/celeste.jpg', FLARE)
      .then(u => {
        url = u;
        glint.src = u;
      })
      .catch(() => {});

    // o céu gira devagar em volta do polo (que fica no rosto da estátua)
    const SPEED = 0.7; // graus por segundo
    let ang = 0;
    let px = -9999;
    let py = -9999;
    const apply = () => {
      const w = sky.clientWidth;
      const h = sky.clientHeight;
      const cx = POLE[0] * w;
      const cy = POLE[1] * h;
      // a luz é medida na tela; dentro do céu girado, desfaz o giro
      const a = (-ang * Math.PI) / 180;
      const dx = px - cx;
      const dy = py - cy;
      rot.style.transform = `rotate(${ang}deg)`;
      // variáveis só no elemento que as usa: recalcular o estilo de um elemento, não do hero inteiro
      lit.style.setProperty('--mx', `${(cx + dx * Math.cos(a) - dy * Math.sin(a)).toFixed(1)}px`);
      lit.style.setProperty('--my', `${(cy + dx * Math.sin(a) + dy * Math.cos(a)).toFixed(1)}px`);
    };
    const put = (x: number, y: number) => {
      // com a claridade da rolagem crescendo, o céu para (ele só esmaece e some):
      // girar e mover a luz do mapa por baixo dela é trabalho que não se vê
      if (heroLight.r > 1) return;
      const r = sky.getBoundingClientRect();
      px = x - r.left;
      py = y - r.top;
      apply();
    };

    // abertura: o mapa é traçado, o anel se desenha e depois o traço some no escuro
    const proxy = { p: reduce ? 1 : 0 };
    const ringParts = ring.querySelectorAll<SVGGeometryElement>('[pathLength]');
    const intro = reduce
      ? null
      : gsap
          .timeline({ delay: 0.5, paused: true })
          .fromTo(canvas, { opacity: 0.75 }, { opacity: 0.75, duration: 0 })
          .fromTo(ringParts, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 3.2, ease: 'power2.inOut', stagger: 0.25 }, 0.6)
          .to(proxy, { p: 1, duration: 3.6, ease: 'power1.inOut', onUpdate: () => canvas.pen?.set(proxy.p) }, 0)
          .to(canvas, { opacity: 0.2, duration: 1.8, ease: 'power2.inOut' }, 3.2);
    if (reduce) gsap.set(ringParts, { strokeDashoffset: 0 });
    // a abertura começa quando a tela de carregamento sai; ela espera os traços do céu
    const offIntro = onSiteReady(() => intro?.play());
    const skyWait = window.setInterval(() => {
      if (!(canvas.pen as { isReady?: boolean } | undefined)?.isReady) return;
      window.clearInterval(skyWait);
      bootDone('sky');
    }, 100);

    // de tempos em tempos uma figura (um animal, um signo) acende em bordô e tremula como vela
    const order = FIGURES.map((_, i) => i).sort(() => Math.random() - 0.5);
    let gi = 0;
    const flare = () => {
      const [x, y, r] = FIGURES[order[gi++ % order.length]];
      glint.style.setProperty('--fx', `${x * 100}%`);
      glint.style.setProperty('--fy', `${y * 100}%`);
      glint.style.setProperty('--fr', `${r * 100}%`);
      gsap
        .timeline()
        .fromTo(glint, { opacity: 0 }, { opacity: 0.85, duration: 1, ease: 'sine.out' })
        .to(glint, { opacity: 0.5, duration: 0.12, ease: 'none' })
        .to(glint, { opacity: 0.9, duration: 0.2, ease: 'none' })
        .to(glint, { opacity: 0.6, duration: 0.1, ease: 'none' })
        .to(glint, { opacity: 0.85, duration: 0.25, ease: 'none' })
        .to(glint, { opacity: 0, duration: 1.8, ease: 'sine.inOut' }, '+=0.6');
    };
    const flares = reduce ? null : gsap.timeline({ delay: 4.5, repeat: -1, repeatDelay: 4.6 }).call(flare).to({}, { duration: 1 });

    // a luz: o cursor no desktop; no toque, uma luz que passeia devagar
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    // com o mouse parado por um tempo, a luz larga o cursor e volta a passear sozinha
    const IDLE = 2500;
    let mx = 0;
    let my = 0;
    let lastMove = -Infinity;
    const cur = { x: NaN, y: NaN };
    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      lastMove = performance.now();
      if (reduce) put(mx, my);
    };
    if (hover) hero.addEventListener('pointermove', onMove, { passive: true });

    let raf = 0;
    let last = 0;
    let t0 = 0;
    let visible = true;
    const tick = (t: number) => {
      raf = 0;
      if (!visible) return;
      // sem o mouse mexendo, o céu gira e a luz passeia devagar: 30 quadros por segundo bastam
      if (last && t - last < 31 && (!hover || t - lastMove > IDLE)) {
        raf = requestAnimationFrame(tick);
        return;
      }
      if (!t0) t0 = t;
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t;
      if (heroLight.r <= 1) ang -= SPEED * dt;
      // o mesmo passeio da luz da estátua (Statue.tsx), para a luz do céu e a do mármore andarem juntas
      const k = t / 1000;
      const r = hero.getBoundingClientRect();
      const idle = !hover || t - lastMove > IDLE;
      const tx = idle ? r.left + r.width * (0.5 + 0.375 * Math.sin(k * 0.35)) : mx;
      const ty = idle ? r.top + r.height * (0.5 + 0.5 * (-0.55 + 0.3 * Math.sin(k * 0.23 + 1))) : my;
      if (Number.isNaN(cur.x)) {
        cur.x = tx;
        cur.y = ty;
      }
      const f = idle ? 0.035 : 0.25;
      cur.x += (tx - cur.x) * f;
      cur.y += (ty - cur.y) * f;
      put(cur.x, cur.y);
      // a claridade da rolagem nasce de onde a luz está (ver .hero__light)
      heroLight.x = cur.x;
      heroLight.y = cur.y;
      if (heroLight.r > 1) maskStatue();
      const sc = r.width / (hero.offsetWidth || 1);
      heroLight.lx = (cur.x - r.left) / sc;
      heroLight.ly = (cur.y - r.top) / sc;
      if (heroLight.r > 1) placeLight();
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = 0;
      if (visible && !reduce && !raf) raf = requestAnimationFrame(tick);
      if (flares) visible ? flares.resume() : flares.pause();
    });
    io.observe(hero);

    return () => {
      offIntro();
      window.clearInterval(skyWait);
      intro?.kill();
      flares?.kill();
      gsap.killTweensOf(glint);
      cancelAnimationFrame(raf);
      io.disconnect();
      hero.removeEventListener('pointermove', onMove);
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  return (
    <div className="hero__sky" ref={skyRef} aria-hidden="true">
        <div className="hero__sky-rot" ref={rotRef}>
          <canvas ref={penRef} className="pen hero__sky-pen" />
          <img ref={litRef} className="hero__sky-lit" alt="" decoding="async" />
          <img ref={glintRef} className="hero__sky-glint" alt="" decoding="async" />
        </div>
        <svg className="hero__sky-ring" ref={ringRef} viewBox="0 0 1000 1000">
          <circle cx={RING.cx} cy={RING.cy} r={RING.R} pathLength={1} />
          <circle cx={RING.cx} cy={RING.cy} r={RING.R - 26} pathLength={1} />
          <path d={RING.d} pathLength={1} />
        </svg>
    </div>
  );
}

// Paralaxe do hero: com o mouse, as camadas se deslocam em profundidades diferentes
// (a estátua na frente se move mais, o nome no meio, o céu ao fundo quase nada).
// Estátua e nome usam x/y do GSAP (o GSAP já anima esses elementos na rolagem);
// o céu usa a variável CSS --px/--py.
function useHeroParallax() {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>('.hero');
    const statue = document.querySelector<HTMLElement>('.hero__statue');
    const type = document.querySelector<HTMLElement>('.hero__type');
    if (!hero || !statue || !type) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const opts = { duration: 1.1, ease: 'power3.out' };
    const sx = gsap.quickTo(statue, 'x', opts);
    const sy = gsap.quickTo(statue, 'y', opts);
    const tx = gsap.quickTo(type, 'x', opts);
    const ty = gsap.quickTo(type, 'y', opts);
    const sky = { x: 0, y: 0 };
    const kx = gsap.quickTo(sky, 'x', { ...opts, onUpdate: () => paint() });
    const ky = gsap.quickTo(sky, 'y', opts);
    const skyEl = hero.querySelector<HTMLElement>('.hero__sky');
    const paint = () => {
      skyEl?.style.setProperty('--px', sky.x.toFixed(4));
      skyEl?.style.setProperty('--py', sky.y.toFixed(4));
    };
    const to = (x: number, y: number) => {
      sx(x * -46);
      sy(y * -28);
      tx(x * -14);
      ty(y * -9);
      kx(x);
      ky(y);
    };
    const onMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      to(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1);
    };
    const onLeave = () => to(0, 0);
    hero.addEventListener('pointermove', onMove, { passive: true });
    hero.addEventListener('pointerleave', onLeave);
    return () => {
      hero.removeEventListener('pointermove', onMove);
      hero.removeEventListener('pointerleave', onLeave);
    };
  }, []);
}

function Hero() {
  useHeroParallax();
  return (
    <section className="hero" id="inicio">
      <Sky />
      <div className="hero__rays">
        <LightRays
          raysOrigin="top-center"
          raysColor="#ffffff"
          raysSpeed={0.6}
          lightSpread={0.8}
          rayLength={1.4}
          intensity={0.28}
          followMouse
          mouseInfluence={0.08}
          maxDevicePixelRatio={0.5}
        />
      </div>

      {/* a luz da sala: na rolagem, a claridade nasce da luz e se espalha até o hero virar pergaminho */}
      <div className="hero__light" aria-hidden="true" />

      <div className="hero__type">
        <span className="hero__first">{profile.firstName}</span>
        <EchoText
          text="MORETÃO"
          className="hero__last"
          echoes={3}
          offset={34}
          direction="down"
          echoStyle="outline"
          echoColors={['rgba(168,44,62,0.4)', 'rgba(168,44,62,0.08)']}
          fade={0.6}
          blur={0}
          trail="auto"
          clickBurst
          fontSize="clamp(56px, 15vw, 260px)"
          fontWeight={400}
          color="#a1283a"
        />
      </div>

      <h1 className="sr-only">
        {profile.firstName} {profile.lastName}, {profile.role}
      </h1>

      <Statue className="hero__statue" src="./veiled.json" />

      <figure className="hero__plaque">
        <span className="hero__plaque-n">Fig. 01</span>
        <figcaption>
          {tr(
            <>
              <strong>Busto de mulher velada</strong>, atribuído a Raffaelle Monti, séc. XIX.
              <br />
              Scan 3D: Scan the World.
              <br />
              Ao fundo, o céu do norte de Albrecht Dürer, 1515.
            </>,
            <>
              <strong>Bust of a veiled woman</strong>, attributed to Raffaelle Monti, 19th century.
              <br />
              3D scan: Scan the World.
              <br />
              Behind it, the northern sky by Albrecht Dürer, 1515.
            </>
          )}
        </figcaption>
      </figure>

      {/* para quem chega com pressa: o que eu faço, já na primeira tela */}
      <div className="hero__role">
        <p className="hero__role-t">{profile.role}</p>
        <a className="hero__role-cv" href={cvHref} target="_blank" rel="noreferrer">
          {tr('Currículo (PDF)', 'Résumé (PDF)')} <span aria-hidden="true">↗</span>
        </a>
      </div>

      <a className="hero__scroll" href="#sobre">
        {tr('Role', 'Scroll')} <span aria-hidden="true" />
      </a>
    </section>
  );
}

// Logo depois do hero: o resumo para quem lê com pressa, e o sumário dos três capítulos
function About() {
  const quick = ['React', 'Next.js', 'TypeScript', 'Node.js', 'Fastify', 'PostgreSQL', 'MySQL'];
  return (
    <div className="leaf leaf--about">
     <div className="leaf__stick">
    <section className="band about paper" id="sobre">
      <Torn side="top" seed="sobre" />
      <div className="wrap summary">
        <div className="summary__head reveal">
          <p className="kicker">{tr('Em resumo', 'In short')}</p>
          <ScrollReveal splitBy="words" effect="rise" baseOpacity={0.12} enableBlur blurStrength={6} textClassName="about__text">
            {tr(
              'Desenvolvedor full-stack. Começo pelo problema: entendo a regra de negócio, decido onde cada regra deve ficar e só então crio a solução. Uso IA no dia a dia e confiro o que ela produz com testes e com dados reais.',
              'Full-stack developer. I start with the problem: I understand the business rule, decide where each rule belongs and only then build the solution. I use AI every day and check what it produces with tests and real data.'
            )}
          </ScrollReveal>
        </div>

        <figure className="summary__fig">
          <Window name="lute" ar={1500 / 1039} crop={[0.5, 0.05, 0.9, 0.95]} />
          <figcaption>
            Albrecht Dürer, <em>{tr('O desenhista e o alaúde', 'Draughtsman Drawing a Lute')}</em>, 1525
          </figcaption>
        </figure>

        <dl className="summary__facts reveal">
          <div>
            <dt>{tr('Hoje', 'Now')}</dt>
            <dd>
              {tr('P&D de Telemetria na Chiptronic', 'Telemetry R&D at Chiptronic')}
              <span>{tr('Estágio · APIs, dados e interfaces de frota', 'Internship · APIs, data and fleet interfaces')}</span>
            </dd>
          </div>
          <div>
            <dt>{tr('Formação', 'Education')}</dt>
            <dd>
              {tr('Análise e Desenvolvimento de Sistemas', 'Systems Analysis and Development')}
              <span>{tr('FATEC Ourinhos · concluído em 2026', 'FATEC Ourinhos · completed 2026')}</span>
            </dd>
          </div>
          <div>
            <dt>{tr('Stack principal', 'Main stack')}</dt>
            <dd>
              <ul className="tags">
                {quick.map(t => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt>{tr('Fale comigo', 'Get in touch')}</dt>
            <dd className="summary__links">
              <a href={`mailto:${profile.email}`}>{tr('E-mail', 'Email')}</a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn ↗
              </a>
              <a href={profile.github} target="_blank" rel="noreferrer">
                GitHub ↗
              </a>
              <a href={cvHref} target="_blank" rel="noreferrer">
                {tr('Currículo', 'Résumé')} ↗
              </a>
            </dd>
          </div>
        </dl>

        <nav className="toc reveal" aria-label={tr('Sumário', 'Contents')}>
          <p className="toc__label">{tr('Sumário', 'Contents')}</p>
          <ol>
            {chapters.map(c => (
              <li key={c.id}>
                <a href={`#${c.id}`}>
                  <span className="toc__n">{c.n}</span>
                  <span className="toc__t">{c.title}</span>
                  <span className="toc__k">{c.kicker}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
      <Torn side="bottom" seed="sobre-b" />
    </section>
     </div>
    </div>
  );
}

// Capítulo I: o que eu procuro, a trajetória e a stack
function AboutBody() {
  return (
    <>
      <div className="route" id="trajetoria">
        <h3 className="sub">
          {tr(
            <>
              Do suporte <em>à engenharia de software</em>
            </>,
            <>
              From support <em>to software engineering</em>
            </>
          )}
        </h3>
        <ol className="route__list reveal">
          <span className="route__track" aria-hidden="true" />
          <span className="route__rail" aria-hidden="true" />
          <span className="route__car" aria-hidden="true" />
          {path.map(p => (
            <li key={p.n} className="route__stop">
              <span className="route__dot" />
              <span className="route__n">{p.n}</span>
              <h3>{p.title}</h3>
              <p className="route__where">{p.where}</p>
              <p>{p.text}</p>
            </li>
          ))}
        </ol>
      </div>

      {/* a stack como o índice de um livro: o assunto, a linha pontilhada e as entradas */}
      <div className="stackindex" id="stack">
        <p className="kicker">Stack</p>
        <h3 className="sub">
          {tr(
            <>
              O que eu uso <em>no dia a dia</em>
            </>,
            <>
              What I use <em>every day</em>
            </>
          )}
        </h3>
        <ol className="stackindex__list reveal">
          {stackGroups.map((g, i) => (
            <li key={g.label} className="stackindex__row">
              <span className="stackindex__n" aria-hidden="true">
                {['i', 'ii', 'iii', 'iv', 'v', 'vi'][i]}
              </span>
              <span className="stackindex__k">{g.label}</span>
              <span className="stackindex__dots" aria-hidden="true" />
              <span className="stackindex__items">
                {g.items.map((t, j) => (
                  <span key={t}>
                    {j > 0 && <Star size={7} />}
                    {t}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </>
  );
}

// Capítulo II: três projetos em destaque e a porta para todos os outros
function ProjectsBody({ c }: { c: Chapter }) {
  return (
    <>
      <div className="work__list">
        {c.projects.map((id, i) => {
          const p = projects.find(x => x.id === id);
          return p ? <CaseCard key={id} p={p} n={i + 1} /> : null;
        })}
      </div>
      <div className="allwork reveal" id="todos">
        <a className="allwork__go" href="#/projetos">
          {tr('Ver todos os projetos', 'See all projects')} <span aria-hidden="true">→</span>
        </a>
      </div>
    </>
  );
}

// Contato: não é mais um capítulo com página; é o fim do livro, uma prancha escura
// com o contato à esquerda e a catedral desenhada à direita
function EndCard({ c }: { c: (typeof chapters)[number] }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="chapter chapter--end" data-id={c.id} data-chapter={c.n}>
      <div className="cover-wrap cover-wrap--end">
        <span className="cover-anchor" id={c.id} aria-hidden="true" />
        <div className="cover endcard" id="contato">
          <div className="cover__art">
            <Plate name={c.plate.name} ar={c.plate.ar} art={c.plate.art} />
            <p className="plate__cap f">
              <span>Fig. {c.plate.fig}</span> {c.plate.author}, <i>{c.plate.work}</i>, {c.plate.date}
            </p>
          </div>

          <div className="endcard__text">
            <p className="cover__kicker ec">
              {tr('Capítulo', 'Chapter')} {c.n} · {c.title}
            </p>
            <h2 className="ec">{c.kicker}</h2>
            <p className="endcard__lead ec">{c.lead}</p>
            <div className="ec">
              <button type="button" className="mail" onClick={copy}>
                <span className="mail__addr">{profile.email}</span>
                <span className="mail__hint">{copied ? tr('E-mail copiado ✓', 'Email copied ✓') : tr('Clique para copiar', 'Click to copy')}</span>
              </button>
            </div>
            <div className="contact__links ec">
              <a href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn <span aria-hidden="true">↗</span>
              </a>
              <a href={profile.github} target="_blank" rel="noreferrer">
                GitHub <span aria-hidden="true">↗</span>
              </a>
              <a href={cvHref} target="_blank" rel="noreferrer">
                {tr('Currículo', 'Résumé')} <span aria-hidden="true">↗</span>
              </a>
            </div>
            <p className="endcard__where ec">
              {profile.location}
            </p>
          </div>

          <footer className="foot endcard__foot">
            <span>© {new Date().getFullYear()} {profile.fullName}</span>
            <span>{tr('Gravuras em domínio público', 'Public-domain engravings')} · React · Three.js · React Bits</span>
          </footer>
        </div>
      </div>
    </section>
  );
}

function CaseCard({ p, n }: { p: Project; n: number }) {
  return (
    <div className="case-slot case--wide reveal">
      <SpotlightCard className="case" theme="light" spotlightColor="rgba(26,23,18,.06)" borderGlow={0}>
        <span className="case__frame" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <article>
          <header className="case__head">
            <span className="case__n">{String(n).padStart(2, '0')}</span>
            <div>
              <p className="case__kind">{p.kind}</p>
              <h3>{p.name}</h3>
            </div>
          </header>

          <div className="case__body">
            <div className="case__text">
              <h4>{tr('O problema', 'The problem')}</h4>
              <p>{p.problem}</p>
              <h4>{tr('Como resolvi', 'How I solved it')}</h4>
              <ul>
                {p.approach.map(a => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              {p.note && <p className="case__note">{p.note}</p>}
            </div>
            <figure className="case__fig">
              <ProjectVisual id={p.id} />
            </figure>
          </div>

          <footer className="case__foot">
            <ul className="tags">
              {p.stack.map(t => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            {p.links?.map(l => (
              <a key={l.href} className="case__link" href={l.href} target="_blank" rel="noreferrer">
                {l.label} <span aria-hidden="true">↗</span>
              </a>
            ))}
          </footer>
        </article>
      </SpotlightCard>
    </div>
  );
}

// Prólogo: o hero fica parado enquanto a luz se acende; depois segue com a página
function Prologue({ children }: { children: ReactNode }) {
  return (
    <div className="prologue">
      <div className="prologue__stage">{children}</div>
    </div>
  );
}

// A história: cada capítulo é uma capa escura presa por baixo e uma página de pergaminho por cima.
// A página anterior sobe e revela a capa; depois a página do capítulo sobe e a cobre.
function Chapters() {
  return (
    <div className="story" id="projetos">
      {chapters.map(c => c.kind === 'contact' ? <EndCard key={c.id} c={c} /> : (
        <section key={c.id} className="chapter" data-id={c.id} data-chapter={c.n}>
          <div className="cover-wrap">
            {/* âncora no ponto em que a capa já está toda à mostra */}
            <span className="cover-anchor" id={c.id} aria-hidden="true" />
            <div className="cover">
              <div className="cover__art">
                <Plate name={c.plate.name} ar={c.plate.ar} art={c.plate.art} />
                <p className="plate__cap f">
                  <span>Fig. {c.plate.fig}</span> {c.plate.author}, <i>{c.plate.work}</i>, {c.plate.date}
                </p>
              </div>
              <span className="cover__n" aria-hidden="true">
                {c.n}
              </span>
              <div className="cover__title">
                <p className="cover__kicker">
                  {tr('Capítulo', 'Chapter')} {c.n} · {c.kicker}
                </p>
                <h2>{c.title}</h2>
              </div>
              <div className="cover__shade" aria-hidden="true" />
            </div>
          </div>

          <div className="leaf">
           <div className="leaf__stick">
          <div className="chapter__body band paper">
            <Torn side="top" seed={c.id + '-a'} />
            <div className="wrap">
              <div className="chapter__intro">
                <p className="chapter__lead reveal"><span className="chapter__cap">{c.lead.charAt(0)}</span>{c.lead.slice(1)}</p>
                {c.win && (
                  <figure className="chapter__fig">
                    <Window name={c.win.name} ar={c.win.ar} crop={c.win.crop} />
                    <figcaption>
                      {c.win.author}, <em>{c.win.work}</em>, {c.win.date}
                    </figcaption>
                  </figure>
                )}
              </div>
              {c.kind === 'about' && <AboutBody />}
              {c.kind === 'projects' && <ProjectsBody c={c} />}
            </div>
            <Torn side="bottom" seed={c.id + '-b'} />
          </div>
           </div>
          </div>
        </section>
      ))}
    </div>
  );
}

// Índice fixo dos capítulos (algarismos romanos), como numa edição impressa
function ChapterIndex() {
  return (
    <nav className="chindex" aria-label={tr('Capítulos', 'Chapters')}>
      {chapters.map(c => (
        <a key={c.id} href={`#${c.id}`} data-for={c.id}>
          <span>{c.n}</span>
          <em>{c.title}</em>
        </a>
      ))}
    </nav>
  );
}

type PenCanvas = HTMLCanvasElement & { pen?: { set: (p: number) => void } };

/**
 * Movimento da trajetória: mede o centro de cada marco e coloca a bolinha (e a ponta da linha)
 * no ponto certo para um progresso p. Funciona na horizontal (desktop) e na vertical (celular).
 */
function routeMotion() {
  const list = document.querySelector<HTMLElement>('.route__list');
  const car = list?.querySelector<HTMLElement>('.route__car');
  const rail = list?.querySelector<HTMLElement>('.route__rail');
  const track = list?.querySelector<HTMLElement>('.route__track');
  if (!list || !car || !rail) return null;
  const stops = Array.from(list.querySelectorAll<HTMLElement>('.route__stop'));
  let pts: { x: number; y: number }[] = [];
  let vertical = false;
  let end = 0;
  const place = (p: number) => {
    if (pts.length < 2) return;
    const n = pts.length - 1;
    const f = Math.min(n, Math.max(0, p * n));
    const i = Math.min(n - 1, Math.floor(f));
    const t = f - i;
    const x = pts[i].x + (pts[i + 1].x - pts[i].x) * t;
    const y = pts[i].y + (pts[i + 1].y - pts[i].y) * t;
    car.style.transform = `translate(${x}px, ${y}px)`;
    // a linha em carmim vai até a bolinha; o trilho claro por baixo mostra o caminho inteiro (01 a 04)
    const tip = vertical ? y - pts[0].y : x - pts[0].x;
    const reach = tip;
    rail.style.clipPath = vertical ? `inset(0 0 ${Math.max(0, end - reach)}px 0)` : `inset(0 ${Math.max(0, end - reach)}px 0 0)`;
    stops.forEach((s, k) => s.classList.toggle('is-reached', f >= k - 0.02));
  };
  const measure = (p: number) => {
    const lr = list.getBoundingClientRect();
    pts = stops.map(s => {
      const d = s.querySelector('.route__dot')!.getBoundingClientRect();
      return { x: d.left + d.width / 2 - lr.left, y: d.top + d.height / 2 - lr.top };
    });
    vertical = pts.length > 1 && Math.abs(pts[1].y - pts[0].y) > Math.abs(pts[1].x - pts[0].x);
    // a linha termina na última parada
    const last = pts[pts.length - 1];
    end = vertical ? last.y - pts[0].y : last.x - pts[0].x;
    const box = vertical
      ? { left: `${pts[0].x}px`, top: `${pts[0].y}px`, width: '0px', height: `${end}px` }
      : { left: `${pts[0].x}px`, top: `${pts[0].y}px`, width: `${end}px`, height: '0px' };
    for (const el of [rail, track]) {
      if (!el) continue;
      el.classList.toggle('is-v', vertical);
      Object.assign(el.style, box);
    }
    place(p);
  };
  measure(0);
  return { place, measure };
}

// Navegação: escondida ao abrir. Aparece no primeiro scroll e sempre que o usuário sobe;
// some de novo depois de 5 s descendo ou parado. Com o mouse em cima (ou foco do teclado), fica.
function useNavAutoHide() {
  useEffect(() => {
    const root = document.documentElement;
    const nav = document.querySelector<HTMLElement>('.nav');
    let last = window.scrollY;
    let started = false;
    let hovering = false;
    let timer = 0;
    let raf = 0;
    const hide = () => {
      if (!hovering) root.dataset.nav = 'hidden';
    };
    const show = () => {
      root.dataset.nav = 'shown';
      window.clearTimeout(timer);
      timer = window.setTimeout(hide, 5000);
    };
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const dy = y - last;
      if (Math.abs(dy) < 3) return;
      if (!started) {
        started = true;
        show();
      } else if (dy < 0) show();
      last = y;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    const enter = () => {
      hovering = true;
      window.clearTimeout(timer);
    };
    const leave = () => {
      hovering = false;
      if (root.dataset.nav === 'shown') show();
    };
    root.dataset.nav = 'hidden';
    window.addEventListener('scroll', onScroll, { passive: true });
    nav?.addEventListener('pointerenter', enter);
    nav?.addEventListener('pointerleave', leave);
    nav?.addEventListener('focusin', () => {
      show();
      enter();
    });
    nav?.addEventListener('focusout', leave);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      nav?.removeEventListener('pointerenter', enter);
      nav?.removeEventListener('pointerleave', leave);
      nav?.removeEventListener('focusout', leave);
    };
  }, []);
}

// objeto que o GSAP anima; a cada passo repassa o progresso ao desenho a bico de pena do canvas
function penProxy(host: Element) {
  const canvas = host.querySelector<PenCanvas>('canvas.pen');
  const proxy = { p: 0 };
  return new Proxy(proxy, {
    set(t, k, v) {
      (t as Record<string | symbol, unknown>)[k] = v;
      if (k === 'p') canvas?.pen?.set(v as number);
      return true;
    }
  });
}

// Rolagem suave + toda a coreografia da história
function useStory() {
  useLayoutEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;
    if (reduce) {
      root.classList.add('story-static');
      return;
    }
    root.classList.add('story-live');
    ScrollTrigger.config({ ignoreMobileResize: true });

    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    // links internos passam pela rolagem suave
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]') as HTMLAnchorElement | null;
      if (!a) return;
      const id = a.getAttribute('href')!;
      if (id.startsWith('#/')) return; // rota (outra página), não âncora
      const el = id.length > 1 ? document.querySelector(id) : null;
      if (!el) return;
      e.preventDefault();
      lenis.scrollTo(el as HTMLElement, { offset: id === '#proximo' ? -160 : 0, duration: 1.6 });
    };
    document.addEventListener('click', onClick);

    // o hero fica preso enquanto a luz se acende. A luz termina em LIT do trecho preso,
    // exatamente quando o resumo (margin-top da página, em CSS) começa a entrar pelo pé da tela;
    // no fim do trecho o hero solta e sobe junto com o resumo, como uma página só
    const LIT = 0.8;
    const heroHold = () => {
      const about = document.querySelector<HTMLElement>('.leaf--about');
      const gap = about ? parseFloat(getComputedStyle(about).marginTop) || 0 : 0;
      return gap / LIT;
    };

    const ctx = gsap.context(() => {
      // o nome é centralizado com translate(-50%, -50%) no CSS; o GSAP passa a cuidar disso
      // (em porcentagem) para a paralaxe somar x/y em pixels sem perder a centralização
      gsap.set('.hero__type', { xPercent: -50, yPercent: -50, x: 0, y: 0 });

      /* PRÓLOGO: a luz da sala se acende. A claridade nasce de onde está a luz (a do cursor,
         ou a que passeia sozinha), se espalha até cobrir a tela de pergaminho; o céu e os raios
         somem por baixo dela, a estátua estoura na luz e some, e o nome vira tinta sobre o papel */
      const heroEl = document.querySelector<HTMLElement>('.hero');
      const glow = { t: 0 };
      const paintLight = () => {
        // o miolo (32% do raio) precisa passar da diagonal da tela para não sobrar canto escuro
        const r = 3.2 * Math.hypot(window.innerWidth, window.innerHeight) * glow.t * glow.t;
        heroLight.r = r;
        maskStatue();
        placeLight();
        heroEl?.classList.toggle('is-lit', glow.t >= 0.999);
      };
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '.prologue',
            start: 'top top',
            end: () => `+=${heroHold()}`,
            pin: true,
            pinSpacing: false,
            scrub: true,
            invalidateOnRefresh: true,
            onRefresh: paintLight
          }
        })
        .to('.hero__plaque, .hero__scroll, .hero__role', { autoAlpha: 0, y: -16, duration: 0.2 }, 0)
        .to(glow, { t: 1, duration: LIT, onUpdate: paintLight }, 0)
        // um leve avanço da câmera em direção à luz
        .to('.prologue__stage', { scale: 1.05, duration: 1 }, 0)
        .to('.hero__rays', { opacity: 0, duration: 0.4 }, 0.1)
        .to('.hero__sky', { opacity: 0, duration: 0.3 }, 0.5)
        // o mármore clareia com a luz chegando, e a luz passa por cima dele (máscara em maskStatue)
        .fromTo('.hero__statue', { filter: 'brightness(1)' }, { filter: 'brightness(1.35)', duration: 0.35 }, 0.2)
        .to('.hero__statue', { autoAlpha: 0, duration: 0.15, ease: 'power1.in' }, 0.65)
        .to('.hero__first', { color: '#1a1712', duration: 0.3 }, 0.3)
        // paralaxe na rolagem: a estátua (mais perto) sobe mais rápido que o nome
        .to('.hero__statue', { yPercent: -13, duration: 1 }, 0)
        .to('.hero__type', { yPercent: -38, duration: 1 }, 0);

      /* CAPAS: a capa fica parada (sticky) por baixo das páginas de pergaminho.
         Fases da rolagem presa: a página anterior sobe e revela a capa (0–0,38),
         a capa fica sozinha (0,38–0,62) e a página do capítulo sobe e a cobre (0,62–1).
         A gravura é desenhada a bico de pena enquanto aparece (ver lib/pen.ts). */
      gsap.utils.toArray<HTMLElement>('.cover-wrap:not(.cover-wrap--end)').forEach(wrap => {
        const art = wrap.querySelector<HTMLElement>('.cover__art')!;
        const title = wrap.querySelector<HTMLElement>('.cover__title h2')!;
        const kicker = wrap.querySelector<HTMLElement>('.cover__kicker')!;
        const num = wrap.querySelector<HTMLElement>('.cover__n')!;
        const shade = wrap.querySelector<HTMLElement>('.cover__shade')!;
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: wrap, start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
          .fromTo(art, { scale: 1.16 }, { scale: 1, ease: 'power2.out', duration: 0.5 }, 0)
          .to(penProxy(art), { p: 1, duration: 0.46 }, 0.02)
          .fromTo(title, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, ease: 'power3.out', duration: 0.2 }, 0.12)
          .fromTo(kicker, { autoAlpha: 0, x: -16 }, { autoAlpha: 1, x: 0, duration: 0.14 }, 0.2)
          .fromTo(num, { autoAlpha: 0, yPercent: 16 }, { autoAlpha: 1, yPercent: 0, duration: 0.16 }, 0.24)
          // a legenda da gravura (.f) entra quando o desenho termina
          .fromTo(art.querySelectorAll('.f'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.1 }, 0.34)
          .to(art, { scale: 0.96, yPercent: -3, duration: 0.5 }, 0.5)
          .fromTo(shade, { opacity: 0 }, { opacity: 0.6, duration: 0.38 }, 0.62);
      });

      /* FIM (contato): enquanto a última página sobe, a catedral é desenhada e o contato entra */
      gsap.utils.toArray<HTMLElement>('.cover-wrap--end').forEach(wrap => {
        const art = wrap.querySelector<HTMLElement>('.cover__art')!;
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: wrap, start: 'top top', end: 'bottom bottom', scrub: 0.5 } })
          .fromTo(art, { scale: 1.12 }, { scale: 1, ease: 'power2.out', duration: 0.8 }, 0)
          .to(penProxy(art), { p: 1, duration: 0.8 }, 0.02)
          .fromTo(wrap.querySelectorAll('.ec'), { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, ease: 'power3.out', duration: 0.3, stagger: 0.07 }, 0.3)
          .fromTo(art.querySelectorAll('.f'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.15 }, 0.7)
          .to({}, { duration: 0.2 }, 0.8);
      });

      /* JANELAS: o compasso traça a janela gótica (construção, arcos, moldura)
         e a gravura é desenhada dentro dela, em tinta sobre o pergaminho */
      gsap.utils.toArray<HTMLElement>('.window').forEach(win => {
        const q = (sel: string) => win.querySelectorAll(sel);
        const draw = { strokeDashoffset: 0 };
        // no resumo, o desenho termina quando a página chega ao topo da tela
        const page = win.closest<HTMLElement>('.about');
        const st = page
          ? { trigger: page, start: 'top 80%', end: 'top 2%', scrub: 0.6 }
          : // nos capítulos, o desenho termina antes da janela chegar ao alto da tela (quando se lê a abertura)
            { trigger: win, start: 'top 92%', end: 'top 32%', scrub: 0.6 };
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: st });
        tl.fromTo(q('.cl--base'), { strokeDashoffset: 1 }, { ...draw, duration: 0.16, stagger: 0.05 }, 0)
          .fromTo(q('.cl--center'), { strokeDashoffset: 1 }, { ...draw, duration: 0.08, stagger: 0.04 }, 0.1)
          .fromTo(q('.cl--arm'), { strokeDashoffset: 1 }, { ...draw, duration: 0.1, stagger: 0.05 }, 0.16)
          .fromTo(q('.cl--arc'), { strokeDashoffset: 1 }, { ...draw, duration: 0.18, stagger: 0.06 }, 0.22)
          .fromTo(q('.cl--frame'), { strokeDashoffset: 1 }, { ...draw, duration: 0.2, stagger: 0.06 }, 0.36)
          .to(penProxy(win), { p: 1, duration: 0.55 }, 0.45)
          .to(q('.window__build'), { opacity: 0.5, duration: 0.15 }, 0.85);
        // a legenda (nome da gravura) entra quando o desenho termina
        const cap = win.parentElement?.querySelector('figcaption');
        if (cap) tl.fromTo(cap, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.12 }, 0.86);
      });

      // gravuras dos projetos: desenhadas a bico de pena enquanto o case sobe
      gsap.utils.toArray<HTMLElement>('.engr').forEach(el => {
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: 0.6 } })
          .to(penProxy(el), { p: 1, duration: 1 }, 0);
      });

      // a moldura de cada case é traçada como numa prancha: topo, lado, base, lado
      gsap.utils.toArray<HTMLElement>('.case__frame').forEach(fr => {
        const [t, r, b, l] = Array.from(fr.children);
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: fr.parentElement!, start: 'top 88%', end: 'top 35%', scrub: 0.5 } })
          .fromTo(t, { scaleX: 0 }, { scaleX: 1, duration: 0.3 }, 0)
          .fromTo(r, { scaleY: 0 }, { scaleY: 1, duration: 0.3 }, 0.25)
          .fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 0.3 }, 0.5)
          .fromTo(l, { scaleY: 0 }, { scaleY: 1, duration: 0.3 }, 0.72);
      });

      // trajetória: a bolinha é a ponta do traço; ela leva a linha de um marco ao outro
      const route = routeMotion();
      if (route) {
        const prox = { p: 0 };
        gsap.to(prox, {
          p: 1,
          ease: 'none',
          onUpdate: () => route.place(prox.p),
          scrollTrigger: { trigger: '.route__list', start: 'top 80%', end: 'bottom 55%', scrub: 0.6, onRefresh: () => route.measure(prox.p) }
        });
      }


      // conteúdo entra no ritmo da rolagem (sem desfoque, para ficar leve)
      gsap.utils.toArray<HTMLElement>('.reveal').forEach(el => {
        gsap.fromTo(
          el,
          { y: 56, autoAlpha: 0 },
          {
            y: 0,
            autoAlpha: 1,
            ease: 'power3.out',
            duration: 1.2,
            scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' }
          }
        );
      });

      // índice: aparece durante os capítulos e marca o atual
      const links = gsap.utils.toArray<HTMLAnchorElement>('.chindex a');
      ScrollTrigger.create({
        trigger: '.story',
        start: 'top 60%',
        end: 'bottom 40%',
        onToggle: self => document.querySelector('.chindex')?.classList.toggle('is-on', self.isActive)
      });
      gsap.utils.toArray<HTMLElement>('.chapter').forEach(ch => {
        ScrollTrigger.create({
          trigger: ch,
          start: 'top 55%',
          end: 'bottom 55%',
          onToggle: self => {
            if (self.isActive) links.forEach(l => l.classList.toggle('is-active', l.dataset.for === ch.dataset.id));
          }
        });
      });
    });

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener('load', refresh);

    return () => {
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
      document.removeEventListener('click', onClick);
      window.removeEventListener('load', refresh);
      root.classList.remove('story-live');
    };
  }, []);
}

// Sem animação (movimento reduzido): a trajetória já aparece completa
function useStaticRoute() {
  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const route = routeMotion();
    if (!route) return;
    route.measure(1);
    const onResize = () => route.measure(1);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
}

// Diz à navegação e ao índice se estão sobre o pergaminho ou sobre o escuro
function useSurface() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const probe = (x: number, y: number) => {
      for (const el of document.elementsFromPoint(x, y)) {
        if (el.closest('.nav, .chindex')) continue;
        if (el.closest('.paper')) return 'paper';
        // no hero, é papel onde a claridade da rolagem já chegou
        if (el.closest('.prologue')) return Math.hypot(x - heroLight.x, y - heroLight.y) < heroLight.r * 0.4 ? 'paper' : 'dark';
        return 'dark';
      }
      return 'dark';
    };
    const update = () => {
      raf = 0;
      root.dataset.surface = probe(window.innerWidth / 2, 30);
      root.dataset.side = probe(28, window.innerHeight / 2);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);
}

// ---------- ROTAS: o livro (início) e o apêndice com todos os projetos (#/projetos) ----------
const routeOf = () => (window.location.hash.startsWith('#/projetos') ? 'projetos' : 'home');

function useRoute() {
  const [route, setRoute] = useState(routeOf);
  useEffect(() => {
    const on = () => setRoute(routeOf());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

// ao voltar do apêndice para uma âncora do livro (#cap-2, #cap-1...), desce até ela
function useArrive() {
  useEffect(() => {
    const id = window.location.hash;
    if (!id || id.length < 2 || id.startsWith('#/')) {
      window.scrollTo(0, 0);
      return;
    }
    const t = window.setTimeout(() => {
      ScrollTrigger.refresh();
      const el = document.querySelector(id);
      if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
    }, 400);
    return () => window.clearTimeout(t);
  }, []);
}

function Home() {
  useStory();
  useSurface();
  useNavAutoHide();
  useStaticRoute();
  useArrive();
  return (
    <ClickSpark sparkColor={['#9a9a9a', '#b2b2b2', ACCENT]} shape="star" sparkSize={12} sparkRadius={26} sparkCount={9} glow={0.15}>
      <Cursor lightZone="#inicio" />
      <Nav />
      <ChapterIndex />
      <main>
        <Prologue>
          <Hero />
        </Prologue>
        <About />
        <Chapters />
      </main>
    </ClickSpark>
  );
}

// ---------- APÊNDICE: todos os projetos ----------
let pageLenis: Lenis | null = null;

function useProjectsMotion() {
  useLayoutEffect(() => {
    ScrollTrigger.clearScrollMemory();
    window.scrollTo(0, 0);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    pageLenis = lenis;
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      // a gravura da capa é desenhada ao abrir a página
      gsap.utils.toArray<HTMLElement>('.pp-head__art').forEach(art => {
        gsap.fromTo(art, { scale: 1.08 }, { scale: 1, duration: 2.6, ease: 'power2.out' });
        gsap.to(penProxy(art), { p: 1, duration: 2.8, ease: 'power1.inOut', delay: 0.2 });
      });
      gsap.from('.pp-head__text > *', { y: 28, autoAlpha: 0, duration: 1.1, ease: 'power3.out', stagger: 0.08, delay: 0.3 });

      gsap.utils.toArray<HTMLElement>('.engr').forEach(el => {
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 92%', end: 'top 30%', scrub: 0.6 } })
          .to(penProxy(el), { p: 1, duration: 1 }, 0);
      });
      gsap.utils.toArray<HTMLElement>('.case__frame').forEach(fr => {
        const [t, r, b, l] = Array.from(fr.children);
        gsap
          .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: fr.parentElement!, start: 'top 88%', end: 'top 35%', scrub: 0.5 } })
          .fromTo(t, { scaleX: 0 }, { scaleX: 1, duration: 0.3 }, 0)
          .fromTo(r, { scaleY: 0 }, { scaleY: 1, duration: 0.3 }, 0.25)
          .fromTo(b, { scaleX: 0 }, { scaleX: 1, duration: 0.3 }, 0.5)
          .fromTo(l, { scaleY: 0 }, { scaleY: 1, duration: 0.3 }, 0.72);
      });
      gsap.utils.toArray<HTMLElement>('.pp .reveal').forEach(el => {
        gsap.fromTo(
          el,
          { y: 56, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, ease: 'power3.out', duration: 1.2, scrollTrigger: { trigger: el, start: 'top 88%', toggleActions: 'play none none reverse' } }
        );
      });
    });
    // a página sempre abre do topo (o ScrollTrigger tenta devolver a rolagem que o livro tinha)
    const top = () => {
      lenis.scrollTo(0, { immediate: true, force: true });
      window.scrollTo(0, 0);
    };
    const refresh = () => {
      ScrollTrigger.refresh();
      top();
    };
    const id = requestAnimationFrame(top);
    document.fonts?.ready.then(refresh);
    return () => {
      cancelAnimationFrame(id);
      ctx.revert();
      gsap.ticker.remove(raf);
      lenis.destroy();
      pageLenis = null;
    };
  }, []);
}

function ProjectsPage() {
  // o apêndice não tem céu nem estátua: a tela de carregamento não espera por eles
  useEffect(() => bootDone('sky', 'statue'), []);
  useProjectsMotion();
  useSurface();
  useNavAutoHide();
  const jump = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    if (pageLenis) pageLenis.scrollTo(el, { offset: -90, duration: 1.4 });
    else el.scrollIntoView();
  };
  return (
    <ClickSpark sparkColor={['#9a9a9a', '#b2b2b2', ACCENT]} shape="star" sparkSize={12} sparkRadius={26} sparkCount={9} glow={0.15}>
      <Cursor lightZone=".pp-head" />
      <Nav />
      <main className="pp">
        <header className="pp-head">
          <div className="pp-head__art">
            <Plate name="wormianum" ar={1500 / 1186} />
          </div>
          <div className="pp-head__text">
            <a className="pp-back" href="#cap-2">
              <span aria-hidden="true">←</span> {tr('Voltar ao início', 'Back to the start')}
            </a>
            <p className="cover__kicker">{tr('Apêndice · Capítulo II', 'Appendix · Chapter II')}</p>
            <h1 className="pp-title">{tr('Todos os projetos', 'All projects')}</h1>
            <p className="pp-lead">
              {tr(
                `${projects.length} projetos, do portal público aos algoritmos: o problema de cada um, como foi resolvido e com que stack.`,
                `${projects.length} projects, from the public portal to the algorithms: the problem behind each one, how it was solved and with what stack.`
              )}
            </p>
          </div>
          <p className="pp-cap">
            <span>Fig. 05</span> {tr('Museu de Ole Worm', "Ole Worm's museum")}, <i>Musei Wormiani Historia</i>, 1655 · Wellcome Collection, CC BY 4.0
          </p>
        </header>

        <section className="band paper pp-body">
          <Torn side="top" seed="pp-a" />
          <div className="wrap">
            <nav className="toc pp-index reveal" aria-label={tr('Índice dos projetos', 'Project index')}>
              <p className="toc__label">{tr('Índice', 'Index')}</p>
              <ol>
                {projects.map((p, i) => (
                  <li key={p.id}>
                    <a href={`#/projetos/${p.id}`} onClick={jump(`p-${p.id}`)}>
                      <span className="toc__n">{String(i + 1).padStart(2, '0')}</span>
                      <span className="toc__t">{p.name}</span>
                      <span className="toc__k">{p.kind}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="work__list pp-list">
              {projects.map((p, i) => (
                <div key={p.id} id={`p-${p.id}`} className="pp-item">
                  <CaseCard p={p} n={i + 1} />
                </div>
              ))}
            </div>

            <footer className="pp-foot">
              <a className="allwork__go" href="#cap-2">
                <span aria-hidden="true">←</span> {tr('Voltar ao início', 'Back to the start')}
              </a>
              <span>
                © {new Date().getFullYear()} {profile.fullName}
              </span>
            </footer>
          </div>
        </section>
      </main>
    </ClickSpark>
  );
}

export default function App() {
  const route = useRoute();
  useEffect(() => {
    bootDone('app');
    (document.fonts?.ready ?? Promise.resolve()).then(() => bootDone('fonts'));
  }, []);
  return route === 'projetos' ? <ProjectsPage key="projetos" /> : <Home key="home" />;
}
