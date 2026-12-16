import type { Track } from "@/domain/types";
import type { T } from "./types";

export type TaskType = "do" | "learn" | "decide" | "track" | "reflect" | "practice";
export type Tool = "jobapply" | "resume" | "site" | "leads" | "lesson" | "english" | "giveaway" | "sign" | "webimage";

export interface TaskTemplate {
  id: string;
  type: TaskType;
  minutes: number;
  title: T;
  minimum: T; // 2-minute version for bad days
  tool?: Tool;
}

/** First task: 2–5 minutes, done inside the reveal session. */
export const FIRST_TASK: Record<Track, TaskTemplate> = {
  job: { id: "job_first", type: "do", minutes: 3, title: { en: "Write the job title you want and 3 companies you'd love to work for", pt: "Escreva o cargo que você quer e 3 empresas onde adoraria trabalhar" }, minimum: { en: "Write just the job title", pt: "Escreva só o cargo" } },
  start_business: { id: "sb_first", type: "decide", minutes: 4, title: { en: "Write who you'd help and the problem you'd solve, in one sentence", pt: "Escreva quem você ajudaria e qual problema resolveria, numa frase" }, minimum: { en: "Write who you'd help", pt: "Escreva quem você ajudaria" } },
  grow_business: { id: "gb_first", type: "track", minutes: 3, title: { en: "Write down last month's revenue and number of new clients", pt: "Anote o faturamento do mês passado e o número de clientes novos" }, minimum: { en: "Write a rough revenue number", pt: "Anote um número aproximado de faturamento" } },
  debt: { id: "debt_first", type: "track", minutes: 5, title: { en: "List every debt: who you owe and roughly how much", pt: "Liste cada dívida: para quem deve e mais ou menos quanto" }, minimum: { en: "List the biggest one", pt: "Liste a maior" } },
  home: { id: "home_first", type: "decide", minutes: 3, title: { en: "Pick the city or neighborhood and the price range you're aiming for", pt: "Escolha a cidade ou bairro e a faixa de preço que você busca" }, minimum: { en: "Pick the city", pt: "Escolha a cidade" } },
  health: { id: "health_first", type: "do", minutes: 3, title: { en: "Stand up and walk for 3 minutes right now", pt: "Levante e caminhe por 3 minutos agora" }, minimum: { en: "Stand up and stretch for 1 minute", pt: "Levante e alongue por 1 minuto" } },
  english: { id: "english_first", type: "practice", minutes: 3, title: { en: "Say your first 5 words of your new language out loud", pt: "Fale em voz alta suas primeiras 5 palavras no novo idioma" }, minimum: { en: "Say 1 word", pt: "Fale 1 palavra" }, tool: "english" },
  family: { id: "family_first", type: "decide", minutes: 2, title: { en: "Pick the day and hour this week for phone-free family time", pt: "Escolha o dia e a hora desta semana para um tempo em família sem celular" }, minimum: { en: "Pick the day", pt: "Escolha o dia" } },
  faith: { id: "faith_first", type: "reflect", minutes: 3, title: { en: "Take 3 quiet minutes and write one thing you're grateful for", pt: "Tire 3 minutos de silêncio e escreva uma coisa pela qual é grato(a)" }, minimum: { en: "One quiet minute", pt: "Um minuto de silêncio" } },
  other: { id: "other_first", type: "decide", minutes: 3, title: { en: "Write what 'done' looks like for this goal in one sentence", pt: "Escreva numa frase como é 'missão cumprida' para essa meta" }, minimum: { en: "Write 3 words about it", pt: "Escreva 3 palavras sobre isso" } },
};

