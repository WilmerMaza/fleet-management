# README — Skills de diseño en Fleet

Cuándo aplicar cada skill. Stack: **Angular Material + CDK + SCSS Fleet**.  
Fuente de verdad visual: `design-system/MASTER.md` + manual KONTI (ganan ante conflictos).

Skills instaladas en `.cursor/skills/` (subset curado; **no** hay dump de brand UIs).

---

## 1. Árbol de decisión

```
¿Qué quieres hacer?
│
├─ Mejorar pantalla existente
│     → redesign-existing-projects + frontend-design + ui-ux-pro-max
│     → + UNA *-ui-skills (opcional)
│
├─ Pantalla nueva (lista, form, wizard)
│     → frontend-design + ui-ux-pro-max
│     → + UNA *-ui-skills
│
├─ Login / auth
│     → clerk-ui-skills + redesign + frontend-design
│
├─ Dashboard / tablas densas / ops
│     → retool-ui-skills + redesign + ui-ux-pro-max
│
├─ Brief vago (“hazlo bonito”)
│     → enhance-prompt PRIMERO
│
├─ Tokens / DESIGN.md
│     → design-system
│
└─ Mockups Stitch (MCP)
      → stitch-generate-design / stitch-extract-design-md
```

**Reglas de oro**

1. Una sola `*-ui-skills` por pantalla.
2. Decir siempre: Angular Material + SCSS KONTI (Verde Petrol/Acento), no Tailwind/React.
3. Una pantalla por chat.
4. Design-only: no tocar Repository ni negocio.

---

## 2. Skills instaladas

| Skill | Uso en Fleet |
|-------|----------------|
| `frontend-design` | Dirección visual anti-cliché |
| `redesign-existing-projects` | Subir calidad sin reescribir |
| `ui-ux-pro-max` | Checklist UX / stacks Angular |
| `design-system` | Tokens y specs |
| `enhance-prompt` | Clarificar pedidos vagos |
| `retool-ui-skills` | Densidad operativa (referencia, no copiar brand) |
| `clerk-ui-skills` | Auth UI |
| `stitch-generate-design` | Generar en Stitch |
| `stitch-extract-design-md` | Extraer DESIGN desde código |

## 3. Prompt base

```
Aplica [skills] a [pantalla].
Sigue design-system/MASTER.md y el manual KONTI.
Angular Material + SCSS KONTI. Español.
No cambies repositorios ni contratos.
```
