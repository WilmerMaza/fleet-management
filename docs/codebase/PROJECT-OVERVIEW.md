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

- **other**: 122
- **doc**: 101
- **asset**: 74
- **typescript**: 68
- **style**: 64
- **template**: 52
- **test**: 45
- **service**: 41
- **component**: 33
- **config**: 26
- **model**: 20
- **constants**: 15
- **util**: 13
- **guard**: 7
- **bootstrap**: 3
- **routes**: 3
- **interceptor**: 1
- **token**: 1
