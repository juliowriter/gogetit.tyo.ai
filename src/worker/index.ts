/**
 * GoGetIt worker: one process, ticks every minute.
 * Claims due rows from `jobs` with SELECT … FOR UPDATE SKIP LOCKED and runs handlers.
 * Scheduling (daily tasks, check-ins, Sunday re-plan, offer reminders) enqueues jobs.
 */
import { runDueJobs } from "./queue";
import { schedule } from "./scheduler";
import "./handlers";
import { cleanupRateLimits } from "@/server/rate-limit";

const TICK_MS = 60_000;
let stopping = false;

async function tick() {
  try {
    await schedule();
  } catch (err) {
    console.error("[worker] schedule failed", err);
  }
  try {
    const n = await runDueJobs();
    if (n) console.log(`[worker] ran ${n} job(s)`);
  } catch (err) {
    console.error("[worker] tick failed", err);
  }
  if (new Date().getUTCMinutes() === 30) await cleanupRateLimits().catch(() => {});
}

async function main() {
  console.log("[worker] started");
  await tick();
  const timer = setInterval(() => { if (!stopping) void tick(); }, TICK_MS);
  const stop = () => { stopping = true; clearInterval(timer); setTimeout(() => process.exit(0), 2000); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

void main();
