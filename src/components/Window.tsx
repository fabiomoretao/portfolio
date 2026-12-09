import { useRef } from 'react';
import { usePen, INK, PARCHMENT } from './Plate';
import type { Crop } from './Plate';

/**
 * Janela gótica traçada a compasso, com a gravura desenhada dentro.
 * Ordem do desenho (animada pela rolagem):
 *   1. linhas de construção: nascença, peitoril, eixo, centros do compasso e os braços até o ápice
 *   2. os dois arcos do compasso, passando do ápice
 *   3. o contorno da janela (moldura dupla)
 *   4. a gravura, a bico de pena: contornos, hachuras e, por fim, a impressão (canvas, ver lib/pen.ts)
 * Todas as linhas usam pathLength = 1, para a coreografia animar strokeDashoffset de 1 a 0.
 */

const U = 1000; // vão da janela
const R = 0.75 * U; // raio dos arcos (ogiva rebaixada)
const ARCH = Math.sqrt(R * R - (R - U / 2) ** 2); // altura do arco
const BODY = 0.9 * U; // altura das ombreiras
const MX = 0.24 * U; // folga lateral para as linhas de construção
const MT = 0.1 * U;
const MB = 0.12 * U;
const VBW = U + 2 * MX;
const VBH = MT + ARCH + BODY + MB;
const X0 = MX;
const X1 = MX + U;
const YS = MT + ARCH; // linha de nascença dos arcos
const YB = YS + BODY; // peitoril
const AX = X0 + U / 2; // eixo
const AY = MT; // ápice
const C1 = X0 + R; // centro do arco esquerdo (fica à direita do eixo)
const C2 = X1 - R; // centro do arco direito
const D = 0.042 * U; // largura da moldura

const f = (n: number) => n.toFixed(1);

function outline(d: number) {
  const r = R - d;
  const ay = YS - Math.sqrt(r * r - (AX - C1) ** 2);
  return `M${f(X0 + d)} ${f(YB - d)}L${f(X0 + d)} ${f(YS)}A${f(r)} ${f(r)} 0 0 1 ${f(AX)} ${f(ay)}A${f(r)} ${f(r)} 0 0 1 ${f(X1 - d)} ${f(YS)}L${f(X1 - d)} ${f(YB - d)}Z`;
}

// arco do compasso entre dois ângulos (coordenadas de tela: y para baixo)
function arc(cx: number, a0: number, a1: number) {
  const p = (a: number) => `${f(cx + R * Math.cos(a))} ${f(YS + R * Math.sin(a))}`;
  const sweep = a1 > a0 ? 1 : 0;
  const large = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  return `M${p(a0)}A${f(R)} ${f(R)} 0 ${large} ${sweep} ${p(a1)}`;
}

function center(cx: number) {
  const r = 11;
  return `M${f(cx - r)} ${f(YS)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0M${f(cx)} ${f(YS - 24)}V${f(YS + 24)}`;
}

const apex1 = Math.atan2(AY - YS, AX - C1); // ângulo do ápice visto do centro esquerdo
const apex2 = Math.atan2(AY - YS, AX - C2);

const LINES = {
  base: [
    `M${f(X0 - 0.2 * U)} ${f(YS)}H${f(X1 + 0.2 * U)}`, // nascença
    `M${f(X0 - 0.1 * U)} ${f(YB)}H${f(X1 + 0.1 * U)}`, // peitoril
    `M${f(AX)} ${f(AY - 0.07 * U)}V${f(YB + 0.08 * U)}` // eixo
  ],
  arms: [`M${f(C1)} ${f(YS)}L${f(AX)} ${f(AY)}`, `M${f(C2)} ${f(YS)}L${f(AX)} ${f(AY)}`],
  arcs: [
    // cada arco nasce do seu lado e passa do ápice, como o risco do compasso
    arc(C1, Math.PI - 0.16, 2 * Math.PI + apex1 + 0.34),
    arc(C2, 0.16, apex2 - 0.34)
  ],
  centers: [center(C1), center(C2)],
  frame: [outline(0), outline(D)]
};

type Props = { name: string; ar: number; crop: Crop; className?: string };

// recorte da gravura pela moldura interna, em px do canvas (que cobre a caixa da janela)
function archClip(w: number) {
  const s = w / U;
  const p = new Path2D();
  p.addPath(new Path2D(outline(D)), new DOMMatrix([s, 0, 0, s, -X0 * s, -AY * s]));
  return p;
}

export default function Window({ name, ar, crop, className = '' }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  usePen(ref, {
    name,
    file: `${name}.w.pen.json`,
    ar,
    crop,
    fit: 'slice',
    color: INK,
    paper: PARCHMENT,
    line: 1.15,
    hatchLine: 0.75,
    hatchAlpha: 0.6,
    gap: 5.5,
    streams: 6,
    phases: { c: [0, 0.48], h: [0.32, 0.82], d: [0.76, 1] },
    clip: w => archClip(w)
  });
  const path = (d: string, cls: string) => <path key={d} className={cls} d={d} pathLength={1} />;
  const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  return (
    <figure className={`window ${className}`} aria-hidden="true">
      <svg viewBox={`0 0 ${f(VBW)} ${f(VBH)}`}>
        <g className="window__build" fill="none">
          {LINES.base.map(d => path(d, 'cl cl--base'))}
          {LINES.arms.map(d => path(d, 'cl cl--arm'))}
          {LINES.arcs.map(d => path(d, 'cl cl--arc'))}
          {LINES.centers.map(d => path(d, 'cl cl--center'))}
        </g>
        <g className="window__frame" fill="none">
          {LINES.frame.map((d, i) => path(d, `cl cl--frame${i ? ' cl--inner' : ''}`))}
        </g>
      </svg>
      <canvas
        ref={ref}
        className="pen window__pen"
        style={{ left: pct(X0, VBW), top: pct(AY, VBH), width: pct(U, VBW), height: pct(YB - AY, VBH) }}
      />
    </figure>
  );
}
