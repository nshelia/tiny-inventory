# Tiny Inventory - Store & Product Management System

A full-stack TypeScript application for managing stores and their product inventories with real-time metrics, filtering, and pagination.

## Quick Start

```bash
# Start the entire application (database + backend + frontend)
docker compose up --build

# Or run locally:
# 1. Start database
docker compose up db -d

# 2. Start backend (terminal 1)
cd server
npm install
npm run dev

# 3. Start frontend (terminal 2)
cd web
npm install
npm run dev
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:4000
- **API Documentation**: http://localhost:4000/docs

## API Overview

```
GET    /api/stores                    # List stores with metrics
GET    /api/stores/:id                # Get store details with products
POST   /api/stores                    # Create store
DELETE /api/stores/:id                # Delete store

GET    /api/products                  # List all products (aggregated quantities)
GET    /api/products?storeId=1        # Filter products by store
POST   /api/products                  # Create product
PUT    /api/products/:id              # Update product
DELETE /api/products/:id              # Delete product

POST   /api/stores/:id/products       # Add product to store
PUT    /api/stores/:storeId/products/:productId  # Update quantity
DELETE /api/stores/:storeId/products/:productId  # Remove from store
```

All list endpoints support pagination (`page`, `pageSize`) and filtering. Products endpoint includes advanced filters: `category`, `minPrice`, `maxPrice`, `inStock`, `search`, `sortBy`, `sortDirection`.

---

## Architecture & Technology Choices

### Backend Stack

**Node.js + Fastify + TypeScript**
- Fastify was chosen for its excellent TypeScript support, built-in validation via schemas, and performance
- Type-safe routing with `fastify-type-provider-zod` ensures end-to-end type safety from API to database

**PostgreSQL + Drizzle ORM**
- PostgreSQL provides robust relational data modeling, transactions, and complex query support essential for inventory management
- Drizzle ORM offers the best TypeScript experience without abstraction overhead—you write SQL-like code with full type inference
- Unlike heavy ORMs, Drizzle is lightweight, generates efficient queries, and doesn't hide the database layer
- Perfect for cases where we know our data structure upfront and need predictable query performance

**Zod for Validation**
- Single source of truth for validation schemas used across API layer, type generation, and frontend
- Automatic OpenAPI schema generation from Zod schemas

**Non-Trivial Operations Implemented**:
1. **Store Metrics Aggregation** - Real-time computation of inventory value, product count, and low-stock alerts per store
2. **Cross-Store Product Aggregation** - When viewing all products without store filter, quantities are aggregated across all store locations
3. **Complex Filtering** - Multi-dimensional filtering (category, price range, stock status, search) with pagination and sorting

### Frontend Stack

**React 19 + TypeScript + Vite**
- Tanstack Start to get started with dev very fast.
- Vite for instant HMR

**TanStack Router**
- Type-safe routing with automatic route code generation
- Built-in search param validation and management
- Better DX than React Router for TypeScript projects

**TanStack Query (React Query)**
- Declarative data fetching with built-in loading, error, and caching states
- Query invalidation and optimistic updates for seamless UX
- Reduces boilerplate significantly compared to manual state management
- Perfect companion for API-driven applications

**TanStack Table**
- Powerful table utilities for sorting, filtering, and pagination
- Headless design works perfectly with custom UI components
- Integrates seamlessly with TanStack Query

**shadcn/ui + Radix UI**
- Composable component library with full accessibility (ARIA) support out of the box
- Not a package dependency—components are copied into your codebase, giving full control
- Built on Radix primitives which handle complex accessibility patterns (keyboard nav, screen readers, focus management)
- Tailwind-based styling for rapid customization

**React Hook Form + Zod**
- Minimal boilerplate for form management
- Zod integration provides type-safe validation with automatic error messages
- Excellent performance with uncontrolled components
- `@hookform/resolvers` bridges Zod schemas seamlessly

**Hey API (OpenAPI-TypeScript)**
- Auto-generates TypeScript types, API client, and TanStack Query hooks from backend OpenAPI schema
- Ensures frontend and backend stay in sync—type errors appear immediately if API changes
- Eliminates manual API client code and type definitions

### Infrastructure

**Docker + Docker Compose**
- Single-command startup for the entire stack
- PostgreSQL with health checks ensures backend waits for database readiness
- Separate services for isolation and scalability

---

## Decisions & Trade-offs

### Why PostgreSQL over NoSQL?
NoSQL databases like MongoDB are optimized for flexible, document-based data models. For an inventory system with clear relational structure (stores have many products, products belong to many stores), a relational database provides:
- ACID transactions for inventory operations
- Efficient joins for aggregations (store metrics, cross-store quantities)
- Schema enforcement preventing data inconsistencies
- Better query optimization for filtering and pagination

### Drizzle vs. Prisma/TypeORM
- **Drizzle**: Chosen for its minimal overhead, SQL-like syntax, and zero magic. You see exactly what queries run.
- **Prisma**: More abstraction, custom query language, larger runtime overhead
- **TypeORM**: Decorator-heavy, less TypeScript-friendly, performance concerns

### Monorepo vs. Separate Repos
- Used a simple monorepo structure (`server/` + `web/`) for easier development and deployment
- Shared types and schemas between frontend and backend via OpenAPI generation
- In production, these would be separate deployables with independent scaling


### Testing Strategy
- **Backend**: Integration tests using Vitest covering API endpoints, business logic, and database operations
- **Frontend**: Component tests for forms and key UI interactions using Testing Library
- Focus on integration/E2E over unit tests for higher confidence with less maintenance
- Mock API responses for frontend tests to avoid flakiness

### API Design Choices
- RESTful endpoints with nested resources (`/stores/:id/products`)
- Pagination uses cursor-based approach for consistency
- Errors return structured JSON with `statusCode`, `error`, and `message`
- Used query params for filters (easier to bookmark/share URLs)

---

## Testing Approach

### Backend Testing
- **Integration Tests**: Test actual API endpoints with real database transactions
- **Service Layer Tests**: Validate business logic (aggregations, filtering, pagination)
- **Test Database**: Uses in-memory SQLite for fast, isolated tests (would use test Postgres instance in CI)
- **Coverage**: All CRUD operations, filtering combinations, edge cases (empty states, invalid inputs)

### Frontend Testing
- **Component Tests**: Forms (validation, submission, error handling), UI components
- **Test Library**: React Testing Library for user-centric testing (interactions over implementation details)
- **Mock API**: MSW (Mock Service Worker) for realistic API mocking without touching actual backend
- **Focus Areas**: Form validation, error states, loading states, empty states

### What We Don't Test (Trade-off)
- Skipped E2E browser tests (Playwright/Cypress) due to time—would add for critical user flows in production
- Limited unit tests for pure utility functions (formatters, helpers)—integration tests catch most issues

---

## If I Had More Time

### Backend Improvements
- **Optimize Aggregation Queries**: Current store metrics use multiple queries. Could use PostgreSQL materialized views or denormalized summary tables with triggers for better performance at scale
- **Improve Database Schema**: Follow Drizzle best practices more strictly—reduce N+1 queries by leveraging `.with()` for eager loading; add database indexes on frequently filtered columns (`category`, `price`, `quantity`)
- **Implement Database Migrations**: Currently using schema push. Add proper migration system with up/down migrations for production deployments

### Infrastructure Improvements
- **Docker Hot Reloading**: Add volume mounts and nodemon/tsx watch mode to Docker Compose so code changes reflect without rebuilding containers
- **CI/CD Pipeline**: GitHub Actions for automated testing, linting, type checking, and Docker image building on every PR


## Project Structure

```
.
├── server/                 # Backend API
│   ├── src/
│   │   ├── db/            # Database schema, connection, seeding
│   │   ├── routes/        # API endpoint handlers
│   │   ├── services/      # Business logic layer
│   │   ├── plugins/       # Fastify plugins
│   │   └── utils/         # Helper functions
│   ├── Dockerfile
│   └── package.json
├── web/                    # Frontend React app
│   ├── src/
│   │   ├── components/    # React components + shadcn/ui
│   │   ├── routes/        # TanStack Router pages
│   │   ├── lib/           # Utilities, API client
│   │   └── hooks/         # Custom React hooks
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml      # Orchestration
└── README.md
```

---

## Development Notes

- **Seed Data**: Application seeds ~270 products across 3 stores on startup
- **Database**: PostgreSQL runs on port 5432 (configurable in `.env`)
- **Type Safety**: End-to-end type safety from database → API → frontend via Drizzle + OpenAPI generation
- **Code Quality**: ESLint + Prettier configured; Vitest for testing; TypeScript strict mode enabled

---

## Environment Variables

Create `.env` files in `server/` directory:

```bash
# server/.env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/tiny_inventory
HOST=0.0.0.0
PORT=4000
NODE_ENV=development
```

Frontend uses `VITE_API_BASE_URL` (defaults to `http://localhost:4000/api`)

---

## License

MIT
