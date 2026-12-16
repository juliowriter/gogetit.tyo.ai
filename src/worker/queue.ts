import { pool } from "@/server/db";
import type { RowDataPacket, ResultSetHeader } from "mysql2";

export type JobHandler = (payload: Record<string, unknown>) => Promise<void>;
const handlers = new Map<string, JobHandler>();

export function registerHandler(type: string, fn: JobHandler) {
  handlers.set(type, fn);
}

/** Enqueue a job. dedupeKey makes scheduling idempotent (e.g. "daily:123:2027-01-04"). */
export async function enqueue(type: string, payload: object, runAt = new Date(), dedupeKey?: string) {
  await pool.query(
    "INSERT IGNORE INTO jobs (type, payload, run_at, dedupe_key) VALUES (?, ?, ?, ?)",
    [type, JSON.stringify(payload), runAt, dedupeKey ?? null],
  );
}

const BATCH = 50;
const MAX_ATTEMPTS = 5;

export async function runDueJobs(): Promise<number> {
  const conn = await pool.getConnection();
  let claimed: RowDataPacket[] = [];
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query<RowDataPacket[]>(
      `SELECT id, type, payload, attempts FROM jobs
       WHERE status = 'pending' AND run_at <= UTC_TIMESTAMP()
       ORDER BY run_at LIMIT ? FOR UPDATE SKIP LOCKED`,
      [BATCH],
    );
    claimed = rows;
    if (rows.length) {
      await conn.query<ResultSetHeader>(
        "UPDATE jobs SET status='running', locked_until = UTC_TIMESTAMP() + INTERVAL 5 MINUTE WHERE id IN (?)",
        [rows.map((r) => r.id)],
      );
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  for (const job of claimed) {
    const fn = handlers.get(job.type);
    try {
      if (!fn) throw new Error(`no handler for ${job.type}`);
      const payload = typeof job.payload === "string" ? JSON.parse(job.payload) : job.payload;
      await fn(payload);
      await pool.query("UPDATE jobs SET status='done', attempts=attempts+1 WHERE id=?", [job.id]);
    } catch (err) {
      const attempts = Number(job.attempts) + 1;
      const failed = attempts >= MAX_ATTEMPTS;
      await pool.query(
        `UPDATE jobs SET status=?, attempts=?, last_error=?, run_at = UTC_TIMESTAMP() + INTERVAL ? MINUTE WHERE id=?`,
        [failed ? "failed" : "pending", attempts, String(err).slice(0, 2000), 2 ** attempts, job.id],
      );
    }
  }
  // Recover jobs stuck in 'running' (crashed worker)
  await pool.query("UPDATE jobs SET status='pending' WHERE status='running' AND locked_until < UTC_TIMESTAMP()");
  return claimed.length;
}
