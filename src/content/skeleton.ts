import type { Track } from "@/domain/types";
import type { Question, T } from "./types";
import { TRACK_CONTENT } from "./tracks";

const goalName = (t: Track) => TRACK_CONTENT[t].card.title;
const fill = (s: T, t: Track): T => ({ en: s.en.replace("{goal}", goalName(t).en.toLowerCase()), pt: s.pt.replace("{goal}", goalName(t).pt.toLowerCase()) });

/** The six skeleton questions, same for every goal, options come from the track. */
export function skeleton(track: Track): Question[] {
  const c = TRACK_CONTENT[track];
  const qs: Question[] = [];
  if (track === "other") {
    qs.push({ id: "freeText", kind: "voice", prompt: { en: "What's the goal? Say it in your own words.", pt: "Qual é a meta? Diga com suas palavras." }, placeholder: { en: "e.g. Finish my nursing degree", pt: "ex.: Terminar a faculdade de enfermagem" } });
  }
  if (c.now.length) qs.push({ id: "now", kind: "single", prompt: fill({ en: "Where are you now with {goal}?", pt: "Onde você está hoje com {goal}?" }, track), options: c.now });
  if (c.done.length) qs.push({ id: "done", kind: "single", prompt: { en: "On Dec 31, 2027, what does 'done' look like?", pt: "Em 31/12/2027, o que é 'missão cumprida'?" }, options: c.done });
  qs.push({ id: "why", kind: "voice", prompt: { en: "Why does this matter to you?", pt: "Por que isso importa pra você?" }, help: { en: "Type it, or tap the mic and say it. This is what keeps you going in March.", pt: "Escreva, ou toque no microfone e fale. É isso que vai te manter firme em março." }, placeholder: { en: "Because…", pt: "Porque…" } });
  if (c.tried.length) qs.push({ id: "tried", kind: "multi", optional: true, prompt: { en: "What have you tried? What stopped you?", pt: "O que você já tentou? O que te fez parar?" }, help: { en: "Tap all that apply.", pt: "Toque em tudo que se aplica." }, options: c.tried });
  if (c.have.length) qs.push({ id: "have", kind: "multi", optional: true, prompt: { en: "What do you already have?", pt: "O que você já tem?" }, help: { en: "Tap all that apply.", pt: "Toque em tudo que se aplica." }, options: c.have });
  qs.push({ id: "deadline", kind: "single", prompt: { en: "Any hard deadline?", pt: "Tem algum prazo fixo?" }, options: [
    { id: "none", label: { en: "No, just 2027", pt: "Não, só 2027" } },
    { id: "2027-03", label: { en: "By March", pt: "Até março" } },
    { id: "2027-06", label: { en: "By June", pt: "Até junho" } },
    { id: "2027-09", label: { en: "By September", pt: "Até setembro" } },
  ] });
  return qs;
}

export function obstacleQuestion(track: Track): Question {
  return {
    id: "obstacle",
    kind: "multi",
    max: 3,
    prompt: fill({ en: "What could stop you on {goal}?", pt: "O que pode te travar em {goal}?" }, track),
    help: { en: "Pick up to 3, the biggest first. We'll turn them into an if-then plan your coach uses on hard days.", pt: "Escolha até 3, a maior primeiro. A gente transforma isso num plano 'se-então' que o coach usa nos dias difíceis." },
    options: TRACK_CONTENT[track].obstacles.map((o) => ({ id: o.id, label: o.label })),
  };
}
