# Fábio Moretão · Portfólio

**Site:** https://fabiomoretao.github.io/portfolio/

Portfólio de desenvolvedor full-stack montado como um livro antigo. Cada seção é um capítulo com capa escura e páginas de pergaminho, e as gravuras de domínio público vão sendo desenhadas a bico de pena conforme a rolagem.

![Hero: busto de mulher velada em 3D sobre o céu do norte de Dürer](docs/hero.jpg)

## O que tem no site

- **Hero em 3D:** um busto de mármore (escaneamento real) renderizado em Three.js, com o céu do norte de Dürer ao fundo. Ao rolar, uma luz cor de papel cresce a partir do cursor e abre a primeira página.
- **Capítulos como um livro:** Sobre mim, Projetos e Contato. Cada um tem uma capa escura com uma gravura e uma janela gótica traçada a compasso, com outra gravura desenhada dentro.
- **Gravuras desenhadas a bico de pena:** contornos, hachuras e por fim a impressão, tudo sincronizado com a rolagem.
- **Projetos:** três em destaque na página inicial e todos na página `#/projetos`. Cada projeto traz o problema, como foi resolvido e a stack. As telas abrem numa galeria circular, com uma gravura pintada ao fundo, e cada projeto tem um vídeo curto dele funcionando (`public/videos/`), aberto na mesma sala.

![Abertura do capítulo I: a janela gótica com o Fausto de Rembrandt](docs/capitulo.jpg)

## Projetos apresentados

| Projeto | O que é | Stack |
| --- | --- | --- |
| Turismo Timburi | Portal de turismo de Timburi (SP), feito em parceria com a Prefeitura, com área de parceiros | Next.js 16, React 19, Supabase, Playwright |
| Bancada | SaaS para oficinas de reparo de instrumentos (trabalho de graduação) | React 19, Express 5, Kysely, Zod |
| MindFlow | SaaS multi-tenant para clínicas de saúde mental | Next.js 15, Tailwind 4, HeroUI, Vitest |
| Detecção de Encontros | Algoritmo que acha pares a menos de 20 m no mesmo instante em grandes arquivos de geolocalização | Node.js 22, zero dependências |

## Stack do site

