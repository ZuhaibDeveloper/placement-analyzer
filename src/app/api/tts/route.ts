import { tourSteps } from "../../tour-script";

export const runtime = "nodejs";

// Only the tour's fixed lines can be spoken, so the key can't be used for arbitrary text.
// Each line is cached here and on the CDN, so the voice service is called once per line.
const audioCache = new Map<number, ArrayBuffer>();
const hits = new Map<string, { count: number; reset: number }>();
const LIMIT = 40;
const WINDOW_MS = 60_000;

function rateLimited(ip: string) {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > LIMIT;
}

const audioHeaders = {
  "Content-Type": "audio/mpeg",
  "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
};

export async function GET(request: Request) {
  const step = Number(new URL(request.url).searchParams.get("step"));
  if (!Number.isInteger(step) || step < 0 || step >= tourSteps.length) return new Response("Unknown step", { status: 400 });

  const cached = audioCache.get(step);
  if (cached) return new Response(cached, { headers: audioHeaders });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) return new Response("Too many requests", { status: 429 });

  const url = process.env.TTS_API_URL;
  const key = process.env.TTS_API_KEY;
  if (!url || !key) return new Response("Voice not configured", { status: 503 });

  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/v1/tts`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: tourSteps[step].voice, language: "en-us", voice: process.env.TTS_VOICE || "af_heart", speed: 1, format: "mp3" }),
    });
    if (!response.ok) {
      console.error("TTS request failed with status", response.status);
      return new Response("Voice busy", { status: 503 });
    }
    const audio = await response.arrayBuffer();
    audioCache.set(step, audio);
    return new Response(audio, { headers: audioHeaders });
  } catch (error) {
    console.error("TTS request failed", error instanceof Error ? error.message : error);
    return new Response("Voice busy", { status: 503 });
  }
}
