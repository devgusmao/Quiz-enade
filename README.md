# Quiz ENADE — Ciência da Computação

Quiz estático (HTML + CSS + JS puro, sem build) para estudar para o ENADE de Ciência da Computação.

- Questões objetivas com gabarito comentado e exemplo prático (código, tabela ou caso real) em cada uma
- Filtro por tema e fonte, ordem aleatória, alternativas embaralhadas
- Modo estudo (correção na hora) e modo prova (gabarito no final, com cronômetro)
- Caderno de erros e histórico salvos no navegador (localStorage)
- Resposta-modelo da questão discursiva
- Responsivo para celular, tema claro/escuro

## Rodar localmente

Abra o `index.html` no navegador. Não precisa de servidor.

## Publicar no Cloudflare Pages

1. Suba esta pasta para um repositório no GitHub.
2. No painel da Cloudflare: **Workers & Pages → Create → Pages → Connect to Git** e escolha o repositório.
3. Configuração de build:
   - Framework preset: **None**
   - Build command: *(deixe vazio)*
   - Build output directory: **/**
4. Clique em **Save and Deploy**. Cada novo push na branch principal publica de novo automaticamente.

## Adicionar questões

Edite `js/questions.js` e acrescente um objeto ao array `Q`:

```js
{s:'extra', t:'Redes', q:'Enunciado...', o:['A','B','C','D','E'], a:1, e:'Explicação do gabarito.', x:'Exemplo prático com `código`.'}
```

| Campo | Significado |
|---|---|
| `s` | `'sim'` (simulado) ou `'extra'` |
| `t` | tema (aparece no filtro automaticamente) |
| `q` | enunciado |
| `o` | alternativas, na ordem A–E |
| `a` | índice da correta (0 = A, 1 = B, …) |
| `e` | explicação mostrada após responder |
| `x` | exemplo prático (opcional), mostrado no acerto e no erro. Aceita `` `código` `` e blocos ```` ``` ```` com quebra de linha `\n` |

## Aviso

Material de estudo não oficial, sem vínculo com o INEP.
