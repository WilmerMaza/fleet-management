/**
 * Validación de artefactos del índice antes de publicarlos.
 */

import fs from 'node:fs';
import path from 'node:path';
import { SCHEMA_VERSION, GENERATOR_VERSION } from './config.mjs';
import { scanForSecrets } from './secrets.mjs';
import { readJsonIfExists } from './fs-utils.mjs';

/**
 * @returns {{ ok: boolean, errors: string[], warnings: string[] }}
 */
export function validateArtifacts(artifactSet) {
  const errors = [];
  const warnings = [];

  const { manifest, files, symbols, imports, routes, graph } = artifactSet;

  if (!manifest) errors.push('manifest ausente');
  else {
    if (manifest.schemaVersion !== SCHEMA_VERSION) {
      errors.push(`schemaVersion manifest=${manifest.schemaVersion} esperado=${SCHEMA_VERSION}`);
    }
    if (!manifest.generatorVersion) errors.push('generatorVersion ausente');
    if (!manifest.generatedAt) errors.push('generatedAt ausente');
    if (!manifest.configFingerprint) errors.push('configFingerprint ausente');
    if (!manifest.fileFingerprints || typeof manifest.fileFingerprints !== 'object') {
      errors.push('fileFingerprints ausente o inválido');
    }
  }

  if (!files?.files || !Array.isArray(files.files)) errors.push('files.json inválido');
  if (!symbols?.symbols || !Array.isArray(symbols.symbols)) errors.push('symbols.json inválido');
  if (!imports?.imports || !Array.isArray(imports.imports)) errors.push('imports.json inválido');
  if (!routes?.routes || !Array.isArray(routes.routes)) errors.push('routes.json inválido');
  if (!graph?.nodes || !graph?.edges) errors.push('graph.json inválido');
  if (graph && graph.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`graph.schemaVersion=${graph.schemaVersion} esperado=${SCHEMA_VERSION}`);
  }

  // Referencias: imports resueltos deben existir en files (cuando status=resolved)
  if (files?.files && imports?.imports) {
    const fileSet = new Set(files.files.map((f) => f.path));
    let missing = 0;
    for (const im of imports.imports) {
      if (im.status === 'resolved' && im.resolved && !fileSet.has(im.resolved)) {
        missing += 1;
        if (missing <= 5) {
          warnings.push(`import resuelto no inventariado: ${im.from} → ${im.resolved}`);
        }
      }
    }
    if (missing > 5) warnings.push(`… y ${missing - 5} imports resueltos no inventariados más`);
  }

  // Secret scan
  for (const [name, obj] of Object.entries({
    manifest,
    files,
    symbols,
    imports,
    routes,
    graph,
  })) {
    if (!obj) continue;
    const hits = scanForSecrets(JSON.stringify(obj));
    if (hits.length) errors.push(`posible secreto en ${name}: ${hits.join(', ')}`);
  }

  return { ok: errors.length === 0, errors, warnings };
}

/**
 * Valida el índice publicado en disco.
 */
export function validatePublished(generatedDir) {
  const names = [
    'manifest.json',
    'files.json',
    'symbols.json',
    'imports.json',
    'routes.json',
    'graph.json',
  ];
  const missing = names.filter((n) => !fs.existsSync(path.join(generatedDir, n)));
  if (missing.length) {
    return {
      ok: false,
      errors: missing.map((n) => `faltante: ${n}`),
      warnings: [],
      stale: true,
    };
  }

  const artifactSet = {
    manifest: readJsonIfExists(path.join(generatedDir, 'manifest.json')),
    files: readJsonIfExists(path.join(generatedDir, 'files.json')),
    symbols: readJsonIfExists(path.join(generatedDir, 'symbols.json')),
    imports: readJsonIfExists(path.join(generatedDir, 'imports.json')),
    routes: readJsonIfExists(path.join(generatedDir, 'routes.json')),
    graph: readJsonIfExists(path.join(generatedDir, 'graph.json')),
  };

  // Corrupción: JSON nulo
  for (const [k, v] of Object.entries(artifactSet)) {
    if (v === null) {
      return {
        ok: false,
        errors: [`artefacto corrupto o ilegible: ${k}.json`],
        warnings: [],
        stale: true,
        corrupt: true,
      };
    }
  }

  const result = validateArtifacts(artifactSet);
  const stale =
    artifactSet.manifest.schemaVersion !== SCHEMA_VERSION ||
    artifactSet.manifest.generatorVersion !== GENERATOR_VERSION;

  return { ...result, stale, corrupt: false, artifacts: artifactSet };
}
