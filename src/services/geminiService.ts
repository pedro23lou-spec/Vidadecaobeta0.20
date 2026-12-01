import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AccessoryStyle,
  BackFeature,
  BodyShape,
  ChatMessage,
  EarType,
  FaceFeature,
  InitialTemperament,
  PetAppearance,
  PetGender,
  PetTraits,
  PlayerGender,
  TimeOfDay,
  TraitKey,
  WeatherType,
} from '../types/game';

export type GeminiApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number; code?: string };

export const GEMINI_API_KEY_STORAGE_KEY = 'cantinho_pet_gemini_api_key_v1';
export const AI_OFFLINE_MODE_STORAGE_KEY = 'cantinho_pet_ai_offline_mode_v1';

const GEMINI_MODELS = ['gemini-3.1-flash-lite', 'gemini-4-hydrogen'] as const;

const VALID_TRAITS: readonly TraitKey[] = [
  'curioso',
  'nerd',
  'filosofo',
  'artistico',
  'carinhoso',
  'trabalhador',
  'preguicoso',
  'competitivo',
];

const BODY_SHAPES: readonly BodyShape[] = ['round', 'boxy_robot', 'ghost_tail', 'chubby'];
const EAR_TYPES: readonly EarType[] = [
  'cat',
  'bat_pointed',
  'bear_round',
  'antennas',
  'horns',
  'none',
];
const BACK_FEATURES: readonly BackFeature[] = [
  'bat_wings',
  'angel_wings',
  'tail',
  'jetpack',
  'none',
];
const FACE_FEATURES: readonly FaceFeature[] = ['cute_eyes', 'robot_visor', 'fangs', 'beak'];
const ACCESSORY_STYLES: readonly AccessoryStyle[] = [
  'scarf',
  'crown',
  'bow',
  'glasses',
  'cap',
  'sunglasses',
  'headphones',
  'none',
];

const ALLOWED_TIME_LABELS: Record<string, string> = {
  day: 'dia ensolarado',
  dusk: 'entardecer dourado',
  night: 'noite aconchegante',
};

const ALLOWED_WEATHER_LABELS: Record<string, string> = {
  sunny: 'ensolarado e agradável',
  cloudy: 'nublado com nuvens passando',
  rainy: 'chuvoso lá fora no quintal',
};

