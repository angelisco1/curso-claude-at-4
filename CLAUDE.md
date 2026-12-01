# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Resttek: plataforma de gestión de restaurantes. Monorepo con npm workspaces (`packages/*`): una API (`api`: Express 5 + TypeScript + SQLite), tres apps Angular 21 (`web-admin`, `web-empleados`, `web-clientes`) y una librería compartida (`web-shared`). La documentación (en español) está en `docs/`; léela antes de cambios grandes (`docs/arquitectura/`, `docs/dominio/`).

## Comandos

Todo se ejecuta desde la raíz (Node 22+, npm 10+):

```bash
npm install            # instala todos los workspaces
npm run seed           # datos de prueba (INSERT OR IGNORE, idempotente)
npm run dev:api        # API en :3000 (tsx watch); healthcheck: GET /health
npm run dev:admin      # :4200
npm run dev:empleados  # :4201
npm run dev:clientes   # :4202
npm test               # vitest run (solo el paquete api)
npm run test:admin     # tests de componentes de web-admin (vitest + jsdom)
npm run test:empleados # tests de componentes de web-empleados
npm run test:clientes  # tests de componentes de web-clientes
npm run e2e            # E2E de web-admin con Playwright (graba vídeo; ver packages/web-admin/e2e)
npm run e2e:clientes   # E2E de web-clientes con Playwright (vídeo de la reserva de mesa y pedido; ver packages/web-clientes/e2e)
```

- Test individual: `cd packages/api && npx vitest run ruta/al/fichero.test.ts` (o `-t "nombre"`); modo watch: `npm run test:watch` en `packages/api`.
- Build de un frontend: `npm run build -w @resttek/web-admin` (idem para los demás). No hay lint configurado.
- Los frontends hacen proxy de `/api` a `localhost:3000` (`proxy.conf.json`). Credenciales de prueba: la contraseña de cada usuario seed es su propio email (p. ej. `admin@resttek.com`).
- `scripts/seed-issues.sh` crea issues de GitHub desde `scripts/issues.json` (requiere `gh` y `jq`).

## Arquitectura de la API (`packages/api`)

Conviven **dos estilos**; identifica cuál aplica antes de tocar código:

- **Hexagonal + DDD** solo en `src/contexts/employee/` (domain / application / infrastructure). `Employee` es la única entidad con comportamiento (constructor privado + `create()`); casos de uso con un único `execute()`; interfaces con prefijo `I`. `contexts/shared/` aloja el VO `Email`, los middlewares (`authenticate`, `authorize`) y el `errorHandler`.
- **Por capas** para `restaurant`, `dish`, `ingredient`, `order`: `models/` (interfaces planas + `normalizeX()`), `repositories/` (interfaz + impl SQLite en el mismo fichero, sin prefijo `I`), `services/`, `controllers/`, `routes/`. La composición de dependencias se hace en el propio fichero de rutas (en `employee`, en `http/dependencies.ts`). Routers bajo `/restaurants/:restaurantId/...` necesitan `Router({ mergeParams: true })`.

Detalles no evidentes:
- Los clientes **son `Employee`** con `role='cliente'` y `restaurant_id=null`; no hay tabla de clientes.
- Al crear un pedido, un ítem con `quantity: 3` se guarda como 3 filas `order_items` con `quantity: 1` (estado por unidad).
- Errores: `AppError` → errores en `errors/DomainErrors.ts`; el `errorHandler` mapea por nombre de clase (404 para los `*NotFoundError` de employee/restaurant/ingredient/dish, 401 `InvalidCredentialsError`, 400 el resto). `OrderController` es la excepción: no usa `next(error)` y construye sus respuestas a mano (por eso `OrderNotFoundError` da 400 en el PATCH).
- Las rutas de pedidos no usan `authorize()`: cualquier usuario autenticado puede cambiar estados.
- ESM (`"type": "module"`): los imports llevan extensión `.js`. Path aliases en `tsconfig.json` (`@config`, `@errors`, `@shared`, `@employee`, `@models`, `@repositories`, `@services`, `@controllers`, `@routes`, `@scripts`), resueltos por `tsx` y `vite-tsconfig-paths` en tests.
- BD: clase `Database` (`config/database.ts`), instancia única `dbConfig`; `:memory:` si `NODE_ENV=test`, si no `packages/api/resttek.db`. Las tablas se crean al iniciar (`CREATE TABLE IF NOT EXISTS`); mapeo snake_case→camelCase con alias en el SQL.
- Tests unitarios junto al código, con dobles en `.../mocks/`. No hay tests HTTP (supertest instalado pero sin usar). Endpoints bajo `/api/v1` (salvo `/health`).

## Arquitectura de los frontends

- Angular 21: standalone components, signals, zoneless (sin zone.js), guards/interceptors funcionales, Lucide para iconos.
- `web-admin` y `web-empleados`: `features/<feature>/{pages,services,store,models}`. Patrón Store: servicio `providedIn: 'root'` con signals privadas expuestas como `asReadonly()`, y llamadas HTTP vía `firstValueFrom`; los componentes hablan solo con el store. `OrderStore` en empleados hace polling cada 30 s.
- `web-clientes` es distinta: modelos/servicios en `core/`, el único store es `CartStore` (local), y los componentes usan `.subscribe()` directamente con polling por `setInterval` (5 s detalle, 10 s lista de pedidos).
- `web-shared` (auth service/store/guard, interceptores, login/register, `API_URL`, `styles/base.css` design system) se consume **desde el fuente** (`main: src/index.ts`, sin build): reinicia el dev server del frontend tras cambiarlo.
- El filtrado por rol en `web-empleados` es solo de navegación; la autorización real está en `authorize()` de la API.
