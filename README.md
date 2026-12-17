ESC Online — Frontend

Sistema web escolar para gerenciamento e acompanhamento de informações acadêmicas, reunindo o acesso de alunos, responsáveis, professores e gestão escolar em uma única interface.

🔗 Aplicação online: esconlinefront-school-portal.vercel.app

Perfis de acesso

O acesso às telas e funcionalidades é controlado por autenticação JWT e dividido de acordo com o perfil do usuário:

Perfil:	O que pode acessar

Aluno
	Dados pessoais, boletim por bimestre, frequência escolar, calendário e envio/consulta de atestados.
Responsável
	Dados pessoais e acompanhamento acadêmico (notas, frequência e atestados) do aluno vinculado.
Professor
	Dados pessoais, turmas e disciplinas vinculadas, diário de classe, lançamento de notas e atestados.
Gestão Escolar
	Diretores, secretários e coordenadores com acesso a cadastros, vínculos de turmas e calendário letivo.
Administrador
	Controle administrativo geral do sistema.


Funcionalidades principais

• Autenticação com token JWT e persistência de sessão ao atualizar a página.
• Cadastro completo de alunos, professores, responsáveis e turmas.
• Vínculo entre alunos e responsáveis, e entre professores, turmas e disciplinas.
• Lançamento de notas e registro de frequência por turma.
• Upload, consulta e exclusão de atestados médicos.
• Consulta e gerenciamento do calendário letivo.
• Interface responsiva adaptada para computador, tablet e celular.

Tecnologias utilizadas

• Frontend: React 18, Vite, Tailwind CSS, JavaScript (Fetch API)
• Autenticação & Integração: JWT, API REST
• Backend (integração): Java, Spring Boot, PostgreSQL
• Deploy: Vercel (Frontend) e Render (Backend)

Como rodar localmente


Pré-requisitos

Certifique-se de ter o Node.js (v18+), npm e Git instalados na máquina.

Passo a passo

1. Clone o repositório e acesse a pasta do frontend:bash
git clone https://github.com/suzanny27/EscOnlineFront.git
cd EscOnlineFront/school-portal
Use o código com cuidado.
2. Instale as dependências:bash
npm install
Use o código com cuidado.
3. Inicie o servidor de desenvolvimento:bash
npm run dev
Use o código com cuidado.
4. Acesse no navegador:text
http://localhost:5173
Use o código com cuidado.

Configuração da API (opcional)

Por padrão, o frontend já aponta para a API hospedada no Render (https://aluno-online-1.onrender.com). Caso queira testar com um backend local ou outro servidor, crie um arquivo .env.local dentro da pasta school-portal:
env
VITE_API_URL=https://aluno-online-1.onrender.com
Use o código com cuidado.
Nota: Informe apenas a URL base, sem /api no final. Nunca insira senhas ou chaves privadas em variáveis VITE_.

Scripts disponíveis

Na pasta school-portal, você pode executar:
• npm run dev — Inicia o ambiente de desenvolvimento.
• npm test — Executa os testes automatizados.
• npm run build — Gera a versão otimizada para produção na pasta dist.
• npm run preview — Visualiza localmente a versão de produção gerada.

Estrutura de pastas

Mostrar código
Baixar SVG do diagrama

Endpoints integrados


Deploy (Vercel)

Para publicar atualizações na Vercel, configure o projeto com os seguintes parâmetros:
• Root Directory: school-portal
• Build Command: npm run build
• Output Directory: dist
• Environment Variable (se necessário): VITE_API_URL
