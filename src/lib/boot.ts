/**
 * Tela de carregamento (index.html): o site só aparece quando as partes do primeiro quadro
 * estão prontas ('app', 'fonts', 'sky', 'statue') ou depois de um tempo máximo.
 * Sem a tela (por exemplo, num build sem o index.html), tudo segue como pronto.
 */
type Boot = { done: (k: string) => void; ready: () => boolean };

const boot = () => (window as unknown as { __boot?: Boot }).__boot;

export const bootDone = (...keys: string[]) => keys.forEach(k => boot()?.done(k));

/** Chama `cb` quando a tela de carregamento sai (ou já, se ela não existe ou já saiu). Devolve o cancelamento. */
export function onSiteReady(cb: () => void) {
  const b = boot();
  if (!b || b.ready()) {
    cb();
    return () => {};
  }
  const h = () => cb();
  window.addEventListener('site:ready', h, { once: true });
  return () => window.removeEventListener('site:ready', h);
}
