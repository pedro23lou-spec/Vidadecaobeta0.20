import type {
  DailyPcSearchTracker,
  DiscoveryEntry,
  GardenPlot,
  MemoryTopicCategory,
  PetState,
  ShortTermMemoryItem,
  TimeOfDay,
  TraitKey,
  WeatherType,
} from '../types/game';
import { AUTONOMOUS_AI_COOLDOWN_MS } from './socialBattery';

export const AUTO_PC_DAILY_STORAGE_KEY = 'cantinho_pet_auto_pc_daily_v1';
export const AUTO_PC_BATTERY_RESERVE = 3; // Never let autonomous AI searches drain below 3 ⚡ for player
const MAX_SHORT_TERM_MEMORIES = 10;

const VALID_MEMORY_CATEGORIES = new Set<MemoryTopicCategory>([
  'plantas',
  'comida',
  'contas',
  'rotina',
  'humor',
  'arte',
  'pesquisa',
  'lago',
  'limpeza',
]);

export const MEMORY_CATEGORY_META: Record<
  MemoryTopicCategory,
  { label: string; emoji: string }
> = {
  plantas: { label: 'Plantas', emoji: '🌿' },
  comida: { label: 'Comida', emoji: '🍲' },
  contas: { label: 'Contas', emoji: '🧾' },
  rotina: { label: 'Rotina', emoji: '🏡' },
  humor: { label: 'Humor', emoji: '💭' },
  arte: { label: 'Arte', emoji: '🎨' },
  pesquisa: { label: 'Pesquisa', emoji: '💻' },
  lago: { label: 'Lago', emoji: '🌊' },
  limpeza: { label: 'Organização', emoji: '🧹' },
};

const TOPIC_BRIDGES: Record<MemoryTopicCategory, string[]> = {
  plantas: [
    'como as plantas seguem a luz do sol',
    'por que abelhas e borboletas visitam flores',
    'como a água sobe pela raiz até as folhas',
    'temperos naturais que também servem na cozinha',
  ],
  comida: [
    'como os aromas despertam o apetite',
    'receitas simples com ingredientes da horta',
    'como guardar alimentos frescos por mais tempo',
    'por que frutas coloridas dão mais energia',
  ],
  contas: [
    'como economizar luz e água em casa',
    'como organizar moedinhas para ampliar o cantinho',
    'por que tarifas mudam conforme o consumo',
    'profissões curiosas e trabalho em equipe',
  ],
  rotina: [
    'por que o céu muda de cor no entardecer',
    'como o som da chuva acalma a mente',
    'ritmos de sono e descanso dos bichinhos',
    'como a organização do quarto muda o humor',
  ],
  humor: [
    'como música suave melhora o astral',
    'por que respirar fundo ajuda quando estamos emburrados',
    'como expressar sentimentos desenhando',
    'por que elogios e carinho fortalecem laços',
  ],
  arte: [
    'como misturar cores quentes e frias',
    'artistas que pintavam jardins e lagos',
    'como transformar memórias do dia em quadros',
    'formas geométricas escondidas na natureza',
  ],
  pesquisa: [
    'curiosidades do espaço e das estrelas',
    'invenções antigas que mudaram a vida em casa',
    'como animais enxergam cores diferentes',
    'pequenos mistérios da ciência do cotidiano',
  ],
  lago: [
    'peixes de água doce e como respiram',
    'ondas na água e reflexo das nuvens',
    'por que o som da água relaxa tanto',
    'plantas aquáticas e pequenas rãs de lago',
  ],
  limpeza: [
    'por que poeira e louça acumulada dão cansaço visual',
    'truques naturais para deixar a casa perfumada',
    'como manter ferramentas e móveis durando mais',
    'hábitos rápidos para manter tudo em ordem',
  ],
};

function getLocalDayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function sanitizeShortTermMemories(raw: unknown): ShortTermMemoryItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ShortTermMemoryItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<ShortTermMemoryItem>;
    const category: MemoryTopicCategory =
      typeof obj.category === 'string' && VALID_MEMORY_CATEGORIES.has(obj.category as MemoryTopicCategory)
        ? (obj.category as MemoryTopicCategory)
        : 'rotina';
    const observation =
      typeof obj.observation === 'string' ? obj.observation.trim().slice(0, 140) : '';
    const nextPullTopic =
      typeof obj.nextPullTopic === 'string' ? obj.nextPullTopic.trim().slice(0, 110) : '';
    if (!observation || !nextPullTopic) continue;
    out.push({
      id:
        typeof obj.id === 'string' && obj.id.trim().length > 0
          ? obj.id.trim().slice(0, 48)
          : `mem-${out.length}-${Date.now()}`,
      category,
      observation,
      nextPullTopic,
      linkedFrom:
        typeof obj.linkedFrom === 'string' && obj.linkedFrom.trim().length > 0
          ? obj.linkedFrom.trim().slice(0, 110)
          : undefined,
      createdAt:
        typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
          ? obj.createdAt
          : Date.now(),
    });
    if (out.length >= MAX_SHORT_TERM_MEMORIES) break;
  }
  return out;
}

export function pushShortTermMemory(
  pet: PetState,
  input: {
    category: MemoryTopicCategory;
    observation: string;
    nextPullTopic?: string;
    now?: number;
  }
): ShortTermMemoryItem | null {
  const now = input.now ?? Date.now();
  const observation = input.observation.trim().slice(0, 140);
  if (!observation) return null;

  const existing = Array.isArray(pet.shortTermMemories) ? pet.shortTermMemories : [];
  const dupRecent = existing.slice(0, 3).some(
    (m) =>
      m.observation.toLowerCase() === observation.toLowerCase() ||
      (m.category === input.category && now - m.createdAt < 45 * 1000)
  );
  if (dupRecent) return null;

  const prev = existing[0];
  const bridgePool = TOPIC_BRIDGES[input.category] ?? TOPIC_BRIDGES.rotina;
  const pickedBridge =
    input.nextPullTopic?.trim().slice(0, 110) ||
    bridgePool[Math.floor((now / 1000 + existing.length) % bridgePool.length)];

  const item: ShortTermMemoryItem = {
    id: `stm-${now}-${Math.random().toString(36).slice(2, 6)}`,
    category: input.category,
    observation,
    nextPullTopic: pickedBridge,
    linkedFrom: prev
      ? `${prev.observation} (${prev.nextPullTopic})`.slice(0, 110)
      : undefined,
    createdAt: now,
  };

  pet.shortTermMemories = [item, ...existing].slice(0, MAX_SHORT_TERM_MEMORIES);
  return item;
}

export interface HouseObservationContext {
  pet: PetState;
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  wateredPotsCount: number;
  gardenPlots: GardenPlot[];
  fridgeFoodCount: number;
  unpaidBillsCount: number;
  powerWaterCut: boolean;
  dirtyDishes: number;
  messCount: number;
  brokenCount: number;
  coins: number;
}