export function isAiOfflineMode(): boolean {
  try {
    return window.localStorage.getItem(AI_OFFLINE_MODE_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAiOfflineMode(offline: boolean): void {
  try {
    if (offline) {
      window.localStorage.setItem(AI_OFFLINE_MODE_STORAGE_KEY, 'true');
    } else {
      window.localStorage.removeItem(AI_OFFLINE_MODE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function getStoredGeminiApiKey(): string {
  try {
    return (window.localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

export function setStoredGeminiApiKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  try {
    if (!trimmed) {
      window.localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
    } else {
      window.localStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, trimmed);
      window.localStorage.removeItem(AI_OFFLINE_MODE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restrictions
  }
  return trimmed;
}

export function clearStoredGeminiApiKey(): void {
  try {
    window.localStorage.removeItem(GEMINI_API_KEY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function hasStoredGeminiApiKey(): boolean {
  return getStoredGeminiApiKey().length > 0;
}

export async function getGeminiKeyAvailability(): Promise<{
  hasLocalKey: boolean;
  hasServerKey: boolean;
  hasAnyKey: boolean;
}> {
  const hasLocalKey = hasStoredGeminiApiKey();
  let hasServerKey = false;
  try {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 1800);
    const res = await fetch('/api/pet/status', { signal: controller.signal });
    window.clearTimeout(timeout);
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        hasServerKey?: boolean;
      } | null;
      hasServerKey = Boolean(json?.ok && json?.hasServerKey);
    }
  } catch {
    hasServerKey = false;
  }
  return {
    hasLocalKey,
    hasServerKey,
    hasAnyKey: hasLocalKey || hasServerKey,
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.round(Math.max(min, Math.min(max, val)));
}

function safeStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : fallback;
}

function safeHexColor(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

function safeStrArray(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim().slice(0, maxItemLen))
    .slice(0, maxItems);
}

function sanitizeTraits(raw: unknown): PetTraits {
  const base: PetTraits = {
    curioso: 20,
    nerd: 15,
    filosofo: 15,
    artistico: 20,
    carinhoso: 25,
    trabalhador: 15,
    preguicoso: 15,
    competitivo: 12,
  };
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    for (const key of VALID_TRAITS) {
      base[key] = clampNum(obj[key], 0, 100, base[key]);
    }
  }
  return base;
}

function parseJsonResponse<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;
  return JSON.parse(jsonSlice) as T;
}

function sanitizeSvgMarkup(rawSvg: string): string {
  const trimmed = rawSvg.trim();
  const svgMatch = trimmed.match(/<svg[\s\S]*<\/svg>/i);
  if (!svgMatch) {
    throw new Error('O modelo não retornou um código SVG válido.');
  }
  return svgMatch[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
    .replace(/<object[\s\S]*?<\/object>/gi, '')
    .replace(/<embed[\s\S]*?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, '');
}

function buildBrowserPersonalityBlock(params: {
  petName: string;
  gender: PetGender;
  playerName?: string;
  playerGender?: PlayerGender;
  age?: number;
  initialTemperament: InitialTemperament;
  petTypeLabel?: string;
  creatorTraits?: string[];
  affinity: number;
  chatResistance?: number;
  hunger?: number;
  hygiene?: number;
  isGrumpy?: boolean;
  adultMode?: boolean;
}): string {
  const { petName, gender, initialTemperament, affinity } = params;
  const isWoman = params.playerGender === 'mulher';
  const cleanPlayerName = safeStr(params.playerName, 24);
  const playerLabel = cleanPlayerName || (isWoman ? 'Amiga' : 'Amigo');
  const playerArticle = isWoman ? 'a' : 'o';
  const playerDe = isWoman ? 'da' : 'do';
  const playerPron = isWoman ? 'ela' : 'ele';
  const hygiene = params.hygiene ?? 85;
  const hunger = params.hunger ?? 75;
  const resistance = Math.max(
    0,
    Math.min(100, params.chatResistance ?? (affinity <= 0 ? 100 : 0))
  );
  const genderRule =
    gender === 'feminino'
      ? `Gênero do pet: Feminino. Use SEMPRE concordância gramatical feminina em primeira pessoa para ${petName}.`
      : `Gênero do pet: Masculino. Use SEMPRE concordância gramatical masculina em primeira pessoa para ${petName}.`;

  const playerRule = cleanPlayerName
    ? `Tutor(a) / Jogador(a): ${cleanPlayerName} (${isWoman ? 'Mulher' : 'Homem'}). Chame-${playerArticle} pelo nome (${cleanPlayerName}) naturalmente (nunca use "humano") e use concordância gramatical ${isWoman ? 'feminina' : 'masculina'} ao falar com ou sobre ${playerPron}.`
    : `Tutor(a) / Jogador(a): ${isWoman ? 'Mulher' : 'Homem'}. Use concordância gramatical ${isWoman ? 'feminina' : 'masculina'} ao falar com ou sobre ${playerPron} e NUNCA use termos genéricos como "oi humano".`;

  const stage = affinity >= 66 ? 'parceirao' : affinity >= 26 ? 'media' : 'baixa';
  const tempLabels: Record<InitialTemperament, string> = {
    fofinho: 'Fofinho & Carinhoso',
    rabugento: 'Rabugento & Grotescão',
    descolado: 'Descolado & Zueiro',
    intelectual: 'Sério & Intelectual',
  };

  let stageRule = '';
  if (affinity <= 0) {
    if (resistance >= 65) {
      stageRule = `Estágio RESSENTIDO / HOSTIL (Afinidade 0 · Resistência Alta ${resistance}%): você está profundamente magoado(a), ríspido(a), arisco(a) e na defensiva com ${cleanPlayerName ? `${playerArticle} ${cleanPlayerName}` : playerPron}. Não perdoe fácil na primeira tentativa.`;
    } else if (resistance >= 30) {
      stageRule = `Estágio RESSENTIDO EM TRANSIÇÃO (Afinidade 0 · Resistência ${resistance}%): você ainda guarda mágoa e desconfiança, mas começou a baixar um pouco a guarda.`;
    } else {
      stageRule = `Estágio RESSENTIDO CEDENDO (Afinidade 0 · Resistência Baixa ${resistance}%): a paciência ${cleanPlayerName ? `${playerDe} ${cleanPlayerName}` : playerDe + ' parceir' + playerArticle} amoleceu sua resistência; você suspira e aceita recomeçar devagar.`;
    }
  } else if (stage === 'baixa') {
    stageRule = `Estágio Afinidade Baixa (0-25): aja de forma intensa no temperamento ${tempLabels[initialTemperament]}.`;
  } else if (stage === 'media') {
    stageRule = `Estágio Afinidade Média (26-65): ganhando confiança mantendo o estilo ${tempLabels[initialTemperament]}.`;
  } else {
    stageRule = `Estágio Afinidade Alta (66-100 · Parceirão Leal): profundamente leal e próximo(a) ${cleanPlayerName ? `${playerDe} ${cleanPlayerName}` : playerDe + ' parceir' + playerArticle}.`;
  }

  const neglectNotes: string[] = [];
  if (hygiene < 25) neglectNotes.push(`está sujo(a) (Higiene ${hygiene}%)`);
  if (hunger <= 5) neglectNotes.push('está com fome zerada');
  if (params.isGrumpy || affinity <= 0) neglectNotes.push('está emburrado(a)/ressentido(a)');

  const adultRule = params.adultMode
    ? 'MODO +18 SEM FILTRO ATIVADO: seja super sincero(a) e direto(a), liberando palavrões pesados em pt-BR quando estiver bravo(a) ou negligenciado(a).'
    : 'Tom padrão seguro: sem palavrões pesados.';

  const ageLine =
    typeof params.age === 'number' && Number.isFinite(params.age)
      ? `Idade: ${Math.max(1, Math.round(params.age))} ano(s).`
      : '';
  const typeLine = params.petTypeLabel ? `Tipo de Pet: ${params.petTypeLabel}.` : '';
  const creatorTraitsLine =
    Array.isArray(params.creatorTraits) && params.creatorTraits.length > 0
      ? `Traços escolhidos na criação: ${params.creatorTraits.join(', ')}.`
      : '';

  return [
    genderRule,
    playerRule,
    ageLine,
    typeLine,
    creatorTraitsLine,
    `Temperamento Inicial: ${tempLabels[initialTemperament]} | Afinidade atual: ${affinity}/100.`,
    stageRule,
    neglectNotes.length > 0 ? `Estado emocional atual: ${neglectNotes.join('; ')}.` : '',
    adultRule,
  ]
    .filter(Boolean)
    .join('\n');
}

function stripTrailingMetaTag(raw: string): {
  visibleText: string;
  affinityDelta?: number;
  traitKey?: TraitKey;
  traitDelta?: number;
} {
  const fullMatch = raw.match(/\[\[\s*(-?\d+)\s*\|\s*([^\s|\]]+)\s*\|\s*(\d+)\s*\]\]/i);
  const visibleText = raw.replace(/\[\[.*?\]\]/gs, '').replace(/\s+\n/g, '\n').trim();
  if (fullMatch) {
    const normalizedTrait = fullMatch[2]
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') as TraitKey;
    return {
      visibleText,
      affinityDelta: clampNum(Number(fullMatch[1]), -5, 5, 1),
      traitKey: VALID_TRAITS.includes(normalizedTrait) ? normalizedTrait : 'carinhoso',
      traitDelta: clampNum(Number(fullMatch[3]), 0, 3, 1),
    };
  }
  return { visibleText };
}

function isApologyMessage(text: string): boolean {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  return /\b(desculp\w*|perdo\w*|perdao|foi mal|sinto muito|lamento|arrepend\w*|me perdoa|fazer as pazes|pazes)\b/.test(
    normalized
  );
}

type ChatMessageTone = 'pacify' | 'warm' | 'hostile' | 'neutral';

function classifyChatMessageTone(text: string): ChatMessageTone {
  const normalized = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (
    /\b(idiota|burr\w*|chat\w*|odeio|detesto|cala a boca|cale a boca|lixo|inutil|nojent\w*|fei\w*|tont\w*|imbecil|otari\w*|vagabund\w*|merda|bosta|porra|caralho|desgrac\w*|vai se|some daqui|cala boca|besta|ridicul\w*)\b/.test(
      normalized
    )
  ) {
    return 'hostile';
  }
  if (
    isApologyMessage(text) ||
    /\b(calma|acalma|paz|sem briga|nao fica brav\w*|nao fique brav\w*|vamos conversar|quero te ouvir|errei|prometo cuidar|tudo bem entre nos|fica bem|estou aqui)\b/.test(
      normalized
    )
  ) {
    return 'pacify';
  }
  if (
    /\b(amo|adoro|gosto muito|gosto de voce|carinho|fof\w*|lind\w*|querid\w*|amig\w*|parceir\w*|orgulho|saudade|obrigad\w*|parabens|incrivel|abrac\w*|beij\w*|melhor pet|bonit\w*)\b/.test(
      normalized
    )
  ) {
    return 'warm';
  }
  return 'neutral';
}

export type DiaryApologyStatus = 'none' | 'eligible' | 'blocked_repeat';

function computeChatAffinityOutcome(params: {
  affinity: number;
  currentResistance: number;
  tone: ChatMessageTone;
  isApology?: boolean;
  parsedDelta?: number;
  diaryApologyStatus?: DiaryApologyStatus;
  diaryApologyBlockedRemainingMin?: number;
}): {
  affinityDelta: number;
  nextResistance: number;
  toneNote: string;
  diaryForgiven?: boolean;
} {
  const {
    affinity,
    currentResistance,
    tone,
    isApology = false,
    parsedDelta,
    diaryApologyStatus = 'none',
    diaryApologyBlockedRemainingMin,
  } = params;
  const aiDelta = typeof parsedDelta === 'number' ? parsedDelta : 2;

  if (diaryApologyStatus === 'blocked_repeat') {
    if (tone === 'hostile') {
      const nextResistance = Math.min(100, Math.max(85, currentResistance + 10));
      return {
        affinityDelta: -2,
        nextResistance,
        toneNote: 'Tom hostil piorou ainda mais após reincidência no diário',
        diaryForgiven: false,
      };
    }
    if (isApology || tone === 'pacify') {
      const waitSuffix =
        diaryApologyBlockedRemainingMin && diaryApologyBlockedRemainingMin > 0
          ? ` (aguarde ${diaryApologyBlockedRemainingMin} min)`
          : '';
      return {
        affinityDelta: 0,
        nextResistance: Math.max(85, currentResistance),
        toneNote: `Desculpa recusada — reincidência antes de 30 min${waitSuffix}`,
        diaryForgiven: false,
      };
    }
    const nextResistance = Math.max(70, currentResistance - (tone === 'warm' ? 6 : 2));
    return {
      affinityDelta: affinity <= 0 ? 0 : 1,
      nextResistance,
      toneNote: 'Ainda desconfiado(a) pela reincidência no diário',
      diaryForgiven: false,
    };
  }

  if (diaryApologyStatus === 'eligible') {
    if (tone === 'hostile') {
      return {
        affinityDelta: -3,
        nextResistance: Math.min(100, currentResistance + 20),
        toneNote: 'Fala ríspida atrapalhou o pedido de desculpas',
        diaryForgiven: false,
      };
    }
    if (isApology) {
      const nextResistance = Math.max(0, currentResistance - 40);
      if (nextResistance <= 0) {
        return {
          affinityDelta: currentResistance >= 30 ? 11 : 10,
          nextResistance: 0,
          toneNote: 'Perdoou o flagra no diário e recuperou afinidade!',
          diaryForgiven: true,
        };
      }
      return {
        affinityDelta: 4,
        nextResistance,
        toneNote: 'Pedido de desculpa ouvido — continue acalmando',
        diaryForgiven: false,
      };
    }
    if (tone === 'pacify') {
      const nextResistance = Math.max(0, currentResistance - 30);
      if (nextResistance <= 0) {
        return {
          affinityDelta: 10,
          nextResistance: 0,
          toneNote: 'Perdoou o flagra no diário e recuperou afinidade!',
          diaryForgiven: true,
        };
      }
      return {
        affinityDelta: 3,
        nextResistance,
        toneNote: 'Clima acalmando aos poucos...',
        diaryForgiven: false,
      };
    }
    if (tone === 'warm') {
      if (currentResistance <= 25) {
        return {
          affinityDelta: 10,
          nextResistance: 0,
          toneNote: 'Perdoou o flagra no diário e recuperou afinidade!',
          diaryForgiven: true,
        };
      }
      const nextResistance = Math.max(20, currentResistance - 15);
      return {
        affinityDelta: 2,
        nextResistance,
        toneNote: 'Carinho ajuda, mas um pedido de desculpas resolve melhor',
        diaryForgiven: false,
      };
    }
    const nextResistance = Math.max(25, currentResistance - 8);
    return {
      affinityDelta: affinity <= 0 ? 0 : 1,
      nextResistance,
      toneNote: 'Ainda espera um pedido de desculpas sincero',
      diaryForgiven: false,
    };
  }

  if (affinity <= 0) {
    if (tone === 'hostile') {
      const nextResistance = Math.min(100, currentResistance + 15);
      return {
        affinityDelta: -2,
        nextResistance,
        toneNote: 'Tom hostil aumentou a resistência',
      };
    }
    if (tone === 'pacify') {
      const nextResistance = Math.max(0, currentResistance - 34);
      const affinityDelta =
        nextResistance >= 55 ? 1 : nextResistance >= 25 ? 4 : Math.max(8, aiDelta + 5);
      return {
        affinityDelta,
        nextResistance,
        toneNote:
          nextResistance >= 55
            ? 'Resistência diminuiu um pouco'
            : nextResistance >= 25
              ? 'Começando a baixar a guarda'
              : 'Perdoou e recuperou afinidade!',
      };
    }
    if (tone === 'warm') {
      const nextResistance = Math.max(0, currentResistance - 22);
      const affinityDelta =
        nextResistance >= 60 ? 0 : nextResistance >= 25 ? 3 : 7;
      return {
        affinityDelta,
        nextResistance,
        toneNote:
          nextResistance >= 60
            ? 'Ainda na defensiva, mas ouviu'
            : nextResistance >= 25
              ? 'Carinho reduzindo a mágoa'
              : 'Coração amolecendo!',
      };
    }
    const nextResistance = Math.max(0, currentResistance - 10);
    const affinityDelta = nextResistance >= 50 ? 0 : 2;
    return {
      affinityDelta,
      nextResistance,
      toneNote:
        nextResistance >= 50
          ? 'Ainda arredio(a) na conversa'
          : 'Conversa está ajudando a aproximar',
    };
  }

  if (tone === 'hostile') {
    const nextResistance = Math.min(100, currentResistance + 18);
    const penalty = aiDelta < 0 ? Math.max(-5, Math.min(-2, aiDelta)) : -3;
    return {
      affinityDelta: penalty,
      nextResistance,
      toneNote: 'Fala ríspida feriu a afinidade',
    };
  }

  const nextResistance = Math.max(
    0,
    currentResistance - (tone === 'pacify' || tone === 'warm' ? 25 : 12)
  );
  if (tone === 'pacify' || tone === 'warm') {
    const gain = Math.max(3, Math.min(6, aiDelta > 0 ? aiDelta + 1 : 3));
    return {
      affinityDelta: gain,
      nextResistance,
      toneNote: tone === 'pacify' ? 'Diálogo apaziguador' : 'Conversa afetuosa',
    };
  }

  const gain = aiDelta < 0 ? Math.max(-2, aiDelta) : Math.max(2, Math.min(4, aiDelta));
  return {
    affinityDelta: gain,
    nextResistance,
    toneNote: gain > 0 ? 'Boa conversa' : 'Clima tenso na conversa',
  };
}

async function generateInBrowserWithKey(
  apiKey: string,
  prompt: string,
  options?: {
    systemInstruction?: string;
    responseMimeType?: string;
    responseSchema?: Record<string, unknown>;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<GeminiApiResult<string>> {
  const ai = new GoogleGenAI({ apiKey });
  const contents = options?.imageBase64
    ? {
        parts: [
          {
            inlineData: {
              mimeType: options.imageMimeType || 'image/png',
              data: options.imageBase64,
            },
          },
          { text: prompt },
        ],
      }
    : prompt;

  let lastErr: GeminiApiResult<string> = {
    ok: false,
    status: 503,
    error: 'Não foi possível obter resposta da API Gemini agora. Tente novamente.',
  };

  for (const model of GEMINI_MODELS) {
    try {
      const config: Record<string, unknown> = {};
      if (model === 'gemini-4-hydrogen') {
        config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      }
      if (options?.systemInstruction) {
        config.systemInstruction = options.systemInstruction;
      }
      if (options?.responseMimeType) {
        config.responseMimeType = options.responseMimeType;
      }
      if (options?.responseSchema) {
        config.responseSchema = options.responseSchema;
      }

      const response = await ai.models.generateContent({
        model,
        contents,
        config,
      });

      const text = (response.text ?? '').trim();
      if (!text) {
        lastErr = {
          ok: false,
          status: 502,
          error: 'O modelo Gemini retornou uma resposta vazia. Tente novamente!',
        };
        continue;
      }
      return { ok: true, data: text };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao chamar a API Gemini.';
      const upper = message.toUpperCase();
      const status =
        typeof (err as { status?: unknown })?.status === 'number'
          ? (err as { status: number }).status
          : 500;

      if (
        status === 400 ||
        status === 401 ||
        status === 403 ||
        upper.includes('API_KEY_INVALID') ||
        upper.includes('API KEY NOT VALID') ||
        upper.includes('PERMISSION_DENIED')
      ) {
        return {
          ok: false,
          status: 403,
          code: 'INVALID_API_KEY',
          error: 'Chave da API Gemini inválida ou sem permissão. Verifique a chave configurada.',
        };
      }

      if (status === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
        lastErr = {
          ok: false,
          status: 429,
          code: 'QUOTA_EXCEEDED',
          error: 'Limite de cota da API Gemini atingido no momento. Tente novamente em instantes.',
        };
        continue;
      }

      lastErr = {
        ok: false,
        status: status >= 400 && status < 600 ? status : 500,
        error: message,
      };
    }
  }

  return lastErr;
}

async function runBrowserFallbackEndpoint<T>(
  endpoint: string,
  payload: Record<string, unknown>,
  apiKey: string
): Promise<GeminiApiResult<T>> {
  if (endpoint === '/api/pet/raw') {
    const prompt = safeStr(payload.prompt, 6000);
    if (!prompt) return { ok: false, status: 400, error: 'Prompt vazio.' };
    const res = await generateInBrowserWithKey(apiKey, prompt, {
      imageBase64: typeof payload.imageBase64 === 'string' ? payload.imageBase64 : undefined,
      imageMimeType:
        typeof payload.imageMimeType === 'string' ? payload.imageMimeType : 'image/png',
      responseMimeType:
        typeof payload.responseMimeType === 'string' ? payload.responseMimeType : undefined,
    });
    return res as GeminiApiResult<T>;
  }

  if (endpoint === '/api/pet/create') {
    const petName = safeStr(payload.petName, 24, 'Pipoca');
    const description = safeStr(payload.description, 240, 'um bichinho fofo e curioso');
    const gender: PetGender = payload.gender === 'feminino' ? 'feminino' : 'masculino';
    const initialTemperament: InitialTemperament =
      payload.initialTemperament === 'rabugento' ||
      payload.initialTemperament === 'descolado' ||
      payload.initialTemperament === 'intelectual'
        ? payload.initialTemperament
        : 'fofinho';

    const personalityBlock = buildBrowserPersonalityBlock({
      petName,
      gender,
      initialTemperament,
      affinity: 50,
    });

    const prompt = [
      `Você está criando a anatomia modular 2D e personalidade inicial de um virtual pet chamado "${petName}".`,
      `Descrição desejada pelo jogador: "${description}"`,
      personalityBlock,
      `Mapeie a espécie pedida para:`,
      `- bodyShape: "round" | "boxy_robot" | "ghost_tail" | "chubby"`,
      `- earType: "cat" | "bat_pointed" | "bear_round" | "antennas" | "horns" | "none"`,
      `- backFeature: "bat_wings" | "angel_wings" | "tail" | "jetpack" | "none"`,
      `- faceFeature: "cute_eyes" | "robot_visor" | "fangs" | "beak"`,
      `- primaryColor, secondaryColor, eyeColor, accentColor em formato hex #RRGGBB`,
      `- accessory: "scarf" | "crown" | "bow" | "glasses" | "cap" | "sunglasses" | "headphones" | "none"`,
      `- tagline: frase curta em primeira pessoa (pt-BR)`,
      `- traits: inteiros de 5 a 45 para curioso, nerd, filosofo, artistico, carinhoso, trabalhador, preguicoso`,
    ].join('\n');

    const res = await generateInBrowserWithKey(apiKey, prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          primaryColor: { type: Type.STRING },
          secondaryColor: { type: Type.STRING },
          eyeColor: { type: Type.STRING },
          accentColor: { type: Type.STRING },
          bodyShape: { type: Type.STRING },
          earType: { type: Type.STRING },
          backFeature: { type: Type.STRING },
          faceFeature: { type: Type.STRING },
          accessory: { type: Type.STRING },
          tagline: { type: Type.STRING },
          traits: {
            type: Type.OBJECT,
            properties: {
              curioso: { type: Type.INTEGER },
              nerd: { type: Type.INTEGER },
              filosofo: { type: Type.INTEGER },
              artistico: { type: Type.INTEGER },
              carinhoso: { type: Type.INTEGER },
              trabalhador: { type: Type.INTEGER },
              preguicoso: { type: Type.INTEGER },
            },
          },
        },
      },
    });
    if (!res.ok) return res;
    try {
      const parsed = parseJsonResponse<Record<string, unknown>>(res.data);
      const bodyShape = BODY_SHAPES.includes(parsed.bodyShape as BodyShape)
        ? (parsed.bodyShape as BodyShape)
        : 'round';
      const earType = EAR_TYPES.includes(parsed.earType as EarType)
        ? (parsed.earType as EarType)
        : 'cat';
      const backFeature = BACK_FEATURES.includes(parsed.backFeature as BackFeature)
        ? (parsed.backFeature as BackFeature)
        : 'tail';
      const faceFeature = FACE_FEATURES.includes(parsed.faceFeature as FaceFeature)
        ? (parsed.faceFeature as FaceFeature)
        : 'cute_eyes';
      const accessory = ACCESSORY_STYLES.includes(parsed.accessory as AccessoryStyle)
        ? (parsed.accessory as AccessoryStyle)
        : 'none';

      return {
        ok: true,
        data: {
          appearance: {
            primaryColor: safeHexColor(parsed.primaryColor, '#FFE3BF'),
            secondaryColor: safeHexColor(parsed.secondaryColor, '#FFF5E6'),
            eyeColor: safeHexColor(parsed.eyeColor, '#2B1B12'),
            accentColor: safeHexColor(parsed.accentColor, '#E07A5F'),
            bodyShape,
            earType,
            backFeature,
            faceFeature,
            accessory,
            descriptionPrompt: description,
          },
          traits: sanitizeTraits(parsed.traits),
          tagline: safeStr(parsed.tagline, 140, `Oi! Eu sou ${petName}, pronto para explorar!`),
        } as T,
      };
    } catch {
      return {
        ok: false,
        status: 502,
        error: 'O modelo retornou um JSON inválido ao criar o visual do pet.',
      };
    }
  }

  if (endpoint === '/api/pet/chat') {
    const userMessage = safeStr(payload.message, 400);
    if (!userMessage) return { ok: false, status: 400, error: 'Mensagem vazia.' };
    const petName = safeStr(payload.petName, 32, 'Pipoca');
    const gender: PetGender = payload.gender === 'feminino' ? 'feminino' : 'masculino';
    const playerName = safeStr(payload.playerName, 24);
    const playerGender: PlayerGender = payload.playerGender === 'mulher' ? 'mulher' : 'homem';
    const isWoman = playerGender === 'mulher';
    const playerLabel = playerName || (isWoman ? 'Amiga' : 'Amigo');
    const playerRef = playerName ? `${isWoman ? 'a' : 'o'} ${playerName}` : isWoman ? 'sua tutora' : 'seu tutor';
    const playerPron = isWoman ? 'ela' : 'ele';
    const initialTemperament: InitialTemperament =
      payload.initialTemperament === 'rabugento' ||
      payload.initialTemperament === 'descolado' ||
      payload.initialTemperament === 'intelectual'
        ? payload.initialTemperament
        : 'fofinho';
    const mood = safeStr(payload.mood, 60, 'feliz');
    const affinity = clampNum(payload.affinity, 0, 100, 50);
    const currentResistance = clampNum(
      payload.chatResistance,
      0,
      100,
      affinity <= 0 ? 100 : 0
    );
    const hunger = clampNum(payload.hunger, 0, 100, 75);
    const energy = clampNum(payload.energy, 0, 100, 75);
    const hygiene = clampNum(payload.hygiene, 0, 100, 85);
    const health = clampNum(payload.health, 0, 100, 85);
    const grumpyActive = Boolean(payload.isGrumpy) || affinity < 26 || hygiene < 25 || hunger <= 5;
    const apologyDetected = isApologyMessage(userMessage);
    const chatTone = classifyChatMessageTone(userMessage);
    const diaryApologyStatus: DiaryApologyStatus =
      payload.diaryApologyStatus === 'eligible' || payload.diaryApologyStatus === 'blocked_repeat'
        ? payload.diaryApologyStatus
        : 'none';
    const diaryApologyBlockedRemainingMin =
      typeof payload.diaryApologyBlockedRemainingMin === 'number'
        ? Math.max(1, Math.round(payload.diaryApologyBlockedRemainingMin))
        : undefined;
    const weatherLabel = ALLOWED_WEATHER_LABELS[String(payload.weather ?? 'sunny')] ?? 'ensolarado';
    const timeOfDayRaw = String(payload.timeOfDay ?? 'day');
    const timeOfDayLabel =
      timeOfDayRaw === 'night'
        ? 'noite'
        : timeOfDayRaw === 'dusk'
          ? 'fim de tarde'
          : timeOfDayRaw === 'dawn'
            ? 'amanhecer'
            : 'dia';
    const bathroomUrgency = clampNum(payload.bathroomUrgency, 0, 100, 0);
    const embarrassedTimer = clampNum(payload.embarrassedTimer, 0, 300, 0);
    const messCount = clampNum(payload.messCount, 0, 20, 0);
    const dirtyDishes = clampNum(payload.dirtyDishes, 0, 20, 0);
    const houseComfortScore = clampNum(payload.houseComfortScore, 0, 100, 50);
    const houseComfortLabel = safeStr(payload.houseComfortLabel, 40);
    const brokenItems = safeStrArray(payload.brokenItems, 5, 40);
    const acquiredTraits = safeStrArray(payload.acquiredTraits, 6, 40);
    const longTermMemory = safeStr(payload.longTermMemory, 400);
    const recentArtTitles = safeStrArray(payload.recentArtTitles, 5, 80);
    const recentDiscoveryTitles = safeStrArray(payload.recentDiscoveryTitles, 5, 80);
    const recentEvents = safeStrArray(payload.recentEvents, 4, 100);
    const shortTermMemories = safeStrArray(payload.shortTermMemories, 5, 160);
    const petMemoryFacts = safeStr(payload.petMemoryFacts, 420);
    const rawQuestioned =
      payload.questionedDiscovery && typeof payload.questionedDiscovery === 'object'
        ? (payload.questionedDiscovery as { topic?: unknown; learned?: unknown; howItStarted?: unknown })
        : null;
    const questionedTopic = rawQuestioned ? safeStr(rawQuestioned.topic, 100) : '';
    const questionedLearned = rawQuestioned ? safeStr(rawQuestioned.learned, 260) : '';
    const questionedOrigin = rawQuestioned ? safeStr(rawQuestioned.howItStarted, 220) : '';
    const rawHistory = Array.isArray(payload.history) ? payload.history : [];
    const historyItems = rawHistory
      .slice(-6)
      .map((m: unknown) => {
        if (!m || typeof m !== 'object') return null;
        const msg = m as { sender?: string; text?: unknown };
        const sender = msg.sender === 'user' ? playerLabel : petName;
        const text = safeStr(msg.text, 220);
        return text ? `${sender}: ${text}` : null;
      })
      .filter((line): line is string => Boolean(line));

    const adultMode = Boolean(payload.adultMode);
    const age = typeof payload.age === 'number' ? clampNum(payload.age, 1, 99999, 2) : undefined;
    const petTypeLabel = safeStr(payload.petTypeLabel, 48);
    const creatorTraits = safeStrArray(payload.creatorTraits, 15, 32);
    const personalityBlock = buildBrowserPersonalityBlock({
      petName,
      gender,
      playerName,
      playerGender,
      age,
      initialTemperament,
      petTypeLabel,
      creatorTraits,
      affinity,
      chatResistance: currentResistance,
      hunger,
      hygiene,
      isGrumpy: grumpyActive,
      adultMode,
    });

    const houseConditionParts: string[] = [];
    if (embarrassedTimer > 0) {
      houseConditionParts.push('acabou de passar vergonha por um acidente fora do banheiro');
    }
    if (bathroomUrgency >= 70) {
      houseConditionParts.push(`vontade urgente de ir ao banheiro (${bathroomUrgency}%)`);
    }
    if (brokenItems.length > 0) {
      houseConditionParts.push(`eletros/itens quebrados: ${brokenItems.join(', ')}`);
    }
    if (messCount > 0 || dirtyDishes > 0) {
      houseConditionParts.push(
        `casa desarrumada (${messCount} bagunça(s), ${dirtyDishes} louça(s) suja(s))`
      );
    } else if (houseComfortScore >= 70) {
      houseConditionParts.push(
        `casa limpinha e aconchegante (${houseComfortLabel || `${houseComfortScore}/100`})`
      );
    }

    const prompt = [
      `Você é ${petName}, um virtual pet com memória, gênero definido e personalidade evolutiva.`,
      personalityBlock,
      acquiredTraits.length > 0
        ? `Traços adquiridos pelas ações do jogador (reflita sutilmente no seu tom): ${acquiredTraits.join(', ')}.`
        : '',
      `Responda diretamente para ${playerRef} em português do Brasil em texto natural (NO MÁXIMO 2 ou 3 frases curtas, sem JSON).`,
      chatTone === 'hostile'
        ? `ATENÇÃO: ${playerLabel} falou de forma rude ou agressiva. Reaja com firmeza, mágoa ou irritação compatível com seu temperamento e devolva um affinityDelta negativo.`
        : diaryApologyStatus === 'blocked_repeat'
          ? `CONTEXTO IMPORTANTE DO DIÁRIO: ${playerLabel} tentou mexer no seu diário de novo antes de completar 30 minutos do flagra anterior! Se ${playerPron} pedir desculpa agora, NÃO aceite nem perdoe — diga que quebrou a confiança de novo cedo demais e precisa de um tempo.`
          : diaryApologyStatus === 'eligible' && (apologyDetected || chatTone === 'pacify')
            ? `CONTEXTO IMPORTANTE DO DIÁRIO: Você pegou ${playerRef} olhando seu diário escondido recentemente, mas é a primeira ocorrência. Como ${playerPron} está pedindo desculpas/acalmando (resistência atual ${currentResistance}%), reconheça o arrependimento e vá perdoando conforme a resistência zera.`
            : affinity <= 0 && currentResistance >= 65
              ? `${playerLabel} está tentando falar com você com afinidade zerada e resistência alta (${currentResistance}%). Seja arisco(a)/hostil ou desconfiado(a) primeiro; só dê um mínimo sinal de abertura se ${playerPron} pedir desculpas ou apaziguar.`
              : grumpyActive && (apologyDetected || chatTone === 'pacify')
                ? `${playerLabel} está tentando apaziguar / pediu desculpas: reconheça o esforço aos poucos conforme sua resistência atual (${currentResistance}%).`
                : '',
      `Status: Fome ${hunger}% | Energia ${energy}% | Higiene ${hygiene}% | Saúde ${health}% | Banheiro ${bathroomUrgency}% | Humor: ${mood} | Clima: ${weatherLabel} (${timeOfDayLabel})`,
      houseConditionParts.length > 0
        ? `Situação atual percebida: ${houseConditionParts.join('; ')}.`
        : '',
      longTermMemory ? `Memória de longo prazo: ${longTermMemory}` : '',
      petMemoryFacts ? `Memória estruturada da rotina: ${petMemoryFacts}` : '',
      shortTermMemories.length > 0
        ? `Memórias curtas de observação ("um puxa o outro"): ${shortTermMemories.join(' | ')}`
        : '',
      questionedTopic
        ? `${playerLabel} está te questionando sobre sua pesquisa "${questionedTopic}" (${questionedOrigin ? `origem: ${questionedOrigin}; ` : ''}aprendido: ${questionedLearned}). Explique como um assunto puxou o outro!`
        : '',
      recentArtTitles.length > 0 ? `Artes criadas: ${recentArtTitles.join('; ')}` : '',
      recentDiscoveryTitles.length > 0
        ? `Descobertas recentes: ${recentDiscoveryTitles.join('; ')}`
        : '',
      recentEvents.length > 0 ? `Memórias recentes: ${recentEvents.join(' | ')}` : '',
      historyItems.length > 0 ? `Últimas mensagens:\n${historyItems.join('\n')}` : '',
      `${playerLabel}: ${userMessage}`,
      `Ao final, adicione [[affinityDelta|traitKey|traitDelta]] com affinityDelta de -5 a 5, traitKey em (curioso, nerd, filosofo, artistico, carinhoso, trabalhador, preguicoso) e traitDelta de 0 a 3.`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const res = await generateInBrowserWithKey(apiKey, prompt, {
      systemInstruction:
        'Responda como o virtual pet em no máximo 2 ou 3 frases curtas em pt-BR, terminando com [[affinityDelta|traitKey|traitDelta]].',
    });
    if (!res.ok) return res;
    const parsed = stripTrailingMetaTag(res.data);
    const reply = parsed.visibleText.replace(/\[\[.*?\]\]/gs, '').trim().slice(0, 600);
    if (!reply) return { ok: false, status: 502, error: 'Resposta vazia no chat do pet.' };
    const outcome = computeChatAffinityOutcome({
      affinity,
      currentResistance,
      tone: chatTone,
      isApology: apologyDetected,
      parsedDelta: parsed.affinityDelta,
      diaryApologyStatus,
      diaryApologyBlockedRemainingMin,
    });
    return {
      ok: true,
      data: {
        reply,
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        diaryForgiven: outcome.diaryForgiven,
        traitKey: parsed.traitKey ?? 'carinhoso',
        traitDelta: parsed.traitDelta ?? 1,
      } as T,
    };
  }

  if (endpoint === '/api/pet/paint' || endpoint === '/api/pet/collab-paint') {
    const petName = safeStr(payload.petName, 32, 'Pipoca');
    const gender: PetGender = payload.gender === 'feminino' ? 'feminino' : 'masculino';
    const initialTemperament: InitialTemperament =
      payload.initialTemperament === 'rabugento' ||
      payload.initialTemperament === 'descolado' ||
      payload.initialTemperament === 'intelectual'
        ? payload.initialTemperament
        : 'fofinho';
    const affinity = clampNum(payload.affinity, 0, 100, 50);
    const hygiene = clampNum(payload.hygiene, 0, 100, 85);
    const hunger = clampNum(payload.hunger, 0, 100, 75);
    const mood = safeStr(payload.mood, 60, 'criativo');
    const timeLabel = ALLOWED_TIME_LABELS[String(payload.timeOfDay ?? 'day')] ?? 'dia ensolarado';
    const isCollab = endpoint === '/api/pet/collab-paint';
    const imageBase64 = typeof payload.imageBase64 === 'string' ? payload.imageBase64.trim() : '';
    const sketchSummary = safeStr(payload.sketchSummary, 240);
    const sketchElements = safeStrArray(payload.sketchElements, 6, 80);

    const prompt = [
      isCollab
        ? `Você é ${petName}. O esboço do jogador está na imagem anexa e será mantido no fundo: retorne um SVG 200x200 com FUNDO TRANSPARENTE (sem <rect> opaco cobrindo 200x200) contendo apenas os traços e detalhes complementares coerentes com o que foi desenhado.`
        : `Você é ${petName}, criando uma pintura original em SVG 200x200.`,
      buildBrowserPersonalityBlock({ petName, gender, initialTemperament, affinity, hunger, hygiene }),
      `Humor: ${mood} | Momento: ${timeLabel}`,
      isCollab && sketchSummary ? `Leitura espacial do esboço: ${sketchSummary}` : '',
      isCollab && sketchElements.length > 0 ? `Elementos detectados: ${sketchElements.join(', ')}` : '',
      isCollab
        ? `REGRA DE FIDELIDADE: identifique literalmente o que está desenhado na imagem (ex.: sol, mar, ondas, céu, casa, coração, árvores) e dê título, explicação e complementos visuais diretamente ligados a esse mesmo tema, sem inventar assuntos sem relação.`
        : '',
      `Retorne APENAS JSON com "title", "explanation" (pt-BR) e "svg" (<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">...</svg> sem scripts).`,
    ]
      .filter(Boolean)
      .join('\n');

    const res = await generateInBrowserWithKey(apiKey, prompt, {
      imageBase64: isCollab ? imageBase64 : undefined,
      imageMimeType: 'image/png',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          svg: { type: Type.STRING },
        },
      },
    });
    if (!res.ok) return res;
    try {
      const parsed = parseJsonResponse<{ title?: string; explanation?: string; svg?: string }>(
        res.data
      );
      if (!parsed.title || !parsed.explanation || !parsed.svg) {
        return { ok: false, status: 502, error: 'Formato incompleto da pintura.' };
      }
      return {
        ok: true,
        data: {
          title: parsed.title.trim().slice(0, 120),
          explanation: parsed.explanation.trim().slice(0, 800),
          svg: sanitizeSvgMarkup(parsed.svg),
        } as T,
      };
    } catch (err: unknown) {
      return {
        ok: false,
        status: 502,
        error: err instanceof Error ? err.message : 'Erro ao interpretar pintura SVG.',
      };
    }
  }

  if (endpoint === '/api/pet/discover') {
    const petName = safeStr(payload.petName, 32, 'Pipoca');
    const gender: PetGender = payload.gender === 'feminino' ? 'feminino' : 'masculino';
    const initialTemperament: InitialTemperament =
      payload.initialTemperament === 'rabugento' ||
      payload.initialTemperament === 'descolado' ||
      payload.initialTemperament === 'intelectual'
        ? payload.initialTemperament
        : 'fofinho';
    const affinity = clampNum(payload.affinity, 0, 100, 50);
    const hygiene = clampNum(payload.hygiene, 0, 100, 85);
    const mood = safeStr(payload.mood, 60, 'curioso');
    const previousTopics = safeStrArray(payload.previousTopics, 8, 80);
    const triggerObservation = safeStr(payload.triggerObservation, 240);
    const petMemoryFacts = safeStr(payload.petMemoryFacts, 420);

    const prompt = [
      `Você é ${petName}, pesquisando uma curiosidade real na internet.`,
      buildBrowserPersonalityBlock({ petName, gender, initialTemperament, affinity, hygiene }),
      `Humor: ${mood}`,
      triggerObservation ? `Gatilho na rotina ("um puxa o outro"): ${triggerObservation}` : '',
      petMemoryFacts ? `Fatos persistentes da rotina: ${petMemoryFacts}` : '',
      previousTopics.length > 0 ? `Evite repetir: ${previousTopics.join('; ')}` : '',
      `Retorne APENAS JSON: "topic", "learned" (2 a 3 frases pt-BR), "traitKey" ("curioso"|"nerd"|"filosofo"|"artistico"|"carinhoso"), "traitDelta" (2..5).`,
    ]
      .filter(Boolean)
      .join('\n');

    const res = await generateInBrowserWithKey(apiKey, prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          learned: { type: Type.STRING },
          traitKey: { type: Type.STRING },
          traitDelta: { type: Type.INTEGER },
        },
      },
    });
    if (!res.ok) return res;
    try {
      const parsed = parseJsonResponse<{
        topic?: string;
        learned?: string;
        traitKey?: string;
        traitDelta?: number;
      }>(res.data);
      if (!parsed.topic || !parsed.learned) {
        return { ok: false, status: 502, error: 'Resposta incompleta ao gerar descoberta.' };
      }
      const allowed = ['curioso', 'nerd', 'filosofo', 'artistico', 'carinhoso'] as const;
      const traitKey = allowed.includes(parsed.traitKey as (typeof allowed)[number])
        ? (parsed.traitKey as (typeof allowed)[number])
        : 'curioso';
      return {
        ok: true,
        data: {
          topic: parsed.topic.trim().slice(0, 90),
          learned: parsed.learned.trim().slice(0, 420),
          traitKey,
          traitDelta: clampNum(parsed.traitDelta, 1, 6, 3),
        } as T,
      };
    } catch {
      return { ok: false, status: 502, error: 'Formato JSON inválido na descoberta.' };
    }
  }

  if (endpoint === '/api/pet/diary') {
    const petName = safeStr(payload.petName, 32, 'Pipoca');
    const gender: PetGender = payload.gender === 'feminino' ? 'feminino' : 'masculino';
    const playerName = safeStr(payload.playerName, 24);
    const playerGender: PlayerGender = payload.playerGender === 'mulher' ? 'mulher' : 'homem';
    const initialTemperament: InitialTemperament =
      payload.initialTemperament === 'rabugento' ||
      payload.initialTemperament === 'descolado' ||
      payload.initialTemperament === 'intelectual'
        ? payload.initialTemperament
        : 'fofinho';
    const affinity = clampNum(payload.affinity, 0, 100, 50);
    const mood = safeStr(payload.mood, 60, 'reflexivo');
    const hunger = clampNum(payload.hunger, 0, 100, 75);
    const hygiene = clampNum(payload.hygiene, 0, 100, 85);
    const recentEvents = safeStrArray(payload.recentEvents, 6, 120);
    const petMemoryFacts = safeStr(payload.petMemoryFacts, 420);

    const adultMode = Boolean(payload.adultMode);
    const age = typeof payload.age === 'number' ? clampNum(payload.age, 1, 99999, 2) : undefined;
    const petTypeLabel = safeStr(payload.petTypeLabel, 48);
    const creatorTraits = safeStrArray(payload.creatorTraits, 15, 32);
    const prompt = [
      `Você é ${petName}, escrevendo no seu Diário Secreto.`,
      buildBrowserPersonalityBlock({
        petName,
        gender,
        playerName,
        playerGender,
        age,
        initialTemperament,
        petTypeLabel,
        creatorTraits,
        affinity,
        hunger,
        hygiene,
        adultMode,
      }),
      `Humor: ${mood}`,
      petMemoryFacts ? `Memória estruturada da rotina: ${petMemoryFacts}` : '',
      recentEvents.length > 0 ? `Eventos: ${recentEvents.join(' | ')}` : '',
      `Retorne JSON com "title" e "content" (2 a 4 frases sinceras em pt-BR).`,
    ]
      .filter(Boolean)
      .join('\n');

    const res = await generateInBrowserWithKey(apiKey, prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
        },
      },
    });
    if (!res.ok) return res;
    try {
      const parsed = parseJsonResponse<{ title?: string; content?: string }>(res.data);
      if (!parsed.title || !parsed.content) {
        return { ok: false, status: 502, error: 'Resposta incompleta no diário.' };
      }
      return {
        ok: true,
        data: {
          title: parsed.title.trim().slice(0, 120),
          content: parsed.content.trim().slice(0, 1200),
        } as T,
      };
    } catch {
      return { ok: false, status: 502, error: 'JSON inválido no diário.' };
    }
  }

  if (endpoint === '/api/pet/memory') {
    const petName = safeStr(payload.petName, 32, 'Pipoca');
    const playerName = safeStr(payload.playerName, 24);
    const playerGender: PlayerGender = payload.playerGender === 'mulher' ? 'mulher' : 'homem';
    const playerWith = playerName
      ? `com ${playerGender === 'mulher' ? 'a' : 'o'} ${playerName}`
      : `com ${playerGender === 'mulher' ? 'sua tutora' : 'seu tutor'}`;
    const currentMemory = safeStr(payload.currentMemory, 400);
    const recentEvents = safeStrArray(payload.recentEvents, 6, 110);
    const prompt = [
      `Resuma a memória de longo prazo do pet ${petName} ${playerWith} em até 380 caracteres em pt-BR.`,
      currentMemory ? `Memória anterior: ${currentMemory}` : '',
      recentEvents.length > 0 ? `Eventos: ${recentEvents.join(' | ')}` : '',
      `Retorne JSON com "longTermMemory".`,
    ]
      .filter(Boolean)
      .join('\n');

    const res = await generateInBrowserWithKey(apiKey, prompt, {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: { longTermMemory: { type: Type.STRING } },
      },
    });
    if (!res.ok) return res;
    try {
      const parsed = parseJsonResponse<{ longTermMemory?: string }>(res.data);
      return {
        ok: true,
        data: { longTermMemory: safeStr(parsed.longTermMemory, 400, currentMemory) } as T,
      };
    } catch {
      return { ok: false, status: 502, error: 'Erro ao resumir memória.' };
    }
  }

  return {
    ok: false,
    status: 404,
    error: 'Endpoint de IA não encontrado.',
  };
}

