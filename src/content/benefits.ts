import type { BenefitId } from "@/domain/offer";
import type { Edition, Locale } from "@/domain/types";

type T = Record<Locale, string>;
export interface BenefitCopy {
  icon: string;
  /** Summary checklist line: the outcome in a few words. */
  short: T;
  title: T;
  body: T;
  /** "What you'll have": concrete deliverables, never tool names. */
  have?: T[];
}

/**
 * Offer copy. Placeholders: {name} {goal} {time} {why_sentence} {deadline} {bonuses}.
 * Rules: sell what they will HAVE (a resume, a website, clients answered), not which product does it.
 * Warm, certain, about who they're becoming. Never shame, never invent numbers we can't back.
 */
export const BENEFITS: Record<BenefitId, BenefitCopy> = {
  coach: {
    icon: "benefit-coach",
    short: { en: "Your coach every morning on WhatsApp", pt: "Seu coach toda manhã no WhatsApp" },
    title: { en: "A coach in your pocket, every single day", pt: "Um coach no seu bolso, todos os dias" },
    body: {
      en: "{why_sentence}Every morning at {time}, your coach sends one small, clear step for {goal} on WhatsApp. Not a to-do list. Just the next move, sized for the day you're actually having. You tap Done, and you feel it: you're moving.",
      pt: "{why_sentence}Toda manhã, às {time}, seu coach manda no WhatsApp um passo pequeno e claro para {goal}. Não é uma lista de tarefas. É só o próximo movimento, do tamanho do dia que você está vivendo. Você toca em Feito e sente: está andando.",
    },
    have: [
      { en: "One clear step every morning, sized for your real day", pt: "Um passo claro toda manhã, do tamanho do seu dia real" },
      { en: "A quick evening check-in: Done, Partly or Not today", pt: "Um check-in rápido à noite: Feito, Em parte ou Hoje não" },
      { en: "Answers when you're stuck: just write or send a voice note", pt: "Respostas quando você travar: é só escrever ou mandar um áudio" },
    ],
  },
  job_us: {
    icon: "benefit-job_us",
    short: { en: "A tailored resume and cover letter for every job", pt: "Currículo e carta sob medida para cada vaga" },
    title: { en: "Your resume, rewritten for every job you apply to", pt: "Seu currículo, reescrito para cada vaga" },
    body: {
      en: "Your professional resume is yours, free. But most resumes are read by software before a person ever sees them, and one generic resume loses. With your coach, for every job you choose, you get a resume and cover letter rewritten for that job, in the words it's looking for, built from your real experience. You pick the jobs. You walk into the interviews prepared.",
      pt: "Seu currículo profissional é seu, de graça. Mas a maioria dos currículos é lida por um software antes de uma pessoa ver, e um currículo genérico perde. Com o coach, para cada vaga que você escolher, você recebe currículo e carta reescritos para aquela vaga, com as palavras que ela procura, a partir da sua experiência real. Você escolhe as vagas. Chega nas entrevistas preparado(a).",
    },
    have: [
      { en: "A resume and cover letter tailored to each job, ready to send", pt: "Currículo e carta sob medida para cada vaga, prontos para enviar" },
      { en: "Jobs that fit you, from Indeed, LinkedIn, ZipRecruiter and more, ranked for you", pt: "Vagas que combinam com você, do Indeed, LinkedIn, ZipRecruiter e outros, ordenadas para você" },
      { en: "Interview prep for each company: what they'll ask and how to answer", pt: "Preparação para cada entrevista: o que vão perguntar e como responder" },
      { en: "Every application tracked in one place", pt: "Todas as candidaturas organizadas em um só lugar" },
    ],
  },
  job_br: {
    icon: "benefit-job_br",
    short: { en: "Your resume tailored for each kind of job", pt: "Seu currículo ajustado para cada tipo de vaga" },
    title: { en: "Your resume, shaped for every job you want", pt: "Seu currículo, ajustado para cada vaga que você quer" },
    body: {
      en: "Your professional resume is yours, free. With your coach, we shape a version for each kind of job you go after, so it speaks the language of that job, and we get you ready for every interview.",
      pt: "Seu currículo profissional é seu, de graça. Com o coach, a gente ajusta uma versão para cada tipo de vaga que você buscar, falando a língua daquela vaga, e prepara você para cada entrevista.",
    },
    have: [
      { en: "A version for each kind of job you go after, with a cover letter", pt: "Uma versão para cada tipo de vaga, com carta de apresentação" },
      { en: "Interview practice: the questions they'll ask and how to answer", pt: "Treino de entrevista: as perguntas que vão fazer e como responder" },
    ],
  },
  business_online: {
    icon: "benefit-business_online",
    short: { en: "Your business website, with booking and payments", pt: "O site do seu negócio, com agendamento e pagamentos" },
    title: { en: "Your business online, ready to take customers", pt: "Seu negócio online, pronto para receber clientes" },
    body: {
      en: "A professional website with your name on it, live in days, not months. Clients find you, pick a time and pay you online, even while you're working. No tech skills needed: your daily steps walk you through it.",
      pt: "Um site profissional com o seu nome, no ar em dias, não meses. Os clientes encontram você, escolhem um horário e pagam online, mesmo enquanto você está trabalhando. Sem precisar saber tecnologia: seus passos diários te guiam.",
    },
    have: [
      { en: "A professional website for your business, live in days", pt: "Um site profissional para o seu negócio, no ar em dias" },
      { en: "Online booking: clients pick a time without calling", pt: "Agendamento online: o cliente escolhe o horário sem ligar" },
      { en: "Payment links, so you get paid on time", pt: "Links de pagamento, para você receber em dia" },
      { en: "Hosted by us and running for 12 months, included", pt: "Hospedado por nós e funcionando por 12 meses, incluído" },
    ],
  },
  business_ai: {
    icon: "benefit-business_ai",
    short: { en: "An AI assistant that answers your clients 24/7", pt: "Um assistente com IA que atende seus clientes 24h" },
    title: { en: "An assistant that answers your clients 24/7", pt: "Um assistente que atende seus clientes 24 horas" },
    body: {
      en: "Every message you can't answer is a client who goes to someone else. Your AI assistant replies in seconds on WhatsApp, Instagram and your website, answers prices and questions the way you would, and books the appointment. After each job, it asks for a review and follows up, so clients come back.",
      pt: "Cada mensagem que você não consegue responder é um cliente que vai para outro. Seu assistente com IA responde em segundos no WhatsApp, Instagram e no seu site, tira dúvidas e passa preços do jeito que você faria, e marca o horário. Depois de cada serviço, pede uma avaliação e faz o acompanhamento, para o cliente voltar.",
    },
    have: [
      { en: "Instant replies on WhatsApp, Instagram and your site, day and night", pt: "Respostas na hora no WhatsApp, Instagram e no site, dia e noite" },
      { en: "Prices and common questions answered in your words", pt: "Preços e dúvidas comuns respondidos do seu jeito" },
      { en: "Appointments booked straight into your calendar", pt: "Horários marcados direto na sua agenda" },
      { en: "Review requests and client follow-ups on autopilot", pt: "Pedidos de avaliação e acompanhamento de clientes no automático" },
    ],
  },
  english: {
    icon: "benefit-english",
    short: { en: "Daily English speaking practice with feedback", pt: "Prática diária de inglês falado, com correção" },
    title: { en: "Speak English with confidence", pt: "Fale inglês com confiança" },
    body: {
      en: "Short speaking practice every day: you say it out loud, we listen and show you exactly what to fix. A few minutes a day adds up to a new voice by December.",
      pt: "Prática de fala curtinha todos os dias: você fala em voz alta, a gente escuta e mostra exatamente o que ajustar. Poucos minutos por dia viram uma nova voz até dezembro.",
    },
    have: [
      { en: "A few minutes of speaking practice every day", pt: "Alguns minutos de prática de fala todos os dias" },
      { en: "Feedback on exactly which words to fix", pt: "Correção mostrando exatamente quais palavras ajustar" },
      { en: "Practice for real moments: work, interviews, daily life", pt: "Treino para situações reais: trabalho, entrevistas, dia a dia" },
    ],
  },
  debt: {
    icon: "benefit-debt",
    short: { en: "Your debt-free date and the exact order to pay", pt: "Sua data para sair das dívidas e a ordem exata para pagar" },
    title: { en: "Your debt-free date, and the exact path there", pt: "Sua data para sair das dívidas, e o caminho exato" },
    body: {
      en: "No judgment, no jargon. You'll know which debt to pay first and why, what to say when you call to lower your interest, and how much to set aside each week. And every week you watch the total go down.",
      pt: "Sem julgamento, sem economês. Você vai saber qual dívida pagar primeiro e por quê, o que falar quando ligar para baixar os juros e quanto separar por semana. E toda semana você vê o total diminuir.",
    },
    have: [
      { en: "Your debt-free date, updated as you pay", pt: "Sua data para sair das dívidas, atualizada a cada pagamento" },
      { en: "The payoff order that saves you the most", pt: "A ordem de pagamento que mais economiza" },
      { en: "Word-for-word scripts to lower interest and negotiate", pt: "Roteiros palavra por palavra para baixar juros e negociar" },
      { en: "A weekly tracker that shows the numbers going down", pt: "Um acompanhamento semanal mostrando os números caindo" },
    ],
  },
  home: {
    icon: "benefit-home",
    short: { en: "Your down-payment date and a mortgage-ready checklist", pt: "Sua data da entrada e um checklist para o financiamento" },
    title: { en: "A clear path to the keys of your home", pt: "Um caminho claro até a chave da sua casa" },
    body: {
      en: "A home stops being a dream when it has a date. You'll know your down-payment target, how much to save each month to get there, and what to fix in your credit before you talk to a bank.",
      pt: "A casa deixa de ser sonho quando ganha uma data. Você vai saber o valor da entrada, quanto guardar por mês para chegar lá e o que ajustar no seu crédito antes de falar com o banco.",
    },
    have: [
      { en: "Your down-payment target and the date you'll reach it", pt: "O valor da sua entrada e a data em que você chega lá" },
      { en: "A monthly savings number that fits your budget", pt: "Um valor mensal para guardar que cabe no seu orçamento" },
      { en: "Credit steps, one at a time", pt: "Passos para melhorar seu crédito, um de cada vez" },
      { en: "A checklist so nothing surprises you at the bank", pt: "Um checklist para nada te pegar de surpresa no banco" },
    ],
  },
  voice: {
    icon: "benefit-voice",
    short: { en: "A morning voice message from your coach", pt: "Uma mensagem de voz do seu coach toda manhã" },
    title: { en: "Hear it, not just read it", pt: "Ouça, não só leia" },
    body: {
      en: "Each morning you also get a short voice message from your coach: your name, your reason, today's step, and the reminder that you can do this. Thirty seconds that set the tone for the whole day.",
      pt: "Toda manhã você também recebe uma mensagem de voz curta do seu coach: seu nome, seu motivo, o passo de hoje e o lembrete de que você consegue. Trinta segundos que dão o tom do dia inteiro.",
    },
  },
  replan: {
    icon: "benefit-replan",
    short: { en: "A plan that adjusts every week", pt: "Um plano que se ajusta toda semana" },
    title: { en: "When life happens, the plan bends, not breaks", pt: "Quando a vida aperta, o plano se ajusta, não quebra" },
    body: {
      en: "Missed a day? Sick kid? Double shift? Every week your coach looks at what really happened and rebuilds the next seven days: lighter when you're stretched, bolder when you're on a roll. You never fall behind. You just keep going.",
      pt: "Perdeu um dia? Filho doente? Plantão dobrado? Toda semana seu coach olha o que aconteceu de verdade e refaz os próximos sete dias: mais leve quando você está no limite, mais ousado quando você está embalado. Você nunca fica para trás. Só continua.",
    },
  },
  accountability: {
    icon: "benefit-accountability",
    short: { en: "Friends backing you, and the GoGetIt Challenge", pt: "Amigos apoiando você, e o Desafio GoGetIt" },
    title: { en: "People in your corner", pt: "Gente torcendo por você" },
    body: {
      en: "Share your 2027 page and let friends back you. They cheer when you hit a milestone, and you join the GoGetIt Challenge with others going for it this year. It's a lot harder to quit when people believe in you.",
      pt: "Compartilhe sua página de 2027 e deixe os amigos apoiarem você. Eles comemoram a cada conquista, e você entra no Desafio GoGetIt com outras pessoas indo atrás dos seus sonhos este ano. Fica muito mais difícil desistir quando alguém acredita em você.",
    },
  },
  founding: {
    icon: "benefit-founding",
    short: { en: "Founding Class bonus", pt: "Bônus da Turma Fundadora" },
    title: { en: "Founding Class bonus", pt: "Bônus da Turma Fundadora" },
    body: {
      en: "You're early. Join before the Founding Class closes on {deadline} and you also get: {bonuses}. This is only for the first members, and it won't come back.",
      pt: "Você chegou cedo. Entre antes de a Turma Fundadora fechar, em {deadline}, e ganhe também: {bonuses}. Isso é só para os primeiros membros e não volta.",
    },
  },
};

