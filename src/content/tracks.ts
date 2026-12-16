import type { Track } from "@/domain/types";
import type { Option, Question, T } from "./types";

export interface TrackContent {
  card: { title: T; icon: string; sub: T };
  /** Skeleton: tap options for "where are you now" and "what done looks like on Dec 31". */
  now: Option[];
  done: Option[];
  tried: Option[];
  have: Option[];
  /** Track-specific questions (2–4). */
  specific: Question[];
  /** WOOP: track-specific obstacles → default if-then plan. */
  obstacles: { id: string; label: T; ifThen: T }[];
  /** Floor / target / stretch copy. {placeholders} filled from plan facts. */
  levels: { floor: T; target: T; stretch: T };
  /** Quarterly milestones at target level (Q1..Q4 of the goal's active time). */
  milestones: [T, T, T, T];
}

const COMMON_OBSTACLES = {
  tired: { id: "tired", label: { en: "I get home exhausted", pt: "Chego em casa exausto(a)" }, ifThen: { en: "If I get home exhausted, then I do the 2-minute version.", pt: "Se eu chegar exausto(a), então faço a versão de 2 minutos." } },
  forget: { id: "forget", label: { en: "I forget / life gets busy", pt: "Eu esqueço / a vida aperta" }, ifThen: { en: "If I haven't done it by 8 pm, then I do it before I pick up my phone for anything else.", pt: "Se até as 20h eu não fiz, então faço antes de pegar o celular pra qualquer outra coisa." } },
  doubt: { id: "doubt", label: { en: "I start doubting myself", pt: "Começo a duvidar de mim" }, ifThen: { en: "If I start doubting myself, then I re-read my why and do just the first step.", pt: "Se eu começar a duvidar de mim, então releio o meu porquê e faço só o primeiro passo." } },
  miss: { id: "miss", label: { en: "I miss a day and give up", pt: "Falho um dia e desisto" }, ifThen: { en: "If I miss a day, then I never miss twice: tomorrow I do the minimum version.", pt: "Se eu falhar um dia, então nunca falho dois: amanhã faço a versão mínima." } },
};

