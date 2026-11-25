// Continum recorder: joins a session's LiveKit room as a hidden participant when the API asks,
// records each speaker's audio separately (16 kHz mono WAV, in chunks) and uploads the chunks
// to the API, which transcribes them with Whisper after the call.
//
// Environment:
//   PORT              HTTP port for the API to call (default 8090)
//   RECORDER_KEY      shared secret with the API (required)
//   API_URL           Continum API base URL (default http://localhost:5080)
//   RECORDINGS_DIR    scratch folder for chunks before upload (default ./recordings)
//   CHUNK_SECONDS     maximum chunk length (default 600)
//   EMPTY_GRACE_SECONDS  leave the room after it has been empty this long (default 60)

import { createServer } from "node:http";
import { openAsBlob } from "node:fs";
import { mkdir, open, rm } from "node:fs/promises";
import { join } from "node:path";
import { timingSafeEqual } from "node:crypto";
import { AudioStream, dispose, Room, RoomEvent, TrackKind } from "@livekit/rtc-node";

const PORT = Number(process.env.PORT ?? 8090);
const RECORDER_KEY = process.env.RECORDER_KEY ?? "";
const API_URL = (process.env.API_URL ?? "http://localhost:5080").replace(/\/$/, "");
const RECORDINGS_DIR = process.env.RECORDINGS_DIR ?? "recordings";
const CHUNK_SECONDS = Number(process.env.CHUNK_SECONDS ?? 600);
const EMPTY_GRACE_MS = Number(process.env.EMPTY_GRACE_SECONDS ?? 60) * 1000;

const SAMPLE_RATE = 16000; // Whisper's native rate; mono
const MAX_GAP_SAMPLES = SAMPLE_RATE / 2; // gaps longer than 0.5 s are filled with silence

if (!RECORDER_KEY) {
  console.error("RECORDER_KEY is required.");
  process.exit(1);
}

const log = (...args) => console.log(new Date().toISOString(), ...args);

/** Role from a participant identity ("client-1", "therapist-3"); other participants are not recorded. */
const roleOf = (identity) =>
  identity.startsWith("therapist-") ? "therapist" : identity.startsWith("client-") ? "client" : null;

// ---------- Uploads ----------

