import type {
  ActiveParkOuting,
  CafeteriaAttendantSlot,
  CityHouseholdInfo,
  CityResident,
  CityResidentAppearance,
  CityResidentCohabitationMeta,
  CityResidentHouseholdBond,
  CityResidentInteractionRecord,
  CityResidentParkRoll,
  CityResidentPersonality,
  CityResidentRelationshipAxes,
  CityResidentSocialActionId,
  CityResidentSocialStats,
  CityResidentSocialTone,
  CityResidentWorkSchedule,
  CityResidentsSaveState,
  CityWorkplaceVenueId,
  ComplementaryBondBadge,
  CurtirADoisSceneData,
  FriendshipStageId,
  HostilityStageId,
  HouseTier,
  HouseholdBondType,
  IceCreamMenuItem,
  IceCreamMenuItemId,
  ParkOutingActivityId,
  ParkOutingMode,
  PetResidentAccessory,
  PetResidentCatalogEntry,
  PetResidentEarTrait,
  PetResidentSpecies,
  ResidentGender,
  ResidentLocationStatus,
  ResidentPersonalityArchetype,
  ResidentRole,
  RomanceStageId,
  SocialMilestoneBannerData,
  SocialMilestoneId,
  WeekdayIndex,
  WorkGig,
} from '../types/game';
import { CITY_HOUSES } from '../world/cityData';
import { isCafeteriaEventOpen } from './careers';
import {
  computeDecayedSocialSaturation,
  evaluateCurtirADoisAcceptance,
  evaluateSocialRepetition,
  RESIDENT_SOCIAL_COOLDOWN_MS,
  RESIDENT_SOCIAL_SATURATION_LIMIT,
  hasHappinessBoost,
  type PetSocialReadinessContext,
} from './lifeSystems';

export const TARGET_CITY_RESIDENTS_COUNT = 18;
export const RESIDENT_MIN_AGE = 19;
export const RESIDENT_MAX_AGE = 55;
export const RESIDENT_PARK_WINDOW_MS = 30 * 60 * 1000; // 30 minutos reais fixos (anti-exploit)
export const RESIDENT_PARK_SPAWN_CHANCE = 0.1; // 10% de chance por janela de 30 minutos
export const ICE_CREAM_CART_OPEN_HOUR = 9; // 09:00
export const ICE_CREAM_CART_CLOSE_HOUR = 18; // 18:00 (atende 09:00..17:59)

export function generateResidentAge(deterministicSeed?: string): number {
  const span = RESIDENT_MAX_AGE - RESIDENT_MIN_AGE + 1;
  if (deterministicSeed) {
    let hash = 2166136261;
    for (let i = 0; i < deterministicSeed.length; i++) {
      hash ^= deterministicSeed.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return RESIDENT_MIN_AGE + (Math.abs(hash) % span);
  }
  return RESIDENT_MIN_AGE + Math.floor(Math.random() * span);
}

export function isResidentAgeRevealed(
  resident: Pick<CityResident, 'hasMet' | 'relationship' | 'greetCount' | 'cohabitation'>
): boolean {
  if (!resident.hasMet) return false;
  if (resident.cohabitation?.cohabiting) return true;
  return (
    resident.relationship.friendship >= 20 ||
    resident.relationship.romance >= 10 ||
    resident.relationship.trust >= 12 ||
    resident.greetCount >= 2
  );
}

export function getResidentAgeDisplay(
  resident: Pick<CityResident, 'id' | 'name' | 'age' | 'hasMet' | 'relationship' | 'greetCount' | 'cohabitation'>
): {
  age: number;
  revealed: boolean;
  approx: boolean;
  shortLabel: string;
  detailLabel: string;
} {
  const age =
    typeof resident.age === 'number' && Number.isFinite(resident.age) && resident.age >= 18
      ? Math.round(resident.age)
      : generateResidentAge(`${resident.id}-${resident.name}`);

  if (!resident.hasMet) {
    return {
      age,
      revealed: false,
      approx: false,
      shortLabel: '???',
      detailLabel: 'Idade: ??? (conheça este pet primeiro)',
    };
  }

  if (isResidentAgeRevealed(resident)) {
    return {
      age,
      revealed: true,
      approx: false,
      shortLabel: `${age} anos`,
      detailLabel: `${age} anos`,
    };
  }

  const decade = Math.floor(age / 10) * 10;
  return {
    age,
    revealed: false,
    approx: true,
    shortLabel: `~${decade}+ anos`,
    detailLabel: `Faixa dos ${decade} anos (aproxime o vínculo para saber a idade exata)`,
  };
}

export const WEEKDAY_NAMES_PT: Record<WeekdayIndex, string> = {
  0: 'Domingo',
  1: 'Segunda-feira',
  2: 'Terça-feira',
  3: 'Quarta-feira',
  4: 'Quinta-feira',
  5: 'Sexta-feira',
  6: 'Sábado',
};

export const WEEKDAY_SHORT_PT: Record<WeekdayIndex, string> = {
  0: 'Dom',
  1: 'Seg',
  2: 'Ter',
  3: 'Qua',
  4: 'Qui',
  5: 'Sex',
  6: 'Sáb',
};

export const ICE_CREAM_CART_META = {
  id: 'ice_cream_cart',
  title: 'Carrinho de Sorvetes do Parque',
  openHoursLabel: '09:00 às 18:00 (exceto folga do sorveteiro)',
  requiredFriendshipForWork: 50,
  futureGigReady: {
    gigId: 'park_ice_cream_helper',
    title: 'Ajudante de Sorveteria do Parque',
    availableInFuturePhase: false,
  },
} as const;

export const ICE_CREAM_GIG_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutos reais
export const ICE_CREAM_GIG_COOLDOWN_STORAGE_KEY = 'cantinho_ice_cream_gig_cooldown_v1';

export const ICE_CREAM_WORK_GIGS: WorkGig[] = [
  {
    id: 'ice_cream_2h',
    title: 'Sorveteria: Ajudante de Balcão (2h)',
    shiftHours: 2,
    durationSec: 2 * 3600,
    rewardCoins: 75,
    xpReward: 45,
    energyCost: 15,
    mentalCost: 7,
    healthDelta: 4,
    traitBoost: 'carinhoso',
  },
  {
    id: 'ice_cream_4h',
    title: 'Sorveteria: Meio Período (4h)',
    shiftHours: 4,
    durationSec: 4 * 3600,
    rewardCoins: 160,
    xpReward: 95,
    energyCost: 22,
    mentalCost: 11,
    healthDelta: 2,
    traitBoost: 'carinhoso',
  },
  {
    id: 'ice_cream_6h',
    title: 'Sorveteria: Turno Completo (6h)',
    shiftHours: 6,
    durationSec: 6 * 3600,
    rewardCoins: 245,
    xpReward: 145,
    energyCost: 29,
    mentalCost: 16,
    healthDelta: 0,
    traitBoost: 'trabalhador',
  },
];

export function readIceCreamGigCooldown(nowMs: number = Date.now()): {
  lastPlayedAt: number;
  nextAvailableAt: number;
  remainingMs: number;
} {
  let lastPlayedAt = 0;
  try {
    const raw = localStorage.getItem(ICE_CREAM_GIG_COOLDOWN_STORAGE_KEY);
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed > 0) {
        lastPlayedAt = Math.min(nowMs, parsed);
      }
    }
  } catch {
    // Ignore storage read errors
  }
  const nextAvailableAt = lastPlayedAt > 0 ? lastPlayedAt + ICE_CREAM_GIG_COOLDOWN_MS : 0;
  const remainingMs = nextAvailableAt > nowMs ? nextAvailableAt - nowMs : 0;
  return { lastPlayedAt, nextAvailableAt, remainingMs };
}

export function recordIceCreamGigPlayed(nowMs: number = Date.now()): {
  lastPlayedAt: number;
  nextAvailableAt: number;
  remainingMs: number;
} {
  try {
    localStorage.setItem(ICE_CREAM_GIG_COOLDOWN_STORAGE_KEY, String(nowMs));
  } catch {
    // Ignore storage write errors
  }
  return {
    lastPlayedAt: nowMs,
    nextAvailableAt: nowMs + ICE_CREAM_GIG_COOLDOWN_MS,
    remainingMs: ICE_CREAM_GIG_COOLDOWN_MS,
  };
}

export function resetIceCreamGigCooldown(): void {
  try {
    localStorage.removeItem(ICE_CREAM_GIG_COOLDOWN_STORAGE_KEY);
  } catch {
    // Ignore storage delete errors
  }
}

export function formatIceCreamGigCooldown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  if (m > 0) {
    return `${m}m ${s.toString().padStart(2, '0')}s`;
  }
  return `${s}s`;
}

export function canWorkWithIceCreamVendor(resident: CityResident): {
  unlocked: boolean;
  friendship: number;
  requiredFriendship: number;
  reason?: string;
} {
  const requiredFriendship = ICE_CREAM_CART_META.requiredFriendshipForWork;
  const friendship = resident.relationship.friendship;
  if (resident.role !== 'sorveteiro') {
    return {
      unlocked: false,
      friendship,
      requiredFriendship,
      reason: 'Apenas o(a) Sorveteiro(a) oferece trabalho na sorveteria.',
    };
  }
  if (!resident.hasMet) {
    return {
      unlocked: false,
      friendship,
      requiredFriendship,
      reason: 'Você ainda não conheceu este pet.',
    };
  }
  if (friendship < requiredFriendship) {
    return {
      unlocked: false,
      friendship,
      requiredFriendship,
      reason: `Alcance o nível Amigo (Amizade ≥ ${requiredFriendship}) com ${resident.name} para liberar bicos e turnos na sorveteria.`,
    };
  }
  return {
    unlocked: true,
    friendship,
    requiredFriendship,
  };
}

export const ICE_CREAM_MENU: IceCreamMenuItem[] = [
  {
    id: 'popsicle_fruit',
    name: 'Picolé de Frutas',
    emoji: '🍧',
    price: 9,
    hungerGain: 12,
    mentalGain: 14,
    happinessGain: 5,
    inspirationGain: 4,
    affinityGain: 1.5,
    description: 'Refrescante e levinho para passeios ensolarados no parque.',
  },
  {
    id: 'cone_vanilla',
    name: 'Casquinha Cremosa',
    emoji: '🍦',
    price: 14,
    hungerGain: 18,
    mentalGain: 18,
    happinessGain: 7,
    inspirationGain: 6,
    affinityGain: 2,
    description: 'Casquinha crocante com sorvete artesanal de baunilha e morango.',
  },
  {
    id: 'double_scoop',
    name: 'Sorvete Duplo',
    emoji: '🍨',
    price: 20,
    hungerGain: 24,
    mentalGain: 24,
    happinessGain: 10,
    inspirationGain: 8,
    affinityGain: 2.5,
    description: 'Duas bolas generosas com cobertura de chocolate e castanhas.',
  },
  {
    id: 'park_sundae',
    name: 'Sundae Especial do Parque',
    emoji: '🧁',
    price: 28,
    hungerGain: 30,
    mentalGain: 30,
    happinessGain: 14,
    inspirationGain: 12,
    affinityGain: 3.5,
    description: 'Taça caprichada do sorveteiro com frutas frescas e calda especial.',
  },
];

export const ICE_CREAM_CATALOG: Record<IceCreamMenuItemId, IceCreamMenuItem> =
  ICE_CREAM_MENU.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<IceCreamMenuItemId, IceCreamMenuItem>
  );

// ============================================================================
// CATÁLOGO DE 50 VARIAÇÕES DE ANIMAIS & SERES PETS (ZERO HUMANOS)
// ============================================================================

export const PET_SPECIES_LABELS: Record<PetResidentSpecies, string> = {
  dog_floppy: 'Cãozinho Orelha Caída',
  dog_perky: 'Cãozinho Orelha em Pé',
  cat: 'Gatinho',
  rabbit: 'Coelhinho',
  fox: 'Raposinha',
  bear: 'Ursinho',
  panda: 'Pandinha',
  hamster: 'Hamster',
  raccoon: 'Guaxinim',
  capybara: 'Capivara',
  owl: 'Corujinha',
  duck_bird: 'Passarinho',
  turtle: 'Tartaruguita',
  axolotl: 'Axolote',
  mini_dragon: 'Mini Dragão',
  magic_creature: 'Ser Mágico',
};

const VALID_PET_SPECIES = new Set<PetResidentSpecies>(
  Object.keys(PET_SPECIES_LABELS) as PetResidentSpecies[]
);
const VALID_EAR_TRAITS = new Set<PetResidentEarTrait>([
  'default',
  'spotted',
  'striped',
  'tufted',
  'starry',
  'fluffy',
]);
const VALID_ACCESSORIES = new Set<PetResidentAccessory>([
  'none',
  'apron',
  'glasses',
  'bow',
  'cap',
  'scarf',
  'ribbon',
]);

