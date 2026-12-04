# jnlavinlock: smart lock management (proof of concept)

A web panel for security staff to monitor and control TTLock smart locks remotely: unlock doors, issue temporary access codes, watch battery levels and keep an audit trail of every action.

I built it as a proof of concept for a small access-control business. The project didn't move forward, so the code is shared here as a portfolio piece, with all client branding and credentials removed.

---

## The problem

Buildings using smart locks manage them one by one from the vendor's mobile app. Security staff need a single place to see every lock, act on it remotely and leave a record of who did what.

## What it does

- **Operator login** with roles (admin and operator).
- **Remote unlock** of any lock connected to a TTLock gateway.
- **Live dashboard** with lock status and battery level, cached to avoid hammering the vendor API.
- **Temporary access codes** (passcodes) generated per lock.
- **Audit log** of every operation: who, what, which lock and when.

---

## Product decisions

- **Integrate, don't rebuild:** the vendor's Open API handles the hardware; this panel adds the layer the business was missing (multi-lock view, roles, audit).
- **Cache lock status:** status and battery are stored in a cache table that is updated on sync, so the dashboard stays fast and the vendor API isn't called on every page load.
- **Audit first:** every action is written to an activity log from day one, because in access control the record matters as much as the action.

---

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite, TypeScript, Tailwind CSS |
| Backend | Node.js, Express, TypeScript, JWT auth |
| Database | PostgreSQL |
| External API | TTLock Open API |

Documentation in this repo: `QUICK_START.md` (setup walkthrough), `TEST_PLAN.md` (manual test plan) and `docs/DATABASE.md` (schema).

---

## Running it locally

**Prerequisites:** Node.js 18+, PostgreSQL 14+, and a TTLock developer account (client ID and client secret).

### Backend

```bash
cd backend
npm install
cp .env.example .env   # then fill in the values below
npm run migrate
npm run dev            # http://localhost:3000
```

```env
PORT=3000
DATABASE_URL=postgresql://user:password@localhost:5432/jnlavinlock
JWT_SECRET=a_long_random_string
TTLOCK_CLIENT_ID=your_client_id
TTLOCK_CLIENT_SECRET=your_client_secret
TTLOCK_API_URL=https://euapi.ttlock.com
TTLOCK_USERNAME=your_ttlock_user
TTLOCK_PASSWORD=your_ttlock_password
```

`npm run test:ttlock` checks the connection to the TTLock API and lists the locks linked to your account.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL=http://localhost:3000/api
npm run dev            # http://localhost:5173
```

---

## API overview

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/auth/login` | Log in |
| GET | `/api/locks` | List locks |
| GET | `/api/locks/:id` | Lock details |
| POST | `/api/locks/:id/unlock` | Remote unlock |
| GET | `/api/locks/:id/battery` | Battery level |
| POST | `/api/passcodes` | Create a temporary access code |
| DELETE | `/api/passcodes/:id` | Delete an access code |
| GET | `/api/passcodes/lock/:lockId` | Access codes for a lock |
| POST | `/api/locks/sync` | Sync locks from TTLock (admin) |
| GET | `/api/activity` | Audit log, with filters by user and lock |

---

## Status

Proof of concept, not deployed to production.