export const WHY_SENTENCE: T = {
  en: "You told us why this matters: “{why}”. We won't let you forget it. ",
  pt: "Você contou por que isso importa: “{why}”. A gente não vai deixar você esquecer. ",
};

/**
 * Typical market prices, shown as "what this usually costs" on each benefit and totalled on the summary.
 * DRAFT: hidden until the owner approves the ranges (MARKET_APPROVED). Category ranges only, no invented precision.
 */
export const MARKET_APPROVED = false;
export const MARKET: Partial<Record<BenefitId, Record<Edition, Record<Locale, string>>>> = {
  coach: {
    us: { en: "A personal coach typically charges $100–$300 per session", pt: "Um coach particular costuma cobrar US$100–300 por sessão" },
    br: { en: "A personal coach typically charges R$200–R$500 per session", pt: "Um coach particular costuma cobrar R$200–500 por sessão" },
  },
  job_us: {
    us: { en: "Professional resume writers typically charge $150–$400 per resume", pt: "Redatores de currículo costumam cobrar US$150–400 por currículo" },
    br: { en: "Professional resume writers typically charge $150–$400 per resume", pt: "Redatores de currículo costumam cobrar US$150–400 por currículo" },
  },
  job_br: {
    us: { en: "A professionally written resume typically costs R$150–R$500", pt: "Um currículo feito por profissional costuma custar R$150–500" },
    br: { en: "A professionally written resume typically costs R$150–R$500", pt: "Um currículo feito por profissional costuma custar R$150–500" },
  },
  business_online: {
    us: { en: "A small-business website typically costs $500–$3,000, plus hosting", pt: "Um site para pequeno negócio costuma custar US$500–3.000, mais hospedagem" },
    br: { en: "A small-business website typically costs R$1,500–R$5,000, plus hosting", pt: "Um site para pequeno negócio costuma custar R$1.500–5.000, mais hospedagem" },
  },
  business_ai: {
    us: { en: "A virtual receptionist typically costs $200–$500 a month", pt: "Uma recepcionista virtual costuma custar US$200–500 por mês" },
    br: { en: "Someone to answer your messages typically costs R$1,500+ a month", pt: "Alguém para responder suas mensagens costuma custar R$1.500+ por mês" },
  },
  debt: {
    us: { en: "Debt coaching typically costs $50–$150 per session", pt: "Uma consultoria de dívidas costuma custar US$50–150 por sessão" },
    br: { en: "Financial coaching typically costs R$150–R$400 per session", pt: "Uma consultoria financeira costuma custar R$150–400 por sessão" },
  },
  english: {
    us: { en: "Private speaking lessons typically cost $25–$60 an hour", pt: "Aulas particulares de conversação costumam custar US$25–60 por hora" },
    br: { en: "Private speaking lessons typically cost R$80–R$200 an hour", pt: "Aulas particulares de conversação costumam custar R$80–200 por hora" },
  },
};
