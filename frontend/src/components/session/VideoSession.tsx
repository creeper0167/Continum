"use client";

import {
  isTrackReference,
  LiveKitRoom,
  RoomAudioRenderer,
  useConnectionState,
  useIsMuted,
  useIsSpeaking,
  useRoomContext,
  useTracks,
  useTrackToggle,
  VideoTrack,
  type TrackReferenceOrPlaceholder,
} from "@livekit/components-react";
import { ConnectionState, DisconnectReason, Track } from "livekit-client";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { joinVideoSession } from "@/app/panel/actions";
import { TherapistAvatar } from "@/components/therapists/TherapistAvatar";
import { faNumber, formatSlot } from "@/lib/format";
import type { VideoJoin, VideoSessionInfo } from "@/lib/types";

type Phase = "lobby" | "call" | "ended";

/** Counts down from a server-provided number of seconds, so the browser's clock doesn't matter. */
function useCountdown(initialSeconds: number) {
  const [left, setLeft] = useState(initialSeconds);
  useEffect(() => {
    const start = performance.now();
    const id = setInterval(() => setLeft(initialSeconds - Math.floor((performance.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [initialSeconds]);
  return left;
}

function clock(totalSeconds: number) {
  const s = Math.max(0, Math.abs(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return faNumber(h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`);
}

export function VideoSession({ info, homeHref }: { info: VideoSessionInfo; homeHref: string }) {
  const [phase, setPhase] = useState<Phase>("lobby");
  const [join, setJoin] = useState<VideoJoin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [pending, startTransition] = useTransition();
  const opensIn = useCountdown(info.opensInSeconds);
  const closesIn = useCountdown(info.closesInSeconds);

  const isTherapist = info.role === "therapist";
  const otherName = isTherapist ? info.clientName : info.therapistName;

  function enter() {
    setError(null);
    startTransition(async () => {
      const result = await joinVideoSession(info.appointmentId);
      if (result.join) {
        setJoin(result.join);
        setPhase("call");
      } else {
        setError(result.error ?? "ورود به جلسه ممکن نشد.");
      }
    });
  }

  if (phase === "call" && join) {
    return (
      <LiveKitRoom
        serverUrl={join.serverUrl}
        token={join.token}
        connect
        audio={micOn}
        video={camOn}
        options={{ adaptiveStream: true, dynacast: true }}
        onDisconnected={(reason) => {
          // Leaving on purpose isn't an error, even if a transient one was reported earlier.
          if (reason === DisconnectReason.CLIENT_INITIATED) setError(null);
          setPhase("ended");
        }}
        onError={() => setError("اتصال به سرور تماس تصویری برقرار نشد. لطفاً دوباره تلاش کنید.")}
        onMediaDeviceFailure={() => setError("دسترسی به دوربین یا میکروفون ممکن نشد؛ می‌توانید با دکمه‌های پایین دوباره امتحان کنید.")}
        className="fixed inset-0 z-50 bg-slate-950"
      >
        <CallStage
          otherName={join.otherName}
          selfName={join.displayName}
          endsInSeconds={info.endsInSeconds}
          transcribed={info.transcribed}
          error={error}
          onDismissError={() => setError(null)}
        />
        <RoomAudioRenderer />
      </LiveKitRoom>
    );
  }

  if (phase === "ended") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl bg-white p-8 text-center ring-1 ring-line">
        <span className="grid size-16 place-items-center rounded-full bg-brand-50 text-3xl">👋</span>
        <h1 className="text-xl font-extrabold">از جلسه خارج شدید</h1>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <p className="text-sm leading-7 text-muted">
          {closesIn > 0 ? "اگر ارتباط ناخواسته قطع شده، می‌توانید دوباره وارد شوید." : "زمان این جلسه به پایان رسیده است."}
        </p>
        <div className="flex gap-2">
          {closesIn > 0 && (
            <button
              onClick={() => {
                setError(null);
                setPhase("call");
              }}
              className="rounded-xl bg-sky-600 px-5 py-2.5 font-bold text-white hover:bg-sky-700"
            >
              ورود دوباره
            </button>
          )}
          <Link href={homeHref} className="rounded-xl px-5 py-2.5 font-bold ring-1 ring-line hover:ring-brand-300">
            بازگشت به پنل
          </Link>
        </div>
      </div>
    );
  }

  // ---- Lobby: device check and countdown ----
  const open = opensIn <= 0;
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-4">
        <DevicePreview camOn={camOn} micOn={micOn} />
        <div className="flex justify-center gap-3">
          <ToggleButton on={micOn} onClick={() => setMicOn((v) => !v)} onLabel="میکروفون روشن" offLabel="میکروفون خاموش" icon={micOn ? "🎙️" : "🔇"} />
          <ToggleButton on={camOn} onClick={() => setCamOn((v) => !v)} onLabel="دوربین روشن" offLabel="دوربین خاموش" icon={camOn ? "📷" : "🚫"} />
        </div>
      </div>

      <aside className="space-y-5 rounded-3xl bg-white p-6 ring-1 ring-line">
        <div className="flex items-center gap-3">
          <TherapistAvatar name={info.therapistName} photoUrl={info.therapistPhotoUrl} accent={info.therapistAccent} className="size-14 text-lg" />
          <div className="min-w-0">
            <p className="text-sm text-muted">جلسه {isTherapist ? "با مراجع" : "با درمانگر"}</p>
            <h1 className="truncate text-lg font-extrabold">{otherName}</h1>
          </div>
        </div>
        <div className="space-y-1 rounded-2xl bg-surface p-4 text-sm leading-7">
          <p className="font-bold">{formatSlot(info.startsAt)}</p>
          <p className="text-muted">{faNumber(info.durationMinutes)} دقیقه · تماس تصویری</p>
        </div>

        {info.blocked ? (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-800">{info.blocked}</p>
        ) : closesIn <= 0 ? (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm leading-7 text-amber-800">زمان این جلسه به پایان رسیده است.</p>
        ) : (
          <>
            {!open && (
              <div className="text-center">
                <p className="text-sm text-muted">اتاق جلسه تا این زمان باز می‌شود</p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums">{clock(opensIn)}</p>
              </div>
            )}
            {error && (
              <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <button
              onClick={enter}
              disabled={!open || pending}
              className="w-full rounded-2xl bg-sky-600 py-3.5 font-bold text-white shadow-lg shadow-sky-600/25 transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pending ? "در حال اتصال…" : open ? "ورود به جلسه" : "هنوز زمان ورود نرسیده"}
            </button>
            {info.transcribed ? (
              <p className="rounded-2xl bg-violet-50 px-4 py-3 text-xs leading-6 text-violet-800">
                <span className="font-bold">📝 این جلسه به متن تبدیل می‌شود.</span>{" "}
                {isTherapist
                  ? "مراجع با ضبط صدا برای تهیه متن موافقت کرده است. متن پس از پایان جلسه در پرونده مراجع نمایش داده می‌شود."
                  : "طبق موافقت شما، صدای جلسه برای تهیه متن ضبط می‌شود و فقط درمانگرتان متن را می‌بیند. از تنظیمات حساب می‌توانید آن را لغو کنید."}
              </p>
            ) : (
              <p className="text-center text-xs leading-6 text-muted">
                تصویر و صدای شما فقط برای طرف دیگر جلسه پخش می‌شود و ضبط نمی‌شود.
              </p>
            )}
          </>
        )}

        <Link href={homeHref} className="block text-center text-sm text-muted hover:text-ink">
          بازگشت به پنل
        </Link>
      </aside>
    </div>
  );
}

/** Local camera preview in the lobby, so people can check their camera and microphone before joining. */
function DevicePreview({ camOn, micOn }: { camOn: boolean; micOn: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<"idle" | "ok" | "denied" | "missing">("idle");

  useEffect(() => {
    if (!camOn && !micOn) return;
    let stream: MediaStream | null = null;
    let cancelled = false;
    if (!navigator.mediaDevices?.getUserMedia) {
      queueMicrotask(() => setStatus("missing"));
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: camOn, audio: micOn })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (videoRef.current) videoRef.current.srcObject = s;
        setStatus("ok");
      })
      .catch((e: DOMException) => {
        if (!cancelled) setStatus(e.name === "NotAllowedError" ? "denied" : "missing");
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camOn, micOn]);

  return (
    <div className="relative aspect-video overflow-hidden rounded-3xl bg-slate-900">
      {camOn && status === "ok" ? (
        <video ref={videoRef} autoPlay muted playsInline className="size-full -scale-x-100 object-cover" />
      ) : (
        <div className="grid size-full place-items-center p-6 text-center text-sm leading-7 text-slate-300">
          {!camOn
            ? "دوربین خاموش است"
            : status === "denied"
              ? "اجازه دسترسی به دوربین و میکروفون داده نشد. از تنظیمات مرورگر اجازه دهید، یا با دوربین خاموش وارد شوید."
              : status === "missing"
                ? "دوربین یا میکروفونی پیدا نشد. می‌توانید با دوربین خاموش وارد شوید."
                : "در حال آماده‌سازی دوربین…"}
        </div>
      )}
      <span className="absolute bottom-3 start-3 rounded-full bg-black/50 px-3 py-1 text-xs text-white">پیش‌نمایش شما</span>
    </div>
  );
}

function ToggleButton({ on, onClick, onLabel, offLabel, icon }: { on: boolean; onClick: () => void; onLabel: string; offLabel: string; icon: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold ring-1 transition ${
        on ? "bg-white ring-line hover:ring-brand-300" : "bg-red-50 text-red-700 ring-red-200"
      }`}
    >
      <span aria-hidden>{icon}</span>
      {on ? onLabel : offLabel}
    </button>
  );
}

// ---------- In the call ----------

function CallStage({
  otherName,
  selfName,
  endsInSeconds,
  transcribed,
  error,
  onDismissError,
}: {
  otherName: string;
  selfName: string;
  endsInSeconds: number;
  transcribed: boolean;
  error: string | null;
  onDismissError: () => void;
}) {
  const tracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }], { onlySubscribed: false });
  const local = tracks.find((t) => t.participant.isLocal);
  const remote = tracks.find((t) => !t.participant.isLocal);
  const state = useConnectionState();
  const endsIn = useCountdown(endsInSeconds);

  return (
    <div className="flex h-full flex-col text-white">
      <header className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-bold">جلسه با {otherName}</p>
          <p className="text-xs text-slate-400">
            {state === ConnectionState.Connected
              ? "متصل"
              : state === ConnectionState.Reconnecting || state === ConnectionState.SignalReconnecting
                ? "اتصال ضعیف است؛ در حال اتصال دوباره…"
                : "در حال اتصال…"}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {transcribed && (
            <span
              className="flex items-center gap-1.5 rounded-full bg-violet-500/25 px-3 py-1 text-xs text-violet-100"
              title="صدای این جلسه برای تهیه متن ضبط می‌شود"
            >
              <span className="size-2 animate-pulse rounded-full bg-red-400" />
              تهیه متن جلسه
            </span>
          )}
          <span
            className={`rounded-full px-3 py-1 text-sm tabular-nums ${endsIn > 0 ? "bg-white/10" : "bg-amber-500/20 text-amber-200"}`}
            title={endsIn > 0 ? "زمان باقی‌مانده تا پایان جلسه" : "زمان جلسه تمام شده است"}
          >
            {endsIn > 0 ? `${clock(endsIn)} باقی‌مانده` : `${clock(endsIn)} بیش از زمان`}
          </span>
        </div>
      </header>

      {error && (
        <button onClick={onDismissError} className="mx-4 mb-2 rounded-xl bg-red-500/20 px-4 py-2 text-start text-sm text-red-100 sm:mx-6">
          {error} <span className="text-red-200/70">(بستن)</span>
        </button>
      )}

      <main className="relative min-h-0 flex-1 px-4 sm:px-6">
        {remote ? (
          <Tile trackRef={remote} name={otherName} className="relative size-full" />
        ) : (
          <div className="grid size-full place-items-center rounded-3xl bg-slate-900 text-center">
            <div className="space-y-3">
              <div className="mx-auto size-12 animate-spin rounded-full border-4 border-slate-700 border-t-sky-400" />
              <p className="text-slate-300">در انتظار ورود {otherName}…</p>
            </div>
          </div>
        )}
        {local && (
          <Tile
            trackRef={local}
            name={`${selfName} (شما)`}
            mirror
            className="absolute bottom-4 end-8 aspect-video w-32 shadow-2xl ring-2 ring-white/20 sm:end-10 sm:w-56"
          />
        )}
      </main>

      <Controls />
    </div>
  );
}

function Tile({ trackRef, name, className, mirror = false }: { trackRef: TrackReferenceOrPlaceholder; name: string; className: string; mirror?: boolean }) {
  const cameraOff = useIsMuted(trackRef);
  const micOff = useIsMuted({ participant: trackRef.participant, source: Track.Source.Microphone });
  const speaking = useIsSpeaking(trackRef.participant);

  return (
    <div className={`overflow-hidden rounded-3xl bg-slate-900 transition ${speaking ? "ring-4 ring-sky-400/70" : ""} ${className}`}>
      {isTrackReference(trackRef) && !cameraOff ? (
        <VideoTrack trackRef={trackRef} className={`size-full object-contain ${mirror ? "-scale-x-100" : ""}`} />
      ) : (
        <div className="grid size-full place-items-center">
          <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-sky-400 to-violet-500 text-2xl font-black sm:size-24 sm:text-4xl">
            {name.charAt(0)}
          </span>
        </div>
      )}
      <span className="absolute bottom-2 start-2 flex max-w-[90%] items-center gap-1 truncate rounded-full bg-black/55 px-2.5 py-1 text-xs">
        {micOff && <span aria-label="میکروفون خاموش">🔇</span>}
        {name}
      </span>
    </div>
  );
}

function Controls() {
  const mic = useTrackToggle({ source: Track.Source.Microphone });
  const cam = useTrackToggle({ source: Track.Source.Camera });
  const [leaving, setLeaving] = useState(false);
  // Leaving fires LiveKitRoom's onDisconnected, which shows the "left the session" screen.
  const room = useRoomContext();

  const round = "grid size-14 place-items-center rounded-full text-xl transition disabled:opacity-50";
  return (
    <footer className="flex items-center justify-center gap-3 px-4 py-4 sm:gap-4">
      <button
        onClick={() => mic.toggle()}
        disabled={mic.pending}
        aria-pressed={mic.enabled}
        aria-label={mic.enabled ? "خاموش کردن میکروفون" : "روشن کردن میکروفون"}
        title={mic.enabled ? "خاموش کردن میکروفون" : "روشن کردن میکروفون"}
        className={`${round} ${mic.enabled ? "bg-white/15 hover:bg-white/25" : "bg-red-500 hover:bg-red-600"}`}
      >
        {mic.enabled ? "🎙️" : "🔇"}
      </button>
      <button
        onClick={() => cam.toggle()}
        disabled={cam.pending}
        aria-pressed={cam.enabled}
        aria-label={cam.enabled ? "خاموش کردن دوربین" : "روشن کردن دوربین"}
        title={cam.enabled ? "خاموش کردن دوربین" : "روشن کردن دوربین"}
        className={`${round} ${cam.enabled ? "bg-white/15 hover:bg-white/25" : "bg-red-500 hover:bg-red-600"}`}
      >
        {cam.enabled ? "📷" : "🚫"}
      </button>
      <button
        onClick={() => {
          setLeaving(true);
          void room.disconnect();
        }}
        disabled={leaving}
        className="flex h-14 items-center gap-2 rounded-full bg-red-600 px-6 font-bold transition hover:bg-red-700 disabled:opacity-50"
      >
        <span aria-hidden>📞</span> خروج از جلسه
      </button>
    </footer>
  );
}
