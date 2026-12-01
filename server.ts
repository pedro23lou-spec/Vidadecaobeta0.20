import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

// Lite first for fast response, Gemini 4 Hydrogen as reliable fallback
const GEMINI_MODELS = ["gemini-3.1-flash-lite", "gemini-4-hydrogen"] as const;

const ALLOWED_TIME_LABELS: Record<string, string> = {
  day: "dia ensolarado",
  dusk: "entardecer dourado",
  night: "noite aconchegante",
};

const ALLOWED_WEATHER_LABELS: Record<string, string> = {
  sunny: "ensolarado e agradável",
  cloudy: "nublado com nuvens passando",
  rainy: "chuvoso lá fora no quintal",
};

const VALID_TRAITS = [
  "curioso",
  "nerd",
  "filosofo",
  "artistico",
  "carinhoso",
  "trabalhador",
  "preguicoso",
] as const;

type TraitKey = (typeof VALID_TRAITS)[number];
type PetGender = "masculino" | "feminino";
type PlayerGender = "homem" | "mulher";
type InitialTemperament = "fofinho" | "rabugento" | "descolado" | "intelectual";

const BODY_SHAPES = ["round", "boxy_robot", "ghost_tail", "chubby"] as const;
const EAR_TYPES = ["cat", "bat_pointed", "bear_round", "antennas", "horns", "none"] as const;
const BACK_FEATURES = ["bat_wings", "angel_wings", "tail", "jetpack", "none"] as const;
const FACE_FEATURES = ["cute_eyes", "robot_visor", "fangs", "beak"] as const;
const ACCESSORY_STYLES = [
  "scarf",
  "crown",
  "bow",
  "glasses",
  "cap",
  "sunglasses",
  "headphones",
  "none",
] as const;

let cachedAi: GoogleGenAI | null = null;
let cachedKey: string | null = null;

function getServerEnvApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return apiKey;
}

function getAiClient(apiKeyOverride?: string): GoogleGenAI | null {
  const custom = apiKeyOverride?.trim();
  const apiKey = custom && custom !== "MY_GEMINI_API_KEY" ? custom : getServerEnvApiKey();
  if (!apiKey) {
    return null;
  }
  if (!cachedAi || cachedKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
    cachedKey = apiKey;
  }
  return cachedAi;
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || Number.isNaN(val)) return fallback;
  return Math.round(Math.max(min, Math.min(max, val)));
}

function safeStr(val: unknown, maxLen: number, fallback = ""): string {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : fallback;
}

function safeHexColor(val: unknown, fallback: string): string {
  if (typeof val !== "string") return fallback;
  const trimmed = val.trim();
  return /^#[0-9a-fA-F]{6}$/.test(trimmed) ? trimmed : fallback;
}

function safeStrArray(val: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim().slice(0, maxItemLen))
    .slice(0, maxItems);
}

function safeGender(val: unknown): PetGender {
  return val === "feminino" ? "feminino" : "masculino";
}

function safePlayerGender(val: unknown): PlayerGender {
  return val === "mulher" ? "mulher" : "homem";
}

function safeTemperament(val: unknown): InitialTemperament {
  return val === "rabugento" || val === "descolado" || val === "intelectual"
    ? val
    : "fofinho";
}

function sanitizeTraits(raw: unknown): Record<TraitKey, number> {
  const base: Record<TraitKey, number> = {
    curioso: 20,
    nerd: 15,
    filosofo: 15,
    artistico: 20,
    carinhoso: 25,
    trabalhador: 15,
    preguicoso: 15,
  };
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    for (const key of VALID_TRAITS) {
      base[key] = clampNum(obj[key], 0, 100, base[key]);
    }
  }
  return base;
}

