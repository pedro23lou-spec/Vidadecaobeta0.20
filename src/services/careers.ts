import type {
  ActiveCareerContract,
  BookProgressEntry,
  CafeteriaAttendantSlot,
  CafeteriaMenuItem,
  CareerDismissalNotice,
  CareerHubId,
  CareerProgressState,
  CareerRequirementCheck,
  CareerTrackEvaluation,
  CareerTrackState,
  CityWorkplaceEstablishmentId,
  DailyVacanciesState,
  InstrumentFamily,
  LaboratorioPathId,
  PetSkills,
  QuickGigId,
  WorkGig,
} from '../types/game';
import { countCompletedBooks } from './booksAndAchievements';
import { getSkillProgress } from './skillsAndCrafting';

export const CAREERS_STORAGE_KEY = 'cantinho_pet_careers_v1';
export const CAFETERIA_ATTENDANTS_STORAGE_KEY = 'cantinho_pet_cafeteria_attendants_v1';

// 18:00 special window: 7 real minutes (18:00:00 - 18:06:59), discrete indicator without flashy timer
export const CAFETERIA_OPEN_HOUR = 18;
export const CAFETERIA_WINDOW_MINUTES = 7;

export function isCafeteriaEventOpen(nowMs: number = Date.now()): boolean {
  const d = new Date(nowMs);
  return d.getHours() === CAFETERIA_OPEN_HOUR && d.getMinutes() < CAFETERIA_WINDOW_MINUTES;
}

export const CAFETERIA_MENU_ITEMS: ReadonlyArray<CafeteriaMenuItem> = [
  {
    id: 'cafeteria_cappuccino',
    name: 'Cappuccino Cremoso',
    emoji: '☕',
    price: 22,
    hungerGain: 10,
    energyGain: 16,
    mentalGain: 14,
    inspirationGain: 8,
    affinityGain: 2,
    description: 'Espuma quentinha das 18h que desperta a mente e anima o fim de tarde.',
  },
  {
    id: 'cafeteria_croissant',
    name: 'Croissant de Manteiga',
    emoji: '🥐',
    price: 28,
    hungerGain: 28,
    energyGain: 6,
    mentalGain: 10,
    inspirationGain: 4,
    affinityGain: 2,
    description: 'Massa folhada saída do forno na janela especial da Cafeteria.',
  },
  {
    id: 'cafeteria_matcha_latte',
    name: 'Chá Matcha Relax',
    emoji: '🍵',
    price: 30,
    hungerGain: 8,
    energyGain: 12,
    mentalGain: 20,
    inspirationGain: 12,
    affinityGain: 3,
    description: 'Bebida artesanal que clareia as ideias para arte, estudos e pesquisa.',
  },
  {
    id: 'cafeteria_chocolate_cake',
    name: 'Bolo de Chocolate Especial',
    emoji: '🍰',
    price: 36,
    hungerGain: 32,
    energyGain: 10,
    mentalGain: 22,
    inspirationGain: 14,
    affinityGain: 4,
    description: 'Fatia especial servida apenas na abertura das 18h na Cafeteria.',
  },
];

export function createInitialCafeteriaAttendants(): [
  CafeteriaAttendantSlot,
  CafeteriaAttendantSlot,
  CafeteriaAttendantSlot,
] {
  return [
    {
      slotIndex: 1,
      shiftLabel: 'Turno A · Abertura 18h',
      residentId: null,
      residentName: null,
      reservedForPhase2B: true,
    },
    {
      slotIndex: 2,
      shiftLabel: 'Turno B · Barista Convidado',
      residentId: null,
      residentName: null,
      reservedForPhase2B: true,
    },
    {
      slotIndex: 3,
      shiftLabel: 'Turno C · Rodízio Noturno',
      residentId: null,
      residentName: null,
      reservedForPhase2B: true,
    },
  ];
}

export function sanitizeCafeteriaAttendants(
  raw: unknown
): [CafeteriaAttendantSlot, CafeteriaAttendantSlot, CafeteriaAttendantSlot] {
  const base = createInitialCafeteriaAttendants();
  if (!Array.isArray(raw)) return base;
  return base.map((slot, idx) => {
    const incoming = raw[idx];
    if (!incoming || typeof incoming !== 'object') return slot;
    const rec = incoming as Partial<CafeteriaAttendantSlot>;
    return {
      ...slot,
      residentId: typeof rec.residentId === 'string' ? rec.residentId : null,
      residentName: typeof rec.residentName === 'string' ? rec.residentName : null,
      reservedForPhase2B:
        typeof rec.reservedForPhase2B === 'boolean'
          ? rec.reservedForPhase2B
          : slot.reservedForPhase2B,
    };
  }) as [CafeteriaAttendantSlot, CafeteriaAttendantSlot, CafeteriaAttendantSlot];
}

// ============================================================================
// INSTRUMENT MASTERY PER FAMILY (1..5)
// ============================================================================

const INSTRUMENT_LEVEL_THRESHOLDS = [0, 30, 85, 175, 300] as const;

export function getInstrumentMasteryLevel(xp: number): 1 | 2 | 3 | 4 | 5 {
  const safe = Math.max(0, Number.isFinite(xp) ? xp : 0);
  if (safe >= INSTRUMENT_LEVEL_THRESHOLDS[4]) return 5;
  if (safe >= INSTRUMENT_LEVEL_THRESHOLDS[3]) return 4;
  if (safe >= INSTRUMENT_LEVEL_THRESHOLDS[2]) return 3;
  if (safe >= INSTRUMENT_LEVEL_THRESHOLDS[1]) return 2;
  return 1;
}

export function getInstrumentMasteryProgress(xp: number): {
  level: 1 | 2 | 3 | 4 | 5;
  xp: number;
  nextThreshold: number | null;
  pct: number;
} {
  const safe = Math.max(0, Number.isFinite(xp) ? xp : 0);
  const level = getInstrumentMasteryLevel(safe);
  if (level >= 5) {
    return { level: 5, xp: safe, nextThreshold: null, pct: 100 };
  }
  const thresholds: readonly number[] = INSTRUMENT_LEVEL_THRESHOLDS;
  const prev = thresholds[level - 1] ?? 0;
  const next = thresholds[level] ?? null;
  if (next === null) {
    return { level, xp: safe, nextThreshold: null, pct: 100 };
  }
  const pct = Math.max(0, Math.min(100, Math.round(((safe - prev) / (next - prev)) * 100)));
  return { level, xp: safe, nextThreshold: next, pct };
}

export const INSTRUMENT_FAMILY_LABELS: Record<InstrumentFamily, { name: string; emoji: string }> = {
  guitar: { name: 'Cordas (Violão/Guitarra)', emoji: '🎸' },
  keyboard: { name: 'Teclas (Teclado/Piano)', emoji: '🎹' },
  drums: { name: 'Percussão (Bateria)', emoji: '🥁' },
};

