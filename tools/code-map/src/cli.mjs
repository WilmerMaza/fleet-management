#!/usr/bin/env node
/**
 * CLI Codebase Mapping — bootstrap | update | validate | report | clean-cache
 *
 * Uso: node tools/code-map/src/cli.mjs <comando>
 * Preferible: npm run code-map:<comando>
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runBootstrap, runUpdate, runValidate, runReport, runCleanCache } from './lib/pipeline.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../../..');

function printSummary(title, data) {
  console.log(`\n=== ${title} ===`);
  console.log(JSON.stringify(data, null, 2));
}

function main() {
  const cmd = process.argv[2] ?? 'help';
  const started = Date.now();

  try {
    if (cmd === 'bootstrap') {
      const out = runBootstrap(REPO_ROOT);
      if (!out.publish.published) {
        console.error('Bootstrap no publicó el índice:', out.publish.reason);
        console.error(out.result.validation);
        process.exitCode = 1;
      } else {
        printSummary('code-map:bootstrap', {
          mode: out.result.effectiveMode,
          published: true,
          coverage: out.result.artifactSet.manifest.coverage,
          timingsMs: out.result.timings,
          docs: out.publish.docsWritten,
        });
      }
      return;
    }

    if (cmd === 'update') {
      const out = runUpdate(REPO_ROOT);
      if (!out.publish.published) {
        console.error('Update no publicó el índice:', out.publish.reason);
        console.error(out.result.validation);
        process.exitCode = 1;
      } else {
        printSummary('code-map:update', {
          mode: out.result.effectiveMode,
          diff: {
            added: out.result.diff.added.length,
            modified: out.result.diff.modified.length,
            removed: out.result.diff.removed.length,
          },
          coverage: out.result.artifactSet.manifest.coverage,
          timingsMs: out.result.timings,
        });
      }
      return;
    }

    if (cmd === 'validate') {
      const out = runValidate(REPO_ROOT);
      printSummary('code-map:validate', {
        ok: out.ok && !out.staleConfig,
        validationOk: out.ok,
        staleConfig: out.staleConfig,
        staleSchema: out.stale,
        corrupt: out.corrupt ?? false,
        errors: out.errors,
        warnings: out.warnings,
      });
      if (!out.ok || out.staleConfig) process.exitCode = 1;
      return;
    }

    if (cmd === 'report') {
      const out = runReport(REPO_ROOT);
      printSummary('code-map:report', out);
      if (!out.validation.ok) process.exitCode = 1;
      return;
    }

    if (cmd === 'clean-cache') {
      const out = runCleanCache(REPO_ROOT);
      printSummary('code-map:clean-cache', out);
      return;
    }

    console.log(`Codebase Mapping CLI

Comandos:
  bootstrap    Escaneo completo y publicación
  update       Actualización incremental (o full si es necesario)
  validate     Valida artefactos publicados
  report       Informe de cobertura / estado
  clean-cache  Elimina solo docs/codebase/.cache/

Duración hasta help: ${Date.now() - started}ms
Repo: ${REPO_ROOT}
`);
    if (cmd !== 'help') {
      console.error(`Comando desconocido: ${cmd}`);
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('Error fatal en code-map:', err);
    process.exitCode = 1;
  }
}

main();
