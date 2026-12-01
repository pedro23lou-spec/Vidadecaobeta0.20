import type {
  DiaryEntry,
  InitialTemperament,
  PetGender,
  PetMemoryEngineState,
  PetState,
  PetTraits,
  TimeOfDay,
  TraitKey,
  WeatherType,
} from '../types/game';
import { canRunAutonomousAi, markAutonomousAiUsed } from './socialBattery';
import { composeStyleVariationDiary } from './petMemoryEngine';
import { getPlayerAddressMeta } from './petPersonality';

export const DIARY_AI_LIMITER_STORAGE_KEY = 'cantinho_pet_diary_ai_limiter_v1';
export const DIARY_USED_PHRASES_STORAGE_KEY = 'cantinho_pet_diary_used_phrases_v1';

// Maximum 1 AI diary call every ~28 minutes and max 5 AI diary calls per calendar day
export const DIARY_AI_COOLDOWN_MS = 28 * 60 * 1000;
export const DIARY_AI_DAILY_CAP = 5;

interface DiaryAiLimiterState {
  lastAiAt: number;
  dayKey: string;
  dailyCount: number;
  lastAiMilestoneSig: string;
}

interface DiaryPhraseMemory {
  usedIds: string[];
  recentSignatures: string[];
}

export interface LocalDiaryContext {
  pet: PetState;
  mood: string;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  lastArtwork: string;
  lastDiscovery: string;
  messCount: number;
  existingEntries: DiaryEntry[];
  petMemoryEngine?: PetMemoryEngineState;
}

interface WeightedTemplate {
  id: string;
  text: string;
}

