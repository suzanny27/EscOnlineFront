# Aluno Online — Frontend

Aplicação frontend em React, Vite e Tailwind CSS para o portal Aluno Online.
Os dados acadêmicos vêm da API configurada por `VITE_API_URL`, que por padrão
usa `https://aluno-online-1.onrender.com`.

## Como rodar

```bash
npm install
npm run dev
```

Abra http://localhost:5173

## Build de produção

```bash
npm run build
npm run preview
```

## API e autenticação

O cliente HTTP baseado em `fetch` usa `VITE_API_URL` como origem da API. Por
padrão, usa `https://aluno-online-1.onrender.com`. Se configurar a variável,
informe apenas a origem, sem `/api` ou barra final, por exemplo:

```env
VITE_API_URL=https://aluno-online-1.onrender.com
```

Na Vercel, `VITE_API_URL` é opcional enquanto o valor padrão estiver correto.
Se configurar ou corrigir a variável em **Settings > Environment Variables**,
use a origem acima nos ambientes necessários e faça um novo deploy para aplicar
o valor. O `.env` local não configura a Vercel. Não inclua credenciais ou
segredos em variáveis `VITE_*`, pois são incorporados ao bundle.

O login envia `email` e `senha` para `POST /auth/login`; ao marcar "Sou
responsável", também envia `comoResponsavel: true`. Essa rota não recebe o
prefixo `/api`. A resposta contém `token`, `tipo`, `id`, `nome`, `email` e
`perfil`. O token é mantido em `localStorage` e enviado como
`Authorization: Bearer ...` nas chamadas protegidas. O login aguarda até 90
segundos para acomodar a inicialização do backend e apresenta mensagens
distintas para timeout, conexão, credenciais inválidas e erro do servidor.

As demais rotas mantêm o prefixo `/api/...`, por exemplo `GET /api/alunos`.
O backend valida o JWT e continua protegendo as chamadas sem token.

## Estrutura

```
src/
  components/   -> Button, Card, Navbar, Sidebar, Modal (reutilizáveis)
  pages/        -> Login, Dashboard, StudentInfo, Partners, Feedback
  App.jsx       -> orquestra autenticação e navegação (useState, sem router)
  index.css     -> Tailwind + estilos base
```

## Paleta de cores

| Token       | Hex       | Uso                                   |
|-------------|-----------|----------------------------------------|
| brand-900   | `#1e478f` | headers, texto de destaque             |
| brand-700   | `#2250c8` | botões primários, hover forte          |
| brand-500   | `#4a77c6` | elementos secundários                  |
| brand-400   | `#0058f3` | CTAs, ícones ativos, cabeçalhos de card|
| brand-50    | `#eef4ff` | fundos suaves, hover leve              |

> Nota: o hex `#250c8` informado no briefing tem 5 dígitos (inválido em
> CSS). Foi interpretado como `#2250c8`, o valor coerente com a escala de
> azuis fornecida (`#4a77c6`, `#1e478f`, `#0058f3`). Ajuste em
> `tailwind.config.js` se o valor pretendido era outro.

## Observações de acessibilidade e estados

- Todos os botões têm estados `hover`/`active` (ver `components/Button.jsx`).
- Inputs têm anel de foco visível (`focus:ring-2`) e outline de teclado global
  em `index.css`.
- Menu lateral vira drawer com overlay em telas `< md` (mobile-first).
