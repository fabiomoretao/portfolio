# Portfólio — Fábio Moretão

Site pessoal em forma de livro antigo: um hero com um busto em mármore renderizado em Three.js sob o céu do norte de Dürer, capítulos com capas escuras e páginas de pergaminho, e gravuras de domínio público desenhadas a bico de pena conforme a rolagem.

**Stack:** React 19 · TypeScript · Vite · GSAP (ScrollTrigger) · Lenis · Three.js · [React Bits](https://reactbits.dev)

## Rodar

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # gera dist/ (base relativa: funciona na Vercel, Netlify ou GitHub Pages)
```

## Estrutura

| Onde | O quê |
| --- | --- |
| `src/data.ts` | Todos os textos: perfil, trajetória, stack, projetos e capítulos |
| `src/App.tsx` | Páginas e animações de rolagem (início e `#/projetos`, com todos os projetos) |
| `src/styles.css` | Visual (cores no topo, em `:root`) |
| `src/components/Statue.tsx` | Busto 3D do hero (`public/veiled.json`, glTF) |
| `src/components/ProjectVisual.tsx` | Pranchas dos projetos e a galeria de telas |
| `src/lib/pen.ts` | Motor do "bico de pena": desenha contornos e hachuras de uma gravura a partir de `*.pen.json` |
| `public/plates/` | Gravuras e os traços pré-calculados de cada uma |
| `public/shots/` | Telas dos projetos (galeria) |

## React Bits

Em `src/components/reactbits/` (TS + CSS, do repositório oficial; licença em `LICENSE.md`):
CircularGallery (galeria de telas), EchoText (sobrenome), LightRays (luz do hero), ScrollReveal (resumo), SpotlightCard (cards dos projetos) e ClickSpark (faíscas no clique).

## Créditos das imagens

Gravuras em domínio público: Albrecht Dürer (*Melencolia I*, *O desenhista e o alaúde*, céu do norte), Agostino Ramelli (*A roda de livros*), Rembrandt (*Fausto*, National Gallery of Art, CC0), Georgius Agricola (bomba de corrente, *De re metallica*), E. Viollet-le-Duc (corte da catedral de Paris), Matthäus Merian (vista de Unna), Jost Amman (*O relojoeiro*) e G. B. Piranesi (aquedutos Giulia, Tepula e Marcia). *Musei Wormiani Historia* (1655): Wellcome Collection, CC BY 4.0. Busto de mulher velada, atribuído a Raffaelle Monti: escaneamento do Scan the World.

## Deploy

O site é publicado no GitHub Pages pelo workflow `.github/workflows/deploy.yml`, a cada push na `main`: https://fabiomoretao.github.io/portfolio/

Na primeira vez, em **Settings → Pages**, a fonte deve ser **GitHub Actions**.
