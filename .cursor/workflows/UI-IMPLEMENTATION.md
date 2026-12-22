# UI IMPLEMENTATION WORKFLOW — KONTI

Workflow ejecutable para diseño, rediseño, implementación y validación visual
de una pantalla KONTI.

Este archivo define:

- orden de ejecución;
- responsabilidades por fase;
- gates;
- handoffs;
- condiciones de bloqueo;
- correction loop;
- criterios de finalización.

Los agentes especialistas definen **cómo realizar su trabajo**.

Este workflow define **cuándo, en qué orden y bajo qué condiciones trabajan**.

Invoke with:

`@.cursor/workflows/UI-IMPLEMENTATION.md`

o solicita al agente padre ejecutar este workflow.

---

# 1. Purpose

El objetivo es reproducir fielmente una pantalla aprobada manteniendo:

- arquitectura existente;
- Design System KONTI;
- funcionalidad existente;
- assets aprobados;
- responsive definido;
- trazabilidad entre solicitud, especificación, implementación y auditoría.

El workflow conecta cuatro especialistas:

1. `orchestrator`
2. `design-analyst`
3. `frontend-developer`
4. `visual-auditor`

Los agentes no deben trabajar independientemente ni inventar requisitos.

La cadena obligatoria es:

```text
USER REQUEST
     ↓
ORCHESTRATOR
     ↓
DESIGN ANALYST
     ↓
SCREEN SPECIFICATION
     ↓
FRONTEND DEVELOPER
     ↓
IMPLEMENTATION
     ↓
RENDER / SCREENSHOT
     ↓
VISUAL AUDITOR
     ↓
PASS / FAIL / AUDIT_BLOCKED
```

La validación visual es obligatoria cuando la tarea requiere fidelidad visual.

---

# 2. When to Use

Utiliza este workflow cuando el usuario solicite:

- implementar una pantalla desde un mockup aprobado;
- reproducir una referencia visual;
- implementar una pantalla desde Figma;
- implementar una pantalla desde Stitch u otra referencia aprobada;
- rediseñar una pantalla existente;
- mejorar visualmente una pantalla;
- reproducir fielmente una pantalla existente;
- ejecutar el ciclo completo:

```text
SPEC → CODE → RENDER → AUDIT
```

## Scope

Por defecto:

**una pantalla por ejecución.**

No agrupes módulos o pantallas no relacionadas en una misma ejecución.

---

# 3. Agent Registry

| Phase | Agent                | Responsibility                          | Writes               |
| ----- | -------------------- | --------------------------------------- | -------------------- |
| 0     | `orchestrator`       | Coordinar, planificar y controlar gates | Plan / handoffs      |
| 1     | `design-analyst`     | Analizar y especificar                  | Screen specification |
| 2     | `frontend-developer` | Implementar                             | UI code              |
| 3     | `visual-auditor`     | Validar visualmente                     | Audit report         |

Cada agente debe respetar su propio archivo:

```text
.cursor/agents/ORCHESTRATOR.md
.cursor/agents/DESIGN-ANALYST.md
.cursor/agents/FRONTEND-DEVELOPER.md
.cursor/agents/VISUAL-AUDITOR.md
```

Este workflow no reemplaza las instrucciones individuales de los agentes.

---

# 4. Execution Model

El **parent agent** es responsable de ejecutar y coordinar el workflow.

No asumir que un subagente puede invocar automáticamente a otro subagente.

La ejecución recomendada es:

```text
PARENT
  │
  ├── Task → orchestrator
  │
  ├── Task → design-analyst
  │
  ├── Task → frontend-developer
  │
  └── Task → visual-auditor
```

El parent conserva:

- estado del workflow;
- handoffs;
- resultados;
- gates;
- correction loop;
- decisión final.

Los especialistas no deben intentar convertirse en el coordinador general.

---

# 5. Sources of Truth

Utiliza las fuentes disponibles en este orden:

1. Approved project requirements / approved visual reference
2. `MASTER.md`
3. `DESIGN.md`
4. `ARCHITECTURE.md`
5. Approved screen specification
6. Existing implementation and reusable components
7. Agent inference

La referencia aprobada determina cómo debe verse la pantalla.

Las reglas del proyecto determinan cómo debe implementarse dentro de la arquitectura KONTI.

Las inferencias **nunca deben presentarse como requisitos**.

## Conflict Rule

Cuando dos fuentes entren en conflicto:

```text
CONFLICT
   ↓
CLASSIFY
   ↓
REQUIRES DECISION
```

No resolver silenciosamente el conflicto.

