import type { Question } from "./types";

/** Layer 1: life snapshot, asked once (~6 taps). */
export const SNAPSHOT: Question[] = [
  {
    id: "situation",
    kind: "single",
    prompt: { en: "What best describes you right now?", pt: "O que melhor descreve você hoje?" },
    options: [
      { id: "employed", icon: "situation-employed", label: { en: "I have a job", pt: "Tenho emprego" } },
      { id: "self_employed", icon: "situation-self_employed", label: { en: "I work for myself", pt: "Trabalho por conta própria" } },
      { id: "business_owner", icon: "situation-business_owner", label: { en: "I own a business", pt: "Tenho um negócio" } },
      { id: "unemployed", icon: "situation-unemployed", label: { en: "Looking for work", pt: "Procurando trabalho" } },
      { id: "student", icon: "situation-student", label: { en: "Student", pt: "Estudante" } },
      { id: "home", icon: "situation-home", label: { en: "Taking care of home/family", pt: "Cuido da casa/família" } },
      { id: "retired", icon: "situation-retired", label: { en: "Retired", pt: "Aposentado(a)" } },
    ],
  },
  {
    id: "hours",
    kind: "single",
    prompt: { en: "Honestly, how many hours a week can you give your goals?", pt: "Sendo honesto(a), quantas horas por semana você consegue dar às suas metas?" },
    help: { en: "Real hours, after work, family and rest. Small is fine. We plan around it.", pt: "Horas reais, depois de trabalho, família e descanso. Pouco tempo tudo bem. A gente planeja em cima disso." },
    options: [
      { id: "lt2", label: { en: "Less than 2", pt: "Menos de 2" }, hint: { en: "~15 min a day", pt: "~15 min por dia" } },
      { id: "2_4", label: { en: "2 to 4", pt: "2 a 4" }, hint: { en: "~30 min a day", pt: "~30 min por dia" } },
      { id: "4_7", label: { en: "4 to 7", pt: "4 a 7" }, hint: { en: "~1 hour a day", pt: "~1 hora por dia" } },
      { id: "7_10", label: { en: "7 to 10", pt: "7 a 10" } },
      { id: "10_plus", label: { en: "10 to 20", pt: "10 a 20" } },
      { id: "20_plus", label: { en: "20+ (it's my main work)", pt: "20+ (é meu trabalho principal)" } },
    ],
  },
  {
    id: "money",
    kind: "single",
    prompt: { en: "How much money a month could go toward your goals?", pt: "Quanto dinheiro por mês poderia ir para as suas metas?" },
    help: { en: "So your plan fits your real budget. $0 is fine: plenty of great plans cost nothing.", pt: "Para o plano caber no seu orçamento real. R$0 tudo bem: muitos planos ótimos não custam nada." },
    private: true,
    optionsByEdition: {
      us: [
        { id: "0", label: { en: "$0 for now", pt: "$0 por enquanto" } },
        { id: "low", label: { en: "Up to $100", pt: "Até $100" } },
        { id: "mid", label: { en: "$100–$250", pt: "$100–$250" } },
        { id: "high", label: { en: "$250–$500", pt: "$250–$500" } },
        { id: "top", label: { en: "More than $500", pt: "Mais de $500" } },
      ],
      br: [
        { id: "0", label: { en: "R$0 for now", pt: "R$0 por enquanto" } },
        { id: "low", label: { en: "Up to R$200", pt: "Até R$200" } },
        { id: "mid", label: { en: "R$200–R$500", pt: "R$200–R$500" } },
        { id: "high", label: { en: "R$500–R$1,000", pt: "R$500–R$1.000" } },
        { id: "top", label: { en: "More than R$1,000", pt: "Mais de R$1.000" } },
      ],
    },
  },
  {
    id: "dependents",
    kind: "single",
    prompt: { en: "How many people depend on you?", pt: "Quantas pessoas dependem de você?" },
    help: { en: "So your plan leaves room for the people who count on you.", pt: "Para o plano deixar espaço para quem conta com você." },
    private: true,
    options: [
      { id: "0", label: { en: "Just me", pt: "Só eu" } },
      { id: "1", label: { en: "1", pt: "1" } },
      { id: "2", label: { en: "2", pt: "2" } },
      { id: "3_plus", label: { en: "3 or more", pt: "3 ou mais" } },
    ],
  },
  {
    id: "year2026",
    kind: "single",
    prompt: { en: "How did 2026 go for you?", pt: "Como foi 2026 pra você?" },
    options: [
      { id: "1", icon: "year2026-1", label: { en: "Rough", pt: "Difícil" } },
      { id: "2", icon: "year2026-2", label: { en: "Meh", pt: "Mais ou menos" } },
      { id: "3", icon: "year2026-3", label: { en: "Okay", pt: "Ok" } },
      { id: "4", icon: "year2026-4", label: { en: "Good", pt: "Bom" } },
      { id: "5", icon: "year2026-5", label: { en: "Great", pt: "Ótimo" } },
    ],
  },
  {
    id: "blocker",
    kind: "multi",
    max: 3,
    prompt: { en: "What got in the way this year?", pt: "O que atrapalhou este ano?" },
    help: { en: "Pick up to 3.", pt: "Escolha até 3." },
    options: [
      { id: "time", icon: "blocker-time", label: { en: "No time", pt: "Falta de tempo" } },
      { id: "money", icon: "blocker-money", label: { en: "Money", pt: "Dinheiro" } },
      { id: "focus", icon: "blocker-focus", label: { en: "Losing focus", pt: "Perdi o foco" } },
      { id: "know_how", icon: "blocker-know_how", label: { en: "Didn't know where to start", pt: "Não sabia por onde começar" } },
      { id: "health", icon: "blocker-health", label: { en: "Health / energy", pt: "Saúde / energia" } },
      { id: "family", icon: "blocker-family", label: { en: "Family demands", pt: "Demandas da família" } },
      { id: "fear", icon: "blocker-fear", label: { en: "Fear / self-doubt", pt: "Medo / insegurança" } },
      { id: "none", icon: "blocker-none", label: { en: "Nothing big, I just want more", pt: "Nada demais, só quero mais" } },
      { id: "other", icon: "blocker-other", label: { en: "Something else", pt: "Outra coisa" } },
    ],
  },
];