/** Starter sequence for the first 2 weeks (warm-up). The weekly re-plan pulls the next ones. */
export const TASK_LIBRARY: Record<Track, TaskTemplate[]> = {
  job: [
    { id: "job_resume_start", type: "do", minutes: 15, title: { en: "Start your resume: contact info and your last job", pt: "Comece seu currículo: contato e último emprego" }, minimum: { en: "Add your contact info", pt: "Adicione seus contatos" }, tool: "resume" },
    { id: "job_learn_ats", type: "learn", minutes: 3, title: { en: "Watch: how recruiters read a resume in 7 seconds", pt: "Assista: como recrutadores leem um currículo em 7 segundos" }, minimum: { en: "Watch the first minute", pt: "Assista o primeiro minuto" }, tool: "lesson" },
    { id: "job_resume_finish", type: "do", minutes: 15, title: { en: "Finish your resume: skills and 3 results with numbers", pt: "Termine o currículo: habilidades e 3 resultados com números" }, minimum: { en: "Write one result with a number", pt: "Escreva um resultado com número" }, tool: "resume" },
    { id: "job_linkedin", type: "do", minutes: 10, title: { en: "Update your LinkedIn headline to the role you want", pt: "Atualize o título do LinkedIn para o cargo que você quer" }, minimum: { en: "Change just the headline", pt: "Mude só o título" } },
    { id: "job_search", type: "do", minutes: 15, title: { en: "Find 5 openings that match your target role", pt: "Encontre 5 vagas que combinam com o cargo que você quer" }, minimum: { en: "Find 1 opening", pt: "Encontre 1 vaga" }, tool: "jobapply" },
    { id: "job_apply_1", type: "do", minutes: 15, title: { en: "Send your first tailored application", pt: "Envie sua primeira candidatura personalizada" }, minimum: { en: "Open the application and fill your name", pt: "Abra a candidatura e preencha seu nome" }, tool: "jobapply" },
    { id: "job_referral", type: "do", minutes: 5, title: { en: "Message one person who could refer you", pt: "Mande mensagem para uma pessoa que pode te indicar" }, minimum: { en: "Write their name down", pt: "Anote o nome dela" } },
    { id: "job_reflect", type: "reflect", minutes: 3, title: { en: "What's your strongest selling point? Write it in one line", pt: "Qual é o seu maior diferencial? Escreva numa linha" }, minimum: { en: "Write one word", pt: "Escreva uma palavra" } },
    { id: "job_apply_2", type: "do", minutes: 15, title: { en: "Send 2 more applications", pt: "Envie mais 2 candidaturas" }, minimum: { en: "Send 1", pt: "Envie 1" }, tool: "jobapply" },
    { id: "job_interview_prep", type: "learn", minutes: 5, title: { en: "Practice 'tell me about yourself' out loud", pt: "Treine em voz alta o 'fale sobre você'" }, minimum: { en: "Say the first sentence", pt: "Fale a primeira frase" }, tool: "lesson" },
  ],
  start_business: [
    { id: "sb_offer", type: "decide", minutes: 10, title: { en: "Define your first offer: what, for whom, and the price", pt: "Defina sua primeira oferta: o quê, para quem e o preço" }, minimum: { en: "Write the price", pt: "Escreva o preço" } },
    { id: "sb_learn_validate", type: "learn", minutes: 3, title: { en: "Watch: sell before you build", pt: "Assista: venda antes de construir" }, minimum: { en: "Watch 1 minute", pt: "Assista 1 minuto" }, tool: "lesson" },
    { id: "sb_list", type: "do", minutes: 10, title: { en: "List 20 people who might need this", pt: "Liste 20 pessoas que podem precisar disso" }, minimum: { en: "List 3", pt: "Liste 3" } },
    { id: "sb_site", type: "do", minutes: 20, title: { en: "Put up your one-page site", pt: "Coloque no ar o seu site de uma página" }, minimum: { en: "Pick the site name", pt: "Escolha o nome do site" }, tool: "site" },
    { id: "sb_msg_3", type: "do", minutes: 10, title: { en: "Message 3 people from your list about your offer", pt: "Mande mensagem para 3 pessoas da lista sobre sua oferta" }, minimum: { en: "Message 1", pt: "Mande para 1" } },
    { id: "sb_reflect", type: "reflect", minutes: 3, title: { en: "What did people say? Write the one objection you heard", pt: "O que as pessoas disseram? Anote a objeção que ouviu" }, minimum: { en: "Write one word", pt: "Escreva uma palavra" } },
    { id: "sb_post", type: "do", minutes: 10, title: { en: "Post about your offer where your people are", pt: "Publique sua oferta onde seu público está" }, minimum: { en: "Write the post draft", pt: "Escreva o rascunho" } },
    { id: "sb_track", type: "track", minutes: 2, title: { en: "Log conversations and sales so far", pt: "Anote conversas e vendas até agora" }, minimum: { en: "Log one number", pt: "Anote um número" } },
  ],
  grow_business: [
    { id: "gb_google", type: "do", minutes: 15, title: { en: "Claim or update your Google Business profile", pt: "Reivindique ou atualize seu perfil no Google" }, minimum: { en: "Open the profile", pt: "Abra o perfil" } },
    { id: "gb_reviews", type: "do", minutes: 10, title: { en: "Ask 3 happy clients for a review", pt: "Peça avaliação a 3 clientes satisfeitos" }, minimum: { en: "Ask 1", pt: "Peça para 1" } },
    { id: "gb_learn_offer", type: "learn", minutes: 3, title: { en: "Watch: the irresistible offer in 3 minutes", pt: "Assista: a oferta irresistível em 3 minutos" }, minimum: { en: "Watch 1 minute", pt: "Assista 1 minuto" }, tool: "lesson" },
    { id: "gb_past_clients", type: "do", minutes: 15, title: { en: "Message 5 past clients with a come-back offer", pt: "Mande para 5 clientes antigos uma oferta de retorno" }, minimum: { en: "Message 1", pt: "Mande para 1" } },
    { id: "gb_site", type: "do", minutes: 20, title: { en: "Refresh your website's first screen", pt: "Renove a primeira tela do seu site" }, minimum: { en: "Rewrite the headline", pt: "Reescreva o título" }, tool: "site" },
    { id: "gb_prospect", type: "do", minutes: 15, title: { en: "Reach out to 5 new prospects", pt: "Entre em contato com 5 novos potenciais clientes" }, minimum: { en: "Reach out to 1", pt: "Fale com 1" } },
    { id: "gb_track", type: "track", minutes: 2, title: { en: "Log this week's new clients and revenue", pt: "Anote os clientes novos e o faturamento da semana" }, minimum: { en: "Log one number", pt: "Anote um número" } },
    { id: "gb_reflect", type: "reflect", minutes: 3, title: { en: "Where did your best client come from? Do more of that", pt: "De onde veio seu melhor cliente? Faça mais disso" }, minimum: { en: "Write the source", pt: "Anote a origem" } },
  ],
  debt: [
    { id: "debt_budget", type: "do", minutes: 15, title: { en: "Write your monthly income and fixed bills", pt: "Anote sua renda mensal e contas fixas" }, minimum: { en: "Write your income", pt: "Anote sua renda" } },
    { id: "debt_learn_snowball", type: "learn", minutes: 3, title: { en: "Watch: snowball vs. avalanche, pick yours", pt: "Assista: bola de neve vs. avalanche, escolha a sua" }, minimum: { en: "Watch 1 minute", pt: "Assista 1 minuto" }, tool: "lesson" },
    { id: "debt_order", type: "decide", minutes: 5, title: { en: "Put your debts in payoff order", pt: "Coloque suas dívidas na ordem de quitação" }, minimum: { en: "Pick the first one", pt: "Escolha a primeira" } },
    { id: "debt_cut", type: "do", minutes: 10, title: { en: "Find one subscription or expense to cut", pt: "Encontre uma assinatura ou gasto para cortar" }, minimum: { en: "Look at last week's spending", pt: "Olhe os gastos da semana passada" } },
    { id: "debt_autopay", type: "do", minutes: 10, title: { en: "Set autopay for every minimum payment", pt: "Coloque débito automático nos pagamentos mínimos" }, minimum: { en: "Set it for one", pt: "Coloque em uma" } },
    { id: "debt_call", type: "do", minutes: 15, title: { en: "Call one creditor and ask for a lower rate or a deal", pt: "Ligue para um credor e peça juros menores ou um acordo" }, minimum: { en: "Find their number", pt: "Ache o telefone" } },
    { id: "debt_track", type: "track", minutes: 2, title: { en: "Log your total balance this week", pt: "Anote o saldo total da dívida desta semana" }, minimum: { en: "Log one balance", pt: "Anote um saldo" } },
    { id: "debt_reflect", type: "reflect", minutes: 3, title: { en: "What will you do with the money once you're free?", pt: "O que você vai fazer com o dinheiro quando estiver livre?" }, minimum: { en: "Write one word", pt: "Escreva uma palavra" } },
  ],
  home: [
    { id: "home_credit", type: "do", minutes: 10, title: { en: "Check your credit score for free", pt: "Consulte seu score de crédito de graça" }, minimum: { en: "Open the credit app", pt: "Abra o app de crédito" } },
    { id: "home_account", type: "do", minutes: 10, title: { en: "Open a separate savings account for the house", pt: "Abra uma conta separada para a casa" }, minimum: { en: "Pick the bank", pt: "Escolha o banco" } },
    { id: "home_learn", type: "learn", minutes: 3, title: { en: "Watch: the home-buying steps in 3 minutes", pt: "Assista: as etapas da compra da casa em 3 minutos" }, minimum: { en: "Watch 1 minute", pt: "Assista 1 minuto" }, tool: "lesson" },
    { id: "home_auto", type: "do", minutes: 5, title: { en: "Set an automatic transfer on payday", pt: "Programe uma transferência automática no dia do pagamento" }, minimum: { en: "Pick the amount", pt: "Escolha o valor" } },
    { id: "home_budget", type: "decide", minutes: 10, title: { en: "Decide your max monthly payment", pt: "Decida a parcela máxima que cabe no mês" }, minimum: { en: "Write a first guess", pt: "Escreva um primeiro palpite" } },
    { id: "home_track", type: "track", minutes: 2, title: { en: "Log your house fund balance", pt: "Anote o saldo do fundo da casa" }, minimum: { en: "Log it", pt: "Anote" } },
  ],
  health: [
    { id: "health_walk10", type: "do", minutes: 10, title: { en: "Walk 10 minutes", pt: "Caminhe 10 minutos" }, minimum: { en: "Walk 2 minutes", pt: "Caminhe 2 minutos" } },
    { id: "health_water", type: "do", minutes: 2, title: { en: "Drink a full glass of water before breakfast", pt: "Beba um copo cheio de água antes do café" }, minimum: { en: "Drink a few sips", pt: "Beba uns goles" } },
    { id: "health_sleep", type: "decide", minutes: 3, title: { en: "Pick a bedtime and set a reminder 30 min before", pt: "Escolha um horário de dormir e um lembrete 30 min antes" }, minimum: { en: "Pick the bedtime", pt: "Escolha o horário" } },
    { id: "health_walk15", type: "do", minutes: 15, title: { en: "Walk 15 minutes", pt: "Caminhe 15 minutos" }, minimum: { en: "Walk 2 minutes", pt: "Caminhe 2 minutos" } },
    { id: "health_track", type: "track", minutes: 1, title: { en: "Log your energy today (1–5)", pt: "Anote sua energia hoje (1–5)" }, minimum: { en: "Log it", pt: "Anote" } },
  ],
  english: [
    { id: "eng_lesson1", type: "practice", minutes: 8, title: { en: "Speaking practice: 10 cards", pt: "Prática de fala: 10 cards" }, minimum: { en: "Do 2 cards", pt: "Faça 2 cards" }, tool: "english" },
    { id: "eng_lesson2", type: "practice", minutes: 8, title: { en: "Speaking practice: 10 cards", pt: "Prática de fala: 10 cards" }, minimum: { en: "Do 2 cards", pt: "Faça 2 cards" }, tool: "english" },
    { id: "eng_review", type: "practice", minutes: 5, title: { en: "Review the words you missed", pt: "Revise as palavras que errou" }, minimum: { en: "Review 2", pt: "Revise 2" }, tool: "english" },
  ],
  family: [
    { id: "fam_time", type: "do", minutes: 30, title: { en: "Your phone-free family hour", pt: "Sua hora em família sem celular" }, minimum: { en: "10 minutes, phones away", pt: "10 minutos, celulares longe" } },
    { id: "fam_msg", type: "do", minutes: 3, title: { en: "Send a kind message to someone you love", pt: "Mande uma mensagem carinhosa para alguém que você ama" }, minimum: { en: "Send an emoji", pt: "Mande um emoji" } },
    { id: "fam_plan", type: "decide", minutes: 5, title: { en: "Plan this month's family outing", pt: "Planeje o passeio em família do mês" }, minimum: { en: "Pick the date", pt: "Escolha a data" } },
  ],
  faith: [
    { id: "faith_morning", type: "reflect", minutes: 10, title: { en: "10 minutes of morning practice", pt: "10 minutos de prática pela manhã" }, minimum: { en: "One minute", pt: "Um minuto" } },
    { id: "faith_read", type: "learn", minutes: 10, title: { en: "Read one chapter of your reading plan", pt: "Leia um capítulo do seu plano de leitura" }, minimum: { en: "Read one verse/paragraph", pt: "Leia um versículo/parágrafo" } },
  ],
  other: [
    { id: "other_step1", type: "do", minutes: 15, title: { en: "Take the first concrete step", pt: "Dê o primeiro passo concreto" }, minimum: { en: "Do 2 minutes of it", pt: "Faça 2 minutos disso" } },
    { id: "other_learn", type: "learn", minutes: 10, title: { en: "Learn one thing that moves this forward", pt: "Aprenda uma coisa que faça isso avançar" }, minimum: { en: "Read for 2 minutes", pt: "Leia por 2 minutos" } },
    { id: "other_track", type: "track", minutes: 2, title: { en: "Log your progress this week", pt: "Anote seu progresso da semana" }, minimum: { en: "Log one number", pt: "Anote um número" } },
  ],
};