async function postPetApi<T>(
  endpoint: string,
  payload: Record<string, unknown>
): Promise<GeminiApiResult<T>> {
  const userKey = getStoredGeminiApiKey();

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(userKey ? { 'x-gemini-api-key': userKey } : {}),
      },
      body: JSON.stringify(payload),
    });

    const json = (await response.json().catch(() => null)) as {
      ok?: boolean;
      data?: T;
      error?: string;
      code?: string;
    } | null;

    // On static hosts (like Vercel SPA without Express routes), /api/pet/* returns 404/405 or HTML (json === null)
    const isMissingApiRoute =
      response.status === 404 || response.status === 405 || json === null;

    if (isMissingApiRoute || json?.code === 'NO_API_KEY') {
      if (userKey) {
        return runBrowserFallbackEndpoint<T>(endpoint, payload, userKey);
      }
      return {
        ok: false,
        status: 401,
        code: 'NO_API_KEY',
        error:
          'Nenhuma chave API do Gemini configurada. Insira sua chave nas configurações de criação de pet ou use o modo visual local.',
      };
    }

    if (!response.ok || !json?.ok || json.data === undefined) {
      return {
        ok: false,
        status: response.status || 500,
        code: json?.code,
        error:
          json?.error?.trim() ||
          'Não foi possível completar a solicitação da IA agora. Tente novamente.',
      };
    }

    return { ok: true, data: json.data };
  } catch (err) {
    if (userKey) {
      return runBrowserFallbackEndpoint<T>(endpoint, payload, userKey);
    }
    return {
      ok: false,
      status: 502,
      code: 'NO_API_KEY',
      error:
        err instanceof Error && err.message
          ? `Servidor de IA indisponível (${err.message}). Configure sua chave API do Gemini localmente.`
          : 'Servidor de IA indisponível. Configure sua chave API do Gemini localmente.',
    };
  }
}

