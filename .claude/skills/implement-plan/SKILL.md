---
name: implement-plan
description: Implementa una issue de GitHub que ya tenga plan (comentado con plan-feature), aplicando TDD estricto tarea a tarea, commiteando cada una, verificando los criterios de aceptación y dejando preparada la PR para revisión. Úsala cuando el usuario pida implementar, ejecutar o desarrollar una issue.
argument-hint: <num_issue>
---

# implement-plan

Busca la issue indicada con `gh`, localiza su plan (comentario de la propia issue) y lo implementa siguiendo sus tareas en orden. **No terminas hasta que todas las tareas estén hechas, todos los criterios de aceptación verificados y la PR preparada.**

Issue a implementar: $ARGUMENTS

## Preparación

1. **Número de issue**. Extrae el número de `$ARGUMENTS` (acepta `42` o `#42`). Si falta, pídelo; no continúes sin él.
2. **Lee la issue con gh**: `gh issue view <num> --comments` (para obtener los IDs de comentario: `gh api repos/{owner}/{repo}/issues/<num>/comments`). Si no existe o `gh` falla, díselo al usuario y detente.
3. **Busca el plan**: el comentario cuyo cuerpo empieza con `<!-- plan-feature -->`. Si hay varios, usa el más reciente.
   - **Si no hay plan, NO implementes nada.** Indica al usuario que la issue aún no está planificada y que primero debe planificarla con `plan-feature <num>`. Termina ahí: sin ramas, sin código, sin commits.
4. **Léelo entero**: objetivo, alcance, contexto, tareas, criterios de aceptación, decisiones y dudas abiertas. Guarda el ID del comentario del plan para actualizarlo después.
5. **Lee las reglas del proyecto**: `CLAUDE.md` y los docs que apliquen (p. ej. `docs/api/api-pagination.md` si toca paginación).
6. **Dudas abiertas**: si alguna sin resolver bloquea una tarea, pregúntalo al usuario antes de empezar esa tarea. Si no bloquea, aplica la propuesta por defecto y anótalo en "Decisiones tomadas" del plan.
7. **Estado del repo**: ejecuta `git status`. Si hay cambios ajenos a la issue sin commitear, avísalo y no los mezcles en los commits (añade al staging solo archivos de la tarea; los cambios sin commitear viajan con el checkout, así que no los pierdas).
8. **Rama de trabajo** (antes de tocar código):
   - **Nombre**: `<num>-<breve-descripcion>`, con la descripción en kebab-case, minúsculas, sin tildes, 2-5 palabras, derivada del título de la issue. Ejemplo: issue 42 «Filtrar por precio» → `42-filtrar-por-precio`.
   - **Si la rama ya existe** (p. ej. al reanudar): haz checkout a ella y no la recrees.
   - **Si no existe**:
     1. Comprueba si existe `development` (`git rev-parse --verify development`).
     2. Si **no existe**, créala desde `main` (`git branch development main`). Si tampoco existe `main` saca de `master` y si no la encuentras, detente y pregunta al usuario cuál es la rama base.
     3. Crea la rama a partir de `development` y cámbiate a ella (`git checkout -b <nombre> development`).
   - Confirma con `git branch --show-current` que estás en la rama antes de continuar. Todos los commits van en esa rama; nunca commitees en `main` ni en `development`.
9. **Reanudación**: si el plan ya tiene tareas marcadas `- [x]`, salta esas y continúa por la primera sin marcar.
10. Cambia el campo `Estado` del plan a `En curso` (ver "Actualizar el plan en la issue").

## Actualizar el plan en la issue

El plan vive en el comentario de la issue, no en un archivo del repo. Para marcar tareas, criterios o cambiar el estado:

1. Edita el texto del plan en un archivo temporal del scratchpad de la sesión (no en el repo), conservando el marcador `<!-- plan-feature -->` en la primera línea.
2. Actualiza el comentario: `gh api -X PATCH repos/{owner}/{repo}/issues/comments/<id> -F body=@<archivo>`.

Los cambios al plan **no se commitean**.

## Bucle por tarea

Repite para cada tarea no hecha, **en el orden del plan** y de una en una (nunca empieces la siguiente sin haber commiteado la actual):

### 1. Rojo

- Escribe **solo el test** descrito en "Test (rojo)", en los archivos indicados.
- Ejecuta el test y **comprueba que falla, y que falla por la razón esperada** (comportamiento ausente), no por un error de sintaxis o de importación ajeno. Si pasa a la primera, el test no vale: corrígelo.
- No escribas código de producción antes de ver el rojo.

### 2. Verde

- Escribe el **código mínimo** que hace pasar el test, según "Cambio (verde)". Nada de funcionalidad extra ni anticipada.
- Ejecuta el test y comprueba que pasa.

### 3. Refactor

- Si procede, limpia el código (nombres, duplicación, separación en capas) sin cambiar comportamiento.
- Ejecuta **toda la suite de tests** y comprueba que todo sigue en verde. Si algo anterior se rompe, arréglalo antes de seguir.

