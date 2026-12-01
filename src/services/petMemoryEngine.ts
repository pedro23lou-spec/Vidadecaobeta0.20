import type {
  CachedStyleTemplate,
  LocalSpeechCategory,
  PetMemoryEngineState,
  PetState,
  SpeechBankEntry,
  StructuredMemoryCategory,
  StructuredPetMemoryFact,
  StyleCacheSource,
  TimeOfDay,
} from '../types/game';

export const PET_MEMORY_ENGINE_STORAGE_KEY = 'cantinho_pet_memory_engine_v1';

const MAX_STRUCTURED_FACTS = 36;
const MAX_STYLE_TEMPLATES = 28;
const MAX_SPEECH_ENTRIES_PER_CAT = 24;

export const MEMORY_FACT_CATEGORY_META: Record<
  StructuredMemoryCategory,
  { emoji: string; label: string; colorClass: string }
> = {
  preference: {
    emoji: '⭐',
    label: 'Preferência',
    colorClass: 'bg-amber-50 border-amber-200 text-amber-900',
  },
  scolding: {
    emoji: '💢',
    label: 'Bronca',
    colorClass: 'bg-rose-50 border-rose-200 text-rose-900',
  },
  achievement: {
    emoji: '🏆',
    label: 'Conquista',
    colorClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  },
  outing: {
    emoji: '🏙️',
    label: 'Passeio',
    colorClass: 'bg-sky-50 border-sky-200 text-sky-900',
  },
  extra_shift: {
    emoji: '💼',
    label: 'Turno Extra',
    colorClass: 'bg-indigo-50 border-indigo-200 text-indigo-900',
  },
  career: {
    emoji: '🚀',
    label: 'Carreira',
    colorClass: 'bg-violet-50 border-violet-200 text-violet-900',
  },
};

export const LOCAL_SPEECH_CATEGORY_LABELS: Record<
  LocalSpeechCategory,
  { emoji: string; label: string }
> = {
  humor_alto: { emoji: '😄', label: 'Humor Alto' },
  cansaco: { emoji: '🥱', label: 'Cansaço' },
  bronca_sujeira: { emoji: '🧽', label: 'Bronca & Sujeira' },
  conquista: { emoji: '🏆', label: 'Conquistas' },
  periodo_dia: { emoji: '🌤️', label: 'Período do Dia' },
  relacionamentos_cidade: { emoji: '🤝', label: 'Cidade & Vizinhos' },
};

const BASE_SPEECH_BANK: Record<LocalSpeechCategory, string[]> = {
  humor_alto: [
    'Tô com a energia lá em cima! Que tal {objeto} neste {periodo}?',
    'Hoje o clima tá ótimo aqui em casa, {lembranca_curta}',
    'Tô num humor {humor}! Dá até vontade de inventar moda com {objeto}.',
    'Quando a casa tá tranquila assim, eu fico todo animado!',
    'Que dia bom pra curtir {objeto} e conversar bastante!',
  ],
  cansaco: [
    'Uaaah... minhas patinhas já tão pedindo descanso neste {periodo}.',
    'Tô meio cansado agora... acho que depois de {objeto} eu mereço um cochilo.',
    'Bateu um sono gostoso, mas ainda lembro de {lembranca_curta}.',
    'Se eu fechar o olhinho um pouco na cama, volto novinho!',
    'Ritmo mais calmo agora... corpo pedindo pausa.',
  ],
  bronca_sujeira: [
    'Ei, cuidado com a bagunça! Tô de olho nessa sujeira perto de {objeto}.',
    'Ainda tô pensando naquela bronca... melhor manter tudo limpinho hoje!',
    'Hum! Preciso de banho ou limpeza antes que o cheiro domine a casa.',
    'Não gosto quando deixam as coisas sujas ou mexem no meu diário!',
    'Bora organizar esse cantinho? Fico bem mais tranquilo com tudo em ordem.',
  ],
  conquista: [
    'Olha só o que já conquistamos! {lembranca_curta}',
    'Cada progresso com {objeto} me deixa mais orgulhoso!',
    'Subindo de nível aos poucos: esforço em casa sempre aparece na cidade.',
    'Que fase boa! Tô sentindo que nossa parceria tá cada dia mais forte.',
    'Conquista anotada na memória! Qual vai ser o próximo passo?',
  ],
  periodo_dia: [
    'Esse {periodo} tá perfeito pra dar uma volta ou mexer em {objeto}.',
    'Adoro observar a luz mudar neste {periodo} pela janela.',
    'No {periodo}, eu sempre sinto vontade de cuidar de {objeto}.',
    'Hora boa do {periodo}! Se der 18h, a Cafeteria da cidade fica ainda mais charmosa.',
    'O ritmo do {periodo} combina certinho com meu humor {humor}.',
  ],
  relacionamentos_cidade: [
    'Fico lembrando dos pets da cidade e do nosso passeio... {lembranca_curta}',
    'Será que tem algum vizinho passeando no Parque ou tomando café hoje?',
    'Gosto muito quando a gente sai pelo portão e encontra rostos conhecidos.',
    'Conversar com a vizinhança deixa o bairro com cara de lar!',
    'Cada rolê na cidade rende assunto novo quando volto pra {objeto}.',
  ],
};

