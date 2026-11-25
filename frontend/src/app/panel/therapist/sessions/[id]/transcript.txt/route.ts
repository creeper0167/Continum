import { NextResponse } from "next/server";
import { ApiError } from "@/lib/api";
import { getSessionTranscript, orError } from "@/lib/user-api";

/** The transcript as a plain-text file: one line per utterance, with clock time and speaker. */
export async function GET(_request: Request, ctx: RouteContext<"/panel/therapist/sessions/[id]/transcript.txt">) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id) || id <= 0) return new NextResponse("Not found", { status: 404 });

  const transcript = await orError(getSessionTranscript(id));
  if (transcript instanceof ApiError) return new NextResponse(transcript.message, { status: transcript.status });

  const body = [
    `متن جلسه با ${transcript.clientName} — ${transcript.startsAt.replace("T", " ")}`,
    "",
    ...transcript.lines.map((l) => `[${l.time}] ${l.role === "therapist" ? "درمانگر" : transcript.clientName}: ${l.text}`),
    "",
  ].join("\r\n");

  return new NextResponse(`﻿${body}`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="session-${id}-transcript.txt"`,
      "Cache-Control": "no-store",
    },
  });
}
