# Deploying Continum on a VPS

This sets up the site, API and video server on one Linux server with HTTPS, then walks through a real two-device video call.

**What you need**

- A VPS with Ubuntu 24.04 (or Debian 12) and a public IPv4 address.
  - Without transcripts: at least 2 vCPU and 4 GB RAM.
  - With transcripts on Whisper `large-v3`: 8 vCPU and 16 GB RAM or more (or a GPU server). On a small VPS, keep transcripts off or use a smaller model.
- A domain you control, with **two DNS `A` records pointing to the VPS IP**:
  - `continum.example.com` for the website
  - `livekit.continum.example.com` for the video signalling

  Replace these with your own names everywhere below. HTTPS certificates are issued automatically once DNS points at the server.

---

## 1. Prepare the server

SSH in as root (or a sudo user), update, and install Docker:

```bash
apt update && apt upgrade -y
```

```bash
curl -fsSL https://get.docker.com | sh
```

Open only the ports that must face the internet:

| Port | Why |
| --- | --- |
| 22/tcp | SSH |
| 80/tcp, 443/tcp | HTTPS (Caddy) and certificate issuance |
| 7881/tcp | Video media over TCP, for networks that block UDP |
| 50000–50100/udp | Video media (WebRTC) |

```bash
ufw allow 22/tcp && ufw allow 80/tcp && ufw allow 443/tcp && ufw allow 7881/tcp && ufw allow 50000:50100/udp && ufw --force enable
```

Some providers (Hetzner, AWS, Oracle and others) also have a **firewall or security group in their dashboard**. Open the same ports there, or video will connect but show no picture.

## 2. Copy the project to the server

The repository has no remote yet. The simplest way is an archive of the current commit. On your computer, from the project folder:

```bash
git archive -o continum.tar.gz HEAD
```

```bash
scp continum.tar.gz root@YOUR_SERVER_IP:/opt/
```

On the server:

```bash
mkdir -p /opt/continum && tar -xzf /opt/continum.tar.gz -C /opt/continum && cd /opt/continum
```

(Alternatively push the repository to a private GitHub/GitLab repo and `git clone` it on the server. That makes later updates a `git pull`.)

## 3. Configure `.env`

```bash
cp .env.example .env && nano .env
```

Generate each secret with `openssl rand -base64 48` and fill in:

```ini
JWT_KEY=<random>
ADMIN_PASSWORD=<strong password>
LIVEKIT_API_SECRET=<random>

SITE_DOMAIN=continum.example.com
LIVEKIT_DOMAIN=livekit.continum.example.com
LIVEKIT_PUBLIC_URL=wss://livekit.continum.example.com
LIVEKIT_NODE_IP=<the VPS public IPv4>

COOKIE_SECURE=true
```

Transcripts: either turn them off for now (`COMPOSE_PROFILES=` empty and `TRANSCRIPTION_ENABLED=false`), or keep them on and set `RECORDER_KEY=<random>`.

For a first test it helps to have demo accounts and to be able to book a slot that starts right away:

```ini
SEED_SAMPLE_DATA=true
DEMO_PASSWORD=<a password for the demo therapist and client>
BOOKING_MIN_LEAD_MINUTES=0
```

Set `SEED_SAMPLE_DATA=false` and `BOOKING_MIN_LEAD_MINUTES=120` again before real users arrive. The sample data is only added to an empty database.

## 4. Start everything

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

The first build takes several minutes. Check that all services are up and the certificates were issued:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
```

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs caddy | grep -i "certificate obtained"
```

Open `https://continum.example.com`. The site should load with a valid padlock. The admin panel is at `/admin` (user `admin`, your `ADMIN_PASSWORD`).

Tip: save typing with an alias:

```bash
echo "alias dc='docker compose -f /opt/continum/docker-compose.yml -f /opt/continum/docker-compose.prod.yml --project-directory /opt/continum'" >> ~/.bashrc && source ~/.bashrc
```

## 5. Test a video call

You need **two devices on different networks**, for example a laptop on Wi-Fi and a phone on mobile data. Same-network tests can hide firewall problems.

1. **Give the therapist working hours that include now.** Sign in to `/admin`, go to درمانگران, edit دکتر سارا محمدی, and add today's weekday with hours covering the current time (in `CLINIC_TIME_ZONE`). Save.
2. **Book as the client.** On the phone, open the site, sign in as the client (`09120000002`, your `DEMO_PASSWORD`), open Sara's profile and book the nearest slot. Choose an online session.
3. **Confirm as the therapist.** On the laptop, sign in as the therapist (`09120000001`). In the dashboard, under درخواست‌های جدید, press تأیید.
4. **Join.** The room opens 10 minutes before the slot. Both devices see «ورود به جلسه» in their panel. Open it, allow camera and microphone, and join. Each side should see and hear the other.

If you kept transcripts on and the client agreed (the checkbox at sign-up, or in account settings), the transcript appears on the session in the therapist's client file a few minutes after both leave.

### If something doesn't work

| Symptom | Check |
| --- | --- |
| Camera button does nothing / permission never asked | The page must be HTTPS. Use the domain, not the IP. |
| Stuck on «در حال اتصال…» | `LIVEKIT_PUBLIC_URL` must be `wss://` + `LIVEKIT_DOMAIN`, and that DNS record must point to the server. Check `dc logs livekit`. |
| Connected but no video/audio from the other side | UDP 50000–50100 and TCP 7881 must be open in **ufw and the provider's firewall**, and `LIVEKIT_NODE_IP` must be the public IP. |
| Works on Wi-Fi, fails on some corporate/mobile networks | Those networks block UDP and unusual ports. A TURN server on port 443 is the fix; LiveKit has one built in (needs its own domain and certificate). |
| No transcript | `dc logs recorder` (did it join?) and `dc logs api` (transcription errors). The first transcription downloads the Whisper model, which can take a long time. |

Logs for any service: `dc logs -f <service>` (web, api, livekit, recorder, whisper, caddy).

## 6. Updating

Copy the new code (new archive or `git pull`), then rebuild:

```bash
dc up -d --build
```

Database migrations run automatically when the API starts.

## 7. Backups

The important data lives in Docker volumes: `continum_api-data` (database) and `continum_uploads` (images). A simple nightly backup:

```bash
docker run --rm -v continum_api-data:/data -v /opt/backups:/backup alpine tar czf /backup/api-data-$(date +%F).tgz -C /data .
```

Copy the backups off the server as well.
