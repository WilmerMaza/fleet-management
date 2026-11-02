/**
 * Genera documentación Markdown derivada de los artefactos (no genérica).
 */

import path from 'node:path';
import { writeAtomic, ensureDir } from './fs-utils.mjs';
import { SCHEMA_VERSION, GENERATOR_VERSION } from './config.mjs';

function countBy(arr, keyFn) {
  const m = new Map();
  for (const item of arr) {
    const k = keyFn(item);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

function featureModules(files) {
  const set = new Set();
  for (const f of files) {
    if (f.feature) set.add(f.feature);
  }
  return [...set].sort();
}

export function writeDocs(outputDir, ctx) {
  ensureDir(outputDir);
  const {
    packageInfo,
    angularInfo,
    files,
    symbols,
    imports,
    routes,
    graph,
    cycles,
    manifest,
    timings,
    validation,
    limitations,
  } = ctx;

  const features = featureModules(files.files);
  const byLayer = countBy(files.files, (f) => f.layer);
  const byKind = countBy(files.files, (f) => f.kind);
  const unresolved = imports.imports.filter((i) => i.status === 'unresolved');
  const external = imports.imports.filter((i) => i.status === 'external');

  // Ejemplo real: customers
  const customerFiles = files.files
    .filter((f) => f.path.includes('/features/customers/') || f.path.includes('customer'))
    .slice(0, 40);
  const customerRoutes = routes.routes.filter((r) => r.path.includes('customer'));
  const customerInjects = (ctx.analysisInjects ?? []).filter((i) =>
    i.file.includes('/features/customers/'),
  );

  const index = `# Codebase Index — KONTI

Punto de entrada para agentes. **Léelo primero**; luego abre solo el documento que necesites.

| Documento | Cuándo abrirlo |
|-----------|----------------|
| [PROJECT-OVERVIEW.md](./PROJECT-OVERVIEW.md) | Stack, entrypoints, configs |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Capas y límites |
| [MODULES.md](./MODULES.md) | Features y ubicación |
| [DEPENDENCIES.md](./DEPENDENCIES.md) | Acoplamiento y ciclos |
| [DATA-FLOW.md](./DATA-FLOW.md) | Rutas → páginas → repos |
| [CONVENTIONS.md](./CONVENTIONS.md) | Patrones canónicos |
| [QUALITY-REPORT.md](./QUALITY-REPORT.md) | Cobertura y límites |
| [USAGE.md](./USAGE.md) | Comandos y modos de la skill |
| [generated/](./generated/) | JSON consultable por máquina |

## Estado del índice

- Esquema: \`${SCHEMA_VERSION}\` · Generador: \`${GENERATOR_VERSION}\`
- Generado: \`${manifest.generatedAt}\`
- Rama/commit: \`${manifest.git?.branch ?? '?'}@${(manifest.git?.commit ?? '?').slice(0, 12)}\`
- Archivos inventariados: **${files.files.length}** · Símbolos: **${symbols.symbols.length}** · Rutas: **${routes.routes.length}**
- Validación: ${validation.ok ? 'OK' : 'FALLÓ'} · Ciclos de import: **${cycles.length}**

## Protocolo rápido

1. Identifica el feature en [MODULES.md](./MODULES.md).
2. Mira rutas en [DATA-FLOW.md](./DATA-FLOW.md) o \`generated/routes.json\`.
3. Revisa dependencias del archivo en \`generated/graph.json\` / [DEPENDENCIES.md](./DEPENDENCIES.md).
4. Confirma en el código fuente (el índice no sustituye la lectura de archivos afectados).
5. Tras cambios estructurales: \`npm run code-map:update\` y \`npm run code-map:validate\`.

## Capas (conteo de archivos)

${byLayer.map(([k, n]) => `- \`${k}\`: ${n}`).join('\n')}
`;

  const overview = `# Project Overview

## Identidad

- Nombre npm: \`${packageInfo.name}\` · versión paquete: \`${packageInfo.version}\`
- Tipo: **aplicación Angular única** (no monorepo / sin librerías en \`projects/\`)
- Package manager: \`${packageInfo.packageManager ?? 'npm'}\`
- Angular (dependencias): ${angularInfo.angularVersion}
- TypeScript (devDependency): ${angularInfo.typescriptVersion}
- Vitest: ${angularInfo.vitestVersion}

## Entrypoints

| Rol | Ruta |
|-----|------|
| Bootstrap browser | \`src/main.ts\` |
| Componente raíz | \`src/app/app.ts\` |
| Config app | \`src/app/app.config.ts\` |
| Rutas | \`src/app/app.routes.ts\` |
| Estilos globales | \`src/styles.scss\` + \`src/styles/_*.scss\` |
| Assets estáticos | \`public/\` |
| Build | \`angular.json\` → proyecto \`fleet-management\` |

## Configuración relevante

- \`tsconfig.app.json\` incluye \`src/**/*.ts\` (excluye specs)
- SCSS \`includePaths\`: \`./src\` (tokens vía \`@use 'styles/colors'\`)
- Tests: builder \`@angular/build:unit-test\` + Vitest
- Data access: mocks vía \`provideDataAccess()\` cuando \`environment.useMocks\`

## Inventario por kind

${byKind.map(([k, n]) => `- **${k}**: ${n}`).join('\n')}
`;

  const architecture = `# Architecture

Fuente de reglas vivas: \`.cursor/rules/arquitectura-fleet.mdc\`, \`.cursor/rules/data-access.mdc\`, \`AssGENTS.mdss\` / \`AGENTS.md\`.

## Capas observadas

\`\`\`text
features / shared (UI)
        ↓
core (shell, guards, permissions, navigation)
        ↓
data-access (models, repositories abstractos, tokens, mocks)
\`\`\`

## Decisiones verificadas en código

1. **Standalone por defecto (Angular 22)**: no hay \`@NgModule\` en \`src/\`; componentes con \`@Component\`.
2. **Lazy routes**: \`loadComponent: () => import(...)\` en \`src/app/app.routes.ts\`.
3. **DI por tokens**: repositorios vía \`inject(XXX_REPOSITORY)\` (p. ej. clientes).
4. **Mocks en DEV**: \`src/app/data-access/mocks/provide-data-access.ts\` registra \`useClass: *MockRepository\`.
5. **Permisos en rutas**: \`data.permissions\` + \`permissionGuard\`.
6. **Signals + RxJS**: páginas como \`customers.page.ts\` combinan \`signal\`/\`computed\` con tuberías RxJS.
7. **UI compartida**: \`src/app/shared/\` (\`fleet-table\`, filters, skeleton, empty/error).
8. **HttpClient** está provisto, pero el dominio operativo usa repositorios mock; \`consumes_endpoint\` casi no aparece en features.

## Límites que los agentes deben respetar

- No llamar \`HttpClient\` desde features; usar repositorios.
- No crear feature/tabla \`oil_changes\`.
- No romper firmas Repository / tokens.
- Multiempresa: \`businessId\` en entidades operativas.
`;

  const modulesMd = `# Modules

Features detectadas bajo \`src/app/features/\` (${features.length}):

${features.map((f) => `- \`${f}\` → \`src/app/features/${f.startsWith('admin/') ? f : f}/\``).join('\n')}

