# Tiny Inventory

Tiny Inventory is a Fastify + React demo that models a multi-store inventory system. It focuses on pragmatic DX, type-safe APIs, and a UI that showcases list/detail flows, filtering, pagination, and non-trivial metrics.

## Tech stack

- **Backend:** Fastify 5, Drizzle ORM, PostgreSQL, Zod, pnpm
- **Frontend:** React 19, Vite 7, TanStack Router, React Query, React Hook Form + Zod
- **Infra:** Docker (multi-stage images) + Docker Compose, openapi-ts config for future client generation

## Getting started

### 1. Install dependencies

```bash
cd server && pnpm install
cd ../web && pnpm install
```

### 2. Run locally

Start Postgres + API + web with one command:

```bash
cd /Users/nikashelia/test3
docker compose up --build
```

This boots:

| Service | Port | Notes |
| --- | --- | --- |
| PostgreSQL | 5432 | Seeded automatically on first run |
| Fastify API | 4000 | Swagger UI at http://localhost:4000/docs |
| React app | 3000 | Served via nginx from the production build |

Alternatively, run each app directly (requires Postgres running locally or via `docker compose up db`):

```bash
# In server/
pnpm dev
# (optional) reseed data
pnpm db:seed

# In web/
pnpm dev -- --open
```

### 3. Generating a typed API client (optional)

The web app includes an `openapi-ts.config.ts`. Once the Fastify server is running, generate a client with:

```bash
cd web
OPENAPI_SPEC_URL=http://localhost:4000/docs/json pnpm api:generate
```

The client will be emitted into `src/client/` and can be wired into React Query if desired.

## API sketch

| Method | Path | Description |
| --- | --- | --- |
| `GET /api/stores` | List stores with search + pagination; returns per-store metrics |
| `GET /api/stores/:storeId` | Store detail including embedded products |
| `GET /api/stores/:storeId/metrics` | Aggregated metrics (inventory value, low stock count) |
| `GET /api/stores/:storeId/products` | Store-specific products with pagination |
| `POST /api/stores` | Create a store (name + location) |
| `PUT /api/stores/:storeId` / `DELETE /api/stores/:storeId` | Update or remove a store and cascading products |
| `GET /api/products` | Global product list supporting filters (category, stock, price range) + pagination |
| `POST /api/products`, `PUT /api/products/:productId`, `DELETE /api/products/:productId` | Manage products tied to stores |

All endpoints validate input/output via Zod + `fastify-type-provider-zod`, returning consistent error payloads (with help from `@fastify/sensible`).

## Decisions & trade-offs

- **Database first, code-first migrations:** Drizzle + runtime `ensureDatabase` simplifies bootstrapping for reviewers. For a longer-lived service I’d move seeding/migrations to SQL migrations to avoid app boot responsibility.
- **Service layer per domain:** Stores/products have dedicated service modules to keep route handlers declarative and make it easier to reuse logic (metrics, pagination, seeding) in future jobs/tests.
- **React Query everywhere:** Even though the surface is small, using a cache unlocks optimistic UX (restock buttons, auto refresh) and keeps loading/error handling uniform.
- **Form UX before component density:** Plain cards, alerts, and tables were chosen over heavy component suites to keep the CSS footprint light while still showing validation + loading states.
- **openapi-ts config now, codegen later:** Rather than blocking on a generated client, I wired plain fetch helpers plus provided a documented path to generate a full client once the reviewers want it.

## Testing approach

- **Type safety as a first line:** `pnpm lint` (server) and `pnpm tsc --noEmit` (web) guard downstream issues. React Query types catch a lot of API/shape regressions early.
- **Manual verification via Docker Compose:** I use `docker compose up --build` to validate the seed workflow, API, Swagger docs, and the production web build served by nginx.
- **Runtime spot checks:** cURL + the UI exercise the non-trivial operations (aggregated metrics, pagination, low-stock warnings). Further automated tests (e.g., vitest + supertest) would be the next increment.

## If I had more time

1. **Full API client generation + hooks** using openapi-ts output to remove the hand-written fetch helpers.
2. **More granular product editing** (e.g., modal with full form + optimistic updates instead of simple restock buttons).
3. **Automated integration tests** (Docker Compose + Playwright) to capture complex flows like pagination, filtering, and concurrent mutations.