export function captureHouseObservationIfNeeded(
  ctx: HouseObservationContext,
  now = Date.now()
): ShortTermMemoryItem | null {
  const { pet } = ctx;
  const existing = Array.isArray(pet.shortTermMemories) ? pet.shortTermMemories : [];
  const lastAt = existing[0]?.createdAt ?? 0;
  if (now - lastAt < 50 * 1000) return null;

  const candidates: Array<{
    category: MemoryTopicCategory;
    observation: string;
    nextPullTopic?: string;
    weight: number;
  }> = [];

  const ripeSunflower = ctx.gardenPlots.some((p) => p.seed === 'sunflower' && p.stage === 3);
  const wateredGardenCount = ctx.gardenPlots.filter((p) => p.watered).length;
  if (ripeSunflower) {
    candidates.push({
      category: 'plantas',
      observation: 'Vi o girassol brilhando bem aberto lá na horta.',
      nextPullTopic: 'como as flores acompanham a luz do sol',
      weight: 26,
    });
  } else if (ctx.wateredPotsCount > 0 || wateredGardenCount > 0) {
    candidates.push({
      category: 'plantas',
      observation: 'Reparei nas plantinhas fresquinhas e regadas pela casa.',
      nextPullTopic: 'como as raízes puxam água e deixam o ar mais leve',
      weight: 20,
    });
  }

  if (ctx.pet.hunger < 38 || ctx.fridgeFoodCount <= 2) {
    candidates.push({
      category: 'comida',
      observation:
        ctx.fridgeFoodCount <= 2
          ? 'Notei que a geladeira está quase sem lanches.'
          : 'Minha barriga roncou e lembrei da cozinha.',
      nextPullTopic: 'ingredientes simples que dão mais energia no dia a dia',
      weight: 24,
    });
  } else if (ctx.fridgeFoodCount >= 6) {
    candidates.push({
      category: 'comida',
      observation: 'Vi a geladeira cheinha de comidas gostosas.',
      nextPullTopic: 'receitas caseiras e combinações de sabores',
      weight: 14,
    });
  }

  if (ctx.powerWaterCut || ctx.unpaidBillsCount > 0 || ctx.coins < 45) {
    candidates.push({
      category: 'contas',
      observation: ctx.powerWaterCut
        ? 'Fiquei preocupado com o corte de luz e água das contas atrasadas.'
        : 'Notei as continhas da casa e pensei em economizar moedas.',
      nextPullTopic: 'dicas de economia doméstica e como cuidar melhor dos gastos',
      weight: ctx.powerWaterCut ? 30 : 21,
    });
  }

  if (ctx.dirtyDishes > 0 || ctx.messCount > 0 || ctx.brokenCount > 0) {
    candidates.push({
      category: 'limpeza',
      observation:
        ctx.dirtyDishes > 0
          ? `Vi ${ctx.dirtyDishes} louça(s) esperando na pia.`
          : 'Reparei em umas baguncinhas pelo chão da casa.',
      nextPullTopic: 'como manter a casa organizada sem cansar tanto',
      weight: 22,
    });
  }

  if (ctx.pet.grumpyTimer > 0 || ctx.pet.affinity < 32) {
    candidates.push({
      category: 'humor',
      observation: 'Estava meio emburrado andando pelos cantos da casa.',
      nextPullTopic: 'coisas pequenas que ajudam a melhorar o humor',
      weight: 22,
    });
  } else if (ctx.pet.inspiration >= 68) {
    candidates.push({
      category: 'humor',
      observation: 'Senti uma onda boa de ânimo e inspiração hoje.',
      nextPullTopic: 'como transformar boas ideias em desenhos ou música',
      weight: 18,
    });
  }

  if (ctx.weather === 'rainy') {
    candidates.push({
      category: 'rotina',
      observation: 'Fiquei olhando a chuva cair lá fora pela janela.',
      nextPullTopic: 'como as nuvens se formam e por que a chuva acalma',
      weight: 20,
    });
  } else if (ctx.timeOfDay === 'night' || ctx.timeOfDay === 'dusk') {
    candidates.push({
      category: 'rotina',
      observation:
        ctx.timeOfDay === 'night'
          ? 'Observei a noite silenciosa e o céu escuro lá fora.'
          : 'Vi o céu ficando alaranjado no fim de tarde.',
      nextPullTopic: 'estrelas, fases da lua e hábitos noturnos dos animais',
      weight: 18,
    });
  }

  if (candidates.length === 0) {
    candidates.push({
      category: 'rotina',
      observation: 'Dei uma volta tranquila observando os cantinhos da casa.',
      weight: 10,
    });
  }

  const recentCats = new Set(existing.slice(0, 2).map((m) => m.category));
  const filtered = candidates.filter((c) => !recentCats.has(c.category));
  const pool = filtered.length > 0 ? filtered : candidates;
  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let r = Math.random() * totalWeight;
  let chosen = pool[0];
  for (const item of pool) {
    r -= item.weight;
    if (r <= 0) {
      chosen = item;
      break;
    }
  }

  return pushShortTermMemory(pet, {
    category: chosen.category,
    observation: chosen.observation,
    nextPullTopic: chosen.nextPullTopic,
    now,
  });
}

export function buildChainedSpontaneousThought(pet: PetState): string | null {
  const memories = Array.isArray(pet.shortTermMemories) ? pet.shortTermMemories : [];
  if (memories.length === 0) return null;
  const pickIdx = Math.floor(Math.random() * Math.min(3, memories.length));
  const mem = memories[pickIdx];
  const meta = MEMORY_CATEGORY_META[mem.category];
  if (mem.linkedFrom) {
    return `${meta.emoji} Um assunto puxou o outro: ${mem.observation} Agora fiquei pensando em ${mem.nextPullTopic}...`;
  }
  return `${meta.emoji} ${mem.observation} Fiquei curioso sobre ${mem.nextPullTopic}!`;
}