function createBaseSpeechBank(now = Date.now()): Record<LocalSpeechCategory, SpeechBankEntry[]> {
  const bank = {} as Record<LocalSpeechCategory, SpeechBankEntry[]>;
  (Object.keys(BASE_SPEECH_BANK) as LocalSpeechCategory[]).forEach((cat) => {
    bank[cat] = BASE_SPEECH_BANK[cat].map((template, idx) => ({
      id: `base-${cat}-${idx + 1}`,
      category: cat,
      template,
      learnedFromAi: false,
      createdAt: now,
    }));
  });
  return bank;
}

export function createInitialPetMemoryEngine(): PetMemoryEngineState {
  return {
    version: 1,
    facts: [],
    preferencesLearned: [],
    styleCache: [],
    speechBank: createBaseSpeechBank(),
  };
}

export function sanitizePetMemoryEngine(raw: unknown): PetMemoryEngineState {
  const base = createInitialPetMemoryEngine();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<PetMemoryEngineState>;

  const facts: StructuredPetMemoryFact[] = Array.isArray(obj.facts)
    ? obj.facts
        .filter((f): f is StructuredPetMemoryFact =>
          Boolean(f && typeof f === 'object' && typeof f.text === 'string' && f.text.trim())
        )
        .slice(0, MAX_STRUCTURED_FACTS)
        .map((f, idx) => ({
          id: typeof f.id === 'string' && f.id ? f.id : `pm-${idx}-${Date.now()}`,
          category:
            f.category && f.category in MEMORY_FACT_CATEGORY_META ? f.category : 'achievement',
          text: f.text.trim().slice(0, 160),
          tags: Array.isArray(f.tags)
            ? f.tags.filter((t): t is string => typeof t === 'string').slice(0, 5)
            : [],
          createdAt: typeof f.createdAt === 'number' ? f.createdAt : Date.now(),
        }))
    : [];

  const preferencesLearned = Array.isArray(obj.preferencesLearned)
    ? obj.preferencesLearned
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .slice(0, 16)
    : [];

  const styleCache: CachedStyleTemplate[] = Array.isArray(obj.styleCache)
    ? obj.styleCache
        .filter((s): s is CachedStyleTemplate =>
          Boolean(s && typeof s === 'object' && typeof s.bodyTemplate === 'string' && s.bodyTemplate.trim())
        )
        .slice(0, MAX_STYLE_TEMPLATES)
    : [];

  const speechBank = createBaseSpeechBank();
  if (obj.speechBank && typeof obj.speechBank === 'object') {
    (Object.keys(BASE_SPEECH_BANK) as LocalSpeechCategory[]).forEach((cat) => {
      const list = obj.speechBank?.[cat];
      if (!Array.isArray(list)) return;
      const existingTemplates = new Set(speechBank[cat].map((e) => e.template));
      for (const item of list) {
        if (
          item &&
          typeof item === 'object' &&
          typeof item.template === 'string' &&
          item.template.trim() &&
          !existingTemplates.has(item.template.trim())
        ) {
          existingTemplates.add(item.template.trim());
          speechBank[cat].unshift({
            id: typeof item.id === 'string' && item.id ? item.id : `ai-${cat}-${Date.now()}`,
            category: cat,
            template: item.template.trim().slice(0, 180),
            learnedFromAi: Boolean(item.learnedFromAi),
            createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
          });
        }
      }
      speechBank[cat] = speechBank[cat].slice(0, MAX_SPEECH_ENTRIES_PER_CAT);
    });
  }

  return {
    version: 1,
    facts,
    preferencesLearned,
    styleCache,
    speechBank,
  };
}

