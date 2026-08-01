# Co-working Space Booking System

A full-stack booking system for co-working spaces. Members can browse desks and meeting rooms, check availability, and request bookings. Admins manage the space inventory, approve or reject booking requests, and schedule maintenance blocks.

## Tech Stack

| Layer    | Technology |
|----------|------------|
| Frontend | React + Vite |
| Backend  | Node.js + Express |
| Database | MongoDB + Mongoose (Atlas or local) |
| Auth     | JWT (access + refresh tokens) with role-based access |

## Features

- **Visitor** — browse spaces, search/filter, view a space's availability calendar
- **Member** — register, log in, book desks/rooms, view and cancel own bookings
- **Admin** — create/edit/deactivate spaces, approve or reject bookings, schedule maintenance blocks
- **Safety** — overlapping bookings are rejected with concurrency-safe transactions, so two members can't book the same slot at the same instant
- **Security** — input validation on every write endpoint, rate-limited login/register, centralized error handling

## Project Structure

```
coworking-booking-system/
├── backend/     # Express + MongoDB REST API
└── frontend/    # React (Vite) single-page app
```

## Prerequisites

- **Node.js 20.19+** (or 22.12+) — required by the Vite 8 frontend
- MongoDB — either a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster or a local install

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env      # Windows:  Copy-Item .env.example .env
```

Then edit `backend/.env` and set your MongoDB connection string:

```
# Atlas (recommended)
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/coworking_booking
```


Install dependencies, seed sample data, and start the server:

```bash
npm install
npm run seed     # creates an admin, a member, and sample spaces
npm run dev      # API at http://localhost:5000
```

### 2. Frontend

Open a **second terminal**:

```bash
cd frontend
npm install
cp .env.example .env      # Windows:  Copy-Item .env.example .env
npm run dev               # app at http://localhost:5173
```

The frontend proxies `/api` requests to the backend automatically, so no extra config is needed.

## Demo Accounts

| Role   | Email                  | Password   |
|--------|------------------------|------------|
| Admin  | admin@coworking.com    | admin123   |
| Member | member@coworking.com   | member123  |

> These accounts are pre-seeded with `npm run seed`, so they bypass the registration password policy (min 6 characters with an uppercase letter, a number, and a special character) — they're ready to log in directly.

## Try It Out

1. Open http://localhost:5173 and browse spaces as a visitor
2. Log in as the member and request a booking on any space
3. Log in as the admin, open **All Bookings**, and approve the request
4. As admin, try **Manage Spaces** and **Maintenance Blocks**

## API

The backend exposes a REST API under `/api` — auth, spaces, bookings, and maintenance. See [backend/README.md](./backend/README.md) for the full endpoint reference.

## License

MIT