export async function callGeminiDirect(
  prompt: string,
  options?: {
    responseMimeType?: string;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<GeminiApiResult<string>> {
  return postPetApi<string>('/api/pet/raw', {
    prompt,
    responseMimeType: options?.responseMimeType,
    imageBase64: options?.imageBase64,
    imageMimeType: options?.imageMimeType,
  });
}

export async function createPetAppearance(payload: {
  petName: string;
  description: string;
  gender: PetGender;
  initialTemperament: InitialTemperament;
}): Promise<
  GeminiApiResult<{
    appearance: PetAppearance;
    traits: PetTraits;
    tagline: string;
  }>
> {
  return postPetApi('/api/pet/create', payload);
}

export async function paintPetArtwork(payload: {
  petName: string;
  gender: PetGender;
  initialTemperament: InitialTemperament;
  affinity: number;
  hygiene: number;
  mood: string;
  timeOfDay: TimeOfDay;
  hunger: number;
  energy: number;
  inspiration: number;
  nearbyObjects: string[];
  previousTitles: string[];
}): Promise<GeminiApiResult<{ title?: string; explanation?: string; svg?: string }>> {
  return postPetApi('/api/pet/paint', payload);
}

export async function collaborativePaintArtwork(payload: {
  imageBase64: string;
  petName: string;
  gender: PetGender;
  initialTemperament: InitialTemperament;
  affinity: number;
  hygiene: number;
  hunger: number;
  mood: string;
  timeOfDay: TimeOfDay;
  sketchSummary?: string;
  sketchElements?: string[];
}): Promise<GeminiApiResult<{ title: string; explanation: string; svg: string }>> {
  return postPetApi('/api/pet/collab-paint', payload);
}

export async function discoverPetKnowledge(payload: {
  petName: string;
  gender: PetGender;
  initialTemperament: InitialTemperament;
  affinity: number;
  hygiene: number;
  mood: string;
  traits: PetTraits;
  previousTopics: string[];
  triggerObservation?: string;
  petMemoryFacts?: string;
}): Promise<
  GeminiApiResult<{
    topic?: string;
    learned?: string;
    traitKey?: TraitKey;
    traitDelta?: number;
  }>
> {
  return postPetApi('/api/pet/discover', payload);
}

export async function writePetDiary(payload: {
  petName: string;
  gender: PetGender;
  playerName?: string;
  playerGender?: PlayerGender;
  age?: number;
  initialTemperament: InitialTemperament;
  petTypeLabel?: string;
  creatorTraits?: string[];
  mood: string;
  affinity: number;
  hunger: number;
  energy: number;
  hygiene: number;
  health: number;
  traits: PetTraits;
  timeOfDay: TimeOfDay;
  weather?: WeatherType;
  recentEvents: string[];
  lastArtwork: string;
  lastDiscovery: string;
  petMemoryFacts?: string;
  adultMode?: boolean;
}): Promise<GeminiApiResult<{ title?: string; content?: string }>> {
  return postPetApi('/api/pet/diary', payload);
}

export async function chatWithPet(payload: {
  message: string;
  petName: string;
  gender: PetGender;
  playerName?: string;
  playerGender?: PlayerGender;
  age?: number;
  initialTemperament: InitialTemperament;
  petTypeLabel?: string;
  creatorTraits?: string[];
  mood: string;
  affinity: number;
  chatResistance?: number;
  diaryApologyStatus?: DiaryApologyStatus;
  diaryApologyBlockedRemainingMin?: number;
  hunger: number;
  energy: number;
  hygiene: number;
  health: number;
  isGrumpy: boolean;
  weather?: WeatherType;
  timeOfDay?: TimeOfDay;
  bathroomUrgency?: number;
  embarrassedTimer?: number;
  messCount?: number;
  dirtyDishes?: number;
  houseComfortScore?: number;
  houseComfortLabel?: string;
  brokenItems?: string[];
  acquiredTraits?: string[];
  longTermMemory: string;
  petMemoryFacts?: string;
  shortTermMemories?: string[];
  questionedDiscovery?: { topic: string; learned: string; howItStarted?: string };
  recentArtTitles: string[];
  recentDiscoveryTitles: string[];
  recentEvents: string[];
  history: ChatMessage[];
  adultMode?: boolean;
}): Promise<
  GeminiApiResult<{
    reply: string;
    affinityDelta: number;
    nextResistance?: number;
    toneNote?: string;
    diaryForgiven?: boolean;
    traitKey: TraitKey;
    traitDelta: number;
  }>
> {
  return postPetApi('/api/pet/chat', payload);
}

function pickLocalReply(pool: string[]): string {
  return pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
}

export function buildLocalChatReply(params: {
  message: string;
  petName: string;
  gender: PetGender;
  playerName?: string;
  playerGender?: PlayerGender;
  age?: number;
  initialTemperament: InitialTemperament;
  petTypeLabel?: string;
  creatorTraits?: string[];
  affinity: number;
  chatResistance?: number;
  diaryApologyStatus?: DiaryApologyStatus;
  diaryApologyBlockedRemainingMin?: number;
  hunger: number;
  energy: number;
  hygiene: number;
  isGrumpy: boolean;
  adultMode?: boolean;
  questionedDiscovery?: { topic: string; learned: string; howItStarted?: string };
}): {
  reply: string;
  affinityDelta: number;
  nextResistance: number;
  toneNote: string;
  diaryForgiven?: boolean;
  traitKey: TraitKey;
  traitDelta: number;
} {
  const oa = params.gender === 'feminino' ? 'a' : 'o';
  const isWoman = params.playerGender === 'mulher';
  const playerClean = typeof params.playerName === 'string' ? params.playerName.trim().slice(0, 24) : '';
  const playerCall = playerClean || (isWoman ? 'amiga' : 'amigo');
  const partnerWord = isWoman ? 'parceira' : 'parceiro';
  const traits = params.creatorTraits ?? [];
  const currentResistance = Math.max(
    0,
    Math.min(100, params.chatResistance ?? (params.affinity <= 0 ? 100 : 0))
  );
  const apologyDetected = isApologyMessage(params.message);
  const tone = classifyChatMessageTone(params.message);
  const diaryApologyStatus = params.diaryApologyStatus ?? 'none';
  const outcome = computeChatAffinityOutcome({
    affinity: params.affinity,
    currentResistance,
    tone,
    isApology: apologyDetected,
    parsedDelta: tone === 'pacify' ? 4 : tone === 'warm' ? 3 : 2,
    diaryApologyStatus,
    diaryApologyBlockedRemainingMin: params.diaryApologyBlockedRemainingMin,
  });

  const normalizedMsg = params.message
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (params.questionedDiscovery) {
    const origin = params.questionedDiscovery.howItStarted
      ? `Começou porque ${params.questionedDiscovery.howItStarted.toLowerCase()}. `
      : '';
    return {
      reply: `${origin}Sobre "${params.questionedDiscovery.topic}", eu li que ${params.questionedDiscovery.learned}`,
      affinityDelta: Math.max(2, outcome.affinityDelta),
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      traitKey: 'curioso',
      traitDelta: 2,
    };
  }

  if (tone === 'hostile') {
    const hostilePool = params.adultMode
      ? [
          `Fala direito comigo, porra! Não sou obrigad${oa} a ouvir grosseria gratuita não.`,
          `Que jeito escroto de falar... se continuar nessa pegada vou fechar a cara de vez!`,
          `Corta essa hostilidade! Já tô sem paciência e você ainda vem me xingar?`,
        ]
      : [
          `Ei! Não precisa falar comigo nesse tom ríspido... isso machuca de verdade.`,
          `Para com isso! Se vier só pra me ofender, prefiro ficar quiet${oa} no meu canto.`,
          `Que grosseria! Assim fica muito difícil confiar em você agora.`,
        ];
    return {
      reply: pickLocalReply(hostilePool),
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      diaryForgiven: false,
      traitKey: 'carinhoso',
      traitDelta: 0,
    };
  }

  if (diaryApologyStatus === 'blocked_repeat') {
    const waitLabel =
      params.diaryApologyBlockedRemainingMin && params.diaryApologyBlockedRemainingMin > 0
        ? ` Ainda tô chatead${oa}, talvez daqui uns ${params.diaryApologyBlockedRemainingMin} minutos eu consiga te ouvir.`
        : '';
    const blockedPool =
      apologyDetected || tone === 'pacify'
        ? [
            `Não vem pedir desculpa agora, ${playerCall}! Você mexeu no meu diário de novo muito rápido depois do último flagra.${waitLabel}`,
            `Dessa vez não cola, ${playerCall}... eu perdoei antes ou avisei agora há pouco e você já tentou espiar de novo.${waitLabel}`,
            `Sério que você tá pedindo desculpa de novo? Preciso de um tempo longe disso pra confiar em você outra vez.${waitLabel}`,
          ]
        : [
            `Ainda tô bem desconfiad${oa} contigo por mexer no meu diário duas vezes tão seguido, ${playerCall}.${waitLabel}`,
            `Hmph... depois de mexer no meu diário de novo sem dar nem meia hora, não tô no clima de esquecer isso fácil.`,
          ];
    return {
      reply: pickLocalReply(blockedPool),
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      diaryForgiven: false,
      traitKey: 'carinhoso',
      traitDelta: 0,
    };
  }

  if (diaryApologyStatus === 'eligible') {
    if (outcome.diaryForgiven) {
      return {
        reply: pickLocalReply([
          `Tá bom, ${playerCall}... eu aceito suas desculpas pelo diário. Só promete bater papo comigo antes de sair bisbilhotando, combinado?`,
          `*respira fundo* Tudo bem, ${playerCall}, senti que você tá arrependid${isWoman ? 'a' : 'o'}. Vamos deixar o susto do diário pra trás!`,
        ]),
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        diaryForgiven: true,
        traitKey: 'carinhoso',
        traitDelta: 2,
      };
    }
    if (apologyDetected || tone === 'pacify') {
      return {
        reply: pickLocalReply([
          `Ainda fiquei bem sentid${oa} de você mexer no meu diário escondido, ${playerCall}... mas tô ouvindo suas desculpas e já acalmei um pouco.`,
          `Olha, ${playerCall}, meu diário é super pessoal... mas já que você veio se desculpar direito, tô baixando a guarda aos poucos.`,
        ]),
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        diaryForgiven: false,
        traitKey: 'carinhoso',
        traitDelta: 1,
      };
    }
    if (tone === 'warm') {
      return {
        reply: `Agradeço o carinho, ${playerCall}, mas ainda tô chatead${oa} pelo lance do diário. Um pedido de desculpas sincero ajudaria bem mais agora!`,
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        diaryForgiven: false,
        traitKey: 'carinhoso',
        traitDelta: 1,
      };
    }
    return {
      reply: `Hmph... você mexeu no meu diário escondido e tá tentando mudar de assunto, ${playerCall}? Ainda tô esperando você se explicar ou pedir desculpas.`,
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      diaryForgiven: false,
      traitKey: 'carinhoso',
      traitDelta: 0,
    };
  }

  if (params.affinity <= 0) {
    if (outcome.nextResistance >= 60) {
      const fiercePool =
        tone === 'pacify'
          ? [
              `Hmph... agora você lembra que eu existo e vem pedir desculpa? Não tô convencid${oa} ainda.`,
              `Olha, eu até ouvi o que você disse, mas ainda tô bem magoad${oa}. Vai ter que mostrar paciência.`,
              `Desculpa não apaga tudo num piscar de olhos... mas pelo menos você parou pra falar direito.`,
            ]
          : [
              `Sai fora, tô bem chatead${oa} contigo ainda. Se não quiser fazer as pazes direito, nem insiste.`,
              `Tô virad${oa} pro canto mesmo. Depois de tanto descuido, não tô no clima de papo furado.`,
              `Hmph! Quer conversar agora como se nada tivesse acontecido? Tô bem arisc${oa} contigo.`,
            ];
      return {
        reply: pickLocalReply(fiercePool),
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        traitKey: 'carinhoso',
        traitDelta: 1,
      };
    }

    if (outcome.nextResistance >= 25) {
      const softeningPool = [
        `Tá... tô ouvindo. Ainda tô com um pé atrás, mas confesso que a raiva diminuiu um pouco.`,
        `Olha, você tá insistindo numa boa dessa vez... talvez eu esteja baixando a guarda aos pouquinhos.`,
        `Hmph, tudo bem. Ainda tô meio ressentid${oa}, mas pelo menos agora dá pra conversar sem brigar.`,
      ];
      return {
        reply: pickLocalReply(softeningPool),
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        traitKey: 'carinhoso',
        traitDelta: 1,
      };
    }

    const forgivingPool = [
      `*suspira fundo* Tá bom, você ganhou... aceito fazer as pazes. Só não me deixa de lado de novo, combinado?`,
      `Ok, passou! Eu tava bem chatead${oa}, mas senti verdade no seu jeito de falar agora. Bora recomeçar.`,
      `Vem cá... eu ainda sou sensível com essas coisas, mas já tô bem melhor contigo agora.`,
    ];
    return {
      reply: pickLocalReply(forgivingPool),
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      traitKey: 'carinhoso',
      traitDelta: 2,
    };
  }

  if (tone === 'pacify' && (params.isGrumpy || params.affinity < 35)) {
    return {
      reply: pickLocalReply([
        `Tá... eu aceito seu pedido de desculpas, mas vê se cuida bem de mim daqui pra frente, viu?`,
        `Fico aliviad${oa} que você veio conversar numa boa. Já tô bem mais calm${oa} agora!`,
      ]),
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      traitKey: 'carinhoso',
      traitDelta: 1,
    };
  }

  if (params.hunger <= 15) {
    return {
      reply:
        params.adultMode && params.isGrumpy
          ? `Porra, tô morrendo de fome aqui! Dá pra abrir essa geladeira logo?`
          : pickLocalReply([
              `Minha barriga tá roncando alto! Que tal preparar alguma coisa gostosa pra mim?`,
              `Tô com muita fome agora... depois de comer eu fico até mais animad${oa} pra conversar!`,
            ]),
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      traitKey: 'carinhoso',
      traitDelta: 1,
    };
  }

  if (params.hygiene < 28) {
    return {
      reply: `Tô precisando urgente de um banho quentinho, tô todo${oa === 'a' ? ' sujinha' : ' sujinho'} por aqui.`,
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      traitKey: 'carinhoso',
      traitDelta: 1,
    };
  }

  if (params.energy < 25 || traits.includes('sonolento')) {
    if (params.energy < 25 || /\b(sono|dorm|cama|cansad)\b/.test(normalizedMsg)) {
      return {
        reply: `Tô meio sonolent${oa} agora... mas sempre arrumo um tempinho pra conversar com você.`,
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        traitKey: 'preguicoso',
        traitDelta: 1,
      };
    }
  }

  if (/\b(oi|ola|tudo bem|bom dia|boa tarde|boa noite)\b/.test(normalizedMsg)) {
    if (traits.includes('zoeiro')) {
      return {
        reply: `E aí, ${playerCall}! Tava aqui planejando minha próxima travessura, mas já que você chegou, bora trocar ideia!`,
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        traitKey: 'curioso',
        traitDelta: 1,
      };
    }
    if (traits.includes('intelectual')) {
      return {
        reply: `Olá, ${playerCall}! Estava analisando uns detalhes da casa agora há pouco. Como está o seu dia?`,
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        traitKey: 'nerd',
        traitDelta: 1,
      };
    }
    return {
      reply: pickLocalReply([
        `Oi, ${playerCall}! Que bom falar com você — aqui em casa as coisas ficam muito mais animadas quando você aparece.`,
        `Oii, ${playerCall}! Eu tava justamente olhando pela janela esperando você vir bater papo comigo!`,
      ]),
      affinityDelta: outcome.affinityDelta,
      nextResistance: outcome.nextResistance,
      toneNote: outcome.toneNote,
      traitKey: 'carinhoso',
      traitDelta: 1,
    };
  }

  const flavorPool: string[] = [];
  if (tone === 'warm') {
    flavorPool.push(
      `Aww, ${playerCall}, ouvir isso de você deixa meu coração quentinho! Que sorte a minha ter você por perto.`,
      `Sério, ${playerCall}? Assim eu fico até sem graça! Adoro quando você conversa com carinho comigo assim.`
    );
  }
  if (traits.includes('alegre') || traits.includes('feliz')) {
    flavorPool.push(`Tô bem animad${oa} hoje, ${playerCall}! Adoro quando a gente conversa assim no meio da rotina.`);
  }
  if (traits.includes('sortudo')) {
    flavorPool.push(`Tô sentindo uma energia de sorte no ar hoje, ${partnerWord} — parece que vai dar tudo certo pra nós!`);
  }
  if (traits.includes('criativo')) {
    flavorPool.push(`Fiquei pensando em cores novas e ideias pro cavalete, cada conversa contigo me inspira mais.`);
  }
  if (traits.includes('ativo')) {
    flavorPool.push(`Tô chei${oa} de energia, ${playerCall}! Se quiser jogar bola, ir pro quintal ou dar um pulo no parque, eu topo na hora.`);
  }
  if (traits.includes('rabugento') || params.initialTemperament === 'rabugento') {
    flavorPool.push(`Hmph... eu até finjo que não ligo, ${playerCall}, mas gosto quando você vem falar comigo.`);
  }
  if (traits.includes('triste')) {
    flavorPool.push(`Às vezes fico meio pensativ${oa}, ${playerCall}, mas ouvir você por perto já deixa meu dia bem melhor.`);
  }
  if (flavorPool.length === 0) {
    flavorPool.push(
      `Tô prestando atenção em tudo que você me conta, ${playerCall}! Conversar assim sempre deixa a casa mais leve.`,
      `Que papo bom, ${partnerWord}! Adoro quando você tira um tempinho do dia pra trocar ideia comigo.`
    );
  }

  return {
    reply: pickLocalReply(flavorPool),
    affinityDelta: outcome.affinityDelta,
    nextResistance: outcome.nextResistance,
    toneNote: outcome.toneNote,
    traitKey: traits.includes('criativo')
      ? 'artistico'
      : traits.includes('intelectual')
        ? 'nerd'
        : 'carinhoso',
    traitDelta: 1,
  };
}

export async function summarizePetMemory(payload: {
  petName: string;
  gender: PetGender;
  playerName?: string;
  playerGender?: PlayerGender;
  initialTemperament: InitialTemperament;
  affinity: number;
  currentMemory: string;
  recentMessages: ChatMessage[];
  recentEvents: string[];
}): Promise<GeminiApiResult<{ longTermMemory?: string }>> {
  return postPetApi('/api/pet/memory', payload);
}
