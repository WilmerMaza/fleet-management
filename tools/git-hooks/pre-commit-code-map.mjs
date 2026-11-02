#!/usr/bin/env node
/**
 * Actualiza el mapa de código en pre-commit y re-añade artefactos publicados.
 *
 * Solo escribe bajo docs/codebase/ (no .cache). Si validate falla, aborta el commit.
 */

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function run(cmd, args) {
  const r = spawnSync(cmd, args, {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (r.status !== 0) {
    process.exit(r.status ?? 1);
  }
}

console.log('\n[pre-commit] code-map:update…');
run('npm', ['run', 'code-map:update', '--silent']);

console.log('[pre-commit] code-map:validate…');
run('npm', ['run', 'code-map:validate', '--silent']);

console.log('[pre-commit] staging docs/codebase (sin .cache; lo excluye .gitignore)…');
run('git', ['add', '-A', '--', 'docs/codebase']);

console.log('[pre-commit] code-map OK\n');