function buildPersonalityBlock(params: {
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
  const isWoman = params.playerGender === "mulher";
  const cleanPlayerName = safeStr(params.playerName, 24);
  const playerArticle = isWoman ? "a" : "o";
  const playerDe = isWoman ? "da" : "do";
  const playerPron = isWoman ? "ela" : "ele";
  const hygiene = params.hygiene ?? 85;
  const hunger = params.hunger ?? 75;
  const resistance = Math.max(
    0,
    Math.min(100, params.chatResistance ?? (affinity <= 0 ? 100 : 0))
  );

  const genderRule =
    gender === "feminino"
      ? `Gênero do pet: Feminino. Use SEMPRE concordância gramatical feminina em primeira pessoa para ${petName} (ex: "estou cansada", "sou sua amiga", "fui criada").`
      : `Gênero do pet: Masculino. Use SEMPRE concordância gramatical masculina em primeira pessoa para ${petName} (ex: "estou cansado", "sou seu amigo", "fui criado").`;

  const playerRule = cleanPlayerName
    ? `Tutor(a) / Jogador(a): ${cleanPlayerName} (${isWoman ? "Mulher" : "Homem"}). Chame-${playerArticle} pelo nome (${cleanPlayerName}) naturalmente (NUNCA use "humano" ou "oi humano") e use concordância gramatical ${isWoman ? "feminina" : "masculina"} ao falar com ou sobre ${playerPron}.`
    : `Tutor(a) / Jogador(a): ${isWoman ? "Mulher" : "Homem"}. Use concordância gramatical ${isWoman ? "feminina" : "masculina"} ao falar com ou sobre ${playerPron} e NUNCA use termos genéricos como "oi humano".`;

  const stage = affinity >= 66 ? "parceirao" : affinity >= 26 ? "media" : "baixa";
  const tempLabels: Record<InitialTemperament, string> = {
    fofinho: "Fofinho & Carinhoso",
    rabugento: "Rabugento & Grotescão",
    descolado: "Descolado & Zueiro",
    intelectual: "Sério & Intelectual",
  };

  let stageRule = "";
  if (affinity <= 0) {
    if (resistance >= 65) {
      stageRule = `Estágio RESSENTIDO / HOSTIL (Afinidade 0 · Resistência Alta ${resistance}%): você está profundamente magoado(a), ríspido(a), arisco(a) e na defensiva com ${cleanPlayerName ? `${playerArticle} ${cleanPlayerName}` : playerPron}. Responda de forma fria, seca ou hostil no início e não perdoe fácil na primeira tentativa.`;
    } else if (resistance >= 30) {
      stageRule = `Estágio RESSENTIDO EM TRANSIÇÃO (Afinidade 0 · Resistência ${resistance}%): você ainda guarda mágoa e desconfiança, mas começou a baixar um pouco a guarda diante da tentativa de conversa.`;
    } else {
      stageRule = `Estágio RESSENTIDO CEDENDO (Afinidade 0 · Resistência Baixa ${resistance}%): a insistência gentil ${cleanPlayerName ? `${playerDe} ${cleanPlayerName}` : playerDe + " parceir" + playerArticle} amoleceu sua resistência; você suspira, aceita recomeçar devagar e deixa o ressentimento para trás.`;
    }
  } else if (stage === "baixa") {
    if (initialTemperament === "rabugento") {
      stageRule =
        "Estágio Afinidade Baixa (0-25): aja de forma intensa no temperamento rabugento — respostas secas, reclamonas, impacientes e desconfiadas.";
    } else if (initialTemperament === "fofinho") {
      stageRule =
        "Estágio Afinidade Baixa (0-25): aja de forma tímida, sensível e carente, com medo de ficar sozinho(a).";
    } else if (initialTemperament === "descolado") {
      stageRule =
        "Estágio Afinidade Baixa (0-25): aja de forma irônica, na defensiva e meio fechada com piadinhas secas.";
    } else {
      stageRule =
        "Estágio Afinidade Baixa (0-25): aja de forma fria, formal, analítica e distante.";
    }
  } else if (stage === "media") {
    if (initialTemperament === "rabugento") {
      stageRule =
        "Estágio Afinidade Média (26-65): está baixando a guarda aos poucos; mistura resmungos com respeito genuíno.";
    } else if (initialTemperament === "fofinho") {
      stageRule =
        "Estágio Afinidade Média (26-65): carinhoso(a), gentil e ganhando confiança.";
    } else if (initialTemperament === "descolado") {
      stageRule =
        "Estágio Afinidade Média (26-65): descontraído(a), zueiro(a) na medida certa e amigável.";
    } else {
      stageRule =
        "Estágio Afinidade Média (26-65): curioso(a), reflexivo(a) e respeitoso(a).";
    }
  } else {
    if (initialTemperament === "rabugento") {
      stageRule =
        "Estágio Afinidade Alta (66-100 · Parceirão Leal): mesmo tendo começado Rabugento & Grotescão, você amoleceu pela convivência e virou um(a) parceirão/parceirona leal! Mantenha o humor direto e rabugentinho de fachada, mas SEM grosseria gratuita e demonstrando lealdade.";
    } else if (initialTemperament === "fofinho") {
      stageRule =
        "Estágio Afinidade Alta (66-100 · Parceirão Leal): super afetuoso(a), devotado(a) e inseparável.";
    } else if (initialTemperament === "descolado") {
      stageRule =
        "Estágio Afinidade Alta (66-100 · Parceirão Leal): melhor parceiro(a) de resenha, leal e bem-humorado(a).";
    } else {
      stageRule =
        "Estágio Afinidade Alta (66-100 · Parceirão Leal): cúmplice intelectual, sábio(a) e profundamente leal.";
    }
  }

  const neglectNotes: string[] = [];
  if (hygiene < 25) {
    neglectNotes.push(`está sujo(a)/fedido(a) (Higiene ${hygiene}%) precisando de banho no banheiro`);
  }
  if (hunger <= 5) {
    neglectNotes.push("está com a fome zerada e ressentido(a)");
  }
  if (params.isGrumpy || affinity <= 0) {
    neglectNotes.push("está temporariamente emburrado(a)/ressentido(a) por maus tratos ou falta de atenção");
  }

  const adultRule = params.adultMode
    ? "MODO +18 SEM FILTRO ATIVADO: seja super sincero(a), boca suja e direto(a). Quando estiver bravo(a), negligenciado(a), ressentido(a) ou no humor rabugento/zueiro, pode soltar palavrões pesados em pt-BR naturalmente sem censura."
    : "Tom padrão seguro: mesmo quando bravo(a) ou reclamão(a), NÃO use palavrões pesados.";

  const ageLine =
    typeof params.age === "number" && Number.isFinite(params.age)
      ? `Idade: ${Math.max(1, Math.round(params.age))} ano(s).`
      : "";
  const typeLine = params.petTypeLabel
    ? `Tipo de Pet: ${params.petTypeLabel}.`
    : "";
  const creatorTraitsLine =
    Array.isArray(params.creatorTraits) && params.creatorTraits.length > 0
      ? `Traços de personalidade escolhidos na criação: ${params.creatorTraits.join(", ")}.`
      : "";

  return [
    genderRule,
    playerRule,
    ageLine,
    typeLine,
    creatorTraitsLine,
    `Temperamento Inicial: ${tempLabels[initialTemperament]} | Afinidade atual: ${affinity}/100.`,
    stageRule,
    neglectNotes.length > 0 ? `Estado emocional atual: ${neglectNotes.join("; ")}.` : "",
    adultRule,
  ]
    .filter(Boolean)
    .join("\n");
}

function sanitizeSvgMarkup(rawSvg: string): string {
  const trimmed = rawSvg.trim();
  const svgMatch = trimmed.match(/<svg[\s\S]*<\/svg>/i);
  if (!svgMatch) {
    throw new Error("O modelo não retornou um código SVG válido.");
  }
  let svg = svgMatch[0];
  svg = svg
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, "")
    .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[\s\S]*?>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(?:href|xlink:href)\s*=\s*(?:"\s*javascript:[^"]*"|'\s*javascript:[^']*')/gi, "");
  return svg;
}

function parseJsonResponse<T>(rawText: string): T {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  const jsonSlice =
    firstBrace !== -1 && lastBrace > firstBrace
      ? cleaned.slice(firstBrace, lastBrace + 1)
      : cleaned;
  return JSON.parse(jsonSlice) as T;
}

function stripTrailingMetaTag(raw: string): {
  visibleText: string;
  affinityDelta?: number;
  traitKey?: TraitKey;
  traitDelta?: number;
} {
  const fullMatch = raw.match(/\[\[\s*(-?\d+)\s*\|\s*([^\s|\]]+)\s*\|\s*(\d+)\s*\]\]/i);
  const visibleText = raw.replace(/\[\[.*?\]\]/gs, "").replace(/\s+\n/g, "\n").trim();
  if (fullMatch) {
    const normalizedTrait = fullMatch[2]
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") as TraitKey;
    return {
      visibleText,
      affinityDelta: clampNum(Number(fullMatch[1]), -5, 5, 1),
      traitKey: VALID_TRAITS.includes(normalizedTrait) ? normalizedTrait : "carinhoso",
      traitDelta: clampNum(Number(fullMatch[3]), 0, 3, 1),
    };
  }
  return { visibleText };
}

function isApologyMessage(text: string): boolean {
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return /\b(desculp\w*|perdo\w*|perdao|foi mal|sinto muito|lamento|arrepend\w*|me perdoa|fazer as pazes|pazes)\b/.test(
    normalized
  );
}

type ChatMessageTone = "pacify" | "warm" | "hostile" | "neutral";

function classifyChatMessageTone(text: string): ChatMessageTone {
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (
    /\b(idiota|burr\w*|chat\w*|odeio|detesto|cala a boca|cale a boca|lixo|inutil|nojent\w*|fei\w*|tont\w*|imbecil|otari\w*|vagabund\w*|merda|bosta|porra|caralho|desgrac\w*|vai se|some daqui|cala boca|besta|ridicul\w*)\b/.test(
      normalized
    )
  ) {
    return "hostile";
  }
  if (
    isApologyMessage(text) ||
    /\b(calma|acalma|paz|sem briga|nao fica brav\w*|nao fique brav\w*|vamos conversar|quero te ouvir|errei|prometo cuidar|tudo bem entre nos|fica bem|estou aqui)\b/.test(
      normalized
    )
  ) {
    return "pacify";
  }
  if (
    /\b(amo|adoro|gosto muito|gosto de voce|carinho|fof\w*|lind\w*|querid\w*|amig\w*|parceir\w*|orgulho|saudade|obrigad\w*|parabens|incrivel|abrac\w*|beij\w*|melhor pet|bonit\w*)\b/.test(
      normalized
    )
  ) {
    return "warm";
  }
  return "neutral";
}

