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
  art?: 'invert'; // como termina na capa escura (ver data.ts)
};

// gravura de capa: traço claro sobre o escuro
export default function Plate({ name, ar, art }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  usePen(ref, {
    name,
    ar,
    color: CHALK,
    line: 1,
    hatchLine: 0.6,
    lineAlpha: 0.95,
    hatchAlpha: 0.5,
    gap: 6,
    streams: 6,
    invert: art === 'invert'
  });
  return (
    <figure className={`plate plate--${name}${art === 'invert' ? ' plate--invert' : ''}`} style={{ '--ar': ar } as CSSProperties} aria-hidden="true">
      <canvas ref={ref} className="pen" />
    </figure>
  );
}
