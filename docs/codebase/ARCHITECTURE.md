# Architecture

Fuente de reglas vivas: `.cursor/rules/arquitectura-fleet.mdc`, `.cursor/rules/data-access.mdc`, `AssGENTS.mdss` / `AGENTS.md`.

## Capas observadas

```text
features / shared (UI)
        ↓
core (shell, guards, permissions, navigation)
        ↓
data-access (models, repositories abstractos, tokens, mocks)
```

## Decisiones verificadas en código

1. **Standalone por defecto (Angular 22)**: no hay `@NgModule` en `src/`; componentes con `@Component`.
2. **Lazy routes**: `loadComponent: () => import(...)` en `src/app/app.routes.ts`.
3. **DI por tokens**: repositorios vía `inject(XXX_REPOSITORY)` (p. ej. clientes).
4. **Mocks en DEV**: `src/app/data-access/mocks/provide-data-access.ts` registra `useClass: *MockRepository`.
5. **Permisos en rutas**: `data.permissions` + `permissionGuard`.
6. **Signals + RxJS**: páginas como `customers.page.ts` combinan `signal`/`computed` con tuberías RxJS.
7. **UI compartida**: `src/app/shared/` (`fleet-table`, filters, skeleton, empty/error).
8. **HttpClient** está provisto, pero el dominio operativo usa repositorios mock; `consumes_endpoint` casi no aparece en features.

## Límites que los agentes deben respetar

- No llamar `HttpClient` desde features; usar repositorios.
- No crear feature/tabla `oil_changes`.
- No romper firmas Repository / tokens.
- Multiempresa: `businessId` en entidades operativas.