export function loadStoredPetMemoryEngine(): PetMemoryEngineState {
  try {
    const raw = localStorage.getItem(PET_MEMORY_ENGINE_STORAGE_KEY);
    if (!raw) return createInitialPetMemoryEngine();
    return sanitizePetMemoryEngine(JSON.parse(raw));
  } catch {
    return createInitialPetMemoryEngine();
  }
}

export function persistPetMemoryEngine(state: PetMemoryEngineState): void {
  try {
    localStorage.setItem(PET_MEMORY_ENGINE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function recordStructuredPetMemoryFact(
  state: PetMemoryEngineState,
  input: {
    category: StructuredMemoryCategory;
    text: string;
    tags?: string[];
    preferenceLabel?: string;
    nowMs?: number;
  }
): PetMemoryEngineState {
  const cleanedText = input.text.trim().slice(0, 160);
  if (!cleanedText) return state;
  const nowMs = input.nowMs ?? Date.now();

  const recentDuplicate = state.facts.find(
    (f) =>
      f.category === input.category &&
      f.text.toLowerCase() === cleanedText.toLowerCase() &&
      nowMs - f.createdAt < 10 * 60_000
  );
  if (recentDuplicate) return state;

  const nextFact: StructuredPetMemoryFact = {
    id: `fact-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    category: input.category,
    text: cleanedText,
    tags: (input.tags ?? []).slice(0, 5),
    createdAt: nowMs,
  };

  let nextPrefs = state.preferencesLearned;
  if (input.preferenceLabel && input.preferenceLabel.trim()) {
    const pref = input.preferenceLabel.trim();
    nextPrefs = [pref, ...state.preferencesLearned.filter((p) => p !== pref)].slice(0, 16);
  }

  return {
    ...state,
    facts: [nextFact, ...state.facts].slice(0, MAX_STRUCTURED_FACTS),
    preferencesLearned: nextPrefs,
  };
}

function templatizeTextForStyleCache(
  rawText: string,
  context: { objectLabel?: string; mood?: string; timeLabel?: string }
): string {
  let out = rawText.trim();
  if (context.objectLabel && context.objectLabel.length >= 4) {
    const escaped = context.objectLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(escaped, 'gi'), '{objeto}');
  }
  out = out.replace(/\b(manhã|tarde|noite|dia)\b/i, '{periodo}');
  return out.slice(0, 260);
}

export function cacheAiStyleSample(
  state: PetMemoryEngineState,
  input: {
    source: StyleCacheSource;
    title?: string;
    body: string;
    mood?: string;
    objectLabel?: string;
    speechCategory?: LocalSpeechCategory;
    nowMs?: number;
  }
): PetMemoryEngineState {
  const cleanBody = input.body.trim();
  if (cleanBody.length < 18) return state;
  const nowMs = input.nowMs ?? Date.now();

  const bodyTemplate = templatizeTextForStyleCache(cleanBody, {
    objectLabel: input.objectLabel,
    mood: input.mood,
  });
  const titleTemplate = input.title
    ? templatizeTextForStyleCache(input.title, { objectLabel: input.objectLabel }).slice(0, 56)
    : undefined;

  const already = state.styleCache.some(
    (s) => s.bodyTemplate.toLowerCase() === bodyTemplate.toLowerCase()
  );
  const nextStyleCache = already
    ? state.styleCache
    : [
        {
          id: `style-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          source: input.source,
          titleTemplate,
          bodyTemplate,
          moodTag: input.mood,
          objectTag: input.objectLabel,
          createdAt: nowMs,
        },
        ...state.styleCache,
      ].slice(0, MAX_STYLE_TEMPLATES);

  let nextSpeechBank = state.speechBank;
  if (input.speechCategory && cleanBody.length <= 155) {
    const cat = input.speechCategory;
    const catEntries = state.speechBank[cat] ?? [];
    if (!catEntries.some((e) => e.template === bodyTemplate)) {
      nextSpeechBank = {
        ...state.speechBank,
        [cat]: [
          {
            id: `learned-${cat}-${nowMs}`,
            category: cat,
            template: bodyTemplate,
            learnedFromAi: true,
            createdAt: nowMs,
          },
          ...catEntries,
        ].slice(0, MAX_SPEECH_ENTRIES_PER_CAT),
      };
    }
  }

  return {
    ...state,
    styleCache: nextStyleCache,
    speechBank: nextSpeechBank,
  };
}

export function addCustomSpeechBankLine(
  state: PetMemoryEngineState,
  category: LocalSpeechCategory,
  template: string
): PetMemoryEngineState {
  const clean = template.trim().slice(0, 180);
  if (!clean) return state;
  const current = state.speechBank[category] ?? [];
  if (current.some((e) => e.template === clean)) return state;
  return {
    ...state,
    speechBank: {
      ...state.speechBank,
      [category]: [
        {
          id: `custom-${category}-${Date.now()}`,
          category,
          template: clean,
          learnedFromAi: false,
          createdAt: Date.now(),
        },
        ...current,
      ].slice(0, MAX_SPEECH_ENTRIES_PER_CAT),
    },
  };
}

function getPeriodLabelPt(timeOfDay: TimeOfDay): string {
  if (timeOfDay === 'night') return 'noitinha';
  if (timeOfDay === 'dusk') return 'fim de tarde';
  return 'dia';
}

function fillTemplatePlaceholders(
  template: string,
  params: {
    objectLabel: string;
    timeOfDay: TimeOfDay;
    moodLabel: string;
    recentFactText: string;
  }
): string {
  const periodLabel = getPeriodLabelPt(params.timeOfDay);
  let out = template
    .replace(/\{objeto\}/gi, params.objectLabel)
    .replace(/\{periodo\}/gi, periodLabel)
    .replace(/\{humor\}/gi, params.moodLabel.toLowerCase())
    .replace(/\{lembranca_curta\}/gi, params.recentFactText);

  if (!template.includes('{objeto}') && params.objectLabel && Math.random() < 0.25) {
    out = `${out} (${params.objectLabel})`;
  }
  return out;
}

export function resolveLocalSpeechCategory(params: {
  pet: PetState;
  timeOfDay: TimeOfDay;
  dirtyContext?: boolean;
  cityContext?: boolean;
  achievementContext?: boolean;
}): LocalSpeechCategory {
  const { pet, dirtyContext, cityContext, achievementContext } = params;
  if (dirtyContext || pet.grumpyTimer > 0 || (pet.hygiene ?? 100) < 35) {
    return 'bronca_sujeira';
  }
  if (pet.energy < 35) {
    return 'cansaco';
  }
  if (achievementContext) {
    return 'conquista';
  }
  if (cityContext) {
    return 'relacionamentos_cidade';
  }
  if (pet.affinity >= 65 && pet.mentalEnergy >= 55 && Math.random() < 0.55) {
    return 'humor_alto';
  }
  return 'periodo_dia';
}

export function composeLocalSmartSpeech(
  state: PetMemoryEngineState,
  params: {
    category: LocalSpeechCategory;
    objectLabel?: string;
    timeOfDay: TimeOfDay;
    moodLabel: string;
  }
): string {
  const objectLabel = params.objectLabel || 'meu cantinho';
  const matchingFact =
    state.facts.find((f) =>
      params.category === 'relacionamentos_cidade'
        ? f.category === 'outing'
        : params.category === 'bronca_sujeira'
          ? f.category === 'scolding'
          : params.category === 'conquista'
            ? f.category === 'achievement' || f.category === 'career'
            : true
    ) ?? state.facts[0];

  const recentFactText = matchingFact
    ? matchingFact.text.replace(/[.!?]+$/, '')
    : 'tudo anda bem interessante por aqui';

  // Prefer AI style-cached variation ~35% of the time if available, mixing context locally
  const styleCandidates = state.styleCache.filter((s) => s.source !== 'diary');
  if (styleCandidates.length > 0 && Math.random() < 0.35) {
    const picked = styleCandidates[Math.floor(Math.random() * styleCandidates.length)];
    return fillTemplatePlaceholders(picked.bodyTemplate, {
      objectLabel,
      timeOfDay: params.timeOfDay,
      moodLabel: params.moodLabel,
      recentFactText,
    });
  }

  const pool = state.speechBank[params.category] ?? state.speechBank.periodo_dia;
  const entry = pool[Math.floor(Math.random() * pool.length)];
  return fillTemplatePlaceholders(entry.template, {
    objectLabel,
    timeOfDay: params.timeOfDay,
    moodLabel: params.moodLabel,
    recentFactText,
  });
}

export function composeStyleVariationDiary(
  state: PetMemoryEngineState,
  params: {
    objectLabel: string;
    timeOfDay: TimeOfDay;
    moodLabel: string;
  }
): { title: string; content: string } | null {
  const diaryCache = state.styleCache.filter((s) => s.source === 'diary');
  if (diaryCache.length === 0) return null;

  const picked = diaryCache[Math.floor(Math.random() * diaryCache.length)];
  const recentFactText =
    state.facts[0]?.text ?? 'Mais um dia cheio de descobertas no nosso cantinho.';

  const title = picked.titleTemplate
    ? fillTemplatePlaceholders(picked.titleTemplate, {
        objectLabel: params.objectLabel,
        timeOfDay: params.timeOfDay,
        moodLabel: params.moodLabel,
        recentFactText,
      })
    : `Notas sobre ${params.objectLabel}`;

  const body = fillTemplatePlaceholders(picked.bodyTemplate, {
    objectLabel: params.objectLabel,
    timeOfDay: params.timeOfDay,
    moodLabel: params.moodLabel,
    recentFactText,
  });

  const factAppendix =
    state.facts.length > 0 && !body.includes(state.facts[0].text.slice(0, 12))
      ? ` Lembrei também disso: ${state.facts[0].text}`
      : '';

  return {
    title,
    content: `${body}${factAppendix}`.trim(),
  };
}

export function formatPetMemoryForPrompt(
  state: PetMemoryEngineState,
  limit = 6
): string {
  const lines: string[] = [];
  if (state.preferencesLearned.length > 0) {
    lines.push(`Preferências observadas: ${state.preferencesLearned.slice(0, 5).join(', ')}.`);
  }
  const topFacts = state.facts.slice(0, limit);
  for (const f of topFacts) {
    const meta = MEMORY_FACT_CATEGORY_META[f.category];
    lines.push(`- [${meta.label}] ${f.text}`);
  }
  return lines.join('\n');
}