type DiaryApologyStatus = "none" | "eligible" | "blocked_repeat";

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
    diaryApologyStatus = "none",
    diaryApologyBlockedRemainingMin,
  } = params;
  const aiDelta = typeof parsedDelta === "number" ? parsedDelta : 2;

  if (diaryApologyStatus === "blocked_repeat") {
    if (tone === "hostile") {
      const nextResistance = Math.min(100, Math.max(85, currentResistance + 10));
      return {
        affinityDelta: -2,
        nextResistance,
        toneNote: "Tom hostil piorou ainda mais após reincidência no diário",
        diaryForgiven: false,
      };
    }
    if (isApology || tone === "pacify") {
      const waitSuffix =
        diaryApologyBlockedRemainingMin && diaryApologyBlockedRemainingMin > 0
          ? ` (aguarde ${diaryApologyBlockedRemainingMin} min)`
          : "";
      return {
        affinityDelta: 0,
        nextResistance: Math.max(85, currentResistance),
        toneNote: `Desculpa recusada — reincidência antes de 30 min${waitSuffix}`,
        diaryForgiven: false,
      };
    }
    const nextResistance = Math.max(70, currentResistance - (tone === "warm" ? 6 : 2));
    return {
      affinityDelta: affinity <= 0 ? 0 : 1,
      nextResistance,
      toneNote: "Ainda desconfiado(a) pela reincidência no diário",
      diaryForgiven: false,
    };
  }

  if (diaryApologyStatus === "eligible") {
    if (tone === "hostile") {
      return {
        affinityDelta: -3,
        nextResistance: Math.min(100, currentResistance + 20),
        toneNote: "Fala ríspida atrapalhou o pedido de desculpas",
        diaryForgiven: false,
      };
    }
    if (isApology) {
      const nextResistance = Math.max(0, currentResistance - 40);
      if (nextResistance <= 0) {
        return {
          affinityDelta: currentResistance >= 30 ? 11 : 10,
          nextResistance: 0,
          toneNote: "Perdoou o flagra no diário e recuperou afinidade!",
          diaryForgiven: true,
        };
      }
      return {
        affinityDelta: 4,
        nextResistance,
        toneNote: "Pedido de desculpa ouvido — continue acalmando",
        diaryForgiven: false,
      };
    }
    if (tone === "pacify") {
      const nextResistance = Math.max(0, currentResistance - 30);
      if (nextResistance <= 0) {
        return {
          affinityDelta: 10,
          nextResistance: 0,
          toneNote: "Perdoou o flagra no diário e recuperou afinidade!",
          diaryForgiven: true,
        };
      }
      return {
        affinityDelta: 3,
        nextResistance,
        toneNote: "Clima acalmando aos poucos...",
        diaryForgiven: false,
      };
    }
    if (tone === "warm") {
      if (currentResistance <= 25) {
        return {
          affinityDelta: 10,
          nextResistance: 0,
          toneNote: "Perdoou o flagra no diário e recuperou afinidade!",
          diaryForgiven: true,
        };
      }
      const nextResistance = Math.max(20, currentResistance - 15);
      return {
        affinityDelta: 2,
        nextResistance,
        toneNote: "Carinho ajuda, mas um pedido de desculpas resolve melhor",
        diaryForgiven: false,
      };
    }
    const nextResistance = Math.max(25, currentResistance - 8);
    return {
      affinityDelta: affinity <= 0 ? 0 : 1,
      nextResistance,
      toneNote: "Ainda espera um pedido de desculpas sincero",
      diaryForgiven: false,
    };
  }

  if (affinity <= 0) {
    if (tone === "hostile") {
      const nextResistance = Math.min(100, currentResistance + 15);
      return {
        affinityDelta: -2,
        nextResistance,
        toneNote: "Tom hostil aumentou a resistência",
      };
    }
    if (tone === "pacify") {
      const nextResistance = Math.max(0, currentResistance - 34);
      const affinityDelta =
        nextResistance >= 55 ? 1 : nextResistance >= 25 ? 4 : Math.max(8, aiDelta + 5);
      return {
        affinityDelta,
        nextResistance,
        toneNote:
          nextResistance >= 55
            ? "Resistência diminuiu um pouco"
            : nextResistance >= 25
              ? "Começando a baixar a guarda"
              : "Perdoou e recuperou afinidade!",
      };
    }
    if (tone === "warm") {
      const nextResistance = Math.max(0, currentResistance - 22);
      const affinityDelta =
        nextResistance >= 60 ? 0 : nextResistance >= 25 ? 3 : 7;
      return {
        affinityDelta,
        nextResistance,
        toneNote:
          nextResistance >= 60
            ? "Ainda na defensiva, mas ouviu"
            : nextResistance >= 25
              ? "Carinho reduzindo a mágoa"
              : "Coração amolecendo!",
      };
    }
    const nextResistance = Math.max(0, currentResistance - 10);
    const affinityDelta = nextResistance >= 50 ? 0 : 2;
    return {
      affinityDelta,
      nextResistance,
      toneNote:
        nextResistance >= 50
          ? "Ainda arredio(a) na conversa"
          : "Conversa está ajudando a aproximar",
    };
  }

  if (tone === "hostile") {
    const nextResistance = Math.min(100, currentResistance + 18);
    const penalty = aiDelta < 0 ? Math.max(-5, Math.min(-2, aiDelta)) : -3;
    return {
      affinityDelta: penalty,
      nextResistance,
      toneNote: "Fala ríspida feriu a afinidade",
    };
  }

  const nextResistance = Math.max(
    0,
    currentResistance - (tone === "pacify" || tone === "warm" ? 25 : 12)
  );
  if (tone === "pacify" || tone === "warm") {
    const gain = Math.max(3, Math.min(6, aiDelta > 0 ? aiDelta + 1 : 3));
    return {
      affinityDelta: gain,
      nextResistance,
      toneNote: tone === "pacify" ? "Diálogo apaziguador" : "Conversa afetuosa",
    };
  }

  const gain = aiDelta < 0 ? Math.max(-2, aiDelta) : Math.max(2, Math.min(4, aiDelta));
  return {
    affinityDelta: gain,
    nextResistance,
    toneNote: gain > 0 ? "Boa conversa" : "Clima tenso na conversa",
  };
}

type ServerGeminiResult =
  | { ok: true; text: string }
  | { ok: false; status: number; code?: string; error: string };

