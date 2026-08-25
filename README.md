# PlanCast — Frontend

Repositorio del **frontend** de **PlanCast** (TP TACS 2026-C2, consigna *404 Sol not found*): interfaz para organizar actividades colaborativas con evaluación climática, reprogramación y votaciones.

El código de aplicación irá acá cuando se implemente la Entrega 2 (SPA). Hasta entonces, este repositorio contiene la **propuesta de diseño** (HTML navegable + brandbook + decisiones de UI) versionada en `docs/frontend/`, mantenida con la skill `frontend-designer` en `.claude/skills/`.

Este repositorio es el equivalente frontend del repositorio de backend de PlanCast (`tadc-2026`), donde viven la arquitectura, el backlog de features y la implementación Spring Boot. Este repo se limita a la parte de front-end.

## Stack previsto (según decisiones ya cerradas en el repo de backend)

| Capa | Tecnología |
|------|------------|
| Frontend (E2) | React + Vite + shadcn |
| Servidor | Nginx — estáticos + reverse proxy `/api` |

Backlog, orden de implementación y contratos API viven en el repo de backend (`docs/features/`); no se duplican acá.

## Estado actual

Propuesta de diseño HTML estática y brandbook versionados. La implementación React se hace feature por feature siguiendo el backlog del repo de backend cuando llegue la Entrega 2.

---

## Wiki — Cómo planificamos el frontend

### Documentos

| Ruta | Para qué sirve |
|------|----------------|
| [`docs/frontend/brandbook.md`](docs/frontend/brandbook.md) | Identidad visual PlanCast |
| [`docs/frontend/brand/`](docs/frontend/brand/) | Assets de marca (logo, logo navbar) |
| [`docs/frontend/design/`](docs/frontend/design/) | Propuesta HTML navegable de pantallas |
| [`docs/frontend/frontend-decisions.md`](docs/frontend/frontend-decisions.md) | Decisiones de UI (FED) |

### Skills

Las skills están en [`.claude/skills/`](.claude/skills/) (Cursor y Claude Code). Invocar con `/nombre-skill`.

| Skill | Rol |
|-------|-----|
| `/frontend-designer` | Brandbook, HTML de pantallas y FEDs |

Por ahora solo se incluye `frontend-designer`, que es la única skill del repo de backend con responsabilidad exclusiva sobre `docs/frontend/**`. Las skills `features-writer` y `features-implementer` del repo de backend también tocan la parte frontend (contratos API consumidos, componentes React, rutas), pero conviven ahí con la parte backend; se podrán incorporar acá en el futuro versiones recortadas a su alcance frontend si se decide separar la implementación.

### Cómo contribuir

1. Leer el brandbook (`docs/frontend/brandbook.md`) antes de tocar cualquier pantalla o CSS.
2. Diseño de pantallas → `/frontend-designer`, respetando los layouts canónicos y registrando cada cambio como FED en `frontend-decisions.md`.
3. Para contexto de arquitectura, casos de uso o backlog de features: ver el repo de backend (`tadc-2026`), que sigue siendo la fuente de verdad para esos temas.

### Uso de IA (consigna)

Herramientas: **Cursor** (agente + skills en `.claude/skills/`). Sirven para diseño de UI. Todo lo entregado es responsabilidad del grupo; cada integrante debe poder explicar el diseño.
