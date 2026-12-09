import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { bootDone, onSiteReady } from '../lib/boot';

/**
 * Busto de mulher velada (atribuído a Raffaelle Monti), com luz dramática e contraluz bordô.
 * Com o mouse sobre o hero, a luz principal vem da direção do cursor.
 *
 * Modelo: escaneamento do Scan the World, em public/veiled.json (glTF com buffer embutido).
 * Para trocar a estátua, aponte `src` para qualquer outro .glb ou .gltf.
 *
 * Sem WebGL, se o modelo falhar ou demorar demais, entra no lugar uma foto da mesma estátua
 * (public/veiled-poster.webp), na mesma posição e no mesmo tamanho.
 */

const POSTER = './veiled-poster.webp';
const POSTER_HALF_W = 0.62; // meia largura da foto, em alturas do busto (a foto é centrada na cabeça)
const LOAD_LIMIT = 15000; // ms até mostrar a foto se o modelo ainda não chegou

const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

// Leve variação de tom, como mármore de verdade (sem relevo procedural).
// O ruído é calculado por vértice (dezenas de milhares) e não por pixel (milhões): bem mais leve.
// Nenhuma rachadura ou mancha: a forma é só a do scan.
// O material é 100% opaco, inclusive a base; na entrada a estátua sai do escuro.
const BG = new THREE.Vector3(18 / 255, 18 / 255, 18 / 255); // #121212, já no espaço de saída (sRGB)

function marble(fade: { value: THREE.Vector2 }, reveal: { value: number }) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xd4cfc8, roughness: 0.74, metalness: 0 });
  mat.onBeforeCompile = shader => {
    shader.uniforms.uFade = fade;
    shader.uniforms.uReveal = reveal;
    shader.uniforms.uBg = { value: BG };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying float vTone;\n${NOISE}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float mott = snoise(position * 2.2) * 0.6 + snoise(position * 6.0) * 0.4;
        float speck = snoise(position * 90.0);
        vTone = 1.0 - 0.1 * mott - 0.06 * smoothstep(0.5, 1.0, speck);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vTone;\nuniform vec2 uFade;\nuniform float uReveal;\nuniform vec3 uBg;`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n        diffuseColor.rgb *= vTone;`)
      // depois da luz e da conversão de cor: na entrada, a estátua sai do escuro (sem transparência)
      .replace(
        '#include <fog_fragment>',
        `#include <fog_fragment>
        gl_FragColor.rgb = mix(uBg, gl_FragColor.rgb, uReveal);`
      );
  };
  return mat;
}


// O visualizador de artifacts bloqueia fetch de URLs data:, então o buffer
// embutido no glTF (.json) é decodificado aqui e o arquivo vira um GLB em memória.
async function loadGltfJson(src: string): Promise<ArrayBuffer> {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`${src}: HTTP ${res.status}`);
  const json = await res.json();
  const uri: string = json.buffers[0].uri;
  const b64 = uri.slice(uri.indexOf(',') + 1);
  const raw = atob(b64);
  const bin = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bin[i] = raw.charCodeAt(i);
  delete json.buffers[0].uri;

  const enc = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = Math.ceil(enc.length / 4) * 4;
  const binLen = Math.ceil(bin.length / 4) * 4;
  const total = 12 + 8 + jsonLen + 8 + binLen;
  const out = new ArrayBuffer(total);
  const dv = new DataView(out);
  const u8 = new Uint8Array(out);
  dv.setUint32(0, 0x46546c67, true); // 'glTF'
  dv.setUint32(4, 2, true);
  dv.setUint32(8, total, true);
  dv.setUint32(12, jsonLen, true);
  dv.setUint32(16, 0x4e4f534a, true); // 'JSON'
  u8.fill(0x20, 20, 20 + jsonLen);
  u8.set(enc, 20);
  const binStart = 20 + jsonLen;
  dv.setUint32(binStart, binLen, true);
  dv.setUint32(binStart + 4, 0x004e4942, true); // 'BIN\0'
  u8.set(bin, binStart + 8);
  return out;
}