| Camada | Ferramentas |
| --- | --- |
| Base | React 19, TypeScript, Vite |
| Rolagem e animação | GSAP com ScrollTrigger, Lenis |
| 3D | Three.js |
| Componentes | [React Bits](https://reactbits.dev): CircularGallery, ClickSpark, EchoText, LightRays, ScrollReveal e SpotlightCard |
| Publicação | GitHub Pages, via GitHub Actions |

## Como funciona o bico de pena

O desenho das gravuras não é vídeo nem SVG pronto. O motor fica em `src/lib/pen.ts` e trabalha em três fases sobre um `<canvas>`:

1. **Contornos:** linhas extraídas da gravura (detector de bordas de Canny) e gravadas em `public/plates/*.pen.json`. Primeiro entram as linhas longas, que dão as formas, depois as curtas.
2. **Hachuras:** traços paralelos gerados no navegador a partir dos tons da imagem.
3. **Impressão:** a gravura original aparece por baixo dos traços e completa o desenho.

A rolagem (`ScrollTrigger`) controla o progresso de 0 a 1. Cada gravura pode ter três arquivos de traços:

| Arquivo | Uso |
| --- | --- |
| `nome.pen.json` | Gravura inteira (capas e apêndice) |
| `nome.w.pen.json` | Recorte dentro de uma janela gótica |
| `nome.f.pen.json` / `nome.bg.pen.json` | Pranchas dos projetos e fundo da galeria |

Algumas gravuras têm um trecho em carmim, como a rubrica de um livro antigo, já pintado no `.jpg`.

![Apêndice com todos os projetos](docs/projetos.jpg)

## Rodar localmente

Requer Node.js 22.

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # gera dist/
npm run preview   # serve o build
```

O `base` do Vite é relativo (`./`), então o mesmo build funciona no GitHub Pages, na Vercel ou em qualquer subcaminho.

## Estrutura

| Onde | O quê |
| --- | --- |
| `src/data.ts` | Todos os textos, em português e inglês: perfil, trajetória, stack, projetos, capítulos e gravuras de cada capítulo |
| `src/i18n.ts` | Idioma do site e a função `tr('português', 'english')` |
| `src/App.tsx` | Páginas (início e `#/projetos`) e a coreografia de rolagem |
| `src/styles.css` | Visual; as cores ficam em `:root` |
| `src/lib/pen.ts` | Motor do bico de pena |
| `src/lib/boot.ts` | Ligação com a tela de carregamento do `index.html` |
| `src/components/Window.tsx` | Janela gótica traçada a compasso, com a gravura dentro |
| `src/components/Plate.tsx` | Gravura de capa |
| `src/components/Statue.tsx` | Busto 3D do hero (`public/veiled.json`) |
| `src/components/ProjectVisual.tsx` | Pranchas dos projetos e galeria de telas |
| `src/components/reactbits/` | Componentes do React Bits |
| `public/plates/` | Gravuras e seus traços pré-calculados |
| `public/shots/` | Telas dos projetos, mostradas na galeria |

Para editar um texto ou trocar a gravura de um capítulo, basta mexer em `src/data.ts`.

## Currículo

O site oferece o currículo em PDF no idioma da página: `public/curriculo-fabio-moretao.pdf` e `public/resume-fabio-moretao.pdf`. O link aparece na primeira tela, no resumo e no contato. A fonte editável fica em `cv/` (ver `cv/LEIA-ME.md`).

## Idiomas

O site tem versão em português e em inglês. O idioma vem do navegador: se o primeiro idioma dele for português, o site abre em português; qualquer outro abre em inglês. Para escolher à mão, use `?lang=pt` ou `?lang=en` no endereço (por exemplo, `https://fabiomoretao.github.io/portfolio/?lang=en`).

Cada texto fica ao lado da tradução, com `tr('português', 'english')`. As telas e os vídeos dos projetos continuam em português, porque mostram os sistemas como eles são.

## Carregamento e celular

- Uma tela de carregamento, escrita direto no `index.html`, aparece antes do JavaScript. Ela sai quando o app, as fontes, os traços do céu e o modelo 3D estão prontos, ou depois de 12 s no máximo.
- No celular, a estátua usa menos pixels e desliga o antialias.
- Se o aparelho não tiver WebGL, se o modelo falhar ou se a rede estiver lenta, entra uma foto da mesma estátua (`public/veiled-poster.webp`), na mesma posição.

## Acessibilidade

Com "reduzir movimento" ativado no sistema, as gravuras já aparecem desenhadas e as animações de rolagem são simplificadas.

## Publicação

Cada push na `main` roda o workflow `.github/workflows/deploy.yml`, que faz o build e publica em https://fabiomoretao.github.io/portfolio/. Em **Settings → Pages**, a fonte precisa estar como **GitHub Actions**.

## Créditos das imagens

| Gravura | Onde aparece | Licença |
| --- | --- | --- |
| Albrecht Dürer, céu do norte, 1515 | Hero | Domínio público |
| Albrecht Dürer, *O desenhista e o alaúde*, 1525 | Resumo | Domínio público |
| Albrecht Dürer, *Melencolia I*, 1514 | Capa do capítulo I | Domínio público |
| Rembrandt, *Fausto*, c. 1652 | Janela do capítulo I | CC0, National Gallery of Art |
| Agostino Ramelli, *A roda de livros*, 1588 | Capa do capítulo II | Domínio público |
| Georgius Agricola, *De re metallica*, 1556 | Janela do capítulo II | Domínio público |
| E. Viollet-le-Duc, corte da catedral de Paris, 1856 | Contato | Domínio público |
| Matthäus Merian, vista de Unna | Galeria do Turismo Timburi | Domínio público |
| Jost Amman, *O relojoeiro* | Galeria do Bancada | Domínio público |
| G. B. Piranesi, aquedutos Giulia, Tepula e Marcia, 1756 | Fundo da galeria do MindFlow | Domínio público |
| *Musei Wormiani Historia*, 1655 | Apêndice | CC BY 4.0, Wellcome Collection |

Busto de mulher velada, atribuído a Raffaelle Monti: escaneamento 3D do Scan the World.

## Licença

O código do site é de Fábio Moretão. Os componentes em `src/components/reactbits/` seguem a licença do React Bits (MIT com Commons Clause, em `LICENSE.md` na mesma pasta), que proíbe vender ou redistribuir os componentes isoladamente.
