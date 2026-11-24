# Arquitectura de Resttek

```mermaid
flowchart LR
    subgraph Frontends["Frontends Angular 21"]
        ADMIN["web-admin<br/>http://localhost:4200<br/><code>npm run dev:admin</code>"]
        EMP["web-empleados<br/>http://localhost:4201<br/><code>npm run dev:empleados</code>"]
        CLI["web-clientes<br/>http://localhost:4202<br/><code>npm run dev:clientes</code>"]
    end

    SHARED["web-shared (librería)<br/>auth, interceptores, login/register,<br/>API_URL, styles/base.css<br/>(se consume desde el fuente, sin build)"]

    PROXY{{"Proxy /api<br/>proxy.conf.json"}}

    subgraph API["api: Express 5 + TypeScript<br/>http://localhost:3000<br/><code>npm run dev:api</code><br/>Health: /health · Endpoints: /api/v1"]
        direction TB
        MW["Middlewares<br/>authenticate / authorize / errorHandler"]
        HEX["Hexagonal + DDD<br/>contexts/employee<br/>(empleados y clientes)"]
        LAY["Por capas<br/>restaurant · dish · ingredient · order<br/>routes → controllers → services → repositories"]
        MW --> HEX
        MW --> LAY
    end

    DB[("SQLite<br/>packages/api/resttek.db<br/>(:memory: en tests)")]
    SEED["<code>npm run seed</code><br/>datos de prueba"]

    SHARED -.usado por.-> ADMIN
    SHARED -.usado por.-> EMP
    SHARED -.usado por.-> CLI

    ADMIN -->|HTTP /api| PROXY
    EMP -->|"HTTP /api<br/>polling 30 s"| PROXY
    CLI -->|"HTTP /api<br/>polling 5 s / 10 s"| PROXY
    PROXY --> API

    HEX --> DB
    LAY --> DB
    SEED -.inserta.-> DB
```

## Resumen de aplicaciones

| App | URL | Comando de arranque |
|---|---|---|
| **API** | http://localhost:3000 (healthcheck: http://localhost:3000/health) | `npm run dev:api` |
| **web-admin** | http://localhost:4200 | `npm run dev:admin` |
| **web-empleados** | http://localhost:4201 | `npm run dev:empleados` |
| **web-clientes** | http://localhost:4202 | `npm run dev:clientes` |

## Orden recomendado de arranque

Todo se ejecuta desde la raíz del proyecto, cada comando en su propia terminal:

```bash
npm install          # una sola vez
npm run seed         # datos de prueba (idempotente)
npm run dev:api      # 1º la API
npm run dev:admin    # luego los frontends que necesite
npm run dev:empleados
npm run dev:clientes
```

Para probar, la contraseña de cada usuario seed es su propio email (por ejemplo `admin@resttek.com`).

## Notas clave

- Los tres frontends hacen proxy de `/api` hacia `localhost:3000`, así que no necesitan CORS.
- `web-shared` no tiene build: hay que reiniciar el dev server del frontend si se modifica.
- Los clientes son `Employee` con `role='cliente'`, por lo que comparten el contexto hexagonal de empleados.