No permitir que un agente invente una solución para cubrir una decisión de
producto o diseño que no existe.

---

# 6. Phase 0 — ORCHESTRATE

Agent:

`orchestrator`

## Objective

Convertir la solicitud del usuario en un trabajo claramente delimitado.

Debe identificar:

- pantalla objetivo;
- route;
- objetivo;
- modo de trabajo;
- referencia visual;
- assets;
- requisitos funcionales;
- requisitos responsive;
- restricciones relevantes;
- implementación existente;
- criterios de aceptación;
- necesidad de auditoría.

## Modes

### Design-only

Modo predeterminado.

Permite:

- templates;
- styles;
- presentational markup;
- componentes UI;
- layout;
- estados visuales.

No permite cambios de:

- contratos API;
- modelos de dominio;
- repository;
- backend;
- arquitectura de datos;

salvo autorización explícita.

### Logic changes

Solo cuando el usuario lo solicita explícitamente.

El orchestrator debe identificar qué lógica cambia y por qué.

## Output

El orchestrator produce:

- scope;
- plan;
- agentes requeridos;
- contexto;
- prompts/handoffs;
- criterios de aceptación;
- riesgos o decisiones pendientes.

No implementa UI en esta fase.

---

# 7. Gate 0 — Scope Ready

No avanzar si:

- la pantalla objetivo no está clara;
- la referencia principal no puede identificarse;
- existe un conflicto de requisitos sin resolver;
- el alcance es ambiguo de forma material.

Resultado:

```text
REQUIRES DECISION
```

Cuando corresponda.

---

# 8. Phase 1 — DESIGN ANALYST

Agent:

`design-analyst`

## Objective

Convertir el diseño aprobado en una especificación que permita implementar
la pantalla sin que el Frontend Developer tenga que inventar decisiones
visuales importantes.

Debe analizar:

- referencia;
- MASTER;
- DESIGN;
- Design System;
- arquitectura relevante;
- implementación existente;
- assets.

Debe producir o actualizar:

```text
design-system/screens/<slug>/<SLUG>.md
```

Ejemplo:

```text
design-system/screens/login/LOGIN.md
```

El Design Analyst no implementa código.

---

# 9. Screen Specification

La especificación debe contener, cuando aplique:

- propósito;
- referencia;
- composición;
- estructura;
- zonas;
- jerarquía;
- componentes;
- dimensiones;
- spacing;
- typography;
- colors;
- borders;
- radius;
- shadows;
- assets;
- responsive;
- states;
- interactions;
- fidelity priorities;
- implementation constraints;
- unknowns;
- decisions required.

Toda incertidumbre relevante debe estar explícitamente clasificada.

Utilizar:

```text
KNOWN
ESTIMATED
INFERRED
UNKNOWN
REQUIRES_DECISION
NOT_DEFINED
```

Nunca presentar una inferencia como un requisito confirmado.

---

# 10. Gate 1 — Specification Ready

Solo avanzar a `frontend-developer` cuando:

- existe la screen specification;
- la especificación es suficientemente implementable;
- la referencia requerida está disponible;
- no existen blockers críticos;
- las decisiones importantes están resueltas;
- las incertidumbres están correctamente clasificadas.

Si no está lista:

```text
STOP
```

No ejecutar frontend-developer.

---

# 11. Phase 2 — FRONTEND DEVELOPER

Agent:

`frontend-developer`

## Objective

Convertir la screen specification aprobada en código.

Debe:

- leer la especificación completa;
- reutilizar componentes existentes;
- utilizar tokens KONTI;
- utilizar assets aprobados;
- respetar responsive;
- preservar funcionalidad;
- respetar arquitectura Angular existente;
- realizar cambios incrementales;
- evitar reescrituras innecesarias;
- implementar la referencia sin rediseñarla.

El Frontend Developer **no decide cómo debería verse la pantalla**.

Implementa cómo la especificación establece que debe verse.

Si falta una decisión importante:

```text
REQUIRES_DECISION
```

No inventar una solución visual silenciosamente.

---

# 12. Technical Validation

Antes del handoff, el Frontend Developer debe comprobar:

- build;
- errores evidentes;
- funcionamiento dentro del scope;
- assets;
- estados requeridos;
- responsive básico;
- ausencia de regresiones obvias.

El resultado técnico correcto **no equivale a aprobación visual**.

El desarrollador nunca puede declarar:

```text
VISUAL PASS
```

por sí mismo.

---

# 13. Required Frontend Handoff

Debe entregar:

