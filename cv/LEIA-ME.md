# Currículo

Fonte editável dos currículos que o site oferece para baixar.

| Arquivo | Vira |
| --- | --- |
| `curriculo-pt.html` | `public/curriculo-fabio-moretao.pdf` (site em português) |
| `resume-en.html` | `public/resume-fabio-moretao.pdf` (site em inglês) |
| `curriculo.css` | Visual dos dois: A4, uma página, uma coluna |

## Como atualizar

1. Edite o texto no `.html`.
2. Abra o arquivo no Chrome, `Ctrl+P` → **Salvar como PDF**, margens **Padrão**, com **Gráficos de plano de fundo** marcado.
3. Salve por cima do PDF correspondente em `public/` e faça o push.

Mantenha em uma página. Se passar, corte texto antes de diminuir a fonte.

A fonte do nome (Gloock, licença SIL OFL) está em `gloock.woff2`. O corpo usa Inter; sem ela instalada, o navegador usa Helvetica ou Arial.