export function buildCuriositySearchOrigin(
  pet: PetState,
  discoveries: DiscoveryEntry[]
): {
  howItStarted: string;
  triggerPrompt: string;
  category: MemoryTopicCategory;
} {
  const memories = Array.isArray(pet.shortTermMemories) ? pet.shortTermMemories : [];
  const latestMem = memories[0];
  const prevMem = memories[1];
  const lastDisc = discoveries[0];

  if (latestMem && prevMem) {
    return {
      howItStarted: `Observou "${latestMem.observation.replace(/\.$/, '')}" (puxado depois de notar "${prevMem.observation.replace(/\.$/, '')}") e foi pesquisar sobre ${latestMem.nextPullTopic}.`,
      triggerPrompt: `${latestMem.observation} (conectado a: ${prevMem.observation}) -> curiosidade em ${latestMem.nextPullTopic}`,
      category: latestMem.category,
    };
  }
  if (latestMem) {
    return {
      howItStarted: `Observou "${latestMem.observation.replace(/\.$/, '')}" na rotina da casa e quis pesquisar sobre ${latestMem.nextPullTopic}.`,
      triggerPrompt: `${latestMem.observation} -> curiosidade em ${latestMem.nextPullTopic}`,
      category: latestMem.category,
    };
  }
  if (lastDisc) {
    return {
      howItStarted: `Lembrou da pesquisa anterior ("${lastDisc.topic}") e um assunto puxou o outro até o computador.`,
      triggerPrompt: `Continuidade natural a partir da descoberta "${lastDisc.topic}"`,
      category: 'pesquisa',
    };
  }
  return {
    howItStarted: 'Estava passeando pela casa, ficou curioso com a rotina e foi pesquisar no computador.',
    triggerPrompt: 'Curiosidade espontânea observando o ambiente da casa',
    category: 'rotina',
  };
}

export function pickArtworkMemoryInspiration(
  pet: PetState,
  discoveries: DiscoveryEntry[]
): {
  inspiredBy: string;
  category: MemoryTopicCategory;
  hintTopic: string;
} {
  const memories = Array.isArray(pet.shortTermMemories) ? pet.shortTermMemories : [];
  const latestDisc = discoveries[0];
  const latestMem = memories[0];

  if (latestDisc && latestMem && Date.now() - latestDisc.createdAt < 45 * 60 * 1000 && Math.random() < 0.45) {
    return {
      inspiredBy: `Pesquisa no PC: "${latestDisc.topic}"`,
      category: latestDisc.sourceCategory ?? 'pesquisa',
      hintTopic: latestDisc.topic,
    };
  }

  if (latestMem) {
    const meta = MEMORY_CATEGORY_META[latestMem.category];
    return {
      inspiredBy: `${meta.emoji} ${latestMem.observation.replace(/\.$/, '')} → ${latestMem.nextPullTopic}`,
      category: latestMem.category,
      hintTopic: latestMem.nextPullTopic,
    };
  }

  if (latestDisc) {
    return {
      inspiredBy: `💻 Lembrança da pesquisa "${latestDisc.topic}"`,
      category: latestDisc.sourceCategory ?? 'pesquisa',
      hintTopic: latestDisc.topic,
    };
  }

  if (pet.recentEvents.length > 0) {
    return {
      inspiredBy: `💭 ${pet.recentEvents[0]}`,
      category: 'rotina',
      hintTopic: pet.recentEvents[0],
    };
  }

  return {
    inspiredBy: '🏡 Passeio tranquilo pela nossa casa e quintal',
    category: 'rotina',
    hintTopic: 'nosso cantinho',
  };
}

// ---------- Spontaneous PC Searches (1 to 2 times per day) ----------

function rollDailyTarget(): 1 | 2 {
  return Math.random() < 0.55 ? 2 : 1;
}