## Core

- Auth / sesión: \`src/app/core/auth/\`
- Guards: \`src/app/core/guards/\` (+ guards de feature en \`features/*/guards/\`)
- Layout: \`src/app/core/layout/admin-shell.*\`
- Navegación: \`src/app/core/navigation/\`
- Permisos: \`src/app/core/permissions/\`

## Data-access

- Modelos: \`src/app/data-access/models/\`
- Repositorios abstractos: \`src/app/data-access/repositories/\`
- Tokens: \`src/app/data-access/tokens/repositories.tokens.ts\`
- Mocks: \`src/app/data-access/mocks/\`

## Shared UI

Catálogo en \`src/app/shared/\` (table, filters, page-header, skeleton, dialogs, forms, …).

## Ejemplo: clientes

Archivos (muestra):

${customerFiles.map((f) => `- \`${f.path}\` (${f.classification})`).join('\n') || '_Sin archivos customers_'}

Rutas relacionadas:

${customerRoutes.map((r) => `- \`${r.path}\` lazy=${r.lazy} → ${r.loadComponent?.resolved ?? r.component ?? r.redirectTo ?? '—'} guards=[${[...r.canActivate, ...r.canDeactivate].join(', ')}]`).join('\n') || '_Sin rutas customers_'}
`;

  const deps = `# Dependencies

