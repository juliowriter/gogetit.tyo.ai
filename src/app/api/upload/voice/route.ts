import { currentIntake } from "@/server/intake";
import { putObject } from "@/server/storage";
import { transcribe } from "@/server/ai/transcribe";
import { hit } from "@/server/rate-limit";
import { clientIp } from "@/server/request";

export const runtime = "nodejs";
const MAX_BYTES = 8 * 1024 * 1024;

/** Voice answer: store original clip, return transcript. Allowed for an active intake (or, later, a session). */
export async function POST(req: Request) {
  const intake = await currentIntake();
  if (!intake) return Response.json({ error: "no_session" }, { status: 401 });
  const ip = await clientIp();
  if (!(await hit(`voice:intake:${intake.id}`, 30, 3600)) || !(await hit(`voice:ip:${ip}`, 60, 3600))) {
    return Response.json({ error: "rate_limited" }, { status: 429 });
  }
  const form = await req.formData();
  const file = form.get("audio");
  if (!(file instanceof Blob) || file.size === 0 || file.size > MAX_BYTES) return Response.json({ error: "bad_audio" }, { status: 400 });
  const buf = Buffer.from(await file.arrayBuffer());
  const ext = file.type.includes("mp4") ? "m4a" : file.type.includes("ogg") ? "ogg" : "webm";
  try {
    const [key, text] = await Promise.all([
      putObject("voice", buf, ext),
      transcribe(buf, `answer.${ext}`, { language: intake.locale }),
    ]);
    return Response.json({ text, key });
  } catch (e) {
    console.error("[voice]", file.type, file.size, e instanceof Error ? e.message : e);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
