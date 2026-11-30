# Accesibilidad (WCAG 2.2 AA) del formulario de platos de web-admin

| Campo | Valor |
|---|---|
| Issue | #11 |
| Tipo | feature |
| Fecha | 2026-11-24 |
| Estado | Completado |
| Rama sugerida | feature/11-accesibilidad-formulario-platos |

## Objetivo

Hacer que el formulario de creación/edición de platos de `web-admin` cumpla WCAG 2.2 nivel AA y pueda completarse y enviarse solo con teclado, con orden de tabulación lógico y foco siempre visible. Hoy usa `div` como etiquetas y botones, no tiene validación ni mensajes de error accesibles, y los controles clave (guardar, añadir/quitar ingrediente) no son alcanzables con Tab. Como criterio de aceptación se entrega un vídeo grabado con Playwright que demuestra el flujo completo solo con teclado.

## Alcance

**Incluido**
- Semántica del formulario de `dish-form` (`<form>`, `<label for>`, `<button>`, `<fieldset>/<legend>`, `<h1>`/`<h2>`, nombre accesible del enlace "volver").
- Validación en cliente (nombre obligatorio, precio > 0, cantidad de ingrediente > 0) con errores por campo asociados (`aria-invalid`, `aria-describedby`), resumen de errores con foco y `role="alert"` para el error general.
- Gestión de foco: foco visible (2.4.7 / 2.4.11 / 2.4.13), foco al resumen de errores, foco coherente tras añadir/quitar ingrediente.
- Anuncios a lectores de pantalla (`aria-live`) al añadir/quitar ingredientes y durante el guardado (`aria-busy`).
- Contraste mínimo (1.4.3 / 1.4.11) de los textos y bordes usados en el formulario; objetivos táctiles ≥ 24×24 px (2.5.8).
- Configurar test runner de frontend para web-admin y Playwright.
- Spec E2E con vídeo (con delays) como criterio de aceptación.

**Fuera de alcance**
- Resto de pantallas de web-admin, web-empleados y web-clientes.
- Cambios en la API (la validación nueva es solo de cliente).
- Auditoría completa de `shell.component` (menú lateral) y del `<h1>` global; solo se toca lo necesario para el orden de tabulación del formulario.
- Modo claro, rediseño visual o cambio de paleta más allá de lo que exija el contraste.

## Contexto

- Componente: [dish-form.component.ts](../packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.ts), [.html](../packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.html), [.css](../packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.css). Usa `FormsModule` con `[(ngModel)]` sobre un objeto `form` plano, `signal` para `loading`/`error` y el `DishStore`.
- Problemas detectados en el HTML actual:
  - Las etiquetas son `div.fake-label` (sin `label for`), el título es `div.fake-title` y el subtítulo de ingredientes `div.fake-subtitle` (sin encabezados).
  - Guardar, Cancelar, añadir y quitar ingrediente son `div` con `(click)`: no reciben foco ni responden a Enter/Espacio (2.1.1).
  - No hay `<form>`, así que Enter no envía.
  - El enlace "volver" solo contiene un icono, sin nombre accesible (4.1.2 / 2.4.4).
  - No hay validación: se envía con datos vacíos y el único error es el de la API (`alert-error` sin `role="alert"`).
  - El botón de quitar ingrediente no indica a qué ingrediente se refiere.
