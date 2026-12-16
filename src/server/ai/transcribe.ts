/**
 * Speech-to-text via OpenAI (model from AI_MODEL_TRANSCRIBE, default gpt-transcribe).
 * `prompt` biases recognition (e.g. the expected English phrase for MySelf English).
 */
export async function transcribe(audio: Buffer, filename: string, opts: { language?: "en" | "pt"; prompt?: string } = {}): Promise<string> {
  const fd = new FormData();
  fd.append("file", new Blob([new Uint8Array(audio)]), filename);
  fd.append("model", process.env.AI_MODEL_TRANSCRIBE || "gpt-transcribe");
  if (opts.language) fd.append("language", opts.language);
  if (opts.prompt) fd.append("prompt", opts.prompt.slice(0, 800));
  fd.append("response_format", "json");
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: fd,
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`transcribe ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { text?: string };
  return (data.text ?? "").trim();
}
