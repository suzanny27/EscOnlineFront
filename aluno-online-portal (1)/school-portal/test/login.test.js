import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('login submits credentials, uses the selected profile, and reports login failures', async () => {
  const source = await readFile(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8');

  assert.match(source, /Sou responsável/);
  assert.match(source, /Use seu e-mail e a senha cadastrados pela Gestão Escolar/);
  assert.match(source, /Este aluno ainda não tem responsável vinculado/);
  assert.match(source, /Recurso ainda indisponível no servidor/);
  assert.match(source, /type="password"/);
  assert.match(source, /role: 'aluno'/);
  assert.match(source, /role: 'professor'/);
  assert.match(source, /role: 'responsavel'/);
  assert.match(source, /role: 'gestao'/);
  assert.match(source, /onLogin\(user\)/);
  assert.match(source, /role="alert"/);
  assert.match(source, /type="submit"/);
  assert.doesNotMatch(source, /portal-teste-2026|TEST_ACCESS_PASSWORD/);
});

test('professor and responsible login use existing role destinations and account areas', async () => {
  const source = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');

  assert.match(source, /professor:\s*'diario'/);
  assert.match(source, /responsavel:\s*'inicio'/);
  assert.match(source, /setActivePage\(startPageByRole\[loggedInUser\.role\]\)/);
  assert.match(source, /isProfessor \? professorPages/);
  assert.match(source, /isResponsavel \? responsavelPages/);
  assert.doesNotMatch(source, /role === 'responsavel' && !matricula/);
});

test('student, professor, responsible, and management menus expose the supported personal and certificate pages', async () => {
  const app = await readFile(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const sidebar = await readFile(new URL('../src/components/Sidebar.jsx', import.meta.url), 'utf8');

  assert.match(sidebar, /key: 'dados-pessoais', label: 'Dados Pessoais'/);
  assert.match(sidebar, /key: 'atestados', label: 'Atestados'/);
  assert.match(app, /professorMenuItems = \[[\s\S]*key: 'dados-pessoais'[\s\S]*key: 'atestados'/);
  assert.match(app, /gestaoMenuItems = \[[\s\S]*key: 'dados-pessoais'/);
  assert.match(app, /responsavelMenuItems = \[[\s\S]*key: 'dados-pessoais'/);
  assert.match(app, /'dados-pessoais': \{ title: 'Dados pessoais', component: DadosPessoais \}/);
  assert.match(app, /atestados: \{ title: 'Atestados', component: Atestados \}/);
});

test('teacher and responsible forms require email and a 12-to-72-character password', async () => {
  const source = await readFile(new URL('../src/components/NovoCadastroModal.jsx', import.meta.url), 'utf8');

  assert.match(source, /senhaProfessorLength < 12/);
  assert.match(source, /senhaProfessorLength > 72/);
  assert.match(source, /senhaResponsavelLength < 12/);
  assert.match(source, /senhaResponsavelLength > 72/);
  assert.match(source, /A senha excede o limite aceito pelo servidor/);
  assert.match(source, /E-mail de acesso/);
  assert.match(source, /autoComplete="username" required value=\{responsavelForm\.email\}/);
  assert.match(source, /type="password" autoComplete="new-password" minLength=\{12\} maxLength=\{72\} required value=\{responsavelForm\.senha\}/);
});