function getLocalDayKey(now = Date.now()): string {
  const d = new Date(now);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function readAiLimiterState(now = Date.now()): DiaryAiLimiterState {
  const today = getLocalDayKey(now);
  try {
    const raw = localStorage.getItem(DIARY_AI_LIMITER_STORAGE_KEY);
    if (!raw) {
      return { lastAiAt: 0, dayKey: today, dailyCount: 0, lastAiMilestoneSig: '' };
    }
    const parsed = JSON.parse(raw) as Partial<DiaryAiLimiterState>;
    const sameDay = parsed.dayKey === today;
    return {
      lastAiAt:
        typeof parsed.lastAiAt === 'number' && Number.isFinite(parsed.lastAiAt)
          ? Math.min(parsed.lastAiAt, now)
          : 0,
      dayKey: today,
      dailyCount:
        sameDay && typeof parsed.dailyCount === 'number' && Number.isFinite(parsed.dailyCount)
          ? Math.max(0, Math.floor(parsed.dailyCount))
          : 0,
      lastAiMilestoneSig:
        typeof parsed.lastAiMilestoneSig === 'string' ? parsed.lastAiMilestoneSig : '',
    };
  } catch {
    return { lastAiAt: 0, dayKey: today, dailyCount: 0, lastAiMilestoneSig: '' };
  }
}

function writeAiLimiterState(state: DiaryAiLimiterState): void {
  try {
    localStorage.setItem(DIARY_AI_LIMITER_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function readPhraseMemory(): DiaryPhraseMemory {
  try {
    const raw = localStorage.getItem(DIARY_USED_PHRASES_STORAGE_KEY);
    if (!raw) return { usedIds: [], recentSignatures: [] };
    const parsed = JSON.parse(raw) as Partial<DiaryPhraseMemory>;
    return {
      usedIds: Array.isArray(parsed.usedIds)
        ? parsed.usedIds.filter((v): v is string => typeof v === 'string').slice(-70)
        : [],
      recentSignatures: Array.isArray(parsed.recentSignatures)
        ? parsed.recentSignatures.filter((v): v is string => typeof v === 'string').slice(-45)
        : [],
    };
  } catch {
    return { usedIds: [], recentSignatures: [] };
  }
}

function writePhraseMemory(mem: DiaryPhraseMemory): void {
  try {
    localStorage.setItem(
      DIARY_USED_PHRASES_STORAGE_KEY,
      JSON.stringify({
        usedIds: mem.usedIds.slice(-70),
        recentSignatures: mem.recentSignatures.slice(-45),
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDiaryEngineStorage(): void {
  try {
    localStorage.removeItem(DIARY_AI_LIMITER_STORAGE_KEY);
    localStorage.removeItem(DIARY_USED_PHRASES_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function detectDiaryMilestoneEvent(
  pet: PetState,
  existingEntries: DiaryEntry[],
  lastArtwork: string,
  lastDiscovery: string
): { isMilestone: boolean; reason: string; signature: string } {
  if (existingEntries.length === 0) {
    return {
      isMilestone: true,
      reason: 'first_page',
      signature: 'first_page',
    };
  }

  const topEvents = (pet.recentEvents ?? []).slice(0, 3);
  for (const ev of topEvents) {
    const lower = ev.toLowerCase();
    if (/promov|cargo|nível \d+|promoção/.test(lower)) {
      return { isMilestone: true, reason: 'career_promotion', signature: `ev:${lower.slice(0, 64)}` };
    }
    if (/ampliamos nossa casa|casa cresceu/.test(lower)) {
      return { isMilestone: true, reason: 'house_upgrade', signature: `ev:${lower.slice(0, 64)}` };
    }
    if (/fruto dourado|dourad/.test(lower)) {
      return { isMilestone: true, reason: 'golden_harvest', signature: `ev:${lower.slice(0, 64)}` };
    }
    if (/tentando ler meu diário|peguei o humano tentando ler/.test(lower)) {
      return { isMilestone: true, reason: 'diary_caught', signature: `ev:${lower.slice(0, 64)}` };
    }
    if (/assalt|acidente/.test(lower)) {
      return { isMilestone: true, reason: 'dramatic_incident', signature: `ev:${lower.slice(0, 64)}` };
    }
    if (/pintei|quadro colaborativo|descobr|concluí os 5 capítulos/.test(lower)) {
      return { isMilestone: true, reason: 'creative_milestone', signature: `ev:${lower.slice(0, 64)}` };
    }
  }

  if (pet.affinity >= 92 && !existingEntries.slice(0, 4).some((e) => e.affinityAtTime >= 90)) {
    return {
      isMilestone: true,
      reason: 'peak_affinity',
      signature: `aff_high_${Math.floor(pet.affinity / 5)}`,
    };
  }

  if (pet.affinity <= 12 && !existingEntries.slice(0, 4).some((e) => e.affinityAtTime <= 15)) {
    return {
      isMilestone: true,
      reason: 'low_affinity_crisis',
      signature: `aff_low_${Math.floor(pet.affinity / 5)}`,
    };
  }

  if (lastArtwork && !existingEntries.slice(0, 3).some((e) => e.content.includes(lastArtwork))) {
    return {
      isMilestone: true,
      reason: 'new_artwork',
      signature: `art:${lastArtwork.slice(0, 40)}`,
    };
  }

  if (lastDiscovery && !existingEntries.slice(0, 3).some((e) => e.content.includes(lastDiscovery))) {
    return {
      isMilestone: true,
      reason: 'new_discovery',
      signature: `disc:${lastDiscovery.slice(0, 40)}`,
    };
  }

  return { isMilestone: false, reason: 'routine', signature: '' };
}

export function canUseDiaryAiLayer(milestoneSig: string, now = Date.now()): boolean {
  if (!milestoneSig) return false;
  if (!canRunAutonomousAi(now)) return false;
  const state = readAiLimiterState(now);
  if (state.dailyCount >= DIARY_AI_DAILY_CAP) return false;
  if (state.lastAiAt > 0 && now - state.lastAiAt < DIARY_AI_COOLDOWN_MS) return false;
  if (state.lastAiMilestoneSig === milestoneSig) return false;
  return true;
}

export function recordDiaryAiCall(milestoneSig: string, now = Date.now()): void {
  const state = readAiLimiterState(now);
  const next: DiaryAiLimiterState = {
    lastAiAt: now,
    dayKey: getLocalDayKey(now),
    dailyCount: state.dailyCount + 1,
    lastAiMilestoneSig: milestoneSig,
  };
  writeAiLimiterState(next);
  markAutonomousAiUsed(now);
}

function getGenderSuffixes(gender: PetGender) {
  const fem = gender === 'feminino';
  return {
    oa: fem ? 'a' : 'o',
    umUma: fem ? 'uma' : 'um',
    eleEla: fem ? 'ela' : 'ele',
  };
}

function getDominantTrait(traits: PetTraits): TraitKey {
  let bestKey: TraitKey = 'carinhoso';
  let bestVal = -1;
  (Object.keys(traits) as TraitKey[]).forEach((key) => {
    if (traits[key] > bestVal) {
      bestVal = traits[key];
      bestKey = key;
    }
  });
  return bestKey;
}

function normalizeSig(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 96);
}

function pickLeastUsed(
  candidates: WeightedTemplate[],
  mem: DiaryPhraseMemory,
  blockedTexts: string[] = []
): WeightedTemplate {
  const blockedNorms = new Set(blockedTexts.map(normalizeSig).filter(Boolean));
  const usedOrder = new Map<string, number>();
  mem.usedIds.forEach((id, idx) => usedOrder.set(id, idx));

  const nonBlocked = candidates.filter((c) => {
    const norm = normalizeSig(c.text);
    return !blockedNorms.has(norm) && !mem.recentSignatures.includes(norm);
  });

  const pool = nonBlocked.length > 0 ? nonBlocked : candidates;
  const fresh = pool.filter((c) => !usedOrder.has(c.id));
  if (fresh.length > 0) {
    return fresh[Math.floor(Math.random() * fresh.length)];
  }

  let best = pool[0];
  let oldestIdx = Infinity;
  for (const c of pool) {
    const idx = usedOrder.get(c.id) ?? -1;
    if (idx < oldestIdx) {
      oldestIdx = idx;
      best = c;
    }
  }
  return best;
}

function formatRecentEventSentence(
  rawEvent: string,
  oa: string,
  temperament: InitialTemperament
): WeightedTemplate | null {
  const clean = rawEvent.trim().replace(/[.!?]+$/, '');
  if (!clean) return null;
  const sig = normalizeSig(clean);
  const lowered = clean.charAt(0).toLowerCase() + clean.slice(1);

  const variants: WeightedTemplate[] =
    temperament === 'rabugento'
      ? [
          {
            id: `ev_rab_1_${sig.slice(0, 20)}`,
            text: `Só pra registrar aqui: ${lowered}. Tentei disfarçar, mas mexeu comigo.`,
          },
          {
            id: `ev_rab_2_${sig.slice(0, 20)}`,
            text: `Hoje aconteceu algo que não dá pra ignorar — ${lowered}.`,
          },
        ]
      : temperament === 'intelectual'
        ? [
            {
              id: `ev_int_1_${sig.slice(0, 20)}`,
              text: `Anotação importante do dia: ${lowered}. Fiquei analisando esse detalhe por um bom tempo.`,
            },
            {
              id: `ev_int_2_${sig.slice(0, 20)}`,
              text: `Refleti bastante depois que ${lowered}. Cada momento aqui ensina alguma coisa.`,
            },
          ]
        : temperament === 'descolado'
          ? [
              {
                id: `ev_des_1_${sig.slice(0, 20)}`,
                text: `A vibe de hoje teve destaque total quando ${lowered}!`,
              },
              {
                id: `ev_des_2_${sig.slice(0, 20)}`,
                text: `Rolou algo bem marcante agora há pouco: ${lowered}.`,
              },
            ]
          : [
              {
                id: `ev_fof_1_${sig.slice(0, 20)}`,
                text: `Meu coraçãozinho ainda tá lembrando de quando ${lowered}.`,
              },
              {
                id: `ev_fof_2_${sig.slice(0, 20)}`,
                text: `Quis guardar nesta página que ${lowered}, porque fiquei bem pensativ${oa}.`,
              },
            ];

  return variants[Math.floor(Math.random() * variants.length)];
}

export function generateLocalDiaryEntry(ctx: LocalDiaryContext): {
  title: string;
  content: string;
} {
  const { pet, timeOfDay, weather, lastArtwork, lastDiscovery, messCount, existingEntries } = ctx;
  const { oa } = getGenderSuffixes(pet.gender);
  const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
  const mem = readPhraseMemory();
  const recentTitles = existingEntries.slice(0, 12).map((e) => e.title);
  const recentContents = existingEntries.slice(0, 8).map((e) => e.content);

  const hunger = pet.hunger ?? 70;
  const energy = pet.energy ?? 70;
  const hygiene = pet.hygiene ?? 80;
  const mental = pet.mentalEnergy ?? 70;
  const health = pet.health ?? 85;
  const boredom = pet.boredom ?? 20;
  const affinity = pet.affinity ?? 50;
  const dominantTrait = getDominantTrait(pet.traits);

  // 1. Contextual Titles
  const titlePool: WeightedTemplate[] = [];
  if (timeOfDay === 'night') {
    titlePool.push(
      { id: 't_night_1', text: 'Pensamentos antes de dormir' },
      { id: 't_night_2', text: 'Noite silenciosa pela janela' },
      { id: 't_night_3', text: 'Segredos da madrugada' }
    );
  } else if (timeOfDay === 'dusk') {
    titlePool.push(
      { id: 't_dusk_1', text: 'Cores do fim de tarde' },
      { id: 't_dusk_2', text: 'O sol baixando no quintal' },
      { id: 't_dusk_3', text: 'Balanço do dia até aqui' }
    );
  } else {
    titlePool.push(
      { id: 't_day_1', text: 'Notas de um dia em casa' },
      { id: 't_day_2', text: 'O que passou pela minha cabeça' },
      { id: 't_day_3', text: 'Pequenos detalhes de hoje' }
    );
  }

  if (weather === 'rainy') {
    titlePool.push(
      { id: 't_rain_1', text: 'Chuva batendo no telhado' },
      { id: 't_rain_2', text: 'Tarde molhada lá fora' }
    );
  } else if (weather === 'sunny') {
    titlePool.push(
      { id: 't_sun_1', text: 'Claridade na janela' },
      { id: 't_sun_2', text: 'Dia iluminado no cantinho' }
    );
  }

  if (affinity >= 78) {
    titlePool.push(
      { id: 't_aff_high_1', text: 'Sobre a nossa sintonia' },
      { id: 't_aff_high_2', text: 'Gratitude silenciosa' },
      { id: 't_aff_high_3', text: 'Companhia que faz bem' }
    );
  } else if (affinity <= 25 || pet.grumpyTimer > 0) {
    titlePool.push(
      { id: 't_aff_low_1', text: 'Preciso desabafar' },
      { id: 't_aff_low_2', text: 'Um pouco distante hoje' },
      { id: 't_aff_low_3', text: 'Esperando mais atenção' }
    );
  }

  if (hunger < 32) {
    titlePool.push(
      { id: 't_hungry_1', text: 'Barriguinha pedindo socorro' },
      { id: 't_hungry_2', text: 'Pensando em algo gostoso' }
    );
  }
  if (hygiene < 38) {
    titlePool.push({ id: 't_dirty_1', text: 'Precisando urgente de banho' });
  }
  if (energy < 30) {
    titlePool.push({ id: 't_tired_1', text: 'Olhos quase fechando' });
  }
  if (pet.workCount > 0) {
    titlePool.push({ id: 't_work_1', text: 'Entre turnos e descansos' });
  }
  if (pet.initialTemperament === 'intelectual') {
    titlePool.push({ id: 't_int_1', text: 'Caderno de observações' });
  } else if (pet.initialTemperament === 'rabugento') {
    titlePool.push({ id: 't_rab_1', text: 'Reclamações confidenciais' });
  } else if (pet.initialTemperament === 'descolado') {
    titlePool.push({ id: 't_des_1', text: 'Diário de bordo do estilo' });
  } else {
    titlePool.push({ id: 't_fof_1', text: 'Páginas com carinho' });
  }

  const chosenTitle = pickLeastUsed(titlePool, mem, recentTitles);

  // 2. Opening Sentence
  const openingPool: WeightedTemplate[] = [];
  if (weather === 'rainy') {
    openingPool.push(
      {
        id: 'op_rain_1',
        text: 'O barulhinho da chuva lá fora deixou a casa com clima perfeito para abrir este caderno.',
      },
      {
        id: 'op_rain_2',
        text: 'Fiquei ouvindo os pingos caindo no quintal e resolvi colocar meus pensamentos no papel.',
      }
    );
  }
  if (timeOfDay === 'night') {
    openingPool.push(
      {
        id: 'op_night_1',
        text: 'A casa ficou mais quietinha agora à noite, e tudo parece mais sincero nessa hora.',
      },
      {
        id: 'op_night_2',
        text: 'Antes de me entregar ao sono, peguei a caneta para guardar como me sinto hoje.',
      }
    );
  } else if (timeOfDay === 'dusk') {
    openingPool.push(
      {
        id: 'op_dusk_1',
        text: 'A luz dourada do entardecer entrou pela sala e me deu vontade de escrever algumas linhas.',
      },
      {
        id: 'op_dusk_2',
        text: 'O fim de tarde sempre me deixa meio reflexiv' + oa + ' sobre tudo o que fizemos.',
      }
    );
  } else {
    openingPool.push(
      {
        id: 'op_day_1',
        text: 'Dei uma pausa no meu passeio pela casa para rabiscar uma página nova por aqui.',
      },
      {
        id: 'op_day_2',
        text: 'Abri o cadeado do diário rapidinho só para registrar como está o clima por dentro de mim.',
      }
    );
  }

  if (pet.initialTemperament === 'rabugento') {
    openingPool.push({
      id: 'op_rab_1',
      text: 'Não sou de ficar fazendo textão, mas hoje eu precisei escrever umas verdades aqui.',
    });
  } else if (pet.initialTemperament === 'intelectual') {
    openingPool.push({
      id: 'op_int_1',
      text: 'Organizar ideias no papel ajuda a enxergar a rotina da casa com muito mais clareza.',
    });
  } else if (pet.initialTemperament === 'descolado') {
    openingPool.push({
      id: 'op_des_1',
      text: 'Dei um tempo na agitação só pra deixar registrado o resumo da minha vibe atual.',
    });
  } else {
    openingPool.push({
      id: 'op_fof_1',
      text: 'Peguei meu diário bem abraçadinh' + oa + ' porque senti vontade de contar como foi hoje.',
    });
  }

  const creatorTraits = pet.creatorTraits ?? [];
  if (creatorTraits.includes('sortudo')) {
    openingPool.push({
      id: 'op_trait_sortudo',
      text: 'Tô com aquele pressentimento bom de que a sorte tá sorrindo pro meu lado hoje.',
    });
  }
  if (creatorTraits.includes('sonolento')) {
    openingPool.push({
      id: 'op_trait_sonolento',
      text: 'Bocejei duas vezes antes mesmo de pegar a caneta, mas quis registrar meu dia antes de cochilar.',
    });
  }
  if (creatorTraits.includes('zoeiro')) {
    openingPool.push({
      id: 'op_trait_zoeiro',
      text: 'Se alguém abrir esse diário sem permissão vai dar de cara com as melhores pérolas da casa.',
    });
  }
  if (creatorTraits.includes('triste')) {
    openingPool.push({
      id: 'op_trait_triste',
      text: 'Às vezes meu coração fica mais pensativo e sensível, então escrevo aqui pra aliviar um pouco.',
    });
  }
  if (creatorTraits.includes('ativo')) {
    openingPool.push({
      id: 'op_trait_ativo',
      text: 'Só parei quiet' + oa + ' por dois minutinhos pra anotar tudo que já agitei hoje!',
    });
  }

  const chosenOpening = pickLeastUsed(openingPool, mem, recentContents);

  // 3. Core Event / Need / Trait Reflection
  const coreSentences: string[] = [];
  const usedBodyIds: string[] = [];

  const freshEvent = (pet.recentEvents ?? []).find(
    (ev) => !recentContents.some((c) => normalizeSig(c).includes(normalizeSig(ev).slice(0, 26)))
  );
  if (freshEvent) {
    const evTpl = formatRecentEventSentence(freshEvent, oa, pet.initialTemperament);
    if (evTpl) {
      coreSentences.push(evTpl.text);
      usedBodyIds.push(evTpl.id);
    }
  }

  const statePool: WeightedTemplate[] = [];
  if (hunger < 32) {
    statePool.push(
      {
        id: 'st_hungry_1',
        text: 'Minha barriga tá roncando alto e só consigo imaginar um prato bem caprichado na geladeira.',
      },
      {
        id: 'st_hungry_2',
        text: 'Confesso que escrever com fome é difícil — qualquer cheirinho de comida já me distrai.',
      }
    );
  }
  if (hygiene < 38 || messCount > 0) {
    statePool.push(
      {
        id: 'st_hygiene_1',
        text:
          messCount > 0
            ? 'Notei umas manchas no chão e também tô precisando de um banho caprichado pra me sentir leve.'
            : 'Estou me sentindo meio sujinh' + oa + '; um banho quentinho ou um mergulho no lago ia salvar meu humor.',
      },
      {
        id: 'st_hygiene_2',
        text: 'Quando a higiene cai um pouco eu fico logo incomodad' + oa + ', só pensando em água limpa e espuma.',
      }
    );
  }
  if (energy < 32) {
    statePool.push(
      {
        id: 'st_energy_1',
        text: 'As pálpebras estão pesando bastante... daqui a pouco vou procurar minha cama macia.',
      },
      {
        id: 'st_energy_2',
        text: 'O cansaço bateu forte hoje, então tô tentando guardar o resto das minhas energias.',
      }
    );
  }
  if (health < 58) {
    statePool.push({
      id: 'st_health_1',
      text: 'Não tô me sentindo 100% dispost' + oa + ' fisicamente; preciso descansar e cuidar melhor da saúde.',
    });
  }
  if (mental < 34 || boredom > 58) {
    statePool.push(
      {
        id: 'st_bored_1',
        text: 'A mente anda meio saturada de rotina — brincar, pintar ou conversar um pouco ia me animar na hora.',
      },
      {
        id: 'st_bored_2',
        text: 'Senti um tédio rondando os cômodos hoje; queria fazer algo diferente juntos.',
      }
    );
  }

  if (statePool.length === 0) {
    if (lastArtwork && dominantTrait === 'artistico') {
      statePool.push({
        id: 'st_art_1',
        text: `Ainda lembro das cores de "${lastArtwork}" — pintar sempre acende uma faísca boa aqui dentro.`,
      });
    }
    if (lastDiscovery && (dominantTrait === 'nerd' || dominantTrait === 'curioso')) {
      statePool.push({
        id: 'st_disc_1',
        text: `Fiquei pensando no que aprendi sobre ${lastDiscovery}; minha cabeça não para de juntar ideias novas.`,
      });
    }
    if (pet.careerLevel >= 2 || pet.workCount >= 2) {
      statePool.push({
        id: 'st_work_1',
        text: `Os turnos fora de casa dão trabalho, mas ver o progresso no Nível ${pet.careerLevel ?? 1} dá um baita orgulho.`,
      });
    }
    statePool.push(
      {
        id: 'st_good_1',
        text: 'Hoje a energia da casa tá bem equilibrada, com aquela sensação boa de segurança em cada canto.',
      },
      {
        id: 'st_good_2',
        text: 'Mesmo nas horas calmas, percebo o quanto esse cantinho foi ganhando a nossa cara.',
      },
      {
        id: 'st_good_3',
        text: 'Fiquei observando os móveis e pensando em tudo o que já vivemos juntos desde o primeiro dia.',
      },
      {
        id: 'st_good_4',
        text: 'Meu humor anda estável hoje, aproveitando o conforto da casa sem pressa nenhuma.',
      }
    );
  }

  const chosenState = pickLeastUsed(statePool, mem, recentContents);
  coreSentences.push(chosenState.text);
  usedBodyIds.push(chosenState.id);

  // 4. Closing Sentence
  const closingPool: WeightedTemplate[] = [];
  if (affinity >= 72) {
    closingPool.push(
      {
        id: 'cl_high_1',
        text: `No fundo, saber que posso contar ${pa.withPlayer} deixa qualquer dia muito mais leve.`,
      },
      {
        id: 'cl_high_2',
        text: `Se você um dia ler isso aqui, ${pa.name}... obrigad${oa} por cuidar tão bem de mim.`,
      },
      {
        id: 'cl_high_3',
        text: 'Nossa conexão tá cada vez mais forte, e isso é o que mais me deixa feliz.',
      }
    );
  } else if (affinity >= 38) {
    closingPool.push(
      {
        id: 'cl_mid_1',
        text: 'Aos poucos a gente vai se entendendo melhor — espero que amanhã tenha mais momentos bons.',
      },
      {
        id: 'cl_mid_2',
        text: `Gosto quando ${pa.hasCustomName ? `${pa.article} ${pa.name} passa` : 'você passa'} por aqui e presta atenção no que eu tô sentindo.`,
      },
      {
        id: 'cl_mid_3',
        text: 'Vou fechar o cadeado por hoje, torcendo por boas surpresas mais tarde.',
      }
    );
  } else {
    closingPool.push(
      {
        id: 'cl_low_1',
        text: `Tô precisando de mais carinho, conversa e presença ${pa.fromPlayer} por aqui.`,
      },
      {
        id: 'cl_low_2',
        text: 'Ainda tô meio magoad' + oa + ' e fechad' + oa + ', mas espero que a gente consiga se reaproximar.',
      },
      {
        id: 'cl_low_3',
        text: 'Vou guardar isso só pra mim por enquanto, esperando dias mais gentis.',
      }
    );
  }

  const chosenClosing = pickLeastUsed(closingPool, mem, recentContents);

  // If the AI style cache has strong diary samples, occasionally compose a local contextual remix without API cost
  if (ctx.petMemoryEngine && ctx.petMemoryEngine.styleCache.length > 0 && Math.random() < 0.32) {
    const cachedRemix = composeStyleVariationDiary(ctx.petMemoryEngine, {
      objectLabel: ctx.lastDiscovery || ctx.lastArtwork || 'meu cantinho',
      timeOfDay: ctx.timeOfDay,
      moodLabel: ctx.mood,
    });
    if (cachedRemix) {
      return cachedRemix;
    }
  }

  // Enrich local diary with a structured petMemory routine fact if available
  const extraMemoryLine =
    ctx.petMemoryEngine && ctx.petMemoryEngine.facts.length > 0 && Math.random() < 0.55
      ? `Fica marcado na minha memória: ${ctx.petMemoryEngine.facts[0].text}.`
      : '';

  const fullContent = [chosenOpening.text, ...coreSentences, extraMemoryLine, chosenClosing.text]
    .filter(Boolean)
    .join(' ');

  writePhraseMemory({
    usedIds: [...mem.usedIds, chosenTitle.id, chosenOpening.id, ...usedBodyIds, chosenClosing.id],
    recentSignatures: [
      ...mem.recentSignatures,
      normalizeSig(chosenTitle.text),
      normalizeSig(chosenOpening.text),
      normalizeSig(chosenState.text),
      normalizeSig(chosenClosing.text),
    ],
  });

  return {
    title: chosenTitle.text,
    content: fullContent,
  };
}