type LightReading = (azimuth: number, elevation: number) => void;

export default function Statue({
  className = '',
  src = './veiled.json',
  onLight
}: {
  className?: string;
  src?: string;
  onLight?: LightReading;
}) {
  const onLightRef = useRef<LightReading | undefined>(onLight);
  onLightRef.current = onLight;
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // celular: menos pixels e sem antialias (a GPU é mais fraca e a tela já é densa)
    const touch = window.matchMedia('(pointer: coarse)').matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0, 8.4);
    const HEIGHT = 4.2; // altura do busto (a base sai pela borda de baixo)
    const pivot = new THREE.Group();
    scene.add(pivot);

    let W = 1;
    let H = 1;
    let baseY = -0.05;
    let bustW = 3;

    // foto de reserva: mesma posição e escala do modelo (ver fit)
    const poster = document.createElement('img');
    poster.className = 'hero__statue-poster';
    poster.alt = '';
    poster.decoding = 'async';
    let posterOn = false;
    const place = () => {
      const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const u = H / visH; // px por unidade do mundo
      const h = HEIGHT * pivot.scale.y * u;
      const w = 2 * POSTER_HALF_W * HEIGHT * pivot.scale.y * u;
      poster.style.width = `${w}px`;
      poster.style.height = `${h}px`;
      poster.style.left = `${W / 2 - w / 2}px`;
      poster.style.top = `${H / 2 - baseY * u - h / 2}px`;
      host.dataset.box = [W / 2 - w / 2, H / 2 - baseY * u - h / 2, w, h].map(v => v.toFixed(1)).join(',');
    };
    const showPoster = () => {
      if (posterOn) return;
      posterOn = true;
      poster.src = POSTER;
      place();
      host.appendChild(poster);
      bootDone('statue');
      onSiteReady(() => requestAnimationFrame(() => poster.classList.add('is-on')));
    };
    const hidePoster = () => {
      if (!posterOn) return;
      posterOn = false;
      poster.classList.remove('is-on');
      window.setTimeout(() => poster.remove(), 1200);
    };

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      // antialias (MSAA) só em telas comuns: em telas densas (retina, celular) a própria densidade já suaviza as bordas
      renderer = new THREE.WebGLRenderer({ antialias: !touch && window.devicePixelRatio < 1.5, alpha: true, powerPreference: 'high-performance' });
    } catch {
      renderer = null;
    }
    if (!renderer) {
      // sem WebGL: a foto ocupa o lugar do modelo
      const fitOnly = () => {
        W = host.clientWidth || 1;
        H = host.clientHeight || 1;
        camera.aspect = W / H;
        fitScale();
        place();
      };
      const ro0 = new ResizeObserver(fitOnly);
      ro0.observe(host);
      fitOnly();
      showPoster();
      return () => {
        ro0.disconnect();
        poster.remove();
      };
    }
    const gl = renderer;
    // o mármore é liso: 1,5x já fica nítido e custa bem menos que 2x (ou 3x no celular)
    const dpr = Math.min(window.devicePixelRatio, 1.5);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);
    renderer.domElement.addEventListener('webglcontextlost', showPoster);

    // luz de chave fria vinda de cima, recorte violeta por trás, preenchimento quase nulo
    scene.add(new THREE.HemisphereLight(0x8a8a8a, 0x020104, 0.1));
    const key = new THREE.DirectionalLight(0xfff6ee, 3.1);
    key.position.set(-3.5, 5, 3);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 2.4);
    rim.position.set(4.5, 2, -2.5);
    scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0xdadada, 0.6);
    rim2.position.set(-4.5, -1, -3);
    scene.add(rim2);
    // contraluz bordô: vem sempre do lado oposto ao da luz do cursor, por trás,
    // e pinta de bordô suave a borda e o lado da sombra
    const counter = new THREE.DirectionalLight(0xb04456, 2.6);
    counter.position.set(4, 1, -1.5);
    scene.add(counter);
    const under = new THREE.PointLight(0xb3061f, 0.5, 8, 2);
    under.position.set(0, -2.6, 1.6);
    scene.add(under);

    const fade = { value: new THREE.Vector2(-99, -98) };
    const reveal = { value: 0 };
    const mat = marble(fade, reveal);


    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    let loaded = false;
    let geo: THREE.BufferGeometry | null = null;
    const onModel = (gltf: { scene: THREE.Group }) => {
      gltf.scene.updateMatrixWorld(true);
      gltf.scene.traverse(o => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        // posições vêm quantizadas (int16): converte para float antes de transformar
        const q = m.geometry.getAttribute('position');
        const f = new Float32Array(q.count * 3);
        for (let i = 0; i < q.count; i++) {
          f[i * 3] = q.getX(i);
          f[i * 3 + 1] = q.getY(i);
          f[i * 3 + 2] = q.getZ(i);
        }
        geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(f, 3));
        if (m.geometry.index) geo.setIndex(m.geometry.index.clone());
        geo.applyMatrix4(m.matrixWorld);
        geo.computeVertexNormals();
        geo.center();
        geo.computeBoundingBox();
        const size = new THREE.Vector3();
        geo.boundingBox!.getSize(size);
        const s = HEIGHT / size.y;
        geo.scale(s, s, s);
        bustW = size.x * s;
        // centraliza pela cabeça (parte de cima), não pela caixa do busto inteiro
        const pos = geo.getAttribute('position') as THREE.BufferAttribute;
        const topLine = HEIGHT / 2 - HEIGHT * 0.38;
        let hx = 0;
        let hn = 0;
        for (let i = 0; i < pos.count; i++) {
          if (pos.getY(i) > topLine) {
            hx += pos.getX(i);
            hn++;
          }
        }
        if (hn) geo.translate(-hx / hn, 0, 0);
        fade.value.set(-HEIGHT / 2 + HEIGHT * 0.04, -HEIGHT / 2 + HEIGHT * 0.3);
        fit();
        const mesh = new THREE.Mesh(geo, mat);
        pivot.add(mesh);
      });
      loaded = true;
      window.clearTimeout(slow);
      bootDone('statue');
      if (siteReady) start = clock.getElapsedTime();
      if (posterOn) hidePoster();
      if (reduce) draw(clock.getElapsedTime() + 10);
    };
    const onFail = (err: unknown) => {
      console.error('Statue: falha ao carregar o modelo', err);
      showPoster();
    };
    // rede lenta: a foto entra enquanto o modelo não chega (e sai quando ele chegar)
    const slow = window.setTimeout(() => {
      if (!loaded) showPoster();
    }, LOAD_LIMIT);
    // a entrada da estátua (sair do escuro) espera a tela de carregamento sair
    let siteReady = false;
    if (/\.json$/i.test(src)) {
      loadGltfJson(src)
        .then(buf => loader.parse(buf, '', onModel, onFail))
        .catch(onFail);
    } else {
      loader.load(src, onModel, undefined, onFail);
    }


    // escala pela altura e pela largura disponíveis; o topo da cabeça fica a ~12% do topo
    // (no celular, abaixo do nome) e a base se dissolve antes da borda de baixo
    function fitScale() {
      const visH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const visW = visH * camera.aspect;
      const mobile = camera.aspect < 0.8;
      const share = mobile ? 0.74 : camera.aspect < 1.3 ? 0.56 : 0.4;
      const tall = mobile ? 0.62 : 0.68;
      const sc = Math.min((visH * tall) / HEIGHT, (visW * share) / bustW);
      pivot.scale.setScalar(sc);
      const top = visH / 2 - visH * (mobile ? 0.31 : 0.15);
      baseY = top - (HEIGHT * sc) / 2;
    }
    const fit = () => {
      fitScale();
      place();
    };
    const resize = () => {
      W = host.clientWidth || 1;
      H = host.clientHeight || 1;
      gl.setSize(W, H, false);
      camera.aspect = W / H;
      // topo da cabeça logo abaixo do menu; no celular, abaixo do nome
      fit();
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    // cursor: com o mouse sobre o hero, a luz principal vem da direção do cursor;
    // fora dele (ou no celular), a luz passeia devagar sozinha
    const ptr = { lx: 0, ly: 0, inside: false, last: -Infinity };
    const par = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const r = host.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      ptr.inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
      ptr.lx = (x / r.width) * 2 - 1;
      ptr.ly = (y / r.height) * 2 - 1;
      ptr.last = performance.now();
    };
    const onLeave = () => {
      ptr.inside = false;
    };
    document.addEventListener('pointerleave', onLeave);

    // arrastar para girar: clique na estátua e arraste; ao soltar, ela volta devagar (mola suave)
    const rot = { x: 0, y: 0 };
    const vel = { x: 0, y: 0 };
    const drag = { on: false, sx: 0, sy: 0, bx: 0, by: 0, tx: 0, ty: 0 };
    const box = new THREE.Box3();
    const corner = new THREE.Vector3();
    const root = document.documentElement;
    const overStatue = (cx: number, cy: number) => {
      if (!loaded) return false;
      const r = host.getBoundingClientRect();
      box.setFromObject(pivot);
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < 8; i++) {
        corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z);
        corner.project(camera);
        const sx = r.left + ((corner.x + 1) / 2) * r.width;
        const sy = r.top + ((1 - corner.y) / 2) * r.height;
        x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
      }
      // elipse um pouco menor que a caixa projetada (a base se dissolve, então ignora o terço de baixo)
      const ex = (x0 + x1) / 2, ey = y0 + (y1 - y0) * 0.42;
      const rx = ((x1 - x0) / 2) * 0.72, ry = (y1 - y0) * 0.42;
      const dx = (cx - ex) / rx, dy = (cy - ey) / ry;
      return dx * dx + dy * dy <= 1;
    };
    const setState = (v: string) => {
      if (root.dataset.statue !== v) root.dataset.statue = v;
    };
    const onHover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (drag.on) {
        // giro livre de 360° (e quantas voltas quiser) na horizontal
        drag.ty = drag.by + (e.clientX - drag.sx) * 0.01;
        drag.tx = THREE.MathUtils.clamp(drag.bx + (e.clientY - drag.sy) * 0.004, -0.4, 0.4);
        return;
      }
      const t = e.target as Element | null;
      const blocked = t?.closest?.('a, button, .hero__telemetry, .hero__badge');
      setState(!blocked && overStatue(e.clientX, e.clientY) ? 'hover' : '');
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      const t = e.target as Element | null;
      if (t?.closest?.('a, button, .hero__telemetry, .hero__badge')) return;
      if (!overStatue(e.clientX, e.clientY)) return;
      e.preventDefault();
      drag.on = true;
      drag.sx = e.clientX;
      drag.sy = e.clientY;
      drag.by = drag.ty = rot.y;
      drag.bx = drag.tx = rot.x;
      vel.x = vel.y = 0;
      setState('drag');
      kick();
    };
    const onUp = () => {
      if (!drag.on) return;
      drag.on = false;
      // volta pelo caminho mais curto até a frente, mesmo depois de várias voltas
      rot.y = Math.atan2(Math.sin(rot.y), Math.cos(rot.y));
      setState('');
      kick();
    };
    window.addEventListener('pointermove', onHover, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('blur', onUp);
    const lightTarget = new THREE.Vector3();
    window.addEventListener('pointermove', onMove, { passive: true });

    let visible = true;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf && !reduce) raf = requestAnimationFrame(tick);
    });
    io.observe(host);

    const clock = new THREE.Clock();
    let start = 0;
    let lastT = 0;

    const draw = (t: number) => {
      const dt = Math.min(0.25, Math.max(0, t - lastT));
      lastT = t;
      const k = loaded && siteReady ? Math.min(1, (t - start) / 2.4) : 0;
      const ease = 1 - Math.pow(1 - k, 4);
      if (drag.on) {
        // segue o arraste com leve suavização
        rot.y += (drag.ty - rot.y) * 0.25;
        rot.x += (drag.tx - rot.x) * 0.25;
      } else {
        // mola criticamente amortecida: volta lenta e suave, sem quicar (~2,5 s),
        // integrada em subpassos para durar o mesmo em qualquer taxa de quadros
        const k = 3.2;
        const c = 2 * Math.sqrt(k);
        const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
        const h = dt / steps;
        for (let i = 0; i < steps; i++) {
          vel.y += (-k * rot.y - c * vel.y) * h;
          vel.x += (-k * rot.x - c * vel.x) * h;
          rot.y += vel.y * h;
          rot.x += vel.x * h;
        }
      }
      // paralaxe: a estátua acompanha o cursor de leve, virando um pouco na direção dele
      par.x += ((ptr.inside && !reduce ? ptr.lx : 0) - par.x) * 0.05;
      par.y += ((ptr.inside && !reduce ? ptr.ly : 0) - par.y) * 0.05;
      pivot.position.y = -0.55 * (1 - ease) + baseY;
      pivot.rotation.y = (reduce ? 0 : Math.sin(t * 0.25) * 0.15) + rot.y + par.x * 0.34;
      pivot.rotation.x = rot.x + par.y * 0.12 + (reduce ? 0 : Math.sin(t * 0.19 + 2) * 0.03);
      reveal.value = ease;

      // mouse parado por 2,5 s: a luz volta ao passeio normal (o mesmo do céu, em App.tsx)
      const follow = ptr.inside && performance.now() - ptr.last < 2500;
      const wt = performance.now() / 1000;
      const lx = follow ? ptr.lx : Math.sin(wt * 0.35) * 0.75;
      const ly = follow ? ptr.ly : -0.55 + Math.sin(wt * 0.23 + 1) * 0.3;
      lightTarget.set(lx * 7, -ly * 6 + 0.5, 3.4);
      key.position.lerp(lightTarget, follow ? 0.08 : 0.03);
      counter.position.set(-key.position.x, 0.6 - key.position.y * 0.35, -1.2);
      if (onLightRef.current) {
        const kp = key.position;
        const az = (THREE.MathUtils.radToDeg(Math.atan2(kp.x, kp.z)) + 360) % 360;
        const el = THREE.MathUtils.radToDeg(Math.atan2(kp.y, Math.hypot(kp.x, kp.z)));
        onLightRef.current(az, el);
      }

      gl.render(scene, camera);
    };

    let mounting = true;
    const offReady = onSiteReady(() => {
      siteReady = true;
      if (loaded) start = clock.getElapsedTime();
      // a tela saiu pelo tempo máximo: a foto fica até o modelo chegar
      else if (!mounting) showPoster();
      if (reduce && loaded) draw(clock.getElapsedTime() + 10);
    });
    mounting = false;

    const settling = () => drag.on || Math.abs(rot.x) + Math.abs(rot.y) + Math.abs(vel.x) + Math.abs(vel.y) > 0.0005;
    let lastDraw = 0;
    const tick = () => {
      raf = 0;
      if (!visible) return;
      // parada (sem arrastar nem mouse por perto) e já revelada, ela só balança devagar: 30 quadros por segundo bastam
      const now = performance.now();
      const calm = !drag.on && now - ptr.last > 2500 && clock.getElapsedTime() - start > 2.6;
      if (calm && now - lastDraw < 31) {
        if (!reduce) raf = requestAnimationFrame(tick);
        return;
      }
      lastDraw = now;
      draw(clock.getElapsedTime());
      // com movimento reduzido, só anima enquanto arrasta ou volta
      if (!reduce || settling()) raf = requestAnimationFrame(tick);
    };
    function kick() {
      if (!raf && visible) raf = requestAnimationFrame(tick);
    }
    if (!reduce) raf = requestAnimationFrame(tick);

    return () => {
      offReady();
      window.clearTimeout(slow);
      poster.remove();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointermove', onHover);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('blur', onUp);
      delete root.dataset.statue;
      geo?.dispose();
      mat.dispose();
      gl.domElement.removeEventListener('webglcontextlost', showPoster);
      gl.dispose();
      gl.domElement.remove();
    };
  }, [src]);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
