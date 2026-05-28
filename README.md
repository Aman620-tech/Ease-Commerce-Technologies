# 🚚 Multi-Courier Integration Platform

A production-ready backend + frontend for managing shipments across multiple courier partners through a single unified API.

---

## 📐 Architecture Overview

```
┌──────────────┐      REST API        ┌─────────────────────────────────────────┐
│  React.js    │ ──────────────────►  │  Express.js (Node.js)                   │
│  Frontend    │                      │  ┌──────────┐ ┌──────────┐ ┌─────────┐  │
└──────────────┘                      │  │Controller│ │ Service  │ │  Repo   │  │
                                      │  └──────────┘ └──────────┘ └─────────┘  │
                                      │  ┌──────────────────────────────────┐   │
                                      │  │       CourierRegistry             │   │
                                      │  │  UrbaneBolt | MockCourier | ...   │   │
                                      │  └──────────────────────────────────┘   │
                                      └──────────────┬──────────────────────────┘
                                                     │
                                          ┌──────────┴───────────┐
                                          │  PostgreSQL + Redis   │
                                          │  (Sequelize + BullMQ) │
                                          └──────────────────────┘
```

**Design Pattern**: Strategy + Adapter for couriers, Repository for DB, Clean MVC layers.

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 7+
- Docker + Docker Compose (optional but recommended)

---

### Option A: Docker (Recommended)

```bash
# 1. Clone
git clone <repo-url>
cd Ease-Commerce-Technologies

# 2. Copy env file
cp backend/.env.example backend/.env
# Edit backend/.env with your courier credentials

# 3. Start everything
docker compose up -d

# 4. Run migrations + seed
docker compose --profile migrate up migrate

# 5. Open app
open http://localhost:3000       # Frontend
open http://localhost:5000/api-docs  # Swagger API Docs
```

---

### Option B: Local Dev

```bash
# ── Backend ──────────────────────────────────────────
cd backend
npm install
cp .env.example .env
# Edit .env (set DB_HOST, REDIS_HOST, courier credentials)

# Create DB
createdb courier_platform   # or use psql

# Run migrations & seed
npm run db:migrate
npm run db:seed

# Start backend
npm run dev
# → http://localhost:5000
# → http://localhost:5000/api-docs (Swagger)

# ── Frontend ─────────────────────────────────────────
cd frontend
npm install
npm start
# → http://localhost:3000
```

---

## 🔑 Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Backend HTTP port | `5000` |
| `DB_HOST` | PostgreSQL host | `localhost` |
| `DB_NAME` | Database name | `courier_platform` |
| `DB_USER` / `DB_PASSWORD` | DB credentials | — |
| `REDIS_HOST` / `REDIS_PORT` | Redis connection | `localhost:6379` |
| `JWT_SECRET` | **Change in production!** | — |
| `URBANEBOLT_BASE_URL` | UrbaneBolt API base | UAT URL |
| `URBANEBOLT_API_KEY` | UrbaneBolt credentials | — |
| `BULK_QUEUE_CONCURRENCY` | Parallel order workers | `10` |
| `URBANEBOLT_RETRY_COUNT` | Retries on 5xx | `3` |

Full list in `backend/.env.example`.

---

## 📡 API Reference

Base URL: `http://localhost:5000/api/v1`  
Full interactive docs: `http://localhost:5000/api-docs`

### Authentication

```bash
# Login
POST /api/v1/auth/login
{ "email": "admin@courierplatform.com", "password": "Admin@123!" }
# Returns: { access_token, refresh_token }

# Refresh
POST /api/v1/auth/refresh
{ "refresh_token": "..." }

# Logout
POST /api/v1/auth/logout
Authorization: Bearer <token>
```

### Orders

```bash
# Create single order
POST /api/v1/orders
Authorization: Bearer <token>
{
  "internal_order_id": "ORD-2024-001",
  "courier_partner": "urbanebolt",   // or "mockcourier"
  "sender": {
    "name": "Ravi Kumar", "phone": "9876543210",
    "address": { "line1": "42 MG Road", "city": "Mumbai", "state": "MH", "pincode": "400001" }
  },
  "receiver": {
    "name": "Priya Sharma", "phone": "9123456780",
    "address": { "line1": "10 Park St", "city": "Delhi", "state": "DL", "pincode": "110001" }
  },
  "package": { "weight": 0.5, "declared_value": 999 },
  "payment_mode": "PREPAID"
}

# List orders (with filters)
GET /api/v1/orders?status=IN_TRANSIT&courier_partner=urbanebolt&page=1&limit=20

# Get order details
GET /api/v1/orders/:order_id

# Track shipment (live from courier)
GET /api/v1/orders/:order_id/track

# Cancel order
POST /api/v1/orders/:order_id/cancel
{ "reason": "Customer request" }

# Bulk create (up to 100 orders)
POST /api/v1/orders/bulk
{ "orders": [ ...array of order objects... ] }
# Returns immediately: { "batch_id": "BATCH-...", "queued": 95 }

# Poll batch status
GET /api/v1/orders/batches/:batch_id

# Supported couriers
GET /api/v1/couriers
```

### Standard Error Response

All errors follow this shape — no courier-specific details leak to clients:
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "details": [
      { "field": "sender.phone", "message": "Valid 10-digit mobile required" }
    ]
  },
  "request_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

---

## ➕ How to Add a New Courier (e.g. Delhivery)

**Only 3 steps — zero changes to controllers, services, or routes.**

### Step 1: Create the adapter
```bash
mkdir src/couriers/delhivery
```