export const PET_RESIDENT_CATALOG: PetResidentCatalogEntry[] = [
  // 1..5 Cães Orelha Caída
  { id: 'pet_01', name: 'Biscoito', gender: 'masculino', species: 'dog_floppy', speciesLabel: 'Cãozinho Caramelo', primaryColor: '#D99B52', secondaryColor: '#FDE6C4', accentColor: '#92400E', eyeColor: '#1E140E', earTrait: 'default', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_02', name: 'Paçoca', gender: 'masculino', species: 'dog_floppy', speciesLabel: 'Beagle Pintado', primaryColor: '#F5EFE6', secondaryColor: '#B45309', accentColor: '#78350F', eyeColor: '#291D16', earTrait: 'spotted', accessory: 'cap', apronColor: '#E0F2FE' },
  { id: 'pet_03', name: 'Cacau', gender: 'feminino', species: 'dog_floppy', speciesLabel: 'Poodle Chocolate', primaryColor: '#8D5524', secondaryColor: '#EAD2B5', accentColor: '#F472B6', eyeColor: '#1E140E', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_04', name: 'Toby', gender: 'masculino', species: 'dog_floppy', speciesLabel: 'Spaniel Dourado', primaryColor: '#EAB308', secondaryColor: '#FEF9C3', accentColor: '#CA8A04', eyeColor: '#241911', earTrait: 'fluffy', accessory: 'glasses', apronColor: '#FEF3C7' },

  // 5..8 Cães Orelha em Pé
  { id: 'pet_05', name: 'Zeca', gender: 'masculino', species: 'dog_perky', speciesLabel: 'Shiba Alegre', primaryColor: '#EA8C3A', secondaryColor: '#FFF7ED', accentColor: '#DC2626', eyeColor: '#1E140E', earTrait: 'default', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_06', name: 'Apollo', gender: 'masculino', species: 'dog_perky', speciesLabel: 'Husky Polar', primaryColor: '#94A3B8', secondaryColor: '#F8FAFC', accentColor: '#38BDF8', eyeColor: '#0284C7', earTrait: 'striped', accessory: 'none', apronColor: '#FEF3C7' },
  { id: 'pet_07', name: 'Amora', gender: 'feminino', species: 'dog_perky', speciesLabel: 'Corgi Fofa', primaryColor: '#F59E0B', secondaryColor: '#FFFBEB', accentColor: '#EC4899', eyeColor: '#1E140E', earTrait: 'default', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_08', name: 'Rexy', gender: 'masculino', species: 'dog_perky', speciesLabel: 'Pastor Dourado', primaryColor: '#C28246', secondaryColor: '#F5DEC0', accentColor: '#475569', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'cap', apronColor: '#E0F2FE' },

  // 9..13 Gatos
  { id: 'pet_09', name: 'Mingau', gender: 'masculino', species: 'cat', speciesLabel: 'Gatinho Listrado', primaryColor: '#CBD5E1', secondaryColor: '#F8FAFC', accentColor: '#64748B', eyeColor: '#047857', earTrait: 'striped', accessory: 'glasses', apronColor: '#FEF3C7' },
  { id: 'pet_10', name: 'Laranja', gender: 'masculino', species: 'cat', speciesLabel: 'Gatinho Tigrado', primaryColor: '#FB923C', secondaryColor: '#FFEDD5', accentColor: '#C2410C', eyeColor: '#1E140E', earTrait: 'striped', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_11', name: 'Mia', gender: 'feminino', species: 'cat', speciesLabel: 'Gatinha Siamês', primaryColor: '#F5E6D3', secondaryColor: '#785A46', accentColor: '#F472B6', eyeColor: '#0369A1', earTrait: 'default', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_12', name: 'Fumaça', gender: 'masculino', species: 'cat', speciesLabel: 'Gatinho Cinza', primaryColor: '#64748B', secondaryColor: '#E2E8F0', accentColor: '#FBBF24', eyeColor: '#D97706', earTrait: 'tufted', accessory: 'apron', apronColor: '#FEF3C7' },
  { id: 'pet_13', name: 'Mel', gender: 'feminino', species: 'cat', speciesLabel: 'Gatinha Tricolor', primaryColor: '#FEF3C7', secondaryColor: '#F59E0B', accentColor: '#334155', eyeColor: '#15803D', earTrait: 'spotted', accessory: 'ribbon', apronColor: '#FCE7F3' },

  // 14..17 Coelhos
  { id: 'pet_14', name: 'Algodão', gender: 'masculino', species: 'rabbit', speciesLabel: 'Coelhinho Branco', primaryColor: '#F8FAFC', secondaryColor: '#FDE8EF', accentColor: '#F472B6', eyeColor: '#BE185D', earTrait: 'fluffy', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_15', name: 'Cenourinha', gender: 'feminino', species: 'rabbit', speciesLabel: 'Coelhinha Canela', primaryColor: '#D49A6A', secondaryColor: '#FFF5EB', accentColor: '#FB923C', eyeColor: '#1E140E', earTrait: 'default', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_16', name: 'Pompão', gender: 'masculino', species: 'rabbit', speciesLabel: 'Coelhinho Cinza', primaryColor: '#9CA3AF', secondaryColor: '#F3F4F6', accentColor: '#60A5FA', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'glasses', apronColor: '#FEF3C7' },
  { id: 'pet_17', name: 'Jujuba', gender: 'feminino', species: 'rabbit', speciesLabel: 'Coelhinha Lavanda', primaryColor: '#DDD6FE', secondaryColor: '#F5F3FF', accentColor: '#A855F7', eyeColor: '#4C1D95', earTrait: 'fluffy', accessory: 'ribbon', apronColor: '#FCE7F3' },

  // 18..20 Raposas
  { id: 'pet_18', name: 'Foxy', gender: 'masculino', species: 'fox', speciesLabel: 'Raposinha Ruiva', primaryColor: '#EA580C', secondaryColor: '#FFF7ED', accentColor: '#292524', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_19', name: 'Rubi', gender: 'feminino', species: 'fox', speciesLabel: 'Raposinha Ártica', primaryColor: '#E2E8F0', secondaryColor: '#FFFFFF', accentColor: '#FB7185', eyeColor: '#0F172A', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_20', name: 'Canela', gender: 'masculino', species: 'fox', speciesLabel: 'Raposinha Dourada', primaryColor: '#D97706', secondaryColor: '#FEF3C7', accentColor: '#451A03', eyeColor: '#1E140E', earTrait: 'default', accessory: 'cap', apronColor: '#E0F2FE' },

  // 21..23 Ursos
  { id: 'pet_21', name: 'Barnabé', gender: 'masculino', species: 'bear', speciesLabel: 'Ursinho Pardo', primaryColor: '#9A6338', secondaryColor: '#E6C29F', accentColor: '#B45309', eyeColor: '#1E140E', earTrait: 'default', accessory: 'apron', apronColor: '#FEF3C7' },
  { id: 'pet_22', name: 'Pudim', gender: 'masculino', species: 'bear', speciesLabel: 'Ursinho Mel', primaryColor: '#E5A95C', secondaryColor: '#FEF3C7', accentColor: '#059669', eyeColor: '#1E140E', earTrait: 'fluffy', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_23', name: 'Nina', gender: 'feminino', species: 'bear', speciesLabel: 'Ursinha Polar', primaryColor: '#F1F5F9', secondaryColor: '#FFFFFF', accentColor: '#F43F5E', eyeColor: '#1E293B', earTrait: 'default', accessory: 'ribbon', apronColor: '#FCE7F3' },

  // 24..26 Pandas
  { id: 'pet_24', name: 'Bambu', gender: 'masculino', species: 'panda', speciesLabel: 'Pandinha Clássico', primaryColor: '#F8FAFC', secondaryColor: '#1E293B', accentColor: '#22C55E', eyeColor: '#0F172A', earTrait: 'spotted', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_25', name: 'Mochi', gender: 'feminino', species: 'panda', speciesLabel: 'Pandinha Doce', primaryColor: '#FFFDF9', secondaryColor: '#334155', accentColor: '#EC4899', eyeColor: '#1E140E', earTrait: 'spotted', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_26', name: 'Kiko', gender: 'masculino', species: 'panda', speciesLabel: 'Panda Vermelho', primaryColor: '#C2410C', secondaryColor: '#7C2D12', accentColor: '#FED7AA', eyeColor: '#1E140E', earTrait: 'striped', accessory: 'glasses', apronColor: '#E0F2FE' },

  // 27..29 Hamsters
  { id: 'pet_27', name: 'Amendoim', gender: 'masculino', species: 'hamster', speciesLabel: 'Hamster Dourado', primaryColor: '#FBBF24', secondaryColor: '#FFFBEB', accentColor: '#EA580C', eyeColor: '#1E140E', earTrait: 'fluffy', accessory: 'cap', apronColor: '#FEF3C7' },
  { id: 'pet_28', name: 'Pipoca', gender: 'feminino', species: 'hamster', speciesLabel: 'Hamster Creme', primaryColor: '#FDE68A', secondaryColor: '#FFFFFF', accentColor: '#F472B6', eyeColor: '#1E140E', earTrait: 'spotted', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_29', name: 'Bolinha', gender: 'masculino', species: 'hamster', speciesLabel: 'Hamster Cinza', primaryColor: '#94A3B8', secondaryColor: '#F1F5F9', accentColor: '#2563EB', eyeColor: '#0F172A', earTrait: 'default', accessory: 'glasses', apronColor: '#E0F2FE' },

  // 30..32 Guaxinins
  { id: 'pet_30', name: 'Bandido', gender: 'masculino', species: 'raccoon', speciesLabel: 'Guaxinim Travesso', primaryColor: '#94A3B8', secondaryColor: '#E2E8F0', accentColor: '#1E293B', eyeColor: '#0F172A', earTrait: 'striped', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_31', name: 'Risca', gender: 'feminino', species: 'raccoon', speciesLabel: 'Guaxinim Prata', primaryColor: '#CBD5E1', secondaryColor: '#F8FAFC', accentColor: '#334155', eyeColor: '#1E140E', earTrait: 'striped', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_32', name: 'Teco', gender: 'masculino', species: 'raccoon', speciesLabel: 'Guaxinim Marrom', primaryColor: '#A88B73', secondaryColor: '#F5EBE0', accentColor: '#3E2723', eyeColor: '#1E140E', earTrait: 'striped', accessory: 'cap', apronColor: '#E0F2FE' },

  // 33..35 Capivaras
  { id: 'pet_33', name: 'Capi', gender: 'masculino', species: 'capybara', speciesLabel: 'Capivara Zen', primaryColor: '#A67B5B', secondaryColor: '#D9B99B', accentColor: '#654321', eyeColor: '#1E140E', earTrait: 'default', accessory: 'glasses', apronColor: '#FEF3C7' },
  { id: 'pet_34', name: 'Tangerina', gender: 'feminino', species: 'capybara', speciesLabel: 'Capivara Laranja', primaryColor: '#B8835B', secondaryColor: '#F0D5B8', accentColor: '#F97316', eyeColor: '#1E140E', earTrait: 'default', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_35', name: 'Bento', gender: 'masculino', species: 'capybara', speciesLabel: 'Capivara Cacau', primaryColor: '#8B5E3C', secondaryColor: '#D2B48C', accentColor: '#10B981', eyeColor: '#1E140E', earTrait: 'fluffy', accessory: 'scarf', apronColor: '#E0F2FE' },

  // 36..38 Corujinhas
  { id: 'pet_36', name: 'Sabino', gender: 'masculino', species: 'owl', speciesLabel: 'Corujinha Sábia', primaryColor: '#8D6E63', secondaryColor: '#EFEBE9', accentColor: '#F59E0B', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'glasses', apronColor: '#FEF3C7' },
  { id: 'pet_37', name: 'Aurora', gender: 'feminino', species: 'owl', speciesLabel: 'Corujinha das Neves', primaryColor: '#E2E8F0', secondaryColor: '#FFFFFF', accentColor: '#F472B6', eyeColor: '#0369A1', earTrait: 'tufted', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_38', name: 'Noctis', gender: 'masculino', species: 'owl', speciesLabel: 'Corujinha Noturna', primaryColor: '#6366F1', secondaryColor: '#E0E7FF', accentColor: '#FBBF24', eyeColor: '#1E1B4B', earTrait: 'starry', accessory: 'none', apronColor: '#E0F2FE' },

  // 39..41 Passarinhos / Patinhos
  { id: 'pet_39', name: 'Piu', gender: 'masculino', species: 'duck_bird', speciesLabel: 'Patinho Sol', primaryColor: '#FACC15', secondaryColor: '#FEF9C3', accentColor: '#F97316', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'cap', apronColor: '#FEF3C7' },
  { id: 'pet_40', name: 'Celeste', gender: 'feminino', species: 'duck_bird', speciesLabel: 'Passarinha Azul', primaryColor: '#60A5FA', secondaryColor: '#EFF6FF', accentColor: '#F59E0B', eyeColor: '#0F172A', earTrait: 'tufted', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_41', name: 'Kiwi', gender: 'masculino', species: 'duck_bird', speciesLabel: 'Periquito Verde', primaryColor: '#4ADE80', secondaryColor: '#DCFCE7', accentColor: '#FBBF24', eyeColor: '#1E140E', earTrait: 'default', accessory: 'scarf', apronColor: '#E0F2FE' },

  // 42..44 Tartaruguitas
  { id: 'pet_42', name: 'Casquinho', gender: 'masculino', species: 'turtle', speciesLabel: 'Tartaruguita Verde', primaryColor: '#4ADE80', secondaryColor: '#86EFAC', accentColor: '#15803D', eyeColor: '#1E140E', earTrait: 'spotted', accessory: 'glasses', apronColor: '#FEF3C7' },
  { id: 'pet_43', name: 'Coral', gender: 'feminino', species: 'turtle', speciesLabel: 'Tartaruguita Marinha', primaryColor: '#2DD4BF', secondaryColor: '#CCFBF1', accentColor: '#0F766E', eyeColor: '#0F172A', earTrait: 'starry', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_44', name: 'Musgo', gender: 'masculino', species: 'turtle', speciesLabel: 'Tartaruguita Oliva', primaryColor: '#84CC16', secondaryColor: '#ECFCCB', accentColor: '#4D7C0F', eyeColor: '#1E140E', earTrait: 'default', accessory: 'apron', apronColor: '#E0F2FE' },

  // 45..46 Axolotes
  { id: 'pet_45', name: 'Lótus', gender: 'feminino', species: 'axolotl', speciesLabel: 'Axolote Rosa', primaryColor: '#F9A8D4', secondaryColor: '#FCE7F3', accentColor: '#DB2777', eyeColor: '#1E140E', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_46', name: 'Gota', gender: 'masculino', species: 'axolotl', speciesLabel: 'Axolote Celeste', primaryColor: '#7DD3FC', secondaryColor: '#E0F2FE', accentColor: '#0284C7', eyeColor: '#0F172A', earTrait: 'fluffy', accessory: 'scarf', apronColor: '#FEF3C7' },

  // 47..48 Mini Dragões
  { id: 'pet_47', name: 'Faísca', gender: 'masculino', species: 'mini_dragon', speciesLabel: 'Mini Dragão Rubro', primaryColor: '#F87171', secondaryColor: '#FEE2E2', accentColor: '#F59E0B', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_48', name: 'Esmeralda', gender: 'feminino', species: 'mini_dragon', speciesLabel: 'Mini Dragão Jade', primaryColor: '#34D399', secondaryColor: '#D1FAE5', accentColor: '#FBBF24', eyeColor: '#064E3B', earTrait: 'starry', accessory: 'ribbon', apronColor: '#FCE7F3' },

  // 49..50 Seres Pets Mágicos
  { id: 'pet_49', name: 'Cometa', gender: 'masculino', species: 'magic_creature', speciesLabel: 'Criaturinha Estelar', primaryColor: '#A78BFA', secondaryColor: '#EDE9FE', accentColor: '#FDE047', eyeColor: '#1E1B4B', earTrait: 'starry', accessory: 'none', apronColor: '#E0F2FE' },
  { id: 'pet_50', name: 'Estrela', gender: 'feminino', species: 'magic_creature', speciesLabel: 'Fadinha Floral', primaryColor: '#F472B6', secondaryColor: '#FDF2F8', accentColor: '#FDE047', eyeColor: '#4C1D95', earTrait: 'starry', accessory: 'bow', apronColor: '#FCE7F3' },

  // 51..54 Cães Orelha Caída (Variações Extras)
  { id: 'pet_51', name: 'Churros', gender: 'masculino', species: 'dog_floppy', speciesLabel: 'Dachshund Canela', primaryColor: '#B45309', secondaryColor: '#FDE68A', accentColor: '#78350F', eyeColor: '#1E140E', earTrait: 'default', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_52', name: 'Bela', gender: 'feminino', species: 'dog_floppy', speciesLabel: 'Poodle Algodão', primaryColor: '#FCE7F3', secondaryColor: '#FFFDF9', accentColor: '#EC4899', eyeColor: '#3B0764', earTrait: 'fluffy', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_53', name: 'Pingo', gender: 'masculino', species: 'dog_floppy', speciesLabel: 'Dálmata Pontilhado', primaryColor: '#F8FAFC', secondaryColor: '#E2E8F0', accentColor: '#1E293B', eyeColor: '#0F172A', earTrait: 'spotted', accessory: 'cap', apronColor: '#E0F2FE' },
  { id: 'pet_54', name: 'Amêndoa', gender: 'feminino', species: 'dog_floppy', speciesLabel: 'Cocker Avelã', primaryColor: '#C28246', secondaryColor: '#FFF7ED', accentColor: '#9A3412', eyeColor: '#291D16', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FEF3C7' },

  // 55..57 Cães Orelha em Pé (Variações Extras)
  { id: 'pet_55', name: 'Koda', gender: 'masculino', species: 'dog_perky', speciesLabel: 'Akita Neve', primaryColor: '#F1F5F9', secondaryColor: '#FFFFFF', accentColor: '#D97706', eyeColor: '#1E140E', earTrait: 'fluffy', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_56', name: 'Luna', gender: 'feminino', species: 'dog_perky', speciesLabel: 'Border Menta', primaryColor: '#334155', secondaryColor: '#F8FAFC', accentColor: '#10B981', eyeColor: '#047857', earTrait: 'spotted', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_57', name: 'Trovão', gender: 'masculino', species: 'dog_perky', speciesLabel: 'Terrier Carvão', primaryColor: '#475569', secondaryColor: '#CBD5E1', accentColor: '#F59E0B', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'glasses', apronColor: '#FEF3C7' },

  // 58..61 Gatos (Variações Extras)
  { id: 'pet_58', name: 'Nori', gender: 'masculino', species: 'cat', speciesLabel: 'Gatinho Pantera', primaryColor: '#1E293B', secondaryColor: '#475569', accentColor: '#FACC15', eyeColor: '#EAB308', earTrait: 'default', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_59', name: 'Pérola', gender: 'feminino', species: 'cat', speciesLabel: 'Gatinha Nuvem', primaryColor: '#FFFFFF', secondaryColor: '#F1F5F9', accentColor: '#38BDF8', eyeColor: '#0284C7', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_60', name: 'Sushi', gender: 'masculino', species: 'cat', speciesLabel: 'Gatinho Salmão', primaryColor: '#FDA4AF', secondaryColor: '#FFF1F2', accentColor: '#E11D48', eyeColor: '#1E140E', earTrait: 'striped', accessory: 'cap', apronColor: '#E0F2FE' },
  { id: 'pet_61', name: 'Ameixa', gender: 'feminino', species: 'cat', speciesLabel: 'Gatinha Lilás', primaryColor: '#C4B5FD', secondaryColor: '#F5F3FF', accentColor: '#7C3AED', eyeColor: '#4C1D95', earTrait: 'starry', accessory: 'glasses', apronColor: '#FCE7F3' },

  // 62..64 Coelhos (Variações Extras)
  { id: 'pet_62', name: 'Hortelã', gender: 'feminino', species: 'rabbit', speciesLabel: 'Coelhinha Menta', primaryColor: '#A7F3D0', secondaryColor: '#ECFDF5', accentColor: '#059669', eyeColor: '#064E3B', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_63', name: 'Café', gender: 'masculino', species: 'rabbit', speciesLabel: 'Coelhinho Expresso', primaryColor: '#6F4E37', secondaryColor: '#EADBC8', accentColor: '#D97706', eyeColor: '#1E140E', earTrait: 'spotted', accessory: 'apron', apronColor: '#FEF3C7' },
  { id: 'pet_64', name: 'Pêssego', gender: 'feminino', species: 'rabbit', speciesLabel: 'Coelhinha Pêssego', primaryColor: '#FED7AA', secondaryColor: '#FFF7ED', accentColor: '#EA580C', eyeColor: '#431407', earTrait: 'default', accessory: 'ribbon', apronColor: '#FCE7F3' },

  // 65..67 Raposas (Variações Extras)
  { id: 'pet_65', name: 'Cinder', gender: 'masculino', species: 'fox', speciesLabel: 'Raposinha Cinza', primaryColor: '#64748B', secondaryColor: '#F1F5F9', accentColor: '#0EA5E9', eyeColor: '#0369A1', earTrait: 'tufted', accessory: 'glasses', apronColor: '#E0F2FE' },
  { id: 'pet_66', name: 'Sakura', gender: 'feminino', species: 'fox', speciesLabel: 'Raposinha Sakura', primaryColor: '#FBCFE8', secondaryColor: '#FFF1F2', accentColor: '#DB2777', eyeColor: '#831843', earTrait: 'fluffy', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_67', name: 'Âmbar', gender: 'masculino', species: 'fox', speciesLabel: 'Raposinha Cobre', primaryColor: '#B45309', secondaryColor: '#FEF3C7', accentColor: '#1E293B', eyeColor: '#1E140E', earTrait: 'striped', accessory: 'scarf', apronColor: '#FEF3C7' },

  // 68..70 Ursos (Variações Extras)
  { id: 'pet_68', name: 'Mirtilo', gender: 'masculino', species: 'bear', speciesLabel: 'Ursinho Mirtilo', primaryColor: '#60A5FA', secondaryColor: '#EFF6FF', accentColor: '#1D4ED8', eyeColor: '#1E293B', earTrait: 'fluffy', accessory: 'cap', apronColor: '#E0F2FE' },
  { id: 'pet_69', name: 'Brigadeiro', gender: 'masculino', species: 'bear', speciesLabel: 'Ursinho Cacau', primaryColor: '#5C3A21', secondaryColor: '#D6B89C', accentColor: '#F59E0B', eyeColor: '#1E140E', earTrait: 'default', accessory: 'glasses', apronColor: '#FEF3C7' },
  { id: 'pet_70', name: 'Baunilha', gender: 'feminino', species: 'bear', speciesLabel: 'Ursinha Baunilha', primaryColor: '#FEF3C7', secondaryColor: '#FFFBEB', accentColor: '#F472B6', eyeColor: '#451A03', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FCE7F3' },

  // 71..73 Pandas (Variações Extras)
  { id: 'pet_71', name: 'Matcha', gender: 'feminino', species: 'panda', speciesLabel: 'Pandinha Matcha', primaryColor: '#DCFCE7', secondaryColor: '#166534', accentColor: '#84CC16', eyeColor: '#14532D', earTrait: 'spotted', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_72', name: 'Tinta', gender: 'masculino', species: 'panda', speciesLabel: 'Pandinha Índigo', primaryColor: '#E0E7FF', secondaryColor: '#312E81', accentColor: '#6366F1', eyeColor: '#1E1B4B', earTrait: 'spotted', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_73', name: 'Framboesa', gender: 'feminino', species: 'panda', speciesLabel: 'Pandinha Rosa', primaryColor: '#FFF1F2', secondaryColor: '#9F1239', accentColor: '#FB7185', eyeColor: '#4C0519', earTrait: 'fluffy', accessory: 'bow', apronColor: '#FCE7F3' },

  // 74..76 Hamsters (Variações Extras)
  { id: 'pet_74', name: 'Avelã', gender: 'feminino', species: 'hamster', speciesLabel: 'Hamster Avelã', primaryColor: '#C28246', secondaryColor: '#FEF3C7', accentColor: '#78350F', eyeColor: '#1E140E', earTrait: 'default', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_75', name: 'Floquinho', gender: 'masculino', species: 'hamster', speciesLabel: 'Hamster Neve', primaryColor: '#F8FAFC', secondaryColor: '#FFFFFF', accentColor: '#38BDF8', eyeColor: '#0F172A', earTrait: 'fluffy', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_76', name: 'Caramelo', gender: 'masculino', species: 'hamster', speciesLabel: 'Hamster Mel', primaryColor: '#D97706', secondaryColor: '#FFEDD5', accentColor: '#16A34A', eyeColor: '#1E140E', earTrait: 'spotted', accessory: 'apron', apronColor: '#FEF3C7' },

  // 77..79 Guaxinins (Variações Extras)
  { id: 'pet_77', name: 'Sombra', gender: 'masculino', species: 'raccoon', speciesLabel: 'Guaxinim Noturno', primaryColor: '#475569', secondaryColor: '#CBD5E1', accentColor: '#0F172A', eyeColor: '#F59E0B', earTrait: 'striped', accessory: 'glasses', apronColor: '#E0F2FE' },
  { id: 'pet_78', name: 'Tiramisu', gender: 'feminino', species: 'raccoon', speciesLabel: 'Guaxinim Creme', primaryColor: '#D6B89C', secondaryColor: '#FAF5EE', accentColor: '#5C3A21', eyeColor: '#1E140E', earTrait: 'striped', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_79', name: 'Ciano', gender: 'masculino', species: 'raccoon', speciesLabel: 'Guaxinim Turquesa', primaryColor: '#67E8F9', secondaryColor: '#ECFEFF', accentColor: '#0E7490', eyeColor: '#164E63', earTrait: 'tufted', accessory: 'cap', apronColor: '#FEF3C7' },

  // 80..82 Capivaras (Variações Extras)
  { id: 'pet_80', name: 'Yuzu', gender: 'feminino', species: 'capybara', speciesLabel: 'Capivara Dourada', primaryColor: '#D9A05B', secondaryColor: '#FEF3C7', accentColor: '#FACC15', eyeColor: '#1E140E', earTrait: 'default', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_81', name: 'Mate', gender: 'masculino', species: 'capybara', speciesLabel: 'Capivara Mate', primaryColor: '#8B6F47', secondaryColor: '#E6D5B8', accentColor: '#15803D', eyeColor: '#1E140E', earTrait: 'fluffy', accessory: 'cap', apronColor: '#FEF3C7' },
  { id: 'pet_82', name: 'Doce', gender: 'feminino', species: 'capybara', speciesLabel: 'Capivara Morango', primaryColor: '#C48F78', secondaryColor: '#FDE8E8', accentColor: '#EC4899', eyeColor: '#291D16', earTrait: 'default', accessory: 'bow', apronColor: '#FCE7F3' },

  // 83..86 Corujinhas (Variações Extras)
  { id: 'pet_83', name: 'Coruja', gender: 'feminino', species: 'owl', speciesLabel: 'Corujinha Dourada', primaryColor: '#D97706', secondaryColor: '#FEF3C7', accentColor: '#92400E', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'glasses', apronColor: '#FEF3C7' },
  { id: 'pet_84', name: 'Safira', gender: 'feminino', species: 'owl', speciesLabel: 'Corujinha Safira', primaryColor: '#38BDF8', secondaryColor: '#E0F2FE', accentColor: '#0369A1', eyeColor: '#0C4A6E', earTrait: 'starry', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_85', name: 'Sálvia', gender: 'masculino', species: 'owl', speciesLabel: 'Corujinha Sálvia', primaryColor: '#6EE7B7', secondaryColor: '#ECFDF5', accentColor: '#047857', eyeColor: '#064E3B', earTrait: 'tufted', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_86', name: 'Vésper', gender: 'masculino', species: 'owl', speciesLabel: 'Corujinha Violeta', primaryColor: '#8B5CF6', secondaryColor: '#EDE9FE', accentColor: '#FDE047', eyeColor: '#2E1065', earTrait: 'starry', accessory: 'glasses', apronColor: '#FEF3C7' },

  // 87..90 Passarinhos / Patinhos (Variações Extras)
  { id: 'pet_87', name: 'Canário', gender: 'masculino', species: 'duck_bird', speciesLabel: 'Canarinho Ouro', primaryColor: '#FDE047', secondaryColor: '#FEF9C3', accentColor: '#EA580C', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_88', name: 'Cereja', gender: 'feminino', species: 'duck_bird', speciesLabel: 'Passarinha Rubi', primaryColor: '#FB7185', secondaryColor: '#FFF1F2', accentColor: '#E11D48', eyeColor: '#4C0519', earTrait: 'tufted', accessory: 'ribbon', apronColor: '#FCE7F3' },
  { id: 'pet_89', name: 'Turquesa', gender: 'feminino', species: 'duck_bird', speciesLabel: 'Patinha Turquesa', primaryColor: '#2DD4BF', secondaryColor: '#CCFBF1', accentColor: '#F59E0B', eyeColor: '#0F172A', earTrait: 'default', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_90', name: 'Sabiá', gender: 'masculino', species: 'duck_bird', speciesLabel: 'Passarinho Terra', primaryColor: '#A16207', secondaryColor: '#FEF3C7', accentColor: '#D97706', eyeColor: '#1E140E', earTrait: 'tufted', accessory: 'cap', apronColor: '#E0F2FE' },

  // 91..93 Tartaruguitas (Variações Extras)
  { id: 'pet_91', name: 'Oceano', gender: 'masculino', species: 'turtle', speciesLabel: 'Tartaruguita Azul', primaryColor: '#38BDF8', secondaryColor: '#BAE6FD', accentColor: '#0284C7', eyeColor: '#0F172A', earTrait: 'spotted', accessory: 'scarf', apronColor: '#E0F2FE' },
  { id: 'pet_92', name: 'Pistache', gender: 'feminino', species: 'turtle', speciesLabel: 'Tartaruguita Pistache', primaryColor: '#A3E635', secondaryColor: '#ECFCCB', accentColor: '#3F6212', eyeColor: '#1E140E', earTrait: 'default', accessory: 'bow', apronColor: '#FCE7F3' },
  { id: 'pet_93', name: 'Rubi Casco', gender: 'feminino', species: 'turtle', speciesLabel: 'Tartaruguita Coral', primaryColor: '#FB923C', secondaryColor: '#FFEDD5', accentColor: '#9A3412', eyeColor: '#1E140E', earTrait: 'spotted', accessory: 'glasses', apronColor: '#FEF3C7' },

  // 94..96 Axolotes (Variações Extras)
  { id: 'pet_94', name: 'Lagoa', gender: 'masculino', species: 'axolotl', speciesLabel: 'Axolote Menta', primaryColor: '#5EEAD4', secondaryColor: '#CCFBF1', accentColor: '#0F766E', eyeColor: '#134E4A', earTrait: 'fluffy', accessory: 'glasses', apronColor: '#E0F2FE' },
  { id: 'pet_95', name: 'Dourado', gender: 'masculino', species: 'axolotl', speciesLabel: 'Axolote Solar', primaryColor: '#FCD34D', secondaryColor: '#FEF9C3', accentColor: '#D97706', eyeColor: '#451A03', earTrait: 'fluffy', accessory: 'cap', apronColor: '#FEF3C7' },
  { id: 'pet_96', name: 'Orquídea', gender: 'feminino', species: 'axolotl', speciesLabel: 'Axolote Orquídea', primaryColor: '#E879F9', secondaryColor: '#FAE8FF', accentColor: '#A21CAF', eyeColor: '#4A044E', earTrait: 'starry', accessory: 'ribbon', apronColor: '#FCE7F3' },

  // 97..98 Mini Dragões (Variações Extras)
  { id: 'pet_97', name: 'Cobalto', gender: 'masculino', species: 'mini_dragon', speciesLabel: 'Mini Dragão Cobalto', primaryColor: '#60A5FA', secondaryColor: '#DBEAFE', accentColor: '#FACC15', eyeColor: '#1E3A8A', earTrait: 'tufted', accessory: 'glasses', apronColor: '#E0F2FE' },
  { id: 'pet_98', name: 'Ametista', gender: 'feminino', species: 'mini_dragon', speciesLabel: 'Mini Dragão Ametista', primaryColor: '#C084FC', secondaryColor: '#F3E8FF', accentColor: '#F472B6', eyeColor: '#3B0764', earTrait: 'starry', accessory: 'bow', apronColor: '#FCE7F3' },

  // 99..100 Seres Pets Mágicos (Variações Extras)
  { id: 'pet_99', name: 'Solaris', gender: 'masculino', species: 'magic_creature', speciesLabel: 'Espírito Solar', primaryColor: '#FBBF24', secondaryColor: '#FEF3C7', accentColor: '#FB7185', eyeColor: '#78350F', earTrait: 'starry', accessory: 'scarf', apronColor: '#FEF3C7' },
  { id: 'pet_100', name: 'Bruma', gender: 'feminino', species: 'magic_creature', speciesLabel: 'Criaturinha Aurora', primaryColor: '#67E8F9', secondaryColor: '#ECFEFF', accentColor: '#C084FC', eyeColor: '#164E63', earTrait: 'starry', accessory: 'ribbon', apronColor: '#FCE7F3' },
];

const CATALOG_BY_ID = new Map<string, PetResidentCatalogEntry>(
  PET_RESIDENT_CATALOG.map((entry) => [entry.id, entry])
);

const OTHER_OCCUPATION_POOL = [
  'Atendente da Vila',
  'Jardineiro do Bairro',
  'Artista Independente',
  'Entregador Local',
  'Bibliotecário Comunitário',
  'Técnico de Manutenção',
];

const FUTURE_HOUSE_IDS = CITY_HOUSES.filter((h) => h.ownerType === 'npc').map(
  (h) => h.id
);

export const HOUSEHOLD_BOND_META: Record<
  HouseholdBondType,
  {
    id: HouseholdBondType;
    emoji: string;
    labelMale: string;
    labelFemale: string;
    labelMixed: string;
    description: string;
    cohabitationNote: string;
  }
> = {
  irmaos: {
    id: 'irmaos',
    emoji: '👯',
    labelMale: 'Irmãos',
    labelFemale: 'Irmãs',
    labelMixed: 'Irmãos',
    description: 'Cresceram juntos e dividem a mesma casa no bairro.',
    cohabitationNote:
      'Vínculo familiar entre colegas de casa (considerado ao convidar para morar junto na Fase 3).',
  },
  casal: {
    id: 'casal',
    emoji: '💑',
    labelMale: 'Casal',
    labelFemale: 'Casal',
    labelMixed: 'Casal',
    description: 'Dividem a casa como parceiros românticos da vizinhança.',
    cohabitationNote:
      'Já formam um casal nesta residência (influenciará mudanças e convites na Fase 3).',
  },
  melhores_amigos: {
    id: 'melhores_amigos',
    emoji: '🌟',
    labelMale: 'Melhores Amigos',
    labelFemale: 'Melhores Amigas',
    labelMixed: 'Melhores Amigos',
    description: 'Companheiros inseparáveis que escolheram dividir o mesmo teto.',
    cohabitationNote:
      'Dividem a casa por grande amizade (preparado para a dinâmica de residência da Fase 3).',
  },
};

export const HOUSEHOLD_BOND_TYPES: readonly HouseholdBondType[] = [
  'irmaos',
  'casal',
  'melhores_amigos',
];

export function getHouseholdBondLabel(
  bondType: HouseholdBondType,
  members: Array<Pick<CityResident, 'gender'>>
): string {
  const meta = HOUSEHOLD_BOND_META[bondType];
  if (members.length > 0 && members.every((m) => m.gender === 'feminino')) {
    return meta.labelFemale;
  }
  if (members.length > 0 && members.every((m) => m.gender === 'masculino')) {
    return meta.labelMale;
  }
  return meta.labelMixed;
}

export const CITY_WORKPLACE_VENUE_LABELS: Record<
  CityWorkplaceVenueId,
  { label: string; emoji: string }
> = {
  parque: { label: 'Parque Municipal', emoji: '🌳' },
  cafeteria: { label: 'Cafeteria da Esquina', emoji: '☕' },
  mercado: { label: 'Mercadinho do Bairro', emoji: '🛒' },
  loja_instrumentos: { label: 'Loja de Instrumentos', emoji: '🎸' },
  prefeitura: { label: 'Prefeitura Municipal', emoji: '🏛️' },
  laboratorio: { label: 'Laboratório & Área Tech', emoji: '🔬' },
};

interface WorkplaceTemplate {
  role: ResidentRole;
  venueId: CityWorkplaceVenueId;
  venueLabel: string;
  occupationLabel: string;
  workWeekdays: WeekdayIndex[];
  allowedDaysOff: WeekdayIndex[];
  startHour: number;
  endHour: number;
  scheduleSummary: string;
  cafeteriaSlotIndex?: 1 | 2 | 3;
  canOfferPartTimeGig: boolean;
  gigId?: string;
}

const VENDOR_WORKPLACE_TEMPLATE: WorkplaceTemplate = {
  role: 'sorveteiro',
  venueId: 'parque',
  venueLabel: 'Parque Municipal',
  occupationLabel: 'Sorveteiro do Parque',
  workWeekdays: [0, 1, 2, 3, 4, 5, 6],
  allowedDaysOff: [0, 1, 2, 3, 4, 5, 6],
  startHour: ICE_CREAM_CART_OPEN_HOUR,
  endHour: ICE_CREAM_CART_CLOSE_HOUR,
  scheduleSummary: '09h–18h (exceto folga)',
  canOfferPartTimeGig: true,
  gigId: ICE_CREAM_CART_META.futureGigReady.gigId,
};

const NON_VENDOR_WORKPLACE_TEMPLATES: readonly WorkplaceTemplate[] = [
  // 3 vagas intercaladas na Cafeteria (abertura 18h + turnos tarde/noite)
  {
    role: 'morador',
    venueId: 'cafeteria',
    venueLabel: 'Cafeteria da Esquina',
    occupationLabel: 'Barista da Cafeteria (Turno A)',
    workWeekdays: [1, 3, 5, 6],
    allowedDaysOff: [0, 2, 4],
    startHour: 15,
    endHour: 21,
    scheduleSummary: 'Seg/Qua/Sex/Sáb · 15h–21h (+18h)',
    cafeteriaSlotIndex: 1,
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'cafeteria',
    venueLabel: 'Cafeteria da Esquina',
    occupationLabel: 'Barista da Cafeteria (Turno B)',
    workWeekdays: [0, 2, 4, 6],
    allowedDaysOff: [1, 3, 5],
    startHour: 15,
    endHour: 21,
    scheduleSummary: 'Dom/Ter/Qui/Sáb · 15h–21h (+18h)',
    cafeteriaSlotIndex: 2,
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'cafeteria',
    venueLabel: 'Cafeteria da Esquina',
    occupationLabel: 'Atendente da Cafeteria (Turno C)',
    workWeekdays: [0, 1, 4, 5],
    allowedDaysOff: [2, 3, 6],
    startHour: 16,
    endHour: 22,
    scheduleSummary: 'Dom/Seg/Qui/Sex · 16h–22h (+18h)',
    cafeteriaSlotIndex: 3,
    canOfferPartTimeGig: false,
  },
  // 4 vagas no Mercadinho do Bairro
  {
    role: 'morador',
    venueId: 'mercado',
    venueLabel: 'Mercadinho do Bairro',
    occupationLabel: 'Repositor(a) do Mercadinho',
    workWeekdays: [0, 1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0, 1, 2, 3, 4, 5, 6],
    startHour: 7,
    endHour: 14,
    scheduleSummary: '07h–14h (exceto folga)',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'mercado',
    venueLabel: 'Mercadinho do Bairro',
    occupationLabel: 'Caixa & Rotisseria do Mercado',
    workWeekdays: [0, 1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0, 1, 2, 3, 4, 5, 6],
    startHour: 13,
    endHour: 20,
    scheduleSummary: '13h–20h (exceto folga)',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'mercado',
    venueLabel: 'Mercadinho do Bairro',
    occupationLabel: 'Confeiteiro(a) da Padaria',
    workWeekdays: [0, 1, 2, 3, 4, 5, 6],
    allowedDaysOff: [1, 2, 3],
    startHour: 6,
    endHour: 13,
    scheduleSummary: '06h–13h (exceto folga)',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'mercado',
    venueLabel: 'Mercadinho do Bairro',
    occupationLabel: 'Hortifruti & Orgânicos',
    workWeekdays: [1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0],
    startHour: 8,
    endHour: 16,
    scheduleSummary: 'Seg–Sáb · 08h–16h',
    canOfferPartTimeGig: false,
  },
  // 3 vagas na Loja de Instrumentos
  {
    role: 'morador',
    venueId: 'loja_instrumentos',
    venueLabel: 'Loja de Instrumentos',
    occupationLabel: 'Luthier & Consultor Musical',
    workWeekdays: [0, 1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0, 1, 2, 3, 4, 5, 6],
    startHour: 10,
    endHour: 19,
    scheduleSummary: '10h–19h (exceto folga)',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'loja_instrumentos',
    venueLabel: 'Loja de Instrumentos',
    occupationLabel: 'Instrutor(a) de Violão & Teclado',
    workWeekdays: [1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0],
    startHour: 13,
    endHour: 20,
    scheduleSummary: 'Seg–Sáb · 13h–20h',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'loja_instrumentos',
    venueLabel: 'Loja de Instrumentos',
    occupationLabel: 'Afinador(a) & Som da Loja',
    workWeekdays: [2, 3, 4, 5, 6],
    allowedDaysOff: [0, 1],
    startHour: 10,
    endHour: 18,
    scheduleSummary: 'Ter–Sáb · 10h–18h',
    canOfferPartTimeGig: false,
  },
  // 3 vagas na Prefeitura Municipal
  {
    role: 'morador',
    venueId: 'prefeitura',
    venueLabel: 'Prefeitura Municipal',
    occupationLabel: 'Analista da Prefeitura',
    workWeekdays: [1, 2, 3, 4, 5],
    allowedDaysOff: [0, 6],
    startHour: 8,
    endHour: 17,
    scheduleSummary: 'Seg–Sex · 08h–17h',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'prefeitura',
    venueLabel: 'Prefeitura Municipal',
    occupationLabel: 'Arquivista & Atendimento Cidadão',
    workWeekdays: [1, 2, 3, 4, 5],
    allowedDaysOff: [0, 6],
    startHour: 9,
    endHour: 18,
    scheduleSummary: 'Seg–Sex · 09h–18h',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'prefeitura',
    venueLabel: 'Prefeitura Municipal',
    occupationLabel: 'Paisagista & Zeladoria da Praça',
    workWeekdays: [1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0],
    startHour: 7,
    endHour: 15,
    scheduleSummary: 'Seg–Sáb · 07h–15h',
    canOfferPartTimeGig: false,
  },
  // 4 vagas no Laboratório & Área Tech
  {
    role: 'morador',
    venueId: 'laboratorio',
    venueLabel: 'Laboratório & Área Tech',
    occupationLabel: 'Pesquisador(a) Científico(a)',
    workWeekdays: [1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0],
    startHour: 9,
    endHour: 18,
    scheduleSummary: 'Seg–Sáb · 09h–18h',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'laboratorio',
    venueLabel: 'Laboratório & Área Tech',
    occupationLabel: 'Especialista em Área Tech',
    workWeekdays: [0, 1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0, 1, 2, 3, 4, 5, 6],
    startHour: 11,
    endHour: 20,
    scheduleSummary: '11h–20h (exceto folga)',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'laboratorio',
    venueLabel: 'Laboratório & Área Tech',
    occupationLabel: 'Engenheiro(a) de Protótipos',
    workWeekdays: [1, 2, 3, 4, 5],
    allowedDaysOff: [0, 6],
    startHour: 10,
    endHour: 19,
    scheduleSummary: 'Seg–Sex · 10h–19h',
    canOfferPartTimeGig: false,
  },
  {
    role: 'morador',
    venueId: 'cafeteria',
    venueLabel: 'Cafeteria da Esquina',
    occupationLabel: 'Mestre Torrefador(a) Matinal',
    workWeekdays: [1, 2, 3, 4, 5, 6],
    allowedDaysOff: [0],
    startHour: 8,
    endHour: 15,
    scheduleSummary: 'Seg–Sáb · 08h–15h',
    canOfferPartTimeGig: false,
  },
];

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickDistinct<T>(arr: readonly T[], count: number): T[] {
  const pool = [...arr];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, count);
}

function templateToWorkSchedule(tpl: WorkplaceTemplate): CityResidentWorkSchedule {
  return {
    venueId: tpl.venueId,
    venueLabel: tpl.venueLabel,
    occupationLabel: tpl.occupationLabel,
    workWeekdays: [...tpl.workWeekdays],
    startHour: tpl.startHour,
    endHour: tpl.endHour,
    scheduleSummary: tpl.scheduleSummary,
    ...(tpl.cafeteriaSlotIndex ? { cafeteriaSlotIndex: tpl.cafeteriaSlotIndex } : {}),
  };
}

function allocateNeighborhoodLots(
  targetCount: number = TARGET_CITY_RESIDENTS_COUNT
): string[] {
  const npcHouses = CITY_HOUSES.filter((h) => h.ownerType === 'npc');
  const totalCap = npcHouses.reduce((sum, h) => sum + h.maxCapacity, 0);
  const clampedTarget = Math.min(totalCap, Math.max(npcHouses.length, targetCount));

  const slots: string[] = [];
  const usedCounts = new Map<string, number>();
  const addForHouse = (houseId: string, count: number) => {
    const prev = usedCounts.get(houseId) ?? 0;
    usedCounts.set(houseId, prev + count);
    for (let i = 0; i < count; i++) {
      slots.push(houseId);
    }
  };

  // Step 1: Guarantee EVERY non-player neighborhood house has at least 1 active resident (zero empty houses)
  for (const house of pickDistinct(npcHouses, npcHouses.length)) {
    if (slots.length >= clampedTarget) break;
    addForHouse(house.id, 1);
  }

  // Step 2: Guarantee variety with at least one full 3-pet mansion and one 2-pet sobrado
  const cap3Houses = pickDistinct(
    npcHouses.filter((h) => h.maxCapacity === 3),
    npcHouses.length
  );
  const cap2Houses = pickDistinct(
    npcHouses.filter((h) => h.maxCapacity === 2),
    npcHouses.length
  );

  if (cap3Houses[0]) {
    const cur = usedCounts.get(cap3Houses[0].id) ?? 0;
    const toAdd = Math.min(3 - cur, clampedTarget - slots.length);
    if (toAdd > 0) addForHouse(cap3Houses[0].id, toAdd);
  }
  if (cap2Houses[0]) {
    const cur = usedCounts.get(cap2Houses[0].id) ?? 0;
    const toAdd = Math.min(2 - cur, clampedTarget - slots.length);
    if (toAdd > 0) addForHouse(cap2Houses[0].id, toAdd);
  }

  // Step 3: Distribute remaining slots randomly across houses with spare capacity
  const spareHouses = pickDistinct(npcHouses, npcHouses.length);
  let safety = 0;
  while (slots.length < clampedTarget && safety < 50) {
    safety += 1;
    let progressed = false;
    for (const house of spareHouses) {
      if (slots.length >= clampedTarget) break;
      const cur = usedCounts.get(house.id) ?? 0;
      if (cur < house.maxCapacity) {
        addForHouse(house.id, 1);
        progressed = true;
      }
    }
    if (!progressed) break;
  }

  return pickDistinct(slots, slots.length);
}

export function buildHouseholdsMap(
  residents: CityResident[]
): Record<string, CityHouseholdInfo> {
  const byHouse = new Map<string, CityResident[]>();
  for (const r of residents) {
    if (r.isTouristVisitor) continue;
    const houseId = r.futureHomeHouseId;
    if (!houseId) continue;
    const arr = byHouse.get(houseId) ?? [];
    arr.push(r);
    byHouse.set(houseId, arr);
  }

  const map: Record<string, CityHouseholdInfo> = {};
  for (const house of CITY_HOUSES) {
    if (house.ownerType !== 'npc') continue;
    const members = byHouse.get(house.id) ?? [];
    if (members.length === 0) continue;

    let bondType: HouseholdBondType | null = null;
    if (members.length >= 2) {
      const existingBond = members.find((m) => m.householdBond?.bondType)?.householdBond
        ?.bondType;
      bondType = existingBond ?? pickRandom(HOUSEHOLD_BOND_TYPES);
    }

    const bondLabel = bondType ? getHouseholdBondLabel(bondType, members) : null;
    const bondDescription = bondType ? HOUSEHOLD_BOND_META[bondType].description : null;
    map[house.id] = {
      houseId: house.id,
      houseNumber: house.number,
      houseLabel: house.label,
      sizeVariant: house.sizeVariant,
      maxCapacity: house.maxCapacity,
      residentIds: members.map((m) => m.id),
      bondType,
      bondLabel,
      bondDescription,
    };
  }
  return map;
}

function attachHouseholdBondsToResidents(
  residents: CityResident[],
  households: Record<string, CityHouseholdInfo>
): CityResident[] {
  return residents.map((res) => {
    const hh = households[res.futureHomeHouseId];
    if (!hh || hh.residentIds.length < 2 || !hh.bondType) {
      return {
        ...res,
        householdBond: null,
        cohabitation: {
          ...res.cohabitation,
          householdBondContext: null,
        },
      };
    }
    const housemateIds = hh.residentIds.filter((id) => id !== res.id);
    const members = hh.residentIds
      .map((id) => residents.find((r) => r.id === id))
      .filter((r): r is CityResident => Boolean(r));
    const bondLabel = getHouseholdBondLabel(hh.bondType, members);
    return {
      ...res,
      householdBond: {
        bondType: hh.bondType,
        bondLabel,
        housemateIds,
      },
      cohabitation: {
        ...res.cohabitation,
        householdBondContext: hh.bondType,
      },
    };
  });
}

export function buildCafeteriaAttendantsFromResidents(
  residents: CityResident[]
): [CafeteriaAttendantSlot, CafeteriaAttendantSlot, CafeteriaAttendantSlot] {
  const shiftTitles: Record<1 | 2 | 3, string> = {
    1: 'Turno A · Abertura 18h',
    2: 'Turno B · Barista Convidado',
    3: 'Turno C · Rodízio Noturno',
  };

  const makeSlot = (slotIndex: 1 | 2 | 3): CafeteriaAttendantSlot => {
    const match = residents.find(
      (r) => r.workSchedule?.cafeteriaSlotIndex === slotIndex
    );
    return {
      slotIndex,
      shiftLabel: match?.workSchedule?.scheduleSummary ?? shiftTitles[slotIndex],
      residentId: match ? match.id : null,
      residentName: match ? match.name : null,
      reservedForPhase2B: false,
    };
  };

  return [makeSlot(1), makeSlot(2), makeSlot(3)];
}

export function getResidentsForVenue(
  residents: CityResident[],
  venueId: CityWorkplaceVenueId
): CityResident[] {
  return residents.filter((r) => {
    if (venueId === 'parque') return r.role === 'sorveteiro';
    return r.workSchedule?.venueId === venueId;
  });
}

export function getHouseOccupancyMap(
  residents: CityResident[]
): Record<string, CityResident[]> {
  const map: Record<string, CityResident[]> = {};
  for (const r of residents) {
    if (r.isTouristVisitor) continue;
    const key = r.futureHomeHouseId;
    if (!key) continue;
    if (!map[key]) map[key] = [];
    map[key].push(r);
  }
  return map;
}

export function catalogEntryToAppearance(
  entry: PetResidentCatalogEntry,
  forceVendorApron = false
): CityResidentAppearance {
  return {
    catalogId: entry.id,
    species: entry.species,
    speciesLabel: entry.speciesLabel,
    primaryColor: entry.primaryColor,
    secondaryColor: entry.secondaryColor,
    accentColor: entry.accentColor,
    eyeColor: entry.eyeColor,
    earTrait: entry.earTrait,
    accessory: forceVendorApron && entry.accessory === 'none' ? 'apron' : entry.accessory,
    apronColor: entry.apronColor ?? '#FEF3C7',
  };
}

export interface PlayerResidentExclusion {
  name?: string;
  catalogId?: string;
  species?: PetResidentSpecies;
  primaryColor?: string;
  secondaryColor?: string;
}

function normalizeExclusionText(value?: string): string {
  return (value ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function isExcludedByPlayerChoice(
  entry: PetResidentCatalogEntry,
  playerExclude?: PlayerResidentExclusion
): boolean {
  if (!playerExclude) return false;
  if (playerExclude.catalogId && entry.id === playerExclude.catalogId) {
    return true;
  }
  const excludedName = normalizeExclusionText(playerExclude.name);
  if (excludedName && normalizeExclusionText(entry.name) === excludedName) {
    return true;
  }
  if (
    playerExclude.species &&
    entry.species === playerExclude.species &&
    playerExclude.primaryColor &&
    playerExclude.secondaryColor &&
    entry.primaryColor.toLowerCase() === playerExclude.primaryColor.toLowerCase() &&
    entry.secondaryColor.toLowerCase() === playerExclude.secondaryColor.toLowerCase()
  ) {
    return true;
  }
  return false;
}

/**
 * Picks distinct random pet/animal variations from the 50-entry catalog
 * (reusable for 10-neighbor generation and legacy migration top-ups).
 */
export function pickCatalogEntriesForGenders(
  genders: ResidentGender[],
  excludeCatalogIds: Set<string> = new Set(),
  playerExclude?: PlayerResidentExclusion
): PetResidentCatalogEntry[] {
  const usedIds = new Set<string>(excludeCatalogIds);
  const chosen: PetResidentCatalogEntry[] = [];

  for (const gender of genders) {
    const candidates = PET_RESIDENT_CATALOG.filter(
      (e) =>
        e.gender === gender &&
        !usedIds.has(e.id) &&
        !isExcludedByPlayerChoice(e, playerExclude)
    );
    const fallbackPool =
      candidates.length > 0
        ? candidates
        : PET_RESIDENT_CATALOG.filter(
            (e) => !usedIds.has(e.id) && !isExcludedByPlayerChoice(e, playerExclude)
          );
    const safePool =
      fallbackPool.length > 0
        ? fallbackPool
        : PET_RESIDENT_CATALOG.filter((e) => !usedIds.has(e.id));
    const entry = pickRandom(
      safePool.length > 0 ? safePool : PET_RESIDENT_CATALOG
    );
    usedIds.add(entry.id);
    chosen.push(entry);
  }

  return chosen;
}

export function getWindowIdForTime(nowMs: number = Date.now()): number {
  return Math.floor(nowMs / RESIDENT_PARK_WINDOW_MS);
}

export function getWindowEndForId(windowId: number): number {
  return (windowId + 1) * RESIDENT_PARK_WINDOW_MS;
}

export function isResidentOnWorkSchedule(
  resident: Pick<CityResident, 'role' | 'dayOffWeekday' | 'workSchedule'>,
  nowDate: Date = new Date()
): boolean {
  const weekday = nowDate.getDay() as WeekdayIndex;
  const hour = nowDate.getHours();
  if (weekday === resident.dayOffWeekday) {
    return false;
  }
  if (resident.role === 'sorveteiro') {
    return hour >= ICE_CREAM_CART_OPEN_HOUR && hour < ICE_CREAM_CART_CLOSE_HOUR;
  }
  const sched = resident.workSchedule;
  if (!sched) {
    return hour >= 9 && hour < 18;
  }
  if (sched.venueId === 'cafeteria' && isCafeteriaEventOpen(nowDate.getTime())) {
    return true;
  }
  if (!sched.workWeekdays.includes(weekday)) {
    return false;
  }
  return hour >= sched.startHour && hour < sched.endHour;
}

function computeCoherentOffParkState(
  resident: Pick<CityResident, 'role' | 'dayOffWeekday' | 'workSchedule'>,
  nowDate: Date
): 'working' | 'at_home' {
  return isResidentOnWorkSchedule(resident, nowDate) ? 'working' : 'at_home';
}

function createInitialParkRoll(
  residentMeta: Pick<CityResident, 'role' | 'dayOffWeekday' | 'workSchedule'>,
  nowMs: number
): CityResidentParkRoll {
  const windowId = getWindowIdForTime(nowMs);
  const inPark = Math.random() < RESIDENT_PARK_SPAWN_CHANCE;
  return {
    windowId,
    windowEndsAt: getWindowEndForId(windowId),
    inPark,
    offParkState: computeCoherentOffParkState(residentMeta, new Date(nowMs)),
  };
}

const PERSONALITY_ARCHETYPES: Array<{
  archetype: ResidentPersonalityArchetype;
  labelM: string;
  labelF: string;
  emoji: string;
  bioHint: string;
  gossipStance: CityResidentPersonality['gossipStance'];
  jokesPreference: CityResidentPersonality['jokesPreference'];
  directFlirtPreference: CityResidentPersonality['directFlirtPreference'];
  exaggeratedComplimentPreference: CityResidentPersonality['exaggeratedComplimentPreference'];
  deepTalkPreference: CityResidentPersonality['deepTalkPreference'];
}> = [
  {
    archetype: 'intelectual',
    labelM: 'Intelectual',
    labelF: 'Intelectual',
    emoji: '📚',
    bioHint: 'Valoriza inteligência, conversas profundas e carreira; detesta fofocas e cantadas apressadas.',
    gossipStance: 'hates',
    jokesPreference: 'neutral',
    directFlirtPreference: 'dislikes',
    exaggeratedComplimentPreference: 'neutral',
    deepTalkPreference: 'loves',
  },
  {
    archetype: 'zoeiro',
    labelM: 'Zoeiro',
    labelF: 'Zoeira',
    emoji: '😜',
    bioHint: 'Ama piadas e fofocas desde o início; evita papo muito sério ou elogio meloso.',
    gossipStance: 'loves',
    jokesPreference: 'loves',
    directFlirtPreference: 'neutral',
    exaggeratedComplimentPreference: 'dislikes',
    deepTalkPreference: 'dislikes',
  },
  {
    archetype: 'carinhoso',
    labelM: 'Carinhoso',
    labelF: 'Carinhosa',
    emoji: '🤗',
    bioHint: 'Caloroso(a) e acolhedor(a): ama elogios sinceros, abraços e conversas de coração aberto.',
    gossipStance: 'normal',
    jokesPreference: 'loves',
    directFlirtPreference: 'loves',
    exaggeratedComplimentPreference: 'loves',
    deepTalkPreference: 'loves',
  },
  {
    archetype: 'fofoqueiro',
    labelM: 'Fofoqueiro',
    labelF: 'Fofoqueira',
    emoji: '🗣️',
    bioHint: 'Adora novidades do bairro e fofocas; curte humor e flertes espontâneos.',
    gossipStance: 'loves',
    jokesPreference: 'loves',
    directFlirtPreference: 'loves',
    exaggeratedComplimentPreference: 'neutral',
    deepTalkPreference: 'neutral',
  },
  {
    archetype: 'serio',
    labelM: 'Sério',
    labelF: 'Séria',
    emoji: '🧐',
    bioHint: 'Detesta fofoca em qualquer nível, não curte piada ou cantada direta; valoriza papo profundo.',
    gossipStance: 'hates',
    jokesPreference: 'dislikes',
    directFlirtPreference: 'dislikes',
    exaggeratedComplimentPreference: 'dislikes',
    deepTalkPreference: 'loves',
  },
  {
    archetype: 'reservado',
    labelM: 'Reservado',
    labelF: 'Reservada',
    emoji: '🌙',
    bioHint: 'Detesta fofocas e cantadas diretas; prefere conversas profundas e confiança gradual.',
    gossipStance: 'hates',
    jokesPreference: 'neutral',
    directFlirtPreference: 'dislikes',
    exaggeratedComplimentPreference: 'neutral',
    deepTalkPreference: 'loves',
  },
  {
    archetype: 'romantico',
    labelM: 'Romântico',
    labelF: 'Romântica',
    emoji: '💘',
    bioHint: 'Ama elogios caprichados, flertes e conversas do coração; só aceita fofoca entre amigos.',
    gossipStance: 'normal',
    jokesPreference: 'neutral',
    directFlirtPreference: 'loves',
    exaggeratedComplimentPreference: 'loves',
    deepTalkPreference: 'loves',
  },
  {
    archetype: 'amigavel',
    labelM: 'Amigável',
    labelF: 'Amigável',
    emoji: '🌻',
    bioHint: 'Acolhedor, adora piadas leves e elogios sinceros; evita fofoca com desconhecidos.',
    gossipStance: 'normal',
    jokesPreference: 'loves',
    directFlirtPreference: 'neutral',
    exaggeratedComplimentPreference: 'loves',
    deepTalkPreference: 'loves',
  },
  {
    archetype: 'rabugento',
    labelM: 'Rabugento',
    labelF: 'Rabugenta',
    emoji: '😤',
    bioHint: 'Cético com piadas, elogios exagerados e cantadas diretas; respeita sinceridade.',
    gossipStance: 'normal',
    jokesPreference: 'dislikes',
    directFlirtPreference: 'dislikes',
    exaggeratedComplimentPreference: 'dislikes',
    deepTalkPreference: 'neutral',
  },
  {
    archetype: 'curioso',
    labelM: 'Curioso',
    labelF: 'Curiosa',
    emoji: '🔍',
    bioHint: 'Adora novidades, humor inteligente e desabafos; exige confiança antes de fofocar.',
    gossipStance: 'normal',
    jokesPreference: 'loves',
    directFlirtPreference: 'neutral',
    exaggeratedComplimentPreference: 'neutral',
    deepTalkPreference: 'loves',
  },
];

function assignCrossHouseRomances(residents: CityResident[]): CityResident[] {
  const eligible = residents.filter(
    (r) =>
      !r.isTouristVisitor &&
      r.futureHomeHouseId !== 'house-1' &&
      !r.cohabitation?.cohabiting &&
      r.householdBond?.bondType !== 'casal' &&
      !r.romanticPartnerResidentId &&
      r.relationship.romance < 15
  );
  if (eligible.length < 4) return residents;

  // Target 2 to 3 cross-house couples so at least ~70% of the neighborhood remains single for the player
  const desiredCouples = Math.min(3, Math.max(2, Math.floor(eligible.length / 5)));
  const shuffled = pickDistinct(eligible, eligible.length);
  const pairedIds = new Map<string, string>();
  const usedHouses = new Set<string>();

  for (let i = 0; i < shuffled.length && pairedIds.size / 2 < desiredCouples; i++) {
    const a = shuffled[i];
    if (pairedIds.has(a.id) || usedHouses.has(a.futureHomeHouseId)) continue;
    const partnerCandidate = shuffled.find(
      (b) =>
        b.id !== a.id &&
        !pairedIds.has(b.id) &&
        b.futureHomeHouseId !== a.futureHomeHouseId &&
        !usedHouses.has(b.futureHomeHouseId)
    );
    if (!partnerCandidate) continue;
    pairedIds.set(a.id, partnerCandidate.id);
    pairedIds.set(partnerCandidate.id, a.id);
    usedHouses.add(a.futureHomeHouseId);
    usedHouses.add(partnerCandidate.futureHomeHouseId);
  }

  return residents.map((r) => {
    const partnerId = pairedIds.get(r.id);
    return partnerId ? { ...r, romanticPartnerResidentId: partnerId } : r;
  });
}

function hashStringDeterministic(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function buildResidentPersonality(
  seed: string,
  gender: ResidentGender
): CityResidentPersonality {
  const tpl = PERSONALITY_ARCHETYPES[hashStringDeterministic(seed) % PERSONALITY_ARCHETYPES.length];
  return {
    archetype: tpl.archetype,
    label: gender === 'feminino' ? tpl.labelF : tpl.labelM,
    emoji: tpl.emoji,
    bioHint: tpl.bioHint,
    gossipStance: tpl.gossipStance,
    jokesPreference: tpl.jokesPreference,
    directFlirtPreference: tpl.directFlirtPreference,
    exaggeratedComplimentPreference: tpl.exaggeratedComplimentPreference,
    deepTalkPreference: tpl.deepTalkPreference,
  };
}

export function getResidentPersonality(
  resident: Pick<CityResident, 'id' | 'name' | 'gender' | 'appearance' | 'personality'>
): CityResidentPersonality {
  if (resident.personality && typeof resident.personality.archetype === 'string') {
    return resident.personality;
  }
  return buildResidentPersonality(
    `${resident.id}-${resident.name}-${resident.appearance.catalogId}`,
    resident.gender
  );
}

export function getResidentSocialCooldownRemainingMs(
  resident: Pick<CityResident, 'socialStats'>,
  nowMs: number = Date.now()
): number {
  const until = resident.socialStats?.socialCooldownUntil;
  if (typeof until !== 'number' || !Number.isFinite(until) || until <= nowMs) {
    return 0;
  }
  return until - nowMs;
}

export function resetAllResidentsSocialCooldowns(
  state: CityResidentsSaveState
): CityResidentsSaveState {
  return {
    ...state,
    residents: state.residents.map((r) => ({
      ...r,
      socialStats: {
        ...(r.socialStats ?? createDefaultSocialStats()),
        socialCooldownUntil: undefined,
        socialSaturation: 0,
        sessionInteractionCount: 0,
        cooldownInsistCount: 0,
      },
    })),
  };
}

function createDefaultSocialStats(): CityResidentSocialStats {
  return {
    workTalkCount: 0,
    funnyCount: 0,
    deepTalkCount: 0,
    romanticCount: 0,
    conflictCount: 0,
    ignoreCount: 0,
    outingCount: 0,
    dateCount: 0,
    recentActionIds: [],
    sessionInteractionCount: 0,
    socialSaturation: 0,
    unlockedMilestones: [],
    curtirADoisCount: 0,
    cooldownInsistCount: 0,
  };
}

function createDefaultCohabitationMeta(): CityResidentCohabitationMeta {
  return {
    requiredHouseLevel: 3,
    cohabiting: false,
    futureMoveInNote:
      'Morar junto desbloqueará na Fase 3 ao atingir Cônjuge (ou Namoro avançado) e Casa Nível 3+.',
    householdBondContext: null,
  };
}

function buildBalancedGenderPool(count: number): ResidentGender[] {
  const pool: ResidentGender[] = [];
  for (let i = 0; i < count; i++) {
    pool.push(i % 2 === 0 ? 'masculino' : 'feminino');
  }
  return pickDistinct(pool, count);
}

export function generateCityResidentsState(
  nowMs: number = Date.now(),
  playerExclude?: PlayerResidentExclusion
): CityResidentsSaveState {
  const genders = buildBalancedGenderPool(TARGET_CITY_RESIDENTS_COUNT);
  const pickedEntries = pickCatalogEntriesForGenders(genders, new Set(), playerExclude);
  const houseSlots = allocateNeighborhoodLots(TARGET_CITY_RESIDENTS_COUNT);

  const vendorIndex = Math.floor(Math.random() * pickedEntries.length);
  const nonVendorTemplates = pickDistinct(
    NON_VENDOR_WORKPLACE_TEMPLATES,
    NON_VENDOR_WORKPLACE_TEMPLATES.length
  );

  let nonVendorCursor = 0;
  const rawList = pickedEntries.map((entry, idx): CityResident => {
    const isVendor = idx === vendorIndex;
    const tpl = isVendor
      ? VENDOR_WORKPLACE_TEMPLATE
      : nonVendorTemplates[nonVendorCursor++ % nonVendorTemplates.length];
    const dayOffWeekday = pickRandom(tpl.allowedDaysOff);
    const workSchedule = templateToWorkSchedule(tpl);
    const resId = `resident-${idx + 1}-${nowMs.toString(36)}`;
    const appearance = catalogEntryToAppearance(entry, isVendor);

    return {
      id: resId,
      name: entry.name,
      gender: entry.gender,
      age: generateResidentAge(),
      role: tpl.role,
      dayOffWeekday,
      appearance,
      personality: buildResidentPersonality(
        `${resId}-${entry.name}-${appearance.catalogId}-${idx}`,
        entry.gender
      ),
      hasMet: false,
      greetCount: 0,
      iceCreamsBought: 0,
      relationship: {
        friendship: 0,
        romance: 0,
        hostility: 0,
        trust: 0,
        sympathy: 0,
      },
      socialStats: createDefaultSocialStats(),
      cohabitation: createDefaultCohabitationMeta(),
      interactionHistory: [],
      parkRoll: createInitialParkRoll(
        { role: tpl.role, dayOffWeekday, workSchedule },
        nowMs
      ),
      futureHomeHouseId: houseSlots[idx] ?? FUTURE_HOUSE_IDS[idx % FUTURE_HOUSE_IDS.length],
      householdBond: null,
      workSchedule,
      futureJobMeta: {
        occupationLabel: tpl.occupationLabel,
        canOfferPartTimeGig: tpl.canOfferPartTimeGig,
        gigId: tpl.gigId,
      },
    };
  });

  const households = buildHouseholdsMap(rawList);
  const withBonds = attachHouseholdBondsToResidents(rawList, households);
  const residents = assignCrossHouseRomances(withBonds);

  return {
    version: 3,
    generatedAt: nowMs,
    residents,
    households,
    crossHouseRomancesSeeded: true,
  };
}

function clampAxis(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}

function isValidPetAppearance(rawApp: unknown): rawApp is CityResidentAppearance {
  if (!rawApp || typeof rawApp !== 'object') return false;
  const app = rawApp as Partial<CityResidentAppearance>;
  // Legacy human appearances had skinTone / hairStyle and no valid species
  if (
    typeof (rawApp as { skinTone?: unknown }).skinTone === 'string' ||
    typeof (rawApp as { hairStyle?: unknown }).hairStyle === 'string'
  ) {
    return false;
  }
  return (
    typeof app.species === 'string' &&
    VALID_PET_SPECIES.has(app.species) &&
    typeof app.primaryColor === 'string' &&
    typeof app.secondaryColor === 'string' &&
    typeof app.accentColor === 'string' &&
    typeof app.eyeColor === 'string'
  );
}

function sanitizeWorkSchedule(
  raw: unknown
): CityResidentWorkSchedule | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const s = raw as Partial<CityResidentWorkSchedule>;
  const validVenues = new Set<CityWorkplaceVenueId>([
    'parque',
    'cafeteria',
    'mercado',
    'loja_instrumentos',
    'prefeitura',
    'laboratorio',
  ]);
  if (
    typeof s.venueId !== 'string' ||
    !validVenues.has(s.venueId as CityWorkplaceVenueId) ||
    typeof s.venueLabel !== 'string' ||
    typeof s.occupationLabel !== 'string' ||
    typeof s.startHour !== 'number' ||
    typeof s.endHour !== 'number' ||
    !Array.isArray(s.workWeekdays)
  ) {
    return undefined;
  }
  const slotIdx =
    s.cafeteriaSlotIndex === 1 ||
    s.cafeteriaSlotIndex === 2 ||
    s.cafeteriaSlotIndex === 3
      ? s.cafeteriaSlotIndex
      : undefined;
  return {
    venueId: s.venueId as CityWorkplaceVenueId,
    venueLabel: s.venueLabel,
    occupationLabel: s.occupationLabel,
    workWeekdays: s.workWeekdays.filter(
      (d): d is WeekdayIndex =>
        typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6
    ),
    startHour: Math.max(0, Math.min(23, Math.floor(s.startHour))),
    endHour: Math.max(1, Math.min(24, Math.floor(s.endHour))),
    scheduleSummary:
      typeof s.scheduleSummary === 'string' && s.scheduleSummary
        ? s.scheduleSummary
        : `${String(s.startHour).padStart(2, '0')}h–${String(s.endHour).padStart(2, '0')}h`,
    ...(slotIdx ? { cafeteriaSlotIndex: slotIdx } : {}),
  };
}

function sanitizeResident(
  raw: unknown,
  fallbackIndex: number,
  nowMs: number,
  usedCatalogIds: Set<string>
): { resident: CityResident; migratedFromLegacy: boolean } | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<CityResident>;
  if (typeof obj.name !== 'string' || !obj.name.trim()) return null;

  const gender: ResidentGender =
    obj.gender === 'feminino' ? 'feminino' : 'masculino';
  const role: ResidentRole =
    obj.role === 'sorveteiro' ? 'sorveteiro' : 'morador';
  const dayOffWeekday: WeekdayIndex =
    typeof obj.dayOffWeekday === 'number' &&
    Number.isInteger(obj.dayOffWeekday) &&
    obj.dayOffWeekday >= 0 &&
    obj.dayOffWeekday <= 6
      ? (obj.dayOffWeekday as WeekdayIndex)
      : ((fallbackIndex * 2 + 1) % 7 as WeekdayIndex);

  let migratedFromLegacy = false;
  let resolvedName = obj.name.trim();
  let appearance: CityResidentAppearance;

  if (isValidPetAppearance(obj.appearance)) {
    const rawApp = obj.appearance;
    const catEntry =
      typeof rawApp.catalogId === 'string'
        ? CATALOG_BY_ID.get(rawApp.catalogId)
        : undefined;
    const catalogId = catEntry ? catEntry.id : `pet_custom_${fallbackIndex + 1}`;
    if (catEntry) usedCatalogIds.add(catEntry.id);
    appearance = {
      catalogId,
      species: rawApp.species,
      speciesLabel:
        typeof rawApp.speciesLabel === 'string' && rawApp.speciesLabel
          ? rawApp.speciesLabel
          : PET_SPECIES_LABELS[rawApp.species],
      primaryColor: rawApp.primaryColor,
      secondaryColor: rawApp.secondaryColor,
      accentColor: rawApp.accentColor,
      eyeColor: rawApp.eyeColor,
      earTrait: VALID_EAR_TRAITS.has(rawApp.earTrait) ? rawApp.earTrait : 'default',
      accessory: VALID_ACCESSORIES.has(rawApp.accessory) ? rawApp.accessory : 'none',
      apronColor:
        typeof rawApp.apronColor === 'string'
          ? rawApp.apronColor
          : '#FEF3C7',
    };
  } else {
    // Automatic migration of legacy human resident into a 50-catalog animal/pet variation
    migratedFromLegacy = true;
    const [picked] = pickCatalogEntriesForGenders([gender], usedCatalogIds);
    usedCatalogIds.add(picked.id);
    appearance = catalogEntryToAppearance(picked, role === 'sorveteiro');
    resolvedName = picked.name;
  }

  const workSchedule = sanitizeWorkSchedule(obj.workSchedule);
  const currentWindowId = getWindowIdForTime(nowMs);
  const rawRoll = obj.parkRoll;
  const parkRoll: CityResidentParkRoll =
    rawRoll &&
    typeof rawRoll === 'object' &&
    typeof rawRoll.windowId === 'number' &&
    typeof rawRoll.windowEndsAt === 'number' &&
    typeof rawRoll.inPark === 'boolean'
      ? {
          windowId: rawRoll.windowId,
          windowEndsAt: rawRoll.windowEndsAt,
          inPark: rawRoll.inPark,
          offParkState: rawRoll.offParkState === 'working' ? 'working' : 'at_home',
        }
      : {
          windowId: currentWindowId,
          windowEndsAt: getWindowEndForId(currentWindowId),
          inPark: Math.random() < RESIDENT_PARK_SPAWN_CHANCE,
          offParkState: computeCoherentOffParkState(
            { role, dayOffWeekday, workSchedule },
            new Date(nowMs)
          ),
        };

  const history: CityResidentInteractionRecord[] = Array.isArray(obj.interactionHistory)
    ? obj.interactionHistory
        .filter(
          (rec): rec is CityResidentInteractionRecord =>
            Boolean(
              rec &&
                typeof rec === 'object' &&
                typeof rec.id === 'string' &&
                typeof rec.summary === 'string' &&
                typeof rec.timestamp === 'number'
            )
        )
        .slice(0, 30)
    : [];

  const resolvedId =
    typeof obj.id === 'string' && obj.id
      ? obj.id
      : `resident-${fallbackIndex + 1}-${nowMs.toString(36)}`;

  const resolvedRel: CityResidentRelationshipAxes = {
    friendship: clampAxis(obj.relationship?.friendship),
    romance: clampAxis(obj.relationship?.romance),
    hostility: clampAxis(obj.relationship?.hostility),
    trust: clampAxis(obj.relationship?.trust),
    sympathy: clampAxis(obj.relationship?.sympathy),
  };

  const validMilestones = new Set<SocialMilestoneId>([
    'melhor_amigo',
    'namorado',
    'conjuge',
    'inimigo',
  ]);
  const inferredMilestones: SocialMilestoneId[] = [];
  if (resolvedRel.friendship >= 80) inferredMilestones.push('melhor_amigo');
  if (resolvedRel.romance >= 70) inferredMilestones.push('namorado');
  if (resolvedRel.romance >= 90) inferredMilestones.push('conjuge');
  if (resolvedRel.hostility >= 65) inferredMilestones.push('inimigo');

  const rawStats = obj.socialStats as Partial<CityResidentSocialStats> | undefined;
  const socialStats: CityResidentSocialStats = {
    workTalkCount:
      typeof rawStats?.workTalkCount === 'number' && Number.isFinite(rawStats.workTalkCount)
        ? Math.max(0, Math.floor(rawStats.workTalkCount))
        : 0,
    funnyCount:
      typeof rawStats?.funnyCount === 'number' && Number.isFinite(rawStats.funnyCount)
        ? Math.max(0, Math.floor(rawStats.funnyCount))
        : 0,
    deepTalkCount:
      typeof rawStats?.deepTalkCount === 'number' && Number.isFinite(rawStats.deepTalkCount)
        ? Math.max(0, Math.floor(rawStats.deepTalkCount))
        : 0,
    romanticCount:
      typeof rawStats?.romanticCount === 'number' && Number.isFinite(rawStats.romanticCount)
        ? Math.max(0, Math.floor(rawStats.romanticCount))
        : 0,
    conflictCount:
      typeof rawStats?.conflictCount === 'number' && Number.isFinite(rawStats.conflictCount)
        ? Math.max(0, Math.floor(rawStats.conflictCount))
        : 0,
    ignoreCount:
      typeof rawStats?.ignoreCount === 'number' && Number.isFinite(rawStats.ignoreCount)
        ? Math.max(0, Math.floor(rawStats.ignoreCount))
        : 0,
    outingCount:
      typeof rawStats?.outingCount === 'number' && Number.isFinite(rawStats.outingCount)
        ? Math.max(0, Math.floor(rawStats.outingCount))
        : 0,
    dateCount:
      typeof rawStats?.dateCount === 'number' && Number.isFinite(rawStats.dateCount)
        ? Math.max(0, Math.floor(rawStats.dateCount))
        : 0,
    lastInteractionAt:
      typeof rawStats?.lastInteractionAt === 'number' && Number.isFinite(rawStats.lastInteractionAt)
        ? rawStats.lastInteractionAt
        : undefined,
    recentActionIds: Array.isArray(rawStats?.recentActionIds)
      ? rawStats.recentActionIds.filter((s): s is string => typeof s === 'string').slice(0, 6)
      : [],
    sessionInteractionCount:
      typeof rawStats?.sessionInteractionCount === 'number' &&
      Number.isFinite(rawStats.sessionInteractionCount)
        ? Math.max(0, Math.floor(rawStats.sessionInteractionCount))
        : 0,
    socialSaturation:
      typeof rawStats?.socialSaturation === 'number' && Number.isFinite(rawStats.socialSaturation)
        ? Math.max(0, Math.min(100, Math.round(rawStats.socialSaturation)))
        : 0,
    socialCooldownUntil:
      typeof rawStats?.socialCooldownUntil === 'number' &&
      Number.isFinite(rawStats.socialCooldownUntil) &&
      rawStats.socialCooldownUntil > nowMs
        ? rawStats.socialCooldownUntil
        : undefined,
    unlockedMilestones: Array.isArray(rawStats?.unlockedMilestones)
      ? Array.from(
          new Set([
            ...rawStats.unlockedMilestones.filter((m): m is SocialMilestoneId =>
              validMilestones.has(m as SocialMilestoneId)
            ),
            ...inferredMilestones,
          ])
        )
      : inferredMilestones,
    curtirADoisCount:
      typeof rawStats?.curtirADoisCount === 'number' && Number.isFinite(rawStats.curtirADoisCount)
        ? Math.max(0, Math.floor(rawStats.curtirADoisCount))
        : 0,
  };

  const rawCohab = obj.cohabitation as Partial<CityResidentCohabitationMeta> | undefined;
  const cohabitation: CityResidentCohabitationMeta = {
    requiredHouseLevel: 3,
    cohabiting: Boolean(rawCohab?.cohabiting),
    futureMoveInNote:
      typeof rawCohab?.futureMoveInNote === 'string' && rawCohab.futureMoveInNote
        ? rawCohab.futureMoveInNote
        : createDefaultCohabitationMeta().futureMoveInNote,
    householdBondContext:
      rawCohab?.householdBondContext === 'irmaos' ||
      rawCohab?.householdBondContext === 'casal' ||
      rawCohab?.householdBondContext === 'melhores_amigos'
        ? rawCohab.householdBondContext
        : null,
  };

  const rawBond = obj.householdBond as Partial<CityResidentHouseholdBond> | null | undefined;
  const householdBond: CityResidentHouseholdBond | null =
    rawBond &&
    typeof rawBond === 'object' &&
    (rawBond.bondType === 'irmaos' ||
      rawBond.bondType === 'casal' ||
      rawBond.bondType === 'melhores_amigos') &&
    Array.isArray(rawBond.housemateIds)
      ? {
          bondType: rawBond.bondType,
          bondLabel:
            typeof rawBond.bondLabel === 'string' && rawBond.bondLabel
              ? rawBond.bondLabel
              : HOUSEHOLD_BOND_META[rawBond.bondType].labelMixed,
          housemateIds: rawBond.housemateIds.filter((id): id is string => typeof id === 'string'),
        }
      : null;

  const hasValidAge =
    typeof obj.age === 'number' &&
    Number.isFinite(obj.age) &&
    obj.age >= 18 &&
    obj.age <= 110;
  const resolvedAge = hasValidAge
    ? Math.round(obj.age as number)
    : generateResidentAge(`${resolvedId}-${resolvedName}-${appearance.catalogId}`);
  if (!hasValidAge) {
    migratedFromLegacy = true;
  }

  const rawPersonality = obj.personality as Partial<CityResidentPersonality> | undefined;
  const validArch = new Set<ResidentPersonalityArchetype>([
    'intelectual',
    'zoeiro',
    'carinhoso',
    'fofoqueiro',
    'serio',
    'reservado',
    'romantico',
    'amigavel',
    'rabugento',
    'curioso',
  ]);
  const personality: CityResidentPersonality =
    rawPersonality &&
    typeof rawPersonality === 'object' &&
    typeof rawPersonality.archetype === 'string' &&
    validArch.has(rawPersonality.archetype as ResidentPersonalityArchetype) &&
    typeof rawPersonality.label === 'string'
      ? {
          archetype: rawPersonality.archetype as ResidentPersonalityArchetype,
          label: rawPersonality.label,
          emoji: typeof rawPersonality.emoji === 'string' ? rawPersonality.emoji : '🐾',
          bioHint: typeof rawPersonality.bioHint === 'string' ? rawPersonality.bioHint : '',
          gossipStance:
            rawPersonality.gossipStance === 'loves' || rawPersonality.gossipStance === 'hates'
              ? rawPersonality.gossipStance
              : 'normal',
          jokesPreference:
            rawPersonality.jokesPreference === 'loves' ||
            rawPersonality.jokesPreference === 'dislikes'
              ? rawPersonality.jokesPreference
              : 'neutral',
          directFlirtPreference:
            rawPersonality.directFlirtPreference === 'loves' ||
            rawPersonality.directFlirtPreference === 'dislikes'
              ? rawPersonality.directFlirtPreference
              : 'neutral',
          exaggeratedComplimentPreference:
            rawPersonality.exaggeratedComplimentPreference === 'loves' ||
            rawPersonality.exaggeratedComplimentPreference === 'dislikes'
              ? rawPersonality.exaggeratedComplimentPreference
              : 'neutral',
          deepTalkPreference:
            rawPersonality.deepTalkPreference === 'loves' ||
            rawPersonality.deepTalkPreference === 'dislikes'
              ? rawPersonality.deepTalkPreference
              : 'neutral',
        }
      : buildResidentPersonality(
          `${resolvedId}-${resolvedName}-${appearance.catalogId}`,
          gender
        );

  const isTouristVisitor = Boolean(obj.isTouristVisitor);
  const resolvedHouseId = isTouristVisitor
    ? 'tourist'
    : typeof obj.futureHomeHouseId === 'string' &&
        (FUTURE_HOUSE_IDS.includes(obj.futureHomeHouseId) ||
          (obj.futureHomeHouseId === 'house-1' && Boolean(cohabitation?.cohabiting)))
      ? obj.futureHomeHouseId
      : FUTURE_HOUSE_IDS[fallbackIndex % FUTURE_HOUSE_IDS.length];

  return {
    migratedFromLegacy,
    resident: {
      id: resolvedId,
      name: resolvedName,
      gender,
      age: resolvedAge,
      role: isTouristVisitor ? 'morador' : role,
      dayOffWeekday,
      appearance,
      personality,
      hasMet: Boolean(obj.hasMet),
      firstMetAt:
        typeof obj.firstMetAt === 'number' && Number.isFinite(obj.firstMetAt)
          ? obj.firstMetAt
          : undefined,
      lastGreetedAt:
        typeof obj.lastGreetedAt === 'number' && Number.isFinite(obj.lastGreetedAt)
          ? obj.lastGreetedAt
          : undefined,
      greetCount:
        typeof obj.greetCount === 'number' && Number.isFinite(obj.greetCount)
          ? Math.max(0, Math.floor(obj.greetCount))
          : 0,
      iceCreamsBought:
        typeof obj.iceCreamsBought === 'number' && Number.isFinite(obj.iceCreamsBought)
          ? Math.max(0, Math.floor(obj.iceCreamsBought))
          : 0,
      relationship: resolvedRel,
      socialStats,
      cohabitation,
      interactionHistory: history,
      parkRoll,
      romanticPartnerResidentId:
        typeof obj.romanticPartnerResidentId === 'string' && obj.romanticPartnerResidentId
          ? obj.romanticPartnerResidentId
          : null,
      relationshipStatusRevealed: Boolean(obj.relationshipStatusRevealed),
      isTouristVisitor,
      touristOriginCity:
        typeof obj.touristOriginCity === 'string' && obj.touristOriginCity
          ? obj.touristOriginCity
          : undefined,
      unlockedPhoneContact: Boolean(obj.unlockedPhoneContact),
      parkOverrideUntil:
        typeof obj.parkOverrideUntil === 'number' &&
        Number.isFinite(obj.parkOverrideUntil) &&
        obj.parkOverrideUntil > nowMs
          ? obj.parkOverrideUntil
          : undefined,
      futureHomeHouseId: resolvedHouseId,
      householdBond: isTouristVisitor ? null : householdBond,
      workSchedule: isTouristVisitor ? undefined : workSchedule,
      futureJobMeta:
        obj.futureJobMeta && typeof obj.futureJobMeta === 'object'
          ? {
              occupationLabel:
                typeof obj.futureJobMeta.occupationLabel === 'string' &&
                obj.futureJobMeta.occupationLabel
                  ? obj.futureJobMeta.occupationLabel
                  : isTouristVisitor
                    ? 'Turista Visitante'
                    : role === 'sorveteiro'
                      ? 'Sorveteiro do Parque'
                      : 'Morador do Bairro',
              canOfferPartTimeGig: isTouristVisitor ? false : Boolean(obj.futureJobMeta.canOfferPartTimeGig),
              gigId:
                typeof obj.futureJobMeta.gigId === 'string'
                  ? obj.futureJobMeta.gigId
                  : undefined,
            }
          : {
              occupationLabel: isTouristVisitor
                ? 'Turista Visitante'
                : role === 'sorveteiro'
                  ? 'Sorveteiro do Parque'
                  : 'Morador do Bairro',
              canOfferPartTimeGig: !isTouristVisitor && role === 'sorveteiro',
              gigId:
                !isTouristVisitor && role === 'sorveteiro'
                  ? ICE_CREAM_CART_META.futureGigReady.gigId
                  : undefined,
            },
    },
  };
}

function repairWorkplaceSchedules(residents: CityResident[]): {
  repaired: CityResident[];
  changed: boolean;
} {
  let changed = false;
  let vendorFound = false;
  const nonVendorTpls = pickDistinct(
    NON_VENDOR_WORKPLACE_TEMPLATES,
    NON_VENDOR_WORKPLACE_TEMPLATES.length
  );
  // Filter out templates already validly assigned so we only fill missing roles
  const usedSlots = new Set<string>();
  const templateKey = (s: {
    venueId: CityWorkplaceVenueId;
    startHour: number;
    cafeteriaSlotIndex?: number;
  }) => `${s.venueId}:${s.cafeteriaSlotIndex ?? s.startHour}`;

  for (const r of residents) {
    if (r.isTouristVisitor) continue;
    if (r.role === 'sorveteiro') {
      if (!vendorFound) {
        vendorFound = true;
      }
      continue;
    }
    if (r.workSchedule && r.workSchedule.venueId !== 'parque') {
      usedSlots.add(templateKey(r.workSchedule));
    }
  }

  const remainingTpls = nonVendorTpls.filter(
    (tpl) => !usedSlots.has(templateKey(tpl))
  );
  let fallbackTplCursor = 0;

  const repaired = residents.map((res, idx) => {
    if (res.isTouristVisitor) {
      return res;
    }
    if (res.role === 'sorveteiro') {
      if (res.workSchedule?.venueId === 'parque') {
        return res;
      }
      changed = true;
      return {
        ...res,
        workSchedule: templateToWorkSchedule(VENDOR_WORKPLACE_TEMPLATE),
        futureJobMeta: {
          occupationLabel: VENDOR_WORKPLACE_TEMPLATE.occupationLabel,
          canOfferPartTimeGig: true,
          gigId: ICE_CREAM_CART_META.futureGigReady.gigId,
        },
      };
    }

    if (res.workSchedule && res.workSchedule.venueId !== 'parque') {
      return res;
    }

    changed = true;
    const tpl =
      remainingTpls[fallbackTplCursor++] ??
      nonVendorTpls[idx % nonVendorTpls.length];
    const dayOffWeekday = tpl.allowedDaysOff.includes(res.dayOffWeekday)
      ? res.dayOffWeekday
      : pickRandom(tpl.allowedDaysOff);
    return {
      ...res,
      dayOffWeekday,
      workSchedule: templateToWorkSchedule(tpl),
      futureJobMeta: {
        occupationLabel: tpl.occupationLabel,
        canOfferPartTimeGig: tpl.canOfferPartTimeGig,
        gigId: tpl.gigId,
      },
    };
  });

  return { repaired, changed };
}

function upgradeLegacyResidentsToPhase2B(
  existingThree: CityResident[],
  usedCatalogIds: Set<string>,
  nowMs: number
): CityResidentsSaveState {
  const needed = Math.max(0, TARGET_CITY_RESIDENTS_COUNT - existingThree.length);
  const existingFemales = existingThree.filter((r) => r.gender === 'feminino').length;
  const targetFemales = Math.ceil(TARGET_CITY_RESIDENTS_COUNT / 2);
  const extraFemalesNeeded = Math.max(0, Math.min(needed, targetFemales - existingFemales));
  const extraGenders: ResidentGender[] = [];
  for (let i = 0; i < needed; i++) {
    extraGenders.push(i < extraFemalesNeeded ? 'feminino' : 'masculino');
  }

  const extraEntries = pickCatalogEntriesForGenders(
    pickDistinct(extraGenders, extraGenders.length),
    usedCatalogIds
  );
  const houseSlots = allocateNeighborhoodLots(TARGET_CITY_RESIDENTS_COUNT);
  const nonVendorTemplates = pickDistinct(
    NON_VENDOR_WORKPLACE_TEMPLATES,
    NON_VENDOR_WORKPLACE_TEMPLATES.length
  );

  // Preserve sorveteiro role on existing vendor; assign remaining templates across others
  let hasVendor = existingThree.some((r) => r.role === 'sorveteiro');
  let nonVendorCursor = 0;

  const updatedExisting = existingThree.map((res, idx) => {
    const isVendor = res.role === 'sorveteiro';
    const tpl = isVendor
      ? VENDOR_WORKPLACE_TEMPLATE
      : nonVendorTemplates[nonVendorCursor++ % nonVendorTemplates.length];
    const dayOffWeekday = tpl.allowedDaysOff.includes(res.dayOffWeekday)
      ? res.dayOffWeekday
      : pickRandom(tpl.allowedDaysOff);
    const workSchedule = templateToWorkSchedule(tpl);
    return {
      ...res,
      age: res.age ?? generateResidentAge(`${res.id}-${res.name}`),
      personality:
        res.personality ??
        buildResidentPersonality(
          `${res.id}-${res.name}-${res.appearance.catalogId}`,
          res.gender
        ),
      futureHomeHouseId: houseSlots[idx] ?? res.futureHomeHouseId,
      workSchedule,
      futureJobMeta: {
        occupationLabel: tpl.occupationLabel,
        canOfferPartTimeGig: tpl.canOfferPartTimeGig,
        gigId: tpl.gigId,
      },
    };
  });

  const extraResidents = extraEntries.map((entry, offset): CityResident => {
    const idx = existingThree.length + offset;
    const isVendor = !hasVendor && offset === 0;
    if (isVendor) hasVendor = true;
    const tpl = isVendor
      ? VENDOR_WORKPLACE_TEMPLATE
      : nonVendorTemplates[nonVendorCursor++ % nonVendorTemplates.length];
    const dayOffWeekday = pickRandom(tpl.allowedDaysOff);
    const workSchedule = templateToWorkSchedule(tpl);
    const resId = `resident-${idx + 1}-${nowMs.toString(36)}`;
    const appearance = catalogEntryToAppearance(entry, isVendor);
    return {
      id: resId,
      name: entry.name,
      gender: entry.gender,
      age: generateResidentAge(),
      role: tpl.role,
      dayOffWeekday,
      appearance,
      personality: buildResidentPersonality(
        `${resId}-${entry.name}-${appearance.catalogId}`,
        entry.gender
      ),
      hasMet: false,
      greetCount: 0,
      iceCreamsBought: 0,
      relationship: {
        friendship: 0,
        romance: 0,
        hostility: 0,
        trust: 0,
        sympathy: 0,
      },
      socialStats: createDefaultSocialStats(),
      cohabitation: createDefaultCohabitationMeta(),
      interactionHistory: [],
      parkRoll: createInitialParkRoll(
        { role: tpl.role, dayOffWeekday, workSchedule },
        nowMs
      ),
      futureHomeHouseId: houseSlots[idx] ?? FUTURE_HOUSE_IDS[idx % FUTURE_HOUSE_IDS.length],
      householdBond: null,
      workSchedule,
      futureJobMeta: {
        occupationLabel: tpl.occupationLabel,
        canOfferPartTimeGig: tpl.canOfferPartTimeGig,
        gigId: tpl.gigId,
      },
    };
  });

  const combined = [...updatedExisting, ...extraResidents];
  const households = buildHouseholdsMap(combined);
  const residents = attachHouseholdBondsToResidents(combined, households);
  return {
    version: 2,
    generatedAt: nowMs,
    residents,
    households,
  };
}

function ensureAllNpcHousesPopulatedAndExpanded(
  existing: CityResident[],
  usedCatalogIds: Set<string>,
  nowMs: number
): { residents: CityResident[]; changed: boolean } {
  const npcHouses = CITY_HOUSES.filter((h) => h.ownerType === 'npc');
  const occupancyCounts = new Map<string, number>();
  for (const h of npcHouses) occupancyCounts.set(h.id, 0);

  const localResidents = existing.filter((r) => !r.isTouristVisitor);
  for (const r of localResidents) {
    if (occupancyCounts.has(r.futureHomeHouseId)) {
      occupancyCounts.set(
        r.futureHomeHouseId,
        (occupancyCounts.get(r.futureHomeHouseId) ?? 0) + 1
      );
    }
  }

  const emptyHouseIds = npcHouses
    .filter((h) => (occupancyCounts.get(h.id) ?? 0) === 0)
    .map((h) => h.id);

  const spareCapacity = npcHouses.reduce(
    (sum, h) => sum + Math.max(0, h.maxCapacity - (occupancyCounts.get(h.id) ?? 0)),
    0
  );

  const desiredExtra = Math.max(
    emptyHouseIds.length,
    TARGET_CITY_RESIDENTS_COUNT - localResidents.length
  );
  const toAddCount = Math.min(spareCapacity, Math.max(0, desiredExtra));

  if (toAddCount <= 0) {
    return { residents: existing, changed: false };
  }

  // Build target house assignments: empty houses first, then houses with spare capacity
  const targetHouseIds: string[] = [];
  for (const hid of emptyHouseIds) {
    if (targetHouseIds.length >= toAddCount) break;
    targetHouseIds.push(hid);
    occupancyCounts.set(hid, (occupancyCounts.get(hid) ?? 0) + 1);
  }

  const remainingHouses = pickDistinct(npcHouses, npcHouses.length);
  let safety = 0;
  while (targetHouseIds.length < toAddCount && safety < 50) {
    safety += 1;
    let added = false;
    for (const h of remainingHouses) {
      if (targetHouseIds.length >= toAddCount) break;
      const cur = occupancyCounts.get(h.id) ?? 0;
      if (cur < h.maxCapacity) {
        targetHouseIds.push(h.id);
        occupancyCounts.set(h.id, cur + 1);
        added = true;
      }
    }
    if (!added) break;
  }

  const existingFemales = existing.filter((r) => r.gender === 'feminino').length;
  const targetFemales = Math.ceil((existing.length + toAddCount) / 2);
  const extraFemalesNeeded = Math.max(0, Math.min(toAddCount, targetFemales - existingFemales));
  const gendersToAdd: ResidentGender[] = [];
  for (let i = 0; i < toAddCount; i++) {
    gendersToAdd.push(i < extraFemalesNeeded ? 'feminino' : 'masculino');
  }

  const pickedEntries = pickCatalogEntriesForGenders(
    pickDistinct(gendersToAdd, gendersToAdd.length),
    usedCatalogIds
  );

  // Prefer workplace templates not already taken
  const usedSignatures = new Set(
    existing
      .map((r) =>
        r.workSchedule
          ? `${r.workSchedule.venueId}:${r.workSchedule.occupationLabel}`
          : ''
      )
      .filter(Boolean)
  );
  const unusedTemplates = NON_VENDOR_WORKPLACE_TEMPLATES.filter(
    (t) => !usedSignatures.has(`${t.venueId}:${t.occupationLabel}`)
  );
  const templatePool = [
    ...pickDistinct(unusedTemplates, unusedTemplates.length),
    ...pickDistinct(
      NON_VENDOR_WORKPLACE_TEMPLATES,
      NON_VENDOR_WORKPLACE_TEMPLATES.length
    ),
  ];

  const hasVendor = existing.some((r) => r.role === 'sorveteiro');

  const addedResidents: CityResident[] = pickedEntries.map((entry, offset) => {
    const idx = existing.length + offset;
    const isVendor = !hasVendor && offset === 0;
    const tpl = isVendor
      ? VENDOR_WORKPLACE_TEMPLATE
      : templatePool[offset % templatePool.length];
    const dayOffWeekday = pickRandom(tpl.allowedDaysOff);
    const workSchedule = templateToWorkSchedule(tpl);
    const resId = `resident-${idx + 1}-${nowMs.toString(36)}-${offset}`;
    const appearance = catalogEntryToAppearance(entry, isVendor);
    return {
      id: resId,
      name: entry.name,
      gender: entry.gender,
      age: generateResidentAge(),
      role: tpl.role,
      dayOffWeekday,
      appearance,
      personality: buildResidentPersonality(
        `${resId}-${entry.name}-${appearance.catalogId}`,
        entry.gender
      ),
      hasMet: false,
      greetCount: 0,
      iceCreamsBought: 0,
      relationship: {
        friendship: 0,
        romance: 0,
        hostility: 0,
        trust: 0,
        sympathy: 0,
      },
      socialStats: createDefaultSocialStats(),
      cohabitation: createDefaultCohabitationMeta(),
      interactionHistory: [],
      parkRoll: createInitialParkRoll(
        { role: tpl.role, dayOffWeekday, workSchedule },
        nowMs
      ),
      futureHomeHouseId:
        targetHouseIds[offset] ?? FUTURE_HOUSE_IDS[idx % FUTURE_HOUSE_IDS.length],
      householdBond: null,
      workSchedule,
      futureJobMeta: {
        occupationLabel: tpl.occupationLabel,
        canOfferPartTimeGig: tpl.canOfferPartTimeGig,
        gigId: tpl.gigId,
      },
    };
  });

  return {
    residents: [...existing, ...addedResidents],
    changed: true,
  };
}

export function sanitizeCityResidentsState(
  raw: unknown,
  nowMs: number = Date.now()
): { state: CityResidentsSaveState; needsPersist: boolean } {
  if (!raw || typeof raw !== 'object') {
    return { state: generateCityResidentsState(nowMs), needsPersist: true };
  }
  const obj = raw as Partial<CityResidentsSaveState>;
  if (!Array.isArray(obj.residents) || obj.residents.length < 3) {
    return { state: generateCityResidentsState(nowMs), needsPersist: true };
  }

  const usedCatalogIds = new Set<string>();
  let anyMigrated = false;

  const parsedResults = obj.residents
    .map((item, idx) => sanitizeResident(item, idx, nowMs, usedCatalogIds))
    .filter(
      (
        res
      ): res is { resident: CityResident; migratedFromLegacy: boolean } =>
        Boolean(res)
    );

  if (parsedResults.length < 3) {
    return { state: generateCityResidentsState(nowMs), needsPersist: true };
  }

  const parsed = parsedResults.map((r) => {
    if (r.migratedFromLegacy) anyMigrated = true;
    return r.resident;
  });

  // Legacy 3-resident save -> preserve all 3 and expand seamlessly
  if (parsed.length === 3) {
    const upgraded = upgradeLegacyResidentsToPhase2B(parsed, usedCatalogIds, nowMs);
    const synced = syncCityResidentsWindows(upgraded, nowMs);
    return {
      state: synced.nextState,
      needsPersist: true,
    };
  }

  let baseResidents = parsed;
  let vendorRepaired = false;
  const vendorIndices = baseResidents
    .map((r, i) => (r.role === 'sorveteiro' ? i : -1))
    .filter((i) => i >= 0);

  if (vendorIndices.length === 0) {
    const promoteIdx = baseResidents.findIndex((r) => !r.cohabitation?.cohabiting);
    const targetIdx = promoteIdx >= 0 ? promoteIdx : 0;
    const tpl = VENDOR_WORKPLACE_TEMPLATE;
    baseResidents = baseResidents.map((r, i) =>
      i === targetIdx
        ? {
            ...r,
            role: 'sorveteiro',
            workSchedule: templateToWorkSchedule(tpl),
            futureJobMeta: {
              occupationLabel: tpl.occupationLabel,
              canOfferPartTimeGig: true,
              gigId: tpl.gigId,
            },
          }
        : r
    );
    vendorRepaired = true;
  } else if (vendorIndices.length > 1) {
    const keepIdx = vendorIndices[0];
    baseResidents = baseResidents.map((r, i) =>
      r.role === 'sorveteiro' && i !== keepIdx
        ? {
            ...r,
            role: 'morador',
            workSchedule: undefined,
          }
        : r
    );
    vendorRepaired = true;
  }

  const { repaired: withSchedules, changed: schedulesRepaired } =
    repairWorkplaceSchedules(baseResidents);
  const { residents: expandedResidents, changed: expandedCity } =
    ensureAllNpcHousesPopulatedAndExpanded(withSchedules, usedCatalogIds, nowMs);

  const households = buildHouseholdsMap(expandedResidents);
  const withBonds = attachHouseholdBondsToResidents(expandedResidents, households);
  const shouldSeedCrossRomances =
    !obj.crossHouseRomancesSeeded &&
    !withBonds.some((r) => Boolean(r.romanticPartnerResidentId));
  const finalResidents = shouldSeedCrossRomances
    ? assignCrossHouseRomances(withBonds)
    : withBonds;

  const base: CityResidentsSaveState = {
    version: 3,
    generatedAt:
      typeof obj.generatedAt === 'number' && Number.isFinite(obj.generatedAt)
        ? obj.generatedAt
        : nowMs,
    residents: finalResidents,
    households,
    crossHouseRomancesSeeded: true,
  };

  const synced = syncCityResidentsWindows(base, nowMs);
  return {
    state: synced.nextState,
    needsPersist:
      anyMigrated ||
      vendorRepaired ||
      schedulesRepaired ||
      expandedCity ||
      shouldSeedCrossRomances ||
      obj.version !== 3 ||
      synced.changed,
  };
}

/**
 * Anti-exploit 30-minute real-time window evaluator.
 * Never re-rolls a resident's park presence inside the same 30-minute window.
 */
export function syncCityResidentsWindows(
  state: CityResidentsSaveState,
  nowMs: number = Date.now()
): { nextState: CityResidentsSaveState; changed: boolean } {
  const currentWindowId = getWindowIdForTime(nowMs);
  const currentWindowEndsAt = getWindowEndForId(currentWindowId);
  const nowDate = new Date(nowMs);
  let changed = false;

  const updated = state.residents.map((resident) => {
    if (resident.isTouristVisitor) {
      return resident;
    }
    const roll = resident.parkRoll;
    if (
      roll &&
      roll.windowId === currentWindowId &&
      nowMs < roll.windowEndsAt
    ) {
      return resident;
    }

    changed = true;
    const nextInPark = Math.random() < RESIDENT_PARK_SPAWN_CHANCE;
    const nextOffParkState = computeCoherentOffParkState(resident, nowDate);
    return {
      ...resident,
      parkRoll: {
        windowId: currentWindowId,
        windowEndsAt: currentWindowEndsAt,
        inPark: nextInPark,
        offParkState: nextOffParkState,
      },
    };
  });

  if (!changed) {
    return { nextState: state, changed: false };
  }

  return {
    nextState: {
      ...state,
      residents: updated,
    },
    changed: true,
  };
}

export function isVendorOnCartSchedule(
  resident: Pick<CityResident, 'role' | 'dayOffWeekday'>,
  nowDate: Date = new Date()
): boolean {
  if (resident.role !== 'sorveteiro') return false;
  const weekday = nowDate.getDay() as WeekdayIndex;
  const hour = nowDate.getHours();
  if (weekday === resident.dayOffWeekday) return false;
  return hour >= ICE_CREAM_CART_OPEN_HOUR && hour < ICE_CREAM_CART_CLOSE_HOUR;
}

export function getResidentParkStatus(
  resident: CityResident,
  nowDate: Date = new Date()
): ResidentLocationStatus {
  if (resident.isTouristVisitor) {
    return resident.parkRoll?.inPark ? 'strolling_park' : 'at_home';
  }
  if (isVendorOnCartSchedule(resident, nowDate)) {
    return 'at_cart';
  }
  if (isResidentOnWorkSchedule(resident, nowDate)) {
    return 'working';
  }
  if (
    typeof resident.parkOverrideUntil === 'number' &&
    resident.parkOverrideUntil > nowDate.getTime()
  ) {
    return 'strolling_park';
  }
  if (resident.parkRoll?.inPark) {
    return 'strolling_park';
  }
  return 'at_home';
}

export function getResidentStatusLabel(
  resident: CityResident,
  status: ResidentLocationStatus
): string {
  if (resident.isTouristVisitor) {
    return status === 'strolling_park'
      ? `🧳 Turista de ${resident.touristOriginCity ?? 'outra cidade'} passeando no parque`
      : `🧳 Morador(a) de ${resident.touristOriginCity ?? 'outra cidade'} (visitante)`;
  }
  if (status === 'at_cart') {
    return '🍦 Atendendo no Carrinho de Sorvetes (09h–18h)';
  }
  if (status === 'strolling_park') {
    if (resident.role === 'sorveteiro') {
      return '🌳 Passeando no parque (fora do expediente do carrinho)';
    }
    return '🐾 Passeando pelo Parque Municipal';
  }
  if (status === 'working') {
    const venue = resident.workSchedule?.venueLabel;
    const role = resident.workSchedule?.occupationLabel ?? resident.futureJobMeta.occupationLabel;
    return venue ? `💼 Em turno · ${venue} (${role})` : `💼 Em turno (${role})`;
  }
  const today = new Date().getDay() as WeekdayIndex;
  if (today === resident.dayOffWeekday) {
    return '🏠 De folga descansando em casa';
  }
  return '🏠 Descansando em casa';
}

// ============================================================================
// FASE 1B: EIXOS DE RELACIONAMENTO, VÍNCULOS DINÂMICOS & CONVITES
// ============================================================================

export function getFriendshipStage(resident: CityResident): {
  id: FriendshipStageId;
  label: string;
  emoji: string;
  nextThreshold: number | null;
} {
  const val = resident.relationship.friendship;
  if (!resident.hasMet && val < 5) {
    return { id: 'desconhecido', label: 'Desconhecido', emoji: '🌱', nextThreshold: 5 };
  }
  if (val >= 80) {
    return {
      id: 'melhor_amigo',
      label: resident.gender === 'feminino' ? 'Melhor Amiga' : 'Melhor Amigo',
      emoji: '🌟',
      nextThreshold: null,
    };
  }
  if (val >= 50) {
    return {
      id: 'amigo',
      label: resident.gender === 'feminino' ? 'Amiga' : 'Amigo',
      emoji: '💛',
      nextThreshold: 80,
    };
  }
  if (val >= 25) {
    return { id: 'colega', label: 'Colega', emoji: '🤝', nextThreshold: 50 };
  }
  return {
    id: 'conhecido',
    label: resident.gender === 'feminino' ? 'Conhecida' : 'Conhecido',
    emoji: '👋',
    nextThreshold: 25,
  };
}

export function getRomanceStage(resident: CityResident): {
  id: RomanceStageId;
  label: string;
  emoji: string;
  nextThreshold: number | null;
} {
  const val = resident.relationship.romance;
  if (val >= 90) {
    return { id: 'conjuge', label: 'Cônjuge', emoji: '💍', nextThreshold: null };
  }
  if (val >= 70) {
    return {
      id: 'namorado',
      label: resident.gender === 'feminino' ? 'Namorada' : 'Namorado',
      emoji: '💑',
      nextThreshold: 90,
    };
  }
  if (val >= 45) {
    return { id: 'ficante', label: 'Ficante', emoji: '💘', nextThreshold: 70 };
  }
  if (val >= 25) {
    return {
      id: 'interesse_romantico',
      label: 'Interesse Romântico',
      emoji: '💕',
      nextThreshold: 45,
    };
  }
  if (val >= 10) {
    return { id: 'paquera', label: 'Paquera', emoji: '✨', nextThreshold: 25 };
  }
  return { id: 'sem_interesse', label: 'Sem Interesse', emoji: '🤍', nextThreshold: 10 };
}

export function getHostilityStage(resident: CityResident): {
  id: HostilityStageId;
  label: string;
  emoji: string;
  nextThreshold: number | null;
} {
  const val = resident.relationship.hostility;
  if (val >= 65) {
    return {
      id: 'inimigo',
      label: resident.gender === 'feminino' ? 'Inimiga' : 'Inimigo',
      emoji: '💢',
      nextThreshold: null,
    };
  }
  if (val >= 35) {
    return { id: 'desafeto', label: 'Desafeto', emoji: '😒', nextThreshold: 65 };
  }
  if (val >= 15) {
    return { id: 'desgosto', label: 'Atrito Leve', emoji: '🤨', nextThreshold: 35 };
  }
  return { id: 'sem_atrito', label: 'Sem Atrito', emoji: '🕊️', nextThreshold: 15 };
}

export function getRelationshipTierLabel(resident: CityResident): string {
  if (!resident.hasMet) return 'Desconhecido';
  const hostility = getHostilityStage(resident);
  const romance = getRomanceStage(resident);
  const friendship = getFriendshipStage(resident);

  if (hostility.id === 'inimigo' || hostility.id === 'desafeto') {
    return `${hostility.emoji} ${hostility.label}`;
  }
  if (romance.id === 'conjuge' || romance.id === 'namorado' || romance.id === 'ficante') {
    return `${romance.emoji} ${romance.label}`;
  }
  if (romance.id === 'interesse_romantico' || romance.id === 'paquera') {
    return `${friendship.emoji} ${friendship.label} · ${romance.emoji} ${romance.label}`;
  }
  return `${friendship.emoji} ${friendship.label}`;
}

export function getCohabitationStatus(
  resident: CityResident,
  houseTier: HouseTier
): {
  currentHouseLevel: number;
  requiredHouseLevel: 3;
  hasHouseLevel3: boolean;
  hasRomanceStage: boolean;
  canMoveInFuture: boolean;
  statusLabel: string;
} {
  const currentHouseLevel = houseTier + 1;
  const requiredHouseLevel = resident.cohabitation?.requiredHouseLevel ?? 3;
  const hasHouseLevel3 = currentHouseLevel >= requiredHouseLevel;
  const hasRomanceStage = resident.relationship.romance >= 70; // Namorado(a) ou Cônjuge
  const canMoveInFuture = hasHouseLevel3 && hasRomanceStage && resident.relationship.hostility < 35;

  const statusLabel = resident.cohabitation?.cohabiting
    ? '🏡 Morando juntos na Casa do Pitoco'
    : canMoveInFuture
      ? '✅ Requisitos prontos para Morar Junto (Casa Nv. 3+)'
      : !hasRomanceStage && !hasHouseLevel3
        ? `🔒 Requer Namorado(a)/Cônjuge e Casa Nv. ${requiredHouseLevel}+ (atual: Nv. ${currentHouseLevel})`
        : !hasRomanceStage
          ? `💕 Casa Nv. ${currentHouseLevel} pronta! Evolua Romance até Namorado(a)/Cônjuge`
          : `🏠 Vínculo romântico pronto! Amplie a casa para Nv. ${requiredHouseLevel}+ (atual: Nv. ${currentHouseLevel})`;

  return {
    currentHouseLevel,
    requiredHouseLevel,
    hasHouseLevel3,
    hasRomanceStage,
    canMoveInFuture,
    statusLabel,
  };
}

export function getComplementaryBonds(resident: CityResident): ComplementaryBondBadge[] {
  const bonds: ComplementaryBondBadge[] = [];
  const { friendship, hostility, trust } = resident.relationship;
  const stats = resident.socialStats ?? createDefaultSocialStats();

  // 1. Colega de Trabalho / Parceiro de Bico
  const hasWorkBond =
    hostility < 45 &&
    ((resident.role === 'sorveteiro' && resident.iceCreamsBought >= 2 && friendship >= 15) ||
      (stats.workTalkCount >= 2 && friendship >= 15));
  if (hasWorkBond) {
    bonds.push({
      id: 'colega_trabalho',
      label: 'Colega de Trabalho / Parceiro de Bico',
      emoji: '💼',
      tone: 'sky',
      description: 'Trocou dicas de trabalho e parceria nos bicos do bairro.',
    });
  }

  // 2. Confidente / Parceiro de Rolê
  const hasConfidantBond =
    hostility < 40 &&
    friendship >= 35 &&
    (stats.deepTalkCount >= 1 || stats.outingCount >= 1 || trust >= 40);
  if (hasConfidantBond) {
    bonds.push({
      id: 'confidente_role',
      label: 'Confidente / Parceiro de Rolê',
      emoji: '🤝',
      tone: 'emerald',
      description: 'Compartilha segredos, desabafos e ótimos passeios pelo parque.',
    });
  }

  // 3. Rivais Amigáveis
  const hasFriendlyRivals = friendship >= 25 && hostility >= 18 && hostility < 60;
  if (hasFriendlyRivals) {
    bonds.push({
      id: 'rivais_amigaveis',
      label: 'Rivais Amigáveis',
      emoji: '⚡',
      tone: 'amber',
      description: 'Entre provocações e competições leves, existe respeito mútuo.',
    });
  }

  // 4. Desconfiança / Rixa
  const hasFeud =
    (hostility >= 28 && friendship < 25) ||
    hostility >= 45 ||
    stats.ignoreCount >= 2 ||
    stats.conflictCount >= 2;
  if (hasFeud) {
    bonds.push({
      id: 'desconfianca_rixa',
      label: 'Desconfiança / Rixa',
      emoji: '⛈️',
      tone: 'rose',
      description: 'Atritos, ignoradas ou respostas duras criaram tensão entre vocês.',
    });
  }

  return bonds;
}

export interface ResidentSocialActionDef {
  id: CityResidentSocialActionId;
  tone: Exclude<CityResidentSocialTone, 'friendly'>;
  label: string;
  emoji: string;
  description: string;
  minFriendship?: number;
  minRomance?: number;
  minHostility?: number;
  maxHostility?: number;
  requireEitherFriendOrRomance?: { friendship: number; romance: number };
  requireEitherFriendOrHostility?: { friendship: number; hostility: number };
}

export const RESIDENT_SOCIAL_ACTIONS: ResidentSocialActionDef[] = [
  // 1. Conversar (talk)
  {
    id: 'talk_day',
    tone: 'talk',
    label: 'Papo Leve sobre o Dia',
    emoji: '☀️',
    description: 'Troca ideias leves sobre como está sendo o dia.',
  },
  {
    id: 'talk_neighborhood',
    tone: 'talk',
    label: 'Falar do Bairro/Cidade',
    emoji: '🏘️',
    description: 'Comenta novidades e histórias das ruas do bairro.',
  },
  {
    id: 'talk_career',
    tone: 'talk',
    label: 'Assunto de Trabalho & Carreira',
    emoji: '💼',
    description: 'Conversa sobre rotinas, planos e experiências de trabalho.',
  },
  {
    id: 'talk_news',
    tone: 'talk',
    label: 'Contar Novidade',
    emoji: '📰',
    description: 'Compartilha algo curioso que aconteceu recentemente.',
    minFriendship: 12,
  },
  {
    id: 'talk_advice',
    tone: 'talk',
    label: 'Pedir Conselho',
    emoji: '🧭',
    description: 'Abre o jogo e pede uma opinião sincera sobre a vida.',
    minFriendship: 25,
    maxHostility: 55,
  },
  {
    id: 'talk_deep',
    tone: 'talk',
    label: 'Desabafo Profundo',
    emoji: '🫂',
    description: 'Conversa de coração aberto sobre sentimentos e planos.',
    minFriendship: 50,
    maxHostility: 45,
  },
  {
    id: 'talk_gossip',
    tone: 'talk',
    label: 'Fofocar',
    emoji: '👀',
    description: 'Sussurra os últimos comentários que andam circulando por aí.',
  },
  {
    id: 'talk_relationship_status',
    tone: 'talk',
    label: 'Perguntar sobre Relacionamento',
    emoji: '💌',
    description: 'Pergunta de forma curiosa se está solteiro(a) ou namorando alguém.',
  },
  {
    id: 'talk_apologize',
    tone: 'talk',
    label: 'Pedir Desculpas / Fazer as Pazes',
    emoji: '🕊️',
    description: 'Tenta acalmar o clima, baixar a hostilidade e reconstruir a relação.',
    minHostility: 15,
  },

  // 2. Elogiar (compliment)
  {
    id: 'compliment_style',
    tone: 'compliment',
    label: 'Elogiar Visual/Estilo',
    emoji: '✨',
    description: 'Elogia o visual caprichado e a presença marcante.',
  },
  {
    id: 'compliment_sympathy',
    tone: 'compliment',
    label: 'Elogiar Simpatia',
    emoji: '🌼',
    description: 'Destaca o jeitinho acolhedor e agradável de estar por perto.',
  },
  {
    id: 'compliment_talent',
    tone: 'compliment',
    label: 'Admirar Inteligência/Talento',
    emoji: '🧠',
    description: 'Reconhece a inteligência e o talento nas pequenas coisas.',
    minFriendship: 15,
  },
  {
    id: 'compliment_energy',
    tone: 'compliment',
    label: 'Elogiar Energia/Humor',
    emoji: '🌟',
    description: 'Comenta como o astral e a animação contagiam ao redor.',
    minFriendship: 30,
  },
  {
    id: 'compliment_best_friend',
    tone: 'compliment',
    label: 'Elogio Sincero de Melhor Amigo',
    emoji: '🏅',
    description: 'Agradece de coração pela parceria leal de sempre.',
    minFriendship: 80,
    maxHostility: 35,
  },

  // 3. Piada (funny)
  {
    id: 'funny_pun',
    tone: 'funny',
    label: 'Piada Leve/Trocadilho',
    emoji: '😄',
    description: 'Solta um trocadilho leve para arrancar um sorriso.',
  },
  {
    id: 'funny_daily',
    tone: 'funny',
    label: 'Piada de Cotidiano',
    emoji: '😂',
    description: 'Conta uma situação cômica do dia a dia.',
  },
  {
    id: 'funny_imitation',
    tone: 'funny',
    label: 'Imitação Engraçada',
    emoji: '🎭',
    description: 'Faz uma imitação divertida e cheia de trejeitos.',
    minFriendship: 20,
  },
  {
    id: 'funny_inside',
    tone: 'funny',
    label: 'Piada Interna',
    emoji: '🤭',
    description: 'Relembra aquela piada que só vocês dois entendem.',
    minFriendship: 55,
    maxHostility: 45,
  },
  {
    id: 'funny_acid',
    tone: 'funny',
    label: 'Piada Ácida',
    emoji: '😏',
    description: 'Manda uma tirada afiada cheia de ironia.',
    requireEitherFriendOrHostility: { friendship: 15, hostility: 15 },
  },

  // 4. Paquera / Romântico (romantic)
  {
    id: 'romantic_charming_look',
    tone: 'romantic',
    label: 'Olhar Charmoso',
    emoji: '😉',
    description: 'Sustenta um olhar cheio de charme e cumplicidade.',
  },
  {
    id: 'romantic_gallant',
    tone: 'romantic',
    label: 'Elogio Galanteador',
    emoji: '🌹',
    description: 'Faz um elogio galanteador com um sorriso envolvente.',
    requireEitherFriendOrRomance: { friendship: 10, romance: 5 },
    maxHostility: 45,
  },
  {
    id: 'romantic_pickup',
    tone: 'romantic',
    label: 'Cantada Leve',
    emoji: '💘',
    description: 'Arrisca uma cantada bem-humorada olhando nos olhos.',
    requireEitherFriendOrRomance: { friendship: 15, romance: 10 },
    maxHostility: 40,
  },
  {
    id: 'romantic_close_flirt',
    tone: 'romantic',
    label: 'Flertar de Pertinho',
    emoji: '💞',
    description: 'Se aproxima devagar com um flerte cheio de intenção.',
    minRomance: 22,
    maxHostility: 38,
  },
  {
    id: 'romantic_hold_hands',
    tone: 'romantic',
    label: 'Dar as Mãos / Abraço Carinhoso',
    emoji: '🫶',
    description: 'Segura as mãos com carinho e envolve em um abraço.',
    minRomance: 35,
    maxHostility: 32,
  },
  {
    id: 'romantic_kiss',
    tone: 'romantic',
    label: 'Beijo Romântico',
    emoji: '💋',
    description: 'Inclina o rosto para um beijo apaixonado.',
    minRomance: 50,
    maxHostility: 25,
  },
  {
    id: 'romantic_curtir_a_dois',
    tone: 'romantic',
    label: 'Curtir a Dois',
    emoji: '🥂',
    description: 'Convida para um momento reservado e especial a dois.',
    minFriendship: 50,
    minRomance: 75,
    maxHostility: 20,
  },

  // 5. Rude / Hostil (hostile)
  {
    id: 'hostile_snub',
    tone: 'hostile',
    label: 'Dar Patada Seca',
    emoji: '🙄',
    description: 'Responde com um corte seco e indiferente.',
  },
  {
    id: 'hostile_irony',
    tone: 'hostile',
    label: 'Ironizar / Reclamar',
    emoji: '😒',
    description: 'Solta um comentário amargo cheio de impaciência.',
  },
  {
    id: 'hostile_provoke',
    tone: 'hostile',
    label: 'Provocar',
    emoji: '😤',
    description: 'Cutuca o orgulho e testa a paciência de frente.',
  },
  {
    id: 'hostile_criticize_style',
    tone: 'hostile',
    label: 'Criticar Estilo',
    emoji: '🤨',
    description: 'Lança um olhar crítico sobre o visual e as escolhas.',
    minHostility: 15,
  },
  {
    id: 'hostile_insult',
    tone: 'hostile',
    label: 'Xingar',
    emoji: '🤬',
    description: 'Solta uma ofensa pesada sem medir palavras.',
    minHostility: 35,
  },
];

const LEGACY_ACTION_MAP: Partial<Record<CityResidentSocialActionId, CityResidentSocialActionId>> = {
  friendly_chat: 'talk_neighborhood',
  friendly_compliment: 'compliment_sympathy',
  friendly_work_tips: 'talk_career',
  friendly_confide: 'talk_deep',
  funny_joke: 'funny_daily',
  funny_tease_rival: 'funny_acid',
  romantic_flirt: 'romantic_pickup',
  romantic_gift_smile: 'romantic_hold_hands',
  romantic_date_proposal: 'romantic_kiss',
  hostile_ignore: 'hostile_snub',
};

const lastResidentLineByKey = new Map<string, string>();

function pickNonRepeatingResidentLine(key: string, candidates: string[]): string {
  if (candidates.length === 0) return '';
  if (candidates.length === 1) return candidates[0];
  const prev = lastResidentLineByKey.get(key);
  const filtered = prev ? candidates.filter((line) => line !== prev) : candidates;
  const pool = filtered.length > 0 ? filtered : candidates;
  const chosen = pool[Math.floor(Math.random() * pool.length)] ?? pool[0];
  lastResidentLineByKey.set(key, chosen);
  if (lastResidentLineByKey.size > 400) {
    const firstKey = lastResidentLineByKey.keys().next().value;
    if (firstKey) lastResidentLineByKey.delete(firstKey);
  }
  return chosen;
}

function getPlayerSocialLine(
  actionId: CityResidentSocialActionId,
  residentId: string,
  residentName: string,
  safePet: string,
  adultMode: boolean
): string {
  const key = `player:${residentId}:${actionId}`;
  const pools: Partial<Record<CityResidentSocialActionId, string[]>> = {
    talk_day: [
      `Ei, ${residentName}! Como está indo o seu dia hoje?`,
      `Eu e ${safePet} passamos por aqui para saber como você está hoje!`,
      `Dia agitado ou tranquilo por aí, ${residentName}?`,
      `Que tal trocar uma ideia rápida sobre como está o dia hoje?`,
    ],
    talk_neighborhood: [
      `Você viu como a rua e o bairro estão movimentados hoje, ${residentName}?`,
      `Eu e ${safePet} adoramos caminhar por aqui e descobrir cantinhos novos da cidade.`,
      `Tem alguma novidade boa acontecendo aqui pela vizinhança?`,
      `Sabe o que eu estava reparando hoje no bairro? Cada esquina tem uma história!`,
    ],
    talk_career: [
      `Como andam os trabalhos e turnos por aí, ${residentName}?`,
      `${safePet} tem se esforçado bastante nos bicos — e você, como anda a rotina?`,
      `Queria trocar uma ideia contigo sobre metas, trabalho e carreira!`,
      `Você prefere turnos mais tranquilos ou aquela correria produtiva do dia a dia?`,
    ],
    talk_news: [
      `Nem te conto a novidade que aconteceu com a gente hoje, ${residentName}!`,
      `Ei, preciso te contar uma coisa curiosa que rolou recentemente!`,
      `Olha só o que ${safePet} aprontou hoje mais cedo, você vai gostar de saber!`,
      `Trouxe uma atualização fresquinha pra te contar hoje!`,
    ],
    talk_advice: [
      `${residentName}, queria muito ouvir um conselho sincero seu sobre a vida.`,
      `Posso abrir o jogo e pedir sua opinião sobre uma decisão importante?`,
      `Confio no seu ponto de vista — o que você faria no meu lugar?`,
      `Às vezes é bom ouvir quem a gente confia... me dá uma luz, ${residentName}?`,
    ],
    talk_deep: [
      `${residentName}, posso conversar de coração aberto com você por um instante?`,
      `Tem momentos em que a gente só precisa desabafar com quem entende de verdade.`,
      `Eu e ${safePet} sentimos que podemos falar sobre planos e sentimentos contigo sem filtro.`,
      `Queria compartilhar algo mais profundo sobre o que tenho sentido ultimamente.`,
    ],
    talk_gossip: [
      `Psiu, ${residentName}... você ficou sabendo do último comentário do bairro?`,
      `Chega mais perto que eu trouxe um babado daqueles pra gente comentar!`,
      `Não espalha, mas escutei uma história curiosa circulando por aí hoje...`,
      `Você ouviu o que andaram falando perto da praça ontem?`,
    ],
    talk_relationship_status: [
      `Posso fazer uma pergunta indiscreta, ${residentName}? Seu coração tá ocupado ou livre?`,
      `Fiquei curioso(a): você está namorando alguém aqui do bairro ou está solteiro(a)?`,
      `Ei, por curiosidade... tem algum romance acontecendo na sua vida agora?`,
      `Desculpa a pergunta direta, mas você anda solteiro(a) ou comprometido(a)?`,
    ],
    talk_apologize: [
      `${residentName}, desculpa pelo jeito que eu falei antes. Quero fazer as pazes numa boa.`,
      `Eu sei que vacilei contigo antes... vamos zerar esse climão e recomeçar?`,
      `Passando aqui para pedir desculpas sinceras. Não quero ficar brigado(a) com você.`,
      `${safePet} e eu viemos em paz — desculpa pelos atritos passados, ${residentName}.`,
    ],
    compliment_style: [
      `Uau, ${residentName}, seu visual hoje está simplesmente impecável!`,
      `Eu e ${safePet} reparamos na hora: você tem um estilo único!`,
      `Caprichou demais na produção hoje, hein? Combinou super contigo!`,
      `Cada detalhe do seu visual passa muita personalidade!`,
    ],
    compliment_sympathy: [
      `Você tem uma energia tão leve e acolhedora que dá gosto conversar, ${residentName}!`,
      `O dia sempre fica melhor quando a gente esbarra com alguém simpático assim como você.`,
      `É muito bom estar perto de você — seu jeitinho deixa todo mundo à vontade!`,
      `Obrigado por ser sempre tão agradável com a gente, ${residentName}!`,
    ],
    compliment_talent: [
      `Admiro demais a sua inteligência e a facilidade com que você resolve as coisas!`,
      `Dá pra ver de longe o talento que você tem no que faz, ${residentName}.`,
      `Você manda muito bem! Sempre aprendo alguma coisa boa observando você.`,
      `Que habilidade incrível a sua — merece muito reconhecimento!`,
    ],
    compliment_energy: [
      `Esse seu astral lá em cima contagia o quarteirão inteiro, ${residentName}!`,
      `Como você consegue manter esse humor brilhante mesmo nos dias corridos?`,
      `Sua empolgação anima até ${safePet} na hora!`,
      `Que energia boa você transmite hoje — impossível não sorrir perto de você!`,
    ],
    compliment_best_friend: [
      `${residentName}, obrigado de verdade por ser uma amizade tão leal em todos os momentos.`,
      `Ter você como melhor amigo(a) faz toda diferença na nossa rotina aqui na cidade.`,
      `Eu e ${safePet} sabemos que podemos contar contigo pro que der e vier!`,
      `Poucas amizades são tão verdadeiras quanto a nossa, ${residentName}.`,
    ],
    funny_pun: [
      `Sabe o que o cachorro foi fazer no espaço? Ver a Lua... au-astronauta!`,
      `Por que o lápis nunca fica de mau humor? Porque ele sempre tem uma boa ponta!`,
      `Qual é o café favorito de quem trabalha muito? O espresso de última hora!`,
      `Sabe por que o relógio foi ao parque? Pra passar o tempo com a gente!`,
      `O que a nuvem disse pro sol no fim de tarde? "Deixa comigo que eu cubro esse turno!"`,
    ],
    funny_daily: [
      `Hoje eu tentei sair estiloso(a) de casa e quase tropecei no próprio tapete na porta!`,
      `Você já tentou falar sério enquanto ${safePet} faz cara de pidão? Impossível não rir!`,
      `Outro dia fui comprar pão e esqueci metade do caminho pensando no almoço.`,
      `Toda vez que acho que organizei o dia, aparece um imprevisto engraçado na calçada!`,
    ],
    funny_imitation: [
      `Olha só eu imitando a cara de quem acorda segunda-feira sem café! *careta exagerada*`,
      `Quer ver minha imitação do pessoal correndo quando começa a garoar no parque?`,
      `Atenção pro teatro: eu e ${safePet} em "O Vizinho Procurando as Chaves"!`,
      `Segura essa imitação dramática de novela bem no meio da conversa!`,
    ],
    funny_inside: [
      `Lembra daquela nossa cena épica da última vez? Toda vez que penso nisso eu rio sozinho(a)!`,
      `Só a gente entende o código secreto daquela história que rolou no parque!`,
      `Basta um olhar que você já sabe exatamente de qual momento hilário eu tô falando, né?`,
      `Essa piada interna nossa nunca perde a graça, sério!`,
    ],
    funny_acid: [
      `Tem gente no bairro que se acha a última bolacha do pacote, mas tá mais pra farelo esquecido.`,
      `Adoro quando alguém diz "foi sem querer" pela quarta vez na mesma semana, né?`,
      `Se paciência fosse moeda, metade da rua já tava no cheque especial hoje!`,
      `Sorrir por educação é uma arte que exige muito treino nessa cidade!`,
    ],
    romantic_charming_look: [
      `*sustenta um olhar envolvente com um sorriso de canto*`,
      `Não adianta disfarçar... eu notei você olhando pra cá também, ${residentName}.`,
      `*olha bem nos olhos por alguns segundos sem quebrar o clima*`,
      `Esse brilho no olhar diz muito mais do que qualquer frase pronta...`,
    ],
    romantic_gallant: [
      `Sabe que você fica ainda mais irresistível com esse sorriso, ${residentName}?`,
      `O parque inteiro pode estar movimentado, mas meus olhos só encontram você.`,
      `Poucas pessoas têm esse charme natural que você carrega sem nem fazer força.`,
      `Cada vez que te vejo, parece que o dia ganha uma cor mais bonita.`,
    ],
    romantic_pickup: [
      `Seu nome é Wi-Fi? Porque eu senti uma conexão instantânea quando cheguei perto!`,
      `Se beleza desse XP, você já tava no nível máximo faz tempo, ${residentName}.`,
      `Não sou fotógrafo(a), mas já consigo imaginar nós dois juntos no próximo passeio!`,
      `Você tem mapa? Porque me perdi totalmente nesse seu sorriso hoje.`,
    ],
    romantic_close_flirt: [
      `*dá um passo mais perto e baixa a voz* Gosto muito quando a gente fica assim sem pressa...`,
      `Chegar pertinho de você assim muda o clima do meu dia inteiro, ${residentName}.`,
      `*sorri de pertinho* Será que você sente essa mesma faísca que eu sinto agora?`,
      `Adoro provocar esse sorriso tímido em você de pertinho assim.`,
    ],
    romantic_hold_hands: [
      `*segura suas mãos com carinho e puxa para um abraço demorado*`,
      `Vem cá... não queria soltar sua mão tão cedo hoje, ${residentName}.`,
      `*entrelaça os dedos nos seus e encosta a testa com carinho*`,
      `Um abraço apertado seu resolve qualquer cansaço do meu dia.`,
    ],
    romantic_kiss: [
      `*inclina o rosto devagar e dá um beijo apaixonado em ${residentName}*`,
      `Não resisti a esse momento... *beija com ternura e paixão*`,
      `*puxa pela cintura e sela um beijo inesquecível*`,
      `Cada beijo nosso parece o primeiro de tão intenso, ${residentName}.`,
    ],
    romantic_curtir_a_dois: [
      `${residentName}, que tal um momento só nosso longe de todo mundo agora?`,
      `Vem comigo... quero aproveitar um instante reservado e especial a dois contigo.`,
      `Deixa o mundo lá fora por alguns minutos e vem curtir a dois comigo!`,
      `Tenho um convite especial só para nós dois agora, aceita?`,
    ],
    hostile_snub: [
      `Tsc... tanto faz. Não tô com paciência pra isso agora.`,
      `Ok, tá bom. Vamos fingir que isso foi interessante e seguir em frente.`,
      `Olha o relógio... acho que eu tinha algo bem melhor pra fazer agora.`,
      `Hmph. Fala rápido que eu não tô no clima.`,
    ],
    hostile_irony: [
      `Uau, que comentário genial... nunca tinha ouvido nada tão óbvio na vida.`,
      `Claro, porque tudo aqui no bairro gira exatamente em torno do seu umbigo, né?`,
      `Que maravilha ouvir sermão de quem também não é nenhum exemplo!`,
      `Nossa, parabéns pela originalidade... quase dormi ouvindo.`,
    ],
    hostile_provoke: [
      `Vai ficar nessa pose toda ou quer resolver logo o que tá te incomodando?`,
      `Fala na cara então! Ficar rodeando não combina contigo.`,
      `Tá se achando demais hoje, hein, ${residentName}? Baixa a bola.`,
      `Testando minha paciência de propósito? Cuidado pra não ouvir o que não quer.`,
    ],
    hostile_criticize_style: [
      `Sério que você saiu de casa vestindo exatamente isso hoje?`,
      `Olha... coragem é a palavra certa pra definir esse seu visual hoje.`,
      `Alguém precisava te avisar que esse estilo não combina nada contigo.`,
      `Com tanta opção na cidade, você escolheu logo essa combinação?`,
    ],
    hostile_insult: adultMode
      ? [
          `Vai encher o saco de outro, porra! Não tô com paciência pra tua marra hoje.`,
          `Que papinho idiota do caralho, sai da minha frente se vier com essa banca!`,
          `Cresce, babaca! Ninguém aguenta esse teu jeito insuportável.`,
        ]
      : [
          `Que papo sem noção! Você consegue ser bem insuportável quando quer!`,
          `Olha o respeito! Chega dessa atitude ridícula perto de mim e do ${safePet}!`,
          `Sinceramente, falar contigo agora tá sendo perda de tempo total.`,
        ],
  };
  const candidates = pools[actionId] ?? [
    `Ei, ${residentName}, vamos conversar um pouco!`,
  ];
  return pickNonRepeatingResidentLine(key, candidates);
}

const SATURATION_REFUSAL_LINES = [
  'Não estou muito a fim de conversa agora.',
  'Já conversamos bastante hoje, não acha?',
  'Preciso dar uma respirada agora, depois a gente fala.',
  'Estou sem cabeça para papo longo no momento, podemos conversar depois.',
  'Acho melhor darmos uma pausa na conversa por agora.',
];

const GREET_COOLDOWN_LINES = [
  'Oi... já conversamos bastante hoje, não acha? Depois a gente continua.',
  'Só um aceno rápido mesmo, preciso dar uma respirada agora.',
  'Olá! Não estou muito a fim de conversa agora, falamos mais tarde.',
];

function pickNaturalRefusalLine(pool: string[]): string {
  return pickNonRepeatingResidentLine(`refusal:${pool.length}`, pool);
}

function buildCooldownInsistenceLine(
  resident: CityResident,
  personality: CityResidentPersonality,
  tone: CityResidentSocialTone | 'greet',
  adultMode: boolean,
  insistCount: number
): string {
  const rel = resident.relationship;
  const heavy = insistCount >= 2;
  const isRomantic = rel.romance >= 60;
  const isCloseFriend = rel.friendship >= 55;
  const isHostile = rel.hostility >= 45;

  if (adultMode) {
    if (isHostile || heavy) {
      return tone === 'romantic'
        ? 'Eu já te cortei uma vez. Para de forçar essa cantada chata e me deixa em paz!'
        : 'Porra, você não entende quando alguém pede espaço? Sai do meu pé agora!';
    }
    if (tone === 'romantic') {
      return isRomantic
        ? 'Amor, eu te adoro, mas agora tô sem saco pra flerte. Para de insistir!'
        : 'Já falei que não quero papo agora, corta essa forçação antes que eu me irrite de vez.';
    }
    if (personality.archetype === 'rabugento' || personality.archetype === 'serio') {
      return 'Que saco! Eu já disse que dei uma pausa, não fica me alugando!';
    }
    if (personality.archetype === 'reservado' || personality.archetype === 'intelectual') {
      return 'Insistir depois que eu pedi espaço só me faz perder a paciência. Dá um tempo!';
    }
    if (isCloseFriend) {
      return 'Pô, a gente é amigo, mas para de encher o saco quando eu digo que preciso respirar!';
    }
    return 'Eu já recusei com educação uma vez. Não força a barra, sério!';
  }

  if (isHostile || heavy) {
    return tone === 'romantic'
      ? 'Eu já pedi uma pausa! Ficar insistindo nisso só está piorando tudo!'
      : 'Chega de insistir! Quando eu digo que preciso de espaço, é pra respeitar!';
  }
  if (tone === 'romantic') {
    return isRomantic
      ? 'Eu gosto muito de você, mas insistir agora quando pedi espaço me deixa bem irritado(a)...'
      : 'Já disse que não quero estender o papo agora. Forçar clima só estraga a conversa!';
  }
  if (tone === 'funny') {
    return 'Não tem graça nenhuma ficar insistindo depois que eu já pedi uma pausa...';
  }
  if (personality.archetype === 'rabugento' || personality.archetype === 'serio') {
    return 'Hmph! Você não sabe ouvir um "agora não"? Estou perdendo a paciência contigo!';
  }
  if (personality.archetype === 'carinhoso' || personality.archetype === 'amigavel') {
    return isCloseFriend
      ? 'Ei, eu gosto da nossa amizade, mas você tá me sufocando insistindo assim!'
      : 'Poxa, eu pedi uma pausa numa boa... não fica insistindo, tá ficando chato.';
  }
  if (personality.archetype === 'reservado' || personality.archetype === 'intelectual') {
    return 'Eu valorizo meu espaço pessoal. Insistir depois da recusa só gera desgaste.';
  }
  return 'Já falei que preciso dar uma respirada! Não fica insistindo agora.';
}

export function isSocialActionUnlockedForRelationship(
  resident: CityResident,
  action: ResidentSocialActionDef
): boolean {
  if (!resident.hasMet) return false;
  const { friendship, romance, hostility } = resident.relationship;
  if (action.requireEitherFriendOrRomance) {
    const req = action.requireEitherFriendOrRomance;
    if (friendship < req.friendship && romance < req.romance) {
      return false;
    }
  }
  if (action.requireEitherFriendOrHostility) {
    const req = action.requireEitherFriendOrHostility;
    if (friendship < req.friendship && hostility < req.hostility) {
      return false;
    }
  }
  if (typeof action.minFriendship === 'number' && friendship < action.minFriendship) {
    return false;
  }
  if (typeof action.minRomance === 'number' && romance < action.minRomance) {
    return false;
  }
  if (typeof action.minHostility === 'number' && hostility < action.minHostility) {
    return false;
  }
  if (typeof action.maxHostility === 'number' && hostility > action.maxHostility) {
    return false;
  }
  return true;
}

export function canUseSocialAction(
  resident: CityResident,
  action: ResidentSocialActionDef,
  nowMs: number = Date.now()
): { allowed: boolean; reason?: string } {
  if (!resident.hasMet) {
    return { allowed: false, reason: 'Cumprimente este pet primeiro.' };
  }
  if (getResidentSocialCooldownRemainingMs(resident, nowMs) > 0) {
    return {
      allowed: false,
      reason: 'Prefere descansar um pouco antes de continuar conversando.',
    };
  }
  if (!isSocialActionUnlockedForRelationship(resident, action)) {
    return {
      allowed: false,
      reason: 'Ainda não há abertura para essa abordagem.',
    };
  }
  return { allowed: true };
}

function detectNewlyUnlockedMilestone(
  prevRel: CityResidentRelationshipAxes,
  nextResident: CityResident,
  unlockedList: SocialMilestoneId[]
): {
  banner: SocialMilestoneBannerData | null;
  nextUnlocked: SocialMilestoneId[];
} {
  const nextUnlocked = [...unlockedList];
  const rel = nextResident.relationship;
  const isFem = nextResident.gender === 'feminino';

  // Priority order: conjuge -> namorado -> melhor_amigo -> inimigo
  if (rel.romance >= 90 && prevRel.romance < 90 && !nextUnlocked.includes('conjuge')) {
    nextUnlocked.push('conjuge');
    return {
      nextUnlocked,
      banner: {
        id: 'conjuge',
        residentId: nextResident.id,
        residentName: nextResident.name,
        appearance: nextResident.appearance,
        title: 'Cônjuge Oficial!',
        subtitle: `Você e ${nextResident.name} alcançaram o vínculo máximo de amor e parceria para a vida toda!`,
        emoji: '💍',
        tone: 'amber',
      },
    };
  }
  if (rel.romance >= 70 && prevRel.romance < 70 && !nextUnlocked.includes('namorado')) {
    nextUnlocked.push('namorado');
    return {
      nextUnlocked,
      banner: {
        id: 'namorado',
        residentId: nextResident.id,
        residentName: nextResident.name,
        appearance: nextResident.appearance,
        title: isFem ? 'Agora Vocês Namoram!' : 'Agora Vocês Namoram!',
        subtitle: `${nextResident.name} aceitou viver esse romance de coração aberto com você (${isFem ? 'Namorada' : 'Namorado'}).`,
        emoji: '💑',
        tone: 'pink',
      },
    };
  }
  if (rel.friendship >= 80 && prevRel.friendship < 80 && !nextUnlocked.includes('melhor_amigo')) {
    nextUnlocked.push('melhor_amigo');
    return {
      nextUnlocked,
      banner: {
        id: 'melhor_amigo',
        residentId: nextResident.id,
        residentName: nextResident.name,
        appearance: nextResident.appearance,
        title: isFem ? 'Melhor Amiga Conquistada!' : 'Melhor Amigo Conquistado!',
        subtitle: `A amizade com ${nextResident.name} chegou ao auge de confiança e lealdade!`,
        emoji: '🌟',
        tone: 'emerald',
      },
    };
  }
  if (rel.hostility >= 65 && prevRel.hostility < 65 && !nextUnlocked.includes('inimigo')) {
    nextUnlocked.push('inimigo');
    return {
      nextUnlocked,
      banner: {
        id: 'inimigo',
        residentId: nextResident.id,
        residentName: nextResident.name,
        appearance: nextResident.appearance,
        title: isFem ? 'Inimiga Declarada!' : 'Inimigo Declarado!',
        subtitle: `As brigas com ${nextResident.name} passaram do ponto e a rivalidade agora é declarada!`,
        emoji: '💢',
        tone: 'rose',
      },
    };
  }

  return { banner: null, nextUnlocked };
}

export function applyResidentSocialAction(
  state: CityResidentsSaveState,
  residentId: string,
  rawActionId: CityResidentSocialActionId,
  petName: string,
  adultMode = false,
  nowMs: number = Date.now(),
  petContext?: PetSocialReadinessContext
): {
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
  ok: boolean;
  message: string;
  playerLine: string;
  speechLine: string;
  axisDeltas: { friendship: number; romance: number; hostility: number };
  petMentalDelta: number;
  petAffinityDelta: number;
  petHappinessDelta: number;
  tone: CityResidentSocialTone;
  inCooldown?: boolean;
  insistedPenalized?: boolean;
  cooldownRemainingMs?: number;
  unlockedMilestone?: SocialMilestoneBannerData | null;
  curtirScene?: CurtirADoisSceneData | null;
} {
  const actionId = LEGACY_ACTION_MAP[rawActionId] ?? rawActionId;
  const idx = state.residents.findIndex((r) => r.id === residentId);
  const action = RESIDENT_SOCIAL_ACTIONS.find((a) => a.id === actionId);
  if (idx < 0 || !action) {
    return {
      nextState: state,
      resident: null,
      ok: false,
      message: 'Morador não encontrado.',
      playerLine: 'Olá?',
      speechLine: 'Oi?',
      axisDeltas: { friendship: 0, romance: 0, hostility: 0 },
      petMentalDelta: 0,
      petAffinityDelta: 0,
      petHappinessDelta: 0,
      tone: 'talk',
    };
  }

  const target = state.residents[idx];
  const safePetName = petName.trim() || 'seu pet';
  const playerLine = getPlayerSocialLine(actionId, target.id, target.name, safePetName, adultMode);
  const cooldownRemainingMs = getResidentSocialCooldownRemainingMs(target, nowMs);
  if (cooldownRemainingMs > 0) {
    const prevStats = target.socialStats ?? createDefaultSocialStats();
    const personality = getResidentPersonality(target);
    const prevInsist = prevStats.cooldownInsistCount ?? 0;

    if (prevInsist === 0) {
      const updatedResident: CityResident = {
        ...target,
        personality,
        socialStats: {
          ...prevStats,
          cooldownInsistCount: 1,
        },
      };
      const nextResidents = [...state.residents];
      nextResidents[idx] = updatedResident;
      return {
        nextState: {
          ...state,
          residents: nextResidents,
        },
        resident: updatedResident,
        ok: false,
        inCooldown: true,
        insistedPenalized: false,
        cooldownRemainingMs,
        message: `${target.name} preferiu não estender a conversa agora.`,
        playerLine,
        speechLine: pickNaturalRefusalLine(SATURATION_REFUSAL_LINES),
        axisDeltas: { friendship: 0, romance: 0, hostility: 0 },
        petMentalDelta: 0,
        petAffinityDelta: 0,
        petHappinessDelta: 0,
        tone: action.tone,
      };
    }

    const rel = { ...target.relationship };
    let dFriend = 0;
    let dRomance = 0;
    let dHostility = 0;
    let dSympathy = 0;
    let dTrust = 0;

    if (action.tone === 'hostile') {
      dFriend = -5;
      dHostility = adultMode ? 7 : 5;
      dSympathy = -4;
      dTrust = -3;
    } else if (action.tone === 'romantic') {
      dRomance = adultMode ? -5 : -3;
      dFriend = -2;
      dHostility = adultMode ? 5 : 4;
      dSympathy = -3;
      dTrust = -2;
    } else {
      dFriend = adultMode ? -4 : -3;
      dRomance = rel.romance >= 15 ? -1 : 0;
      dHostility = adultMode ? 5 : 3;
      dSympathy = -2;
      dTrust = -1;
    }

    const hasThickSkin = hasHappinessBoost(petContext?.boosts, 'casca_grossa_drama');
    if (hasThickSkin && dHostility > 0) {
      dHostility = Math.max(1, Math.round(dHostility * 0.75));
    }

    const nextRel: CityResidentRelationshipAxes = {
      friendship: Math.max(0, Math.min(100, rel.friendship + dFriend)),
      romance: Math.max(0, Math.min(100, rel.romance + dRomance)),
      hostility: Math.max(0, Math.min(100, rel.hostility + dHostility)),
      trust: Math.max(0, Math.min(100, rel.trust + dTrust)),
      sympathy: Math.max(0, Math.min(100, rel.sympathy + dSympathy)),
    };

    const nextInsist = prevInsist + 1;
    const speechLine = buildCooldownInsistenceLine(
      target,
      personality,
      action.tone,
      adultMode,
      nextInsist
    );
    const safePet = petName.trim() || 'seu pet';
    const record: CityResidentInteractionRecord = {
      id: `soc-insist-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'hostile',
      summary: `${safePet} insistiu em "${action.label}" durante a pausa social e irritou ${target.name}.`,
      timestamp: nowMs,
    };
    const nextStats: CityResidentSocialStats = {
      ...prevStats,
      cooldownInsistCount: nextInsist,
      conflictCount: prevStats.conflictCount + 1,
    };
    const preMilestoneResident: CityResident = {
      ...target,
      personality,
      relationship: nextRel,
      socialStats: nextStats,
      interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
    };
    const milestoneCheck = detectNewlyUnlockedMilestone(
      rel,
      preMilestoneResident,
      nextStats.unlockedMilestones ?? []
    );
    const updatedResident: CityResident = {
      ...preMilestoneResident,
      socialStats: {
        ...nextStats,
        unlockedMilestones: milestoneCheck.nextUnlocked,
      },
    };
    const nextResidents = [...state.residents];
    nextResidents[idx] = updatedResident;

    const deltas: string[] = [];
    if (dFriend !== 0) deltas.push(`${dFriend} Amizade`);
    if (dRomance !== 0) deltas.push(`${dRomance} Romance`);
    if (dHostility !== 0) deltas.push(`+${dHostility} Hostilidade`);

    return {
      nextState: {
        ...state,
        residents: nextResidents,
      },
      resident: updatedResident,
      ok: false,
      inCooldown: true,
      insistedPenalized: true,
      cooldownRemainingMs,
      message: `💢 Insistiu na pausa social (${deltas.join(' · ')})`,
      playerLine,
      speechLine,
      axisDeltas: { friendship: dFriend, romance: dRomance, hostility: dHostility },
      petMentalDelta: hasThickSkin ? -2 : -3,
      petAffinityDelta: -0.4,
      petHappinessDelta: 0,
      tone: action.tone,
      unlockedMilestone: milestoneCheck.banner,
    };
  }

  const check = canUseSocialAction(target, action, nowMs);
  if (!check.allowed) {
    return {
      nextState: state,
      resident: target,
      ok: false,
      message: check.reason ?? 'Ação social indisponível no momento.',
      playerLine,
      speechLine: 'Acho que ainda não temos essa abertura toda...',
      axisDeltas: { friendship: 0, romance: 0, hostility: 0 },
      petMentalDelta: 0,
      petAffinityDelta: 0,
      petHappinessDelta: 0,
      tone: action.tone,
    };
  }

  const safePet = petName.trim() || 'seu pet';
  const rel = { ...target.relationship };
  const personality = getResidentPersonality(target);
  const prevStats = target.socialStats ?? createDefaultSocialStats();
  const decayedSaturation = computeDecayedSocialSaturation(
    prevStats.socialSaturation ?? 0,
    prevStats.lastInteractionAt,
    nowMs
  );
  const repetition = evaluateSocialRepetition(prevStats.recentActionIds, actionId);

  const stats: CityResidentSocialStats = {
    ...prevStats,
    lastInteractionAt: nowMs,
    recentActionIds: [actionId, ...(prevStats.recentActionIds ?? [])].slice(0, 6),
    sessionInteractionCount: (prevStats.sessionInteractionCount ?? 0) + 1,
  };

  let dFriend = 0;
  let dRomance = 0;
  let dHostility = 0;
  let dTrust = 0;
  let dSympathy = 0;
  let petMentalDelta = 2;
  let petAffinityDelta = 0.4;
  let petHappinessDelta = 0;
  let speechLine = '';
  let summary = '';
  let kind: CityResidentInteractionRecord['kind'] = action.tone;
  let curtirScene: CurtirADoisSceneData | null = null;
  let traitNote = '';

  // 1. Check immediate consecutive repetition first (for non-hostile and hostile alike, except curtir_a_dois which has its own evaluation)
  if (repetition.level === 'consecutive' && actionId !== 'romantic_curtir_a_dois') {
    dFriend = action.tone === 'hostile' ? -1 : -3;
    dRomance = action.tone === 'romantic' ? -2 : 0;
    dHostility = 2;
    dSympathy = -3;
    petMentalDelta = -2;
    petAffinityDelta = -0.3;

    if (action.tone === 'funny') {
      speechLine = `De novo essa piada? Já ouvimos isso agora há pouco, perdeu a graça...`;
    } else if (action.tone === 'romantic') {
      speechLine = `Você acabou de mandar essa mesma cantada! Seja mais criativo(a), vai...`;
    } else if (action.tone === 'compliment') {
      speechLine = `Você já me elogiou exatamente assim segundos atrás... está soando automático.`;
    } else if (action.tone === 'hostile') {
      speechLine = `Vai ficar repetindo a mesma provocação sem parar agora? Que chato!`;
    } else if (actionId === 'talk_gossip') {
      speechLine = `Já comentamos essa mesma fofoca agora mesmo, não tem nada novo nisso.`;
    } else {
      speechLine = `Já falamos disso agora há pouco... vamos mudar de assunto?`;
    }
    summary = `Repetiu "${action.label}" em seguida e ${target.name} perdeu o interesse.`;
  } else {
    // 2. Normal action execution with gradual pacing + trait compatibility
    const pickReply = (subKey: string, lines: string[]) =>
      pickNonRepeatingResidentLine(`reply:${target.id}:${actionId}:${subKey}`, lines);

    switch (actionId) {
      // === CONVERSAR ===
      case 'talk_day':
        dFriend = rel.hostility >= 50 ? 1 : 2;
        dHostility = -1;
        dSympathy = 2;
        dTrust = 1;
        petMentalDelta = 2;
        speechLine =
          rel.hostility >= 45
            ? pickReply('tense', [
                `Pelo menos dessa vez você e o ${safePet} vieram conversar numa boa.`,
                `Hmph... ok, hoje até que o papo começou sem patada.`,
                `Olha, falando assim com educação dá pra conversar sim.`,
              ])
            : pickReply('ok', [
                `Meu dia está bem tranquilo! Bom saber como você e o ${safePet} estão também.`,
                `Hoje o dia rendeu bastante por aqui! E o ${safePet}, aprontou muito?`,
                `Bem gostoso esse clima de hoje! Estava mesmo precisando dar uma volta.`,
                `Tudo correndo super bem! Fico feliz de parar uns minutinhos pra conversar com vocês.`,
              ]);
        summary = `Bateu um papo leve sobre o dia com ${safePet}.`;
        break;

      case 'talk_neighborhood':
        dFriend = rel.hostility >= 50 ? 2 : 3;
        dHostility = -2;
        dSympathy = 2;
        dTrust = 1;
        petMentalDelta = 2;
        speechLine = pickReply('ok', [
          `O bairro anda bem movimentado ultimamente, adoro encontrar vocês pelo parque!`,
          `Cada semana tem uma novidade nas calçadas daqui — esse bairro tem vida própria!`,
          `Vi vários vizinhos passeando cedo hoje; dá um orgulho morar num lugar tão acolhedor.`,
          `Entre a praça, o lago e as casinhas, sempre tem um cantinho bom pra explorar por aqui.`,
        ]);
        summary = `Conversou sobre o bairro e a cidade com ${safePet}.`;
        break;

      case 'talk_career':
        dFriend = 3;
        dTrust = 3;
        dSympathy = 2;
        dHostility = -1;
        stats.workTalkCount += 1;
        speechLine =
          target.role === 'sorveteiro'
            ? pickReply('cart', [
                `Nos dias quentes o movimento aqui no carrinho não para! Adoro trocar ideia de trabalho com vocês.`,
                `Tem hora que sai casquinha sem parar, mas ver todo mundo sorrindo compensa qualquer cansaço!`,
                `O segredo do carrinho é manter sempre um sabor especial bem gelado e bom humor no atendimento!`,
              ])
            : pickReply('job', [
                `Aqui na cidade sempre valorizam quem se esforça nos turnos e bicos, assim como o ${safePet}.`,
                `Organizar os horários faz toda diferença — dá pra trabalhar direitinho e ainda curtir o parque.`,
                `Admiro quem corre atrás dos próprios objetivos sem deixar de cuidar de si e do pet.`,
                `Sempre que bato minhas metas da semana me sinto com a energia renovada!`,
              ]);
        summary = `Conversou sobre trabalho e carreira no bairro.`;
        break;

      case 'talk_news':
        dFriend = 3;
        dSympathy = 3;
        dTrust = 2;
        dHostility = -1;
        petMentalDelta = 3;
        speechLine = pickReply('ok', [
          `Sério?! Que novidade boa de ouvir! Conta tudo depois com mais detalhes!`,
          `Nossa, não acredito! Fico super feliz de saber dessas coisas em primeira mão!`,
          `Uau! O ${safePet} sempre traz alguma história interessante quando aparece por aqui!`,
          `Adorei a novidade! O dia por aqui precisava mesmo de uma notícia animada assim.`,
        ]);
        summary = `Compartilhou novidades do dia com ${safePet}.`;
        break;

      case 'talk_advice':
        dFriend = 4;
        dTrust = 4;
        dSympathy = 3;
        dHostility = -2;
        petMentalDelta = 3;
        speechLine = pickReply('ok', [
          `Se quer meu conselho sincero: siga o coração sem pressa. Obrigado(a) por confiar em mim, ${safePet}!`,
          `Eu aprendi que dar um passo consistente por dia vale mais do que tentar resolver tudo de uma vez.`,
          `Ouve tua intuição e não esquece de valorizar quem caminha do teu lado nos dias difíceis.`,
          `Respira fundo antes de decidir — quando a mente acalma, a resposta certa aparece clara.`,
        ]);
        summary = `Pediu conselho sincero e fortaleceu a confiança.`;
        break;

      case 'talk_deep':
        stats.deepTalkCount += 1;
        if (personality.deepTalkPreference === 'loves') {
          dFriend = 5;
          dTrust = 6;
          dSympathy = 4;
          dHostility = -3;
          petMentalDelta = 4;
          petAffinityDelta = 0.8;
          traitNote = `${personality.emoji} Adorou o papo profundo`;
          speechLine = pickReply('loves', [
            `Conversas profundas assim são raras... sinto que posso abrir meu coração com você e o ${safePet}.`,
            `Ouvir você falar com tanta verdade me toca de verdade. Obrigado(a) por essa confiança.`,
            `Às vezes a gente passa dias no automático e esquece como faz bem uma conversa sincera dessas.`,
          ]);
        } else if (personality.deepTalkPreference === 'dislikes') {
          dFriend = 1;
          dTrust = 1;
          dHostility = 1;
          petMentalDelta = 0;
          traitNote = `${personality.emoji} Achou o papo pesado demais`;
          speechLine = pickReply('dislikes', [
            `Ufa, assunto pesado, hein? Prefiro manter o papo mais leve por aqui, beleza?`,
            `Eita, filosofou forte agora... vamos deixar o clima mais descontraído, vai!`,
            `Acho que hoje não tô com cabeça pra um desabafo tão intenso assim, desculpa.`,
          ]);
        } else {
          dFriend = 4;
          dTrust = 4;
          dSympathy = 3;
          dHostility = -2;
          petMentalDelta = 3;
          speechLine = pickReply('neutral', [
            `Sabe que eu confio muito em vocês? É bom ter alguém sincero assim por perto.`,
            `Fico feliz que tenha se sentido à vontade pra se abrir comigo desse jeito.`,
            `Conversar sem máscaras fortalece muito o nosso laço, pode contar comigo.`,
          ]);
        }
        summary = `Teve um desabafo profundo de confiança com ${safePet}.`;
        break;

      case 'talk_gossip': {
        const isFriendOrPartner =
          rel.friendship >= 50 || rel.romance >= 70;
        if (personality.gossipStance === 'hates') {
          dFriend = -4;
          dTrust = -4;
          dSympathy = -3;
          dHostility = 3;
          petMentalDelta = -2;
          petAffinityDelta = -0.3;
          traitNote = `${personality.emoji} Detesta fofoca`;
          speechLine = pickReply('hates', [
            `Não gosto nem um pouco de ficar falando da vida dos outros. Por favor, mude de assunto.`,
            `Dispenso fofoca. Se a pessoa não está aqui pra se defender, prefiro nem comentar.`,
            `Sério que você veio espalhar comentário alheio? Não conte comigo pra isso.`,
          ]);
          summary = `Tentou fofocar, mas ${target.name} detesta fofocas (perdeu afinidade).`;
        } else if (personality.gossipStance === 'loves') {
          dFriend = 5;
          dSympathy = 4;
          dTrust = 2;
          dHostility = -1;
          petMentalDelta = 5;
          petAffinityDelta = 0.7;
          traitNote = `${personality.emoji} Ama uma fofoca`;
          speechLine = pickReply('loves', [
            `EITA! Você soube disso?! Me conta cada detalhe agora, eu amo uma boa fofoca do bairro!`,
            `Mentira!! Segura essa informação que eu já tava desconfiando disso desde ontem!`,
            `Fala baixo mas fala TUDO! Nada anima mais a tarde do que uma fofoca quentinha!`,
          ]);
          summary = `Trocou fofocas animadas com ${target.name} (+bônus de traço).`;
        } else if (!isFriendOrPartner) {
          dFriend = -3;
          dTrust = -3;
          dSympathy = -2;
          dHostility = 2;
          petMentalDelta = -1;
          traitNote = 'Ainda sem intimidade para fofoca';
          speechLine = pickReply('early', [
            `Olha, a gente ainda não tem intimidade pra esse tipo de fofoca... não curti.`,
            `Mal nos conhecemos e você já vem fofocar? Fica meio estranho, né.`,
            `Prefiro não entrar nesses comentários por enquanto, mal te conheço direito.`,
          ]);
          summary = `Fofoca rejeitada por ainda serem apenas Conhecido/Colega (-pontos).`;
        } else {
          dFriend = 4;
          dSympathy = 3;
          dTrust = 2;
          petMentalDelta = 4;
          speechLine = pickReply('friends', [
            `Haha, entre amigos eu confesso que fiquei curioso(a) também! Que babado no bairro!`,
            `Não conta que eu ri disso, hein? Mas confesso que essa história tá boa demais!`,
            `Só entre a gente mesmo — essa cidade nunca deixa a gente ficar entediado!`,
          ]);
          summary = `Fofocaram em confiança como amigos/parceiros.`;
        }
        break;
      }

      case 'talk_relationship_status': {
        if (rel.friendship < 15) {
          dFriend = -4;
          dTrust = -4;
          dSympathy = -3;
          dHostility = 3;
          petMentalDelta = -2;
          petAffinityDelta = -0.3;
          speechLine = pickReply('early', [
            `Nossa, a gente mal se conhece e você já pergunta se estou namorando? Achei bem invasivo...`,
            `Calma lá, nem conversamos direito ainda e você já quer saber da minha vida amorosa?`,
          ]);
          summary = `Perguntou cedo demais sobre relacionamento e ${target.name} achou invasivo.`;
        } else {
          dFriend = 2;
          dTrust = 2;
          dSympathy = 2;
          dHostility = -1;
          petMentalDelta = 2;
          if (rel.romance >= 70) {
            speechLine = pickReply('dating_player', [
              `Ué, você sabe muito bem! Estamos juntos e super felizes, né? 💘`,
              `Meu coração já tem dono(a) e está bem aqui na minha frente! ❤️`,
            ]);
            summary = `Brincou carinhosamente sobre o namoro de vocês.`;
          } else if (target.romanticPartnerResidentId) {
            const partner = state.residents.find((r) => r.id === target.romanticPartnerResidentId);
            const partnerHouse = partner
              ? CITY_HOUSES.find((h) => h.id === partner.futureHomeHouseId)
              : undefined;
            speechLine = partner
              ? `Para ser sincero(a), estou namorando com ${partner.name}${partnerHouse ? ` (da ${partnerHouse.number})` : ''}! A gente se dá muito bem.`
              : `Estou em um relacionamento sério por aqui sim, muito feliz!`;
            summary = partner
              ? `Descobriu que ${target.name} está namorando com ${partner.name}.`
              : `Descobriu que ${target.name} está em um relacionamento.`;
          } else if (target.householdBond?.bondType === 'casal') {
            const housematePartner = state.residents.find(
              (r) => target.householdBond?.housemateIds.includes(r.id)
            );
            speechLine = housematePartner
              ? `Eu e ${housematePartner.name} somos um casal já faz um bom tempo! Dividimos a mesma casa com muito carinho.`
              : `Divido a casa com meu par romântico sim!`;
            summary = `Descobriu que ${target.name} é um casal com quem divide a casa.`;
          } else {
            speechLine = pickReply('single', [
              `Estou solteiro(a) no momento! Curtindo os passeios pela cidade e aberto(a) ao que o futuro trouxer.`,
              `Livre e tranquilo(a) por enquanto! Quem sabe a pessoa certa não aparece por aqui?`,
            ]);
            summary = `Descobriu que ${target.name} está solteiro(a).`;
          }
        }
        break;
      }

      case 'talk_apologize':
        dFriend = rel.hostility >= 45 ? 5 : 4;
        dHostility = -10;
        dTrust = 4;
        dSympathy = 4;
        petMentalDelta = 3;
        petAffinityDelta = 0.6;
        speechLine =
          rel.hostility >= 50
            ? pickReply('heavy', [
                `Hmph... ok, eu reconheço que você veio pedir desculpas de frente. Vou tentar relevar aos poucos.`,
                `Ainda fiquei bem chateado(a) com o que rolou, mas gostei da sua atitude em conversar numa boa.`,
                `Tudo bem... ninguém acerta sempre. Vamos baixar a poeira e começar com mais respeito.`,
              ])
            : pickReply('light', [
                `Tá tudo bem! Agradeço muito pelas desculpas — vamos deixar aquele climão pra trás.`,
                `Fico bem mais leve ouvindo isso. Paz selada entre a gente e o ${safePet}!`,
                `Desculpas mais do que aceitas! Que bom que conversamos com calma.`,
              ]);
        summary = `Pediu desculpas sinceras e reduziu bastante a hostilidade.`;
        break;

      // === ELOGIAR ===
      case 'compliment_style':
        if (personality.exaggeratedComplimentPreference === 'dislikes') {
          dFriend = 1;
          dSympathy = 1;
          traitNote = `${personality.emoji} Pouco ligado em elogio de estilo`;
          speechLine = pickReply('dislikes', [
            `Ah, valeu... não ligo muito pra aparências, mas obrigado.`,
            `Sério? Nem pensei muito nisso hoje, mas agradeço a atenção.`,
          ]);
        } else {
          dFriend = 3;
          dSympathy = 3;
          dTrust = 2;
          dHostility = -1;
          speechLine = pickReply('likes', [
            `Caprichei no visual hoje mesmo! Que bom que você e o ${safePet} notaram!`,
            `Haha, obrigado(a)! Escolhi cada detalhe pensando em sair com estilo hoje!`,
            `Poxa, elogio de visual sempre melhora a autoestima! Vocês têm ótimo gosto!`,
            `Valeu demais! Até parece que eu me arrumei sabendo que ia encontrar vocês.`,
          ]);
        }
        summary = `Elogiou o visual e estilo de ${target.name}.`;
        break;

      case 'compliment_sympathy':
        dFriend = personality.archetype === 'carinhoso' ? 4 : 3;
        dTrust = personality.archetype === 'carinhoso' ? 3 : 2;
        dSympathy = personality.archetype === 'carinhoso' ? 5 : 3;
        dHostility = -2;
        petMentalDelta = 3;
        if (personality.archetype === 'carinhoso') {
          traitNote = `${personality.emoji} Muito carinhoso(a)`;
        }
        speechLine = pickReply('ok', [
          `Aww, obrigado pelo carinho! Vocês dois deixam o dia muito mais leve!`,
          `Fico tão feliz em ouvir isso! Estar com vocês sempre recarrega minhas energias.`,
          `Que gentileza a sua! A simpatia é toda recíproca por aqui.`,
          `Ouvir isso aquece o coração — que bom termos essa sintonia tão gostosa!`,
        ]);
        summary = `Elogiou a simpatia de ${target.name}.`;
        break;

      case 'compliment_talent':
        dFriend = personality.archetype === 'intelectual' ? 5 : 4;
        dTrust = personality.archetype === 'intelectual' ? 4 : 3;
        dSympathy = 2;
        dHostility = -1;
        if (personality.archetype === 'intelectual') {
          traitNote = `${personality.emoji} Valorizou o reconhecimento intelectual`;
        }
        speechLine = pickReply('ok', [
          `Nossa, ser reconhecido pelo esforço e inteligência dá um ânimo enorme! Valeu mesmo!`,
          `Sério? Venho treinando e estudando bastante nos últimos tempos, bom saber que aparece!`,
          `Obrigado(a) de verdade! Um elogio sincero assim vale ouro.`,
          `Fico honrado(a)! Quando a gente gosta do que faz, cada detalhe acaba brilhando.`,
        ]);
        summary = `Admirou a inteligência e talento de ${target.name}.`;
        break;

      case 'compliment_energy':
        if (personality.exaggeratedComplimentPreference === 'loves') {
          dFriend = 5;
          dSympathy = 4;
          dTrust = 3;
          dHostility = -2;
          traitNote = `${personality.emoji} Adorou o elogio`;
          speechLine = pickReply('loves', [
            `Para tudo, assim eu fico até sem graça! Que energia maravilhosa a nossa hoje!`,
            `Haha, com uma companhia boa como vocês fica fácil irradiar energia positiva!`,
            `Adorei ouvir isso! Agora meu astral subiu pro nível máximo!`,
          ]);
        } else if (personality.exaggeratedComplimentPreference === 'dislikes') {
          dFriend = 1;
          dHostility = 1;
          traitNote = `${personality.emoji} Desconfiou de elogio exagerado`;
          speechLine = pickReply('dislikes', [
            `Hmph... não precisa exagerar assim também, né?`,
            `Menos, menos... elogio demais de uma vez me deixa desconfiado(a).`,
          ]);
        } else {
          dFriend = 3;
          dSympathy = 3;
          dTrust = 2;
          speechLine = pickReply('ok', [
            `Valeu! Tento manter o astral lá em cima sempre que passo por aqui.`,
            `Obrigado(a)! Vocês também trazem um clima ótimo pro bairro.`,
            `Fico contente! Nada como começar o passeio com esse bom humor.`,
          ]);
        }
        summary = `Elogiou a energia e humor de ${target.name}.`;
        break;

      case 'compliment_best_friend':
        dFriend = 4;
        dTrust = 5;
        dSympathy = 4;
        dHostility = -3;
        petMentalDelta = 5;
        petAffinityDelta = 0.8;
        speechLine = pickReply('ok', [
          `Sem palavras... saber que tenho você e o ${safePet} como melhores amigos é um presente enorme!`,
          `De verdade, nossa parceria é uma das melhores coisas dessa cidade pra mim.`,
          `Pode ter certeza que eu também tô sempre fechando contigo, meu(inha) melhor amigo(a)!`,
        ]);
        summary = `Fez um elogio sincero de Melhor Amigo.`;
        break;

      // === PIADA ===
      case 'funny_pun':
      case 'funny_daily': {
        stats.funnyCount += 1;
        if (rel.hostility >= 55) {
          dFriend = -2;
          dHostility = 2;
          petMentalDelta = -1;
          speechLine = pickReply('hostile', [
            `Não estou com cabeça para piadinha agora.`,
            `Sério que depois desse climão você vem me contar piada? Sem graça.`,
          ]);
          summary = `Piada falhou pelo clima tenso.`;
        } else if (personality.jokesPreference === 'loves') {
          dFriend = 4;
          dSympathy = 4;
          dHostility = -2;
          petMentalDelta = 5;
          petAffinityDelta = 0.7;
          traitNote = `${personality.emoji} Ama piadas`;
          speechLine =
            actionId === 'funny_pun'
              ? pickReply('loves_pun', [
                  `HAHAHA! Um trocadilho melhor que o outro! Até o ${safePet} rolou de rir!`,
                  `Não acredito que você soltou essa pérola! Tô rindo até agora, genial!`,
                  `AHAHAHA! Essa foi tão ruim que deu a volta e ficou maravilhosa!`,
                ])
              : pickReply('loves_daily', [
                  `Hahahaha! Isso acontece todo dia aqui no bairro, genial demais!`,
                  `PARA! Eu passei por uma cena idêntica semana passada, tô chorando de rir!`,
                  `HAHAHA! Você tem um talento natural pra transformar perrengue em comédia!`,
                ]);
          summary = `Arrancou gargalhadas de ${target.name} (+bônus de humor).`;
        } else if (personality.jokesPreference === 'dislikes') {
          dFriend = -1;
          dSympathy = -1;
          dHostility = 2;
          petMentalDelta = -1;
          traitNote = `${personality.emoji} Não curte piadas`;
          speechLine = pickReply('dislikes', [
            `Sério mesmo? Desculpa, mas não achei graça nenhuma nisso.`,
            `Hmph. Humor forçado não é comigo, prefiro uma conversa normal.`,
          ]);
          summary = `A piada não combinou com o jeito de ${target.name}.`;
        } else {
          dFriend = 3;
          dSympathy = 3;
          dHostility = -1;
          petMentalDelta = 4;
          speechLine = pickReply('ok', [
            `Haha! Essa foi boa! Deu uma animada no dia aqui.`,
            `Boa!! Arrancou um sorriso fácil meu agora, ${safePet}!`,
            `Hehe, você sempre tem uma tirada pronta na manga, né?`,
            `Gostei dessa! Nada melhor que dar uma risada no meio da tarde.`,
          ]);
          summary = `Deu boas risadas com piada de ${safePet}.`;
        }
        break;
      }

      case 'funny_imitation':
        stats.funnyCount += 1;
        if (personality.jokesPreference === 'dislikes') {
          dFriend = -2;
          dHostility = 2;
          traitNote = `${personality.emoji} Acha imitações bobas`;
          speechLine = pickReply('dislikes', [
            `Menos teatro, por favor... não curto esse tipo de brincadeira.`,
            `Que cena desnecessária... realmente não vejo graça nisso.`,
          ]);
        } else {
          dFriend = personality.jokesPreference === 'loves' ? 5 : 3;
          dSympathy = 4;
          dHostility = -2;
          petMentalDelta = 5;
          speechLine = pickReply('ok', [
            `NÃO ACREDITO! Ficou igualzinho! Que imitação hilária, ${safePet}!`,
            `AHAHAHA! A careta foi idêntica! Você devia ganhar prêmio de atuação!`,
            `Meu Deus, eu quase engasguei de rir com esse teatro todo!`,
          ]);
        }
        summary = `Fez uma imitação engraçada para ${target.name}.`;
        break;

      case 'funny_inside':
        stats.funnyCount += 1;
        dFriend = 4;
        dTrust = 3;
        dSympathy = 4;
        dHostility = -2;
        petMentalDelta = 5;
        speechLine = pickReply('ok', [
          `Hahaha! Só a gente entende essa história mesmo — melhor piada interna do bairro!`,
          `Toda vez que você puxa essa lembrança eu perco tudo na risada!`,
          `Nem precisa explicar pra ninguém de fora — esse código já virou marca registrada nossa!`,
        ]);
        summary = `Compartilhou uma piada interna de amigos.`;
        break;

      case 'funny_acid':
        stats.funnyCount += 1;
        if (personality.archetype === 'zoeiro' || personality.archetype === 'rabugento') {
          dFriend = 3;
          dHostility = 2;
          dSympathy = 2;
          petMentalDelta = 4;
          traitNote = `${personality.emoji} Curtiu o humor ácido`;
          speechLine = pickReply('likes', [
            `Ahaha! Essa foi na ferida com classe! Gostei da ousadia!`,
            `Pesado na medida certa! Às vezes precisa mandar a real com ironia mesmo!`,
            `Hahaha, você não perdoa ninguém, hein? Curti essa acidez!`,
          ]);
        } else {
          dFriend = 1;
          dHostility = 3;
          petMentalDelta = 2;
          speechLine = pickReply('mild', [
            `Eita, humor afiado, hein? Meio atravessado, mas quase me fez rir!`,
            `Nossa, que língua afiada! Toma cuidado que uma hora volta, haha.`,
          ]);
        }
        summary = `Soltou uma piada ácida cheia de ironia.`;
        break;

      // === PAQUERA / ROMÂNTICO ===
      case 'romantic_charming_look':
        stats.romanticCount += 1;
        if (rel.hostility >= 35) {
          dRomance = -1;
          dHostility = 2;
          speechLine = pickReply('hostile', [
            `Esse olhar não cola quando estamos cheios de atrito.`,
            `Nem tenta fazer charme agora com esse clima pesado entre nós.`,
          ]);
        } else {
          dRomance = personality.directFlirtPreference === 'loves' ? 3 : 2;
          dFriend = 1;
          dSympathy = 2;
          petMentalDelta = 2;
          speechLine = pickReply('ok', [
            `Opa... percebi esse olhar charmoso aí, viu?`,
            `Olhando assim você até me deixa desconcertado(a)... gostei.`,
            `Esse olhar tem segunda intenção ou é impressão minha? 😉`,
            `Senti um friozinho na barriga com esse seu jeito de olhar...`,
          ]);
        }
        summary = `Trocou um olhar charmoso (+Romance).`;
        break;

      case 'romantic_gallant':
        stats.romanticCount += 1;
        if (personality.exaggeratedComplimentPreference === 'loves' || personality.directFlirtPreference === 'loves') {
          dRomance = 4;
          dFriend = 2;
          dSympathy = 3;
          dHostility = -1;
          traitNote = `${personality.emoji} Encantado(a)`;
          speechLine = pickReply('loves', [
            `Que galanteio lindo... você sabe exatamente como fazer meu coração bater mais forte.`,
            `Assim você me derrete inteiro(a)! Tem um jeito irresistível de falar.`,
            `Nunca me canso de ouvir palavras doces assim vindas de você.`,
          ]);
        } else if (personality.directFlirtPreference === 'dislikes') {
          dRomance = 1;
          dHostility = 1;
          traitNote = `${personality.emoji} Tímido(a) com elogio direto`;
          speechLine = pickReply('shy', [
            `Hum... obrigado pelo elogio, mas vamos com calma nessas palavras.`,
            `Fico meio sem jeito com galanteio tão direto... prefiro ir devagar.`,
          ]);
        } else {
          dRomance = 3;
          dFriend = 1;
          dSympathy = 2;
          speechLine = pickReply('ok', [
            `Nossa, que jeitinho encantador você tem... adorei ouvir isso!`,
            `Fiquei até sem graça com esse elogio! Você manda bem demais.`,
            `Que frase linda... ganhou pontos extras comigo hoje!`,
          ]);
        }
        summary = `Fez um elogio galanteador (+Romance).`;
        break;

      case 'romantic_pickup':
        stats.romanticCount += 1;
        if (personality.directFlirtPreference === 'dislikes' && rel.romance < 30) {
          dRomance = -1;
          dHostility = 2;
          dFriend = -1;
          petMentalDelta = -1;
          traitNote = `${personality.emoji} Não curte cantada direta`;
          speechLine = pickReply('dislikes', [
            `Cantada pronta logo agora? Prefiro conexões mais discretas e verdadeiras.`,
            `Ah não, cantada ensaiada não funciona comigo... tente algo mais sincero.`,
          ]);
          summary = `Cantada direta não agradou muito ${target.name}.`;
        } else {
          dRomance = personality.directFlirtPreference === 'loves' ? 5 : 3;
          dFriend = 1;
          dSympathy = 2;
          dHostility = -1;
          petMentalDelta = 3;
          speechLine = adultMode
            ? pickReply('adult', [
                `Eita... com uma cantada dessas de pertinho você me ganha fácil, sabia?`,
                `Olha a audácia! Adoro quando você solta uma dessas olhando nos olhos.`,
                `Assim você provoca demais... cuidado que eu levo a sério hein!`,
              ])
            : pickReply('sweet', [
                `Haha, essa cantada foi tão fofa que quase derreti aqui!`,
                `Boba e irresistível! Confesso que funcionou muito bem comigo!`,
                `Que cantada criativa! Me arrancou um sorriso bem apaixonado.`,
              ]);
          summary = `Mandou uma cantada leve correspondida (+Romance).`;
        }
        break;

      case 'romantic_close_flirt':
        stats.romanticCount += 1;
        dRomance = personality.directFlirtPreference === 'loves' ? 5 : 4;
        dFriend = 2;
        dTrust = 2;
        dHostility = -2;
        petMentalDelta = 4;
        petAffinityDelta = 0.6;
        speechLine = adultMode
          ? pickReply('adult', [
              `Fica assim pertinho mesmo... adoro sentir esse clima entre nós.`,
              `Quando você chega tão perto assim, o resto do parque até desaparece.`,
              `Esse clima quente entre a gente tá ficando difícil de disfarçar...`,
            ])
          : pickReply('sweet', [
              `Meu coração dispara quando você chega pertinho assim...`,
              `Não se afasta não... é tão bom sentir essa sintonia tão de perto.`,
              `Cada flerte seu deixa meu dia inteiro mais especial.`,
            ]);
        summary = `Flertou de pertinho com cumplicidade (+Romance).`;
        break;

      case 'romantic_hold_hands':
        stats.romanticCount += 1;
        dRomance = 5;
        dFriend = 2;
        dTrust = 3;
        dSympathy = 3;
        dHostility = -2;
        petMentalDelta = 5;
        petAffinityDelta = 0.8;
        speechLine = pickReply('ok', [
          `Segurar suas mãos e ganhar esse abraço quentinho é o melhor lugar do mundo.`,
          `Não quero soltar tão cedo... estar nos seus braços traz uma paz enorme.`,
          `Sua mão na minha encaixa perfeitamente — que abraço delicioso!`,
        ]);
        summary = `Deu as mãos e trocou um abraço carinhoso (+Romance).`;
        break;

      case 'romantic_kiss':
        stats.romanticCount += 1;
        dRomance = 6;
        dFriend = 3;
        dTrust = 4;
        dHostility = -3;
        petMentalDelta = 6;
        petAffinityDelta = 1.0;
        speechLine =
          rel.romance + dRomance >= 90
            ? pickReply('max', [
                `Esse beijo sela tudo que sinto por você... somos inseparáveis agora!`,
                `Cada beijo nosso parece uma promessa de ficarmos juntos pra sempre!`,
              ])
            : pickReply('kiss', [
                `Um beijo inesquecível... cada dia gosto ainda mais de você!`,
                `Fiquei sem fôlego... você beija de um jeito que para o tempo!`,
                `Queria que esse beijo durasse a tarde inteira...`,
              ]);
        summary = `Trocou um beijo romântico apaixonado (+Romance).`;
        break;

      case 'romantic_curtir_a_dois': {
        stats.romanticCount += 1;
        kind = 'curtir_a_dois';
        const outcome = evaluateCurtirADoisAcceptance({
          relationship: rel,
          personality,
          socialSaturation: decayedSaturation,
          petContext,
        });
        speechLine = outcome.speechLine;
        if (outcome.accepted) {
          dRomance = 5;
          dFriend = 3;
          dTrust = 4;
          dSympathy = 3;
          dHostility = -3;
          petMentalDelta = 24;
          petHappinessDelta = 10;
          petAffinityDelta = 1.6;
          stats.curtirADoisCount = (stats.curtirADoisCount ?? 0) + 1;
          curtirScene = {
            residentId: target.id,
            residentName: target.name,
            petName: safePet,
            appearance: target.appearance,
            speechLine: outcome.speechLine,
            romanceGain: dRomance,
            funGain: petMentalDelta,
            happinessGain: petHappinessDelta,
          };
          summary = `Momento especial "Curtir a Dois" vivido juntos atrás das cortinas!`;
        } else {
          dRomance = -1;
          dSympathy = -1;
          petMentalDelta = -1;
          petAffinityDelta = 0;
          summary = `Convidou para "Curtir a Dois", mas ${target.name} recusou com sinceridade no momento.`;
        }
        break;
      }

      // === RUDE / HOSTIL ===
      case 'hostile_snub':
        stats.ignoreCount += 1;
        dHostility = 4;
        dFriend = -3;
        dRomance = -2;
        dTrust = -2;
        petMentalDelta = -2;
        speechLine = pickReply('ok', [
          `Vai dar essa patada seca mesmo? Que falta de educação!`,
          `Se não quer conversar direito, era melhor nem ter parado aqui.`,
          `Nossa, quanta frieza gratuita! Guarde isso pra você.`,
        ]);
        summary = `Levou uma patada seca de ${safePet}.`;
        break;

      case 'hostile_irony':
        stats.conflictCount += 1;
        dHostility = 5;
        dFriend = -3;
        dRomance = -3;
        dSympathy = -3;
        petMentalDelta = -2;
        speechLine = pickReply('ok', [
          `Se é pra ficar reclamando com essa ironia toda, melhor nem conversar.`,
          `Que comentário amargo! Você sempre estraga o clima desse jeito?`,
          `Fala logo o que te incomoda sem esse sarcasmo cansativo!`,
        ]);
        summary = `Troca de ironias e reclamações amargas.`;
        break;

      case 'hostile_provoke':
        stats.conflictCount += 1;
        dHostility = 6;
        dFriend = -4;
        dRomance = -4;
        dSympathy = -4;
        petMentalDelta = -3;
        petAffinityDelta = -0.4;
        speechLine = adultMode
          ? pickReply('adult', [
              `Quer provocar, é? Olha o tamanho da sua língua antes de testar minha paciência!`,
              `Cuidado com essa marra toda, porque eu não levo desaforo pra casa não!`,
            ])
          : pickReply('ok', [
              `Qual é a sua?! Não precisa falar nesse tom comigo!`,
              `Para de me provocar! Já tô perdendo a paciência contigo!`,
              `Você tá procurando briga à toa, é?!`,
            ]);
        summary = `Discussão acalorada após provocação.`;
        break;

      case 'hostile_criticize_style':
        stats.conflictCount += 1;
        dHostility = 6;
        dFriend = -5;
        dRomance = -4;
        dSympathy = -5;
        petMentalDelta = -3;
        petAffinityDelta = -0.4;
        speechLine = pickReply('ok', [
          `Ninguém pediu sua opinião sobre o meu estilo! Olha pro seu próprio rabo antes de julgar!`,
          `Quem você pensa que é pra criticar minha roupa desse jeito?!`,
          `Que comentário mais deselegante e sem noção! Cuida da sua vida!`,
        ]);
        summary = `Crítica direta ao estilo gerou grande atrito.`;
        break;

      case 'hostile_insult':
        stats.conflictCount += adultMode ? 2 : 1;
        dHostility = adultMode ? 8 : 7;
        dFriend = adultMode ? -7 : -5;
        dRomance = adultMode ? -7 : -5;
        dTrust = adultMode ? -6 : -4;
        dSympathy = adultMode ? -6 : -4;
        petMentalDelta = adultMode ? -5 : -3;
        petAffinityDelta = -0.8;
        speechLine = adultMode
          ? pickReply('adult', [
              `Vai tomar no meio do seu juízo! Fala direito comigo, porra, ou some da minha frente!`,
              `Escuta aqui, seu(ua) sem noção do caralho: não dirige mais a palavra pra mim assim!`,
            ])
          : pickReply('ok', [
              `Seu projeto de pulga mal-humorada! Passou dos limites com essa boca suja!`,
              `Que absurdo! Não admito esse tipo de ofensa de jeito nenhum!`,
            ]);
        summary = adultMode
          ? `Xingo pesado (+18) agravou a rivalidade.`
          : `Xingo ácido e cômico agravou a rivalidade.`;
        break;
    }
  }

  const activeBoosts = petContext?.boosts;
  if (repetition.level !== 'consecutive') {
    if (action.tone === 'funny' && hasHappinessBoost(activeBoosts, 'chave_humor_zoeiro')) {
      if (dSympathy > 0) dSympathy = Math.ceil(dSympathy * 1.35);
      if (dFriend > 0) dFriend = Math.ceil(dFriend * 1.35);
    }
    if (
      (action.tone === 'talk' || action.tone === 'compliment') &&
      hasHappinessBoost(activeBoosts, 'charme_natural_passeio')
    ) {
      if (dFriend > 0) dFriend = Math.ceil(dFriend * 1.3);
      if (dSympathy > 0) dSympathy = Math.ceil(dSympathy * 1.3);
    }
    if (action.tone === 'romantic' && hasHappinessBoost(activeBoosts, 'sintonia_romance')) {
      if (dRomance > 0) dRomance = Math.ceil(dRomance * 1.35);
      if (curtirScene) {
        curtirScene = { ...curtirScene, romanceGain: dRomance };
      }
    }
  }
  if (hasHappinessBoost(activeBoosts, 'casca_grossa_drama')) {
    if (dHostility > 0) dHostility = Math.max(1, Math.round(dHostility * 0.75));
    if (petMentalDelta < 0) petMentalDelta = Math.round(petMentalDelta * 0.6);
  }

  const nextRel: CityResidentRelationshipAxes = {
    friendship: Math.max(0, Math.min(100, rel.friendship + dFriend)),
    romance: Math.max(0, Math.min(100, rel.romance + dRomance)),
    hostility: Math.max(0, Math.min(100, rel.hostility + dHostility)),
    trust: Math.max(0, Math.min(100, rel.trust + dTrust)),
    sympathy: Math.max(0, Math.min(100, rel.sympathy + dSympathy)),
  };

  // Saturation & 30-min social cooldown check (affected by Memória de Boa Conversa & Sintonia de Romance)
  let satCost = repetition.saturationCost;
  if (hasHappinessBoost(activeBoosts, 'memoria_boa_conversa')) {
    satCost *= 0.78;
  }
  if (action.tone === 'romantic' && hasHappinessBoost(activeBoosts, 'sintonia_romance')) {
    satCost *= 0.8;
  }
  const nextSaturation = decayedSaturation + Math.max(6, Math.round(satCost));
  const cooldownDurationMs = hasHappinessBoost(activeBoosts, 'memoria_boa_conversa')
    ? Math.round(RESIDENT_SOCIAL_COOLDOWN_MS * 0.7)
    : RESIDENT_SOCIAL_COOLDOWN_MS;
  let triggeredCooldown = false;
  if (nextSaturation >= RESIDENT_SOCIAL_SATURATION_LIMIT) {
    triggeredCooldown = true;
    stats.socialSaturation = 0;
    stats.sessionInteractionCount = 0;
    stats.cooldownInsistCount = 0;
    stats.socialCooldownUntil = nowMs + cooldownDurationMs;
    speechLine = `${speechLine} Já conversamos bastante agora — preciso dar uma respirada, depois a gente fala!`;
  } else {
    stats.socialSaturation = nextSaturation;
  }

  const record: CityResidentInteractionRecord = {
    id: `soc-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind,
    summary,
    timestamp: nowMs,
  };

  const preMilestoneResident: CityResident = {
    ...target,
    personality,
    relationship: nextRel,
    socialStats: stats,
    relationshipStatusRevealed:
      target.relationshipStatusRevealed ||
      (actionId === 'talk_relationship_status' && rel.friendship >= 15),
    unlockedPhoneContact:
      target.unlockedPhoneContact ||
      (Boolean(target.isTouristVisitor) && nextRel.friendship >= 15),
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };

  const milestoneCheck = detectNewlyUnlockedMilestone(
    rel,
    preMilestoneResident,
    stats.unlockedMilestones ?? []
  );
  stats.unlockedMilestones = milestoneCheck.nextUnlocked;

  const updatedResident: CityResident = {
    ...preMilestoneResident,
    socialStats: {
      ...stats,
      unlockedMilestones: milestoneCheck.nextUnlocked,
    },
  };

  const deltas: string[] = [];
  if (dFriend !== 0) deltas.push(`${dFriend > 0 ? '+' : ''}${dFriend} Amizade`);
  if (dRomance !== 0) deltas.push(`${dRomance > 0 ? '+' : ''}${dRomance} Romance`);
  if (dHostility !== 0) deltas.push(`${dHostility > 0 ? '+' : ''}${dHostility} Hostilidade`);
  if (traitNote) deltas.push(traitNote);

  const nextResidents = [...state.residents];
  nextResidents[idx] = updatedResident;

  return {
    nextState: {
      ...state,
      residents: nextResidents,
    },
    resident: updatedResident,
    ok: true,
    message: `${action.emoji} ${action.label}${deltas.length > 0 ? ` (${deltas.join(' · ')})` : ''}`,
    playerLine,
    speechLine,
    axisDeltas: { friendship: dFriend, romance: dRomance, hostility: dHostility },
    petMentalDelta,
    petAffinityDelta,
    petHappinessDelta,
    tone: action.tone,
    cooldownRemainingMs: triggeredCooldown ? cooldownDurationMs : 0,
    unlockedMilestone: milestoneCheck.banner,
    curtirScene,
  };
}

export function canInviteResidentForOuting(
  resident: CityResident,
  status: ResidentLocationStatus,
  mode: ParkOutingMode,
  petIsWorking: boolean
): { ok: boolean; reason?: string } {
  if (petIsWorking) {
    return {
      ok: false,
      reason: 'Seu pet está em turno no trabalho agora! Aguarde o fim do expediente.',
    };
  }
  if (!resident.hasMet) {
    return {
      ok: false,
      reason: 'Cumprimente e conheça este morador primeiro no parque.',
    };
  }
  if (status === 'working' || status === 'at_cart') {
    return {
      ok: false,
      reason:
        status === 'at_cart'
          ? `${resident.name} está trabalhando no Carrinho de Sorvetes agora (09h–18h). Convide fora do expediente ou na folga!`
          : `${resident.name} está cumprindo turno de trabalho no momento.`,
    };
  }
  const { friendship, romance, hostility } = resident.relationship;
  if (mode === 'outing') {
    if (hostility >= 50) {
      return {
        ok: false,
        reason: `${resident.name} está com muita hostilidade (${hostility}/100) para aceitar sair agora.`,
      };
    }
    if (friendship < 25) {
      return {
        ok: false,
        reason: `Requer vínculo amigável (Colega · Amizade ≥ 25) para convidar para Sair / Rolê.`,
      };
    }
    return { ok: true };
  }
  // mode === 'date'
  if (hostility >= 45) {
    return {
      ok: false,
      reason: `${resident.name} não aceita um encontro enquanto houver tanto atrito (${hostility}/100).`,
    };
  }
  if (romance < 10) {
    return {
      ok: false,
      reason: `Requer interesse romântico/paquera (Romance ≥ 10) para convidar para Encontro.`,
    };
  }
  return { ok: true };
}

export function applyParkOutingActivity(
  state: CityResidentsSaveState,
  residentId: string,
  mode: ParkOutingMode,
  activity: ParkOutingActivityId,
  petName: string,
  nowMs: number = Date.now(),
  boosts?: string[]
): {
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
  speechLine: string;
  deltaSummary: string;
  affinityGain: number;
  unlockedMilestone?: SocialMilestoneBannerData;
} {
  const idx = state.residents.findIndex((r) => r.id === residentId);
  if (idx < 0) {
    return {
      nextState: state,
      resident: null,
      speechLine: 'Que passeio gostoso!',
      deltaSummary: '',
      affinityGain: 0,
    };
  }

  const target = state.residents[idx];
  const rel = { ...target.relationship };
  const stats: CityResidentSocialStats = {
    ...(target.socialStats ?? createDefaultSocialStats()),
    lastInteractionAt: nowMs,
  };
  const safePet = petName.trim() || 'seu pet';

  let dFriend = 0;
  let dRomance = 0;
  let dHostility = -3;
  let dTrust = 3;
  let dSympathy = 3;
  let affinityGain = 2.5;
  let speechLine = '';
  let summary = '';

  if (activity === 'ice_cream') {
    dFriend = mode === 'outing' ? 6 : 4;
    dRomance = mode === 'date' ? 6 : 1;
    affinityGain = 3;
    speechLine =
      mode === 'date'
        ? pickNonRepeatingResidentLine(`outing:${target.id}:ice_date`, [
            `Dividir um sorvete geladinho aqui no parque com você é o meu programa favorito!`,
            `Cada colherada fica mais doce com você olhando assim pra mim!`,
          ])
        : pickNonRepeatingResidentLine(`outing:${target.id}:ice`, [
            `Tomar sorvete no parque com você e o ${safePet} não tem preço!`,
            `Nada melhor que um sorvete caprichado no meio de um rolê bom desses!`,
          ]);
    summary =
      mode === 'date'
        ? `Tomaram sorvete juntos em encontro romântico no parque.`
        : `Tomaram sorvete juntos durante o rolê no parque.`;
  } else if (activity === 'trail_bridge') {
    dFriend = mode === 'outing' ? 5 : 4;
    dRomance = mode === 'date' ? 6 : 1;
    affinityGain = 2.5;
    speechLine =
      mode === 'date'
        ? pickNonRepeatingResidentLine(`outing:${target.id}:trail_date`, [
            `A vista da ponte e da trilha fica mil vezes mais bonita com você ao meu lado.`,
            `Caminhar de mãos dadas por essa ponte parece cena de filme!`,
          ])
        : pickNonRepeatingResidentLine(`outing:${target.id}:trail`, [
            `Que caminhada revigorante pela trilha e pela ponte!`,
            `O ventinho da ponte com o ${safePet} correndo na frente renova a energia!`,
          ]);
    summary =
      mode === 'date'
        ? `Passearam pela trilha e ponte em encontro romântico.`
        : `Passearam juntos pela trilha e ponte do parque.`;
  } else {
    // benches
    stats.deepTalkCount += 1;
    dFriend = mode === 'outing' ? 6 : 4;
    dRomance = mode === 'date' ? 7 : 1;
    dTrust = 4;
    affinityGain = 3;
    speechLine =
      mode === 'date'
        ? pickNonRepeatingResidentLine(`outing:${target.id}:bench_date`, [
            `Sentar aqui no banco conversando sem pressa faz o tempo parar com você...`,
            `Só de encostar do seu lado nesse banco já esqueço de todo o resto.`,
          ])
        : pickNonRepeatingResidentLine(`outing:${target.id}:bench`, [
            `Que papo bom aqui nos bancos do parque! Valeu demais pelo rolê!`,
            `Parar nos bancos pra conversar com você e o ${safePet} deixou meu dia muito melhor!`,
          ]);
    summary =
      mode === 'date'
        ? `Conversa íntima e romântica nos bancos do parque.`
        : `Conversaram bastante nos bancos do parque.`;
  }

  const hasParkCharm = hasHappinessBoost(boosts, 'charme_natural_passeio');
  if (hasParkCharm) {
    dFriend = Math.round(dFriend * 1.3);
    dSympathy = Math.round(dSympathy * 1.3);
    affinityGain = Number((affinityGain * 1.15).toFixed(2));
  }
  const nextRel = {
    friendship: Math.max(0, Math.min(100, rel.friendship + dFriend)),
    romance: Math.max(0, Math.min(100, rel.romance + dRomance)),
    hostility: Math.max(0, Math.min(100, rel.hostility + dHostility)),
    trust: Math.max(0, Math.min(100, rel.trust + dTrust)),
    sympathy: Math.max(0, Math.min(100, rel.sympathy + dSympathy)),
  };

  const record: CityResidentInteractionRecord = {
    id: `out-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind: mode === 'date' ? 'date' : 'outing',
    summary,
    timestamp: nowMs,
  };

  const preMilestoneResident: CityResident = {
    ...target,
    relationship: nextRel,
    socialStats: stats,
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };
  const milestoneCheck = detectNewlyUnlockedMilestone(
    rel,
    preMilestoneResident,
    stats.unlockedMilestones ?? []
  );
  const updatedResident: CityResident = {
    ...preMilestoneResident,
    socialStats: {
      ...stats,
      unlockedMilestones: milestoneCheck.nextUnlocked,
    },
  };

  const nextResidents = [...state.residents];
  nextResidents[idx] = updatedResident;

  const parts = [`+${dFriend} Amizade`];
  if (dRomance > 0) parts.push(`+${dRomance} Romance`);
  parts.push('-3 Atrito');

  return {
    nextState: {
      ...state,
      residents: nextResidents,
    },
    resident: updatedResident,
    speechLine,
    deltaSummary: parts.join(' · '),
    affinityGain,
    unlockedMilestone: milestoneCheck.banner ?? undefined,
  };
}

export function completeParkOutingSession(
  state: CityResidentsSaveState,
  outing: ActiveParkOuting,
  petName: string,
  nowMs: number = Date.now()
): {
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
  bonusSummary: string;
  unlockedMilestone?: SocialMilestoneBannerData;
} {
  const idx = state.residents.findIndex((r) => r.id === outing.residentId);
  if (idx < 0) {
    return { nextState: state, resident: null, bonusSummary: '' };
  }
  const target = state.residents[idx];
  const stats: CityResidentSocialStats = {
    ...(target.socialStats ?? createDefaultSocialStats()),
    lastInteractionAt: nowMs,
  };
  const hadActivities = outing.activitiesDone.length > 0;
  if (outing.mode === 'date') {
    stats.dateCount += 1;
  } else {
    stats.outingCount += 1;
  }

  const dFriend = hadActivities ? (outing.mode === 'outing' ? 4 : 3) : 1;
  const dRomance = hadActivities && outing.mode === 'date' ? 5 : 0;
  const safePet = petName.trim() || 'seu pet';

  const nextRel = {
    ...target.relationship,
    friendship: Math.min(100, target.relationship.friendship + dFriend),
    romance: Math.min(100, target.relationship.romance + dRomance),
    hostility: Math.max(0, target.relationship.hostility - (hadActivities ? 2 : 1)),
  };

  const record: CityResidentInteractionRecord = {
    id: `endout-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind: outing.mode === 'date' ? 'date' : 'outing',
    summary:
      outing.mode === 'date'
        ? `Concluiu um Encontro com ${safePet} (${outing.activitiesDone.length} atividade(s) no parque).`
        : `Concluiu um Rolê no parque com ${safePet} (${outing.activitiesDone.length} atividade(s)).`,
    timestamp: nowMs,
  };

  const preMilestoneResident: CityResident = {
    ...target,
    relationship: nextRel,
    socialStats: stats,
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };
  const milestoneCheck = detectNewlyUnlockedMilestone(
    target.relationship,
    preMilestoneResident,
    stats.unlockedMilestones ?? []
  );
  const updatedResident: CityResident = {
    ...preMilestoneResident,
    socialStats: {
      ...stats,
      unlockedMilestones: milestoneCheck.nextUnlocked,
    },
  };
  const nextResidents = [...state.residents];
  nextResidents[idx] = updatedResident;

  return {
    nextState: {
      ...state,
      residents: nextResidents,
    },
    resident: updatedResident,
    bonusSummary:
      dRomance > 0
        ? `+${dFriend} Amizade · +${dRomance} Romance`
        : `+${dFriend} Amizade`,
    unlockedMilestone: milestoneCheck.banner ?? undefined,
  };
}

export function applyResidentGreeting(
  state: CityResidentsSaveState,
  residentId: string,
  petName: string,
  nowMs: number = Date.now(),
  adultMode: boolean = false,
  boosts?: string[]
): {
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
  playerLine: string;
  speechLine: string;
  axisDeltas: { friendship: number; romance: number; hostility: number };
  firstContact: boolean;
  inCooldown?: boolean;
  insistedPenalized?: boolean;
  message?: string;
  unlockedMilestone?: SocialMilestoneBannerData | null;
} {
  const idx = state.residents.findIndex((r) => r.id === residentId);
  if (idx < 0) {
    return {
      nextState: state,
      resident: null,
      playerLine: 'Olá!',
      speechLine: 'Olá! Que ótimo passear pelo parque hoje.',
      axisDeltas: { friendship: 0, romance: 0, hostility: 0 },
      firstContact: false,
    };
  }

  const target = state.residents[idx];
  const safePetName = petName.trim() || 'seu pet';
  const playerGreetLine = !target.hasMet
    ? pickNonRepeatingResidentLine(`pgreet:first:${target.id}`, [
        `Oi! Eu e o ${safePetName} ainda não nos apresentamos — muito prazer!`,
        `Olá! Tudo bem? Vi você por aqui e viemos dar um oi!`,
      ])
    : pickNonRepeatingResidentLine(`pgreet:${target.id}`, [
        `Oi, ${target.name}! Que bom te encontrar por aqui hoje!`,
        `E aí, ${target.name}! Eu e ${safePetName} passamos pra acenar um oi!`,
        `Olá de novo, ${target.name}! Como estão as coisas?`,
      ]);
  const isFirstContact = !target.hasMet;
  if (!isFirstContact && getResidentSocialCooldownRemainingMs(target, nowMs) > 0) {
    const prevStats = target.socialStats ?? createDefaultSocialStats();
    const personality = getResidentPersonality(target);
    const prevInsist = prevStats.cooldownInsistCount ?? 0;

    if (prevInsist === 0) {
      const updatedResident: CityResident = {
        ...target,
        personality,
        socialStats: {
          ...prevStats,
          cooldownInsistCount: 1,
        },
      };
      const nextResidents = [...state.residents];
      nextResidents[idx] = updatedResident;
      return {
        nextState: {
          ...state,
          residents: nextResidents,
        },
        resident: updatedResident,
        playerLine: playerGreetLine,
        speechLine: pickNaturalRefusalLine(GREET_COOLDOWN_LINES),
        axisDeltas: { friendship: 0, romance: 0, hostility: 0 },
        firstContact: false,
        inCooldown: true,
        insistedPenalized: false,
      };
    }

    const dFriend = adultMode ? -3 : -2;
    const rawHostility = adultMode ? 4 : 3;
    const dHostility = hasHappinessBoost(boosts, 'casca_grossa_drama')
      ? Math.max(1, rawHostility - 1)
      : rawHostility;
    const dSympathy = -2;
    const rel = target.relationship;
    const nextRel: CityResidentRelationshipAxes = {
      ...rel,
      friendship: Math.max(0, Math.min(100, rel.friendship + dFriend)),
      hostility: Math.max(0, Math.min(100, rel.hostility + dHostility)),
      sympathy: Math.max(0, Math.min(100, rel.sympathy + dSympathy)),
    };
    const nextInsist = prevInsist + 1;
    const speechLine = buildCooldownInsistenceLine(
      target,
      personality,
      'greet',
      adultMode,
      nextInsist
    );
    const nextStats: CityResidentSocialStats = {
      ...prevStats,
      cooldownInsistCount: nextInsist,
      conflictCount: prevStats.conflictCount + 1,
    };
    const safePet = petName.trim() || 'seu pet';
    const record: CityResidentInteractionRecord = {
      id: `greet-insist-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'hostile',
      summary: `${safePet} insistiu em cumprimentar durante a pausa e irritou ${target.name}.`,
      timestamp: nowMs,
    };
    const preMilestoneResident: CityResident = {
      ...target,
      personality,
      relationship: nextRel,
      socialStats: nextStats,
      interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
    };
    const milestoneCheck = detectNewlyUnlockedMilestone(
      rel,
      preMilestoneResident,
      nextStats.unlockedMilestones ?? []
    );
    const updatedResident: CityResident = {
      ...preMilestoneResident,
      socialStats: {
        ...nextStats,
        unlockedMilestones: milestoneCheck.nextUnlocked,
      },
    };
    const nextResidents = [...state.residents];
    nextResidents[idx] = updatedResident;
    return {
      nextState: {
        ...state,
        residents: nextResidents,
      },
      resident: updatedResident,
      playerLine: playerGreetLine,
      speechLine,
      axisDeltas: { friendship: dFriend, romance: 0, hostility: dHostility },
      firstContact: false,
      inCooldown: true,
      insistedPenalized: true,
      message: `💢 Insistiu na pausa social (${dFriend} Amizade · +${dHostility} Hostilidade)`,
      unlockedMilestone: milestoneCheck.banner,
    };
  }

  const recentGreet =
    typeof target.lastGreetedAt === 'number' &&
    nowMs - target.lastGreetedAt < 2 * 60 * 1000;

  const hasParkCharm = hasHappinessBoost(boosts, 'charme_natural_passeio');
  const rawFriend = isFirstContact ? 8 : recentGreet ? 0 : 4;
  const deltaFriend =
    rawFriend > 0 && hasParkCharm ? Math.round(rawFriend * 1.3) : rawFriend;
  const deltaTrust = isFirstContact ? 5 : recentGreet ? 0 : 2;
  const rawSympathy = isFirstContact ? 6 : recentGreet ? 0 : 2;
  const deltaSympathy =
    rawSympathy > 0 && hasParkCharm ? Math.round(rawSympathy * 1.3) : rawSympathy;

  const safePet = petName.trim() || 'seu pet';
  const roleLabel =
    target.role === 'sorveteiro'
      ? 'sou quem cuida do carrinho de sorvetes daqui'
      : 'moro aqui pelo bairro';

  const speechLine = isFirstContact
    ? pickNonRepeatingResidentLine(`greet:first:${target.id}`, [
        `Prazer em conhecer vocês! Eu me chamo ${target.name} e ${roleLabel}. Que simpatia o ${safePet}!`,
        `Oiê! Muito prazer, sou ${target.name}! Adorei conhecer você e o ${safePet} hoje.`,
      ])
    : recentGreet
      ? pickNonRepeatingResidentLine(`greet:recent:${target.id}`, [
          `Haha, oi de novo! Que bom ver você e o ${safePet} aproveitando o parque.`,
          `Olha só quem apareceu outra vez! Aproveitem bastante o passeio!`,
        ])
      : target.role === 'sorveteiro'
        ? pickNonRepeatingResidentLine(`greet:cart:${target.id}`, [
            `Oi! Que bom te ver de novo por aqui, ${safePet}! Se bater vontade de um sorvete refrescante, é só chamar.`,
            `E aí, campeões! O movimento do carrinho fica bem mais alegre quando vocês passam aqui!`,
          ])
        : pickNonRepeatingResidentLine(`greet:repeat:${target.id}`, [
            `Olá! O parque está super agradável hoje, não acha? Adorei rever você e o ${safePet}!`,
            `Oi!! Estava mesmo torcendo para encontrar rostos amigáveis por aqui hoje!`,
            `Que surpresa boa rever vocês! Como anda a rotina da casa hoje?`,
          ]);

  const record: CityResidentInteractionRecord = {
    id: `greet-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'greet',
    summary: isFirstContact
      ? `Primeiro contato com ${safePet} no Parque Municipal.`
      : `Cumprimento simpático com ${safePet} no Parque.`,
    timestamp: nowMs,
  };

  const nextFriendship = Math.min(100, target.relationship.friendship + deltaFriend);
  const updatedResident: CityResident = {
    ...target,
    hasMet: true,
    firstMetAt: target.firstMetAt ?? nowMs,
    lastGreetedAt: nowMs,
    greetCount: target.greetCount + 1,
    unlockedPhoneContact:
      target.unlockedPhoneContact || (Boolean(target.isTouristVisitor) && nextFriendship >= 15),
    relationship: {
      ...target.relationship,
      friendship: nextFriendship,
      trust: Math.min(100, target.relationship.trust + deltaTrust),
      sympathy: Math.min(100, target.relationship.sympathy + deltaSympathy),
    },
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };

  const nextResidents = [...state.residents];
  nextResidents[idx] = updatedResident;

  return {
    nextState: {
      ...state,
      residents: nextResidents,
    },
    resident: updatedResident,
    playerLine: playerGreetLine,
    speechLine,
    axisDeltas: { friendship: deltaFriend, romance: 0, hostility: 0 },
    firstContact: isFirstContact,
  };
}

export function applyResidentIceCreamPurchase(
  state: CityResidentsSaveState,
  residentId: string,
  item: IceCreamMenuItem,
  petName: string,
  nowMs: number = Date.now()
): {
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
  speechLine: string;
} {
  const idx = state.residents.findIndex((r) => r.id === residentId);
  if (idx < 0) {
    return {
      nextState: state,
      resident: null,
      speechLine: `Aqui está seu ${item.name}! Bom proveito!`,
    };
  }

  const target = state.residents[idx];
  const safePet = petName.trim() || 'seu pet';
  const record: CityResidentInteractionRecord = {
    id: `ice-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'ice_cream',
    summary: `Serviu ${item.emoji} ${item.name} para ${safePet} (${item.price} moedas).`,
    timestamp: nowMs,
  };

  const updatedResident: CityResident = {
    ...target,
    hasMet: target.hasMet,
    iceCreamsBought: target.iceCreamsBought + 1,
    relationship: {
      ...target.relationship,
      friendship: Math.min(100, target.relationship.friendship + 5),
      trust: Math.min(100, target.relationship.trust + 4),
      sympathy: Math.min(100, target.relationship.sympathy + 4),
    },
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };

  const nextResidents = [...state.residents];
  nextResidents[idx] = updatedResident;

  return {
    nextState: {
      ...state,
      residents: nextResidents,
    },
    resident: updatedResident,
    speechLine: `Caprichei nesse ${item.name} para o ${safePet}! Aproveitem o passeio no parque!`,
  };
}

export function applyResidentIceCreamGigReward(
  state: CityResidentsSaveState,
  residentId: string,
  scoreCount: number,
  coinsEarned: number,
  petName: string,
  nowMs: number = Date.now()
): {
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
} {
  const idx = state.residents.findIndex((r) => r.id === residentId);
  if (idx < 0) {
    return { nextState: state, resident: null };
  }
  const target = state.residents[idx];
  const safePet = petName.trim() || 'seu pet';
  const stats: CityResidentSocialStats = {
    ...(target.socialStats ?? createDefaultSocialStats()),
    workTalkCount: (target.socialStats?.workTalkCount ?? 0) + 1,
    lastInteractionAt: nowMs,
  };
  const record: CityResidentInteractionRecord = {
    id: `icegig-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'ice_cream',
    summary: `${safePet} fez Bico na Sorveteria (${scoreCount} pedidos, +${coinsEarned}🪙).`,
    timestamp: nowMs,
  };
  const updatedResident: CityResident = {
    ...target,
    relationship: {
      ...target.relationship,
      friendship: Math.min(100, target.relationship.friendship + 4),
      trust: Math.min(100, target.relationship.trust + 3),
      sympathy: Math.min(100, target.relationship.sympathy + 3),
    },
    socialStats: stats,
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };
  const nextResidents = [...state.residents];
  nextResidents[idx] = updatedResident;
  return {
    nextState: {
      ...state,
      residents: nextResidents,
    },
    resident: updatedResident,
  };
}

export function canInviteCohabitation(
  resident: CityResident,
  houseTier: HouseTier,
  allResidents: CityResident[]
): { ok: boolean; reason?: string } {
  if (resident.cohabitation?.cohabiting || resident.futureHomeHouseId === 'house-1') {
    return {
      ok: false,
      reason: `${resident.name} já mora junto com vocês na Casa do Pitoco!`,
    };
  }
  const existingPartner = allResidents.find(
    (r) =>
      r.id !== resident.id &&
      (r.cohabitation?.cohabiting || r.futureHomeHouseId === 'house-1')
  );
  if (existingPartner) {
    return {
      ok: false,
      reason: `${existingPartner.name} já mora com vocês na Casa do Pitoco (capacidade máxima da casa: 2 pets).`,
    };
  }
  if (!resident.hasMet) {
    return {
      ok: false,
      reason: 'Cumprimente e conheça este pet antes de convidá-lo para morar junto.',
    };
  }
  const currentHouseLevel = houseTier + 1;
  if (currentHouseLevel < 3) {
    return {
      ok: false,
      reason: `Amplie a Casa do Pitoco para o Nível 3+ na Loja de Móveis (nível atual: Nv. ${currentHouseLevel}).`,
    };
  }
  if (resident.relationship.romance < 70) {
    return {
      ok: false,
      reason: `Requer vínculo romântico avançado: Namorado(a) ou Cônjuge (Romance ≥ 70; atual: ${resident.relationship.romance}/100).`,
    };
  }
  if (resident.relationship.hostility >= 35) {
    return {
      ok: false,
      reason: `Atrito muito alto (${resident.relationship.hostility}/100). Reduza a hostilidade abaixo de 35 antes de morar junto.`,
    };
  }
  return { ok: true };
}

export function moveResidentIntoPlayerHouse(
  state: CityResidentsSaveState,
  residentId: string,
  houseTier: HouseTier,
  petName: string,
  nowMs: number = Date.now()
): {
  ok: boolean;
  message: string;
  speechLine: string;
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
  previousHouseId: string | null;
} {
  const idx = state.residents.findIndex((r) => r.id === residentId);
  if (idx < 0) {
    return {
      ok: false,
      message: 'Morador não encontrado.',
      speechLine: '',
      nextState: state,
      resident: null,
      previousHouseId: null,
    };
  }

  const target = state.residents[idx];
  const check = canInviteCohabitation(target, houseTier, state.residents);
  if (!check.ok) {
    return {
      ok: false,
      message: check.reason ?? 'Requisitos de Morar Junto ainda não atendidos.',
      speechLine: 'Ainda precisamos dar um passo de cada vez antes de dividirmos o mesmo teto.',
      nextState: state,
      resident: target,
      previousHouseId: null,
    };
  }

  const safePet = petName.trim() || 'seu pet';
  const previousHouseId = target.futureHomeHouseId;
  const nowDate = new Date(nowMs);
  const workingNow = isResidentOnWorkSchedule(target, nowDate);
  const nextParkRoll = !workingNow
    ? {
        ...target.parkRoll,
        inPark: false,
        offParkState: 'at_home' as const,
      }
    : target.parkRoll;
  const record: CityResidentInteractionRecord = {
    id: `cohab-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'romantic',
    summary: `Mudou-se para a Casa do ${safePet} para morarem juntos!`,
    timestamp: nowMs,
  };

  const movedTarget: CityResident = {
    ...target,
    futureHomeHouseId: 'house-1',
    householdBond: null,
    parkRoll: nextParkRoll,
    cohabitation: {
      requiredHouseLevel: 3,
      cohabiting: true,
      futureMoveInNote: `Morando junto com ${safePet} na Casa Nº 101`,
      householdBondContext: null,
    },
    relationship: {
      ...target.relationship,
      friendship: Math.min(100, target.relationship.friendship + 5),
      trust: Math.min(100, target.relationship.trust + 8),
      sympathy: Math.min(100, target.relationship.sympathy + 6),
    },
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };

  const replaced = [...state.residents];
  replaced[idx] = movedTarget;
  const households = buildHouseholdsMap(replaced);
  const residents = attachHouseholdBondsToResidents(replaced, households);
  const finalResident = residents.find((r) => r.id === residentId) ?? movedTarget;

  return {
    ok: true,
    message: `🏡 ${finalResident.name} aceitou morar junto com vocês na Casa do ${safePet}!`,
    speechLine: `Sim!! Vou arrumar minhas coisas agora mesmo — morar com você e o ${safePet} é um sonho realizado!`,
    nextState: {
      ...state,
      residents,
      households,
    },
    resident: finalResident,
    previousHouseId,
  };
}

// ============================================================================
// BLOCO 4: VISITANTES TURISTAS (5%), TELEFONE INTERATIVO & MAPA DA CIDADE
// ============================================================================

const TOURIST_ORIGIN_CITIES = [
  'Serra Verde',
  'Vila das Flores',
  'Praia Dourada',
  'Vale do Sol',
  'Lagoa Azul',
];

export const PARK_TOURIST_SPAWN_CHANCE = 0.05;

export function rollParkTouristVisitor(
  state: CityResidentsSaveState,
  nowMs: number = Date.now(),
  playerExclude?: PlayerResidentExclusion
): {
  nextState: CityResidentsSaveState;
  spawnedTourist: CityResident | null;
} {
  // Clear temporary park presence from previous park entries on tourists
  const clearedResidents = state.residents.map((r) =>
    r.isTouristVisitor && r.parkRoll?.inPark
      ? { ...r, parkRoll: { ...r.parkRoll, inPark: false } }
      : r
  );

  // Drop un-met stale tourists so save never bloats while keeping all met tourists
  const prunedResidents = clearedResidents.filter(
    (r) => !r.isTouristVisitor || r.hasMet
  );

  if (Math.random() >= PARK_TOURIST_SPAWN_CHANCE) {
    const changed = prunedResidents.length !== state.residents.length ||
      clearedResidents.some((r, idx) => r !== state.residents[idx]);
    return {
      nextState: changed ? { ...state, residents: prunedResidents } : state,
      spawnedTourist: null,
    };
  }

  const existingTourists = prunedResidents.filter((r) => r.isTouristVisitor);
  if (existingTourists.length > 0 && Math.random() < 0.4) {
    const returning = pickRandom(existingTourists);
    const windowId = getWindowIdForTime(nowMs);
    const updatedReturning: CityResident = {
      ...returning,
      parkRoll: {
        windowId,
        windowEndsAt: getWindowEndForId(windowId),
        inPark: true,
        offParkState: 'at_home',
      },
    };
    return {
      nextState: {
        ...state,
        residents: prunedResidents.map((r) =>
          r.id === returning.id ? updatedReturning : r
        ),
      },
      spawnedTourist: updatedReturning,
    };
  }

  const usedCatalogIds = new Set(prunedResidents.map((r) => r.appearance.catalogId));
  const [entry] = pickCatalogEntriesForGenders(
    [Math.random() < 0.5 ? 'feminino' : 'masculino'],
    usedCatalogIds,
    playerExclude
  );
  if (!entry) {
    return {
      nextState: { ...state, residents: prunedResidents },
      spawnedTourist: null,
    };
  }

  const resId = `tourist-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 5)}`;
  const originCity = pickRandom(TOURIST_ORIGIN_CITIES);
  const windowId = getWindowIdForTime(nowMs);
  const tourist: CityResident = {
    id: resId,
    name: entry.name,
    gender: entry.gender,
    age: generateResidentAge(`${resId}-${entry.name}`),
    role: 'morador',
    dayOffWeekday: 0,
    appearance: catalogEntryToAppearance(entry, false),
    personality: buildResidentPersonality(`${resId}-${entry.name}`, entry.gender),
    hasMet: false,
    greetCount: 0,
    iceCreamsBought: 0,
    relationship: {
      friendship: 0,
      romance: 0,
      hostility: 0,
      trust: 0,
      sympathy: 0,
    },
    socialStats: createDefaultSocialStats(),
    cohabitation: createDefaultCohabitationMeta(),
    interactionHistory: [],
    parkRoll: {
      windowId,
      windowEndsAt: getWindowEndForId(windowId),
      inPark: true,
      offParkState: 'at_home',
    },
    isTouristVisitor: true,
    touristOriginCity: originCity,
    unlockedPhoneContact: false,
    futureHomeHouseId: 'tourist',
    householdBond: null,
    futureJobMeta: {
      occupationLabel: `Turista (${originCity})`,
      canOfferPartTimeGig: false,
    },
  };

  return {
    nextState: {
      ...state,
      residents: [...prunedResidents, tourist],
    },
    spawnedTourist: tourist,
  };
}

export function applyNeighborWalkToParkOverride(
  state: CityResidentsSaveState,
  residentId: string,
  nowMs: number = Date.now()
): CityResidentsSaveState {
  const until = nowMs + 10 * 60 * 1000;
  return {
    ...state,
    residents: state.residents.map((r) =>
      r.id === residentId ? { ...r, parkOverrideUntil: until } : r
    ),
  };
}

export interface OutgoingPhoneCallResult {
  nextState: CityResidentsSaveState;
  resident: CityResident | null;
  answered: boolean;
  accepted: boolean;
  action: 'chat' | 'invite_visit';
  speechLine: string;
  statusText: string;
  petMentalDelta: number;
  petAffinityDelta: number;
}

export function evaluateOutgoingPhoneCall(
  state: CityResidentsSaveState,
  residentId: string,
  action: 'chat' | 'invite_visit',
  petName: string,
  nowMs: number = Date.now()
): OutgoingPhoneCallResult {
  const idx = state.residents.findIndex((r) => r.id === residentId);
  if (idx < 0) {
    return {
      nextState: state,
      resident: null,
      answered: false,
      accepted: false,
      action,
      speechLine: 'Número indisponível no momento.',
      statusText: 'Contato não encontrado.',
      petMentalDelta: 0,
      petAffinityDelta: 0,
    };
  }

  const target = state.residents[idx];
  const safePet = petName.trim() || 'seu pet';
  const rel = target.relationship;
  const nowDate = new Date(nowMs);
  const workingNow = !target.isTouristVisitor && isResidentOnWorkSchedule(target, nowDate);
  const cooldownMs = getResidentSocialCooldownRemainingMs(target, nowMs);

  if (rel.hostility >= 65) {
    return {
      nextState: state,
      resident: target,
      answered: false,
      accepted: false,
      action,
      speechLine: 'Chamada recusada imediatamente...',
      statusText: `${target.name} não quis atender por causa da rivalidade.`,
      petMentalDelta: -1,
      petAffinityDelta: 0,
    };
  }

  // Answer probability scaled by relationship tier
  const answerProb =
    rel.friendship >= 80 || rel.romance >= 70
      ? 0.96
      : rel.friendship >= 50
        ? 0.9
        : rel.friendship >= 25
          ? 0.72
          : 0.5;

  const adjustedAnswerProb = workingNow ? answerProb * 0.65 : answerProb;
  const answered = Math.random() < adjustedAnswerProb;

  if (!answered) {
    return {
      nextState: state,
      resident: target,
      answered: false,
      accepted: false,
      action,
      speechLine: 'Chamou até cair na caixa postal... ninguém atendeu agora.',
      statusText: `${target.name} não atendeu a ligação.`,
      petMentalDelta: 0,
      petAffinityDelta: 0,
    };
  }

  if (cooldownMs > 0) {
    return {
      nextState: state,
      resident: target,
      answered: true,
      accepted: false,
      action,
      speechLine: `Oi ${safePet}! Acabamos de conversar bastante hoje, preciso descansar um pouco agora. Depois nos falamos!`,
      statusText: `${target.name} atendeu, mas preferiu descansar da conversa por agora.`,
      petMentalDelta: 1,
      petAffinityDelta: 0,
    };
  }

  if (action === 'chat') {
    const chatProb =
      rel.friendship >= 80 || rel.romance >= 70
        ? 0.96
        : rel.friendship >= 50
          ? 0.9
          : rel.friendship >= 25
            ? 0.75
            : 0.5;
    const accepted = Math.random() < (workingNow ? chatProb * 0.7 : chatProb);

    if (!accepted) {
      return {
        nextState: state,
        resident: target,
        answered: true,
        accepted: false,
        action,
        speechLine: workingNow
          ? `Oi! Estou no meio do expediente agora, não consigo bater papo direito. Falamos depois!`
          : `Oi! Estou bem ocupado(a) aqui em casa agora, quem sabe conversamos mais tarde?`,
        statusText: `${target.name} atendeu, mas não podia conversar agora.`,
        petMentalDelta: 1,
        petAffinityDelta: 0,
      };
    }

    const dFriend = rel.friendship >= 50 ? 3 : 2;
    const record: CityResidentInteractionRecord = {
      id: `phone-chat-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
      kind: 'talk',
      summary: `Ligação agradável pelo telefone de casa com ${safePet}.`,
      timestamp: nowMs,
    };
    const updatedTarget: CityResident = {
      ...target,
      relationship: {
        ...rel,
        friendship: Math.min(100, rel.friendship + dFriend),
        trust: Math.min(100, rel.trust + 2),
        sympathy: Math.min(100, rel.sympathy + 2),
      },
      interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
    };
    const nextResidents = [...state.residents];
    nextResidents[idx] = updatedTarget;

    return {
      nextState: { ...state, residents: nextResidents },
      resident: updatedTarget,
      answered: true,
      accepted: true,
      action,
      speechLine: target.isTouristVisitor
        ? `Alô, ${safePet}!! Que surpresa boa receber sua ligação aqui em ${target.touristOriginCity ?? 'minha cidade'}! Batemos um papo ótimo.`
        : `Alô, ${safePet}! Adorei sua ligação! Ficamos colocando os assuntos do bairro em dia.`,
      statusText: `Ligação de conversa com ${target.name} (+${dFriend} Amizade)!`,
      petMentalDelta: 7,
      petAffinityDelta: 0.8,
    };
  }

  // action === 'invite_visit'
  if (workingNow) {
    return {
      nextState: state,
      resident: target,
      answered: true,
      accepted: false,
      action,
      speechLine: `Poxa, ainda estou no horário de trabalho agora! Me chama fora do expediente ou na minha folga!`,
      statusText: `${target.name} está trabalhando no momento e não pode visitar.`,
      petMentalDelta: 1,
      petAffinityDelta: 0,
    };
  }

  if (target.isTouristVisitor && rel.friendship < 40) {
    return {
      nextState: state,
      resident: target,
      answered: true,
      accepted: false,
      action,
      speechLine: `Moro em ${target.touristOriginCity ?? 'outra cidade'}, então viajar até aí pede uma amizade mais forte primeiro! Quem sabe quando estivermos mais próximos?`,
      statusText: `${target.name} mora fora da cidade e precisa de mais amizade para viajar até sua casa.`,
      petMentalDelta: 1,
      petAffinityDelta: 0,
    };
  }

  const visitProb = target.isTouristVisitor
    ? rel.friendship >= 75
      ? 0.52
      : 0.32
    : rel.friendship >= 80 || rel.romance >= 70
      ? 0.94
      : rel.friendship >= 50
        ? 0.85
        : rel.friendship >= 25
          ? 0.45
          : 0.12;

  const accepted = Math.random() < visitProb;

  if (!accepted) {
    return {
      nextState: state,
      resident: target,
      answered: true,
      accepted: false,
      action,
      speechLine: target.isTouristVisitor
        ? `Hoje fica difícil pegar estrada de ${target.touristOriginCity ?? 'longe'} até aí, mas vamos mantendo contato!`
        : `Hoje acabei me enrolando com uns afazeres por aqui, mas combinamos uma visita numa próxima!`,
      statusText: `${target.name} agradeceu o convite, mas não pôde visitar hoje.`,
      petMentalDelta: 1,
      petAffinityDelta: 0,
    };
  }

  const record: CityResidentInteractionRecord = {
    id: `phone-visit-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'talk',
    summary: `Aceitou o convite por telefone para visitar a casa de ${safePet}!`,
    timestamp: nowMs,
  };
  const updatedTarget: CityResident = {
    ...target,
    relationship: {
      ...rel,
      friendship: Math.min(100, rel.friendship + 3),
      trust: Math.min(100, rel.trust + 2),
      sympathy: Math.min(100, rel.sympathy + 3),
    },
    interactionHistory: [record, ...target.interactionHistory].slice(0, 30),
  };
  const nextResidents = [...state.residents];
  nextResidents[idx] = updatedTarget;

  return {
    nextState: { ...state, residents: nextResidents },
    resident: updatedTarget,
    answered: true,
    accepted: true,
    action,
    speechLine: target.isTouristVisitor
      ? `Sabe de uma coisa? Vou pegar a estrada de ${target.touristOriginCity ?? 'minha cidade'} agora mesmo para visitar vocês!`
      : `Com certeza!! Já estou saindo daqui e chego aí na sua casa em um instante, ${safePet}!`,
    statusText: `${target.name} aceitou visitar sua casa!`,
    petMentalDelta: 10,
    petAffinityDelta: 1.2,
  };
}