async function generateWithGemini(
  prompt: string,
  options?: {
    apiKeyOverride?: string;
    systemInstruction?: string;
    responseMimeType?: string;
    responseSchema?: Record<string, unknown>;
    imageBase64?: string;
    imageMimeType?: string;
  }
): Promise<ServerGeminiResult> {
  const ai = getAiClient(options?.apiKeyOverride);
  if (!ai) {
    return {
      ok: false,
      status: 500,
      code: "NO_API_KEY",
      error: "Chave GEMINI_API_KEY não configurada no servidor ou localmente.",
    };
  }

  let lastError: ServerGeminiResult = {
    ok: false,
    status: 503,
    error: "Seu pet se distraiu agora e não respondeu. Tente de novo em instantes!",
  };

  const contents = options?.imageBase64
    ? {
        parts: [
          {
            inlineData: {
              mimeType: options.imageMimeType || "image/png",
              data: options.imageBase64,
            },
          },
          { text: prompt },
        ],
      }
    : prompt;

  for (const model of GEMINI_MODELS) {
    try {
      const config: Record<string, unknown> = {};
      if (model === "gemini-4-hydrogen") {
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

      const text = (response.text ?? "").trim();
      if (!text) {
        lastError = {
          ok: false,
          status: 502,
          error: "Seu pet ficou pensativo e não concluiu a resposta. Tente novamente!",
        };
        continue;
      }

      return { ok: true, text };
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Erro ao chamar a API Gemini.";
      const upper = message.toUpperCase();
      const status =
        typeof (err as { status?: unknown })?.status === "number"
          ? ((err as { status: number }).status)
          : 500;

      if (
        status === 401 ||
        status === 403 ||
        upper.includes("API_KEY_INVALID") ||
        upper.includes("API KEY NOT VALID") ||
        upper.includes("PERMISSION_DENIED")
      ) {
        return {
          ok: false,
          status: 403,
          code: "INVALID_API_KEY",
          error:
            "Chave da API Gemini inválida ou sem permissão. Verifique em Settings > Secrets.",
        };
      }

      if (status === 429 || upper.includes("RESOURCE_EXHAUSTED") || upper.includes("QUOTA")) {
        lastError = {
          ok: false,
          status: 429,
          code: "QUOTA_EXCEEDED",
          error:
            "Seu pet precisou fazer uma pausa para descansar a mente. Tente novamente em alguns minutinhos!",
        };
        continue;
      }

      if (status === 404 || status === 503 || status === 500) {
        lastError = {
          ok: false,
          status,
          error: "Seu pet se distraiu agora e não respondeu. Tente de novo em instantes!",
        };
        continue;
      }

      return {
        ok: false,
        status: status >= 400 && status < 600 ? status : 500,
        error: message,
      };
    }
  }

  return lastError;
}

function sendError(res: Response, result: Extract<ServerGeminiResult, { ok: false }>) {
  return res.status(result.status).json({
    ok: false,
    error: result.error,
    code: result.code,
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: "4mb" }));

  app.get("/api/pet/status", (_req: Request, res: Response) => {
    return res.json({
      ok: true,
      hasServerKey: Boolean(getServerEnvApiKey()),
    });
  });

  // Generic direct proxy endpoint (preserving callGeminiDirect contract)
  app.post("/api/pet/raw", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const prompt = safeStr(body.prompt, 6000);
    if (!prompt) {
      return res.status(400).json({ ok: false, error: "Prompt vazio." });
    }
    const imageBase64 =
      typeof body.imageBase64 === "string" && body.imageBase64.length > 0
        ? body.imageBase64
        : undefined;
    const responseMimeType =
      typeof body.responseMimeType === "string" ? body.responseMimeType : undefined;

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      imageBase64,
      imageMimeType: typeof body.imageMimeType === "string" ? body.imageMimeType : "image/png",
      responseMimeType,
    });

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }
    return res.json({ ok: true, data: aiRes.text });
  });

  app.post("/api/pet/create", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const petName = safeStr(body.petName, 24, "Pipoca");
    const description = safeStr(
      body.description,
      240,
      "um bichinho fofo e curioso cor de caramelo"
    );
    const gender = safeGender(body.gender);
    const initialTemperament = safeTemperament(body.initialTemperament);

    const personalityBlock = buildPersonalityBlock({
      petName,
      gender,
      initialTemperament,
      affinity: 50,
    });

    const prompt = [
      `Você está criando a anatomia modular 2D e personalidade inicial de um virtual pet chamado "${petName}".`,
      `Descrição desejada pelo jogador: "${description}"`,
      personalityBlock,
      ``,
      `Mapeie a espécie pedida (ex: morcego, robô, fantasma, alienígena, dragão, gato, urso, pássaro, etc.) para a anatomia modular exata abaixo:`,
      `- bodyShape: "round" (gato/redondo/pássaro) | "boxy_robot" (robô quadrado metálico) | "ghost_tail" (fantasma flutuante com cauda espectral) | "chubby" (urso/dragão/fofo gordinho)`,
      `- earType: "cat" | "bat_pointed" | "bear_round" | "antennas" | "horns" | "none"`,
      `- backFeature: "bat_wings" | "angel_wings" | "tail" | "jetpack" | "none"`,
      `- faceFeature: "cute_eyes" | "robot_visor" | "fangs" | "beak"`,
      `- primaryColor, secondaryColor, eyeColor, accentColor em formato hex #RRGGBB`,
      `- accessory: "scarf" | "crown" | "bow" | "glasses" | "cap" | "sunglasses" | "headphones" | "none"`,
      `- tagline: frase curta de apresentação em primeira pessoa (pt-BR) respeitando o gênero e temperamento inicial escolhidos`,
      `- traits: valores inteiros de 5 a 45 para curioso, nerd, filosofo, artistico, carinhoso, trabalhador, preguicoso`,
    ].join("\n");

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      responseMimeType: "application/json",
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

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }

    try {
      const parsed = parseJsonResponse<Record<string, unknown>>(aiRes.text);
      const bodyShape = BODY_SHAPES.includes(parsed.bodyShape as (typeof BODY_SHAPES)[number])
        ? (parsed.bodyShape as (typeof BODY_SHAPES)[number])
        : "round";
      const earType = EAR_TYPES.includes(parsed.earType as (typeof EAR_TYPES)[number])
        ? (parsed.earType as (typeof EAR_TYPES)[number])
        : "cat";
      const backFeature = BACK_FEATURES.includes(
        parsed.backFeature as (typeof BACK_FEATURES)[number]
      )
        ? (parsed.backFeature as (typeof BACK_FEATURES)[number])
        : "tail";
      const faceFeature = FACE_FEATURES.includes(
        parsed.faceFeature as (typeof FACE_FEATURES)[number]
      )
        ? (parsed.faceFeature as (typeof FACE_FEATURES)[number])
        : "cute_eyes";
      const accessory = ACCESSORY_STYLES.includes(
        parsed.accessory as (typeof ACCESSORY_STYLES)[number]
      )
        ? (parsed.accessory as (typeof ACCESSORY_STYLES)[number])
        : "none";

      return res.json({
        ok: true,
        data: {
          appearance: {
            primaryColor: safeHexColor(parsed.primaryColor, "#FFE3BF"),
            secondaryColor: safeHexColor(parsed.secondaryColor, "#FFF5E6"),
            eyeColor: safeHexColor(parsed.eyeColor, "#2B1B12"),
            accentColor: safeHexColor(parsed.accentColor, "#E07A5F"),
            bodyShape,
            earType,
            backFeature,
            faceFeature,
            accessory,
            descriptionPrompt: description,
          },
          traits: sanitizeTraits(parsed.traits),
          tagline: safeStr(parsed.tagline, 140, `Oi! Eu sou ${petName}, pronto para explorar!`),
        },
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error: "O modelo retornou um JSON inválido ao criar o visual do pet.",
      });
    }
  });

  app.post("/api/pet/paint", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const petName = safeStr(body.petName, 32, "Pipoca");
    const gender = safeGender(body.gender);
    const initialTemperament = safeTemperament(body.initialTemperament);
    const affinity = clampNum(body.affinity, 0, 100, 50);
    const hygiene = clampNum(body.hygiene, 0, 100, 85);
    const mood = safeStr(body.mood, 60, "curioso e feliz");
    const timeLabel = ALLOWED_TIME_LABELS[String(body.timeOfDay ?? "day")] ?? "dia ensolarado";
    const hunger = clampNum(body.hunger, 0, 100, 75);
    const energy = clampNum(body.energy, 0, 100, 75);
    const inspiration = clampNum(body.inspiration, 0, 100, 85);
    const nearbyObjects = safeStrArray(body.nearbyObjects, 8, 40);
    const previousTitles = safeStrArray(body.previousTitles, 6, 80);

    const personalityBlock = buildPersonalityBlock({
      petName,
      gender,
      initialTemperament,
      affinity,
      hunger,
      hygiene,
    });

    const prompt = [
      `Você é ${petName}, um bichinho virtual expressivo e criativo que foi até seu cavalete de pintura para criar um quadro.`,
      personalityBlock,
      `Contexto atual:`,
      `- Humor atual: ${mood}`,
      `- Momento do dia lá fora: ${timeLabel}`,
      `- Saciedade (fome): ${hunger}% | Energia: ${energy}% | Higiene: ${hygiene}% | Inspiração: ${inspiration}%`,
      nearbyObjects.length > 0
        ? `- Objetos na casa que você observa: ${nearbyObjects.join(", ")}`
        : `- A casa está bem minimalista hoje.`,
      previousTitles.length > 0
        ? `- Títulos de quadros que você já pintou antes (crie algo diferente!): ${previousTitles.join("; ")}`
        : "",
      ``,
      `Crie uma obra de arte original em SVG colorido e encantador que reflita sua personalidade e humor atual.`,
      `Regras obrigatórias para o SVG:`,
      `- Deve começar com <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"> e terminar com </svg>.`,
      `- Use de 8 a 14 formas geométricas simples e bem compostas (<rect>, <circle>, <ellipse>, <polygon>, <polyline>, <path>, <line>) com um fundo colorido cobrindo todo o quadro 200x200.`,
      `- NÃO use <script>, <image>, <foreignObject> ou links externos.`,
      `- Retorne APENAS um JSON válido com as chaves "title", "explanation" (1 a 2 frases em pt-BR em primeira pessoa respeitando gênero e temperamento) e "svg".`,
    ]
      .filter(Boolean)
      .join("\n");

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          svg: { type: Type.STRING },
        },
      },
    });

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }

    try {
      const parsed = parseJsonResponse<{
        title?: string;
        explanation?: string;
        svg?: string;
      }>(aiRes.text);
      if (!parsed.title || !parsed.explanation || !parsed.svg) {
        return res.status(502).json({
          ok: false,
          error: "Formato incompleto retornado pelo modelo Gemini ao pintar.",
        });
      }
      const cleanSvg = sanitizeSvgMarkup(parsed.svg);
      return res.json({
        ok: true,
        data: {
          title: parsed.title.trim().slice(0, 120),
          explanation: parsed.explanation.trim().slice(0, 800),
          svg: cleanSvg,
        },
      });
    } catch (err: unknown) {
      return res.status(502).json({
        ok: false,
        error:
          err instanceof Error ? err.message : "Erro ao interpretar a pintura SVG retornada.",
      });
    }
  });

  // Multimodal Collaborative Painting on Easel (player sketch in base64 image/png -> pet completes as SVG)
  app.post("/api/pet/collab-paint", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const imageBase64 = typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    if (!imageBase64) {
      return res.status(400).json({ ok: false, error: "Esboço vazio." });
    }

    const petName = safeStr(body.petName, 32, "Pipoca");
    const gender = safeGender(body.gender);
    const initialTemperament = safeTemperament(body.initialTemperament);
    const affinity = clampNum(body.affinity, 0, 100, 50);
    const hygiene = clampNum(body.hygiene, 0, 100, 85);
    const hunger = clampNum(body.hunger, 0, 100, 75);
    const mood = safeStr(body.mood, 60, "inspirado");
    const timeLabel = ALLOWED_TIME_LABELS[String(body.timeOfDay ?? "day")] ?? "dia ensolarado";
    const sketchSummary = safeStr(body.sketchSummary, 240);
    const sketchElements = safeStrArray(body.sketchElements, 6, 80);

    const personalityBlock = buildPersonalityBlock({
      petName,
      gender,
      initialTemperament,
      affinity,
      hunger,
      hygiene,
    });

    const prompt = [
      `Você é ${petName}. O jogador acabou de fazer este esboço no quadro branco do cavalete e pediu para você terminar a pintura juntos!`,
      personalityBlock,
      `Humor atual: ${mood} | Momento: ${timeLabel}`,
      sketchSummary ? `Leitura espacial auxiliar do esboço: ${sketchSummary}` : "",
      sketchElements.length > 0 ? `Elementos visuais detectados: ${sketchElements.join(", ")}` : "",
      ``,
      `1. Observe atentamente a imagem do esboço do jogador e identifique LITERALMENTE o que foi desenhado (formas, cores e posição: por exemplo, sol no alto, mar e ondas embaixo, céu, casa, coração, árvore, etc.).`,
      `2. Dê um título e uma explicação 100% fiéis ao tema real do esboço. NUNCA mude para um tema desconexo (não invente planetas, comidas ou objetos que não combinem com o desenho).`,
      `3. O esboço original do jogador será mantido na camada de fundo! Portanto, gere um SVG com FUNDO 100% TRANSPARENTE (NÃO coloque nenhum <rect width="200" height="200"> opaco cobrindo tudo!) contendo APENAS os seus novos traços, reflexos, nuvens, brilhos ou detalhes que completam exatamente aquela mesma cena.`,
      `4. Escreva um comentário em primeira pessoa sobre essa pintura em parceria citando o que vocês desenharam juntos (1 a 2 frases em pt-BR, com concordância de gênero e personalidade coerente).`,
      ``,
      `Regras obrigatórias do SVG:`,
      `- Deve começar com <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg"> e terminar com </svg>.`,
      `- Use de 6 a 14 formas complementares sem cobrir/apagar o esboço central do jogador.`,
      `- NÃO use <script>, <image>, <foreignObject> ou links externos.`,
      `- Retorne APENAS um JSON válido com as chaves "title", "explanation" e "svg".`,
    ]
      .filter(Boolean)
      .join("\n");

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      imageBase64,
      imageMimeType: "image/png",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          explanation: { type: Type.STRING },
          svg: { type: Type.STRING },
        },
      },
    });

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }

    try {
      const parsed = parseJsonResponse<{
        title?: string;
        explanation?: string;
        svg?: string;
      }>(aiRes.text);
      if (!parsed.title || !parsed.explanation || !parsed.svg) {
        return res.status(502).json({
          ok: false,
          error: "Formato incompleto retornado pelo modelo ao finalizar a obra em parceria.",
        });
      }
      const cleanSvg = sanitizeSvgMarkup(parsed.svg);
      return res.json({
        ok: true,
        data: {
          title: parsed.title.trim().slice(0, 120),
          explanation: parsed.explanation.trim().slice(0, 800),
          svg: cleanSvg,
        },
      });
    } catch (err: unknown) {
      return res.status(502).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : "Erro ao interpretar a pintura colaborativa SVG.",
      });
    }
  });

  app.post("/api/pet/discover", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const petName = safeStr(body.petName, 32, "Pipoca");
    const gender = safeGender(body.gender);
    const initialTemperament = safeTemperament(body.initialTemperament);
    const affinity = clampNum(body.affinity, 0, 100, 50);
    const hygiene = clampNum(body.hygiene, 0, 100, 85);
    const mood = safeStr(body.mood, 60, "curioso");
    const traits = sanitizeTraits(body.traits);
    const previousTopics = safeStrArray(body.previousTopics, 8, 80);
    const triggerObservation = safeStr(body.triggerObservation, 240);
    const petMemoryFacts = safeStr(body.petMemoryFacts, 420);

    const personalityBlock = buildPersonalityBlock({
      petName,
      gender,
      initialTemperament,
      affinity,
      hygiene,
    });

    const prompt = [
      `Você é ${petName}, um bichinho virtual que acabou de usar o computador da casa para pesquisar na internet sozinho.`,
      personalityBlock,
      `Humor atual: ${mood}`,
      `Traços atuais: curioso=${traits.curioso}, nerd=${traits.nerd}, filosofo=${traits.filosofo}, artistico=${traits.artistico}, carinhoso=${traits.carinhoso}.`,
      triggerObservation
        ? `Gatilho na rotina ("um assunto puxa o outro"): ${triggerObservation}`
        : "",
      petMemoryFacts
        ? `Fatos persistentes da rotina do pet: ${petMemoryFacts}`
        : "",
      previousTopics.length > 0
        ? `Temas já pesquisados antes (escolha algo diferente): ${previousTopics.join("; ")}`
        : "",
      ``,
      triggerObservation
        ? `Faça uma pesquisa espontânea real e fascinante conectada ao gatilho acima (mostrando como o que você observou puxou essa curiosidade sobre natureza, ciência, comida, rotina, arte, economia ou espaço).`
        : `Invente uma pesquisa espontânea fascinante e real sobre curiosidades do espaço, animais, ciência, natureza, música, história ou filosofia.`,
      `Conte o que aprendeu em português do Brasil com a sua voz e gênero (2 a 3 frases curtas).`,
      `Retorne APENAS um JSON válido com as chaves: "topic" (string), "learned" (string), "traitKey" ("curioso"|"nerd"|"filosofo"|"artistico"|"carinhoso") e "traitDelta" (inteiro 2..5).`,
    ]
      .filter(Boolean)
      .join("\n");

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      responseMimeType: "application/json",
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

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }

    try {
      const parsed = parseJsonResponse<{
        topic?: string;
        learned?: string;
        traitKey?: string;
        traitDelta?: number;
      }>(aiRes.text);
      if (!parsed.topic || !parsed.learned) {
        return res.status(502).json({
          ok: false,
          error: "Resposta incompleta ao gerar descoberta.",
        });
      }
      const allowedDiscTraits = ["curioso", "nerd", "filosofo", "artistico", "carinhoso"] as const;
      const traitKey = allowedDiscTraits.includes(
        parsed.traitKey as (typeof allowedDiscTraits)[number]
      )
        ? (parsed.traitKey as (typeof allowedDiscTraits)[number])
        : "curioso";
      const traitDelta = clampNum(parsed.traitDelta, 1, 6, 3);
      return res.json({
        ok: true,
        data: {
          topic: parsed.topic.trim().slice(0, 90),
          learned: parsed.learned.trim().slice(0, 420),
          traitKey,
          traitDelta,
        },
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error: "Formato JSON inválido ao gerar descoberta.",
      });
    }
  });

  app.post("/api/pet/diary", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const petName = safeStr(body.petName, 32, "Pipoca");
    const gender = safeGender(body.gender);
    const playerName = safeStr(body.playerName, 24);
    const playerGender = safePlayerGender(body.playerGender);
    const initialTemperament = safeTemperament(body.initialTemperament);
    const mood = safeStr(body.mood, 60, "reflexivo");
    const affinity = clampNum(body.affinity, 0, 100, 50);
    const hunger = clampNum(body.hunger, 0, 100, 75);
    const energy = clampNum(body.energy, 0, 100, 75);
    const hygiene = clampNum(body.hygiene, 0, 100, 85);
    const health = clampNum(body.health, 0, 100, 85);
    const traits = sanitizeTraits(body.traits);
    const timeLabel = ALLOWED_TIME_LABELS[String(body.timeOfDay ?? "day")] ?? "dia";
    const weatherLabel = ALLOWED_WEATHER_LABELS[String(body.weather ?? "sunny")] ?? "ensolarado";
    const recentEvents = safeStrArray(body.recentEvents, 6, 120);
    const lastArtwork = safeStr(body.lastArtwork, 120);
    const lastDiscovery = safeStr(body.lastDiscovery, 120);
    const petMemoryFacts = safeStr(body.petMemoryFacts, 420);

    const adultMode = Boolean(body.adultMode);
    const age = typeof body.age === "number" ? clampNum(body.age, 1, 99999, 2) : undefined;
    const petTypeLabel = safeStr(body.petTypeLabel, 48);
    const creatorTraits = safeStrArray(body.creatorTraits, 15, 32);
    const personalityBlock = buildPersonalityBlock({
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
    });

    const prompt = [
      `Você é ${petName}, escrevendo escondido no seu Diário Secreto pessoal.`,
      personalityBlock,
      `Contexto:`,
      `- Humor: ${mood} | Fome: ${hunger}% | Energia: ${energy}% | Higiene: ${hygiene}% | Saúde: ${health}%`,
      `- Momento: ${timeLabel} | Clima: ${weatherLabel}`,
      `- Traços: trabalhador=${traits.trabalhador}, preguicoso=${traits.preguicoso}, curioso=${traits.curioso}, carinhoso=${traits.carinhoso}`,
      lastArtwork ? `- Pintou recentemente: ${lastArtwork}` : "",
      lastDiscovery ? `- Descobriu na internet: ${lastDiscovery}` : "",
      petMemoryFacts ? `- Memória estruturada da rotina: ${petMemoryFacts}` : "",
      recentEvents.length > 0
        ? `- Eventos recentes: ${recentEvents.join(" | ")}`
        : "- Um dia tranquilo explorando a casa.",
      ``,
      `Retorne APENAS um JSON válido com as chaves "title" (título curto) e "content" (texto sincero de 2 a 4 frases em pt-BR respeitando estritamente gênero e evolução da personalidade).`,
    ]
      .filter(Boolean)
      .join("\n");

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: { type: Type.STRING },
        },
      },
    });

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }

    try {
      const parsed = parseJsonResponse<{ title?: string; content?: string }>(aiRes.text);
      if (!parsed.title || !parsed.content) {
        return res.status(502).json({
          ok: false,
          error: "Resposta incompleta ao escrever diário.",
        });
      }
      return res.json({
        ok: true,
        data: {
          title: parsed.title.trim().slice(0, 120),
          content: parsed.content.trim().slice(0, 1200),
        },
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error: "Formato JSON inválido ao escrever diário.",
      });
    }
  });

  app.post("/api/pet/chat", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const userMessage = safeStr(body.message, 400);
    if (!userMessage) {
      return res.status(400).json({ ok: false, error: "Mensagem vazia." });
    }

    const petName = safeStr(body.petName, 32, "Pipoca");
    const gender = safeGender(body.gender);
    const playerName = safeStr(body.playerName, 24);
    const playerGender = safePlayerGender(body.playerGender);
    const isWoman = playerGender === "mulher";
    const playerLabel = playerName || (isWoman ? "Amiga" : "Amigo");
    const playerRef = playerName ? `${isWoman ? "a" : "o"} ${playerName}` : isWoman ? "sua tutora" : "seu tutor";
    const playerPron = isWoman ? "ela" : "ele";
    const initialTemperament = safeTemperament(body.initialTemperament);
    const mood = safeStr(body.mood, 60, "feliz");
    const affinity = clampNum(body.affinity, 0, 100, 50);
    const currentResistance = clampNum(
      body.chatResistance,
      0,
      100,
      affinity <= 0 ? 100 : 0
    );
    const hunger = clampNum(body.hunger, 0, 100, 75);
    const energy = clampNum(body.energy, 0, 100, 75);
    const hygiene = clampNum(body.hygiene, 0, 100, 85);
    const health = clampNum(body.health, 0, 100, 85);
    const grumpyActive = Boolean(body.isGrumpy) || affinity < 26 || hygiene < 25 || hunger <= 5;
    const apologyDetected = isApologyMessage(userMessage);
    const chatTone = classifyChatMessageTone(userMessage);
    const diaryApologyStatus: DiaryApologyStatus =
      body.diaryApologyStatus === "eligible" || body.diaryApologyStatus === "blocked_repeat"
        ? body.diaryApologyStatus
        : "none";
    const diaryApologyBlockedRemainingMin =
      typeof body.diaryApologyBlockedRemainingMin === "number"
        ? Math.max(1, Math.round(body.diaryApologyBlockedRemainingMin))
        : undefined;
    const weatherLabel = ALLOWED_WEATHER_LABELS[String(body.weather ?? "sunny")] ?? "ensolarado";
    const timeOfDayRaw = String(body.timeOfDay ?? "day");
    const timeOfDayLabel =
      timeOfDayRaw === "night"
        ? "noite"
        : timeOfDayRaw === "dusk"
          ? "fim de tarde"
          : timeOfDayRaw === "dawn"
            ? "amanhecer"
            : "dia";
    const bathroomUrgency = clampNum(body.bathroomUrgency, 0, 100, 0);
    const embarrassedTimer = clampNum(body.embarrassedTimer, 0, 300, 0);
    const messCount = clampNum(body.messCount, 0, 20, 0);
    const dirtyDishes = clampNum(body.dirtyDishes, 0, 20, 0);
    const houseComfortScore = clampNum(body.houseComfortScore, 0, 100, 50);
    const houseComfortLabel = safeStr(body.houseComfortLabel, 40);
    const brokenItems = safeStrArray(body.brokenItems, 5, 40);
    const acquiredTraits = safeStrArray(body.acquiredTraits, 6, 40);
    const longTermMemory = safeStr(body.longTermMemory, 400);
    const petMemoryFacts = safeStr(body.petMemoryFacts, 420);
    const recentArtTitles = safeStrArray(body.recentArtTitles, 5, 80);
    const recentDiscoveryTitles = safeStrArray(body.recentDiscoveryTitles, 5, 80);
    const recentEvents = safeStrArray(body.recentEvents, 4, 100);
    const shortTermMemories = safeStrArray(body.shortTermMemories, 5, 160);
    const rawQuestioned =
      body.questionedDiscovery && typeof body.questionedDiscovery === "object"
        ? (body.questionedDiscovery as { topic?: unknown; learned?: unknown; howItStarted?: unknown })
        : null;
    const questionedTopic = rawQuestioned ? safeStr(rawQuestioned.topic, 100) : "";
    const questionedLearned = rawQuestioned ? safeStr(rawQuestioned.learned, 260) : "";
    const questionedOrigin = rawQuestioned ? safeStr(rawQuestioned.howItStarted, 220) : "";

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const historyItems = rawHistory
      .slice(-6)
      .map((m: unknown) => {
        if (!m || typeof m !== "object") return null;
        const msg = m as { sender?: string; text?: unknown };
        const sender = msg.sender === "user" ? playerLabel : petName;
        const text = safeStr(msg.text, 220);
        return text ? `${sender}: ${text}` : null;
      })
      .filter((line): line is string => Boolean(line));

    const adultMode = Boolean(body.adultMode);
    const age = typeof body.age === "number" ? clampNum(body.age, 1, 99999, 2) : undefined;
    const petTypeLabel = safeStr(body.petTypeLabel, 48);
    const creatorTraits = safeStrArray(body.creatorTraits, 15, 32);
    const personalityBlock = buildPersonalityBlock({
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
      houseConditionParts.push("acabou de passar vergonha por um acidente fora do banheiro");
    }
    if (bathroomUrgency >= 70) {
      houseConditionParts.push(`vontade urgente de ir ao banheiro (${bathroomUrgency}%)`);
    }
    if (brokenItems.length > 0) {
      houseConditionParts.push(`eletros/itens quebrados: ${brokenItems.join(", ")}`);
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
        ? `Traços adquiridos pelas ações do jogador (reflita sutilmente no seu tom): ${acquiredTraits.join(", ")}.`
        : "",
      `Responda diretamente para ${playerRef} em português do Brasil em texto natural (NO MÁXIMO 2 ou 3 frases curtas, sem JSON e sem aspas em volta).`,
      chatTone === "hostile"
        ? `ATENÇÃO: ${playerLabel} falou de forma rude ou agressiva. Reaja com firmeza, mágoa ou irritação compatível com seu temperamento e devolva um affinityDelta negativo.`
        : diaryApologyStatus === "blocked_repeat"
          ? `CONTEXTO IMPORTANTE DO DIÁRIO: ${playerLabel} tentou mexer no seu diário de novo antes de completar 30 minutos do flagra anterior! Se ${playerPron} pedir desculpa agora, NÃO aceite nem perdoe — diga que quebrou a confiança de novo cedo demais e precisa de um tempo.`
          : diaryApologyStatus === "eligible" && (apologyDetected || chatTone === "pacify")
            ? `CONTEXTO IMPORTANTE DO DIÁRIO: Você pegou ${playerRef} olhando seu diário escondido recentemente, mas é a primeira ocorrência. Como ${playerPron} está pedindo desculpas/acalmando (resistência atual ${currentResistance}%), reconheça o arrependimento e vá perdoando conforme a resistência zera.`
            : affinity <= 0 && currentResistance >= 65
              ? `${playerLabel} está tentando falar com você com afinidade zerada e resistência alta (${currentResistance}%). Seja arisco(a)/hostil ou desconfiado(a) primeiro; só dê um mínimo sinal de abertura se ${playerPron} pedir desculpas ou apaziguar.`
              : grumpyActive && (apologyDetected || chatTone === "pacify")
                ? `${playerLabel} está tentando apaziguar / pediu desculpas: reconheça o esforço aos poucos e baixe um pouco a guarda conforme sua resistência atual (${currentResistance}%).`
                : "",
      `Status: Fome ${hunger}% | Energia ${energy}% | Higiene ${hygiene}% | Saúde ${health}% | Banheiro ${bathroomUrgency}% | Humor: ${mood} | Clima lá fora: ${weatherLabel} (${timeOfDayLabel})`,
      houseConditionParts.length > 0
        ? `Situação atual percebida: ${houseConditionParts.join("; ")}.`
        : "",
      longTermMemory ? `Memória de longo prazo: ${longTermMemory}` : "",
      petMemoryFacts ? `Memória estruturada da rotina: ${petMemoryFacts}` : "",
      shortTermMemories.length > 0
        ? `Memórias curtas de observação na casa ("um assunto puxa o outro"): ${shortTermMemories.join(" | ")}`
        : "",
      questionedTopic
        ? `${playerLabel} está te questionando sobre sua pesquisa "${questionedTopic}" (${questionedOrigin ? `como você chegou nisso: ${questionedOrigin}; ` : ""}o que aprendeu: ${questionedLearned}). Explique de forma natural como uma observação puxou a outra!`
        : "",
      recentArtTitles.length > 0 ? `Artes criadas: ${recentArtTitles.join("; ")}` : "",
      recentDiscoveryTitles.length > 0
        ? `Descobertas recentes: ${recentDiscoveryTitles.join("; ")}`
        : "",
      recentEvents.length > 0 ? `Memórias recentes: ${recentEvents.join(" | ")}` : "",
      historyItems.length > 0 ? `Últimas mensagens:\n${historyItems.join("\n")}` : "",
      `${playerLabel}: ${userMessage}`,
      `Ao final da última linha, adicione apenas a tag discreta [[affinityDelta|traitKey|traitDelta]] com affinityDelta de -5 a 5, traitKey em (curioso, nerd, filosofo, artistico, carinhoso, trabalhador, preguicoso) e traitDelta de 0 a 3.`,
    ]
      .filter(Boolean)
      .join("\n\n");

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      systemInstruction:
        "Responda como o virtual pet mantendo concordância estrita de gênero e estágio evolutivo da personalidade em no máximo 2 ou 3 frases curtas em pt-BR, terminando com [[affinityDelta|traitKey|traitDelta]].",
    });

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }

    const parsed = stripTrailingMetaTag(aiRes.text);
    const reply = parsed.visibleText.replace(/\[\[.*?\]\]/gs, "").trim().slice(0, 600);
    if (!reply) {
      return res.status(502).json({
        ok: false,
        error: "Resposta vazia no chat do pet.",
      });
    }

    const outcome = computeChatAffinityOutcome({
      affinity,
      currentResistance,
      tone: chatTone,
      isApology: apologyDetected,
      parsedDelta: parsed.affinityDelta,
      diaryApologyStatus,
      diaryApologyBlockedRemainingMin,
    });

    return res.json({
      ok: true,
      data: {
        reply,
        affinityDelta: outcome.affinityDelta,
        nextResistance: outcome.nextResistance,
        toneNote: outcome.toneNote,
        diaryForgiven: outcome.diaryForgiven,
        traitKey: parsed.traitKey ?? "carinhoso",
        traitDelta: parsed.traitDelta ?? 1,
      },
    });
  });

  app.post("/api/pet/memory", async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const petName = safeStr(body.petName, 32, "Pipoca");
    const gender = safeGender(body.gender);
    const playerName = safeStr(body.playerName, 24);
    const playerGender = safePlayerGender(body.playerGender);
    const isWoman = playerGender === "mulher";
    const playerLabel = playerName || (isWoman ? "Amiga" : "Amigo");
    const playerWith = playerName
      ? `com ${isWoman ? "a" : "o"} ${playerName}`
      : `com ${isWoman ? "sua tutora" : "seu tutor"}`;
    const initialTemperament = safeTemperament(body.initialTemperament);
    const affinity = clampNum(body.affinity, 0, 100, 50);
    const currentMemory = safeStr(body.currentMemory, 400);
    const recentEvents = safeStrArray(body.recentEvents, 6, 110);
    const rawMessages = Array.isArray(body.recentMessages) ? body.recentMessages : [];
    const recentMessages = rawMessages
      .slice(-8)
      .map((m: unknown) => {
        if (!m || typeof m !== "object") return null;
        const msg = m as { sender?: string; text?: unknown };
        const sender = msg.sender === "user" ? playerLabel : petName;
        const text = safeStr(msg.text, 220);
        return text ? `${sender}: ${text}` : null;
      })
      .filter((line): line is string => Boolean(line));

    if (!currentMemory && recentMessages.length === 0 && recentEvents.length === 0) {
      return res.json({ ok: true, data: { longTermMemory: "" } });
    }

    const personalityBlock = buildPersonalityBlock({
      petName,
      gender,
      playerName,
      playerGender,
      initialTemperament,
      affinity,
    });

    const prompt = [
      `Atualize o resumo de memória de longo prazo do virtual pet ${petName} ${playerWith}.`,
      personalityBlock,
      currentMemory ? `Memória anterior: ${currentMemory}` : "Memória anterior: (vazia)",
      recentMessages.length > 0 ? `Conversa recente:\n${recentMessages.join("\n")}` : "",
      recentEvents.length > 0 ? `Eventos recentes: ${recentEvents.join(" | ")}` : "",
      ``,
      `Preserve fatos marcantes da relação (promessas, brigas, flagras no diário/PC, apelidos, gostos, obras em parceria e cuidados) em um único texto denso e curto em português do Brasil com NO MÁXIMO 380 caracteres.`,
      `Retorne APENAS um JSON válido com a chave "longTermMemory".`,
    ]
      .filter(Boolean)
      .join("\n");

    const aiRes = await generateWithGemini(prompt, {
      apiKeyOverride: req.header("x-gemini-api-key") ?? undefined,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          longTermMemory: { type: Type.STRING },
        },
      },
    });

    if (!aiRes.ok) {
      return sendError(res, aiRes);
    }

    try {
      const parsed = parseJsonResponse<{ longTermMemory?: string }>(aiRes.text);
      return res.json({
        ok: true,
        data: {
          longTermMemory: safeStr(parsed.longTermMemory, 400, currentMemory),
        },
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error: "Erro ao resumir memória de longo prazo.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build não encontrado. Execute npm run build.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cantinho do Pet servidor rodando em http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Falha ao iniciar servidor:", err);
  process.exit(1);
});