## Resumen

- Imports analizados: ${imports.imports.length}
- Externos (Angular/rxjs/…): ${external.length}
- Sin resolver: ${unresolved.length}
- Aristas en grafo: ${graph.edges.length}
- Ciclos de \`imports\` detectados: ${cycles.length}

${
  cycles.length
    ? `## Ciclos\n\n${cycles
        .slice(0, 20)
        .map((c) => `- ${c.join(' → ')}`)
        .join('\n')}`
    : '## Ciclos\n\nNingún ciclo de imports archivo→archivo detectado en el subgrafo `imports`.'
}

## Imports sin resolver (máx. 30)

${
  unresolved.length
    ? unresolved
        .slice(0, 30)
        .map((i) => `- \`${i.from}\` → \`${i.moduleSpecifier}\``)
        .join('\n')
    : '_Ninguno._'
}

## Puntos de acoplamiento (archivos con más aristas entrantes)

${topIncoming(graph, 15)
  .map(([file, n]) => `- \`${file}\` ← ${n}`)
  .join('\n')}
`;

  const dataFlow = `# Data Flow

Flujo típico KONTI (verificado):

\`\`\`text
Route (app.routes.ts)
  → loadComponent (feature page)
  → inject(REPOSITORY_TOKEN) / services de feature
  → MockRepository → MockDb
  → UI shared (table/filters/states)
\`\`\`

## Rutas inventariadas (${routes.routes.length})

${routes.routes
  .slice(0, 80)
  .map((r) => {
    const dest = r.redirectTo
      ? `redirect→${r.redirectTo}`
      : r.loadComponent?.resolved
        ? `lazy:${r.loadComponent.resolved}${r.loadComponent.symbol ? `#${r.loadComponent.symbol}` : ''}`
        : (r.component ?? '—');
    const g = [...r.canActivate, ...r.canDeactivate].join('|') || '—';
    return `- \`${r.path}\` · ${dest} · guards: ${g}`;
  })
  .join('\n')}
${routes.routes.length > 80 ? `\n_… ${routes.routes.length - 80} rutas más en generated/routes.json_` : ''}

## Inyecciones en customers (evidencia AST)

${
  customerInjects.length
    ? customerInjects
        .slice(0, 40)
        .map((i) => `- \`${i.file}:${i.line}\` inject(${i.token})`)
        .join('\n')
    : '_No capturadas (ejecutar bootstrap)._'
}

## HTTP / endpoints

Relaciones \`consumes_endpoint\` encontradas: **${ctx.endpointCount ?? 0}**.

En este repo el acceso a datos de dominio pasa por repositorios mock; la ausencia de endpoints HTTP en features es **esperada**, no un fallo del índice.
`;

  const conventions = `# Conventions

Derivadas del código y de \`.cursor/rules/\` (no inventadas).

1. **Idioma UI y JSDoc**: español.
2. **Páginas**: \`*.page.ts\` + html/scss colocalizados; lazy desde \`app.routes.ts\`.
3. **Permisos**: \`FleetPermission.*\` en \`data.permissions\` de la ruta.
4. **Listados**: patrón filters + skeleton primera carga + \`fleet-table\` (ver \`customers.page.ts\`).
5. **Escritura**: formularios en páginas \`…/new\` y \`…/:id/edit\` con \`unsavedChangesGuard\` cuando aplica.
6. **Tokens DI**: \`CUSTOMER_REPOSITORY\` etc. en \`repositories.tokens.ts\`.
7. **Colores**: solo tokens \`src/styles/_colors.scss\` (\`$color-*\`).
8. **Shared antes que HTML ad-hoc**.
9. **Tests**: Vitest + \`*.spec.ts\` colocalizados.
10. **Documentación de diseño**: \`design-system/screens/<feature>/*_SPEC.md\`.

## Canónicos

| Caso | Archivo |
|------|---------|
| Login (referencia UI) | \`src/app/features/auth/pages/login/\` |
| CRUD listado | \`src/app/features/customers/customers.page.ts\` |
| Shell | \`src/app/core/layout/admin-shell.ts\` |
| Providers data | \`src/app/data-access/mocks/provide-data-access.ts\` |
| Rutas | \`src/app/app.routes.ts\` |
`;

  const quality = `# Quality Report

## Validación

- OK: **${validation.ok}**
- Errores: ${validation.errors.length ? validation.errors.map((e) => `\`${e}\``).join('; ') : '_ninguno_'}
- Warnings: ${validation.warnings.length ? validation.warnings.map((w) => `\`${w}\``).join('; ') : '_ninguno_'}

