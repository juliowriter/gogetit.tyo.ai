import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
import { newId } from "./ids";

/** Local-disk storage adapter (swap for Bunny/R2 later). Keys look like "voice/2026/12/<id>.webm". */
const ROOT = process.env.STORAGE_DIR || path.join(process.cwd(), "storage");

export async function putObject(prefix: string, data: Buffer, ext: string): Promise<string> {
  const d = new Date();
  const key = `${prefix}/${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${newId(12)}.${ext}`;
  const file = path.join(ROOT, key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, data);
  return key;
}

export async function getObject(key: string): Promise<Buffer> {
  if (key.includes("..")) throw new Error("bad key");
  return readFile(path.join(ROOT, key));
}
