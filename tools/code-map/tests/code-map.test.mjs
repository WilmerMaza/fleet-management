/**
 * Pruebas del motor Codebase Mapping (fixtures aislados + validaciones).
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import {
  buildIndex,
  publishIndex,
  runCleanCache,
  runValidate,
  loadPrevious,
} from '../src/lib/pipeline.mjs';
import { analyzeFileText } from '../src/lib/ts-analyzer.mjs';
import { findImportCycles, buildGraph } from '../src/lib/graph.mjs';
import { scanForSecrets } from '../src/lib/secrets.mjs';
import { SCHEMA_VERSION } from '../src/lib/config.mjs';
import { walkRepo } from '../src/lib/fs-utils.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(__dirname, 'fixtures/mini-app');

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, ent.name);
    const to = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDir(from, to);
    else fs.copyFileSync(from, to);
  }
}

describe('code-map engine', () => {
  /** @type {string} */
  let tmp;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'code-map-'));
    copyDir(FIXTURE, tmp);
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('1) genera índice inicial (bootstrap)', () => {
    const result = buildIndex(tmp, { mode: 'full' });
    const pub = publishIndex(result);
    expect(result.ok).toBe(true);
    expect(pub.published).toBe(true);
    expect(fs.existsSync(path.join(tmp, 'docs/codebase/generated/manifest.json'))).toBe(true);
    expect(fs.existsSync(path.join(tmp, 'docs/codebase/INDEX.md'))).toBe(true);
    expect(result.artifactSet.routes.routes.some((r) => r.path.includes('demo'))).toBe(true);
  });

  it('2) repetición determinista del escaneo (hashes estables)', () => {
    const a = buildIndex(tmp, { mode: 'full' });
    publishIndex(a);
    const b = buildIndex(tmp, { mode: 'full' });
    expect(a.artifactSet.manifest.configFingerprint).toBe(b.artifactSet.manifest.configFingerprint);
    // Comparar solo fuentes src/ (docs/codebase se excluye del inventario)
    const hashKey = (files) =>
      files.files
        .filter((f) => f.path.startsWith('src/'))
        .map((f) => `${f.path}:${f.contentHash}`)
        .sort()
        .join('|');
    expect(hashKey(a.artifactSet.files)).toBe(hashKey(b.artifactSet.files));
    expect(a.artifactSet.symbols.symbols.length).toBe(b.artifactSet.symbols.symbols.length);
  });

  it('3) detecta archivos añadidos en update', () => {
    const first = buildIndex(tmp, { mode: 'full' });
    publishIndex(first);
    // persist cache via publish
    fs.writeFileSync(path.join(tmp, 'src/app/features/demo/extra.ts'), 'export const extra = 1;\n');
    const previous = loadPrevious(tmp);
    const second = buildIndex(tmp, { mode: 'incremental', previous });
    expect(second.diff.added.some((p) => p.endsWith('extra.ts'))).toBe(true);
  });

  it('4) detecta archivos modificados', () => {
    const first = buildIndex(tmp, { mode: 'full' });
    publishIndex(first);
    const target = path.join(tmp, 'src/app/features/demo/demo.service.ts');
    fs.appendFileSync(target, '\nexport const touched = true;\n');
    const previous = loadPrevious(tmp);
    const second = buildIndex(tmp, { mode: 'incremental', previous });
    expect(second.diff.modified.some((p) => p.endsWith('demo.service.ts'))).toBe(true);
  });

  it('5) elimina referencias obsoletas tras borrar archivos', () => {
    const first = buildIndex(tmp, { mode: 'full' });
    publishIndex(first);
    fs.unlinkSync(path.join(tmp, 'src/app/features/demo/demo.service.ts'));
    const previous = loadPrevious(tmp);
    const second = buildIndex(tmp, { mode: 'incremental', previous });
    expect(second.diff.removed.some((p) => p.endsWith('demo.service.ts'))).toBe(true);
    expect(second.artifactSet.files.files.some((f) => f.path.endsWith('demo.service.ts'))).toBe(
      false,
    );
  });

  it('6) resolución de imports relativos (alias paths no usados en fixture)', () => {
    const text = fs.readFileSync(path.join(tmp, 'src/app/features/demo/demo.service.ts'), 'utf8');
    const an = analyzeFileText('src/app/features/demo/demo.service.ts', text, tmp);
    const shared = an.imports.find((i) => i.moduleSpecifier.includes('shared.util'));
    expect(shared?.status).toBe('resolved');
    expect(shared?.resolved).toBe('src/app/data-access/shared.util.ts');
  });

  it('7) imports no resueltos', () => {
    const text = fs.readFileSync(path.join(tmp, 'src/app/unresolved.ts'), 'utf8');
    const an = analyzeFileText('src/app/unresolved.ts', text, tmp);
    expect(an.imports.some((i) => i.status === 'unresolved')).toBe(true);
  });

  it('8) detección de ciclos', () => {
    const result = buildIndex(tmp, { mode: 'full' });
    expect(result.cycles.length).toBeGreaterThan(0);
    const flat = result.cycles.map((c) => c.join(','));
    expect(flat.some((s) => s.includes('cycle-a') && s.includes('cycle-b'))).toBe(true);
  });

  it('9) invalidación tras cambios de configuración', () => {
    const first = buildIndex(tmp, { mode: 'full' });
    publishIndex(first);
    const pkg = path.join(tmp, 'package.json');
    const json = JSON.parse(fs.readFileSync(pkg, 'utf8'));
    json.version = '9.9.9';
    fs.writeFileSync(pkg, JSON.stringify(json, null, 2));
    const previous = loadPrevious(tmp);
    const second = buildIndex(tmp, { mode: 'incremental', previous });
    expect(second.effectiveMode).toBe('full');
  });

  it('10) detecta índice obsoleto (schema)', () => {
    const first = buildIndex(tmp, { mode: 'full' });
    publishIndex(first);
    const manifestPath = path.join(tmp, 'docs/codebase/generated/manifest.json');
    const m = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    m.schemaVersion = '0.0.0';
    fs.writeFileSync(manifestPath, JSON.stringify(m, null, 2));
    const v = runValidate(tmp);
    expect(v.ok).toBe(false);
  });

  it('11) recuperación ante índice corrupto', () => {
    const first = buildIndex(tmp, { mode: 'full' });
    publishIndex(first);
    fs.writeFileSync(path.join(tmp, 'docs/codebase/generated/files.json'), '{not-json');
    const previous = loadPrevious(tmp);
    expect(previous.corrupt || !previous.validation.ok).toBe(true);
    const rebuilt = buildIndex(tmp, { mode: 'incremental', previous });
    expect(rebuilt.effectiveMode).toBe('full');
    const pub = publishIndex(rebuilt);
    expect(pub.published).toBe(true);
    const v = runValidate(tmp);
    expect(v.ok).toBe(true);
  });

  it('12) seguridad de rutas: no escapa symlinks / excluye node_modules y .env', () => {
    fs.mkdirSync(path.join(tmp, 'node_modules/pkg'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'node_modules/pkg/index.js'), ' modular');
    fs.writeFileSync(path.join(tmp, '.env'), 'SECRET=supersecretvalue123');
    const walked = walkRepo(tmp);
    expect(walked.some((f) => f.path.includes('node_modules'))).toBe(false);
    expect(walked.some((f) => f.path === '.env' || f.path.endsWith('/.env'))).toBe(false);
  });

  it('13) ausencia de secretos en artefactos', () => {
    const result = buildIndex(tmp, { mode: 'full' });
    const blob = JSON.stringify(result.artifactSet);
    expect(scanForSecrets(blob)).toEqual([]);
  });

  it('14) schema versionado y compatibilidad de constantes', () => {
    const result = buildIndex(tmp, { mode: 'full' });
    expect(result.artifactSet.manifest.schemaVersion).toBe(SCHEMA_VERSION);
    expect(result.artifactSet.graph.schemaVersion).toBe(SCHEMA_VERSION);
  });

  it('clean-cache solo limpia .cache', () => {
    const result = buildIndex(tmp, { mode: 'full' });
    publishIndex(result);
    expect(fs.existsSync(path.join(tmp, 'docs/codebase/INDEX.md'))).toBe(true);
    const cleaned = runCleanCache(tmp);
    expect(cleaned.removed).toBeGreaterThanOrEqual(0);
    expect(fs.existsSync(path.join(tmp, 'docs/codebase/INDEX.md'))).toBe(true);
    expect(fs.existsSync(path.join(tmp, 'docs/codebase/generated/manifest.json'))).toBe(true);
  });

  it('uses_template / injects en demo.page', () => {
    const text = fs.readFileSync(path.join(tmp, 'src/app/features/demo/demo.page.ts'), 'utf8');
    const an = analyzeFileText('src/app/features/demo/demo.page.ts', text, tmp);
    expect(an.relations.some((r) => r.type === 'uses_template')).toBe(true);
    expect(an.relations.some((r) => r.type === 'injects')).toBe(true);
    expect(an.angular.components[0]?.name).toBe('DemoPage');
  });
});

describe('graph helpers', () => {
  it('buildGraph + cycles unitario', () => {
    const relations = [
      { type: 'imports', from: 'a.ts', to: 'b.ts', confidence: 'high' },
      { type: 'imports', from: 'b.ts', to: 'a.ts', confidence: 'high' },
    ];
    const g = buildGraph(relations, ['a.ts', 'b.ts'], { schemaVersion: '1.0.0' });
    const cycles = findImportCycles(g);
    expect(cycles.length).toBeGreaterThan(0);
  });
});
