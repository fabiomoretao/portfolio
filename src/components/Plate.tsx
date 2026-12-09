import { useLayoutEffect, useRef } from 'react';
import type { CSSProperties, RefObject } from 'react';
import { Pen } from '../lib/pen';
import type { Crop, PenOptions } from '../lib/pen';

export type { Crop };

/** Canvas com uma gravura desenhada a bico de pena; a rolagem chama canvas.pen.set(p). */
export function usePen(ref: RefObject<HTMLCanvasElement | null>, opts: PenOptions) {
  const key = JSON.stringify({ ...opts, clip: !!opts.clip });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const pen = new Pen(el, opts);
    (el as HTMLCanvasElement & { pen?: Pen }).pen = pen;
    return () => pen.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

export const INK = '#1a1712';
export const PARCHMENT = '#efe9dc'; // o mesmo --bg das páginas de pergaminho
export const CHALK = '#fbf6ec';

type Props = {
  name: string;
  ar: number;
  crop?: Crop;
  className?: string;
  tone?: 'light' | 'ink'; // traço claro sobre o escuro (capas) ou tinta sobre o papel
  phases?: PenOptions['phases'];
  art?: 'line' | 'invert'; // como termina na capa escura (ver data.ts)
};

export default function Plate({ name, ar, crop = [0, 0, 1, 1], className = '', tone = 'light', phases, art }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  usePen(ref, {
    name,
    ar,
    crop,
    color: tone === 'light' ? CHALK : INK,
    line: tone === 'light' ? 1 : 1.15,
    hatchLine: tone === 'light' ? 0.6 : 0.75,
    lineAlpha: tone === 'light' ? 0.95 : 0.92,
    hatchAlpha: tone === 'light' ? 0.5 : 0.6,
    gap: 6,
    streams: 6,
    invert: art === 'invert',
    art: art === 'line' ? `./plates/${name}-line.png` : '',
    ...(phases ? { phases } : {})
  });
  const vw = (crop[2] - crop[0]) * 1000;
  const vh = ((crop[3] - crop[1]) * 1000) / ar;
  return (
    <figure className={`plate plate--${name}${art === 'invert' ? ' plate--invert' : ''} ${className}`} style={{ '--ar': vw / vh } as CSSProperties} aria-hidden="true">
      <canvas ref={ref} className="pen" />
    </figure>
  );
}
