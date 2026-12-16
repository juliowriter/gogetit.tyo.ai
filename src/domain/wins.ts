/** Win moments (rules only). Each one is celebrated once per person. */
export type WinId = "first_step" | "three_days" | "first_flag";
export const WIN_IDS: WinId[] = ["first_step", "three_days", "first_flag"];

/** The win this moment earns, if any. A first milestone beats a streak, which beats the first step. */
export function winFor(i: { firstStep: boolean; streak: number; milestoneDone: boolean; won: WinId[] }): WinId | null {
  const has = (w: WinId) => i.won.includes(w);
  if (i.milestoneDone && !has("first_flag")) return "first_flag";
  if (i.streak >= 3 && !has("three_days")) return "three_days";
  if (i.firstStep && !has("first_step")) return "first_step";
  return null;
}

export const WINS: Record<WinId, { en: { title: string; body: string }; pt: { title: string; body: string } }> = {
  first_step: {
    en: { title: "Day one.", body: "Most people never start. You did." },
    pt: { title: "Dia um.", body: "A maioria das pessoas nunca começa. Você começou." },
  },
  three_days: {
    en: { title: "3 days in a row.", body: "This is what change looks like. And if you ever miss a day, the rule is simple: never miss twice." },
    pt: { title: "3 dias seguidos.", body: "É assim que a mudança acontece. E se um dia você falhar, a regra é simples: nunca falhe duas vezes seguidas." },
  },
  first_flag: {
    en: { title: "First flag on the mountain.", body: "A whole milestone, done. Look how far up you are." },
    pt: { title: "Primeira bandeira na montanha.", body: "Uma etapa inteira, concluída. Olha o quanto você já subiu." },
  },
};

/** One line for the WhatsApp check-in reply. */
export const winLine = (id: WinId, locale: string) => {
  const w = WINS[id][locale === "pt" ? "pt" : "en"];
  return `🏆 ${w.title} ${w.body}`;
};
