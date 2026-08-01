# Co-working Space Booking System — Backend

Express.js + MongoDB REST API for desk and meeting room bookings with role-based access control.

## Tech Stack

- **Node.js + Express** — REST API
- **MongoDB + Mongoose** — Data persistence
- **JWT** — Access + refresh token authentication
- **express-validator** — Input validation
- **express-rate-limit** — Auth endpoint rate limiting

## User Roles

| Role | Access |
|------|--------|
| **Visitor** (no auth) | Browse spaces, search/filter, view availability calendar |
| **Member** | Register, login, book spaces, view/cancel own bookings |
| **Admin** | CRUD spaces, approve/reject bookings, maintenance blocks |

## Quick Start

### Prerequisites

- Node.js 18+
- MongoDB running locally (or MongoDB Atlas URI)

### Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secrets
npm run seed    # Creates admin + sample data
npm run dev     # Start dev server on port 5000
```

### Seed Credentials

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@coworking.com | admin123 |
| Member | member@coworking.com | member123 |

## API Endpoints

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/register` | Public | Register as member |
| POST | `/login` | Public | Login (rate limited) |
| POST | `/refresh` | Public | Refresh access token |
| POST | `/logout` | Public | Revoke refresh token |
| GET | `/me` | Member/Admin | Get current profile |

### Spaces (`/api/spaces`) — Visitor + Admin

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/` | Public | List spaces (search, filter, pagination) |
| GET | `/:id` | Public | Space details |
| POST | `/` | Admin | Create space |
| PUT | `/:id` | Admin | Update space |
| DELETE | `/:id` | Admin | Deactivate space |

**Query params for list:** `page`, `limit`, `type`, `minCapacity`, `search`, `date`

### Bookings (`/api/bookings`)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/availability/:id?date=YYYY-MM-DD` | Public | Availability calendar for a space |
| POST | `/` | Member | Create booking (concurrency-safe) |
| GET | `/my` | Member | Own bookings |
| PATCH | `/:id/cancel` | Member | Cancel own future booking |
| GET | `/` | Admin | All bookings (filterable) |
| PATCH | `/:id/review` | Admin | Approve or reject booking |

### Maintenance (`/api/maintenance`) — Admin only

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/` | Block maintenance window |
| GET | `/` | List blocks (`?spaceId=`) |
| DELETE | `/:id` | Remove block |

## Concurrency Safety

Booking creation runs inside a **MongoDB transaction** and first takes a **per-space lock** (a `SpaceLock` document). If two members hit "book" at the same instant for the same slot, one transaction is retried automatically and then sees the other's committed booking, so the overlap check rejects the second request — two simultaneous requests for the same slot can never both succeed.

When an admin **approves** a booking, all other overlapping **pending** bookings are auto-rejected.

## Error Response Format

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "Valid email is required" }]
}
```

## Project Structure

```
backend/
├── src/
│   ├── config/         # DB & env config
│   ├── constants/      # Roles, booking statuses
│   ├── controllers/    # Route handlers
│   ├── middleware/     # Auth, RBAC, validation, errors
│   ├── models/         # Mongoose schemas
│   ├── routes/         # Express routers
│   ├── services/       # Business logic
│   ├── utils/          # Helpers
│   ├── app.js          # Express app
│   ├── server.js       # Entry point
│   └── seed.js         # Sample data
├── .env.example
└── package.json
```

## Next Steps (ideas)

- Docker Compose setup for the full stack
- Email notifications when a booking is approved/rejected
- Email verification / password reset flow

> The React frontend for this API already exists — see the root [README](../README.md) for full-stack setup.