// ============================================================================
// PHASE 2A CAREER TRACKS (Free Level 1 Entry + Staggered Level 2 & 3+ Gates)
// ============================================================================

export interface CareerTrackDefinition {
  id: CareerHubId;
  venueTitle: string;
  trackLabel: string;
  emoji: string;
  accentColor: string;
  description: string;
  levelTitles: [string, string, string, string, string];
  xpThresholds: [number, number, number, number, number];
  shifts: WorkGig[];
}

export const CAREER_TRACK_DEFINITIONS: Record<CareerHubId, CareerTrackDefinition> = {
  mercado: {
    id: 'mercado',
    venueTitle: 'Mercadinho do Bairro',
    trackLabel: 'Comércio & Atendimento',
    emoji: '🛒',
    accentColor: '#15803D',
    description:
      'Entrada livre no Nível 1. Níveis 1 e 2 avançam apenas por experiência (XP); a partir do Nível 3 exige turnos e prática de Culinária.',
    levelTitles: [
      'Ajudante de Balcão',
      'Atendente de Caixa',
      'Chef de Rotisseria',
      'Gerente de Loja',
      'Diretor Comercial',
    ],
    xpThresholds: [0, 75, 210, 420, 720],
    shifts: [
      {
        id: 'mercado_2h',
        title: 'Reposição Matinal (Mercadinho)',
        shiftHours: 2,
        durationSec: 120,
        rewardCoins: 65,
        xpReward: 9,
        energyCost: 18,
        mentalCost: 14,
        healthDelta: 0,
        traitBoost: 'trabalhador',
        careerTrack: 'mercado',
        requiredLevel: 1,
      },
      {
        id: 'mercado_4h',
        title: 'Caixa & Rotisseria (Mercadinho)',
        shiftHours: 4,
        durationSec: 240,
        rewardCoins: 140,
        xpReward: 14,
        energyCost: 34,
        mentalCost: 26,
        healthDelta: -1,
        traitBoost: 'carinhoso',
        careerTrack: 'mercado',
        requiredLevel: 1,
      },
      {
        id: 'mercado_6h',
        title: 'Supervisão do Mercadinho',
        shiftHours: 6,
        durationSec: 360,
        rewardCoins: 230,
        xpReward: 19,
        energyCost: 50,
        mentalCost: 38,
        healthDelta: -2,
        traitBoost: 'trabalhador',
        careerTrack: 'mercado',
        requiredLevel: 2,
      },
    ],
  },
  loja_instrumentos: {
    id: 'loja_instrumentos',
    venueTitle: 'Loja de Instrumentos',
    trackLabel: 'Carreira Musical',
    emoji: '🎸',
    accentColor: '#9333EA',
    description:
      'Entrada livre no Nível 1. Níveis 1 e 2 avançam apenas por experiência (XP); a partir do Nível 3 exige domínio dos instrumentos da loja.',
    levelTitles: [
      'Afinador Aprendiz',
      'Músico Demonstrador',
      'Arranjador do Palco',
      'Maestro Residente',
      'Lenda da Música',
    ],
    xpThresholds: [0, 80, 220, 450, 760],
    shifts: [
      {
        id: 'musica_2h',
        title: 'Afinação & Balcão Musical',
        shiftHours: 2,
        durationSec: 120,
        rewardCoins: 70,
        xpReward: 9,
        energyCost: 18,
        mentalCost: 14,
        healthDelta: 0,
        traitBoost: 'artistico',
        careerTrack: 'loja_instrumentos',
        requiredLevel: 1,
      },
      {
        id: 'musica_4h',
        title: 'Pocket Show na Loja de Instrumentos',
        shiftHours: 4,
        durationSec: 240,
        rewardCoins: 155,
        xpReward: 14,
        energyCost: 35,
        mentalCost: 28,
        healthDelta: 0,
        traitBoost: 'artistico',
        careerTrack: 'loja_instrumentos',
        requiredLevel: 1,
      },
      {
        id: 'musica_6h',
        title: 'Regência & Arranjos Musicais',
        shiftHours: 6,
        durationSec: 360,
        rewardCoins: 255,
        xpReward: 19,
        energyCost: 50,
        mentalCost: 38,
        healthDelta: -1,
        traitBoost: 'artistico',
        careerTrack: 'loja_instrumentos',
        requiredLevel: 2,
      },
    ],
  },
  prefeitura: {
    id: 'prefeitura',
    venueTitle: 'Prefeitura Municipal',
    trackLabel: 'Carreira Administrativa',
    emoji: '🏛️',
    accentColor: '#0284C7',
    description:
      'Entrada livre no Nível 1. Níveis 1 e 2 avançam apenas por experiência (XP); a partir do Nível 3 exige estante e livros concluídos em casa.',
    levelTitles: [
      'Estagiário de Protocolo',
      'Assistente Administrativo',
      'Analista Público',
      'Secretário do Bairro',
      'Gestor Municipal',
    ],
    xpThresholds: [0, 80, 220, 450, 760],
    shifts: [
      {
        id: 'prefeitura_2h',
        title: 'Protocolo & Atendimento Cívico',
        shiftHours: 2,
        durationSec: 120,
        rewardCoins: 72,
        xpReward: 9,
        energyCost: 18,
        mentalCost: 16,
        healthDelta: 0,
        traitBoost: 'carinhoso',
        careerTrack: 'prefeitura',
        requiredLevel: 1,
      },
      {
        id: 'prefeitura_4h',
        title: 'Planejamento Urbano (Prefeitura)',
        shiftHours: 4,
        durationSec: 240,
        rewardCoins: 158,
        xpReward: 14,
        energyCost: 35,
        mentalCost: 30,
        healthDelta: 0,
        traitBoost: 'filosofo',
        careerTrack: 'prefeitura',
        requiredLevel: 1,
      },
      {
        id: 'prefeitura_6h',
        title: 'Coordenação da Prefeitura',
        shiftHours: 6,
        durationSec: 360,
        rewardCoins: 260,
        xpReward: 19,
        energyCost: 52,
        mentalCost: 42,
        healthDelta: -2,
        traitBoost: 'trabalhador',
        careerTrack: 'prefeitura',
        requiredLevel: 2,
      },
    ],
  },
  laboratorio_ciencia: {
    id: 'laboratorio_ciencia',
    venueTitle: 'Laboratório & Área Tech',
    trackLabel: 'Ciência & Pesquisa',
    emoji: '🔬',
    accentColor: '#0D9488',
    description:
      'Entrada livre no Nível 1. Níveis 1 e 2 avançam apenas por experiência (XP); a partir do Nível 3 exige Mini Laboratório em casa e pesquisas científicas.',
    levelTitles: [
      'Auxiliar de Bancada',
      'Pesquisador Júnior',
      'Cientista do Bairro',
      'Diretor de Pesquisa',
      'Mestre da Ciência',
    ],
    xpThresholds: [0, 85, 230, 460, 780],
    shifts: [
      {
        id: 'lab_ciencia_2h',
        title: 'Coleta de Amostras (Ciência)',
        shiftHours: 2,
        durationSec: 120,
        rewardCoins: 75,
        xpReward: 10,
        energyCost: 20,
        mentalCost: 18,
        healthDelta: 0,
        traitBoost: 'curioso',
        careerTrack: 'laboratorio_ciencia',
        requiredLevel: 1,
      },
      {
        id: 'lab_ciencia_4h',
        title: 'Ensaios no Laboratório Central',
        shiftHours: 4,
        durationSec: 240,
        rewardCoins: 165,
        xpReward: 15,
        energyCost: 36,
        mentalCost: 32,
        healthDelta: -1,
        traitBoost: 'nerd',
        careerTrack: 'laboratorio_ciencia',
        requiredLevel: 1,
      },
      {
        id: 'lab_ciencia_6h',
        title: 'Pesquisa Avançada & Descobertas',
        shiftHours: 6,
        durationSec: 360,
        rewardCoins: 275,
        xpReward: 20,
        energyCost: 52,
        mentalCost: 45,
        healthDelta: -2,
        traitBoost: 'curioso',
        careerTrack: 'laboratorio_ciencia',
        requiredLevel: 2,
      },
    ],
  },
  laboratorio_tech: {
    id: 'laboratorio_tech',
    venueTitle: 'Laboratório & Área Tech',
    trackLabel: 'Área Tech & Software',
    emoji: '💻',
    accentColor: '#4F46E5',
    description:
      'Entrada livre no Nível 1. Níveis 1 e 2 avançam apenas por experiência (XP); a partir do Nível 3 exige Computador em casa e projetos tech.',
    levelTitles: [
      'Suporte Tech Nível 1',
      'Desenvolvedor de Apps',
      'Engenheiro de Sistemas',
      'Arquiteto Tech',
      'Líder de Inovação',
    ],
    xpThresholds: [0, 85, 230, 460, 780],
    shifts: [
      {
        id: 'lab_tech_2h',
        title: 'Manutenção & Scripts (Tech)',
        shiftHours: 2,
        durationSec: 120,
        rewardCoins: 76,
        xpReward: 10,
        energyCost: 18,
        mentalCost: 20,
        healthDelta: 0,
        traitBoost: 'nerd',
        careerTrack: 'laboratorio_tech',
        requiredLevel: 1,
      },
      {
        id: 'lab_tech_4h',
        title: 'Sprint de Desenvolvimento de App',
        shiftHours: 4,
        durationSec: 240,
        rewardCoins: 168,
        xpReward: 15,
        energyCost: 34,
        mentalCost: 34,
        healthDelta: -1,
        traitBoost: 'nerd',
        careerTrack: 'laboratorio_tech',
        requiredLevel: 1,
      },
      {
        id: 'lab_tech_6h',
        title: 'Arquitetura de Sistemas (Tech)',
        shiftHours: 6,
        durationSec: 360,
        rewardCoins: 280,
        xpReward: 20,
        energyCost: 48,
        mentalCost: 46,
        healthDelta: -2,
        traitBoost: 'nerd',
        careerTrack: 'laboratorio_tech',
        requiredLevel: 2,
      },
    ],
  },
};