## Tiempos (ms)

- Inventario: ${timings.inventoryMs ?? '—'}
- Program TS: ${timings.programMs ?? '—'}
- Análisis: ${timings.analyzeMs ?? '—'}
- Rutas: ${timings.routesMs ?? '—'}
- Docs/artefactos: ${timings.writeMs ?? '—'}
- Total: ${timings.totalMs ?? '—'}

## Cobertura

- Archivos en inventario: ${files.files.length}
- Archivos con análisis TS (bajo program \`src/\`): ${manifest.coverage?.analyzedTsFiles ?? '—'}
- Símbolos: ${symbols.symbols.length}
- Componentes Angular detectados: ${manifest.coverage?.components ?? '—'}
- Injectables: ${manifest.coverage?.injectables ?? '—'}
- Rutas: ${routes.routes.length}

## Limitaciones

${limitations.map((l) => `- ${l}`).join('\n')}

## Cómo regenerar

\`\`\`bash
npm run code-map:bootstrap   # escaneo completo
npm run code-map:update      # incremental
npm run code-map:validate
npm run code-map:report
\`\`\`
`;

  const usage = `# Usage — Codebase Mapping

## Primer escaneo

\`\`\`bash
npm run code-map:bootstrap
\`\`\`

Genera \`docs/codebase/*.md\` y \`docs/codebase/generated/*.json\`.

## Actualizar

\`\`\`bash
npm run code-map:update
\`\`\`

Reanaliza solo archivos con hash distinto o nuevos/eliminados. Si cambia la huella de config (\`package.json\`, \`tsconfig*\`, \`angular.json\`) o el esquema, fuerza rebuild completo.

## Validar

\`\`\`bash
npm run code-map:validate
\`\`\`

## Informe

\`\`\`bash
npm run code-map:report
\`\`\`

## Limpiar caché

\`\`\`bash
npm run code-map:clean-cache
\`\`\`

Solo borra \`docs/codebase/.cache/\`. No elimina mapas publicados ni código de la app.

## Consultar un módulo (ejemplo real: customers)

1. Abre \`MODULES.md\` → sección clientes.
2. \`generated/routes.json\` → paths \`/app/customers\`.
3. \`generated/symbols.json\` → busca \`CustomersPage\`.
4. Lee \`src/app/features/customers/customers.page.ts\` para confirmar \`inject(CUSTOMER_REPOSITORY)\`.

## Analizar impacto

1. Localiza el archivo en \`generated/files.json\`.
2. Filtra \`generated/graph.json\` edges donde \`from\` o \`to\` coinciden.
3. Revisa consumidores \`tests\` y \`routes_to\`.

## Índice corrupto

\`\`\`bash
npm run code-map:clean-cache
npm run code-map:bootstrap
npm run code-map:validate
\`\`\`

## Skill y regla

- Skill: \`.cursor/skills/codebase-mapping/SKILL.md\`
- Regla: \`.cursor/rules/codebase-context.mdc\`
`;

  const filesOut = {
    'INDEX.md': index,
    'PROJECT-OVERVIEW.md': overview,
    'ARCHITECTURE.md': architecture,
    'MODULES.md': modulesMd,
    'DEPENDENCIES.md': deps,
    'DATA-FLOW.md': dataFlow,
    'CONVENTIONS.md': conventions,
    'QUALITY-REPORT.md': quality,
    'USAGE.md': usage,
  };

  for (const [name, content] of Object.entries(filesOut)) {
    writeAtomic(path.join(outputDir, name), content);
  }

  return Object.keys(filesOut);
}

function topIncoming(graph, limit) {
  const counts = new Map();
  for (const e of graph.edges) {
    counts.set(e.to, (counts.get(e.to) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}
