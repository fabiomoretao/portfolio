import { useEffect, useRef, useState } from 'react';

/**
 * Cursor do site. No hero, um ponto de luz (é ele que ilumina a estátua);
 * no resto da página, a estrela de 4 pontas da marca, que cresce sobre links e botões.
 * Só aparece em aparelhos com mouse; no toque, nada muda.
 */
export default function Cursor({ lightZone = '#inicio' }: { lightZone?: string }) {
  const [enabled] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const haloRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;
    const root = rootRef.current;
    const halo = haloRef.current;
    if (!root || !halo) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.add('has-cursor');

    const p = { x: -200, y: -200 };
    const h = { x: -200, y: -200 };
    let raf = 0;

    const loop = () => {
      h.x += (p.x - h.x) * (reduce ? 1 : 0.18);
      h.y += (p.y - h.y) * (reduce ? 1 : 0.18);
      root.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      halo.style.transform = `translate3d(${h.x}px, ${h.y}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      p.x = e.clientX;
      p.y = e.clientY;
      const t = e.target as Element | null;
      // com a luz do hero acesa (o hero vira pergaminho), o cursor passa a ser o do papel
      const lit = !!t?.closest?.('.is-lit');
      const inLight = !lit && !!t?.closest?.(lightZone);
      const onLink = !!t?.closest?.('a, button, [role="button"]');
      root.dataset.surface = lit || t?.closest?.('.paper') ? 'paper' : 'dark';
      root.dataset.mode = inLight ? 'light' : 'star';
      halo.dataset.mode = inLight ? 'light' : 'star';
      root.dataset.hover = onLink ? 'true' : 'false';
      root.dataset.hidden = 'false';
      halo.dataset.hidden = 'false';
    };
    const onLeave = () => {
      root.dataset.hidden = 'true';
      halo.dataset.hidden = 'true';
    };
    const onDown = () => (root.dataset.down = 'true');
    const onUp = () => (root.dataset.down = 'false');

    // rolando sem mexer o mouse, o que está sob o cursor muda: confere de novo
    let probe = 0;
    const onScroll = () => {
      if (probe) return;
      probe = requestAnimationFrame(() => {
        probe = 0;
        const t = document.elementFromPoint(p.x, p.y);
        if (t) root.dataset.surface = t.closest('.paper') ? 'paper' : 'dark';
      });
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(probe);
      document.documentElement.classList.remove('has-cursor');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
    };
  }, [enabled, lightZone]);

  if (!enabled) return null;
  return (
    <>
      <div ref={haloRef} className="cursor-halo" data-mode="star" data-hidden="true" aria-hidden="true" />
      <div ref={rootRef} className="cursor" data-mode="star" data-hidden="true" aria-hidden="true">
        <span className="cursor__light" />
        <svg className="cursor__star" viewBox="0 0 24 24">
          <path d="M12 0c.6 6.4 5.6 11.4 12 12-6.4.6-11.4 5.6-12 12-.6-6.4-5.6-11.4-12-12C6.4 11.4 11.4 6.4 12 0Z" />
        </svg>
      </div>
    </>
  );
}