export const ALL_CAREER_ESTABLISHMENTS: readonly CityWorkplaceEstablishmentId[] = [
  'mercado',
  'loja_instrumentos',
  'prefeitura',
  'laboratorio',
];

export const ESTABLISHMENT_LABELS: Record<CityWorkplaceEstablishmentId, string> = {
  mercado: 'Mercadinho do Bairro',
  loja_instrumentos: 'Loja de Instrumentos',
  prefeitura: 'Prefeitura Municipal',
  laboratorio: 'Laboratório & Área Tech',
};

const CAREER_TRACK_IDS: readonly CareerHubId[] = [
  'mercado',
  'loja_instrumentos',
  'prefeitura',
  'laboratorio_ciencia',
  'laboratorio_tech',
];

const CAREER_TRACK_PAY_MULTIPLIERS: readonly [number, number, number, number, number] = [
  1.0,
  1.25,
  1.55,
  1.9,
  2.3,
];

export const MAX_CAREER_STREAK_BONUS_PCT = 35;
export const CAREER_STREAK_BONUS_PER_DAY_PCT = 5;
export const DAILY_MINIGAMES_FOR_ATTENDANCE = 3;

const MINIGAME_XP_LEVEL_MULTIPLIERS: readonly [number, number, number, number, number] = [
  1.0,
  1.15,
  1.3,
  1.45,
  1.6,
];

export function getQuickGigIdForTrack(trackId: CareerHubId): QuickGigId {
  switch (trackId) {
    case 'mercado':
      return 'mercado_gig';
    case 'loja_instrumentos':
      return 'musica_gig';
    case 'prefeitura':
      return 'prefeitura_gig';
    case 'laboratorio_ciencia':
      return 'lab_ciencia_gig';
    case 'laboratorio_tech':
      return 'lab_tech_gig';
  }
}

export function getMinigameLevelXpMultiplier(level: 1 | 2 | 3 | 4 | 5): number {
  return MINIGAME_XP_LEVEL_MULTIPLIERS[level - 1] ?? 1.0;
}

export function getScaledMinigameCoins(
  baseCoins: number,
  level: 1 | 2 | 3 | 4 | 5,
  streakDays: number = 0
): number {
  return Math.round(
    baseCoins * getTrackPayMultiplier(level) * getCareerStreakMultiplier(streakDays)
  );
}

export function getScaledMinigameXp(
  baseXp: number,
  level: 1 | 2 | 3 | 4 | 5,
  streakDays: number = 0
): number {
  return Math.round(
    baseXp * getMinigameLevelXpMultiplier(level) * getCareerStreakMultiplier(streakDays)
  );
}

export function getDailyCareerMinigameCount(
  contract: ActiveCareerContract | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!contract) return 0;
  const todayKey = getCareerLocalDayKey(nowMs);
  if (contract.dailyMinigameDayKey !== todayKey) return 0;
  return Math.max(0, Math.floor(contract.dailyMinigameCount ?? 0));
}

function isValidDayKey(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val);
}

