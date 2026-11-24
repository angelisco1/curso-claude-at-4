---
description: Crea un commit siguiendo la especificación Conventional Commits
argument-hint: [contexto opcional sobre el cambio]
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*)
model: haiku
---

## Contexto

- Estado del repositorio: !`git status --short`
- Cambios en staging: !`git diff --cached`
- Cambios sin staging: !`git diff`
- Últimos commits (para seguir el estilo): !`git log --oneline -10`

## Tarea

Crea un único commit con los cambios actuales siguiendo la especificación [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/).

Contexto adicional del usuario (si existe): $ARGUMENTS

### Formato

```
<tipo>[ámbito opcional][!]: <descripción>

[cuerpo opcional]

[pie(s) opcional(es)]
```

### Tipos permitidos

- `feat`: nueva funcionalidad (SemVer MINOR)
- `fix`: corrección de un error (SemVer PATCH)
- `docs`: cambios solo de documentación
- `style`: formato que no afecta al significado (espacios, comas, etc.)
- `refactor`: cambio de código que no corrige un error ni añade funcionalidad
- `perf`: mejora de rendimiento
- `test`: añadir o corregir tests
- `build`: cambios en el sistema de build o dependencias (npm, etc.)
- `ci`: cambios en la configuración de integración continua
- `chore`: tareas de mantenimiento que no tocan `src` ni tests
- `revert`: revierte un commit anterior

### Reglas

1. Analiza el diff y elige el tipo que mejor describa el cambio. Si hay varios cambios no relacionados, avisa al usuario y propón dividirlos en varios commits en lugar de mezclarlos.
2. El ámbito es opcional, va entre paréntesis y es un sustantivo que indica la zona del código (por ejemplo `feat(users): ...`, `fix(health): ...`).
3. La descripción:
   - va en español, en modo imperativo y en minúsculas (`añade`, `corrige`, `elimina`)
   - no termina en punto
   - tiene como máximo 72 caracteres en la primera línea
4. El cuerpo es opcional: sepáralo con una línea en blanco y explica el **qué** y el **porqué**, no el cómo. Ajusta las líneas a unos 72 caracteres.
5. Cambios incompatibles (breaking changes): añade `!` tras el tipo/ámbito (`feat(api)!: ...`) y/o un pie `BREAKING CHANGE: <descripción>`.
6. Pies opcionales con formato `Clave: valor`, por ejemplo `Refs: #123` o `Closes: #45`.
7. No inventes información: si algo del cambio no queda claro en el diff, pregunta o usa el contexto adicional.

### Pasos

1. Si no hay nada en staging, añade al staging los archivos relevantes con `git add` (nunca añadas archivos que puedan contener secretos como `.env` ni `node_modules/`).
2. Redacta el mensaje de commit según las reglas anteriores.
3. Usa la tool `AskUserQuestion` para preguntarle al usuario si el mensaje le parece correcto. Si no, entonces redacta otro y le vuelves a preguntar. Cuando te de el ok, sigue con los siguientes pasos.
4. Ejecuta `git commit` pasando el mensaje (usa varios `-m` o un heredoc si hay cuerpo o pies).
5. Muestra el mensaje final del commit y el resultado de `git log -1 --stat`.

No hagas `git push` ni modifiques commits ya existentes.
