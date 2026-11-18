# کانتینوم (Continum)

Continum is a Persian-language (RTL) website for an AI assistant for therapists. It currently has a **blog**, **therapist cards with online booking**, and an **admin panel** for both.

| Part | Stack | Folder |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Vazirmatn font | `frontend/` |
| Backend | ASP.NET Core 10 Web API, EF Core 10 (SQLite), JWT auth | `backend/Continum.Api/` |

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
- Bookings are created as **pending** and confirmed by an admin. A unique index prevents two active bookings in the same slot, even under a race.
- Persian or Latin digits and `+98` numbers are normalized to `09xxxxxxxxx`.

**Admin panel** (`/admin`)
- Login with a JWT kept in an httpOnly cookie; the browser never sees the token
- Post table: filter (all / published / draft), search, publish/unpublish, delete
- Editor: Markdown toolbar, live preview, cover image and inline image upload, tags, custom slug (Persian slugs supported), excerpt (generated if left empty), author
- Therapists: profile, specialties, fee, session length, online/in-person, card color with live card preview, weekly schedule editor, active toggle and display order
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
| POST | `/api/appointments` (rate-limited: 10 per 10 minutes per IP) | public |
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

- SMS confirmation/reminders for bookings (e.g. via an Iranian SMS gateway)
- Online payment for sessions
- Client accounts and therapist logins
- Blog categories, scheduled publishing, sitemap/RSS
