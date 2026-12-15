# کانتینوم (Continum)

Continum is a Persian-language (RTL) social network for therapists. Therapists **post, comment and follow each other** in a feed; clients sign in, read the posts and **book the therapist they choose**. It also has **client and therapist panels** with **video sessions** and transcripts, a **blog** and an **admin panel**.

| Part | Stack | Folder |
| --- | --- | --- |
| Frontend | Next.js 16 (App Router, Cache Components), React 19, Tailwind CSS 4, Vazirmatn font | `frontend/` |
| Backend | ASP.NET Core 10 Web API, EF Core 10 (SQLite), JWT auth | `backend/Continum.Api/` |
| Video | LiveKit (open-source WebRTC media server; self-hosted or LiveKit Cloud), `livekit-client` + `@livekit/components-react` | `livekit.dev.yaml` |

## Running locally

Start the API first. It listens on `http://localhost:5080`, creates `continum.db`, and seeds an admin account, sample therapists, a sample feed and 3 blog posts:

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

- Feed: <http://localhost:3000/feed> (needs a sign-in; see the demo accounts below)
- Blog: <http://localhost:3000/blog>
- Admin: <http://localhost:3000/admin>. In development, sign in as `admin` with the password in `backend/Continum.Api/appsettings.Development.json`.
- Video sessions need a LiveKit server. Download `livekit-server` for your OS from [LiveKit's releases](https://github.com/livekit/livekit/releases) into `tools/livekit/` (git-ignored), then run it from the repo root:

  ```bash
  tools/livekit/livekit-server.exe --config livekit.dev.yaml
  ```

  The config listens on `127.0.0.1` only. To join a call from another device or a sandboxed browser, add this machine's LAN address to `bind_addresses` and set `rtc.node_ip` to it.
- Session transcripts need two more processes in development: a Whisper server and the recorder (port 8091, because 8090 is often taken on Windows):

  ```bash
  docker run -d --name continum-whisper -p 8000:8000 -v whisper-models:/root/.cache/huggingface fedirz/faster-whisper-server:latest-cpu
  ```

  ```bash
  cd recorder && npm install && PORT=8091 RECORDER_KEY=dev-only-recorder-key-change-me npm start
  ```

  Development uses the small Whisper model for speed. Use `large-v3` for real Persian sessions.
- Client and therapist panels: <http://localhost:3000/login>. In development, demo accounts are created from the `DemoAccounts` section of the same file: the therapist login belongs to the first sample therapist, and the demo client has sample sessions, journal entries and a therapist note.

## Running with Docker

`docker-compose.yml` runs the whole stack: **web** (Next.js, standalone build), **api** (.NET) and **livekit** (video).

```bash
cp .env.example .env
# Fill in JWT_KEY, ADMIN_PASSWORD and LIVEKIT_API_SECRET (32+ characters each; e.g. openssl rand -base64 48)
docker compose up -d --build
```

Open <http://localhost:3000> (or `WEB_PORT`). To try the app with sample posts, therapists and the demo logins, set `SEED_SAMPLE_DATA=true` and a `DEMO_PASSWORD` before the first start.

- **Only the website and LiveKit are published.** The API has no published port: the browser talks to Next.js, which calls `http://api:8080` inside the Docker network. Uploaded images reach the browser through the site's `/uploads` path.
- **Data** lives in two volumes: `api-data` (the SQLite database) and `uploads` (images). `docker compose down` keeps them; `docker compose down -v` deletes them.
- **Video:** browsers connect to LiveKit at `LIVEKIT_PUBLIC_URL` and send media to `LIVEKIT_NODE_IP` on TCP 7881 and UDP 50000–50100. `127.0.0.1` only works for a browser on the Docker host; use the host's LAN or public IP for anyone else. LiveKit reports joins and leaves to the API over the internal network.
- **Rate limits** stay per visitor: the API trusts `X-Forwarded-For` from the compose network (`172.28.0.0/16`).
- **Transcripts:** `COMPOSE_PROFILES=transcription` also starts `recorder` and `whisper` (set `TRANSCRIPTION_ENABLED=true` and a `RECORDER_KEY`). The Whisper model downloads on first use into the `whisper-models` volume, and audio waits in the `recordings` volume until transcribed. `large-v3` on a CPU is slow, so use a GPU image (`WHISPER_IMAGE`) for many or long sessions.
- **Cookies** are HTTPS-only. `http://localhost` is fine. From another device over plain http, set `COOKIE_SECURE=false`, and only on a trusted network.

On a Linux server, LiveKit works best with host networking: in `docker-compose.yml` give the `livekit` service `network_mode: host`, remove its `ports` and `networks`, and change the webhook URL to the API's address on the host. Docker Desktop (Windows/macOS) forwards UDP through a proxy, which is fine for a browser on the same machine but can break calls from other networks.

**Deploying on a VPS:** see [deploy/README.md](deploy/README.md). `docker-compose.prod.yml` adds Caddy for automatic HTTPS and runs LiveKit with host networking.

For production, put a reverse proxy with TLS (Caddy, nginx, Traefik) in front of `web` (port 3000) and of LiveKit's signalling port 7880 as `wss://`, then set `LIVEKIT_PUBLIC_URL` to that `wss://` address.

## Features

**Feed** (`/feed`, signed-in members only)
- The first page after sign-in for both therapists and clients, with two tabs: all therapists, and the ones you follow
- Therapists publish text posts (up to 4 images) and comment; clients and therapists like posts. `#hashtags` (Persian included) link to a topic page
- `/feed/[id]`: one post with its comments. Authors delete their own posts and comments
- Each post leads to its author's profile, and clients also get a booking button on it

**Following** (`/network`)
- Therapists and clients follow therapists, from a post, a profile or the suggestions
- Clients are never named to anyone in the feed: a therapist sees which colleagues follow them, but only a count of client followers

**Public blog**
- Post list with search, tag filters and pagination; Jalali dates and Persian digits
- Post page rendered from Markdown (raw HTML is not rendered, so stored content can't inject scripts)
- Posts are cached on the Next.js server (`"use cache"`, tag `posts`). Publishing or editing in the admin panel refreshes them immediately with `updateTag`.

**Therapists and booking**
- Landing page for visitors: what the network is for therapists and for clients, and a horizontal, snap-scrolling row of therapist cards (one accent color per therapist). Signed-in members go to the feed instead
- `/therapists`: grid of all active therapists
- `/therapists/[slug]`: public profile with post and follower counts, a follow button, the therapist's posts (members only), the about tab (bio, therapy approaches, session languages, education, licence, weekly hours) and a booking widget (pick day → time → session type → name and mobile)
- Slots come from each therapist's weekly schedule and session length, in Tehran time. Booked, past and too-soon slots (2-hour lead) aren't offered.
- Booking requires a client account. Bookings are created as **pending** and confirmed by the therapist or an admin. A unique index prevents two active bookings in the same slot, even under a race.
- Persian or Latin digits and `+98` numbers are normalized to `09xxxxxxxxx`.

**Accounts** (`/login`, `/register`)
- Clients sign up with name, mobile number and password.
- Therapists apply at `/register/therapist` with their name, title, licence number, mobile number and password. They can sign in right away, read the feed and fill in their profile, but stay hidden and can't post, comment or take bookings until the admin approves them. A declined applicant sees the reason and can correct and resend the application; a waiting one is locked, so the admin approves exactly what they checked.
- The admin can also add therapists, with or without a login, in the therapist editor. Those are approved from the start.
- Mobile numbers aren't verified by SMS, and no message is sent about a decision: applicants see it when they sign in.
- One sign-in page with a client/therapist switch. Sessions are JWTs in an httpOnly cookie (`continum_user`), separate from the admin cookie.
- `proxy.ts` opens the feed after sign-in and keeps each role in its own panel. The API checks the role on every call, and a therapist's token stops working as soon as the admin changes or removes their login phone.

**Client panel** (`/panel/client`)
- Home: next session, upcoming bookings, recent journal entries and a mood chart
- Session calendar: Jalali month view, sessions of the selected day, cancel upcoming bookings
- Private journal: entries with an optional mood (1–5) and title, search, writing prompts. Only the client can read them.

**Therapist panel** (`/panel/therapist`)
- Dashboard: today's sessions, requests waiting for confirmation (confirm/cancel), the next sessions and counters
- Session calendar: Jalali month view with confirm/cancel per session
- My profile: therapists edit their own photo, card color, bios, specialties, approaches, languages, education, fee, session types and length, and weekly hours. Name, title, licence, address, visibility and login stay with the admin.
- Clients: everyone who has booked with them, with held sessions and next/last session; a client file with the session history and private notes the client never sees

**Video sessions** (`/session/[id]`)
- Online, confirmed sessions get a «ورود به جلسه» button in both panels from 60 minutes before the start. The room opens 10 minutes before and stays open until 30 minutes after the scheduled end.
- Waiting room: camera preview, microphone/camera toggles, a countdown until the room opens, clear messages when devices are missing or blocked
- Call: the other person's video in large, your own preview in a corner, who is speaking, mute/camera/leave controls, time left, reconnect messages, and rejoin after an accidental disconnect
- The API gives a room token only to the booked client and the session's therapist, and only inside the time window. Rooms are named `appointment-{id}` and participants `client-{id}` / `therapist-{id}`.
- LiveKit webhooks (`/api/livekit/webhook`, verified with the API secret) record when each side joined and left. The therapist sees when the client joined.
- Nothing is recorded. Recording and AI analysis can be added later with LiveKit Egress or a LiveKit agent that joins the room; get explicit consent from both sides first.

**Session transcripts** (therapist only)
- Clients agree once, with a checkbox at sign-up, and can change it any time in account settings. Only sessions of clients who agreed are recorded, and both sides see a «تهیه متن جلسه» notice in the waiting room and during the call.
- When a consenting client enters the room, the API asks the **recorder** service (`recorder/`, Node + LiveKit SDK) to join as a hidden participant. It saves each speaker's audio separately (16 kHz mono WAV, up to 10-minute chunks) and uploads each chunk to the API. It leaves after the room has been empty for a minute.
- A background worker in the API sends each chunk to a **self-hosted Whisper** server (any OpenAI-compatible `/audio/transcriptions` endpoint) and merges both speakers into one timed dialogue. Audio files are deleted once transcribed (`Transcription:KeepAudio` keeps them). Failed chunks are retried after 1, 2, 4, 8 and 16 minutes.
- The therapist opens the transcript from the session in the client's file. It shows a chat-style dialogue with timestamps and a plain-text download.

**Shared:** account settings (clients can change their name; everyone can change their password).

**Admin panel** (`/admin`)
- Login with a JWT kept in an httpOnly cookie; the browser never sees the token
- Feed moderation: every post with its comments, and delete for both
- Blog post table: filter (all / published / draft), search, publish/unpublish, delete
- Editor: Markdown toolbar, live preview, cover image and inline image upload, tags, custom slug (Persian slugs supported), excerpt (generated if left empty), author
- Therapist applications: approve, or decline with a reason; the sidebar shows how many are waiting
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
| GET | `/api/therapists/{slug}/social` (post and follow counts) | public |
| GET | `/api/feed?following=&therapist=&tag=&before=&take=`, `/api/feed/{id}`, `/api/feed/sidebar` | client, therapist |
| POST | `/api/feed` · DELETE `/api/feed/{id}` (own posts) | therapist |
| PUT/DELETE | `/api/feed/{id}/like` | client, therapist |
| POST | `/api/feed/{id}/comments` · DELETE `/api/feed/comments/{id}` (own comments) | therapist |
| GET | `/api/follows` · PUT/DELETE `/api/follows/{therapistId}` | client, therapist |
| GET | `/api/admin/feed?page=` · DELETE `/api/admin/feed/{id}`, `/api/admin/feed/comments/{id}` | admin |
| POST | `/api/account/register`, `/api/account/register-therapist`, `/api/account/login` (rate-limited with admin login) | public |
| PUT | `/api/account/application` (resend a declined application) | therapist |
| GET | `/api/account/me` · PUT `/api/account/password` | client, therapist |
| PUT | `/api/account/profile` | client |
| POST | `/api/appointments` (rate-limited: 10 per 10 minutes per IP) | client |
| GET | `/api/client/appointments?from=&to=`, `/api/client/appointments/upcoming` | client |
| POST | `/api/client/appointments/{id}/cancel` | client |
| GET/POST | `/api/client/journal` · GET/PUT/DELETE `/api/client/journal/{id}` | client |
| GET | `/api/therapist/dashboard`, `/api/therapist/appointments?from=&to=` | therapist |
| PATCH | `/api/therapist/appointments/{id}/status` | therapist |
| GET/PUT | `/api/therapist/profile` · POST `/api/therapist/profile/photo` | therapist |
| GET | `/api/therapist/clients?q=`, `/api/therapist/clients/{id}` | therapist |
| POST | `/api/therapist/clients/{id}/notes` · DELETE `/api/therapist/notes/{id}` | therapist |
| GET | `/api/sessions/{appointmentId}` (time window and status) | client, therapist of that session |
| POST | `/api/sessions/{appointmentId}/join` (LiveKit room token) | client, therapist of that session |
| POST | `/api/livekit/webhook` | LiveKit (signed) |
| PUT | `/api/account/consent` | client |
| GET | `/api/therapist/appointments/{id}/transcript` | therapist of that session |
| POST | `/api/internal/recordings`, `/api/internal/recordings/{appointmentId}/complete` | recorder (`X-Recorder-Key`) |
| GET/POST | `/api/admin/therapists` | admin |
| GET/PUT/DELETE | `/api/admin/therapists/{id}` (delete is refused once a therapist has bookings; deactivate instead) | admin |
| POST | `/api/admin/therapists/{id}/approve`, `/api/admin/therapists/{id}/reject` (with a reason) | admin |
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
| `Seed:SampleData` | Seed sample blog posts, therapists, feed posts and demo accounts (default: on in Development only) |
| `ForwardedHeaders:KnownNetworks` | CIDR networks whose `X-Forwarded-For` is trusted (the frontend's network when it isn't on the same machine) |
| `Video:JoinEarlyMinutes` / `Video:LateGraceMinutes` / `Video:ShowButtonMinutes` | Session window (defaults 10, 30 and 60 minutes) |
| `Transcription:Enabled` | Record and transcribe sessions of consenting clients |
| `Transcription:BaseUrl` / `Model` / `Language` / `ApiKey` | Whisper server (OpenAI-compatible), model (default `Systran/faster-whisper-large-v3`), language (`fa`), optional key |
| `Transcription:RecorderUrl` / `RecorderKey` / `RecorderLiveKitUrl` | Where the recorder listens, the shared secret, and the LiveKit URL as the recorder sees it |
| `Transcription:StoragePath` / `KeepAudio` | Folder for audio chunks until transcribed; keep audio afterwards (default off) |
| `DemoAccounts:*` | Development only: demo therapist and client logins. Leave unset in production. |

Rate limits are per visitor IP. The Next.js server forwards it in `X-Forwarded-For`, which the API trusts only from loopback, plus any networks in `ForwardedHeaders:KnownNetworks`.

For production, set the secrets through environment variables, for example `Jwt__Key` and `Admin__Password`.

**Frontend** (`frontend/.env.local`, see `.env.example`):

| Key | Purpose |
| --- | --- |
| `API_URL` | URL of the .NET API, used server-side only (also at build time for the `/uploads` rewrite) |
| `COOKIE_SECURE` | `false` allows session cookies over plain http (default: HTTPS-only in production) |

## Database migrations

```bash
cd backend
dotnet tool restore
dotnet dotnet-ef migrations add <Name> --project Continum.Api -o Data/Migrations
```

Migrations are applied automatically on startup.

## Next steps

- AI on top of transcripts: session summaries and themes for the therapist; encrypt transcripts at rest
- Persian speakers outside Iran: international phone numbers, per-user time zones, and currencies other than Toman
- SMS: verify mobile numbers at sign-up (OTP), password reset, booking confirmations and reminders
- Online payment for sessions
- Blog categories, scheduled publishing, sitemap/RSS
