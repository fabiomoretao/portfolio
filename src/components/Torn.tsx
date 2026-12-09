import { useMemo } from 'react';

/**
 * Borda de papel rasgado. Fica colada na página de pergaminho e avança sobre a seção escura vizinha.
 * O contorno sai de ruído em três escalas (rasgo largo, dente médio e fibra), sempre igual para a mesma semente.
 * Por trás do papel, uma lasca mais clara imita as fibras brancas do rasgo.
 */

const W = 2400;
const H = 72;

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// ruído de valor 1D, suavizado
function noise1(r: () => number, step: number) {
  const n = Math.ceil(W / step) + 2;
  const v = Array.from({ length: n }, () => r() * 2 - 1);
  return (x: number) => {
    const i = Math.floor(x / step);
    const t = x / step - i;
    const s = t * t * (3 - 2 * t);
    return v[i] + (v[i + 1] - v[i]) * s;
  };
}

function edges(seed: string) {
  const r = rng(seed);
  const big = noise1(r, 340);
  const mid = noise1(r, 64);
  const fine = noise1(r, 13);
  const fib = noise1(r, 7);
  let paper = `M0 ${H}`;
  let rim = `M0 ${H}`;
  for (let x = 0; x <= W; x += 4) {
    // 0 = topo do svg (longe do papel); H = colado no papel
    const y = H * 0.56 + big(x) * 15 + mid(x) * 7 + fine(x) * 2.6 + (r() - 0.5) * 1.6;
    const lip = 1.6 + Math.max(0, fib(x)) * 4.2 + r() * 1.2;
    paper += `L${x} ${y.toFixed(1)}`;
    rim += `L${x} ${(y - lip).toFixed(1)}`;
  }
  paper += `L${W} ${H}Z`;
  rim += `L${W} ${H}Z`;
  return { paper, rim };
}

export default function Torn({ side, seed }: { side: 'top' | 'bottom'; seed: string }) {
  const { paper, rim } = useMemo(() => edges(seed), [seed]);
  return (
    <svg className={`torn torn--${side}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <path className="torn__rim" d={rim} />
      <path className="torn__paper" d={paper} />
    </svg>
  );
}
