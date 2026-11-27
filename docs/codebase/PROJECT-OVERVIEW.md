# Project Overview

## Identidad

- Nombre npm: `fleet-management` · versión paquete: `0.0.0`
- Tipo: **aplicación Angular única** (no monorepo / sin librerías en `projects/`)
- Package manager: `npm@10.9.8`
- Angular (dependencias): ^22.2.0
- TypeScript (devDependency): ~6.0.2
- Vitest: ^5.0.0

## Entrypoints

| Rol | Ruta |
|-----|------|
| Bootstrap browser | `src/main.ts` |
| Componente raíz | `src/app/app.ts` |
| Config app | `src/app/app.config.ts` |
| Rutas | `src/app/app.routes.ts` |
| Estilos globales | `src/styles.scss` + `src/styles/_*.scss` |
| Assets estáticos | `public/` |
| Build | `angular.json` → proyecto `fleet-management` |

## Configuración relevante

- `tsconfig.app.json` incluye `src/**/*.ts` (excluye specs)
- SCSS `includePaths`: `./src` (tokens vía `@use 'styles/colors'`)
- Tests: builder `@angular/build:unit-test` + Vitest
- Data access: mocks vía `provideDataAccess()` cuando `environment.useMocks`

## Inventario por kind

- **other**: 447
- **asset**: 142
- **doc**: 109
- **style**: 87
- **typescript**: 82
- **template**: 75
- **test**: 55
- **service**: 52
- **component**: 50
- **config**: 27
- **model**: 23
- **constants**: 20
- **util**: 19
- **guard**: 8
- **interceptor**: 4
- **bootstrap**: 3
- **routes**: 3
- **directive**: 2
- **token**: 1
