# DESIGN.md — Architecture & Design Decisions

## 1. Core Design Pattern: Strategy + Adapter

### Problem
We need to integrate with N different courier APIs, each with unique auth flows, payload formats, status codes, and error models. We must allow adding new couriers without changing any existing code.

### Solution: Strategy Pattern + Adapter Pattern

```
OrderService ──calls──► CourierRegistry.get('urbanebolt')
                                │
                                ▼
                         CourierAdapter (interface)
                         ├── authenticate()
                         ├── createOrder(normalizedOrder)   ← normalized input
                         ├── trackShipment(id, awb)
                         ├── cancelOrder(id, reason)
                         ├── validateOrder(order)
                         └── mapStatus(courierStatus)       ← normalized output

                         UrbaneBoltAdapter implements ↑
                         MockCourierAdapter implements ↑
                         DelhiveryAdapter implements ↑  ← future
```

**Why this works:**
- `OrderService` only ever calls the abstract interface methods
- `CourierRegistry` is the only place that knows about concrete adapters
- Adding Delhivery requires: 1 new file + 2 lines in the registry. Zero other changes.
- Each adapter handles its own auth caching, payload mapping, status normalization, and error handling internally.

---

## 2. Layered Architecture

```
HTTP Request
    │
    ▼
[Route] → Input validation (express-validator)
    │
    ▼
[Controller] → Extract req data, call service, format response
    │             (no business logic, no DB access)
    ▼
[Service] → Business rules, orchestration
    │         (no HTTP concepts, no SQL)
    ▼
[Repository] → All database queries via Sequelize
    │            (no business logic)
    ▼
[Database] PostgreSQL via Sequelize ORM
```

**Benefits**: Each layer is independently testable. Swapping the ORM only affects the repository layer.

---

## 3. Database Schema Decisions

### JSONB for payloads
`request_payload` and `response_payload` are stored as JSONB (not TEXT) for two reasons:
1. PostgreSQL can query inside JSONB — useful for future analytics
2. Validation at the DB level (invalid JSON is rejected)

### Append-only tracking_history
The `tracking_history` table has a PostgreSQL rule blocking all UPDATEs:
```sql
CREATE RULE no_update_tracking AS ON UPDATE TO tracking_history DO INSTEAD NOTHING;
```
This is belt-and-suspenders: even if application code has a bug, the audit trail can never be mutated.

### UUID primary keys
All tables use UUID PKs (`gen_random_uuid()`) rather than auto-increment integers:
- Safe to generate in application layer (no DB round-trip for bulk inserts)
- No information leak about record counts
- Compatible with distributed/sharded architectures

### Index strategy
Indexes are placed on all columns used in WHERE/ORDER BY:
- `orders.status`, `orders.courier_partner` — for list filtering
- `orders.awb_number` — for tracking lookups
- `orders.batch_id` — for batch result queries
- `tracking_history.order_id` — for JOIN in order detail

---

## 4. Bulk Processing: Async Queue Design

### Why async (BullMQ) instead of synchronous?

| | Sync | Async (chosen) |
|---|---|---|
| HTTP response time | 30s+ (100 × courier latency) | < 100ms |
| Timeout risk | Very high | None |
| Retry on failure | Manual | Automatic (exponential backoff) |
| System availability | Blocked during batch | Fully responsive |
| Result visibility | Immediate in response | Poll endpoint |

**Concurrency**: Workers run up to 10 jobs in parallel (`BULK_QUEUE_CONCURRENCY`). Each job calls one courier. This respects courier rate limits while completing 100 orders in ~10 seconds (at 100ms per courier call).

### Idempotency at two levels:
1. **Submission**: `internal_order_id` checked against DB before enqueuing
2. **Queue**: BullMQ `jobId` set to `order-{internal_order_id}` — adding the same job twice is a no-op

### Atomic counter updates:
```sql
UPDATE bulk_batches SET processed = processed + 1, succeeded = succeeded + 1 WHERE batch_id = ?
```
SQL-level increments prevent lost updates when 10 workers simultaneously update the same batch row.

---

## 5. Error Handling Strategy

### Normalized error codes (never leak courier details)

| Scenario | Our error code | HTTP status |
|---|---|---|
| Invalid input | `VALIDATION_ERROR` | 400 |
| Unknown courier | `UNKNOWN_COURIER` | 400 |
| Order not found | `NOT_FOUND` | 404 |
| Already exists | `CONFLICT` | 409 |
| Courier rejected (4xx) | `COURIER_ORDER_FAILED` | 422 |
| Courier auth failed | `COURIER_AUTH_FAILED` | 503 |
| Courier unreachable | `COURIER_NETWORK_ERROR` | 502 |
| Unexpected server error | `INTERNAL_SERVER_ERROR` | 500 |

Courier-specific errors (UrbaneBolt's own codes, messages) are stored in `orders.error_details` for internal debugging but never returned to API consumers.

### Re-authentication flow
If a courier returns 401, the adapter:
1. Deletes the cached Redis token
2. Calls `authenticate()` to get a fresh token
3. The retry interceptor in axios-retry handles the retry automatically

---

## 6. Security Design

- **JWT**: Short-lived access tokens (15m) + long-lived refresh tokens (7d). Refresh token stored in DB for rotation tracking — reusing an old refresh token is rejected.
- **Rate limiting**: Separate limiters for auth (10/15min), standard API (100/15min), bulk (10/15min). Keyed by user ID when authenticated, IP otherwise.
- **No secrets in code**: All API keys, DB passwords, JWT secrets come from environment variables validated at startup.
- **Audit trail**: Every courier request/response is stored. Every status change is logged. Failed orders are preserved with error details for reconciliation.

---

## 7. Trade-offs & Known Limitations

| Area | Current approach | Alternative |
|---|---|---|
| Bulk results | Polling | SSE / WebSocket push |
| Courier auth | Redis cache | In-memory (loses on restart) |
| Tracking | On-demand fetch | Scheduled cron + webhook |
| Frontend state | Redux Toolkit | React Query (simpler for server state) |
| ORM | Sequelize | Prisma (better TypeScript) |
| Validation | express-validator | Zod (type-safe, reusable) |

The polling approach for bulk results was chosen to keep the system stateless and horizontally scalable. Adding SSE would require sticky sessions or a Redis pub/sub adapter, which adds operational complexity.