- Estilos globales en [styles.css](../packages/web-admin/src/styles.css): `button` tiene `outline: none`; `.form-control:focus` solo cambia borde y un halo de baja opacidad (`--green-glow`), insuficiente como indicador de foco; `.btn` y los enlaces no tienen `:focus-visible`. `--text-muted` (#5c6378) sobre `--bg-input`/`--bg-card` probablemente no alcanza 4.5:1 (placeholders y textos secundarios).
- `web-shared` (login, interceptores) se consume desde el fuente; no se modifica en este plan.
- Rutas: `/restaurants/:restaurantId/dishes/new` y `/:id/edit` (ver [dishes.routes.ts](../packages/web-admin/src/app/features/dishes/dishes.routes.ts)).
- Pruebas: el repo solo tiene vitest en `packages/api`; `web-admin` tiene `tsconfig.spec.json` con tipos `vitest/globals` pero no hay target `test` en `angular.json`, ni jsdom, ni Playwright. Hay datos seed (`npm run seed`) y la contraseña de cada usuario es su email (`admin@resttek.com`).
- Docs consultadas: `CLAUDE.md` (arquitectura de frontends, patrón Store, `web-shared` desde el fuente).
- Convenciones: código del frontend sin `;`, comillas simples, mensajes en español. (La regla `snake_case` de la skill aplica a la API; en Angular se mantiene camelCase del proyecto, ver decisión 6.)

## Tareas

> Cada tarea dura 5-10 min como máximo. Se sigue TDD: test en rojo → cambio mínimo → refactor. **El plan no contiene código**: solo descripciones; la implementación se hace en otra fase.
> Al implementar, marca el checkbox `Hecha` de la tarea (`- [x]`) en cuanto esté terminada y verificada.

### Tarea 1: Habilitar tests de componentes en web-admin

- [x] **Hecha**
- **Archivos**: `packages/web-admin/angular.json`, `packages/web-admin/package.json`, `package.json` (raíz), nuevo `packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.spec.ts`
- **Test (rojo)**: un spec mínimo que crea `DishFormComponent` con `HttpClient`/router de pruebas y comprueba que se instancia y muestra el título "Nuevo plato". Rojo porque `ng test` no está configurado (falta target y entorno DOM).
- **Cambio (verde)**: añadir el target `test` con el builder de unit-test de Angular (runner vitest), añadir el entorno DOM (jsdom) como devDependency y un script `test` en web-admin; añadir en la raíz un script que lo invoque sin romper `npm test` actual.
- **Verificación**: `npm run test -w @resttek/web-admin` → 1 test en verde.

### Tarea 2: Estructura semántica y etiquetas asociadas

- [x] **Hecha**
- **Archivos**: `dish-form.component.html`, `dish-form.component.css`, `dish-form.component.spec.ts`
- **Test (rojo)**: el formulario contiene un `<form>`, un `h1` con el título de la página y cada campo (nombre, precio, categoría, disponible, descripción) es localizable por su etiqueta (`getByLabel` equivalente / `label[for]` coincidente con `id` del control). Falla porque hoy son `div.fake-label`.
- **Cambio (verde)**: envolver en `<form>` (con `novalidate`), sustituir `fake-title` por `h1` y `fake-subtitle` por `h2`, `fake-label` por `<label for>` con `id` únicos en los controles; mover estilos de `fake-*` a los selectores semánticos. Indicar "(obligatorio)" en el texto de la etiqueta de nombre y precio (3.3.2).
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 3: Controles operables con teclado (botones reales)

- [x] **Hecha**
- **Archivos**: `dish-form.component.html`, `dish-form.component.ts`, `dish-form.component.spec.ts`
- **Test (rojo)**: Guardar es `button type=submit`, Cancelar es un enlace (`a` con `routerLink`), añadir y quitar ingrediente son `button type=button`; el submit del `<form>` (Enter en un campo) llama a `onSubmit`. Falla porque son `div` con `(click)`.
- **Cambio (verde)**: convertir los `div.btn` en `button`/`a` reales; el submit pasa a `(ngSubmit)` del form y se retira el `(click)` de Guardar; el botón guardar queda `disabled` solo mediante `aria-disabled`/`aria-busy` mientras carga (no usar `disabled` para no perder el foco).
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 4: Nombres accesibles de iconos y botones de icono

- [x] **Hecha**
- **Archivos**: `dish-form.component.html`, `dish-form.component.spec.ts`
- **Test (rojo)**: el enlace de volver tiene nombre accesible "Volver a la lista de platos"; el botón añadir tiene nombre "Añadir ingrediente"; cada botón de quitar tiene nombre "Quitar <nombre del ingrediente>"; los iconos de Lucide están ocultos (`aria-hidden="true"`).
- **Cambio (verde)**: añadir `aria-label` a los controles de solo icono y `aria-hidden` a los `lucide-icon` decorativos.
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 5: Agrupación y orden lógico de la sección de ingredientes

- [x] **Hecha**
- **Archivos**: `dish-form.component.html`, `dish-form.component.css`, `dish-form.component.spec.ts`
- **Test (rojo)**: la sección de ingredientes es un `fieldset` con `legend` "Ingredientes del plato"; la lista de ingredientes añadidos es una `ul/li`; los controles de añadir (select, cantidad, botón) tienen etiquetas propias ("Ingrediente", "Cantidad"); el orden en el DOM es: volver → nombre → precio → categoría → disponible → descripción → ingredientes añadidos (quitar) → select → cantidad → añadir → Cancelar → Guardar, sin `tabindex` positivos.
- **Cambio (verde)**: reestructurar el HTML en ese orden, usar `fieldset/legend` y `ul`, añadir `label` visibles (o visualmente ocultos con una clase utilitaria `sr-only` si se mantiene el diseño compacto).
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 6: Validación en cliente con errores por campo

- [x] **Hecha**
- **Archivos**: `dish-form.component.ts`, `dish-form.component.html`, `dish-form.component.css`, `dish-form.component.spec.ts`
- **Test (rojo)**: al enviar con nombre vacío y precio 0 no se llama al store; aparece un mensaje de error junto a cada campo inválido ("El nombre es obligatorio", "El precio debe ser mayor que 0"), el control tiene `aria-invalid="true"` y `aria-describedby` apuntando al `id` del mensaje; con datos válidos no hay errores y se llama al store.
- **Cambio (verde)**: añadir un signal de errores por campo y un método de validación que se ejecuta en `onSubmit`; pintar los mensajes (texto, no solo color: 1.4.1/3.3.1) y atributos ARIA; limpiar el error de un campo al corregirlo.
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 7: Resumen de errores con foco y alerta general

- [x] **Hecha**
- **Archivos**: `dish-form.component.ts`, `dish-form.component.html`, `dish-form.component.spec.ts`
- **Test (rojo)**: tras un envío inválido el foco pasa a un resumen (`role="alert"` o contenedor con `tabindex=-1` y título "Hay N errores en el formulario") que enumera enlaces a cada campo erróneo; activar un enlace mueve el foco al campo. El error de API (`error()`) se muestra con `role="alert"`.
- **Cambio (verde)**: añadir el bloque de resumen, referencia (`viewChild`) para enfocarlo tras validar y manejo del enlace para enfocar el campo; añadir `role="alert"` al `alert-error` existente.
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 8: Validación y anuncios al añadir/quitar ingredientes

- [x] **Hecha**
- **Archivos**: `dish-form.component.ts`, `dish-form.component.html`, `dish-form.component.spec.ts`
- **Test (rojo)**: añadir sin ingrediente seleccionado o con cantidad ≤ 0 muestra un error asociado al control y no añade; añadir uno válido lo lista, limpia los campos, devuelve el foco al select de ingrediente y actualiza una región `aria-live="polite"` ("Ingrediente X añadido"); quitar uno lo elimina, anuncia "Ingrediente X quitado" y mueve el foco al siguiente botón de quitar o, si no quedan, al select.
- **Cambio (verde)**: añadir mensajes de error para el alta, signal de mensaje de estado, región live visualmente oculta y manejo de foco tras añadir/quitar (necesario porque el elemento quitado desaparece del DOM, 2.4.3).
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 9: Estado de carga/guardado accesible

- [x] **Hecha**
- **Archivos**: `dish-form.component.html`, `dish-form.component.spec.ts`
- **Test (rojo)**: mientras `loading()` es true el formulario tiene `aria-busy="true"` y el botón guardar muestra "Guardando..." sin perder el foco, y un segundo envío es ignorado.
- **Cambio (verde)**: añadir `aria-busy` al form, `aria-disabled` al botón guardar y guarda defensiva en `onSubmit` contra doble envío.
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 10: Foco visible (2.4.7, 2.4.11, 2.4.13)

- [x] **Hecha**
- **Archivos**: `packages/web-admin/src/styles.css`, nuevo test de estilos `packages/web-admin/src/styles.spec.ts` (o comprobación en el E2E)
- **Test (rojo)**: el CSS global define un `:focus-visible` común para `a`, `button`, `input`, `select`, `textarea` con contorno sólido de ≥ 2 px, contraste ≥ 3:1 frente al fondo y `outline-offset` positivo; ningún elemento interactivo del formulario queda con `outline: none` sin sustituto. Falla porque `button` y `.form-control` tienen `outline: none`.
- **Cambio (verde)**: eliminar `outline: none` de `button` y `.form-control:focus`, añadir una regla `:focus-visible` global con un token de color (`--focus-ring`) y mantener el halo existente como refuerzo; asegurar que el foco no queda tapado por cabeceras fijas (2.4.11).
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 11: Contraste y tamaño de objetivos (1.4.3, 1.4.11, 2.5.8)

- [x] **Hecha**
- **Archivos**: `packages/web-admin/src/styles.css`, `dish-form.component.css`, test de contraste junto a los estilos
- **Test (rojo)**: un test calcula el contraste de las parejas de tokens usadas por el formulario (texto secundario, muted/placeholder, rojo de error sobre `--bg-card`, borde de control sobre fondo) y exige ≥ 4.5:1 para texto y ≥ 3:1 para bordes/iconos; comprueba que `.chip-remove` y los botones pequeños miden ≥ 24×24 px (padding/min-size).
- **Cambio (verde)**: ajustar los valores de `--text-muted`, `--red` (o un token `--error-text`) y `--border-color` de controles, y dar `min-width/min-height` a `.chip-remove` y `.btn-sm`.
- **Verificación**: `npm run test -w @resttek/web-admin` → verde.

### Tarea 12: Instalar y configurar Playwright

- [x] **Hecha**
- **Archivos**: `packages/web-admin/package.json`, nuevo `packages/web-admin/playwright.config.ts`, `.gitignore`, `package.json` (raíz)
- **Test (rojo)**: un spec smoke de Playwright abre `http://localhost:4200/login` y comprueba que carga el título "RestTek". Falla porque Playwright no está instalado/configurado.
- **Cambio (verde)**: añadir `@playwright/test` como devDependency de web-admin, descargar Chromium, crear la configuración con `webServer` (levanta la API en :3000 con seed y web-admin en :4200 si no están arrancados), `video: 'on'` con tamaño 1280×720 y salida en una carpeta de artefactos ignorada por git; script `e2e` en web-admin y en la raíz.
- **Verificación**: `npm run e2e -w @resttek/web-admin` → smoke en verde.

### Tarea 13: Spec E2E de teclado con vídeo (criterio de aceptación)

- [x] **Hecha**
- **Archivos**: nuevo `packages/web-admin/e2e/dish-form-keyboard.spec.ts`
- **Test (rojo)**: un único test que solo usa `page.keyboard` (sin `click`/`fill` sobre los controles; el inicio de sesión se hace por teclado o con estado de sesión reutilizado) y espera ~700-1000 ms entre acciones (`slowMo` o pausas explícitas). Flujo:
  1. Entrar en "Nuevo plato" tabulando hasta el enlace/botón y pulsando Enter.
  2. Con Tab llegar a Guardar y pulsar Enter con el formulario vacío → comprobar resumen de errores con foco y errores por campo con `aria-invalid`.
  3. Pulsar Enter en un enlace del resumen y comprobar que el foco va al primer campo erróneo.
  4. Tabular hasta ingredientes, intentar añadir sin seleccionar (error), elegir un ingrediente con flechas, indicar cantidad, añadir con Enter; comprobar la región live y que aparece en la lista.
  5. Tabular hasta su botón "Quitar" y pulsar Enter; comprobar que desaparece y el foco es coherente.
  6. Volver a los campos con Shift+Tab, rellenar nombre, precio, categoría, disponible y descripción con datos correctos, añadir un ingrediente válido, tabular a Guardar y Enter.
  7. Comprobar la redirección a la lista y que el plato aparece.
  Además, tras cada Tab se comprueba que el elemento activo es visible (foco visible) y, de forma agregada, que el orden de foco recorrido coincide con el orden esperado de la tarea 5. Rojo hasta completar las tareas 2-11.
- **Cambio (verde)**: sin cambios de producto; solo ajustar selectores/esperas del propio spec. Configurar que el vídeo de este test se conserve siempre, con delays, y copiarlo a una ruta estable `packages/web-admin/e2e/videos/dish-form-keyboard.webm`.
- **Verificación**: `npm run e2e -w @resttek/web-admin` → test en verde y vídeo generado y reproducible mostrando los 3 momentos (errores, añadir/quitar ingrediente, guardado correcto).

### Tarea 14: Documentar y cierre

- [x] **Hecha**
- **Archivos**: `docs/arquitectura/arquitectura-frontend.md`, `CLAUDE.md`, `packages/web-admin/README.md`
- **Test (rojo)**: no aplica test automático; verificación manual de que los comandos documentados (`test` y `e2e` de web-admin, ubicación del vídeo) existen y funcionan.
- **Cambio (verde)**: documentar las pautas de accesibilidad aplicadas (patrón de errores, gestión de foco, `sr-only`), cómo ejecutar los tests y E2E y dónde queda el vídeo; actualizar la sección de comandos de `CLAUDE.md`.
- **Verificación**: `npm test` (api) y `npm run test -w @resttek/web-admin` → verdes; `npm run build -w @resttek/web-admin` → compila sin errores.

## Criterios de aceptación

- [x] El formulario se completa y se envía solo con teclado (Tab, Shift+Tab, Enter, Espacio, flechas en `select`), sin trampas de foco (2.1.1, 2.1.2).
- [x] El orden de tabulación coincide con el orden visual y lógico, sin `tabindex` positivos (2.4.3).
- [x] El foco es siempre visible con contorno ≥ 2 px y contraste ≥ 3:1, y no queda oculto por otros elementos (2.4.7, 2.4.11, 2.4.13).
- [x] Todos los campos tienen etiqueta asociada; los botones e iconos tienen nombre accesible (1.3.1, 3.3.2, 4.1.2).
- [x] Los errores se identifican con texto, se asocian al campo y se resumen con foco, y los cambios de estado (ingrediente añadido/quitado, guardando) se anuncian (3.3.1, 4.1.3).
- [x] Contraste de texto ≥ 4.5:1, de bordes/iconos ≥ 3:1 y objetivos ≥ 24×24 px (1.4.3, 1.4.11, 2.5.8).
- [x] Existe el vídeo `packages/web-admin/e2e/videos/dish-form-keyboard.webm`, generado por Playwright usando solo el teclado con pequeño delay entre acciones, que muestra: guardar con datos incorrectos (errores visibles), añadir y eliminar un ingrediente, y rellenar con datos correctos y guardar el plato.
- [x] `npm test`, `npm run test -w @resttek/web-admin`, `npm run e2e -w @resttek/web-admin` y `npm run build -w @resttek/web-admin` pasan.

## Decisiones tomadas

| # | Decisión | Motivo |
|---|---|---|
| 1 | Issue #11 y tipo feature | Indicado por el usuario; el trabajo añade capacidad nueva (accesibilidad, validación, E2E). |
| 2 | Validación solo en cliente y con `novalidate` + mensajes propios | La API no cambia en el alcance, y los mensajes nativos del navegador no son consistentes ni controlables para foco/ARIA. |
| 3 | Reglas de validación: nombre obligatorio, precio > 0, cantidad de ingrediente > 0 | Mínimo coherente con los datos del modelo `CreateDishDto`; ampliable si la API tiene reglas más estrictas. |
| 4 | Se mantienen `FormsModule`/`ngModel` en vez de migrar a formularios reactivos | Minimiza el cambio y respeta el patrón actual del proyecto; la accesibilidad no depende de ello. |
| 5 | Test runner de frontend: builder de unit-test de Angular con vitest + jsdom; E2E con `@playwright/test` | Coincide con vitest ya usado en la API y con los tipos `vitest/globals` de `tsconfig.spec.json`; Playwright es lo exigido por el criterio de aceptación. |
| 6 | Convenciones del frontend (camelCase, sin `;`, comillas simples) en lugar de `snake_case` | `snake_case` de la skill se refiere a la API; el código Angular existente usa camelCase. |
| 7 | El E2E usa la API real con datos seed en lugar de mocks de red | El vídeo debe mostrar un guardado real; seed es idempotente. |
| 8 | Guardar no se deshabilita con `disabled` durante la carga, sino `aria-disabled` | Evita perder el foco del teclado al enviar (2.4.3). |
| 9 | Los tests de contraste y de foco se hacen sobre los tokens CSS en un test propio | No hay linter ni herramienta de a11y configurada; un cálculo sencillo evita añadir dependencias pesadas. |
| 11 | `.css?raw` no sirve para leer estilos en los tests (el builder lo trata como asset); se usa `node:fs` y `"node"` en `tsconfig.spec.json`. `include: src/**/*.spec.ts` en el target `test` para que no recoja los specs de Playwright | Detalles de infraestructura de test surgidos al implementar |
| 12 | Tokens nuevos `--border-control` (bordes de controles) y `--error-text`; `--border-color` global no se toca | Evita alterar tarjetas y tablas fuera del alcance |
| 13 | Añadir ingrediente duplicado muestra el error "Este ingrediente ya está añadido" | Antes se ignoraba en silencio (3.3.1) |
| 10 | Un plan con tareas de producto y de infraestructura de test en el mismo archivo | El vídeo es criterio de aceptación de la funcionalidad, no un entregable aparte. |

## Dudas abiertas

- [x] **D1**: Issue de GitHub. _Respuesta_: #11.
- [x] **D2**: Añadir `@playwright/test` y jsdom y descargar Chromium. _Respuesta_: sí.
- [x] **D3**: Versionar el vídeo en git. _Respuesta_: sí (`e2e/videos/`); el resto de artefactos de Playwright se ignoran.
- [x] **D4**: Autenticación del vídeo. _Respuesta_: sí, login fuera de la grabación con sesión reutilizada.
- [x] **D5**: Cambiar tokens de color globales. _Respuesta_: sí, con ajustes mínimos de contraste.
- [x] **D6**: Reglas de validación. _Respuesta_: solo las tres de la decisión 3.