export const TRACK_CONTENT: Record<Track, TrackContent> = {
  job: {
    card: { icon: "track-job", title: { en: "New job or better income", pt: "Novo emprego ou renda melhor" }, sub: { en: "Land the role, get the raise", pt: "Conquistar a vaga, o aumento" } },
    now: [
      { id: "unemployed", label: { en: "Out of work", pt: "Sem trabalho" } },
      { id: "unhappy", label: { en: "Employed but want out", pt: "Empregado(a), mas quero sair" } },
      { id: "underpaid", label: { en: "Like my field, need more pay", pt: "Gosto da área, preciso ganhar mais" } },
      { id: "switch", label: { en: "Want to change careers", pt: "Quero mudar de carreira" } },
      { id: "part_time", label: { en: "Part-time, want full-time", pt: "Meio período, quero integral" } },
    ],
    done: [
      { id: "new_job", label: { en: "Working in a new job", pt: "Trabalhando num emprego novo" } },
      { id: "raise", label: { en: "A raise or promotion", pt: "Aumento ou promoção" } },
      { id: "career_switch", label: { en: "Working in a new field", pt: "Trabalhando numa área nova" } },
      { id: "side_income", label: { en: "Extra income on the side", pt: "Renda extra por fora" } },
      { id: "big_leap", label: { en: "A big leap in role and pay", pt: "Um salto grande de cargo e salário" } },
    ],
    tried: [
      { id: "applied_no_answer", label: { en: "Applied, no answers", pt: "Mandei currículo, sem resposta" } },
      { id: "interviews_no_offer", label: { en: "Interviews, no offer", pt: "Entrevistas, sem proposta" } },
      { id: "never_started", label: { en: "Never really started", pt: "Nunca comecei de verdade" } },
      { id: "asked_no_raise", label: { en: "Asked, didn't get it", pt: "Pedi, não consegui" } },
      { id: "courses_stuck", label: { en: "Took courses, still stuck", pt: "Fiz cursos, continuo parado(a)" } },
      { id: "no_direction", label: { en: "Not sure what to aim for", pt: "Não sei bem o que buscar" } },
    ],
    have: [
      { id: "resume", label: { en: "A resume", pt: "Um currículo" } },
      { id: "linkedin", label: { en: "LinkedIn profile", pt: "Perfil no LinkedIn" } },
      { id: "degree", label: { en: "Degree / certificate", pt: "Diploma / certificado" } },
      { id: "contacts", label: { en: "People who could refer me", pt: "Pessoas que podem me indicar" } },
      { id: "experience", label: { en: "Years of experience", pt: "Anos de experiência" } },
    ],
    specific: [
      { id: "role", kind: "text", prompt: { en: "What role are you aiming for?", pt: "Qual cargo você quer?" }, placeholder: { en: "e.g. Medical assistant, Sales manager", pt: "ex.: Auxiliar administrativo, Gerente de vendas" } },
      { id: "resume_ready", kind: "single", prompt: { en: "Is your resume ready?", pt: "Seu currículo está pronto?" }, options: [
        { id: "yes", label: { en: "Yes, up to date", pt: "Sim, atualizado" } },
        { id: "old", label: { en: "I have an old one", pt: "Tenho um antigo" } },
        { id: "no", label: { en: "No resume", pt: "Não tenho" } },
      ] },
      { id: "work_auth", kind: "single", optional: true, prompt: { en: "Are you authorized to work in the US?", pt: "Você tem autorização para trabalhar nos EUA?" }, help: { en: "Optional. Only used to pick the right job tasks.", pt: "Opcional. Só usamos para escolher as tarefas certas." }, options: [
        { id: "yes", label: { en: "Yes", pt: "Sim" }, editions: ["us"] },
        { id: "no", label: { en: "Not yet", pt: "Ainda não" }, editions: ["us"] },
        { id: "skip", label: { en: "Prefer not to say", pt: "Prefiro não dizer" }, editions: ["us"] },
      ] },
    ],
    obstacles: [
      { id: "rejection", label: { en: "Rejection gets to me", pt: "A rejeição me derruba" }, ifThen: { en: "If I get a 'no', then I send one more application that same day.", pt: "Se eu receber um 'não', então mando mais uma candidatura no mesmo dia." } },
      { id: "no_time_search", label: { en: "No time to search", pt: "Sem tempo para procurar" }, ifThen: { en: "If I have no time, then I do one 10-minute application on my lunch break.", pt: "Se eu estiver sem tempo, então faço uma candidatura de 10 minutos no almoço." } },
      COMMON_OBSTACLES.doubt, COMMON_OBSTACLES.tired,
    ],
    levels: {
      floor: { en: "Resume ready and 20 strong applications sent", pt: "Currículo pronto e 20 candidaturas fortes enviadas" },
      target: { en: "Offer signed for {role}", pt: "Proposta assinada para {role}" },
      stretch: { en: "Offer for {role} paying 20% more than today", pt: "Proposta para {role} pagando 20% a mais que hoje" },
    },
    milestones: [
      { en: "Resume + LinkedIn ready, first 10 applications", pt: "Currículo + LinkedIn prontos, 10 primeiras candidaturas" },
      { en: "First interviews done", pt: "Primeiras entrevistas feitas" },
      { en: "Offer in hand", pt: "Proposta em mãos" },
      { en: "Settled in the new role", pt: "Firme na nova vaga" },
    ],
  },

  start_business: {
    card: { icon: "track-start_business", title: { en: "Start a business", pt: "Abrir um negócio" }, sub: { en: "From idea to first customer", pt: "Da ideia ao primeiro cliente" } },
    now: [
      { id: "no_idea", label: { en: "No idea yet", pt: "Ainda sem ideia" } },
      { id: "idea", label: { en: "I have an idea", pt: "Tenho uma ideia" } },
      { id: "started_small", label: { en: "Started, no steady sales", pt: "Comecei, sem vendas constantes" } },
    ],
    done: [
      { id: "first_customer", label: { en: "First paying customers", pt: "Primeiros clientes pagantes" } },
      { id: "side_income", label: { en: "Steady side income", pt: "Renda extra constante" } },
      { id: "replace_income", label: { en: "Replace my job income", pt: "Substituir meu salário" } },
      { id: "startup", label: { en: "Build a startup that scales", pt: "Construir uma startup que escala" } },
    ],
    tried: [
      { id: "never_started", label: { en: "Never got started", pt: "Nunca saí do lugar" } },
      { id: "no_customers", label: { en: "Couldn't find customers", pt: "Não achei clientes" } },
      { id: "no_money", label: { en: "Lacked money", pt: "Faltou dinheiro" } },
      { id: "gave_up", label: { en: "Started and gave up", pt: "Comecei e desisti" } },
      { id: "no_time_job", label: { en: "Too busy with my job", pt: "Sem tempo por causa do trabalho" } },
    ],
    have: [
      { id: "skill", label: { en: "A skill people pay for", pt: "Uma habilidade que as pessoas pagam" } },
      { id: "audience", label: { en: "Followers / network", pt: "Seguidores / rede de contatos" } },
      { id: "savings", label: { en: "Some savings to invest", pt: "Uma reserva para investir" } },
      { id: "partner", label: { en: "A partner", pt: "Um sócio" } },
    ],
    specific: [
      { id: "idea_text", kind: "text", optional: true, prompt: { en: "What's the idea (or the skill you'd sell)?", pt: "Qual é a ideia (ou a habilidade que você venderia)?" }, placeholder: { en: "e.g. House cleaning, cakes, bookkeeping", pt: "ex.: Faxina, bolos, contabilidade" } },
      { id: "biz_name", kind: "text", optional: true, prompt: { en: "Does it have a name? (optional)", pt: "Ele tem um nome? (opcional)" }, help: { en: "We'll use it to show you a preview of your website.", pt: "Vamos usar para mostrar uma prévia do seu site." }, placeholder: { en: "e.g. Rosa's Cleaning", pt: "ex.: Bolos da Rosa" } },
      { id: "biz_model", kind: "single", prompt: { en: "Who would you sell to?", pt: "Para quem você venderia?" }, options: [
        { id: "b2c", label: { en: "People / households", pt: "Pessoas / famílias" } },
        { id: "b2b", label: { en: "Other businesses", pt: "Outras empresas" } },
        { id: "unsure", label: { en: "Not sure yet", pt: "Ainda não sei" } },
      ] },
      { id: "scale", kind: "single", prompt: { en: "How big do you want this to be by the end of 2027?", pt: "Que tamanho você quer que isso tenha no fim de 2027?" }, options: [
        { id: "first", label: { en: "First paying customers", pt: "Primeiros clientes pagantes" } },
        { id: "side", label: { en: "Steady side income", pt: "Renda extra constante" } },
        { id: "replace", label: { en: "Replace my income", pt: "Substituir minha renda" } },
        { id: "startup", label: { en: "A company that scales (team, investors)", pt: "Uma empresa que escala (time, investidores)" } },
      ] },
    ],
    obstacles: [
      { id: "fear_selling", label: { en: "I'm shy about selling", pt: "Tenho vergonha de vender" }, ifThen: { en: "If I feel shy about selling, then I send one message to someone I already know.", pt: "Se bater vergonha de vender, então mando uma mensagem para alguém que já conheço." } },
      { id: "perfection", label: { en: "I wait until it's perfect", pt: "Espero ficar perfeito" }, ifThen: { en: "If I catch myself polishing, then I ship the 'good enough' version today.", pt: "Se eu me pegar só ajeitando, então publico a versão 'boa o suficiente' hoje." } },
      COMMON_OBSTACLES.tired, COMMON_OBSTACLES.miss,
    ],
    levels: {
      floor: { en: "Offer defined, site live, first sale", pt: "Oferta definida, site no ar, primeira venda" },
      target: { en: "10 paying customers", pt: "10 clientes pagantes" },
      stretch: { en: "Steady monthly income from the business", pt: "Renda mensal constante com o negócio" },
    },
    milestones: [
      { en: "Offer and price defined, site live", pt: "Oferta e preço definidos, site no ar" },
      { en: "First paying customer", pt: "Primeiro cliente pagante" },
      { en: "5 customers, first reviews", pt: "5 clientes, primeiras avaliações" },
      { en: "10 customers, repeatable sales", pt: "10 clientes, vendas que se repetem" },
    ],
  },

  grow_business: {
    card: { icon: "track-grow_business", title: { en: "Grow a business", pt: "Crescer um negócio" }, sub: { en: "More customers, more revenue", pt: "Mais clientes, mais faturamento" } },
    now: [
      { id: "few_clients", label: { en: "A few clients, inconsistent", pt: "Poucos clientes, sem constância" } },
      { id: "steady", label: { en: "Steady but stuck", pt: "Estável, mas parado" } },
      { id: "overwhelmed", label: { en: "Busy but not profitable", pt: "Muito trabalho, pouco lucro" } },
    ],
    done: [
      { id: "double", label: { en: "Double my revenue", pt: "Dobrar o faturamento" } },
      { id: "more_clients", label: { en: "More steady clients", pt: "Mais clientes fixos" } },
      { id: "first_hire", label: { en: "Make my first hire", pt: "Contratar a primeira pessoa" } },
      { id: "online", label: { en: "Get found online", pt: "Ser encontrado(a) na internet" } },
      { id: "scale_10x", label: { en: "Grow 10x or more", pt: "Crescer 10x ou mais" } },
      { id: "raise", label: { en: "Raise investment", pt: "Captar investimento" } },
    ],
    tried: [
      { id: "social", label: { en: "Posted on social, little result", pt: "Postei nas redes, pouco resultado" } },
      { id: "ads", label: { en: "Paid ads, lost money", pt: "Anúncios pagos, perdi dinheiro" } },
      { id: "word_of_mouth", label: { en: "Only word of mouth", pt: "Só boca a boca" } },
      { id: "nothing", label: { en: "Haven't tried much", pt: "Não tentei muita coisa" } },
    ],
    have: [
      { id: "website", label: { en: "A website", pt: "Um site" } },
      { id: "google", label: { en: "Google Business profile", pt: "Perfil no Google" } },
      { id: "reviews", label: { en: "Good reviews", pt: "Boas avaliações" } },
      { id: "client_list", label: { en: "A list of past clients", pt: "Lista de clientes antigos" } },
    ],
    specific: [
      { id: "biz_type", kind: "text", prompt: { en: "What does your business do?", pt: "O que o seu negócio faz?" }, placeholder: { en: "e.g. Pool cleaning in Orlando", pt: "ex.: Salão de beleza em Campinas" } },
      { id: "biz_name", kind: "text", optional: true, prompt: { en: "Does it have a name? (optional)", pt: "Ele tem um nome? (opcional)" }, help: { en: "We'll use it to show you a preview of your website.", pt: "Vamos usar para mostrar uma prévia do seu site." }, placeholder: { en: "e.g. Rosa's Cleaning", pt: "ex.: Bolos da Rosa" } },
      { id: "biz_model", kind: "single", prompt: { en: "Who are your customers?", pt: "Quem são seus clientes?" }, options: [
        { id: "b2c", label: { en: "Homeowners / people", pt: "Pessoas / famílias" } },
        { id: "b2b", label: { en: "Other businesses", pt: "Outras empresas" } },
        { id: "both", label: { en: "Both", pt: "Os dois" } },
      ] },
      { id: "monthly_clients", kind: "single", prompt: { en: "New clients in a typical month?", pt: "Clientes novos num mês normal?" }, options: [
        { id: "0_2", label: { en: "0–2", pt: "0–2" } },
        { id: "3_10", label: { en: "3–10", pt: "3–10" } },
        { id: "10_plus", label: { en: "More than 10", pt: "Mais de 10" } },
      ] },
      { id: "scale", kind: "single", prompt: { en: "How much do you want to grow revenue in 2027?", pt: "Quanto você quer crescer o faturamento em 2027?" }, help: { en: "Aim as high as you really want. The plan breaks it into quarters.", pt: "Mire tão alto quanto você quer de verdade. O plano divide em trimestres." }, options: [
        { id: "steady", label: { en: "+25–50%", pt: "+25–50%" } },
        { id: "double", label: { en: "Double it", pt: "Dobrar" } },
        { id: "x3_5", label: { en: "3–5x", pt: "3–5x" } },
        { id: "x10", label: { en: "10x", pt: "10x" } },
        { id: "x100", label: { en: "100x or more", pt: "100x ou mais" } },
      ] },
    ],
    obstacles: [
      { id: "no_time_marketing", label: { en: "Too busy working to market", pt: "Ocupado(a) demais para divulgar" }, ifThen: { en: "If the day is packed, then I send one follow-up message before closing up.", pt: "Se o dia estiver cheio, então mando uma mensagem de retorno antes de fechar." } },
      { id: "dont_know_what", label: { en: "Don't know what works", pt: "Não sei o que funciona" }, ifThen: { en: "If I don't know what to do, then I do today's task exactly as written.", pt: "Se eu não souber o que fazer, então faço a tarefa do dia exatamente como está." } },
      COMMON_OBSTACLES.tired, COMMON_OBSTACLES.miss,
    ],
    levels: {
      floor: { en: "A steady flow of 2 new clients a month", pt: "Fluxo constante de 2 clientes novos por mês" },
      target: { en: "Revenue up 50% vs. 2026", pt: "Faturamento 50% maior que em 2026" },
      stretch: { en: "Double the 2026 revenue", pt: "Dobrar o faturamento de 2026" },
    },
    milestones: [
      { en: "Site, Google profile and offer sharpened", pt: "Site, perfil no Google e oferta afiados" },
      { en: "A weekly prospecting routine running", pt: "Rotina semanal de prospecção rodando" },
      { en: "Referral and review system in place", pt: "Sistema de indicações e avaliações funcionando" },
      { en: "Revenue goal hit, plan for 2028", pt: "Meta de faturamento batida, plano para 2028" },
    ],
  },

  debt: {
    card: { icon: "track-debt", title: { en: "Get out of debt & organize money", pt: "Sair das dívidas e organizar o dinheiro" }, sub: { en: "A real payoff plan", pt: "Um plano real de quitação" } },
    now: [
      { id: "behind", label: { en: "Behind on payments", pt: "Com contas atrasadas" } },
      { id: "minimums", label: { en: "Paying minimums only", pt: "Pagando só o mínimo" } },
      { id: "no_budget", label: { en: "No idea where money goes", pt: "Não sei para onde vai o dinheiro" } },
      { id: "not_shrinking", label: { en: "Paying, but it's not going down", pt: "Pagando, mas não diminui" } },
    ],
    done: [
      { id: "debt_free", label: { en: "Debt-free", pt: "Sem dívidas" } },
      { id: "half", label: { en: "Debt cut in half", pt: "Dívida cortada pela metade" } },
      { id: "emergency", label: { en: "Emergency fund started", pt: "Reserva de emergência começada" } },
    ],
    tried: [
      { id: "budget_failed", label: { en: "Made a budget, didn't stick", pt: "Fiz orçamento, não durou" } },
      { id: "negotiated", label: { en: "Tried to negotiate", pt: "Tentei negociar" } },
      { id: "consolidation", label: { en: "Debt app / consolidation", pt: "App de dívidas / consolidação" } },
      { id: "nothing", label: { en: "Avoided looking", pt: "Evitei olhar" } },
    ],
    have: [
      { id: "steady_income", label: { en: "Steady income", pt: "Renda fixa" } },
      { id: "list", label: { en: "A list of what I owe", pt: "Uma lista do que devo" } },
      { id: "app", label: { en: "Banking app access", pt: "Acesso ao app do banco" } },
    ],
    specific: [
      { id: "owed", kind: "single", prompt: { en: "About how much do you owe in total?", pt: "Quanto você deve, mais ou menos, no total?" }, help: { en: "So we can calculate your debt-free date.", pt: "Para calcular a data em que você fica livre das dívidas." }, private: true, optionsByEdition: {
        us: [
          { id: "lt5k", label: { en: "Under $5k", pt: "Menos de $5 mil" } },
          { id: "5_15k", label: { en: "$5k–$15k", pt: "$5–15 mil" } },
          { id: "15_30k", label: { en: "$15k–$30k", pt: "$15–30 mil" } },
          { id: "30_60k", label: { en: "$30k–$60k", pt: "$30–60 mil" } },
          { id: "60k_plus", label: { en: "Over $60k", pt: "Mais de $60 mil" } },
        ],
        br: [
          { id: "lt5k", label: { en: "Under R$5k", pt: "Menos de R$5 mil" } },
          { id: "5_20k", label: { en: "R$5k–R$20k", pt: "R$5–20 mil" } },
          { id: "20_50k", label: { en: "R$20k–R$50k", pt: "R$20–50 mil" } },
          { id: "50_100k", label: { en: "R$50k–R$100k", pt: "R$50–100 mil" } },
          { id: "100k_plus", label: { en: "Over R$100k", pt: "Mais de R$100 mil" } },
        ],
      } },
      { id: "creditors", kind: "single", prompt: { en: "How many creditors?", pt: "Quantos credores?" }, options: [
        { id: "1", label: { en: "1", pt: "1" } }, { id: "2_3", label: { en: "2–3", pt: "2–3" } }, { id: "4_plus", label: { en: "4 or more", pt: "4 ou mais" } },
      ] },
    ],
    obstacles: [
      { id: "impulse", label: { en: "Impulse spending", pt: "Gastos por impulso" }, ifThen: { en: "If I want to buy something unplanned, then I wait 48 hours first.", pt: "Se eu quiser comprar algo fora do plano, então espero 48 horas antes." } },
      { id: "surprise_bills", label: { en: "Surprise expenses", pt: "Gastos inesperados" }, ifThen: { en: "If a surprise bill hits, then I pay the minimums and restart the plan next month, no guilt.", pt: "Se vier um gasto inesperado, então pago o mínimo e retomo o plano no mês seguinte, sem culpa." } },
      { id: "avoid", label: { en: "I avoid looking at it", pt: "Evito olhar" }, ifThen: { en: "If I want to avoid it, then I only open the app and log one number.", pt: "Se der vontade de fugir, então só abro o app e anoto um número." } },
      COMMON_OBSTACLES.miss,
    ],
    levels: {
      floor: { en: "Paying {floor}/month: about {leftFloor} left by Dec 31", pt: "Pagando {floor}/mês: cerca de {leftFloor} restantes em 31/12" },
      target: { en: "Paying {target}/month: about {leftTarget} left by Dec 31", pt: "Pagando {target}/mês: cerca de {leftTarget} restantes em 31/12" },
      stretch: { en: "Paying {stretch}/month: about {leftStretch} left by Dec 31", pt: "Pagando {stretch}/mês: cerca de {leftStretch} restantes em 31/12" },
    },
    milestones: [
      { en: "Every debt listed, budget set, first extra payment", pt: "Todas as dívidas listadas, orçamento feito, primeiro pagamento extra" },
      { en: "Smallest debt paid off", pt: "Menor dívida quitada" },
      { en: "Half-way mark on the payoff plan", pt: "Metade do plano de quitação" },
      { en: "Year goal reached, emergency fund started", pt: "Meta do ano batida, reserva começada" },
    ],
  },

  home: {
    card: { icon: "track-home", title: { en: "Buy a home", pt: "Comprar a casa própria" }, sub: { en: "Credit, savings, keys", pt: "Crédito, poupança, chaves" } },
    now: [
      { id: "starting", label: { en: "Just starting to think", pt: "Começando a pensar" } },
      { id: "saving", label: { en: "Saving already", pt: "Já guardando dinheiro" } },
      { id: "credit_issue", label: { en: "Credit needs work", pt: "Crédito precisa melhorar" } },
    ],
    done: [
      { id: "keys", label: { en: "Keys in hand", pt: "Chaves na mão" } },
      { id: "preapproved", label: { en: "Pre-approved, ready to buy", pt: "Crédito aprovado, pronto(a) para comprar" } },
      { id: "down_saved", label: { en: "Down payment saved", pt: "Entrada guardada" } },
    ],
    tried: [
      { id: "denied", label: { en: "Got denied", pt: "Fui recusado(a)" } },
      { id: "cant_save", label: { en: "Couldn't save", pt: "Não consegui guardar" } },
      { id: "confused", label: { en: "Process confused me", pt: "O processo me confundiu" } },
      { id: "where_start", label: { en: "Didn't know where to start", pt: "Não sabia por onde começar" } },
    ],
    have: [
      { id: "savings", label: { en: "Some savings", pt: "Alguma poupança" } },
      { id: "good_credit", label: { en: "Good credit", pt: "Bom crédito / nome limpo" } },
      { id: "steady_income", label: { en: "2+ years steady income", pt: "2+ anos de renda estável" } },
      { id: "fgts", label: { en: "FGTS balance", pt: "Saldo de FGTS" }, editions: ["br"] },
    ],
    specific: [
      { id: "down", kind: "single", prompt: { en: "Down payment you'll need (roughly)?", pt: "De quanto precisa de entrada (mais ou menos)?" }, optionsByEdition: {
        us: [
          { id: "lt10k", label: { en: "Under $10k", pt: "Menos de $10 mil" } }, { id: "10_25k", label: { en: "$10k–$25k", pt: "$10–25 mil" } },
          { id: "25_50k", label: { en: "$25k–$50k", pt: "$25–50 mil" } }, { id: "50k_plus", label: { en: "Over $50k", pt: "Mais de $50 mil" } },
        ],
        br: [
          { id: "lt30k", label: { en: "Under R$30k", pt: "Menos de R$30 mil" } }, { id: "30_80k", label: { en: "R$30k–R$80k", pt: "R$30–80 mil" } },
          { id: "80_150k", label: { en: "R$80k–R$150k", pt: "R$80–150 mil" } }, { id: "150k_plus", label: { en: "Over R$150k", pt: "Mais de R$150 mil" } },
        ],
      } },
      { id: "saved", kind: "single", prompt: { en: "Saved so far?", pt: "Quanto já guardou?" }, help: { en: "So we can calculate your down-payment date.", pt: "Para calcular quando você tem a entrada." }, private: true, optionsByEdition: {
        us: [ { id: "0", label: { en: "Nothing yet", pt: "Nada ainda" } }, { id: "lt2k", label: { en: "Under $2k", pt: "Menos de $2 mil" } }, { id: "2_10k", label: { en: "$2k–$10k", pt: "$2–10 mil" } }, { id: "10k_plus", label: { en: "Over $10k", pt: "Mais de $10 mil" } } ],
        br: [ { id: "0", label: { en: "Nothing yet", pt: "Nada ainda" } }, { id: "lt5k", label: { en: "Under R$5k", pt: "Menos de R$5 mil" } }, { id: "5_20k", label: { en: "R$5k–R$20k", pt: "R$5–20 mil" } }, { id: "20k_plus", label: { en: "Over R$20k", pt: "Mais de R$20 mil" } } ],
      } },
      { id: "credit", kind: "single", prompt: { en: "Your credit right now?", pt: "Seu crédito hoje?" }, private: true, optionsByEdition: {
        us: [ { id: "good", label: { en: "Good (680+)", pt: "Bom (680+)" } }, { id: "fair", label: { en: "Fair (600–680)", pt: "Regular (600–680)" } }, { id: "poor", label: { en: "Needs work / unknown", pt: "Precisa melhorar / não sei" } } ],
        br: [ { id: "good", label: { en: "Clean name, good score", pt: "Nome limpo, score bom" } }, { id: "fair", label: { en: "Clean, low score", pt: "Nome limpo, score baixo" } }, { id: "poor", label: { en: "Name dirty / unknown", pt: "Nome sujo / não sei" } } ],
      } },
    ],
    obstacles: [
      { id: "spend_savings", label: { en: "I dip into savings", pt: "Mexo na poupança" }, ifThen: { en: "If I'm tempted to use the house fund, then I move it to a separate account the same day I get paid.", pt: "Se der vontade de usar o dinheiro da casa, então transfiro para outra conta no dia do pagamento." } },
      COMMON_OBSTACLES.doubt, COMMON_OBSTACLES.forget, COMMON_OBSTACLES.miss,
    ],
    levels: {
      floor: { en: "Saving {floor}/month: about {savedFloor} saved by Dec 31", pt: "Guardando {floor}/mês: cerca de {savedFloor} guardados em 31/12" },
      target: { en: "Saving {target}/month: about {savedTarget} saved by Dec 31", pt: "Guardando {target}/mês: cerca de {savedTarget} guardados em 31/12" },
      stretch: { en: "Saving {stretch}/month: about {savedStretch} saved by Dec 31", pt: "Guardando {stretch}/mês: cerca de {savedStretch} guardados em 31/12" },
    },
    milestones: [
      { en: "Credit checked, savings account opened, auto-transfer on", pt: "Crédito consultado, conta separada aberta, transferência automática ligada" },
      { en: "Credit improved, savings on track", pt: "Crédito melhorando, poupança no ritmo" },
      { en: "Pre-approval conversation done", pt: "Conversa de pré-aprovação feita" },
      { en: "Year savings goal reached", pt: "Meta de poupança do ano batida" },
    ],
  },

  health: {
    card: { icon: "track-health", title: { en: "Health & energy", pt: "Saúde e energia" }, sub: { en: "Small daily habits", pt: "Pequenos hábitos diários" } },
    now: [
      { id: "sedentary", label: { en: "Barely move", pt: "Quase não me mexo" } },
      { id: "tired", label: { en: "Always tired", pt: "Sempre cansado(a)" } },
      { id: "on_off", label: { en: "On and off", pt: "Vai e volta" } },
      { id: "active", label: { en: "I'm active, want to level up", pt: "Sou ativo(a), quero subir o nível" } },
      { id: "recovering", label: { en: "Coming back from an injury / condition", pt: "Voltando de lesão / problema de saúde" } },
      { id: "weight", label: { en: "Want to lose weight", pt: "Quero perder peso" } },
    ],
    done: [
      { id: "routine", label: { en: "Exercise is a routine", pt: "Exercício virou rotina" } },
      { id: "energy", label: { en: "More energy every day", pt: "Mais energia no dia a dia" } },
      { id: "sleep", label: { en: "Sleeping well", pt: "Dormindo bem" } },
      { id: "milestone", label: { en: "Hit a fitness milestone (run a 5K…)", pt: "Bater uma meta física (correr 5 km…)" } },
      { id: "lose_weight", label: { en: "Lose weight / feel good in my body", pt: "Perder peso / me sentir bem no corpo" } },
    ],
    tried: [
      { id: "gym_quit", label: { en: "Joined a gym, quit", pt: "Entrei na academia, parei" } },
      { id: "too_much", label: { en: "Went too hard, burned out", pt: "Exagerei e desanimei" } },
      { id: "home_inconsistent", label: { en: "Work out at home, not consistently", pt: "Treino em casa, sem constância" } },
      { id: "diets", label: { en: "Diets that didn't last", pt: "Dietas que não duraram" } },
      { id: "apps", label: { en: "Apps / programs I dropped", pt: "Apps / programas que larguei" } },
      { id: "nothing", label: { en: "Haven't really tried", pt: "Não tentei de verdade" } },
    ],
    have: [
      { id: "shoes", label: { en: "Sneakers & a place to walk", pt: "Tênis e um lugar para caminhar" } },
      { id: "buddy", label: { en: "A workout buddy", pt: "Alguém para treinar junto" } },
      { id: "gym", label: { en: "Gym access", pt: "Acesso a academia" } },
    ],
    specific: [],
    obstacles: [COMMON_OBSTACLES.tired, COMMON_OBSTACLES.forget, COMMON_OBSTACLES.miss],
    levels: {
      floor: { en: "Move 10 minutes, 3 days a week", pt: "Mexer 10 minutos, 3 dias por semana" },
      target: { en: "Move 30 minutes, 4 days a week", pt: "Mexer 30 minutos, 4 dias por semana" },
      stretch: { en: "Move 30+ minutes, 5 days a week, plus a sleep routine", pt: "Mexer 30+ minutos, 5 dias por semana, e rotina de sono" },
    },
    milestones: [
      { en: "Walking habit 3x/week", pt: "Hábito de caminhar 3x/semana" },
      { en: "Up to 30 minutes, 4x/week", pt: "Chegar a 30 minutos, 4x/semana" },
      { en: "Sleep routine in place", pt: "Rotina de sono funcionando" },
      { en: "A full year of moving", pt: "Um ano inteiro se mexendo" },
    ],
  },

  english: {
    card: { icon: "track-english", title: { en: "Learn a new language", pt: "Aprender um novo idioma" }, sub: { en: "Speak with confidence", pt: "Falar com confiança" } },
    now: [
      { id: "zero", label: { en: "Starting from zero", pt: "Começando do zero" } },
      { id: "understand", label: { en: "Understand, can't speak", pt: "Entendo, mas não falo" } },
      { id: "basic", label: { en: "Get by, want fluency", pt: "Me viro, quero fluência" } },
    ],
    done: [
      { id: "conversation", label: { en: "Hold a conversation", pt: "Manter uma conversa" } },
      { id: "interview", label: { en: "Do a job interview in it", pt: "Fazer uma entrevista no idioma" } },
      { id: "customers", label: { en: "Serve customers in it", pt: "Atender clientes no idioma" } },
    ],
    tried: [
      { id: "course_quit", label: { en: "Took a course, quit", pt: "Fiz curso, parei" } },
      { id: "apps", label: { en: "Apps, didn't stick", pt: "Apps, não engrenou" } },
      { id: "shy", label: { en: "Too shy to speak", pt: "Vergonha de falar" } },
      { id: "cost_time", label: { en: "Classes cost too much / no time", pt: "Aulas caras / sem tempo" } },
    ],
    have: [
      { id: "school", label: { en: "What I learned in school", pt: "O que aprendi na escola" } },
      { id: "daily_use", label: { en: "Use it at work/life", pt: "Uso no trabalho/dia a dia" } },
    ],
    specific: [
      { id: "language", kind: "single", prompt: { en: "Which language?", pt: "Qual idioma?" }, options: [
        { id: "english", label: { en: "English", pt: "Inglês" } },
        { id: "spanish", label: { en: "Spanish", pt: "Espanhol" } },
        { id: "portuguese", label: { en: "Portuguese", pt: "Português" } },
        { id: "other", label: { en: "Another language", pt: "Outro idioma" } },
      ] },
      { id: "use_for", kind: "single", prompt: { en: "Mainly for…", pt: "Principalmente para…" }, options: [
        { id: "job", label: { en: "Work / interviews", pt: "Trabalho / entrevistas" } },
        { id: "business", label: { en: "My customers", pt: "Meus clientes" } },
        { id: "daily", label: { en: "Daily life", pt: "Dia a dia" } },
        { id: "travel", label: { en: "Travel / personal", pt: "Viagem / pessoal" } },
      ] },
    ],
    obstacles: [
      { id: "shy_speaking", label: { en: "Shy to speak out loud", pt: "Vergonha de falar em voz alta" }, ifThen: { en: "If I feel shy, then I record just one card in a quiet corner.", pt: "Se bater vergonha, então gravo só um card num canto tranquilo." } },
      COMMON_OBSTACLES.forget, COMMON_OBSTACLES.miss,
    ],
    levels: {
      floor: { en: "500 words and phrases you can say", pt: "500 palavras e frases que você consegue falar" },
      target: { en: "1,500 words and phrases, short dialogues", pt: "1.500 palavras e frases, diálogos curtos" },
      stretch: { en: "A 10-minute conversation in English", pt: "Uma conversa de 10 minutos em inglês" },
    },
    milestones: [
      { en: "300 words you can say", pt: "300 palavras que você fala" },
      { en: "Everyday phrases", pt: "Frases do dia a dia" },
      { en: "Short dialogues", pt: "Diálogos curtos" },
      { en: "Your first real conversation", pt: "Sua primeira conversa de verdade" },
    ],
  },

  family: {
    card: { icon: "track-family", title: { en: "Family & relationships", pt: "Família e relacionamentos" }, sub: { en: "More presence, less rush", pt: "Mais presença, menos correria" } },
    now: [
      { id: "no_time", label: { en: "Little quality time", pt: "Pouco tempo de qualidade" } },
      { id: "distance", label: { en: "Feeling distant", pt: "Sentindo distância" } },
      { id: "good_more", label: { en: "Good, want better", pt: "Bem, quero melhorar" } },
    ],
    done: [
      { id: "weekly_time", label: { en: "Weekly time together", pt: "Tempo juntos toda semana" } },
      { id: "closer", label: { en: "Closer relationships", pt: "Relações mais próximas" } },
      { id: "date_nights", label: { en: "Regular date nights", pt: "Encontros a dois regulares" } },
    ],
    tried: [
      { id: "plans_fall", label: { en: "Plans fall through", pt: "Os planos não saem do papel" } },
      { id: "phone", label: { en: "Phones get in the way", pt: "O celular atrapalha" } },
      { id: "work_time", label: { en: "Work takes all my time", pt: "O trabalho toma todo o meu tempo" } },
      { id: "conflict", label: { en: "Conflict gets in the way", pt: "Brigas atrapalham" } },
    ],
    have: [
      { id: "willing", label: { en: "Family on board", pt: "Família topando" } },
      { id: "weekends", label: { en: "Time on weekends", pt: "Tempo nos fins de semana" } },
      { id: "hobbies", label: { en: "Shared hobbies", pt: "Hobbies em comum" } },
    ],
    specific: [],
    obstacles: [COMMON_OBSTACLES.tired, COMMON_OBSTACLES.forget, COMMON_OBSTACLES.miss],
    levels: {
      floor: { en: "One phone-free hour together each week", pt: "Uma hora juntos sem celular por semana" },
      target: { en: "Weekly family time + a monthly outing", pt: "Tempo em família toda semana + um passeio por mês" },
      stretch: { en: "Weekly time, monthly outing, and a family trip", pt: "Tempo semanal, passeio mensal e uma viagem em família" },
    },
    milestones: [
      { en: "Weekly ritual started", pt: "Ritual semanal começado" },
      { en: "Monthly outings happening", pt: "Passeios mensais acontecendo" },
      { en: "A tradition that sticks", pt: "Uma tradição que pegou" },
      { en: "A year of showing up", pt: "Um ano de presença" },
    ],
  },

  faith: {
    card: { icon: "track-faith", title: { en: "Faith & personal growth", pt: "Fé e crescimento pessoal" }, sub: { en: "Daily practice", pt: "Prática diária" } },
    now: [
      { id: "inconsistent", label: { en: "Inconsistent", pt: "Sem constância" } },
      { id: "restart", label: { en: "Want to restart", pt: "Quero recomeçar" } },
      { id: "deepen", label: { en: "Want to go deeper", pt: "Quero aprofundar" } },
    ],
    done: [
      { id: "daily", label: { en: "A daily practice", pt: "Uma prática diária" } },
      { id: "read_through", label: { en: "Read through a book/plan", pt: "Ler um livro/plano inteiro" } },
      { id: "community", label: { en: "Part of a community", pt: "Fazer parte de uma comunidade" } },
    ],
    tried: [
      { id: "lost_rhythm", label: { en: "Started, lost the rhythm", pt: "Comecei, perdi o ritmo" } },
      { id: "alone", label: { en: "Read alone, no group", pt: "Lia sozinho(a), sem grupo" } },
      { id: "busy", label: { en: "Busy schedule", pt: "Agenda corrida" } },
    ],
    have: [
      { id: "community", label: { en: "A church/group", pt: "Uma igreja/grupo" } },
      { id: "reading_plan", label: { en: "A reading plan / app", pt: "Um plano de leitura / app" } },
      { id: "friends", label: { en: "Friends who share my faith", pt: "Amigos que compartilham a fé" } },
    ],
    specific: [],
    obstacles: [COMMON_OBSTACLES.forget, COMMON_OBSTACLES.tired, COMMON_OBSTACLES.miss],
    levels: {
      floor: { en: "5 minutes of practice, 4 days a week", pt: "5 minutos de prática, 4 dias por semana" },
      target: { en: "15 minutes every day", pt: "15 minutos todos os dias" },
      stretch: { en: "Daily practice + a reading plan finished", pt: "Prática diária + um plano de leitura concluído" },
    },
    milestones: [
      { en: "Morning practice 4x/week", pt: "Prática matinal 4x/semana" },
      { en: "Daily, even on busy days", pt: "Diária, mesmo nos dias corridos" },
      { en: "Reading plan halfway", pt: "Plano de leitura pela metade" },
      { en: "A year of practice", pt: "Um ano de prática" },
    ],
  },

  other: {
    card: { icon: "track-other", title: { en: "Something else", pt: "Outra coisa" }, sub: { en: "Tell us in your words", pt: "Conte com suas palavras" } },
    now: [], done: [], tried: [
      { id: "never_started", label: { en: "Never started", pt: "Nunca comecei" } },
      { id: "started_stopped", label: { en: "Started and stopped", pt: "Comecei e parei" } },
    ], have: [], specific: [],
    obstacles: [COMMON_OBSTACLES.tired, COMMON_OBSTACLES.forget, COMMON_OBSTACLES.doubt, COMMON_OBSTACLES.miss],
    levels: {
      floor: { en: "The first real step, done and repeated", pt: "O primeiro passo de verdade, feito e repetido" },
      target: { en: "{goal}", pt: "{goal}" },
      stretch: { en: "{goal}, and then some", pt: "{goal}, e um pouco mais" },
    },
    milestones: [
      { en: "Foundation in place", pt: "Base pronta" },
      { en: "Steady progress", pt: "Progresso constante" },
      { en: "Most of the way there", pt: "Quase lá" },
      { en: "Goal reached", pt: "Meta alcançada" },
    ],
  },
};

