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

- **other**: 120
- **doc**: 89
- **asset**: 70
- **typescript**: 64
- **style**: 61
- **template**: 49
- **test**: 40
- **service**: 34
- **component**: 30
- **config**: 26
- **model**: 19
- **constants**: 14
- **util**: 12
- **guard**: 7
- **bootstrap**: 3
- **routes**: 3
- **token**: 1