### 4. Verificación

- Ejecuta el comando de "Verificación" de la tarea y confirma el resultado esperado.

### 5. Commitear y marcar

- Haz **un commit por tarea** con los tests y el código de esa tarea (y nada más). Añade los archivos explícitamente con `git add <rutas>`; nunca `git add -A`, ni `.env`, ni `node_modules/`.
- Mensaje según Conventional Commits en español, imperativo, minúsculas, sin punto final y ≤ 72 caracteres (p. ej. `feat(vendehumos): añade filtro por precio`). Usa `test` solo si la tarea es únicamente de tests y `chore` para configuración. Termina el mensaje con las líneas de atribución que indique el sistema, si las hay.
- Tras el commit, marca la tarea en el comentario de la issue: `- [ ] **Hecha**` → `- [x] **Hecha**`.
- No modifiques commits anteriores.

## Reglas de implementación

- **TDD estricto**: ningún código de producción sin un test rojo previo que lo justifique. Si una tarea no tiene test posible (p. ej. configurar el runner), explícalo en una línea y verifícala con su comando.
- No te salgas del alcance del plan. Si descubres algo necesario que falta, o que el plan es incorrecto, **detente y avisa al usuario**; no lo resuelvas en silencio. Si el cambio es menor y claro, añádelo como nota en "Decisiones tomadas".
- Si un test falla de forma inesperada, diagnostica la causa; no debilites ni borres el test para que pase.
- Respeta las convenciones del proyecto: código separado en routes, controllers, services y repositories; funciones en `snake_case`; sin `;` salvo estrictamente necesario; mensajes del servidor en español.
- Si una tarea no se puede completar tras un intento razonable de resolver el bloqueo, no la marques: informa al usuario con el error exacto.

## Criterios de aceptación

Cuando todas las tareas estén hechas:

1. Recorre la sección **Criterios de aceptación** del plan **uno a uno**.
2. Verifica cada criterio de forma real (ejecutando tests, arrancando la app y haciendo la petición con `curl`, revisando el código...). No marques por suposición.
3. Marca `- [x]` cada criterio en el comentario de la issue **en cuanto lo compruebes**, no todos al final.
4. Si un criterio no se cumple, **no termines**: corrige el problema aplicando de nuevo el bucle TDD (nueva tarea añadida al plan, con su commit propio) y vuelve a verificar el criterio.
5. Cuando todos estén marcados, ejecuta la suite completa una última vez.
6. Cambia el `Estado` del plan a `Completado` en el comentario.

## Preparar la PR

Con todo verificado, deja la PR lista para revisión:

1. Comprueba que `git status` está limpio (sin cambios tuyos sin commitear) y que estás en la rama de la issue.
2. Sube la rama: `git push -u origin <rama>`.
3. Si ya existe una PR de esa rama (`gh pr list --head <rama>`), no crees otra: actualiza su descripción con `gh pr edit`.
4. Si no, créala con `gh pr create --base development --head <rama>` (si `development` no existe en el remoto, usa la rama base que hayas usado, normalmente `main`):
   - **Título**: Conventional Commits en español, claro y ≤ 72 caracteres, coherente con la issue.
   - **Cuerpo** (en español): resumen de qué se ha implementado y por qué; lista de cambios principales; cómo se verificó (tests ejecutados y criterios de aceptación cumplidos); decisiones tomadas y dudas abiertas, si las hay; `Closes #<num>` para enlazar la issue. Termina el cuerpo con la línea de atribución que indique el sistema, si la hay.
   - Déjala lista para revisar (no draft), salvo que queden pendientes: en ese caso usa `--draft` y explícalo en el cuerpo.
5. No hagas merge ni fuerces pushes. Opcionalmente, comenta en la issue la URL de la PR.

## Cierre

Resume al usuario, sin ser extenso:

- URL de la PR y rama.
- Tareas completadas y commits creados (`git log --oneline` de la rama).
- Criterios de aceptación y cómo se verificó cada uno.
- Decisiones tomadas por tu cuenta y dudas que sigan abiertas.

## Aviso por Slack

Tras el resumen, avisa al canal `curso-claude` (herramientas `mcp__slack__*`; si no están cargadas, cárgalas con ToolSearch):

1. El ID del canal `curso-claude` es fijo: `C0CN0UV4VBQ`. No hace falta buscarlo.
2. Publica con `slack_post_message` (`channel_id`: `C0CN0UV4VBQ`) un mensaje breve en español con: el aviso de que la implementación ha terminado, la issue, la rama y la URL de la PR lista para revisar, nº de tareas completadas y commits, un resumen de 2-3 líneas de lo implementado, y las decisiones o dudas abiertas relevantes (o "sin pendientes").
3. Si te detienes antes de terminar (bloqueo, duda que impide continuar, tarea sin completar), avisa igualmente indicando qué falta y por qué.
4. Si falla el envío, no bloquees ni reintentes en bucle: indícalo al usuario.