export function getCareerLocalDayKey(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDayKeyToUtcNoon(dayKey: string): number {
  const [yStr, mStr, dStr] = dayKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  return Date.UTC(y, m - 1, d, 12, 0, 0);
}

export function addDaysToCareerDayKey(dayKey: string, deltaDays: number): string {
  const utc = parseDayKeyToUtcNoon(dayKey) + deltaDays * 86_400_000;
  const d = new Date(utc);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function diffCareerDayKeys(fromDayKey: string, toDayKey: string): number {
  const fromUtc = parseDayKeyToUtcNoon(fromDayKey);
  const toUtc = parseDayKeyToUtcNoon(toDayKey);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function formatCareerDayShort(dayKey: string): string {
  if (!isValidDayKey(dayKey)) return dayKey;
  const [, m, d] = dayKey.split('-');
  return `${d}/${m}`;
}

export function getEstablishmentForTrack(trackId: CareerHubId): CityWorkplaceEstablishmentId {
  if (trackId === 'laboratorio_ciencia' || trackId === 'laboratorio_tech') {
    return 'laboratorio';
  }
  return trackId;
}

export function getTrackForEstablishment(
  establishmentId: CityWorkplaceEstablishmentId,
  labPath: LaboratorioPathId = 'ciencia'
): CareerHubId {
  if (establishmentId === 'laboratorio') {
    return labPath === 'tech' ? 'laboratorio_tech' : 'laboratorio_ciencia';
  }
  return establishmentId;
}

export function getTrackPayMultiplier(level: 1 | 2 | 3 | 4 | 5): number {
  return CAREER_TRACK_PAY_MULTIPLIERS[level - 1] ?? 1.0;
}

export function getCareerAttendanceStreak(
  contract: ActiveCareerContract | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!contract) return 0;
  const todayKey = getCareerLocalDayKey(nowMs);
  const attendedSet = new Set(contract.attendedDayKeys);
  const absenceSet = new Set(contract.absenceDayKeys);

  let cursor = attendedSet.has(todayKey)
    ? todayKey
    : addDaysToCareerDayKey(todayKey, -1);

  if (diffCareerDayKeys(contract.hiredDayKey, cursor) < 0) {
    return 0;
  }
  if (!attendedSet.has(cursor) || absenceSet.has(cursor)) {
    return 0;
  }

  let streak = 0;
  while (
    diffCareerDayKeys(contract.hiredDayKey, cursor) >= 0 &&
    attendedSet.has(cursor) &&
    !absenceSet.has(cursor) &&
    streak < 365
  ) {
    streak += 1;
    cursor = addDaysToCareerDayKey(cursor, -1);
  }
  return streak;
}

export function getCareerStreakBonusPct(streakDays: number): number {
  const safe = Math.max(0, Math.floor(Number.isFinite(streakDays) ? streakDays : 0));
  return Math.min(MAX_CAREER_STREAK_BONUS_PCT, safe * CAREER_STREAK_BONUS_PER_DAY_PCT);
}

export function getCareerStreakMultiplier(streakDays: number): number {
  return 1 + getCareerStreakBonusPct(streakDays) / 100;
}

export function getShiftDurationXpBonusPct(shiftHours: number): number {
  if (shiftHours >= 6) return 45;
  if (shiftHours >= 4) return 25;
  if (shiftHours >= 2) return 10;
  return 0;
}

export function getScaledCareerShiftReward(
  baseCoins: number,
  level: 1 | 2 | 3 | 4 | 5,
  streakDays: number = 0
): number {
  return Math.round(baseCoins * getTrackPayMultiplier(level) * getCareerStreakMultiplier(streakDays));
}

export function getScaledCareerShiftXp(
  baseXp: number,
  shiftHours: number,
  streakDays: number = 0
): number {
  const shiftBonusMult = 1 + getShiftDurationXpBonusPct(shiftHours) / 100;
  return Math.round(baseXp * shiftBonusMult * getCareerStreakMultiplier(streakDays));
}

export function recalculateLevelFromTrackXp(
  trackId: CareerHubId,
  xp: number
): 1 | 2 | 3 | 4 | 5 {
  const thresholds = CAREER_TRACK_DEFINITIONS[trackId].xpThresholds;
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  let level: 1 | 2 | 3 | 4 | 5 = 1;
  for (let i = 0; i < thresholds.length; i += 1) {
    if (safeXp >= thresholds[i]) {
      level = (i + 1) as 1 | 2 | 3 | 4 | 5;
    }
  }
  return level;
}

export function getTrackXpProgressSummary(
  trackId: CareerHubId,
  track: CareerTrackState
): {
  level: 1 | 2 | 3 | 4 | 5;
  xp: number;
  minXp: number;
  nextXp: number | null;
  pct: number;
  payMultiplier: number;
} {
  const def = CAREER_TRACK_DEFINITIONS[trackId];
  const thresholds: readonly number[] = def.xpThresholds;
  const level = track.level;
  const xp = Math.max(0, track.xp);
  const minXp = thresholds[level - 1] ?? 0;
  const nextXp: number | null = level < 5 ? (thresholds[level] ?? null) : null;
  if (nextXp === null) {
    return {
      level,
      xp,
      minXp,
      nextXp: null,
      pct: 100,
      payMultiplier: getTrackPayMultiplier(level),
    };
  }
  const span = Math.max(1, nextXp - minXp);
  const rawPct = Math.round(((xp - minXp) / span) * 100);
  return {
    level,
    xp,
    minXp,
    nextXp,
    pct: Math.max(0, Math.min(100, rawPct)),
    payMultiplier: getTrackPayMultiplier(level),
  };
}

export function rollDailyVacancies(dayKey: string): DailyVacanciesState {
  const pool = [...ALL_CAREER_ESTABLISHMENTS];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  // Always at least 2 open establishments, and at least 1 closed ("Sem Vagas no Momento")
  const openCount = Math.random() < 0.6 ? 2 : 3;
  return {
    dayKey,
    openEstablishments: pool.slice(0, openCount),
  };
}

export function createInitialCareerProgress(nowMs: number = Date.now()): CareerProgressState {
  return {
    version: 1,
    tracks: {
      mercado: { level: 1, xp: 0, shiftsCompleted: 0 },
      loja_instrumentos: { level: 1, xp: 0, shiftsCompleted: 0 },
      prefeitura: { level: 1, xp: 0, shiftsCompleted: 0 },
      laboratorio_ciencia: { level: 1, xp: 0, shiftsCompleted: 0 },
      laboratorio_tech: { level: 1, xp: 0, shiftsCompleted: 0 },
    },
    laboratorioPath: 'ciencia',
    instrumentMasteryXp: {
      guitar: 0,
      keyboard: 0,
      drums: 0,
    },
    scienceResearchCount: 0,
    techProjectCount: 0,
    activeEmployment: null,
    dailyVacancies: rollDailyVacancies(getCareerLocalDayKey(nowMs)),
    lastDismissalNotice: null,
  };
}

export function sanitizeCareerProgress(raw: unknown): CareerProgressState {
  const nowMs = Date.now();
  const base = createInitialCareerProgress(nowMs);
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<CareerProgressState>;

  const sanitizeTrack = (id: CareerHubId) => {
    const incoming = obj.tracks?.[id];
    const lvl = incoming?.level;
    return {
      level: (lvl === 1 || lvl === 2 || lvl === 3 || lvl === 4 || lvl === 5 ? lvl : 1) as
        | 1
        | 2
        | 3
        | 4
        | 5,
      xp: typeof incoming?.xp === 'number' && Number.isFinite(incoming.xp) ? Math.max(0, Math.round(incoming.xp)) : 0,
      shiftsCompleted:
        typeof incoming?.shiftsCompleted === 'number' && Number.isFinite(incoming.shiftsCompleted)
          ? Math.max(0, Math.round(incoming.shiftsCompleted))
          : 0,
    };
  };

  const laboratorioPath: LaboratorioPathId = obj.laboratorioPath === 'tech' ? 'tech' : 'ciencia';

  const todayKey = getCareerLocalDayKey(nowMs);
  let dailyVacancies: DailyVacanciesState = base.dailyVacancies!;
  if (
    obj.dailyVacancies &&
    typeof obj.dailyVacancies === 'object' &&
    isValidDayKey(obj.dailyVacancies.dayKey) &&
    Array.isArray(obj.dailyVacancies.openEstablishments)
  ) {
    const uniqueOpen = Array.from(
      new Set(
        obj.dailyVacancies.openEstablishments.filter((id): id is CityWorkplaceEstablishmentId =>
          ALL_CAREER_ESTABLISHMENTS.includes(id)
        )
      )
    );
    if (obj.dailyVacancies.dayKey === todayKey && uniqueOpen.length >= 2) {
      dailyVacancies = {
        dayKey: obj.dailyVacancies.dayKey,
        openEstablishments: uniqueOpen,
      };
    }
  }

  let activeEmployment: ActiveCareerContract | null = null;
  if (obj.activeEmployment && typeof obj.activeEmployment === 'object') {
    const rawEmp = obj.activeEmployment as Partial<ActiveCareerContract>;
    if (rawEmp.trackId && CAREER_TRACK_IDS.includes(rawEmp.trackId)) {
      const establishmentId = getEstablishmentForTrack(rawEmp.trackId);
      const hiredDayKey = isValidDayKey(rawEmp.hiredDayKey) ? rawEmp.hiredDayKey : todayKey;
      const hiredAt =
        typeof rawEmp.hiredAt === 'number' && Number.isFinite(rawEmp.hiredAt)
          ? rawEmp.hiredAt
          : nowMs;
      const attendedDayKeys = Array.isArray(rawEmp.attendedDayKeys)
        ? Array.from(
            new Set(rawEmp.attendedDayKeys.filter((d): d is string => isValidDayKey(d)))
          ).sort()
        : [];
      const absenceDayKeys = Array.isArray(rawEmp.absenceDayKeys)
        ? Array.from(
            new Set(
              rawEmp.absenceDayKeys.filter(
                (d): d is string => isValidDayKey(d) && diffCareerDayKeys(hiredDayKey, d) > 0
              )
            )
          ).sort()
        : [];
      const lastAbsenceCheckDayKey = isValidDayKey(rawEmp.lastAbsenceCheckDayKey)
        ? rawEmp.lastAbsenceCheckDayKey
        : hiredDayKey;
      const dailyMinigameDayKey = isValidDayKey(rawEmp.dailyMinigameDayKey)
        ? rawEmp.dailyMinigameDayKey
        : todayKey;
      const dailyMinigameCount =
        dailyMinigameDayKey === todayKey &&
        typeof rawEmp.dailyMinigameCount === 'number' &&
        Number.isFinite(rawEmp.dailyMinigameCount)
          ? Math.max(0, Math.round(rawEmp.dailyMinigameCount))
          : 0;
      activeEmployment = {
        trackId: rawEmp.trackId,
        establishmentId,
        hiredDayKey,
        hiredAt,
        attendedDayKeys,
        absenceDayKeys,
        lastAbsenceCheckDayKey,
        dailyMinigameDayKey,
        dailyMinigameCount,
      };
    }
  }

  let lastDismissalNotice: CareerDismissalNotice | null = null;
  if (obj.lastDismissalNotice && typeof obj.lastDismissalNotice === 'object') {
    const rawDis = obj.lastDismissalNotice as Partial<CareerDismissalNotice>;
    if (rawDis.trackId && CAREER_TRACK_IDS.includes(rawDis.trackId)) {
      const def = CAREER_TRACK_DEFINITIONS[rawDis.trackId];
      const prevLvl = rawDis.previousLevel;
      const newLvl = rawDis.newLevel;
      lastDismissalNotice = {
        trackId: rawDis.trackId,
        trackLabel: typeof rawDis.trackLabel === 'string' ? rawDis.trackLabel : def.trackLabel,
        emoji: typeof rawDis.emoji === 'string' ? rawDis.emoji : def.emoji,
        previousLevel:
          prevLvl === 1 || prevLvl === 2 || prevLvl === 3 || prevLvl === 4 || prevLvl === 5
            ? prevLvl
            : 1,
        newLevel:
          newLvl === 1 || newLvl === 2 || newLvl === 3 || newLvl === 4 || newLvl === 5
            ? newLvl
            : 1,
        newXp:
          typeof rawDis.newXp === 'number' && Number.isFinite(rawDis.newXp)
            ? Math.max(0, Math.round(rawDis.newXp))
            : 0,
        absencesCount:
          typeof rawDis.absencesCount === 'number' && Number.isFinite(rawDis.absencesCount)
            ? Math.max(1, Math.round(rawDis.absencesCount))
            : 3,
        firedAt:
          typeof rawDis.firedAt === 'number' && Number.isFinite(rawDis.firedAt)
            ? rawDis.firedAt
            : nowMs,
      };
    }
  }

  return {
    version: 1,
    tracks: {
      mercado: sanitizeTrack('mercado'),
      loja_instrumentos: sanitizeTrack('loja_instrumentos'),
      prefeitura: sanitizeTrack('prefeitura'),
      laboratorio_ciencia: sanitizeTrack('laboratorio_ciencia'),
      laboratorio_tech: sanitizeTrack('laboratorio_tech'),
    },
    laboratorioPath,
    instrumentMasteryXp: {
      guitar: Math.max(0, Math.round(obj.instrumentMasteryXp?.guitar ?? 0)),
      keyboard: Math.max(0, Math.round(obj.instrumentMasteryXp?.keyboard ?? 0)),
      drums: Math.max(0, Math.round(obj.instrumentMasteryXp?.drums ?? 0)),
    },
    scienceResearchCount: Math.max(0, Math.round(obj.scienceResearchCount ?? 0)),
    techProjectCount: Math.max(0, Math.round(obj.techProjectCount ?? 0)),
    activeEmployment,
    dailyVacancies,
    lastDismissalNotice,
  };
}

export function loadStoredCareerProgress(): CareerProgressState {
  try {
    const raw = localStorage.getItem(CAREERS_STORAGE_KEY);
    if (!raw) return createInitialCareerProgress();
    return sanitizeCareerProgress(JSON.parse(raw));
  } catch {
    return createInitialCareerProgress();
  }
}

export function persistCareerProgress(state: CareerProgressState): void {
  try {
    localStorage.setItem(CAREERS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export interface CareerEvaluationContext {
  careerProgress: CareerProgressState;
  bookProgress: Record<string, BookProgressEntry>;
  skills: PetSkills;
  hasComputer: boolean;
  hasMiniLab: boolean;
  hasBookshelf: boolean;
  totalWorkShifts: number;
}

export function evaluateCareerTrack(
  trackId: CareerHubId,
  ctx: CareerEvaluationContext
): CareerTrackEvaluation {
  const def = CAREER_TRACK_DEFINITIONS[trackId];
  const state = ctx.careerProgress.tracks[trackId];
  const currentLevel = state.level;
  const nextLevel = currentLevel >= 5 ? null : ((currentLevel + 1) as 2 | 3 | 4 | 5);
  const xpRequiredForNext = nextLevel ? def.xpThresholds[nextLevel - 1] : null;
  const completedBooks = countCompletedBooks(ctx.bookProgress);
  const cookingLevel = getSkillProgress(ctx.skills.culinaria).level;

  const instLevels = [
    getInstrumentMasteryLevel(ctx.careerProgress.instrumentMasteryXp.guitar),
    getInstrumentMasteryLevel(ctx.careerProgress.instrumentMasteryXp.keyboard),
    getInstrumentMasteryLevel(ctx.careerProgress.instrumentMasteryXp.drums),
  ];
  const countInstAtLeast = (target: number) => instLevels.filter((lvl) => lvl >= target).length;

  const requirementsForNext: CareerRequirementCheck[] = [];

  if (nextLevel) {
    if (xpRequiredForNext !== null) {
      requirementsForNext.push({
        id: 'xp',
        label: 'Experiência no cargo',
        currentText: `${state.xp}/${xpRequiredForNext} XP`,
        met: state.xp >= xpRequiredForNext,
      });
    }

    if (currentLevel >= 3) {
      if (trackId === 'loja_instrumentos') {
        if (nextLevel === 4) {
          requirementsForNext.push({
            id: 'inst_4',
            label: '1 instrumento no Nível 3+',
            currentText: `${countInstAtLeast(3)}/1 (Máx Nv.${Math.max(...instLevels)})`,
            met: countInstAtLeast(3) >= 1,
          });
        } else {
          requirementsForNext.push({
            id: 'inst_5',
            label: '2 instrumentos no Nível 4+',
            currentText: `${countInstAtLeast(4)}/2`,
            met: countInstAtLeast(4) >= 2,
          });
        }
      } else if (trackId === 'prefeitura') {
        const neededBooks = nextLevel === 4 ? 2 : 5;
        requirementsForNext.push({
          id: 'shelf',
          label: 'Estante de Livros em casa',
          currentText: ctx.hasBookshelf ? 'Possui' : 'Falta comprar',
          met: ctx.hasBookshelf,
        });
        requirementsForNext.push({
          id: 'books',
          label: `Concluir ${neededBooks} livro(s) na estante`,
          currentText: `${completedBooks}/${neededBooks} concluídos`,
          met: completedBooks >= neededBooks,
        });
      } else if (trackId === 'laboratorio_ciencia') {
        const neededResearch = nextLevel === 4 ? 3 : 7;
        requirementsForNext.push({
          id: 'mini_lab',
          label: 'Mini Laboratório de Pesquisa em casa',
          currentText: ctx.hasMiniLab ? 'Possui' : 'Compre na Loja',
          met: ctx.hasMiniLab,
        });
        requirementsForNext.push({
          id: 'science_research',
          label: `Realizar ${neededResearch} pesquisas científicas`,
          currentText: `${ctx.careerProgress.scienceResearchCount}/${neededResearch}`,
          met: ctx.careerProgress.scienceResearchCount >= neededResearch,
        });
      } else if (trackId === 'laboratorio_tech') {
        const neededProjects = nextLevel === 4 ? 3 : 7;
        requirementsForNext.push({
          id: 'pc',
          label: 'Computador em casa',
          currentText: ctx.hasComputer ? 'Possui' : 'Compre na Loja',
          met: ctx.hasComputer,
        });
        requirementsForNext.push({
          id: 'tech_projects',
          label: `Desenvolver ${neededProjects} app(s) / projeto(s) tech`,
          currentText: `${ctx.careerProgress.techProjectCount}/${neededProjects}`,
          met: ctx.careerProgress.techProjectCount >= neededProjects,
        });
      } else if (trackId === 'mercado') {
        const neededShifts = nextLevel === 4 ? 4 : 8;
        const neededCook = nextLevel === 4 ? 2 : 4;
        requirementsForNext.push({
          id: 'mercado_shifts',
          label: `Turnos no Mercadinho (${neededShifts})`,
          currentText: `${state.shiftsCompleted}/${neededShifts}`,
          met: state.shiftsCompleted >= neededShifts,
        });
        requirementsForNext.push({
          id: 'cooking_skill',
          label: `Habilidade Culinária Nv.${neededCook}+`,
          currentText: `Nv.${cookingLevel}/${neededCook}`,
          met: cookingLevel >= neededCook,
        });
      }
    }
  }

  const canPromote =
    nextLevel !== null &&
    requirementsForNext.length > 0 &&
    requirementsForNext.every((req) => req.met);

  return {
    trackId,
    currentLevel,
    nextLevel,
    currentRoleTitle: def.levelTitles[currentLevel - 1],
    nextRoleTitle: nextLevel ? def.levelTitles[nextLevel - 1] : null,
    xp: state.xp,
    xpRequiredForNext,
    shiftsCompleted: state.shiftsCompleted,
    requirementsForNext,
    canPromote,
  };
}

// ============================================================================
// STAGE 1: SINGLE CONTRACT, DAILY VACANCIES, 50% RESIGNATION & 7-DAY ABSENCES
// ============================================================================

export function ensureDailyVacancies(
  state: CareerProgressState,
  nowMs: number = Date.now()
): CareerProgressState {
  const todayKey = getCareerLocalDayKey(nowMs);
  if (
    state.dailyVacancies?.dayKey === todayKey &&
    state.dailyVacancies.openEstablishments.length >= 2
  ) {
    return state;
  }
  return {
    ...state,
    dailyVacancies: rollDailyVacancies(todayKey),
  };
}

export function isEstablishmentOpenForApplications(
  state: CareerProgressState,
  establishmentId: CityWorkplaceEstablishmentId,
  nowMs: number = Date.now()
): boolean {
  const ensured = ensureDailyVacancies(state, nowMs);
  return Boolean(ensured.dailyVacancies?.openEstablishments.includes(establishmentId));
}

export function applyForCareerTrack(
  state: CareerProgressState,
  trackId: CareerHubId,
  nowMs: number = Date.now()
):
  | {
      ok: true;
      state: CareerProgressState;
      trackId: CareerHubId;
      level: 1 | 2 | 3 | 4 | 5;
      roleTitle: string;
    }
  | {
      ok: false;
      reason: 'already_employed' | 'no_vacancy';
      message: string;
    } {
  const ensured = ensureDailyVacancies(state, nowMs);
  if (ensured.activeEmployment) {
    const activeDef = CAREER_TRACK_DEFINITIONS[ensured.activeEmployment.trackId];
    return {
      ok: false,
      reason: 'already_employed',
      message: `Você já possui contrato ativo em ${activeDef.venueTitle} (${activeDef.trackLabel}). Peça demissão antes de se candidatar a outra vaga.`,
    };
  }

  const establishmentId = getEstablishmentForTrack(trackId);
  if (!isEstablishmentOpenForApplications(ensured, establishmentId, nowMs)) {
    return {
      ok: false,
      reason: 'no_vacancy',
      message: `${ESTABLISHMENT_LABELS[establishmentId]} está sem vagas no momento. Tente outro estabelecimento com Vaga Aberta ou volte amanhã!`,
    };
  }

  const todayKey = getCareerLocalDayKey(nowMs);
  const trackState = ensured.tracks[trackId];
  const def = CAREER_TRACK_DEFINITIONS[trackId];
  const roleTitle = def.levelTitles[trackState.level - 1];

  const nextState: CareerProgressState = {
    ...ensured,
    laboratorioPath:
      trackId === 'laboratorio_tech'
        ? 'tech'
        : trackId === 'laboratorio_ciencia'
          ? 'ciencia'
          : ensured.laboratorioPath,
    activeEmployment: {
      trackId,
      establishmentId,
      hiredDayKey: todayKey,
      hiredAt: nowMs,
      attendedDayKeys: [],
      absenceDayKeys: [],
      lastAbsenceCheckDayKey: todayKey,
      dailyMinigameDayKey: todayKey,
      dailyMinigameCount: 0,
    },
    lastDismissalNotice: null,
  };

  return {
    ok: true,
    state: nextState,
    trackId,
    level: trackState.level,
    roleTitle,
  };
}

export function previewVoluntaryResignation(
  state: CareerProgressState
): {
  trackId: CareerHubId;
  previousXp: number;
  newXp: number;
  xpLost: number;
  previousLevel: 1 | 2 | 3 | 4 | 5;
  newLevel: 1 | 2 | 3 | 4 | 5;
  previousRoleTitle: string;
  newRoleTitle: string;
} | null {
  const contract = state.activeEmployment;
  if (!contract) return null;
  const trackId = contract.trackId;
  const track = state.tracks[trackId];
  const def = CAREER_TRACK_DEFINITIONS[trackId];
  const previousXp = Math.max(0, track.xp);
  const newXp = Math.floor(previousXp * 0.5);
  const xpLost = previousXp - newXp;
  const previousLevel = track.level;
  const recalc = recalculateLevelFromTrackXp(trackId, newXp);
  const newLevel = Math.min(previousLevel, recalc) as 1 | 2 | 3 | 4 | 5;
  return {
    trackId,
    previousXp,
    newXp,
    xpLost,
    previousLevel,
    newLevel,
    previousRoleTitle: def.levelTitles[previousLevel - 1],
    newRoleTitle: def.levelTitles[newLevel - 1],
  };
}

export function resignFromActiveCareer(
  state: CareerProgressState
):
  | {
      ok: true;
      state: CareerProgressState;
      trackId: CareerHubId;
      previousXp: number;
      newXp: number;
      xpLost: number;
      previousLevel: 1 | 2 | 3 | 4 | 5;
      newLevel: 1 | 2 | 3 | 4 | 5;
    }
  | { ok: false; message: string } {
  const preview = previewVoluntaryResignation(state);
  if (!preview) {
    return { ok: false, message: 'Nenhum emprego ativo no momento.' };
  }

  const nextState: CareerProgressState = {
    ...state,
    tracks: {
      ...state.tracks,
      [preview.trackId]: {
        ...state.tracks[preview.trackId],
        xp: preview.newXp,
        level: preview.newLevel,
      },
    },
    activeEmployment: null,
  };

  return {
    ok: true,
    state: nextState,
    trackId: preview.trackId,
    previousXp: preview.previousXp,
    newXp: preview.newXp,
    xpLost: preview.xpLost,
    previousLevel: preview.previousLevel,
    newLevel: preview.newLevel,
  };
}

export function recordCareerAttendance(
  state: CareerProgressState,
  trackId: CareerHubId,
  dayKeys: string[]
): CareerProgressState {
  const contract = state.activeEmployment;
  if (!contract || contract.trackId !== trackId) {
    return state;
  }

  const validIncoming = dayKeys.filter(
    (d) => isValidDayKey(d) && diffCareerDayKeys(contract.hiredDayKey, d) >= 0
  );
  if (validIncoming.length === 0) return state;

  const mergedAttended = Array.from(
    new Set([...contract.attendedDayKeys, ...validIncoming])
  )
    .sort()
    .slice(-90);

  return {
    ...state,
    activeEmployment: {
      ...contract,
      attendedDayKeys: mergedAttended,
    },
  };
}

export function recordCareerMinigameCompletion(
  state: CareerProgressState,
  trackId: CareerHubId,
  nowMs: number = Date.now()
): {
  state: CareerProgressState;
  dailyMinigameCount: number;
  attendanceJustMarked: boolean;
} {
  const contract = state.activeEmployment;
  if (!contract || contract.trackId !== trackId) {
    return { state, dailyMinigameCount: 0, attendanceJustMarked: false };
  }

  const todayKey = getCareerLocalDayKey(nowMs);
  const prevCount = getDailyCareerMinigameCount(contract, nowMs);
  const nextCount = prevCount + 1;
  const wasAttendedToday = contract.attendedDayKeys.includes(todayKey);

  let nextState: CareerProgressState = {
    ...state,
    activeEmployment: {
      ...contract,
      dailyMinigameDayKey: todayKey,
      dailyMinigameCount: nextCount,
    },
  };

  let attendanceJustMarked = false;
  if (nextCount >= DAILY_MINIGAMES_FOR_ATTENDANCE && !wasAttendedToday) {
    nextState = recordCareerAttendance(nextState, trackId, [todayKey]);
    attendanceJustMarked = true;
  }

  return {
    state: nextState,
    dailyMinigameCount: nextCount,
    attendanceJustMarked,
  };
}

export function getRollingSevenDayActiveAbsences(
  contract: ActiveCareerContract,
  nowMs: number = Date.now()
): string[] {
  const todayKey = getCareerLocalDayKey(nowMs);
  return contract.absenceDayKeys.filter((absDay) => {
    if (diffCareerDayKeys(contract.hiredDayKey, absDay) <= 0) return false;
    const age = diffCareerDayKeys(absDay, todayKey);
    return age >= 1 && age <= 6;
  });
}

export function evaluateCareerDailyCycle(
  state: CareerProgressState,
  nowMs: number = Date.now()
): {
  state: CareerProgressState;
  firedNotice: CareerDismissalNotice | null;
  changed: boolean;
} {
  const todayKey = getCareerLocalDayKey(nowMs);
  let nextState = ensureDailyVacancies(state, nowMs);
  let changed = nextState !== state;

  const contract = nextState.activeEmployment;
  if (!contract) {
    return { state: nextState, firedNotice: null, changed };
  }

  const yesterdayKey = addDaysToCareerDayKey(todayKey, -1);
  // First day eligible for absence is the day AFTER hiredDayKey (hiredDayKey is always exempt)
  const firstEligibleDay = addDaysToCareerDayKey(contract.hiredDayKey, 1);
  const nextCheckFromLast = addDaysToCareerDayKey(contract.lastAbsenceCheckDayKey, 1);
  const startCheckKey =
    diffCareerDayKeys(firstEligibleDay, nextCheckFromLast) >= 0
      ? nextCheckFromLast
      : firstEligibleDay;

  let absenceDays = contract.absenceDayKeys.filter(
    (d) => diffCareerDayKeys(contract.hiredDayKey, d) > 0 && diffCareerDayKeys(d, todayKey) > 0
  );
  const attendedSet = new Set(contract.attendedDayKeys);

  let firedNotice: CareerDismissalNotice | null = null;
  let cursor = startCheckKey;

  // Guard cap in case of extreme clock jump (max 30 days scan, deterministic order)
  const gapDays = diffCareerDayKeys(startCheckKey, yesterdayKey);
  if (gapDays > 30) {
    cursor = addDaysToCareerDayKey(yesterdayKey, -30);
  }

  while (diffCareerDayKeys(cursor, yesterdayKey) >= 0) {
    if (!attendedSet.has(cursor) && !absenceDays.includes(cursor)) {
      absenceDays = [...absenceDays, cursor].sort();
    }

    const activeOnCursor = absenceDays.filter((absDay) => {
      const d = diffCareerDayKeys(absDay, cursor);
      return d >= 0 && d <= 6;
    });

    if (activeOnCursor.length >= 3) {
      const trackId = contract.trackId;
      const track = nextState.tracks[trackId];
      const def = CAREER_TRACK_DEFINITIONS[trackId];
      const previousLevel = track.level;
      const newLevel = Math.max(1, previousLevel - 1) as 1 | 2 | 3 | 4 | 5;
      const newXp = def.xpThresholds[newLevel - 1] ?? 0;

      firedNotice = {
        trackId,
        trackLabel: def.trackLabel,
        emoji: def.emoji,
        previousLevel,
        newLevel,
        newXp,
        absencesCount: activeOnCursor.length,
        firedAt: nowMs,
      };

      nextState = {
        ...nextState,
        tracks: {
          ...nextState.tracks,
          [trackId]: {
            ...track,
            level: newLevel,
            xp: newXp,
          },
        },
        activeEmployment: null,
        lastDismissalNotice: firedNotice,
      };
      return { state: nextState, firedNotice, changed: true };
    }

    cursor = addDaysToCareerDayKey(cursor, 1);
  }

  // Expire absences older than the 7-day rolling window
  const prunedAbsences = absenceDays.filter((absDay) => {
    const age = diffCareerDayKeys(absDay, todayKey);
    return age >= 1 && age <= 6;
  });

  const nextLastChecked =
    diffCareerDayKeys(contract.lastAbsenceCheckDayKey, yesterdayKey) > 0
      ? yesterdayKey
      : contract.lastAbsenceCheckDayKey;

  if (
    nextLastChecked !== contract.lastAbsenceCheckDayKey ||
    prunedAbsences.length !== contract.absenceDayKeys.length ||
    prunedAbsences.some((d, idx) => d !== contract.absenceDayKeys[idx])
  ) {
    nextState = {
      ...nextState,
      activeEmployment: {
        ...contract,
        absenceDayKeys: prunedAbsences,
        lastAbsenceCheckDayKey: nextLastChecked,
      },
    };
    changed = true;
  }

  return { state: nextState, firedNotice: null, changed };
}

export function clearCareerDismissalNotice(state: CareerProgressState): CareerProgressState {
  if (!state.lastDismissalNotice) return state;
  return {
    ...state,
    lastDismissalNotice: null,
  };
}

export type CareerDayCalendarStatus =
  | 'hired'
  | 'present'
  | 'absent'
  | 'working_today'
  | 'pending_today'
  | 'before_hire';

export interface CareerCalendarDayEntry {
  dayKey: string;
  shortLabel: string;
  isToday: boolean;
  status: CareerDayCalendarStatus;
}

export function getSevenDayCalendarSummary(
  contract: ActiveCareerContract,
  isCurrentlyWorkingOnTrack: boolean,
  nowMs: number = Date.now()
): {
  days: CareerCalendarDayEntry[];
  activeAbsencesCount: number;
  todayAttended: boolean;
  isHiredToday: boolean;
} {
  const todayKey = getCareerLocalDayKey(nowMs);
  const attendedSet = new Set(contract.attendedDayKeys);
  const absenceSet = new Set(contract.absenceDayKeys);
  const days: CareerCalendarDayEntry[] = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const dayKey = addDaysToCareerDayKey(todayKey, offset);
    const isToday = offset === 0;
    const relToHire = diffCareerDayKeys(contract.hiredDayKey, dayKey);
    let status: CareerDayCalendarStatus;

    if (relToHire < 0) {
      status = 'before_hire';
    } else if (relToHire === 0) {
      status = 'hired';
    } else if (attendedSet.has(dayKey)) {
      status = 'present';
    } else if (isToday) {
      status = isCurrentlyWorkingOnTrack ? 'working_today' : 'pending_today';
    } else if (absenceSet.has(dayKey)) {
      status = 'absent';
    } else {
      status = 'absent';
    }

    days.push({
      dayKey,
      shortLabel: isToday ? 'Hoje' : formatCareerDayShort(dayKey),
      isToday,
      status,
    });
  }

  return {
    days,
    activeAbsencesCount: getRollingSevenDayActiveAbsences(contract, nowMs).length,
    todayAttended: attendedSet.has(todayKey),
    isHiredToday: contract.hiredDayKey === todayKey,
  };
}
