/**
 * Configuración del generador Codebase Mapping.
 *
 * Define esquema, exclusiones, rutas de salida y huellas de configuración
 * que invalidan el índice incremental.
 */

import path from 'node:path';
import { createHash } from 'node:crypto';
import fs from 'node:fs';

export const GENERATOR_VERSION = '1.0.0';
export const SCHEMA_VERSION = '1.0.0';

export const OUTPUT_DIR_REL = 'docs/codebase';
export const GENERATED_DIR_REL = 'docs/codebase/generated';
export const CACHE_DIR_REL = 'docs/codebase/.cache';
export const MANIFEST_REL = 'docs/codebase/generated/manifest.json';

/** Archivos de configuración cuya huella invalida el índice. */
export const CONFIG_FINGERPRINT_FILES = [
  'package.json',
  'package-lock.json',
  'angular.json',
  'tsconfig.json',
  'tsconfig.app.json',
  'tsconfig.spec.json',
];

/** Directorios y patrones excluidos del inventario. */
export const EXCLUDE_DIR_NAMES = new Set([
  'node_modules',
  'dist',
  '.angular',
  '.git',
  'coverage',
  'out-tsc',
  'tmp',
  '__screenshots__',
  '.cache',
  'generated',
]);

export const EXCLUDE_FILE_GLOBS = [/^\.env(\.|$)/i, /\.pyc$/i, /\.map$/i];

export const RELATION_TYPES = [
  'imports',
  'exports',
  'reexports',
  'injects',
  'declares',
  'provides',
  'routes_to',
  'calls',
  'uses_template',
  'uses_style',
  'consumes_endpoint',
  'references_type',
  'tests',
];

export function resolvePaths(repoRoot) {
  const root = path.resolve(repoRoot);
  return {
    root,
    outputDir: path.join(root, OUTPUT_DIR_REL),
    generatedDir: path.join(root, GENERATED_DIR_REL),
    cacheDir: path.join(root, CACHE_DIR_REL),
    manifestPath: path.join(root, MANIFEST_REL),
    tsconfigApp: path.join(root, 'tsconfig.app.json'),
    angularJson: path.join(root, 'angular.json'),
    packageJson: path.join(root, 'package.json'),
  };
}

export function hashText(text) {
  return createHash('sha256').update(text).digest('hex');
}

export function hashFile(filePath) {
  const buf = fs.readFileSync(filePath);
  return createHash('sha256').update(buf).digest('hex');
}

export function computeConfigFingerprint(repoRoot) {
  const parts = [];
  for (const rel of CONFIG_FINGERPRINT_FILES) {
    const abs = path.join(repoRoot, rel);
    if (fs.existsSync(abs)) {
      parts.push(`${rel}:${hashFile(abs)}`);
    } else {
      parts.push(`${rel}:missing`);
    }
  }
  return hashText(parts.join('|'));
}

export function toPosix(relPath) {
  return relPath.split(path.sep).join('/');
}
