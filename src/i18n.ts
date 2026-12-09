// Idioma do site: português ou inglês.
// Quem decide é o script no <head> do index.html (idioma do navegador, ou ?lang=pt / ?lang=en na URL),
// que já marca <html lang> antes de tudo; aqui só se lê o que ele marcou.

export type Lang = 'pt' | 'en';

export const lang: Lang = document.documentElement.lang.toLowerCase().startsWith('en') ? 'en' : 'pt';

/** O texto no idioma do site: tr('Projetos', 'Projects'). */
export const tr = <T,>(pt: T, en: T): T => (lang === 'en' ? en : pt);