export function readDailyPcSearchTracker(now = Date.now()): DailyPcSearchTracker {
  const today = getLocalDayKey(now);
  try {
    const raw = localStorage.getItem(AUTO_PC_DAILY_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DailyPcSearchTracker>;
      if (parsed.dayKey === today) {
        return {
          dayKey: today,
          targetCount: parsed.targetCount === 1 ? 1 : 2,
          usedCount:
            typeof parsed.usedCount === 'number' && Number.isFinite(parsed.usedCount)
              ? Math.max(0, Math.min(2, Math.floor(parsed.usedCount)))
              : 0,
          lastSearchAt:
            typeof parsed.lastSearchAt === 'number' && Number.isFinite(parsed.lastSearchAt)
              ? Math.min(now, parsed.lastSearchAt)
              : 0,
        };
      }
    }
  } catch {
    // Ignore storage issues
  }
  const fresh: DailyPcSearchTracker = {
    dayKey: today,
    targetCount: rollDailyTarget(),
    usedCount: 0,
    lastSearchAt: 0,
  };
  writeDailyPcSearchTracker(fresh);
  return fresh;
}

export function writeDailyPcSearchTracker(tracker: DailyPcSearchTracker): void {
  try {
    localStorage.setItem(AUTO_PC_DAILY_STORAGE_KEY, JSON.stringify(tracker));
  } catch {
    // Ignore quota errors
  }
}

export function canRunSpontaneousPcSearch(now = Date.now()): boolean {
  const tracker = readDailyPcSearchTracker(now);
  if (tracker.usedCount >= tracker.targetCount) return false;
  if (tracker.lastSearchAt > 0 && now - tracker.lastSearchAt < AUTONOMOUS_AI_COOLDOWN_MS) {
    return false;
  }
  return true;
}

export function markSpontaneousPcSearchDone(now = Date.now()): DailyPcSearchTracker {
  const current = readDailyPcSearchTracker(now);
  const next: DailyPcSearchTracker = {
    dayKey: current.dayKey,
    targetCount: current.targetCount,
    usedCount: Math.min(current.targetCount, current.usedCount + 1),
    lastSearchAt: now,
  };
  writeDailyPcSearchTracker(next);
  return next;
}

export function resetDailyPcSearchGapForDebug(): void {
  const current = readDailyPcSearchTracker();
  writeDailyPcSearchTracker({
    ...current,
    usedCount: Math.min(current.usedCount, Math.max(0, current.targetCount - 1)),
    lastSearchAt: 0,
  });
}

