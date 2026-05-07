# Waygood – Study Abroad Platform Backend

MERN Stack Backend Developer Intern Assignment submission.

---

## Quick Start

### Option A – Docker (recommended)
```bash
docker-compose up --build
# Seed data (in a second terminal)
docker-compose exec api node scripts/seed.js
```

### Option B – Local
```bash
# 1. Install dependencies
npm install

# 2. Copy and configure environment
cp .env.example .env
# Edit .env – set MONGO_URI, JWT_SECRET (see Environment Variables below)

# 3. Seed sample data
npm run seed

# 4. Start dev server
npm run dev
```

The API will be available at `http://localhost:5000`.

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | HTTP port | `5000` |
| `MONGO_URI` | MongoDB connection string | `mongodb://localhost:27017/waygood` |
| `JWT_SECRET` | Secret for signing JWTs | *(required)* |
| `JWT_EXPIRES_IN` | Token expiry | `7d` |
| `REDIS_URL` | Redis URL for caching | falls back to in-memory |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window (ms) | `900000` |
| `RATE_LIMIT_MAX` | Max requests per window | `100` |

---

## Running Tests

```bash
npm test
```

Tests use separate test databases (`waygood_test`, `waygood_test2`) and do not require a running dev server.

---

## API Reference

### Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | Register new user |
| POST | `/api/auth/login` | – | Login, returns JWT |
| GET | `/api/auth/me` | ✅ | Get own profile |
| PUT | `/api/auth/me` | ✅ | Update profile |

### Universities
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/universities` | – | List (filter: `country`, `search`; sort: `sortBy`, `order`; paginate: `page`, `limit`) |
| GET | `/api/universities/:id` | – | Single university |
| GET | `/api/universities/:id/programs` | – | Programs at university |

### Programs
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/programs` | – | List with rich filtering |
| GET | `/api/programs/:id` | – | Single program |

**Program filter params:** `country`, `fieldOfStudy`, `intake`, `degree`, `minFee`, `maxFee`, `minIelts`, `maxIelts`, `sortBy`, `order`, `page`, `limit`

### Recommendations
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/recommendations` | ✅ | Personalised program list |

Uses the logged-in user's saved profile. Can be overridden via query params: `countries` (comma-separated), `field`, `budget`, `intake`, `ielts`, `limit`.

### Applications
| Method | Endpoint | Auth | Role |
|---|---|---|---|
| POST | `/api/applications` | ✅ | student |
| GET | `/api/applications` | ✅ | student (own), counselor/admin (all) |
| GET | `/api/applications/:id` | ✅ | student (own), counselor/admin |
| PATCH | `/api/applications/:id/status` | ✅ | counselor, admin |
| PATCH | `/api/applications/:id/withdraw` | ✅ | student |

---

## Architecture & Design Decisions

### Project Structure
```
src/
  config/       # DB connection, cache abstraction
  controllers/  # Business logic per domain
  middleware/   # auth, cache, validation
  models/       # Mongoose schemas with indexes
  routes/       # Express router definitions
  tests/        # Jest + Supertest integration tests
  utils/        # Logger, API response helpers
scripts/
  seed.js       # Sample data loader
```

### Authentication
JWT-based stateless auth. Passwords hashed with bcrypt (cost factor 12). Token verified in `protect` middleware; role enforcement via `authorize(...roles)`.

### Recommendation Engine
Built entirely with MongoDB Aggregation Pipeline (no external ML dependency):

1. **Pre-filter stage** – eliminates non-matching countries and over-budget programs early to reduce working set.
2. **$lookup** – enriches programs with university data.
3. **$addFields / score** – assigns a weighted relevance score (+3 country, +3 field, +2 intake, +2 budget, ±1 IELTS, +1 scholarship, +1 top-100 ranking).
4. **$match score > 0** – removes irrelevant results.
5. **$sort** score desc, then fee asc.

### Application State Machine
Valid transitions are declared in `Application.VALID_TRANSITIONS` (static on the model). The `canTransitionTo(status)` instance method enforces the graph at the domain layer — no raw status strings accepted in routes without validation.

```
Applied → UnderReview → Reviewed → Accepted → Enrolled
                                 → Rejected
                                 → Waitlisted → Accepted | Rejected
Any state → Withdrawn
```

Status changes are appended to `statusHistory[]` for a full audit trail.

### Caching Strategy
`cacheMiddleware(ttl)` intercepts `res.json` and stores successful GET responses. The cache key is the full request URL including query string. University lists are cached for 10 min; program/recommendation responses for 5 min. The abstraction (`src/config/cache.js`) transparently uses Redis when `REDIS_URL` is configured, otherwise falls back to an in-process `node-cache` instance — so the app works in development without Redis.

### Indexing Strategy
| Model | Index | Rationale |
|---|---|---|
| User | `email` unique | Login lookup O(log n) |
| User | `(preferredCountries, fieldOfStudy)` | Recommendation join |
| University | `country`, `ranking` | Common filter + sort |
| University | text on `name,country` | Keyword search |
| Program | `(country, fieldOfStudy, intake)` | Compound discovery filter |
| Program | `tuitionFee`, `ieltsRequirement` | Budget/eligibility range |
| Application | `(student, program)` unique | Duplicate prevention |
| Application | `student`, `status` | Fast user-scoped queries |

### Performance Considerations
- `Promise.all` used everywhere count + data queries can run in parallel.
- `populate` fields are projected to return only necessary columns.
- `compression` middleware gzip-encodes all responses.
- Rate limiter protects against brute-force and scraping.
- `helmet` sets secure HTTP headers.

---

## Test Accounts (after seeding)

| Role | Email | Password |
|---|---|---|
| admin | admin@waygood.com | Admin@123 |
| counselor | counselor@waygood.com | Counsel@123 |
| student | raj@student.com | Student@123 |
| student | priya@student.com | Student@123 |

---

## Assumptions
- Tuition fees are in USD unless stated otherwise in the program's `currency` field.
- A student may have multiple applications but only one per program.
- The `counselor` role can update application status but cannot register programs or universities (admin-only; admin routes can be added as needed).
- IELTS score is stored as a float 0–9 matching the real band scale.
- The recommendation engine works best when users have completed their profile. All fields are optional; missing fields are simply ignored in scoring.
