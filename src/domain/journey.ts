/**
 * The Journey: the year as a climb. Jan 1 at the base, Dec 31 at the summit.
 * Pure layout math (no DOM), shared by the animation, the public page and the link-preview image.
 */
export const VIEW = { w: 360, h: 560 } as const;
export const SUMMIT = { x: 180, y: 70 } as const;

/** Trail waypoints, base → summit, inside the mountain's slopes. */
const WAYPOINTS: [number, number][] = [
  [62, 532], [296, 478], [78, 412], [278, 346], [104, 282], [250, 222], [142, 170], [204, 126], [180, 82],
];

/** Main mountain and a lighter back range (polygons in viewBox units). */
export const MOUNTAIN = `-70,${VIEW.h} 40,420 70,436 120,300 140,318 ${SUMMIT.x},${SUMMIT.y} 228,250 250,236 300,360 330,344 430,${VIEW.h}`;
export const RANGE = `-40,${VIEW.h} -10,300 60,360 110,250 150,330 ${SUMMIT.x},240 240,170 290,300 330,220 400,${VIEW.h}`;
export const SNOW = `150,140 ${SUMMIT.x},${SUMMIT.y} 211,142 196,132 182,150 166,128`;

type Pt = { x: number; y: number };

/** Catmull-Rom through the waypoints, sampled into a dense polyline (so length/position need no SVG measuring). */
function sample(points: [number, number][], per = 24): Pt[] {
  const p = points.map(([x, y]) => ({ x, y }));
  const out: Pt[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] ?? p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] ?? p[i + 1];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

const PTS = sample(WAYPOINTS);
const CUM: number[] = PTS.reduce<number[]>((acc, pt, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + Math.hypot(pt.x - PTS[i - 1].x, pt.y - PTS[i - 1].y));
  return acc;
}, []);
export const TRAIL_LENGTH = CUM[CUM.length - 1];
export const TRAIL_D = PTS.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Position on the trail for a fraction of the year (0 = Jan 1, 1 = Dec 31), by distance walked. */
export function pointAt(t: number): Pt {
  const target = clamp01(t) * TRAIL_LENGTH;
  let i = 1;
  while (i < CUM.length - 1 && CUM[i] < target) i++;
  const a = PTS[i - 1], b = PTS[i];
  const seg = CUM[i] - CUM[i - 1] || 1;
  const k = (target - CUM[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

export interface JourneyMilestone { quarter: number; title: string; done: boolean }
export interface JourneyGoal { id: number; track: string; icon: string; title: string; anchor: boolean; outcome: string; milestones: JourneyMilestone[] }
export interface JourneyData {
  name: string;
  theme: string;
  goals: JourneyGoal[];
  /** Fraction of 2027 already lived (owner's time zone), null before 2027. */
  today: number | null;
  /** Owner only: their why, mirrored at the summit. */
  why?: string | null;
}

export interface Stop { t: number; goalIndex: number; quarter: number; title: string; done: boolean; icon: string; anchor: boolean }

/** One stop per milestone, at the end of its quarter; goals offset a little so flags never sit on top of each other. */
export function stopsFor(goals: JourneyGoal[]): Stop[] {
  const out: Stop[] = [];
  goals.forEach((g, gi) => {
    for (const m of g.milestones) {
      if (m.quarter < 1 || m.quarter > 4) continue;
      out.push({ t: clamp01(m.quarter / 4 - 0.045 - gi * 0.05), goalIndex: gi, quarter: m.quarter, title: m.title, done: m.done, icon: g.icon, anchor: g.anchor });
    }
  });
  return out.sort((a, b) => a.t - b.t);
}

/** Fraction of 2027 lived on a local day (YYYY-MM-DD); null before 2027, 1 after. */
export function yearFraction(day: string): number | null {
  if (day < "2027-01-01") return null;
  if (day > "2027-12-31") return 1;
  const ms = Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) - Date.UTC(2027, 0, 1);
  return clamp01(ms / 86_400_000 / 364);
}

/** Month index (0–11) reached at a fraction of the year. */
export const monthAt = (t: number) => Math.min(11, Math.floor(clamp01(t) * 12));

/** Goals that may appear on the public journey: public, and never debt or home. */
export const PRIVATE_TRACKS = ["debt", "home"];
export const isPublicGoal = (g: { track: string; isPublic: boolean | number }) => !!g.isPublic && !PRIVATE_TRACKS.includes(g.track);
