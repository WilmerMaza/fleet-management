# KONTI — Gestión y trazabilidad vehicular

Plataforma de gestión y trazabilidad vehicular (Angular 22).  
**Más que mantenimiento. Es continuidad.**

## Stack actual

- Angular 22 (standalone + lazy routes)
- **Angular Material + CDK** (infraestructura UI)
- **KONTI Design System** (identidad: Verde Petrol `#0F5B5B` + Acento `#19C3B1`)
- Capa `data-access` con repositories + **mocks** (`environment.useMocks = true`)
- Permisos + navegación canónica
- Contratos backend en `docs/api-contracts/`

## Documentación clave

- **MASTER (arquitectura + diseño):** [`design-system/MASTER.md`](design-system/MASTER.md)
- **Manual de marca KONTI:** [`design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md`](design-system/KONTI_MANUAL_DE_MARCA_Y_DESIGN_SYSTEM.md)
- **Assets de marca (docs):** [`design-system/assets/`](design-system/assets/) · [`design-system/ASSETS.md`](design-system/ASSETS.md)
- **Playbook UI:** [`docs/DESIGN_PLAYBOOK.md`](docs/DESIGN_PLAYBOOK.md)
- **Agentes IA:** [`AGENTS.md`](AGENTS.md)
- **Mapa de código (agentes):** [`docs/codebase/INDEX.md`](docs/codebase/INDEX.md)
- **Plan de ejecución:** [`docs/PLAN_EJECUCION_COMPLETO.md`](docs/PLAN_EJECUCION_COMPLETO.md)
- Modelo de dominio: [`docs/domain-model.md`](docs/domain-model.md)
- Skills de diseño: [`docs/README-skills-diseno.md`](docs/README-skills-diseno.md)

## Arranque

```bash
# Node >= 22.22.3 (recomendado vía nvm)
nvm use 22
npm install
npm start
```

### Mapa de arquitectura (agentes)

```bash
npm run code-map:bootstrap   # primer índice → docs/codebase/
npm run code-map:update      # incremental
npm run code-map:validate
npm run test:code-map
```

### Lint, formato y pre-commit

```bash
npm run lint           # ESLint (src)
npm run format:check   # Prettier
npm run format         # Prettier --write
```

Husky corre en cada commit: ESLint + Prettier (staged) y actualiza el code-map.

Abrir `http://localhost:4200`

### Credenciales demo

- Email: `admin@fleet.local`
- Password: `demo123`

## Flujo MVP 1 demostrable

1. Login
2. Clientes / Vehículos
3. **Órdenes → Nueva orden** (wizard cambio de aceite)
4. Completar → inventario, evidencias, mantenimiento, hoja de vida

## Estructura

```text
src/app/
  core/           auth, guards, layout, permissions, navigation
  data-access/    models, repositories, mocks
  features/       módulos de dominio
  shared/         table, filters, skeleton, states, dialogs, forms
src/styles/       design tokens SCSS (KONTI)
design-system/    MASTER, DESIGN, manual KONTI, assets/, screens/
docs/
.cursor/rules/    reglas IA
```

## Conectar backend real

1. Implementar API según `docs/api-contracts/`
2. Crear `*HttpRepository` por dominio
3. Cambiar providers en `provide-data-access.ts`
4. `environment.useMocks = false` y `apiBaseUrl`