/** Every tap list ends with "Something else", so nobody gets stuck on a question whose answer isn't there. */
export const SOMETHING_ELSE: Option = { id: "other", label: { en: "Something else", pt: "Outra coisa" } };
for (const c of Object.values(TRACK_CONTENT)) {
  for (const k of ["now", "done", "tried", "have"] as const) {
    if (c[k].length && !c[k].some((x) => x.id === SOMETHING_ELSE.id)) c[k].push(SOMETHING_ELSE);
  }
}

type L3 = { floor: T; target: T; stretch: T };
const SCALE_PATH: [T, T, T, T] = [
  { en: "Offer and unit economics proven", pt: "Oferta e números da unidade comprovados" },
  { en: "Capital in place: investors or revenue to fund growth", pt: "Capital garantido: investidores ou receita para crescer" },
  { en: "Team and systems built to scale", pt: "Time e processos prontos para escalar" },
  { en: "{scaleGoal} run-rate reached", pt: "Ritmo de {scaleGoal} alcançado" },
];

/**
 * Business ambition decides the levels (rules, never the AI): the target is what the person chose,
 * the floor is a real win below it, the stretch goes beyond. We never shrink someone's goal.
 */
export const SCALE_TIERS: Record<string, { levels: L3; milestones?: [T, T, T, T]; scaleGoal?: string; big?: boolean }> = {
  // grow_business
  steady: { levels: { floor: { en: "Revenue up 15% vs. 2026", pt: "Faturamento 15% maior que em 2026" }, target: { en: "Revenue up 35% vs. 2026", pt: "Faturamento 35% maior que em 2026" }, stretch: { en: "Revenue up 50% vs. 2026", pt: "Faturamento 50% maior que em 2026" } } },
  double: { levels: { floor: { en: "Revenue up 50% vs. 2026", pt: "Faturamento 50% maior que em 2026" }, target: { en: "Double the 2026 revenue", pt: "Dobrar o faturamento de 2026" }, stretch: { en: "Triple the 2026 revenue", pt: "Triplicar o faturamento de 2026" } } },
  x3_5: { levels: { floor: { en: "Double the 2026 revenue", pt: "Dobrar o faturamento de 2026" }, target: { en: "4x the 2026 revenue", pt: "4x o faturamento de 2026" }, stretch: { en: "6x the 2026 revenue", pt: "6x o faturamento de 2026" } } },
  x10: { big: true, scaleGoal: "10x", milestones: SCALE_PATH, levels: { floor: { en: "3x the 2026 revenue", pt: "3x o faturamento de 2026" }, target: { en: "10x the 2026 revenue", pt: "10x o faturamento de 2026" }, stretch: { en: "20x the 2026 revenue", pt: "20x o faturamento de 2026" } } },
  x100: { big: true, scaleGoal: "100x", milestones: SCALE_PATH, levels: { floor: { en: "10x the 2026 revenue", pt: "10x o faturamento de 2026" }, target: { en: "100x the 2026 revenue", pt: "100x o faturamento de 2026" }, stretch: { en: "200x+ the 2026 revenue", pt: "200x+ o faturamento de 2026" } } },
  // start_business
  startup: {
    big: true,
    levels: {
      floor: { en: "First 10 paying customers and a sale that repeats", pt: "Primeiros 10 clientes pagantes e uma venda que se repete" },
      target: { en: "Product people pay for, first hires or funding", pt: "Produto que as pessoas pagam, primeiras contratações ou investimento" },
      stretch: { en: "Funded and growing every month", pt: "Com investimento e crescendo todo mês" },
    },
    milestones: [
      { en: "Offer tested with real customers", pt: "Oferta testada com clientes reais" },
      { en: "First 10 paying customers", pt: "Primeiros 10 clientes pagantes" },
      { en: "Investor or capital conversations closed", pt: "Conversas com investidores ou capital fechadas" },
      { en: "Team in place, growing month over month", pt: "Time formado, crescendo mês a mês" },
    ],
  },
};
