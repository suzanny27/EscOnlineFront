# Aluno Online — Frontend

Aplicação frontend em React, Vite e Tailwind CSS para o portal Aluno Online.
Os dados acadêmicos vêm da API configurada por `VITE_API_URL`.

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

Configure `VITE_API_URL` com a origem do backend, por exemplo:

```env
VITE_API_URL=https://aluno-online-1.onrender.com
```

O cliente acrescenta `/api` uma única vez. Não inclua credenciais ou segredos
em variáveis `VITE_*`; seus valores são incorporados ao bundle do navegador.

O login envia `email` e `senha` para `POST /auth/login`. Por padrão, usa a
mesma origem configurada em `VITE_API_URL` (Render no exemplo acima). Para
desenvolvimento local, configure `VITE_AUTH_API_URL=http://localhost:8081`;
também é possível definir essa variável para outra origem. A resposta deve
conter `token`, `id` e `perfil`. O token é
mantido em `sessionStorage` durante a sessão do navegador e enviado como
`Authorization: Bearer ...` nas chamadas à API de dados.

Configure as origens locais assim quando o backend de dados também estiver em
`localhost:8081`:

```env
VITE_API_URL=http://localhost:8081
VITE_AUTH_API_URL=http://localhost:8081
```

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