```js
// src/couriers/delhivery/DelhiveryAdapter.js
const { CourierAdapter, CourierOrderResult, CourierTrackResult, CourierCancelResult } = require('../base/CourierAdapter');

class DelhiveryAdapter extends CourierAdapter {
  constructor(config) {
    super(config);
    this.name = 'delhivery';
  }

  async authenticate() { /* ... */ }
  async createOrder(normalizedOrder) { /* ... return CourierOrderResult */ }
  async trackShipment(courierOrderId, awbNumber) { /* ... return CourierTrackResult */ }
  async cancelOrder(courierOrderId, reason) { /* ... return CourierCancelResult */ }
  validateOrder(order) { /* ... return { valid, errors } */ }
  mapStatus(courierStatus) { /* ... return normalized status */ }
}

module.exports = DelhiveryAdapter;
```

### Step 2: Add config
```js
// src/config/env.js — add to COURIERS object:
delhivery: {
  BASE_URL: process.env.DELHIVERY_BASE_URL,
  API_KEY: process.env.DELHIVERY_API_KEY,
  TIMEOUT: parseInt(process.env.DELHIVERY_TIMEOUT) || 30000,
}
```

### Step 3: Register in the registry
```js
// src/couriers/CourierRegistry.js — add two lines:
const DelhiveryAdapter = require('./delhivery/DelhiveryAdapter');
registry.register('delhivery', new DelhiveryAdapter(env.COURIERS.delhivery));
```

**Done.** Callers can now pass `"courier_partner": "delhivery"` and everything works.

---

## 🗄️ Database Schema

```
users               orders              tracking_history     bulk_batches
──────────          ──────────          ────────────────     ────────────
id (UUID)     ◄─    id (UUID)    ──┐    id (UUID)            id (UUID)
name               internal_order_id   order_id ──────────►  batch_id
email              courier_partner     status                 total_orders
password           courier_order_id    courier_status         processed
role               awb_number          location               succeeded
refresh_token      status (ENUM)       description            failed
is_active          request_payload     courier_timestamp      status (ENUM)
                   response_payload    raw_payload (JSONB)    results (JSONB)
                   error_details       created_at
                   batch_id ──────────────────────────────►  (id)
                   sender (JSONB)
                   receiver (JSONB)
                   package_details
```

`tracking_history` is **append-only** — a DB rule blocks all UPDATEs at the PostgreSQL level.

---

## ⚙️ Bulk Processing Design

The `POST /api/v1/orders/bulk` endpoint uses **async processing with immediate response**:

```
Request → Validate → Create BulkBatch record → Enqueue N BullMQ jobs → Return { batch_id }
                                                        │
                              ┌─────────────────────────┘
                              │  Background Workers (concurrency=10)
                              ▼
                    Job: process-order
                    ├── Call OrderService.createOrder()
                    ├── Update batch counters atomically
                    ├── Append per-order result to batch.results
                    └── Finalize batch when processed == total

Poll progress: GET /api/v1/orders/batches/:batch_id
```

**Trade-offs**: Caller must poll for results (or future webhook/SSE). But: no HTTP timeout risk, automatic retry with backoff, system stays responsive for all 100 orders.

**Idempotency**: Submitting the same `internal_order_id` twice never creates two shipments — checked at both submission time (DB query) and queue level (BullMQ `jobId` deduplication).

---

## 🔒 Security

- JWT access tokens (15m) + refresh tokens (7d) with rotation
- Helmet (HTTP security headers)
- CORS restricted to configured origin
- XSS sanitization on all input
- HTTP Parameter Pollution prevention
- Rate limiting: 100 req/15min globally, 10 bulk submissions/15min
- SQL injection prevention via parameterized Sequelize queries
- No raw courier errors exposed to API consumers
- Non-root Docker user

---

## 🧪 Testing with MockCourier

The `mockcourier` adapter requires no external credentials and returns realistic mock responses. Use it to test:

```json
{
  "courier_partner": "mockcourier",
  "metadata": { "simulateFailure": true }  // triggers error path
}
```

---

## 📁 Project Structure

```
courier-platform/
├── backend/
│   ├── src/
│   │   ├── config/          # env, db, redis, logger
│   │   ├── couriers/
│   │   │   ├── base/        # CourierAdapter (abstract)
│   │   │   ├── urbanebolt/  # UrbaneBoltAdapter
│   │   │   ├── mockcourier/ # MockCourierAdapter
│   │   │   └── CourierRegistry.js
│   │   ├── controllers/     # Thin HTTP layer
│   │   ├── services/        # Business logic
│   │   ├── repositories/    # DB access
│   │   ├── models/          # Sequelize models
│   │   ├── migrations/      # DB schema changes
│   │   ├── middlewares/     # auth, validate, error, rate-limit
│   │   ├── validators/      # express-validator rules
│   │   ├── queues/          # BullMQ queue definitions
│   │   ├── workers/         # BullMQ worker
│   │   ├── utils/           # errors, response, jwt
│   │   ├── routes/v1/       # Express routers
│   │   ├── docs/            # Swagger spec
│   │   ├── app.js           # Express app assembly
│   │   └── server.js        # Entry point + graceful shutdown
│   ├── .env.example
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/             # Axios client + interceptors
│   │   ├── store/           # Redux Toolkit slices
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Route-level page components
│   │   └── App.jsx          # Router + Redux Provider
│   ├── Dockerfile
│   └── nginx.conf
└── docker-compose.yml
```
