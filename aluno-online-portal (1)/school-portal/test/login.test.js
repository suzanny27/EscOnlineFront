import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

test('login does not validate a local password or offer access without backend auth', async () => {
  const source = await readFile(new URL('../src/pages/Login.jsx', import.meta.url), 'utf8');

  assert.match(source, /O backend ainda não oferece um endpoint de login/);
  assert.doesNotMatch(source, /portal-teste-2026|TEST_ACCESS_PASSWORD|onLogin/);
});
