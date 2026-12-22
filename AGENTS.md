# AGENTS.md — KONTI (Fleet Management)

Contexto operativo para agentes de IA que trabajan en este repositorio.

## Qué es KONTI

Plataforma SaaS multiempresa; el repo frontend materializa el vertical de **Gestión y Trazabilidad Vehicular** (Angular 22) dentro de **KONTI Gestión**.  
Tagline: **Más que mantenimiento. Es continuidad.**  
El cambio de aceite es el primer caso de uso, no el modelo de datos. **Multi-tenant:** cada empresa cliente de KONTI es un `Business` aislado (`docs/api-contracts/00-multitenancy.md`). `Customer` es el cliente del taller. Servicios genéricos, evidencias polimórficas.

Visión de líneas de negocio (Gestión, Comercio, Conecta, Inteligencia): [`docs/estrategia/`](docs/estrategia/README.md). Contemplado ≠ implementar.

## Stack

- Angular 22 standalone + SCSS
- Angular Material + CDK (infra UI)
- **KONTI Design System** (identidad: Verde Petrol + Acento)
- Signals + RxJS
- Vitest
- Data access: Repository + Mock (Http pendiente)

## Estructura

```text
src/app/core|data-access|features|shared
design-system/MASTER.md
design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md
docs/PLAN_EJECUCION_COMPLETO.md
docs/estrategia/                ← visión y líneas de negocio (estratégico)
docs/DESIGN_PLAYBOOK.md
docs/codebase/INDEX.md          ← mapa de código para agentes
.cursor/rules/
.cursor/skills/codebase-mapping/
```

## Principios

1. Material ≠ identidad. Tokens KONTI mandan.
2. No romper Repository / Mock / tokens DI.
3. No crear `oil_changes`.
4. Navegación canónica + permisos en rutas.
5. Shared UI antes de HTML ad-hoc.
6. Idioma: español.
7. Marca ≠ semántica de éxito.
8. Formularios: normalizar en payload (`formularios-fleet.mdc`); no persistir `getRawValue()` crudo.

## Mapa de código (obligatorio en tareas no triviales)

1. Consultar [`docs/codebase/INDEX.md`](docs/codebase/INDEX.md) antes de explorar todo el repo.
2. Seguir la skill [`.cursor/skills/codebase-mapping/SKILL.md`](.cursor/skills/codebase-mapping/SKILL.md).
3. Regla persistente: [`.cursor/rules/codebase-context.mdc`](.cursor/rules/codebase-context.mdc).
4. Actualizar tras cambios estructurales: `npm run code-map:update && npm run code-map:validate`.

## Qué no modificar sin pedido explícito

- Contratos en `data-access/models` y firmas de Repository (salvo feature pedida).
- Seeds de demo que rompan el happy path documentado en README.
- Dump masivo de skills o copiar Design System de micovi.
- Reintroducir paleta navy/ámbar legacy.

## Cómo crear un módulo

1. Leer MASTER + manual KONTI + contrato API del dominio en `docs/api-contracts/`.
2. Consultar `docs/codebase/MODULES.md` y features hermanas.
3. Modelo → Repository → token → Mock.
4. Feature lazy + `data.permissions` + entrada en `NAVIGATION_CONFIG`.
5. Usar `fleet-table` / filters / empty / skeleton / error.
6. Formularios: seguir [`.cursor/rules/formularios-fleet.mdc`](.cursor/rules/formularios-fleet.mdc) — Material + `build*FieldsPayload` con `shared/forms/fleet-form-normalize`.
7. Placeholder si aún no hay CRUD.
8. `npm run code-map:update`.

## Design System

- Tokens: `src/styles/_*.scss`
- MASTER / DESIGN / Manual KONTI / Playbook
- Movimiento: KMDS en `design-system/motion/` + regla `.cursor/rules/motion-fleet.mdc` (tokens `_motion.scss`, primitivas `fleet-motion-*`, reduced motion obligatorio, sin `@angular/animations` nuevo)
- Skills: `docs/README-skills-diseno.md`

## Validar cambios

```bash
npm start          # localhost:4200
npm run build      # debe pasar
npm run code-map:validate   # índice de arquitectura (si hubo cambios estructurales)
```

Acceso DB real: `aleja13258@gmail.com` / `demo123*` (negocio postobom).
Requiere API Nest en `localhost:3000`. Flujo: Login → órdenes → nueva orden (wizard) → completar.

**Portal cliente** (`/portal`): placa `ABC123` + documento `1234567890` (seed Juan Pérez).

## Referencias

| Doc                                                                                                                        | Uso                                                          |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `design-system/MASTER.md`                                                                                                  | Fuente de verdad diseño                                      |
| `design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`                                                                   | Manual de marca                                              |
| `design-system/assets/`                                                                                                    | Referencias visuales de marca                                |
| `design-system/motion/MOTION-DESIGN-SYSTEM.md`                                                                             | KONTI Motion Design System (KMDS): tokens, patrones, a11y    |
| `docs/PLAN_EJECUCION_COMPLETO.md`                                                                                          | Fases de producto (vertical vehicular)                       |
| `docs/estrategia/README.md`                                                                                                | Visión estratégica y líneas de negocio                       |
| `/app/admin/strategy`                                                                                                      | Consola SUPER_ADMIN: consulta del plan estratégico           |
| `docs/domain-model.md`                                                                                                     | Entidades                                                    |
| `docs/arquitectura-comercial/README.md`                                                                                    | Auditoría comercial. La facturación sigue en propuesta       |
| `docs/arquitectura-comercial/09-sugerencias-implementadas.md`                                                              | Sugerencias de producto por servicio y vehículo (mock)       |
| `docs/arquitectura-comercial/10-ventas-directas.md`                                                                        | Venta directa, pago e inventario (mock)                      |
| `docs/arquitectura-comercial/11-preparacion-facturacion-electronica.md`                                                    | Restricciones y gaps para FE Colombia (sin DIAN)             |
| `docs/arquitectura-comercial/12-lote-5a-modelo-comercial.md`                                                               | Lote 5A: diseño Sale / CommercialDocument (sin migrar)       |
| `docs/backend/PLAN.md`                                                                                                     | Tecnología, patrones y arquitectura del API                  |
| [`back-fleet-management`](https://github.com/WilmerMaza/back-fleet-management)                                             | API Nest (repo aparte; docs locales en `docs/INDEX.md`)      |
| `docs/api-contracts/17-sales.md`                                                                                           | Contrato del mock de ventas                                  |
| `docs/api-contracts/19-commercial-documents.md`                                                                            | Documento comercial interno (propuesto Lote 5A)              |
| `docs/codebase/INDEX.md`                                                                                                   | Mapa de código / arquitectura                                |
| [`docs/audits/customer-portal/VEHICLE_LIFE_AUDIT.md`](docs/audits/customer-portal/VEHICLE_LIFE_AUDIT.md)                   | Auditoría hoja de vida / portal cliente (capacidades reales) |
| [`docs/audits/customer-portal/VEHICLE_LIFE_IMPLEMENTATION.md`](docs/audits/customer-portal/VEHICLE_LIFE_IMPLEMENTATION.md) | Implementación portal / hoja de vida (pestañas + endpoints)  |
| `AGENTS.md`                                                                                                                | Este archivo                                                 |
