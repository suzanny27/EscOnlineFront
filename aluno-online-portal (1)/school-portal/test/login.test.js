import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('login submits email, password, and selected role and reports login failures', async () => {
  const source = await readFile(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8');

  assert.match(source, /login\(\{ email, senha, expectedRole: selectedRole \}\)/);
  assert.match(source, /role: 'aluno'/);
  assert.match(source, /role: 'professor'/);
  assert.match(source, /role: 'responsavel'/);
  assert.match(source, /role: 'gestao'/);
  assert.match(source, /onLogin\(user\)/);
  assert.match(source, /role="alert"/);
  assert.match(source, /type="submit"/);
  assert.doesNotMatch(source, /portal-teste-2026|TEST_ACCESS_PASSWORD/);
});
