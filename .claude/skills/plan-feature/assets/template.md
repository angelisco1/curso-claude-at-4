# <Título del plan>

| Campo         | Valor                                  |
| ------------- | -------------------------------------- |
| Issue         | #<num_issue>                           |
| Tipo          | feature / bugfix                       |
| Fecha         | <AAAA-MM-DD>                           |
| Estado        | Borrador                               |
| Rama sugerida | <tipo>/<num_issue>-<breve-descripcion> |

## Objetivo

<Qué se quiere conseguir y por qué, en 2-4 frases. En un bug: comportamiento actual vs. esperado.>

## Alcance

**Incluido**

- <Qué entra>

**Fuera de alcance**

- <Qué NO se hace en este plan>

## Contexto

<Estado actual del código relacionado: archivos, capas (routes, controllers, services, repositories) y convenciones relevantes. Enlaza a archivos con rutas relativas. Incluye docs del proyecto consultadas.>

## Tareas

> Cada tarea dura 5-10 min como máximo. Se sigue TDD: test en rojo → cambio mínimo → refactor. **El plan no contiene código**: solo descripciones; la implementación se hace en otra fase.
> Al implementar, marca el checkbox `Hecha` de la tarea (`- [x]`) en cuanto esté terminada y verificada.

### Tarea 1: <nombre corto>

- [ ] **Hecha**
- **Archivos**: `<ruta>`
- **Test (rojo)**: <Descripción en texto de qué comportamiento comprueba el test y qué fallo se espera. Sin código.>
- **Cambio (verde)**: <Descripción en texto del cambio mínimo a realizar, por archivo. Sin código.>
- **Verificación**: `<comando>` → <resultado esperado>

### Tarea 2: <nombre corto>

- [ ] **Hecha**
      <...misma estructura...>

## Criterios de aceptación

- [ ] <Criterio verificable 1>
- [ ] <Criterio verificable 2>

## Decisiones tomadas

| #   | Decisión                                         | Motivo    |
| --- | ------------------------------------------------ | --------- |
| 1   | <Decisión que el modelo ha tomado por su cuenta> | <Por qué> |

## Dudas abiertas

- [ ] **D1**: <Pregunta para el usuario>. _Propuesta por defecto_: <lo que se asumirá si no responde>.
