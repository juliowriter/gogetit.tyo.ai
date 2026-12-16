import { DEFAULT_PROFILES, HOURS_VALUE } from "@/domain/rules";
import { primary, type IntakeAnswers, type Locale, type Track } from "@/domain/types";
import { TRACK_CONTENT } from "./tracks";

/**
 * Small "insight" bubbles during the intake: something back for what they just told us.
 * Rules only (no AI), honest, never about private answers.
 */
const BLOCKER: Record<string, { en: string; pt: string }> = {
  time: { en: "Then your plan is built from short daily steps. \"No time\" won't get the last word.", pt: "Então seu plano vai ser feito de passos curtos por dia. A \"falta de tempo\" não vai ter a última palavra." },
  money: { en: "Then we start with what costs nothing, and only add costs when they pay off.", pt: "Então a gente começa pelo que não custa nada, e só adiciona custo quando ele se paga." },
  focus: { en: "Your coach checks in every day, so a lost week gets noticed on day 2, not in June.", pt: "Seu coach fala com você todo dia, então uma semana perdida é notada no dia 2, não em junho." },
  know_how: { en: "You'll never have to guess: every day you get exactly one next step.", pt: "Você nunca vai precisar adivinhar: todo dia chega exatamente um próximo passo." },
  health: { en: "Then your plan has light days built in. Small steps still count.", pt: "Então seu plano já vem com dias leves. Passos pequenos também contam." },
  family: { en: "Then your plan fits around your family, not the other way around.", pt: "Então seu plano se encaixa na sua família, e não o contrário." },
  none: { en: "Good year, bigger goal. Your plan starts at your level, not at zero.", pt: "Ano bom, meta maior. Seu plano começa no seu nível, não do zero." },
  fear: { en: "The first steps are tiny on purpose. Confidence comes from doing, not from waiting.", pt: "Os primeiros passos são pequenos de propósito. A confiança vem de fazer, não de esperar." },
};

const goalName = (t: Track, l: Locale) => TRACK_CONTENT[t].card.title[l].toLowerCase();

export function insightAfter(stepId: string, a: IntakeAnswers, locale: Locale): string | null {
  const l = locale === "pt" ? "pt" : "en";
  const anchor = a.anchor ?? a.goals[0];

  if (anchor && stepId === `g.${anchor}.why`) {
    const why = String(a.perGoal[anchor]?.why ?? "").trim();
    if (!why && !a.perGoal[anchor]?.whyAudio) return null;
    return l === "pt"
      ? "Guardado. Num dia difícil, seu coach vai te lembrar disso, com as suas palavras."
      : "Saved. On a hard day, your coach will remind you of this, in your own words.";
  }

  if (stepId === "snap.hours" && a.snapshot.hours) {
    const perWeek = HOURS_VALUE[a.snapshot.hours];
    const year = Math.round((perWeek * 52) / 10) * 10;
    const enough = !anchor || perWeek >= DEFAULT_PROFILES[anchor].hours.floor;
    const goal = anchor ? goalName(anchor, l) : "";
    if (l === "pt") return enough
      ? `Isso dá umas ${year} horas em 2027. Dá para avançar de verdade${goal ? ` em ${goal}` : ""}, um passo pequeno por dia.`
      : `Isso dá umas ${year} horas em 2027. A gente começa pelo que mais importa e mantém o plano realista.`;
    return enough
      ? `That's about ${year} hours in 2027. Enough for real progress${goal ? ` on ${goal}` : ""}, one small step a day.`
      : `That's about ${year} hours in 2027. We'll start with what matters most and keep the plan realistic.`;
  }

  if (stepId === "snap.blocker") {
    const b = primary(a.snapshot.blocker as string | string[] | undefined);
    return b && BLOCKER[b] ? BLOCKER[b][l] : null;
  }
  return null;
}