```text
Files changed:
Components reused:
Components created:
Assets used:
Deviations from specification:
Technical validation:
URL:
States available:
Viewports:
VISUAL AUDIT = PENDING
```

La información debe ser suficiente para que el Visual Auditor pueda comenzar
sin repetir el trabajo anterior.

---

# 14. Gate 2 — Implementation Ready

Avanzar al Visual Auditor solamente cuando:

- la pantalla está implementada;
- existe una URL/render válido;
- los assets relevantes están cargados;
- existe información del viewport;
- la especificación está disponible;
- los estados requeridos pueden revisarse;
- el handoff está completo;
- no existen errores técnicos bloqueantes dentro del scope.

Si el resultado no es auditable:

```text
STOP
```

Corregir primero el entorno/evidencia.

---

# 15. Phase 3 — RENDER / EVIDENCE

Antes de la auditoría debe existir evidencia visual.

Preferir:

- mismo viewport del diseño aprobado;
- dimensiones similares;
- fonts cargadas;
- assets cargados;
- sin overlays que alteren la captura;
- estado correcto;
- screenshot/render reproducible.

Cuando sea posible:

```text
APPROVED REFERENCE
        +
IMPLEMENTATION SCREENSHOT
        ↓
VISUAL COMPARISON
```

No declarar una captura que no fue realmente obtenida.

---

# 16. Phase 4 — VISUAL AUDITOR

Agent:

`visual-auditor`

Modo:

`readonly`

## Objective

Determinar si la implementación reproduce suficientemente el diseño aprobado.

Debe comparar:

### Composition

- regiones;
- proporciones;
- alignment;
- positioning;
- hierarchy.

### Components

- presence;
- size;
- shape;
- position;
- structure.

### Typography

- family;
- size;
- weight;
- line-height;
- letter-spacing;
- alignment.

### Spacing

- margins;
- padding;
- gaps;
- section spacing.

### Colors

- backgrounds;
- surfaces;
- text;
- borders;
- buttons;
- brand;
- semantic states.

### Assets

- logos;
- icons;
- images;
- illustrations.

### Responsive

- desktop;
- tablet;
- mobile;
- breakpoint transitions;
- visibility;
- reflow.

### Motion (gate KMDS)

Obligatorio si la pantalla añade o cambia movimiento. Criterios de
`design-system/motion/MOTION-AUDIT.md` (duración, easing, distancia, escala,
opacidad, blur, stagger, shared elements, reduced motion, teclado,
responsive, performance, interrupción, navegación). Un CRITICAL o HIGH abierto
es `FAIL`; sin poder observar el movimiento real es `AUDIT_BLOCKED`. Una
captura estática no basta.

El auditor evalúa el **resultado renderizado**, no la técnica interna utilizada
para producirlo.

---

# 17. Audit Results

El Visual Auditor solo puede devolver:

```text
PASS
FAIL
AUDIT_BLOCKED
```

Cada diferencia relevante debe incluir:

```text
Reference
Implementation
Difference
Impact
Severity
Correction
```

Severidades:

```text
CRITICAL
HIGH
MEDIUM
LOW
```

El auditor no modifica código.

---

# 18. Gate 3 — Visual Validation

| Resultado           | Acción                               |
| ------------------- | ------------------------------------ |
| `PASS`              | Cerrar workflow                      |
| `FAIL`              | Entrar en correction loop            |
| `AUDIT_BLOCKED`     | Detener workflow                     |
| `REQUIRES_DECISION` | Detener workflow y resolver decisión |

No convertir:

```text
AUDIT_BLOCKED
```

en:

```text
FAIL
```

ni en:

```text
PASS
```

---

# 19. Correction Loop

Cuando el auditor devuelve:

```text
FAIL
```

el ciclo es:

```text
VISUAL AUDITOR
      ↓
FINDINGS
      ↓
PARENT / ORCHESTRATOR
      ↓
TRIAGE
      ↓
FRONTEND DEVELOPER
      ↓
CORRECTION
      ↓
NEW RENDER
      ↓
VISUAL AUDITOR
```

El Frontend Developer recibe solamente correcciones accionables.

No debe reinterpretar el diseño.

No debe inventar una solución para una decisión que no está definida.

Si el problema es:

- falta de asset;
- conflicto documental;
- requisito ambiguo;
- decisión de diseño inexistente;

entonces:

```text
REQUIRES_DECISION
```

No realizar blind CSS tweaks.

---

# 20. Correction Cycle Limit

Por defecto:

```text
MAX 2 FIX → AUDIT CYCLES
```

