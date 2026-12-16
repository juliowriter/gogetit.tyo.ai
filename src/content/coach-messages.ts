import type { Locale } from "@/domain/types";

/**
 * Free-form WhatsApp messages (sent only inside the 24h window that opens when the person writes to us).
 * No template approval, no cost, reaches US numbers. Warm, short, one clear action.
 */
const lowerFirst = (s: string) => (s ? s[0].toLowerCase() + s.slice(1) : s);

export const COACH = {
  /** Jan 1, 2027, for people who started in December. Free: last day of the Founding Class. */
  kickoff: (l: Locale, v: { name: string; paid: boolean; link: string }) =>
    l === "pt"
      ? `Feliz 2027${v.name ? `, ${v.name}` : ""}! 🎉\n\nSua largada de dezembro ficou pra trás: hoje é o dia 1 de verdade.${v.paid ? "\n\nSeu passo de hoje chega no horário de sempre." : `\n\nHoje é o último dia da Turma Fundadora. Quer seu coach todo dia o ano inteiro?\n${v.link}`}`
      : `Happy 2027${v.name ? `, ${v.name}` : ""}! 🎉\n\nYour December head start is behind you: today is the real day 1.${v.paid ? "\n\nToday's step arrives at your usual time." : `\n\nToday is the last day of the Founding Class. Want your coach every day, all year?\n${v.link}`}`,

  daily: (l: Locale, v: { name: string; minutes: number; title: string; minimum: string; link: string }) =>
    l === "pt"
      ? `Bom dia${v.name ? `, ${v.name}` : ""} ☀️\n\nSeu passo de hoje (${v.minutes} min):\n*${v.title}*\n\nDia corrido? A versão mínima também conta: ${v.minimum}.\n\nÀ noite, responda 1 = feito, 2 = em parte, 3 = hoje não.\n${v.link}`
      : `Good morning${v.name ? `, ${v.name}` : ""} ☀️\n\nToday's step (${v.minutes} min):\n*${v.title}*\n\nBusy day? The minimum still counts: ${v.minimum}.\n\nTonight, reply 1 = done, 2 = partly, 3 = not today.\n${v.link}`,

  checkin: (l: Locale, v: { name: string; title: string }) =>
    l === "pt"
      ? `${v.name ? `${v.name}, c` : "C"}omo foi hoje com “${v.title}”?\n\nResponda 1 = feito, 2 = em parte, 3 = hoje não.`
      : `${v.name ? `${v.name}, h` : "H"}ow did it go today with “${v.title}”?\n\nReply 1 = done, 2 = partly, 3 = not today.`,

  hello: (l: Locale, v: { name: string; time: string; title: string | null }) =>
    l === "pt"
      ? `Oi${v.name ? `, ${v.name}` : ""}! 🙌 Eu sou seu coach do GoGetIt.\n\nToda manhã, às ${v.time}, eu mando aqui um passo pequeno para o seu 2027. À noite, você me conta como foi.${v.title ? `\n\nSeu passo de hoje: *${v.title}*` : ""}\n\nSalve este número para não perder nenhuma mensagem.`
      : `Hi${v.name ? `, ${v.name}` : ""}! 🙌 I'm your GoGetIt coach.\n\nEvery morning at ${v.time} I'll send you one small step for your 2027 right here. At night, you tell me how it went.${v.title ? `\n\nToday's step: *${v.title}*` : ""}\n\nSave this number so you never miss a message.`,

  /** Upgrade asks on days 5–7 of the free week, as a reply after the check-in. */
  ask: (l: Locale, day: 5 | 6 | 7, v: { name: string; doneDays: number; why: string | null; outcome: string | null; founding: boolean; link: string }) => {
    const pt = l === "pt";
    const guarantee = pt
      ? "Garantia de 30 dias: faça os passos; se não sentir que está mais perto, devolvemos cada centavo."
      : "30-day guarantee: do the steps; if you don't feel closer, you get every cent back.";
    const why = v.why ? (pt ? ` por “${v.why}”` : ` for “${v.why}”`) : "";
    const founding = v.founding
      ? pt ? "A Turma Fundadora fecha em 1º de janeiro, com bônus só para os primeiros membros." : "The Founding Class closes on January 1, with bonuses only for the first members."
      : "";
    if (day === 5) {
      const days = v.doneDays >= 2 ? (pt ? `${v.doneDays} passos feitos em 5 dias` : `${v.doneDays} steps done in 5 days`) : (pt ? "5 dias de plano" : "5 days into your plan");
      return pt
        ? `${v.name ? `${v.name}, ` : ""}${days}. É assim que a mudança acontece. 🔥\n\nSua semana grátis termina em 2 dias. Continue com seu coach o ano de 2027 inteiro${why}:\n${v.link}\n\n${guarantee}`
        : `${v.name ? `${v.name}, ` : ""}${days}. This is what changing looks like. 🔥\n\nYour free week ends in 2 days. Keep your coach for all of 2027${why}:\n${v.link}\n\n${guarantee}`;
    }
    if (day === 6) {
      const outcome = v.outcome ? (pt ? `Com o coach você também vai ter ${lowerFirst(v.outcome)}.` : `With your coach you'll also get ${lowerFirst(v.outcome)}.`) : "";
      return pt
        ? `Mais um dia, ${v.name || "você"} 💪 Amanhã é o último dia da sua semana grátis.\n\n${outcome}${founding ? `\n${founding}` : ""}\n\n${v.link}`.replace(/\n{3,}/g, "\n\n")
        : `One more day, ${v.name || "friend"} 💪 Tomorrow is the last day of your free week.\n\n${outcome}${founding ? `\n${founding}` : ""}\n\n${v.link}`.replace(/\n{3,}/g, "\n\n");
    }
    return pt
      ? `${v.name ? `${v.name}, h` : "H"}oje é o último dia da sua semana grátis. Amanhã seu coach pausa.\n\nVocê começou isso${why || " por um motivo"}. Não pare agora:\n${v.link}\n\n${guarantee}`
      : `${v.name ? `${v.name}, t` : "T"}oday is the last day of your free week. Tomorrow your coach pauses.\n\nYou started this${why || " for a reason"}. Don't stop now:\n${v.link}\n\n${guarantee}`;
  },
};
