---
name: plan-feature
description: Planifica una issue de GitHub (feature o bug): la lee con gh, genera el plan siguiendo la plantilla y lo deja comentado en la propia issue. Úsala cuando el usuario pida planificar, diseñar o preparar una issue antes de implementarla.
argument-hint: <num_issue>
---

# plan-feature

Lee la issue indicada con `gh`, genera un plan de implementación siguiendo la plantilla [assets/template.md](assets/template.md) y **lo publica como comentario en la propia issue**. **No implementes nada ni escribas el código de las tareas**: solo planificas. La implementación va en otra fase con otra skill (`implement-plan`).

Entrada del usuario: $ARGUMENTS

## Pasos

1. **Número de issue**. Extrae el número de `$ARGUMENTS` (acepta `42` o `#42`). Si falta, pídeselo al usuario; no sigas sin él.
2. **Lee la issue con gh**: `gh issue view <num> --comments`. Si no existe o `gh` falla (sin auth, sin red), indícalo al usuario y detente. Identifica si es feature o bugfix y lee también los comentarios: pueden contener aclaraciones o un plan previo.
3. **Plan previo**. Si algún comentario ya contiene un plan (empieza con el marcador `<!-- plan-feature -->`), avisa al usuario y pregunta si quiere sustituirlo (se edita ese comentario, no se crea otro) o cancelar.
4. **Investiga el código**. Lee `CLAUDE.md` y los docs que apliquen (p. ej. `docs/api/api-pagination.md` si toca paginación). Revisa `routes/`, `controllers/`, `services/` y `repositories/` relacionados y los tests existentes. Para un bug, localiza la causa probable.
5. **Lee la plantilla** `assets/template.md` y respeta su estructura y orden de secciones exactos:
   1. Título y metadatos
   2. Objetivo
   3. Alcance
   4. Contexto
   5. Tareas
   6. Criterios de aceptación
   7. Decisiones tomadas
   8. Dudas abiertas
6. **Redacta el plan** en español, con el número de issue en los metadatos y `Estado: Pendiente`. **No crees ningún archivo en `plans/`**: el plan vive solo en la issue.
7. **Publícalo en la issue**:
   1. Escribe el plan en un archivo temporal en el scratchpad de la sesión (no en el repo), cuya **primera línea** sea el marcador `<!-- plan-feature -->`.
   2. Publícalo con `gh issue comment <num> --body-file <archivo>` (o, si el usuario aceptó sustituir uno previo, edítalo con `gh issue comment <num> --edit-last --body-file <archivo>` si es tu último comentario, o con `gh api -X PATCH repos/{owner}/{repo}/issues/comments/<id> -F body=@<archivo>`).
   3. Comprueba con `gh issue view <num> --comments` que el comentario quedó publicado. Anota su URL.
8. **Resume al usuario**: número y título de la issue, URL del comentario, nº de tareas y las dudas abiertas, para que las responda.
9. **Avisa por Slack** al canal `curso-claude` (herramientas `mcp__slack__*`; si no están cargadas, cárgalas con ToolSearch):
   1. El ID del canal `curso-claude` es fijo: `C0CN0UV4VBQ`. No hace falta buscarlo.
   2. Publica con `slack_post_message` (`channel_id`: `C0CN0UV4VBQ`) un mensaje breve en español con: el aviso de que la planificación ha terminado, la issue (nº y URL del comentario con el plan), el nº de tareas, un resumen de 2-3 líneas del objetivo y las dudas abiertas (o "sin dudas abiertas").
   3. Si falla el envío, no bloquees ni reintentes en bucle: indícalo al usuario en el resumen final.

## Reglas de las tareas

- Cada tarea se completa en **5-10 minutos como máximo**. Si es más grande, divídela.
- Se aplica **TDD** en cada tarea, en este orden: test que falla (rojo) → código mínimo (verde) → refactor si procede.
- **Prohibido incluir código** en el plan (ni tests, ni implementación, ni fragmentos). Cada tarea describe **en texto**: los archivos afectados (rutas), qué comportamiento debe comprobar el test (rojo), qué cambio mínimo hace falta (verde) y el comando de verificación. Se permiten nombres de funciones, rutas o endpoints en línea, pero no bloques de código.
- Cada tarea empieza con un checkbox `- [ ] **Hecha**` que `implement-plan` marcará (`- [x]`) editando el comentario de la issue.
- Ordena las tareas de forma que el proyecto siga funcionando tras cada una.
- Respeta las convenciones del proyecto: código separado en routes, controllers, services y repositories; funciones en `snake_case`; sin `;` salvo estrictamente necesario; mensajes en español.
- Si el proyecto no tiene runner de tests configurado, la primera tarea es configurarlo (p. ej. `node --test`) y se anota como decisión.

## Decisiones y dudas

- **Decisiones tomadas**: todo lo que decidas por tu cuenta ante una ambigüedad (nombres, estructura, formato de respuesta, códigos HTTP, alcance...) se registra con su motivo.
- **Dudas abiertas**: lo que no puedas resolver sin el usuario, formulado como pregunta concreta con una propuesta por defecto. No bloquees el plan por ellas.
- No inventes requisitos: si algo no está claro, va a dudas, no a hechos.