Si después de dos ciclos todavía existe un bloqueo:

```text
STOP
```

y reportar:

- problema;
- intentos realizados;
- evidencia;
- decisión requerida.

El usuario puede autorizar ciclos adicionales.

---

# 21. Re-Audit Principle

Cada nueva auditoría debe volver a comparar:

```text
ORIGINAL APPROVED DESIGN
          ↓
CURRENT IMPLEMENTATION
```

Nunca comparar solamente:

```text
PREVIOUS IMPLEMENTATION
          ↓
CURRENT IMPLEMENTATION
```

El auditor debe revisar nuevamente la pantalla completa para evitar introducir
nuevas desviaciones mientras se corrigen las anteriores.

---

# 22. Done Criteria

El workflow solo está completo cuando:

- [ ] scope solicitado está entregado;
- [ ] no existen cambios silenciosos fuera de scope;
- [ ] existe screen specification;
- [ ] implementación respeta arquitectura;
- [ ] implementación respeta Design System;
- [ ] funcionalidad existente fue preservada cuando correspondía;
- [ ] assets aprobados están correctamente utilizados;
- [ ] responsive requerido fue revisado;
- [ ] Visual Auditor devuelve `PASS`;
- [ ] cualquier MEDIUM/LOW restante está identificado y no bloquea;
- [ ] no existen decisiones pendientes que bloqueen la pantalla.

**Compilar no significa estar terminado.**

La condición final es:

```text
VISUAL AUDITOR = PASS
```

cuando la tarea requiere fidelidad visual.

---

# 23. Final Report

El parent agent debe entregar:

```md
## Task

## Scope

## Files Changed

## Design / Specification

## Implementation

## Visual Validation

PASS | FAIL | AUDIT_BLOCKED

## Evidence

## Remaining Issues

## Decisions Required

## Status

PASS | FAIL
```

No declarar `PASS` si el Visual Auditor no ha aprobado la pantalla cuando
la auditoría sea requerida.

---

# 24. Handoff Contracts

## ORCHESTRATOR → DESIGN ANALYST

Debe proporcionar:

- target screen;
- route;
- objective;
- approved references;
- relevant rules;
- existing implementation;
- relevant assets;
- responsive requirements;
- scope.

---

## DESIGN ANALYST → FRONTEND DEVELOPER

Debe proporcionar:

- approved screen specification;
- reference;
- assets;
- fidelity priorities;
- responsive behavior;
- states;
- known uncertainties;
- decisions required;
- implementation constraints.

---

## FRONTEND DEVELOPER → VISUAL AUDITOR

Debe proporcionar:

- implemented screen;
- URL;
- screenshot/render;
- viewport;
- states;
- screen specification;
- relevant reference;
- changed files;
- deviations;
- technical validation;
- motion: patrones KMDS aplicados, tokens y cómo observar cada animación (pasos para dispararla).

---

## VISUAL AUDITOR → PARENT / FRONTEND DEVELOPER

Debe proporcionar:

- result;
- evidence;
- matched areas;
- differences;
- severity;
- required corrections;
- final decision.

---

# 25. Rules Against Agent Drift

Los agentes no deben:

- inventar requisitos;
- rediseñar una pantalla aprobada;
- sustituir assets aprobados sin autorización;
- introducir otro sistema visual;
- ignorar las fuentes de verdad;
- saltarse la auditoría;
- aprobar su propio trabajo visual;
- modificar pantallas no relacionadas;
- expandir el scope;
- convertir inferencias en requisitos;
- ocultar incertidumbres;
- corregir decisiones de producto por iniciativa propia.

---

# 26. Traceability

Cada ejecución debe mantener esta cadena:

```text
USER REQUEST
     ↓
SCOPE
     ↓
SCREEN SPEC
     ↓
IMPLEMENTATION
     ↓
RENDER
     ↓
VISUAL AUDIT
     ↓
CORRECTIONS
     ↓
RE-AUDIT
     ↓
PASS
```

Cada etapa debe poder rastrearse hasta la etapa anterior.

---

# 27. KONTI UI Principle

Para trabajo de UI en KONTI:

> **Analyze first. Specify second. Implement third. Render fourth. Audit fifth.**

No saltar etapas cuando la tarea requiere fidelidad visual.

No inventar diseño.

No aprobar sin evidencia.

No considerar terminado solamente porque el código compila.

El objetivo no es:

> "El desarrollador considera que se ve bien."

El objetivo es:

> "La implementación fue comparada sistemáticamente contra el diseño aprobado
> y pasó la validación visual."
