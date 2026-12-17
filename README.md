
ESC Online

Sistema web escolar para gerenciamento e acompanhamento de informações acadêmicas. A plataforma permite o acesso de alunos, responsáveis, professores e equipes da gestão escolar por perfis específicos.

Sobre o projeto

O ESC Online foi desenvolvido para organizar a consulta e o gerenciamento das informações escolares em uma interface única.

Principais funcionalidades

Login com autenticação JWT
Dados pessoais por perfil
Boletim por disciplina e bimestre
Frequência escolar
Calendário letivo
Envio e consulta de atestados
Cadastro de alunos
Cadastro de professores
Cadastro de responsáveis
Gerenciamento de turmas
Vínculo entre alunos e responsáveis
Vínculo entre professores, turmas e disciplinas
Lançamento de notas pelo professor
Visualização do boletim pelo aluno e responsável
Interface responsiva para computador, tablet e celular
Perfis de acesso

Alunos podem consultar seus dados pessoais, boletim, frequência e atestados.

Responsáveis podem consultar os dados pessoais e acompanhar o aluno vinculado.

Professores podem consultar seus dados pessoais, turmas, diário, notas e atestados.

Diretores, secretários e coordenadores podem utilizar os recursos de cadastros, turmas e calendário letivo.

Administradores possuem acesso administrativo ao sistema.

Tecnologias utilizadas

React 18
Vite
Tailwind CSS
JavaScript
Fetch API
JWT
API REST
PostgreSQL no backend
Spring Boot no backend
Vercel no frontend
Render no backend
Como executar o projeto

Pré-requisitos

Antes de executar o projeto, instale o Node.js 18 ou uma versão superior, o npm e o Git.

Verifique as instalações com os seguintes comandos:

node --version

npm --version

git --version

Clonar o projeto

git clone https://github.com/suzanny27/EscOnlineFront.git

Depois entre na pasta do projeto:

cd EscOnlineFront/school-portal

Instalar as dependências

npm install

Executar em ambiente local

npm run dev

Abra no navegador:

http://localhost:5173

Configuração da API

Por padrão, o frontend utiliza o backend hospedado no endereço:

https://aluno-online-1.onrender.com

Normalmente não é necessário criar uma variável de ambiente.

Caso seja necessário apontar o frontend para outro backend, crie um arquivo chamado .env.local dentro da pasta school-portal e adicione:

VITE_API_URL=https://aluno-online-1.onrender.com

Informe apenas o endereço base da API. Não coloque /api no final do endereço.

As variáveis iniciadas por VITE_ ficam disponíveis no navegador. Nunca coloque senhas, tokens privados ou outros segredos nessas variáveis.

Login

O login é realizado pela seguinte rota:

POST /auth/login

Exemplo de dados enviados:

{
"email": "usuario@email.com",
"senha": "senha_do_usuario"
}

Após o login, o backend retorna o perfil do usuário e o token JWT. O frontend utiliza o token nas próximas requisições protegidas:

Authorization: Bearer <token>

Os dados da sessão são restaurados quando a página é atualizada.

Cadastro de professores

A Gestão Escolar pode cadastrar um professor informando:

Nome
CPF
E-mail
Senha
Confirmação da senha
Telefone
Endereço, quando necessário
Turmas e disciplinas vinculadas
O cadastro utiliza:

POST /api/professores

O e-mail e a senha informados são usados posteriormente pelo professor para entrar no sistema.

Cadastro de responsáveis

A Gestão Escolar pode cadastrar um responsável informando:

Nome
CPF
E-mail
Senha
Confirmação da senha
Aluno vinculado
O cadastro utiliza:

POST /api/responsaveis

O responsável entra no sistema utilizando o e-mail e a senha cadastrados.

Os dados da conta devem ser criados junto ao cadastro escolar. Professores e responsáveis não devem ser cadastrados pela rota /auth/usuarios.

Principais rotas da API

Login:

POST /auth/login

Alunos:

GET /api/alunos
GET /api/alunos/{matricula}
POST /api/alunos
PUT /api/alunos/{matricula}
DELETE /api/alunos/{matricula}

Professores:

GET /api/professores
GET /api/professores/{id}
POST /api/professores
GET /api/professores/{id}/turmas

Responsáveis:

GET /api/responsaveis
GET /api/responsaveis/{id}
POST /api/responsaveis

Turmas:

GET /api/turmas
POST /api/turmas
PUT /api/turmas/{id}
DELETE /api/turmas/{id}

Boletim e notas:

GET /api/notas/aluno/{matricula}
POST /api/notas

Frequência:

GET /api/frequencia/aluno/{matricula}?mes=2026-12
POST /api/frequencia

Calendário letivo:

GET /api/calendario-letivo?ano=2026
POST /api/calendario-letivo
PUT /api/calendario-letivo/{id}
DELETE /api/calendario-letivo/{id}

Atestados:

GET /api/Atestados?mes=2026-12
POST /api/Atestados/upload
DELETE /api/Atestados/{id}

Permissões

O backend controla o acesso aos dados.

Cada perfil visualiza somente os recursos permitidos para a sua conta.

O aluno consulta seus próprios dados.

O responsável consulta os dados do aluno vinculado.

O professor consulta as turmas e disciplinas vinculadas.

A gestão escolar administra cadastros e turmas.

O administrador possui o acesso administrativo correspondente ao seu perfil.

Quando uma rota não estiver disponível ou não estiver publicada no backend, o frontend apresenta a mensagem:

Recurso ainda indisponível no servidor

O frontend não cria dados fictícios, mock ou estados locais para substituir informações vindas da API.

Build

Para gerar a versão de produção:

npm run build

Os arquivos serão criados na pasta dist.

Para visualizar a versão compilada:

npm run preview

Testes

Na pasta school-portal, execute:

npm test

Para validar o projeto antes de publicar:

npm test
npm run build

Deploy na Vercel

Acesse o painel da Vercel.

Conecte o repositório suzanny27/EscOnlineFront.

Configure o diretório raiz como school-portal.

Configure o comando de build como npm run build.

Configure o diretório de saída como dist.

Faça o deploy.

Variável de ambiente na Vercel

A variável VITE_API_URL só é necessária caso o backend esteja em outro endereço.

Para configurar:

Acesse Settings.

Entre em Environment Variables.

Adicione a variável VITE_API_URL.

Informe como valor:

https://aluno-online-1.onrender.com

Faça um novo deploy.
Após alterar uma variável de ambiente, o deploy precisa ser iniciado novamente para aplicar a alteração.

Estrutura do projeto

school-portal/

public/
src/
components/
context/
pages/
gestao/
professor/
responsavel/
services/
test/
package.json
vite.config.js
Segurança

Não armazenar senhas no frontend
Não armazenar tokens fixos no código
Não registrar tokens completos no navegador ou no console
Não colocar credenciais em variáveis iniciadas por VITE_
Não usar dados fictícios no lugar das informações da API
Não enfraquecer as permissões das páginas
Não substituir a autenticação JWT por armazenamento local
Continuar protegendo os endpoints no backend
Status do projeto

O frontend utiliza autenticação JWT, integrações REST e telas organizadas por perfil.

O build de produção e os testes automatizados podem ser executados pelos comandos:

npm test

npm run build

O backend continua responsável pela autenticação, autorização, validações e persistência dos dados no banco PostgreSQL.
