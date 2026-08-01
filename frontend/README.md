# CoWork Book — Frontend

React app for the co-working space booking system.

## Quick Start

Make sure the **backend** is running first (port 5000), then:

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173**

## Project Structure

```
frontend/src/
├── api/api.js           # All API calls (login, spaces, bookings...)
├── context/AuthContext.jsx  # Login state (user, tokens)
├── components/          # Reusable UI (Navbar, SpaceCard, Loading...)
├── pages/               # Each screen (Home, Login, My Bookings...)
│   └── admin/           # Admin-only pages
└── utils/format.js      # Date formatting helpers
```

## Pages

| URL | Who | What |
|-----|-----|------|
| `/` | Everyone | Browse & search spaces |
| `/spaces/:id` | Everyone | Space details + booking form |
| `/login` | Guest | Login |
| `/register` | Guest | Create account |
| `/my-bookings` | Member | Your bookings |
| `/admin/spaces` | Admin | Manage spaces |
| `/admin/bookings` | Admin | Approve/reject bookings |
| `/admin/maintenance` | Admin | Block maintenance times |

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@coworking.com | admin123 |
| Member | member@coworking.com | member123 |

## Build for Production

```powershell
npm run build
npm run preview
```