async function apiPost(path, init, attempts = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${API_URL}${path}`, {
        ...init,
        headers: { ...(init.headers ?? {}), "X-Recorder-Key": RECORDER_KEY },
      });
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) return res;
      throw new Error(`HTTP ${res.status}`);
    } catch (error) {
      if (i >= attempts) throw error;
      await new Promise((r) => setTimeout(r, 2000 * i));
    }
  }
}

async function uploadChunk(appointmentId, chunk) {
  const form = new FormData();
  form.set("appointmentId", String(appointmentId));
  form.set("role", chunk.role);
  form.set("startedAtMs", String(chunk.startedAtMs));
  form.set("durationSeconds", String(chunk.samples / SAMPLE_RATE));
  form.set("file", await openAsBlob(chunk.path, { type: "audio/wav" }), "audio.wav");
  const res = await apiPost("/api/internal/recordings", { method: "POST", body: form });
  if (!res.ok) throw new Error(`upload rejected: HTTP ${res.status}`);
  await rm(chunk.path, { force: true });
  log(`uploaded ${chunk.role} chunk for appointment ${appointmentId} (${(chunk.samples / SAMPLE_RATE).toFixed(0)}s)`);
}

// ---------- WAV chunk writer ----------

/**
 * Writes one speaker's audio into WAV chunks whose timeline follows the wall clock:
 * when frames stop (mute, network gap) the gap is filled with silence, so segment
 * times from Whisper map back to real time as startedAt + offset.
 */
class SpeakerWriter {
  constructor(session, role) {
    this.session = session;
    this.role = role;
    this.file = null; // { handle, path, startedAtMs, samples }
    this.buffer = [];
    this.bufferedSamples = 0;
    this.queue = Promise.resolve();
  }

  /** Serializes all file work for this speaker. */
  enqueue(task) {
    this.queue = this.queue.then(task).catch((e) => log(`writer error (${this.role}):`, e.message));
    return this.queue;
  }

  push(frame) {
    const now = Date.now();
    this.enqueue(async () => {
      if (!this.file) await this.openChunk(now - (frame.samplesPerChannel / SAMPLE_RATE) * 1000);
      const written = this.file.samples + this.bufferedSamples;
      const expected = Math.round(((now - this.file.startedAtMs) / 1000) * SAMPLE_RATE) - frame.samplesPerChannel;
      if (expected - written > MAX_GAP_SAMPLES) this.append(new Int16Array(expected - written));
      this.append(frame.data);
      if (this.bufferedSamples >= SAMPLE_RATE) await this.flush();
      if (this.file.samples >= CHUNK_SECONDS * SAMPLE_RATE) await this.closeChunk();
    });
  }

  append(samples) {
    this.buffer.push(samples);
    this.bufferedSamples += samples.length;
  }

  async openChunk(startedAtMs) {
    const dir = join(RECORDINGS_DIR, String(this.session.appointmentId));
    await mkdir(dir, { recursive: true });
    const path = join(dir, `${this.role}-${Math.round(startedAtMs)}.wav`);
    const handle = await open(path, "w");
    await handle.write(Buffer.alloc(44), 0, 44, 0); // header written on close
    this.file = { handle, path, startedAtMs: Math.round(startedAtMs), samples: 0 };
  }

  async flush() {
    if (!this.file || this.bufferedSamples === 0) return;
    const data = Buffer.concat(this.buffer.map((s) => Buffer.from(s.buffer, s.byteOffset, s.byteLength)));
    await this.file.handle.write(data, 0, data.length, 44 + this.file.samples * 2);
    this.file.samples += this.bufferedSamples;
    this.buffer = [];
    this.bufferedSamples = 0;
  }

  async closeChunk() {
    if (!this.file) return;
    await this.flush();
    const { handle, path, startedAtMs, samples } = this.file;
    this.file = null;
    await handle.write(wavHeader(samples), 0, 44, 0);
    await handle.close();
    if (samples < SAMPLE_RATE) {
      await rm(path, { force: true }); // under a second: nothing worth transcribing
      return;
    }
    const chunk = { role: this.role, path, startedAtMs, samples };
    this.session.uploads.push(
      uploadChunk(this.session.appointmentId, chunk).catch((e) => log(`upload failed (${path}):`, e.message)),
    );
  }

  close() {
    return this.enqueue(() => this.closeChunk());
  }
}

function wavHeader(samples) {
  const dataBytes = samples * 2;
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + dataBytes, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); // PCM header size
  h.writeUInt16LE(1, 20); // PCM
  h.writeUInt16LE(1, 22); // mono
  h.writeUInt32LE(SAMPLE_RATE, 24);
  h.writeUInt32LE(SAMPLE_RATE * 2, 28); // byte rate
  h.writeUInt16LE(2, 32); // block align
  h.writeUInt16LE(16, 34); // bits per sample
  h.write("data", 36);
  h.writeUInt32LE(dataBytes, 40);
  return h;
}

// ---------- Sessions ----------

/** @type {Map<string, Session>} */
const sessions = new Map();

class Session {
  constructor({ appointmentId, room, url, token }) {
    this.appointmentId = appointmentId;
    this.roomName = room;
    this.url = url;
    this.token = token;
    this.room = new Room();
    this.writers = new Map(); // identity -> SpeakerWriter (kept across rejoins)
    this.uploads = [];
    this.emptySince = null;
    this.stopping = false;
  }

  async start() {
    this.room
      .on(RoomEvent.TrackSubscribed, (track, _pub, participant) => {
        const role = roleOf(participant.identity);
        if (track.kind !== TrackKind.KIND_AUDIO || !role) return;
        log(`recording ${participant.identity} in ${this.roomName}`);
        void this.consume(track, participant.identity, role);
      })
      .on(RoomEvent.ParticipantDisconnected, (participant) => {
        this.writers.get(participant.identity)?.close();
        this.checkEmpty();
      })
      .on(RoomEvent.ParticipantConnected, () => this.checkEmpty())
      .on(RoomEvent.Disconnected, () => void this.stop("room closed"));

    await this.room.connect(this.url, this.token, { autoSubscribe: true, dynacast: false });
    log(`joined ${this.roomName} (appointment ${this.appointmentId})`);
    this.checkEmpty();
    this.timer = setInterval(() => this.checkEmpty(), 5000);
  }

  async consume(track, identity, role) {
    let writer = this.writers.get(identity);
    if (!writer) {
      writer = new SpeakerWriter(this, role);
      this.writers.set(identity, writer);
    }
    const stream = new AudioStream(track, { sampleRate: SAMPLE_RATE, numChannels: 1 });
    try {
      for await (const frame of stream) {
        if (this.stopping) break;
        writer.push(frame);
      }
    } catch (error) {
      log(`audio stream ended with error (${identity}):`, error.message);
    }
    await writer.close();
  }

  /** Leave once nobody has been in the room for the grace period (people may reconnect). */
  checkEmpty() {
    if (this.stopping) return;
    const people = [...this.room.remoteParticipants.values()].filter((p) => roleOf(p.identity));
    if (people.length > 0) {
      this.emptySince = null;
    } else {
      this.emptySince ??= Date.now();
      if (Date.now() - this.emptySince >= EMPTY_GRACE_MS) void this.stop("room empty");
    }
  }

  async stop(reason) {
    if (this.stopping) return;
    this.stopping = true;
    clearInterval(this.timer);
    log(`leaving ${this.roomName}: ${reason}`);
    await Promise.all([...this.writers.values()].map((w) => w.close()));
    await this.room.disconnect().catch(() => {});
    await Promise.all(this.uploads);
    try {
      await apiPost(`/api/internal/recordings/${this.appointmentId}/complete`, { method: "POST" });
      log(`appointment ${this.appointmentId}: recording complete`);
    } catch (error) {
      log(`could not report completion for appointment ${this.appointmentId}:`, error.message);
    }
    sessions.delete(this.roomName);
  }
}

// ---------- HTTP ----------

function authorized(req) {
  const given = Buffer.from(String(req.headers["x-recorder-key"] ?? ""));
  const expected = Buffer.from(RECORDER_KEY);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function readJson(req) {
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 64 * 1024) throw new Error("body too large");
  }
  return JSON.parse(body);
}

const server = createServer(async (req, res) => {
  const reply = (status, data) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };

  if (req.method === "GET" && req.url === "/health") return reply(200, { status: "ok", sessions: sessions.size });
  if (req.method !== "POST" || req.url !== "/record") return reply(404, { error: "not found" });
  if (!authorized(req)) return reply(401, { error: "unauthorized" });

  let body;
  try {
    body = await readJson(req);
  } catch {
    return reply(400, { error: "invalid JSON" });
  }
  const { appointmentId, room, url, token } = body ?? {};
  if (!Number.isInteger(appointmentId) || typeof room !== "string" || typeof url !== "string" || typeof token !== "string") {
    return reply(400, { error: "appointmentId, room, url and token are required" });
  }

  if (sessions.has(room)) return reply(200, { status: "already recording" });

  const session = new Session({ appointmentId, room, url, token });
  sessions.set(room, session);
  try {
    await session.start();
    return reply(202, { status: "recording" });
  } catch (error) {
    sessions.delete(room);
    log(`could not join ${room}:`, error.message);
    return reply(502, { error: "could not join the room" });
  }
});

server.listen(PORT, () => log(`recorder listening on :${PORT}, uploading to ${API_URL}`));

async function shutdown(signal) {
  log(`${signal}: finishing ${sessions.size} recording(s)`);
  server.close();
  await Promise.all([...sessions.values()].map((s) => s.stop("shutting down")));
  await dispose();
  process.exit(0);
}
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
