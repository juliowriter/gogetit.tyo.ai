import { db } from "./db";
import { events } from "./db/schema";
import type { Edition } from "@/domain/types";

/** Fire-and-forget funnel/metrics event. Never throws into the request path. */
export function track(name: string, data: { userId?: number; intakeId?: string; edition?: Edition; props?: Record<string, unknown> } = {}) {
  db.insert(events)
    .values({ name, userId: data.userId, intakeId: data.intakeId, edition: data.edition, props: data.props ?? null })
    .catch((e) => console.error("[track]", name, e));
}