export function clearCuriosityMemoryStorage(): void {
  try {
    localStorage.removeItem(AUTO_PC_DAILY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

interface LocalFactSeed {
  topic: string;
  learned: string;
  traitKey: TraitKey;
  traitDelta: number;
}

const LOCAL_FACTS_BY_CATEGORY: Record<MemoryTopicCategory, LocalFactSeed[]> = {
  plantas: [
    {
      topic: 'Por que girassóis seguem o Sol',
      learned:
        'Descobri que os girassóis jovens fazem heliotropismo: o caule cresce um pouquinho mais de um lado durante o dia para acompanhar a luz e atrair mais polinizadores!',
      traitKey: 'curioso',
      traitDelta: 3,
    },
    {
      topic: 'Como as plantas "conversam" pelas raízes',
      learned:
        'Li que muitas plantas trocam sinais químicos pelo solo com ajuda de fungos amigos, avisando umas às outras quando falta água ou chega alguma praga.',
      traitKey: 'nerd',
      traitDelta: 3,
    },
  ],
  comida: [
    {
      topic: 'Por que o cheiro de comida abre o apetite',
      learned:
        'Pesquisei e vi que quase 80% do que chamamos de sabor vem do olfato! Só de sentir um aroma gostoso da cozinha o corpo já se prepara para digerir melhor.',
      traitKey: 'curioso',
      traitDelta: 3,
    },
    {
      topic: 'Temperos frescos que trazem bem-estar',
      learned:
        'Descobri que ervas como hortelã, manjericão e cenoura fresca guardam vitaminas e óleos naturais que ajudam a manter a disposição lá em cima.',
      traitKey: 'carinhoso',
      traitDelta: 3,
    },
  ],
  contas: [
    {
      topic: 'Como pequenos gastos somam no fim do mês',
      learned:
        'Aprendi que controlar pequenas despesas e apagar luzes sem uso faz uma diferença gigante nas contas da casa e ajuda a juntar moedinhas mais rápido!',
      traitKey: 'nerd',
      traitDelta: 3,
    },
    {
      topic: 'História das primeiras moedas e economias',
      learned:
        'Vi que antes das moedas existirem, as pessoas trocavam sementes, sal e artesanato — hoje organizar o orçamento continua sendo uma arte de paciência.',
      traitKey: 'filosofo',
      traitDelta: 3,
    },
  ],
  rotina: [
    {
      topic: 'Por que o entardecer fica alaranjado',
      learned:
        'Quando o Sol fica baixinho no horizonte, a luz atravessa mais atmosfera: o azul se espalha e sobram tons dourados e rosados pintando o céu!',
      traitKey: 'artistico',
      traitDelta: 3,
    },
    {
      topic: 'Como o som da chuva acalma a mente',
      learned:
        'Descobri que o barulhinho constante da chuva funciona como um ruído rosa suave, ajudando o cérebro a desacelerar e relaxar.',
      traitKey: 'filosofo',
      traitDelta: 3,
    },
  ],
  humor: [
    {
      topic: 'Como música e desenho mudam o humor',
      learned:
        'Pesquisei que rabiscar formas livres ou ouvir acordes tranquilos reduz a tensão em poucos minutos e transforma irritação em criatividade.',
      traitKey: 'artistico',
      traitDelta: 3,
    },
    {
      topic: 'Por que carinho fortalece a confiança',
      learned:
        'Vi que gestos simples de atenção liberam oxitocina, deixando o convívio em casa mais leve até nos dias em que alguém acorda rabugento.',
      traitKey: 'carinhoso',
      traitDelta: 3,
    },
  ],
  arte: [
    {
      topic: 'Cores quentes, frias e memória afetiva',
      learned:
        'Descobri que artistas combinam tons quentes e frios não só pela beleza, mas porque certas cores despertam lembranças específicas de lugares queridos.',
      traitKey: 'artistico',
      traitDelta: 4,
    },
  ],
  pesquisa: [
    {
      topic: 'Quantas estrelas cabem na nossa galáxia',
      learned:
        'Pesquisei que a Via Láctea abriga mais de 100 bilhões de estrelas — cada pontinho que brilha no quintal à noite guarda histórias gigantescas!',
      traitKey: 'nerd',
      traitDelta: 4,
    },
  ],
  lago: [
    {
      topic: 'Como os peixes sentem movimento na água',
      learned:
        'Aprendi que os peixes têm uma linha lateral super sensível pelo corpo que percebe qualquer ondinha no lago antes mesmo de enxergarem.',
      traitKey: 'curioso',
      traitDelta: 3,
    },
  ],
  limpeza: [
    {
      topic: 'Por que casa organizada dá mais energia',
      learned:
        'Li que ambientes com menos bagunça reduzem distrações visuais, ajudando a gente a descansar melhor e ter mais foco nas tarefas.',
      traitKey: 'nerd',
      traitDelta: 3,
    },
  ],
};

export function buildLocalCuriosityDiscovery(
  category: MemoryTopicCategory,
  previousTopics: string[]
): LocalFactSeed {
  const prevLower = new Set(previousTopics.map((t) => t.toLowerCase()));
  const pool = LOCAL_FACTS_BY_CATEGORY[category] ?? LOCAL_FACTS_BY_CATEGORY.rotina;
  const fresh = pool.filter((item) => !prevLower.has(item.topic.toLowerCase()));
  if (fresh.length > 0) {
    return fresh[Math.floor(Math.random() * fresh.length)];
  }
  const allSeeds = Object.values(LOCAL_FACTS_BY_CATEGORY).flat();
  const anyFresh = allSeeds.filter((item) => !prevLower.has(item.topic.toLowerCase()));
  const chosenPool = anyFresh.length > 0 ? anyFresh : allSeeds;
  return chosenPool[Math.floor(Math.random() * chosenPool.length)];
}

export function buildLocalQuestionReply(
  pet: PetState,
  disc: DiscoveryEntry
): string {
  const suffix = pet.gender === 'feminino' ? 'a' : 'o';
  const origin = disc.howItStarted
    ? disc.howItStarted
    : 'fiquei observando a casa até um assunto puxar o outro';
  return `Eu fui pesquisar "${disc.topic}" porque ${origin.charAt(0).toLowerCase() + origin.slice(1)} E olha que legal: ${disc.learned} Fiquei super empolgad${suffix} com isso!`;
}
