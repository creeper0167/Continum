# کانتینوم (Continum)

Continum is a Persian-language (RTL) website for an AI assistant for therapists. It currently has a **blog**, **therapist cards with online booking**, **client and therapist panels** with **video sessions**, and an **admin panel**.

| Part | Stack | Folder |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Vazirmatn font | `frontend/` |
| Backend | ASP.NET Core 10 Web API, EF Core 10 (SQLite), JWT auth | `backend/Continum.Api/` |
| Video | LiveKit (open-source WebRTC media server; self-hosted or LiveKit Cloud), `livekit-client` + `@livekit/components-react` | `livekit.dev.yaml` |

## Running locally

Start the API first. It listens on `http://localhost:5080`, creates `continum.db`, and seeds an admin account and 3 sample posts:

```bash
cd backend/Continum.Api
dotnet run --launch-profile http
```

Then start the frontend at `http://localhost:3000`:

```bash
cd frontend
npm install
npm run dev
```

- Blog: <http://localhost:3000/blog>
- Admin: <http://localhost:3000/admin>. In development, sign in as `admin` with the password in `backend/Continum.Api/appsettings.Development.json`.
- Video sessions need a LiveKit server. Download `livekit-server` for your OS from [LiveKit's releases](https://github.com/livekit/livekit/releases) into `tools/livekit/` (git-ignored), then run it from the repo root:

  ```bash
  tools/livekit/livekit-server.exe --config livekit.dev.yaml
  ```

  The config listens on `127.0.0.1` only. To join a call from another device or a sandboxed browser, add this machine's LAN address to `bind_addresses` and set `rtc.node_ip` to it.
- Client and therapist panels: <http://localhost:3000/login>. In development, demo accounts are created from the `DemoAccounts` section of the same file: the therapist login belongs to the first sample therapist, and the demo client has sample sessions, journal entries and a therapist note.

## Features

**Public blog**
- Post list with search, tag filters and pagination; Jalali dates and Persian digits
- Post page rendered from Markdown (raw HTML is not rendered, so stored content can't inject scripts)
- Posts are cached on the Next.js server (`"use cache"`, tag `posts`). Publishing or editing in the admin panel refreshes them immediately with `updateTag`.

**Therapists and booking**
- Landing page: a horizontal, snap-scrolling row of bright therapist cards (one accent color per therapist), with arrow buttons that work in RTL
- `/therapists`: grid of all active therapists
- `/therapists/[slug]`: profile, weekly hours and a booking widget (pick day → time → session type → name and mobile)
- Slots come from each therapist's weekly schedule and session length, in Tehran time. Booked, past and too-soon slots (2-hour lead) aren't offered.
- Booking requires a client account. Bookings are created as **pending** and confirmed by the therapist or an admin. A unique index prevents two active bookings in the same slot, even under a race.
- Persian or Latin digits and `+98` numbers are normalized to `09xxxxxxxxx`.

**Accounts** (`/login`, `/register`)
- Clients sign up with name, mobile number and password. Therapist logins are created by the admin in the therapist editor.
- One sign-in page with a client/therapist switch. Sessions are JWTs in an httpOnly cookie (`continum_user`), separate from the admin cookie.
- `proxy.ts` sends each role to its own panel. The API checks the role on every call, and a therapist's token stops working as soon as the admin changes or removes their login phone.

**Client panel** (`/panel/client`)
- Home: next session, upcoming bookings, recent journal entries and a mood chart
- Session calendar: Jalali month view, sessions of the selected day, cancel upcoming bookings
- Private journal: entries with an optional mood (1–5) and title, search, writing prompts. Only the client can read them.

**Therapist panel** (`/panel/therapist`)
- Dashboard: today's sessions, requests waiting for confirmation (confirm/cancel), the next sessions and counters
- Session calendar: Jalali month view with confirm/cancel per session
- Clients: everyone who has booked with them, with held sessions and next/last session; a client file with the session history and private notes the client never sees

**Video sessions** (`/session/[id]`)
- Online, confirmed sessions get a «ورود به جلسه» button in both panels from 60 minutes before the start. The room opens 10 minutes before and stays open until 30 minutes after the scheduled end.
- Waiting room: camera preview, microphone/camera toggles, a countdown until the room opens, clear messages when devices are missing or blocked
- Call: the other person's video in large, your own preview in a corner, who is speaking, mute/camera/leave controls, time left, reconnect messages, and rejoin after an accidental disconnect
- The API gives a room token only to the booked client and the session's therapist, and only inside the time window. Rooms are named `appointment-{id}` and participants `client-{id}` / `therapist-{id}`.
- LiveKit webhooks (`/api/livekit/webhook`, verified with the API secret) record when each side joined and left. The therapist sees when the client joined.
- Nothing is recorded. Recording and AI analysis can be added later with LiveKit Egress or a LiveKit agent that joins the room; get explicit consent from both sides first.

**Shared:** account settings (clients can change their name; everyone can change their password).

**Admin panel** (`/admin`)
- Login with a JWT kept in an httpOnly cookie; the browser never sees the token
- Post table: filter (all / published / draft), search, publish/unpublish, delete
- Editor: Markdown toolbar, live preview, cover image and inline image upload, tags, custom slug (Persian slugs supported), excerpt (generated if left empty), author
- Therapists: profile, specialties, fee, session length, online/in-person, card color with live card preview, weekly schedule editor, active toggle, display order, and panel login (mobile number and password)
- Appointments: upcoming/past and status filters, confirm or cancel (cancelling frees the slot)

## How the pieces talk

```
Browser ──► Next.js (3000) ──server-side fetch──► .NET API (5080)
              │  /uploads/* is rewritten to the API, so image URLs stay relative
              │  /api/admin/upload forwards uploads with the cookie's token
              └─ server actions call admin endpoints with the Bearer token
```

### API endpoints

| Method | Path | Auth |
| --- | --- | --- |
| GET | `/api/posts?page=&pageSize=&tag=&q=` | public |
| GET | `/api/posts/{slug}` | public |
| GET | `/api/posts/tags`, `/api/posts/slugs` | public |
| POST | `/api/auth/login` (rate-limited: 10 per minute per IP) | public |
| GET | `/api/auth/me` | admin |
| GET/POST | `/api/admin/posts` | admin |
| GET/PUT/DELETE | `/api/admin/posts/{id}` | admin |
| POST | `/api/admin/uploads` (JPG/PNG/WebP/GIF, 5 MB max) | admin |
| GET | `/api/therapists`, `/api/therapists/{slug}`, `/api/therapists/slugs` | public |
| GET | `/api/therapists/{slug}/availability?from=&days=` | public |
| POST | `/api/account/register`, `/api/account/login` (rate-limited with admin login) | public |
| GET | `/api/account/me` · PUT `/api/account/password` | client, therapist |
| PUT | `/api/account/profile` | client |
| POST | `/api/appointments` (rate-limited: 10 per 10 minutes per IP) | client |
| GET | `/api/client/appointments?from=&to=`, `/api/client/appointments/upcoming` | client |
| POST | `/api/client/appointments/{id}/cancel` | client |
| GET/POST | `/api/client/journal` · GET/PUT/DELETE `/api/client/journal/{id}` | client |
| GET | `/api/therapist/dashboard`, `/api/therapist/appointments?from=&to=` | therapist |
| PATCH | `/api/therapist/appointments/{id}/status` | therapist |
| GET | `/api/therapist/clients?q=`, `/api/therapist/clients/{id}` | therapist |
| POST | `/api/therapist/clients/{id}/notes` · DELETE `/api/therapist/notes/{id}` | therapist |
| GET | `/api/sessions/{appointmentId}` (time window and status) | client, therapist of that session |
| POST | `/api/sessions/{appointmentId}/join` (LiveKit room token) | client, therapist of that session |
| POST | `/api/livekit/webhook` | LiveKit (signed) |
| GET/POST | `/api/admin/therapists` | admin |
| GET/PUT/DELETE | `/api/admin/therapists/{id}` (delete is refused once a therapist has bookings; deactivate instead) | admin |
| GET | `/api/admin/appointments?scope=upcoming\|past&status=&therapistId=` | admin |
| PATCH | `/api/admin/appointments/{id}/status` | admin |

The OpenAPI document is served at `/openapi/v1.json` in development.

## Configuration

**Backend** (`appsettings.json`, environment variables, or `dotnet user-secrets`):

| Key | Purpose |
| --- | --- |
| `ConnectionStrings:Default` | SQLite connection string. To switch to SQL Server or PostgreSQL, change the EF provider and regenerate migrations. |
| `Jwt:Key` | **Required**, at least 32 characters. The development key must not be used in production. |
| `Admin:Username` / `Admin:Password` | Creates the first admin account when none exists |
| `Booking:TimeZone` | Clinic time zone (default `Asia/Tehran`); schedules and appointments use this local time |
| `Booking:MinLeadMinutes` / `Booking:MaxDaysAhead` | Earliest bookable slot (default 120 minutes ahead) and booking window (default 30 days) |
| `Video:ServerUrl` | LiveKit URL the browser connects to (`wss://…` in production) |
| `Video:ApiKey` / `Video:ApiSecret` | LiveKit API key and secret; must match the LiveKit server (or LiveKit Cloud project) |
| `Video:JoinEarlyMinutes` / `Video:LateGraceMinutes` / `Video:ShowButtonMinutes` | Session window (defaults 10, 30 and 60 minutes) |
| `DemoAccounts:*` | Development only: demo therapist and client logins. Leave unset in production. |

Rate limits are per visitor IP. The Next.js server forwards it in `X-Forwarded-For`, which the API trusts only from loopback. If the two run on different hosts, add the frontend's address to `ForwardedHeadersOptions.KnownProxies` in `Program.cs`.

For production, set the secrets through environment variables, for example `Jwt__Key` and `Admin__Password`.

**Frontend** (`frontend/.env.local`, see `.env.example`):

| Key | Purpose |
| --- | --- |
| `API_URL` | URL of the .NET API, used server-side only |

## Database migrations

```bash
cd backend
dotnet tool restore
dotnet dotnet-ef migrations add <Name> --project Continum.Api -o Data/Migrations
```

Migrations are applied automatically on startup.

## Next steps

- AI for sessions: a LiveKit agent for live transcription and summaries, or Egress recordings for later analysis (with consent and encrypted storage)
- Persian speakers outside Iran: international phone numbers, per-user time zones, and currencies other than Toman
- SMS: verify mobile numbers at sign-up (OTP), password reset, booking confirmations and reminders
- Online payment for sessions
- Blog categories, scheduled publishing, sitemap/RSS
