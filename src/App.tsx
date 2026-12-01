import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMenuOpenGuard } from './hooks/useMenuOpenGuard';
import { AchievementsModal } from './components/AchievementsModal';
import { ArtGalleryModal } from './components/ArtGalleryModal';
import { BasketballMinigameModal } from './components/BasketballMinigameModal';
import { BathroomFixtureModal } from './components/BathroomFixtureModal';
import { BillPaymentMinigameModal } from './components/BillPaymentMinigameModal';
import { BookshelfModal } from './components/BookshelfModal';
import {
  CareerCelebrationBanner,
  CareerDismissalModal,
} from './components/CareerCelebrationBanner';
import { ChatDrawer } from './components/ChatDrawer';
import { CityMapModal, type CityPlaceId } from './components/CityMapModal';
import { CleaningMinigameModal } from './components/CleaningMinigameModal';
import { CollaborativeCanvasModal } from './components/CollaborativeCanvasModal';
import {
  CompanionCreatorModal,
  type CompanionConfirmPayload,
} from './components/CompanionCreatorModal';
import { CookingMinigameModal } from './components/CookingMinigameModal';
import { DiaryLockpickMinigameModal } from './components/DiaryLockpickMinigameModal';
import { DiaryModal, type DiarySneakInfo, type DiaryViewPhase } from './components/DiaryModal';
import { DishwashingMinigameModal } from './components/DishwashingMinigameModal';
import { EaselModal } from './components/EaselModal';
import { FishingMinigameModal } from './components/FishingMinigameModal';
import { FlappyPetModal } from './components/FlappyPetModal';
import { FridgeModal } from './components/FridgeModal';
import { PlantCareMinigameModal } from './components/PlantCareMinigameModal';
import { InventoryBar } from './components/InventoryBar';
import { InventoryModal } from './components/InventoryModal';
import { LakeActionModal } from './components/LakeActionModal';
import { MailboxModal } from './components/MailboxModal';
import { NeighborHouseScene } from './components/NeighborHouseScene';
import { ParkResidentModal, ResidentPortrait } from './components/ParkResidentModal';
import { ParkScene } from './components/ParkScene';
import { PenaltyMinigameModal } from './components/PenaltyMinigameModal';
import { PetProfileModal } from './components/PetProfileModal';
import { PetRadialMenu } from './components/PetRadialMenu';
import {
  PhoneCallModal,
  type ActivePhoneCall,
  type AnsweredPhoneCallCard,
} from './components/PhoneCallModal';
import { QuickGigMinigameModal } from './components/QuickGigMinigameModal';
import { RepairModal } from './components/RepairModal';
import { RhythmMinigameModal } from './components/RhythmMinigameModal';
import { ShopModal, type ShopTab, type StoreVenue } from './components/ShopModal';
import { SocialHubModal } from './components/SocialHubModal';
import { type SimTimeScale, TopHud, type TopHudQueueItem } from './components/TopHud';
import {
  TrashPestMinigameModal,
  type TrashPestKind,
} from './components/TrashPestMinigameModal';
import { TvChannelModal } from './components/TvChannelModal';
import { TutorialPopupModal } from './components/TutorialPopupModal';
import { WishesPanel } from './components/WishesPanel';
import { computeEarlyAbandonPayout, WorkGateModal } from './components/WorkGateModal';
import {
  dismissTutorialTopic,
  loadDismissedTutorials,
  resetDismissedTutorials,
  TUTORIAL_STORAGE_KEY,
  TUTORIAL_TOPICS_BY_ID,
  type TutorialTopicId,
} from './services/tutorials';
import { CITY_HOUSES, CITY_LANDMARKS, WORK_CONTEXT_META, type CityWorkContext } from './world/cityData';
import type { PetMoodEmotion, ScreenApproachRenderState } from './world/canvasRenderer';
import {
  applyHiddenFurnitureDamage,
  applyHiddenFurnitureDirtiness,
  applyRealTimeHappinessDecay,
  type BathMode,
  buildPetBoostProgressionOrder,
  CAREER_LEVELS,
  computeDiarySleepWakeRisk,
  computeFoodEffects,
  computeScaledAffinityGain,
  createInitialHouseBillState,
  createInitialMailboxState,
  DEFAULT_FRIDGE_INVENTORY,
  DELIVERY_CATALOG,
  type DeliveryItemId,
  DIARY_LOCKPICK_COOLDOWN_MS,
  evaluateHouseBillState,
  evaluateMailboxState,
  FISHING_KIT_PRICE,
  FOOD_CATALOG,
  formatLockpickCooldownRemaining,
  GARDENING_KIT_PRICE,
  generateDailyWishes,
  getActiveHappinessRewards,
  getBathVariationStats,
  getCareerLevelInfo,
  getDiscountedMarketPrice,
  getDiscountedReformPrice,
  getFurnitureDurabilityProfile,
  getInstantRepairCost,
  getPetBoostTrack,
  getTotalFridgeItems,
  getWishTemplateRewards,
  HAPPINESS_DECAY_STORAGE_KEY,
  HAPPINESS_REWARDS,
  hasHappinessBoost,
  isBillDueSoon,
  isBlockedByUtilityCut,
  isBreakableFurniture,
  isSoilableFurniture,
  isWaterBrokenStyle,
  normalizeFurnitureDirtinessState,
  normalizeFurnitureDurabilityState,
  pickFirstAvailableFoodId,
  REPAIR_TRY_XP_REWARD,
  REPAIR_XP_REWARD,
  resetHappinessDecayClock,
  sanitizeBoostProgressionOrder,
  TOOLKIT_SHOP_PRICE,
} from './services/lifeSystems';
import {
  applyNeighborWalkToParkOverride,
  applyParkOutingActivity,
  applyResidentGreeting,
  applyResidentIceCreamGigReward,
  applyResidentIceCreamPurchase,
  applyResidentSocialAction,
  buildCafeteriaAttendantsFromResidents,
  canInviteResidentForOuting,
  canWorkWithIceCreamVendor,
  completeParkOutingSession,
  evaluateOutgoingPhoneCall,
  formatIceCreamGigCooldown,
  generateCityResidentsState,
  getResidentParkStatus,
  ICE_CREAM_WORK_GIGS,
  isVendorOnCartSchedule,
  moveResidentIntoPlayerHouse,
  readIceCreamGigCooldown,
  recordIceCreamGigPlayed,
  resetAllResidentsSocialCooldowns,
  resetIceCreamGigCooldown,
  rollParkTouristVisitor,
  sanitizeCityResidentsState,
  syncCityResidentsWindows,
} from './services/cityResidents';
import {
  addSkillXp,
  computeCookedDishOutcome,
  consumeRecipeIngredients,
  createDefaultPetSkills,
  DEFAULT_KNOWN_RECIPES,
  DEFAULT_PANTRY_INVENTORY,
  getSkillProgress,
  hasRecipeIngredients,
  INGREDIENT_CATALOG,
  RECIPE_CATALOG,
  rollCaughtFish,
  sanitizeKnownRecipes,
  sanitizePantryInventory,
  sanitizePetSkills,
  SKILL_META,
} from './services/skillsAndCrafting';
import type {
  AccessoryStyle,
  AchievementUnlockMap,
  ActiveParkOuting,
  AnyQuickGigId,
  ArtworkEntry,
  BackFeature,
  BodyShape,
  BookProgressEntry,
  CafeteriaAttendantSlot,
  CafeteriaMenuItem,
  CareerCelebrationBannerData,
  CareerDismissalNotice,
  CareerHubId,
  CareerProgressState,
  ChatMessage,
  CityResidentSocialActionId,
  CityResidentSocialTone,
  CityResidentsSaveState,
  CurtirADoisSceneData,
  DailyWish,
  DailyWishKind,
  DiaryEntry,
  DiscoveryEntry,
  EarType,
  FaceFeature,
  FishSpecies,
  FloorStyleId,
  FloorVoucherItem,
  FoodItemId,
  FridgeInventory,
  FurnitureType,
  GardenPlot,
  HappinessRewardId,
  HomeVisitorState,
  HouseBillState,
  HouseFloorMap,
  HouseRoomId,
  HouseTier,
  IceCreamMenuItem,
  IngredientId,
  InitialTemperament,
  InstrumentFamily,
  InventoryCategoryKey,
  LaboratorioPathId,
  MailboxLetter,
  MailboxState,
  MessSpot,
  PantryInventory,
  ParkOutingActivityId,
  ParkOutingMode,
  PetAppearance,
  PetArchetypeId,
  PetCreatorTraitId,
  PetGender,
  PetMemoryEngineState,
  PetPersonalityCounters,
  PetResidentEarTrait,
  PetResidentSpecies,
  PetSkills,
  PetState,
  PetTraits,
  PlacedFurniture,
  PlayerGender,
  QueuedActionItem,
  QueuedActionKind,
  QuickGigId,
  RecipeId,
  RoomFloorConfig,
  SeedType,
  ShortTermMemoryItem,
  SkillKey,
  SocialMilestoneBannerData,
  TimeOfDay,
  TraitKey,
  TrashCycleState,
  TvChannelId,
  Vec2,
  WeatherType,
  WorkGig,
} from './types/game';
import {
  applyForCareerTrack,
  CAREER_TRACK_DEFINITIONS,
  CAREERS_STORAGE_KEY,
  CAFETERIA_ATTENDANTS_STORAGE_KEY,
  clearCareerDismissalNotice,
  createInitialCafeteriaAttendants,
  createInitialCareerProgress,
  DAILY_MINIGAMES_FOR_ATTENDANCE,
  evaluateCareerDailyCycle,
  evaluateCareerTrack,
  getCareerAttendanceStreak,
  getCareerLocalDayKey,
  getCareerStreakMultiplier,
  getInstrumentMasteryLevel,
  getQuickGigIdForTrack,
  getTrackPayMultiplier,
  INSTRUMENT_FAMILY_LABELS,
  isCafeteriaEventOpen,
  loadStoredCareerProgress,
  persistCareerProgress,
  recordCareerAttendance,
  recordCareerMinigameCompletion,
  resignFromActiveCareer,
  sanitizeCareerProgress,
} from './services/careers';
import {
  PET_MEMORY_ENGINE_STORAGE_KEY,
  cacheAiStyleSample,
  createInitialPetMemoryEngine,
  formatPetMemoryForPrompt,
  loadStoredPetMemoryEngine,
  persistPetMemoryEngine,
  recordStructuredPetMemoryFact,
  sanitizePetMemoryEngine,
} from './services/petMemoryEngine';
import {
  AUTO_PC_BATTERY_RESERVE,
  buildCuriositySearchOrigin,
  buildLocalCuriosityDiscovery,
  buildLocalQuestionReply,
  canRunSpontaneousPcSearch,
  captureHouseObservationIfNeeded,
  clearCuriosityMemoryStorage,
  markSpontaneousPcSearchDone,
  pickArtworkMemoryInspiration,
  pushShortTermMemory,
  resetDailyPcSearchGapForDebug,
  sanitizeShortTermMemories,
} from './services/curiosityMemory';
import {
  AI_OFFLINE_MODE_STORAGE_KEY,
  buildLocalChatReply,
  chatWithPet,
  collaborativePaintArtwork,
  type DiaryApologyStatus,
  discoverPetKnowledge,
  isAiOfflineMode,
  setAiOfflineMode,
  summarizePetMemory,
  writePetDiary,
} from './services/geminiService';
import {
  composeCollaborativeSvg,
  generateProceduralPainting,
  getArtworkSellPrice,
} from './services/proceduralArt';
import {
  analyzeSketchBase64,
  type SketchAnalysis,
} from './services/sketchAnalyzer';
import {
  ACHIEVEMENT_CATALOG,
  BOOK_CATALOG,
  BOOK_CHAPTER_COOLDOWN_MS,
  BOOK_CHAPTER_FUN,
  BOOK_CHAPTER_XP,
  BOOK_COMPLETE_BONUS_XP,
  countCompletedBooks,
  createInitialBookProgress,
  getInventoryCategoryCounts,
  sanitizeAchievements,
  sanitizeBookProgress,
  sanitizeFloorVouchers,
  sanitizeOwnedFurnitureInventory,
  type OwnedFurnitureInventory,
} from './services/booksAndAchievements';
import {
  DEFAULT_PERSONALITY_COUNTERS,
  PET_ARCHETYPE_CATALOG,
  PET_CREATOR_TRAIT_CATALOG,
  getAcquiredTraitLabels,
  getCreatorTraitLabels,
  getFreeWillRefusalLine,
  getGenderMeta,
  getLocalPetLine,
  getPlayerAddressMeta,
  sanitizePersonalityCounters,
  type FreeWillActivity,
} from './services/petPersonality';
import {
  AUTO_PAINT_STORAGE_KEY,
  AUTONOMOUS_AI_STORAGE_KEY,
  SOCIAL_BATTERY_MAX,
  SOCIAL_BATTERY_STORAGE_KEY,
  addSocialBattery,
  canRunAutonomousAi,
  canRunAutonomousPaint,
  consumeSocialBattery,
  markAutonomousAiUsed,
  markAutonomousPaintUsed,
  readSocialBattery,
  type SocialBatteryState,
} from './services/socialBattery';
import {
  canUseDiaryAiLayer,
  clearDiaryEngineStorage,
  detectDiaryMilestoneEvent,
  generateLocalDiaryEntry,
  recordDiaryAiCall,
} from './services/diaryEngine';
import {
  consumeQuickGigCharge,
  QUICK_GIG_CHARGES_STORAGE_KEY,
  QUICK_GIG_HOURLY_CAP_STORAGE_KEY,
  readQuickGigCharges,
  readQuickGigHourlyCap,
  recordQuickGigHourlyCoins,
  resetQuickGigCharges,
  resetQuickGigHourlyCap,
  type QuickGigChargeState,
  type QuickGigHourlyCapState,
} from './services/quickGigCharges';
import {
  renderWorldCanvas,
  type FloatingNotice,
  type HeartParticle,
  type ParticleKind,
} from './world/canvasRenderer';
import {
  ACCESSORY_SHOP_ITEMS,
  buildReturnFromGatePath,
  canPlaceFurniture,
  computeHouseComfortIndex,
  DEFAULT_APPEARANCE,
  DEFAULT_FURNITURE,
  DEFAULT_ROOM_FLOORS,
  findFirstValidGridSpot,
  findPath,
  FLOOR_STYLE_CATALOG,
  FURNITURE_CATALOG,
  GARDEN_PLOT_TEMPLATES,
  getApplianceTierBonus,
  getFurnitureSellPrice,
  getGateExitSpawn,
  getIndoorTrashApproachPoint,
  getIndoorTrashFurniture,
  getMaxHouseTierForLevel,
  getRandomIndoorWalkablePoint,
  getRoomComfortBonus,
  getInstrumentFamily,
  getSpawnableMessSpot,
  getTimeOfDayFromClock,
  HOUSE_MAILBOX,
  HOUSE_TIER_REQUIRED_LEVEL,
  HOUSE_TIERS,
  isBathFixtureFurniture,
  isBathFurniture,
  isBedFurniture,
  isBookshelfFurniture,
  isComputerFurniture,
  isFridgeFurniture,
  isIndoorOnlyFurniture,
  isIndoorPotFurniture,
  isIndoorTrashFurniture,
  isInstrumentFurniture,
  isMiniLabFurniture,
  isModularKitchenFurniture,
  isNaturalYardDecor,
  isPetSeeingFurniture,
  isPhoneFurniture,
  isPointBlocked,
  isPointInRoom,
  isPointInsideHouse,
  isPointOnMailbox,
  isPointOnOutdoorTrash,
  isRugFurniture,
  isStoveFurniture,
  isToiletFurniture,
  isTvFurniture,
  isYardOnlyFurniture,
  OUTDOOR_TRASH,
  relocateOutOfBoundsFurniture,
  reorganizeFurnitureForHouseTier,
  ROOM_LABELS_BY_TIER,
  SEED_CATALOG,
  snapToGridCenter,
  sortFurnitureLayers,
  syncGardenPlotsForHouseTier,
  TRASH_CYCLE_ACTIVE_SECONDS,
  WORK_GATE,
  WORK_GIGS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './world/mapData';
import {
  applyResidentSocialOutcomeToPet,
  buildContextualConversationLine,
  buildScreenApproachEventLine,
  describePetMood,
  getApproachPoint,
  getPetSocialReadinessContext,
  getPondApproachPoint,
  getTvWatchApproachPoint,
  pushPetMemory,
  sendPetToBath,
  sendPetToBed,
  sendPetToPaint,
  sendPetToPlayMusic,
  sendPetToToilet,
  sendPetToWork,
  startPetAffectionWalk,
  stepPetSimulation,
  type PetApproachMode,
  type PetApproachReason,
  type PetApproachTone,
} from './world/petBrain';
import {
  RAIN_SOUND_STORAGE_KEY,
  SOUND_VOLUME_STORAGE_KEY,
  soundFx,
  type SoundVolumeLevel,
} from './world/soundFx';

const STORAGE_KEYS = {
  PET: 'cantinho_pet_state_v1',
  FURNITURE: 'cantinho_pet_furniture_v1',
  FURNITURE_V2_MIGRATED: 'cantinho_pet_furniture_v2_migrated',
  YARD_DECOR_V1_MIGRATED: 'cantinho_pet_yard_decor_v1_migrated',
  KITCHEN_RUGS_V3_MIGRATED: 'cantinho_pet_kitchen_rugs_v3_migrated',
  INDOOR_POTS_V1_MIGRATED: 'cantinho_pet_indoor_pots_v1_migrated',
  MESSES: 'cantinho_pet_messes_v1',
  ADULT_MODE: 'cantinho_pet_adult_mode_v1',
  DIRTY_DISHES: 'cantinho_pet_dirty_dishes_v1',
  SINK_COMPLAINT_COOLDOWN_END: 'sinkComplaintCooldownEndTime',
  ARTWORKS: 'cantinho_pet_artworks_v1',
  DISCOVERIES: 'cantinho_pet_discoveries_v1',
  DIARY: 'cantinho_pet_diary_v1',
  CHAT: 'cantinho_pet_chat_v1',
  COINS: 'cantinho_pet_coins_v1',
  GARDEN: 'cantinho_pet_garden_v1',
  INITIALIZED: 'cantinho_pet_initialized_v1',
  LAST_SEEN: 'lastSeenTimestamp',
  PET_COOLDOWN_END: 'petCooldownEndTime',
  PRAISE_COOLDOWN_END: 'praiseCooldownEndTime',
  SOCCER_COOLDOWN_END: 'soccerCooldownEndTime',
  LAKE_COOLDOWN_END: 'lakeSwimCooldownEndTime',
  FISHING_COOLDOWN_END: 'fishingCooldownEndTime',
  BASKETBALL_COOLDOWN_END: 'basketballCooldownEndTime',
  ARCADE_COOLDOWN_END: 'arcadeCooldownEndTime',
  GUITAR_COOLDOWN_END: 'guitarCooldownEndTime',
  TV_COOLDOWN_END: 'tvCooldownEndTime',
  ESPRESSO_COOLDOWN_END: 'espressoCooldownEndTime',
  DIARY_LOCKPICK_COOLDOWN_END: 'diaryLockpickCooldownEndTime',
  FREE_WILL_STREAK: 'cantinho_freewill_streak_v1',
  UNLOCKED_ACCESSORIES: 'cantinho_unlocked_accessories_v1',
  FRIDGE_INVENTORY: 'cantinho_pet_fridge_inventory_v1',
  PANTRY_INGREDIENTS: 'cantinho_pet_pantry_ingredients_v1',
  KNOWN_RECIPES: 'cantinho_pet_known_recipes_v1',
  DAILY_WISHES: 'cantinho_pet_daily_wishes_v1',
  HOUSE_BILLS: 'cantinho_pet_house_bills_v1',
  MAILBOX: 'cantinho_pet_mailbox_v1',
  CITY_RESIDENTS: 'cantinho_pet_city_residents_v1',
  HAS_GARDENING_KIT: 'cantinho_pet_has_gardening_kit_v1',
  HAS_FISHING_KIT: 'cantinho_pet_has_fishing_kit_v1',
  HAS_TOOLKIT: 'cantinho_pet_has_toolkit_v1',
  STARTER_SEEDS: 'cantinho_pet_starter_seeds_v1',
  SEED_INVENTORY: 'cantinho_pet_seed_inventory_v1',
  HOUSE_TIER: 'cantinho_pet_house_tier_v1',
  ROOM_FLOORS: 'cantinho_pet_room_floors_v1',
  OWNED_FURNITURE_INVENTORY: 'cantinho_pet_owned_furniture_v1',
  OWNED_FLOOR_VOUCHERS: 'cantinho_pet_floor_vouchers_v1',
  BOOK_PROGRESS: 'cantinho_pet_books_progress_v1',
  ACHIEVEMENTS: 'cantinho_pet_achievements_v1',
  UNREAD_DIARY: 'cantinho_pet_unread_diary_v1',
  KITNET_RELOCATED_V1: 'cantinho_pet_kitnet_relocated_v1',
  KITNET_LAYOUT_V4_FIXED: 'cantinho_pet_kitnet_layout_v4_fixed',
  CAREER_PROGRESS: CAREERS_STORAGE_KEY,
  PET_MEMORY_ENGINE: PET_MEMORY_ENGINE_STORAGE_KEY,
  CAFETERIA_ATTENDANTS: CAFETERIA_ATTENDANTS_STORAGE_KEY,
  ACTIVE_CAREER_TRACK: 'cantinho_pet_active_career_track_v1',
  TRASH_CYCLE: 'cantinho_pet_trash_cycle_v1',
  LEGACY_LAST_PET: 'lastPetTime',
  LEGACY_LAST_PRAISE: 'lastPraiseTime',
  LEGACY_LAST_SOCCER: 'lastSoccerTime',
};

const SOCIAL_COOLDOWN_MS = 5 * 60 * 1000;
const SOCCER_COOLDOWN_MS = 6 * 60 * 1000;
const LAKE_COOLDOWN_MS = 6 * 60 * 1000;
const MINIGAME_COOLDOWN_MS = 6 * 60 * 1000;
const MUSIC_COOLDOWN_MS = 5 * 60 * 1000;
const TV_COOLDOWN_MS = 5 * 60 * 1000;
const ESPRESSO_COOLDOWN_MS = 24 * 60 * 60 * 1000;
const SINK_COMPLAINT_COOLDOWN_MS = 10 * 60 * 1000;
const PRAISE_GRUMPY_COOLDOWN_MS = 2 * 60 * 1000;
const TOK_TOK_IDLE_MS = 3 * 60 * 1000;
const TOK_TOK_COOLDOWN_MS = 5 * 60 * 1000;
const AFFECTION_REMINDER_IDLE_MS = 5 * 60 * 1000;
const NO_KNOCK_APPROACH_COOLDOWN_MS = 3 * 60 * 1000;
const OVERSPEND_FOURTH_WALL_COOLDOWN_MS = 100 * 1000;
const DIRTY_PET_BATH_DELAY_MS = 75 * 1000;
const DIRTY_FOURTH_WALL_COOLDOWN_MS = 3 * 60 * 1000;
const REACTIVE_SPEECH_APPROACH_COOLDOWN_MS = 35 * 1000;
const MIN_CAMERA_ZOOM = 0.5;
const MAX_CAMERA_ZOOM = 1.75;
const CAMERA_ZOOM_STEP = 0.16;
const CAMERA_ROTATION_STEP = Math.PI / 2;

type CameraRotationDeg = 0 | 90 | 180 | 270;

function cameraDegToRad(deg: CameraRotationDeg): number {
  if (deg === 90) return Math.PI / 2;
  if (deg === 180) return Math.PI;
  if (deg === 270) return (3 * Math.PI) / 2;
  return 0;
}

interface ActiveScreenApproach {
  id: number;
  mode: PetApproachMode;
  reason: PetApproachReason;
  actionKind: 'affection' | 'overspending' | 'bath' | 'acknowledge';
  text: string;
  tone: PetApproachTone;
  startedAtMs: number;
  knockTimestampsMs: number[];
}

function loadStoredTimestamp(key: string, legacyKey?: string, legacyDurationMs = 0): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0) return n;
    }
    if (legacyKey && legacyDurationMs > 0) {
      const legacyRaw = localStorage.getItem(legacyKey);
      if (legacyRaw) {
        const legacyTs = Number(legacyRaw);
        if (Number.isFinite(legacyTs) && legacyTs > 0) {
          return legacyTs + legacyDurationMs;
        }
      }
    }
    return 0;
  } catch {
    return 0;
  }
}

function formatCountdownClock(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, '0');
  const secs = (totalSec % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

const VALID_FURNITURE_TYPES = new Set<FurnitureType>([
  'fridge',
  'fridge_duplex',
  'fridge_frostfree',
  'fridge_smart_luxury',
  'mat',
  'bed',
  'bed_box',
  'bed_comfy',
  'bed_luxury',
  'easel',
  'computer',
  'pc_mid',
  'pc_gamer',
  'pc_ultra_luxury',
  'diary',
  'ball',
  'sofa',
  'armchair',
  'side_table',
  'table',
  'dining_table',
  'bookshelf',
  'bookshelf_classic',
  'bookshelf_luxury',
  'kitchen_sink',
  'kitchen_counter',
  'kitchen_stove',
  'kitchen_stove_inox',
  'stove_cooktop',
  'stove_chef_luxury',
  'rug_living',
  'rug_bedroom',
  'rug_bathroom',
  'shower_basic',
  'shower_electric',
  'bathtub',
  'bathtub_hydro',
  'ofuro',
  'toilet_basic',
  'toilet_modern',
  'grass_tuft',
  'pebble_stone',
  'wildflower',
  'bush',
  'fishing_rod',
  'basketball_hoop',
  'arcade_cabinet',
  'acoustic_guitar',
  'guitar_electric',
  'guitar_pro',
  'keyboard_basic',
  'piano_upright',
  'piano_grand',
  'drums_basic',
  'drums_rock',
  'drums_pro',
  'tv',
  'tv_led',
  'tv_4k',
  'tv_oled_luxury',
  'nightstand_lamp',
  'floor_lamp',
  'indoor_pot',
  'phone_classic',
  'mini_lab',
]);

const DEFAULT_TRAITS: PetTraits = {
  curioso: 22,
  nerd: 14,
  filosofo: 16,
  artistico: 24,
  carinhoso: 28,
  trabalhador: 15,
  preguicoso: 15,
  competitivo: 12,
};

const PHONE_CALL_POOL: ReadonlyArray<Omit<ActivePhoneCall, 'id'>> = [
  {
    caller: 'Tia Cotinha',
    emoji: '👵',
    message: 'Oi meu bem! Só liguei pra saber se vocês já almoçaram direitinho e mandar um cheiro!',
    rewardCoins: 0,
    rewardAffinity: 3,
  },
  {
    caller: 'Seu Zé da Padaria',
    emoji: '🥐',
    message: 'Fornada de pão de queijo acabou de sair! O cheiro tá invadindo o quarteirão inteiro!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Vizinha Dona Clara',
    emoji: '🌻',
    message: 'Ligação rápida: meu gato achou que o regador era passarinho e derrubou o vaso de novo!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Número Errado (Pizzaria)',
    emoji: '🍕',
    message: 'Alô, é do senhor Calabresa? Ops, disco errado! Mas aproveita e dá um petisco pro bichinho!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Rádio Cantinho FM',
    emoji: '📻',
    message: 'Tocando a previsão do tempo da tarde: 100% de chance de preguiça no sofá com seu pet!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Carteiro Bento',
    emoji: '📮',
    message: 'Só avisando que quase tropecei no tapete da esquina trazendo fofoca boa do bairro!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Fã-Clube do Bairro',
    emoji: '📣',
    message: 'Alô! Votaram no seu pet como o mais estiloso passando na janela hoje de manhã!',
    rewardCoins: 0,
    rewardAffinity: 3,
  },
  {
    caller: 'Pesquisa Maluca',
    emoji: '📋',
    message: 'Pesquisa rápida: você prefere soneca depois do almoço ou biscoito escondido? Resposta: os dois!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Tio Osvaldo',
    emoji: '🎣',
    message: 'Juro que pesquei um peixe desse tamanho hoje... quer dizer, quase pesquei, escapou na curva!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Entregador Confuso',
    emoji: '📦',
    message: 'Tô aqui na frente do portão azul... pera, sua rua não é a das Palmeiras? Foi mal, endereço errado!',
    rewardCoins: 0,
    rewardAffinity: 1,
  },
  {
    caller: 'Dona Maricota',
    emoji: '🧶',
    message: 'Tentei fazer um cachecol pro meu cachorro e virou uma meia gigante. Querem rir comigo?',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Previsão dos Bichos',
    emoji: '🐾',
    message: 'Boletim urgente: nível de fofura no bairro subiu 40% desde que vocês se mudaram pra cá!',
    rewardCoins: 0,
    rewardAffinity: 3,
  },
  {
    caller: 'Amigo da Escola',
    emoji: '🎸',
    message: 'Ei, liguei só pra contar que tentei afinar o violão e quebrei a corda mais grossa de novo!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  {
    caller: 'Oficina do Bairro',
    emoji: '🔧',
    message: 'Lembrete amigo: não bate na TV quando ela chiar — dá um carinho no pet que melhora o humor!',
    rewardCoins: 0,
    rewardAffinity: 2,
  },
  // Rare & small coin bonuses (3-5 coins max)
  {
    caller: 'Tia Cotinha',
    emoji: '👵',
    message: 'Oi meu bem! Achei umas moedinhas no fundo da bolsa e mandei pro cafezinho de vocês!',
    rewardCoins: 5,
    rewardAffinity: 3,
  },
  {
    caller: 'Seu Zé da Padaria',
    emoji: '🥐',
    message: 'Ei! Você deixou 4 moedas de troco no balcão ontem, já mandei devolver aí!',
    rewardCoins: 4,
    rewardAffinity: 2,
  },
  {
    caller: 'Feira da Praça',
    emoji: '🥕',
    message: 'Vale-reembolso simbólico da barraca de frutas! Deixei 3 moedinhas de volta na conta!',
    rewardCoins: 3,
    rewardAffinity: 2,
  },
  {
    caller: 'Rádio Cantinho FM',
    emoji: '📻',
    message: 'Seu telefone tocou na hora certa e ganhou um prêmio simbólico de 5 moedas no programa da tarde!',
    rewardCoins: 5,
    rewardAffinity: 2,
  },
];

const DIARY_APOLOGY_WINDOW_MS = 30 * 60 * 1000;

function getPetDiaryApologyMeta(
  pet: PetState,
  nowMs = Date.now()
): {
  status: DiaryApologyStatus;
  blockedUntil?: number;
  blockedRemainingMin?: number;
} {
  if (pet.diaryApologyBlockedUntil && pet.diaryApologyBlockedUntil > nowMs) {
    return {
      status: 'blocked_repeat',
      blockedUntil: pet.diaryApologyBlockedUntil,
      blockedRemainingMin: Math.max(
        1,
        Math.ceil((pet.diaryApologyBlockedUntil - nowMs) / 60000)
      ),
    };
  }
  if (pet.diaryApologyBlockedUntil && nowMs >= pet.diaryApologyBlockedUntil) {
    return { status: 'eligible' };
  }
  if (pet.diaryApologyEligible) {
    return { status: 'eligible' };
  }
  return { status: 'none' };
}

function createDefaultPet(
  overrides?: Partial<
    Pick<
      PetState,
      | 'name'
      | 'gender'
      | 'playerName'
      | 'playerGender'
      | 'age'
      | 'initialTemperament'
      | 'creatorTraits'
      | 'petArchetype'
      | 'petTypeLabel'
      | 'appearance'
      | 'traits'
      | 'bubbleText'
    >
  >
): PetState {
  const cleanPlayerName =
    typeof overrides?.playerName === 'string' && overrides.playerName.trim().length > 0
      ? overrides.playerName.trim().slice(0, 24)
      : undefined;
  return {
    name: overrides?.name ?? 'Pipoca',
    gender: overrides?.gender ?? 'masculino',
    playerName: cleanPlayerName,
    playerGender: overrides?.playerGender ?? 'homem',
    age: overrides?.age ?? 2,
    initialTemperament: overrides?.initialTemperament ?? 'fofinho',
    creatorTraits: overrides?.creatorTraits ? [...overrides.creatorTraits] : [],
    petArchetype: overrides?.petArchetype,
    petTypeLabel: overrides?.petTypeLabel,
    appearance: overrides?.appearance ? { ...overrides.appearance } : { ...DEFAULT_APPEARANCE },
    x: 540,
    y: 620,
    houseTier: 0,
    vx: 0,
    vy: 0,
    lookX: 1,
    lookY: 0,
    hunger: 74,
    energy: 82,
    mentalEnergy: 90,
    hygiene: 88,
    health: 86,
    inspiration: 45,
    boredom: 22,
    affinity: 52,
    socialNeed: 78,
    chatResistance: 0,
    lastDiaryCaughtAt: undefined,
    diaryApologyEligible: false,
    diaryApologyBlockedUntil: undefined,
    bathroomUrgency: 12,
    traits: overrides?.traits ? { ...overrides.traits } : { ...DEFAULT_TRAITS },
    personalityCounters: { ...DEFAULT_PERSONALITY_COUNTERS },
    workCount: 0,
    neglectCount: 0,
    activeComputerActivity: null,
    activeWorkReward: 0,
    activeWorkLabel: null,
    workStartTime: undefined,
    workDurationMs: undefined,
    workEndTime: undefined,
    sleepEndTime: undefined,
    sleepMode: undefined,
    sleepTargetEnergy: undefined,
    targetPlotId: null,
    grumpyTimer: 0,
    embarrassedTimer: 0,
    happyEyesTimer: 0,
    interactionPauseTimer: 0,
    affectionSeekCooldown: 0,
    longTermMemory: '',
    recentEvents: [],
    shortTermMemories: [],
    lastActiveAt: Date.now(),
    state: 'WANDERING',
    stateTimer: 1.5,
    targetFurnitureId: null,
    path: [],
    bubbleText:
      overrides?.bubbleText ??
      (cleanPlayerName
        ? `Oi, ${cleanPlayerName}! Que bom te ver aqui!`
        : 'Oi! Que bom te ver aqui!'),
    bubbleKind: 'speech',
    bubbleTimer: 3.8,
    isLookingAtScreen: false,
    blinkTimer: 2.5,
    isBlinking: false,
    walkCycle: 0,
    paintCooldown: 0,
    computerCooldown: 0,
    diaryCooldown: 0,
    ballCooldown: 0,
    workCooldown: 0,
    pendingDiaryEntry: false,
    secondsWithoutAttention: 0,
    lastUsedActivityType: null,
    consecutiveUseCount: 0,
    satiationMap: {},
    skills: createDefaultPetSkills(),
    careerXp: 0,
    careerLevel: 1,
    happinessPoints: 0,
    lifetimeHappinessPoints: 0,
    boostProgressionOrder: buildPetBoostProgressionOrder(overrides),
    unlockedHappinessRewards: [],
    activeWorkXp: undefined,
  };
}

const VALID_BODY_SHAPES = new Set<BodyShape>(['round', 'boxy_robot', 'ghost_tail', 'chubby']);
const VALID_EAR_TYPES = new Set<EarType>(['cat', 'bat_pointed', 'bear_round', 'antennas', 'horns', 'none']);
const VALID_BACK_FEATURES = new Set<BackFeature>(['bat_wings', 'angel_wings', 'tail', 'jetpack', 'none']);
const VALID_FACE_FEATURES = new Set<FaceFeature>(['cute_eyes', 'robot_visor', 'fangs', 'beak']);
const VALID_ACCESSORIES = new Set<AccessoryStyle>([
  'scarf',
  'crown',
  'bow',
  'glasses',
  'cap',
  'sunglasses',
  'headphones',
  'none',
]);
const VALID_RESIDENT_SPECIES = new Set<PetResidentSpecies>([
  'dog_floppy',
  'dog_perky',
  'cat',
  'rabbit',
  'fox',
  'bear',
  'panda',
  'hamster',
  'raccoon',
  'capybara',
  'owl',
  'duck_bird',
  'turtle',
  'axolotl',
  'mini_dragon',
  'magic_creature',
]);
const VALID_RESIDENT_EAR_TRAITS = new Set<PetResidentEarTrait>([
  'default',
  'spotted',
  'striped',
  'tufted',
  'starry',
  'fluffy',
]);
const VALID_CREATOR_TRAITS = new Set<PetCreatorTraitId>(
  PET_CREATOR_TRAIT_CATALOG.map((item) => item.id)
);

function sanitizeStoredAppearance(raw: unknown): PetAppearance {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_APPEARANCE };
  const obj = raw as Record<string, unknown>;

  let bodyShape: BodyShape = DEFAULT_APPEARANCE.bodyShape;
  if (typeof obj.bodyShape === 'string') {
    if (VALID_BODY_SHAPES.has(obj.bodyShape as BodyShape)) {
      bodyShape = obj.bodyShape as BodyShape;
    } else if (obj.bodyShape === 'boxy') {
      bodyShape = 'boxy_robot';
    }
  }

  let earType: EarType = DEFAULT_APPEARANCE.earType;
  if (typeof obj.earType === 'string' && VALID_EAR_TYPES.has(obj.earType as EarType)) {
    earType = obj.earType as EarType;
  } else if (typeof obj.earStyle === 'string') {
    if (obj.earStyle === 'cat') earType = 'cat';
    else if (obj.earStyle === 'antenna') earType = 'antennas';
    else if (obj.earStyle === 'horns') earType = 'horns';
    else if (obj.earStyle === 'floppy') earType = 'bear_round';
    else if (obj.earStyle === 'none') earType = 'none';
  }

  let backFeature: BackFeature = bodyShape === 'boxy_robot' ? 'none' : DEFAULT_APPEARANCE.backFeature;
  if (typeof obj.backFeature === 'string' && VALID_BACK_FEATURES.has(obj.backFeature as BackFeature)) {
    backFeature = obj.backFeature as BackFeature;
  }

  let faceFeature: FaceFeature = DEFAULT_APPEARANCE.faceFeature;
  if (typeof obj.faceFeature === 'string' && VALID_FACE_FEATURES.has(obj.faceFeature as FaceFeature)) {
    faceFeature = obj.faceFeature as FaceFeature;
  } else if (obj.eyeStyle === 'visor') {
    faceFeature = 'robot_visor';
  }

  let accessory: AccessoryStyle = DEFAULT_APPEARANCE.accessory;
  if (typeof obj.accessory === 'string' && VALID_ACCESSORIES.has(obj.accessory as AccessoryStyle)) {
    accessory = obj.accessory as AccessoryStyle;
  }

  const species =
    typeof obj.species === 'string' && VALID_RESIDENT_SPECIES.has(obj.species as PetResidentSpecies)
      ? (obj.species as PetResidentSpecies)
      : undefined;
  const earTrait =
    typeof obj.earTrait === 'string' &&
    VALID_RESIDENT_EAR_TRAITS.has(obj.earTrait as PetResidentEarTrait)
      ? (obj.earTrait as PetResidentEarTrait)
      : undefined;

  return {
    primaryColor:
      typeof obj.primaryColor === 'string' ? obj.primaryColor : DEFAULT_APPEARANCE.primaryColor,
    secondaryColor:
      typeof obj.secondaryColor === 'string'
        ? obj.secondaryColor
        : DEFAULT_APPEARANCE.secondaryColor,
    eyeColor:
      typeof obj.eyeColor === 'string' ? obj.eyeColor : DEFAULT_APPEARANCE.eyeColor,
    accentColor:
      typeof obj.accentColor === 'string' ? obj.accentColor : DEFAULT_APPEARANCE.accentColor,
    bodyShape,
    earType,
    backFeature,
    faceFeature,
    accessory,
    descriptionPrompt:
      typeof obj.descriptionPrompt === 'string'
        ? obj.descriptionPrompt
        : DEFAULT_APPEARANCE.descriptionPrompt,
    ...(typeof obj.catalogId === 'string' && obj.catalogId.trim()
      ? { catalogId: obj.catalogId.trim() }
      : {}),
    ...(species ? { species } : {}),
    ...(typeof obj.speciesLabel === 'string' && obj.speciesLabel.trim()
      ? { speciesLabel: obj.speciesLabel.trim().slice(0, 48) }
      : {}),
    ...(earTrait ? { earTrait } : {}),
  };
}

const VALID_FLOOR_STYLES = new Set<FloorStyleId>([
  'taco',
  'porcelanato',
  'marmore',
  'xadrez',
  'cimento',
  'carpete',
]);

function normalizeHouseTier(raw: unknown): HouseTier {
  if (raw === 1 || raw === 2 || raw === 3) return raw;
  return 0;
}

function loadStoredHouseTier(petTierHint?: unknown): HouseTier {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HOUSE_TIER);
    if (raw !== null) {
      return normalizeHouseTier(Number(JSON.parse(raw)));
    }
  } catch {
    // Ignore storage issues
  }
  return normalizeHouseTier(petTierHint);
}

function loadStoredRoomFloors(): HouseFloorMap {
  const base: HouseFloorMap = {
    main: { ...DEFAULT_ROOM_FLOORS.main },
    kitchen: { ...DEFAULT_ROOM_FLOORS.kitchen },
    bedroom1: { ...DEFAULT_ROOM_FLOORS.bedroom1 },
    bedroom2: { ...DEFAULT_ROOM_FLOORS.bedroom2 },
    bathroom: { ...DEFAULT_ROOM_FLOORS.bathroom },
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ROOM_FLOORS);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<HouseRoomId, Partial<RoomFloorConfig>>>;
    if (!parsed || typeof parsed !== 'object') return base;
    for (const roomId of ['main', 'kitchen', 'bedroom1', 'bedroom2', 'bathroom'] as HouseRoomId[]) {
      const item = parsed[roomId];
      if (!item || typeof item !== 'object') continue;
      const style =
        typeof item.style === 'string' && VALID_FLOOR_STYLES.has(item.style as FloorStyleId)
          ? (item.style as FloorStyleId)
          : base[roomId].style;
      const color =
        typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color)
          ? item.color
          : base[roomId].color;
      base[roomId] = { style, color };
    }
  } catch {
    // Ignore storage issues
  }
  return base;
}

function loadStoredPet(): PetState {
  const fallback = createDefaultPet();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PET);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PetState>;
    const houseTier = loadStoredHouseTier(parsed.houseTier);
    const x =
      typeof parsed.x === 'number' && !isPointBlocked(parsed.x, parsed.y ?? fallback.y, 18, houseTier)
        ? parsed.x
        : fallback.x;
    const y =
      typeof parsed.y === 'number' && !isPointBlocked(x, parsed.y, 18, houseTier)
        ? parsed.y
        : fallback.y;

    const traits: PetTraits = { ...DEFAULT_TRAITS };
    if (parsed.traits && typeof parsed.traits === 'object') {
      for (const key of Object.keys(DEFAULT_TRAITS) as TraitKey[]) {
        const val = parsed.traits[key];
        if (typeof val === 'number' && !Number.isNaN(val)) {
          traits[key] = Math.max(0, Math.min(100, val));
        }
      }
    }

    const gender: PetGender =
      parsed.gender === 'feminino' ? 'feminino' : 'masculino';

    const playerName =
      typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
        ? parsed.playerName.trim().slice(0, 24)
        : undefined;
    const playerGender: PlayerGender =
      parsed.playerGender === 'mulher' ? 'mulher' : 'homem';

    const initialTemperament: InitialTemperament =
      parsed.initialTemperament === 'rabugento' ||
      parsed.initialTemperament === 'descolado' ||
      parsed.initialTemperament === 'intelectual' ||
      parsed.initialTemperament === 'fofinho'
        ? parsed.initialTemperament
        : 'fofinho';

    const restoredState =
      parsed.state === 'WORKING' || parsed.state === 'SLEEPING' ? parsed.state : 'WANDERING';

    const age =
      typeof parsed.age === 'number' && Number.isFinite(parsed.age)
        ? Math.max(1, Math.round(parsed.age))
        : fallback.age;

    const creatorTraits: PetCreatorTraitId[] = Array.isArray(parsed.creatorTraits)
      ? parsed.creatorTraits.filter(
          (id): id is PetCreatorTraitId =>
            typeof id === 'string' && VALID_CREATOR_TRAITS.has(id as PetCreatorTraitId)
        )
      : [];

    const petArchetype: PetArchetypeId | undefined =
      typeof parsed.petArchetype === 'string' && parsed.petArchetype in PET_ARCHETYPE_CATALOG
        ? (parsed.petArchetype as PetArchetypeId)
        : undefined;

    const petTypeLabel =
      typeof parsed.petTypeLabel === 'string' && parsed.petTypeLabel.trim()
        ? parsed.petTypeLabel.trim().slice(0, 48)
        : petArchetype
          ? PET_ARCHETYPE_CATALOG[petArchetype].label
          : undefined;

    const restoredAppearance = sanitizeStoredAppearance(parsed.appearance);
    const boostOrder = sanitizeBoostProgressionOrder(parsed.boostProgressionOrder, {
      initialTemperament,
      creatorTraits,
      petArchetype,
      appearance: restoredAppearance,
      traits,
    });

    return {
      ...fallback,
      name:
        typeof parsed.name === 'string' && parsed.name.trim().length > 0
          ? parsed.name.trim().slice(0, 24)
          : fallback.name,
      gender,
      playerName,
      playerGender,
      age,
      initialTemperament,
      creatorTraits,
      petArchetype,
      petTypeLabel,
      appearance: restoredAppearance,
      x,
      y,
      hunger:
        typeof parsed.hunger === 'number'
          ? Math.max(0, Math.min(100, parsed.hunger))
          : fallback.hunger,
      energy:
        typeof parsed.energy === 'number'
          ? Math.max(0, Math.min(100, parsed.energy))
          : fallback.energy,
      mentalEnergy:
        typeof parsed.mentalEnergy === 'number'
          ? Math.max(0, Math.min(100, parsed.mentalEnergy))
          : fallback.mentalEnergy,
      hygiene:
        typeof parsed.hygiene === 'number'
          ? Math.max(0, Math.min(100, parsed.hygiene))
          : fallback.hygiene,
      health:
        typeof parsed.health === 'number'
          ? Math.max(0, Math.min(100, parsed.health))
          : fallback.health,
      inspiration:
        typeof parsed.inspiration === 'number'
          ? Math.max(0, Math.min(100, parsed.inspiration))
          : fallback.inspiration,
      boredom:
        typeof parsed.boredom === 'number'
          ? Math.max(0, Math.min(100, parsed.boredom))
          : fallback.boredom,
      affinity:
        typeof parsed.affinity === 'number'
          ? Math.max(0, Math.min(100, parsed.affinity))
          : fallback.affinity,
      socialNeed:
        typeof parsed.socialNeed === 'number'
          ? Math.max(0, Math.min(100, parsed.socialNeed))
          : fallback.socialNeed ?? 78,
      chatResistance:
        typeof parsed.chatResistance === 'number'
          ? Math.max(0, Math.min(100, parsed.chatResistance))
          : typeof parsed.affinity === 'number' && parsed.affinity <= 0
            ? 100
            : 0,
      lastDiaryCaughtAt:
        typeof parsed.lastDiaryCaughtAt === 'number' && Number.isFinite(parsed.lastDiaryCaughtAt)
          ? parsed.lastDiaryCaughtAt
          : undefined,
      diaryApologyEligible: Boolean(parsed.diaryApologyEligible),
      diaryApologyBlockedUntil:
        typeof parsed.diaryApologyBlockedUntil === 'number' &&
        Number.isFinite(parsed.diaryApologyBlockedUntil)
          ? parsed.diaryApologyBlockedUntil
          : undefined,
      bathroomUrgency:
        typeof parsed.bathroomUrgency === 'number'
          ? Math.max(0, Math.min(100, parsed.bathroomUrgency))
          : 12,
      workCount:
        typeof parsed.workCount === 'number' && parsed.workCount >= 0
          ? Math.floor(parsed.workCount)
          : 0,
      neglectCount:
        typeof parsed.neglectCount === 'number' && parsed.neglectCount >= 0
          ? Math.floor(parsed.neglectCount)
          : 0,
      state: restoredState,
      activeWorkReward:
        typeof parsed.activeWorkReward === 'number' && parsed.activeWorkReward > 0
          ? parsed.activeWorkReward
          : 0,
      activeWorkLabel:
        typeof parsed.activeWorkLabel === 'string' ? parsed.activeWorkLabel : null,
      ...(() => {
        const workEndTime =
          typeof parsed.workEndTime === 'number' && Number.isFinite(parsed.workEndTime)
            ? parsed.workEndTime
            : undefined;
        const matchedGig =
          typeof parsed.activeWorkLabel === 'string'
            ? [...WORK_GIGS, ...ICE_CREAM_WORK_GIGS].find(
                (g) => g.title === parsed.activeWorkLabel
              )
            : undefined;
        const workDurationMs =
          typeof parsed.workDurationMs === 'number' &&
          Number.isFinite(parsed.workDurationMs) &&
          parsed.workDurationMs > 0
            ? parsed.workDurationMs
            : workEndTime
              ? (matchedGig?.durationSec ?? 2 * 3600) * 1000
              : undefined;
        const workStartTime =
          typeof parsed.workStartTime === 'number' && Number.isFinite(parsed.workStartTime)
            ? parsed.workStartTime
            : workEndTime && workDurationMs
              ? workEndTime - workDurationMs
              : undefined;
        return { workStartTime, workDurationMs, workEndTime };
      })(),
      sleepEndTime:
        typeof parsed.sleepEndTime === 'number' && Number.isFinite(parsed.sleepEndTime)
          ? parsed.sleepEndTime
          : undefined,
      sleepMode:
        parsed.sleepMode === 'nap' || parsed.sleepMode === 'deep'
          ? parsed.sleepMode
          : undefined,
      sleepTargetEnergy:
        typeof parsed.sleepTargetEnergy === 'number' && Number.isFinite(parsed.sleepTargetEnergy)
          ? Math.max(10, Math.min(100, parsed.sleepTargetEnergy))
          : undefined,
      targetFurnitureId:
        typeof parsed.targetFurnitureId === 'string' ? parsed.targetFurnitureId : null,
      traits,
      personalityCounters: sanitizePersonalityCounters(parsed.personalityCounters),
      grumpyTimer:
        typeof parsed.grumpyTimer === 'number' && parsed.grumpyTimer > 0
          ? Math.min(60, parsed.grumpyTimer)
          : 0,
      embarrassedTimer:
        typeof parsed.embarrassedTimer === 'number' && parsed.embarrassedTimer > 0
          ? Math.min(120, parsed.embarrassedTimer)
          : 0,
      happyEyesTimer: 0,
      interactionPauseTimer: 0,
      affectionSeekCooldown: 0,
      secondsWithoutAttention:
        typeof parsed.secondsWithoutAttention === 'number' && parsed.secondsWithoutAttention >= 0
          ? parsed.secondsWithoutAttention
          : 0,
      longTermMemory:
        typeof parsed.longTermMemory === 'string'
          ? parsed.longTermMemory.trim().slice(0, 400)
          : '',
      recentEvents: Array.isArray(parsed.recentEvents)
        ? parsed.recentEvents.filter((s): s is string => typeof s === 'string').slice(0, 8)
        : [],
      shortTermMemories: sanitizeShortTermMemories(parsed.shortTermMemories),
      houseTier,
      lastActiveAt:
        typeof parsed.lastActiveAt === 'number' && Number.isFinite(parsed.lastActiveAt)
          ? parsed.lastActiveAt
          : undefined,
      careerXp:
        typeof parsed.careerXp === 'number' &&
        Number.isFinite(parsed.careerXp) &&
        parsed.careerXp >= 0
          ? Math.floor(parsed.careerXp)
          : 0,
      careerLevel: getCareerLevelInfo(
        typeof parsed.careerXp === 'number' &&
          Number.isFinite(parsed.careerXp) &&
          parsed.careerXp >= 0
          ? Math.floor(parsed.careerXp)
          : 0
      ).level,
      happinessPoints:
        typeof parsed.happinessPoints === 'number' &&
        Number.isFinite(parsed.happinessPoints) &&
        parsed.happinessPoints >= 0
          ? Number(parsed.happinessPoints.toFixed(4))
          : 0,
      lifetimeHappinessPoints:
        typeof parsed.lifetimeHappinessPoints === 'number' &&
        Number.isFinite(parsed.lifetimeHappinessPoints) &&
        parsed.lifetimeHappinessPoints >= 0
          ? Math.floor(parsed.lifetimeHappinessPoints)
          : typeof parsed.happinessPoints === 'number' && parsed.happinessPoints >= 0
            ? Math.floor(parsed.happinessPoints)
            : 0,
      boostProgressionOrder: boostOrder,
      unlockedHappinessRewards: getActiveHappinessRewards(
        typeof parsed.happinessPoints === 'number' &&
          Number.isFinite(parsed.happinessPoints) &&
          parsed.happinessPoints >= 0
          ? parsed.happinessPoints
          : 0,
        boostOrder
      ),
      activeWorkXp:
        typeof parsed.activeWorkXp === 'number' && parsed.activeWorkXp > 0
          ? parsed.activeWorkXp
          : undefined,
      skills: sanitizePetSkills(parsed.skills),
    };
  } catch {
    return fallback;
  }
}

function loadStoredArray<T>(key: string, fallback: T[]): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function loadStoredCoins(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.COINS);
    if (!raw) return 100;
    const n = Number(JSON.parse(raw));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 100;
  } catch {
    return 100;
  }
}

function loadStoredDirtyDishes(): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DIRTY_DISHES);
    if (!raw) return 0;
    const n = Number(JSON.parse(raw));
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

function loadStoredGardenPlots(houseTier: HouseTier): GardenPlot[] {
  const stored = loadStoredArray<GardenPlot>(STORAGE_KEYS.GARDEN, GARDEN_PLOT_TEMPLATES);
  const sanitized = GARDEN_PLOT_TEMPLATES.map((base, idx) => {
    const item = stored.find((s) => s && s.id === base.id) ?? stored[idx];
    if (!item || typeof item !== 'object') return { ...base };
    const validSeed =
      item.seed === 'carrot' ||
      item.seed === 'tomato' ||
      item.seed === 'sunflower' ||
      item.seed === 'golden'
        ? item.seed
        : null;
    const stage: 0 | 1 | 2 | 3 =
      item.stage === 1 || item.stage === 2 || item.stage === 3 ? item.stage : 0;
    const watered = Boolean(validSeed && item.watered && stage < 3);
    const growthProgress =
      validSeed && typeof item.growthProgress === 'number'
        ? Math.max(0, Math.min(1, item.growthProgress))
        : 0;
    const growthEndTime =
      watered && typeof item.growthEndTime === 'number' && Number.isFinite(item.growthEndTime)
        ? item.growthEndTime
        : watered && validSeed
          ? Date.now() + (1 - growthProgress) * SEED_CATALOG[validSeed].growthSeconds * 1000
          : undefined;
    return {
      ...base,
      seed: validSeed,
      stage: validSeed ? stage : 0,
      watered,
      growthProgress,
      growthEndTime,
    };
  });
  return syncGardenPlotsForHouseTier(houseTier, sanitized);
}

function loadStoredFridgeInventory(): FridgeInventory {
  const base: FridgeInventory = { ...DEFAULT_FRIDGE_INVENTORY };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FRIDGE_INVENTORY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<FoodItemId, unknown>>;
    if (!parsed || typeof parsed !== 'object') return base;
    for (const key of Object.keys(base) as FoodItemId[]) {
      const val = parsed[key];
      if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        base[key] = Math.floor(val);
      }
    }
    return base;
  } catch {
    return base;
  }
}

function loadStoredPantry(): PantryInventory {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PANTRY_INGREDIENTS);
    if (!raw) return { ...DEFAULT_PANTRY_INVENTORY };
    return sanitizePantryInventory(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PANTRY_INVENTORY };
  }
}

function loadStoredKnownRecipes(): RecipeId[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.KNOWN_RECIPES);
    if (!raw) return [...DEFAULT_KNOWN_RECIPES];
    return sanitizeKnownRecipes(JSON.parse(raw));
  } catch {
    return [...DEFAULT_KNOWN_RECIPES];
  }
}

function loadStoredBoolean(key: string, fallback = false): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return Boolean(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

function loadStoredStarterSeeds(): { carrot: number; tomato: number } {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.STARTER_SEEDS);
    if (!raw) return { carrot: 0, tomato: 0 };
    const parsed = JSON.parse(raw) as Partial<{ carrot: unknown; tomato: unknown }>;
    return {
      carrot:
        typeof parsed?.carrot === 'number' && Number.isFinite(parsed.carrot) && parsed.carrot > 0
          ? Math.floor(parsed.carrot)
          : 0,
      tomato:
        typeof parsed?.tomato === 'number' && Number.isFinite(parsed.tomato) && parsed.tomato > 0
          ? Math.floor(parsed.tomato)
          : 0,
    };
  } catch {
    return { carrot: 0, tomato: 0 };
  }
}

function loadStoredSeedInventory(): Record<SeedType, number> {
  const base: Record<SeedType, number> = {
    carrot: 0,
    tomato: 0,
    sunflower: 0,
    golden: 0,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SEED_INVENTORY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<Record<SeedType, unknown>>;
    if (!parsed || typeof parsed !== 'object') return base;
    for (const key of ['carrot', 'tomato', 'sunflower', 'golden'] as const) {
      const val = parsed[key];
      if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
        base[key] = Math.floor(val);
      }
    }
    return base;
  } catch {
    return base;
  }
}

function loadStoredHouseBills(): HouseBillState {
  const fallback = createInitialHouseBillState();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.HOUSE_BILLS);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<HouseBillState>;
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      cycleStartAt:
        typeof parsed.cycleStartAt === 'number' && Number.isFinite(parsed.cycleStartAt)
          ? parsed.cycleStartAt
          : fallback.cycleStartAt,
      currentBill:
        parsed.currentBill && typeof parsed.currentBill === 'object'
          ? {
              id: String(parsed.currentBill.id || `bill-${Date.now()}`),
              amount: Number(parsed.currentBill.amount) || 50,
              createdAt: Number(parsed.currentBill.createdAt) || Date.now(),
              dueAt: Number(parsed.currentBill.dueAt) || Date.now(),
              paid: Boolean(parsed.currentBill.paid),
              breakdown: String(parsed.currentBill.breakdown || ''),
              dueSoonNotified: Boolean(parsed.currentBill.dueSoonNotified),
              hasPaymentMinigame:
                typeof parsed.currentBill.hasPaymentMinigame === 'boolean'
                  ? parsed.currentBill.hasPaymentMinigame
                  : undefined,
            }
          : null,
      powerWaterCut: Boolean(parsed.powerWaterCut),
    };
  } catch {
    return fallback;
  }
}

function loadStoredMailbox(petName: string): MailboxState {
  const fallback = createInitialMailboxState(petName);
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MAILBOX);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<MailboxState>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.letters)) {
      return fallback;
    }
    const letters: MailboxLetter[] = parsed.letters
      .filter((l): l is MailboxLetter => Boolean(l && typeof l === 'object' && typeof l.id === 'string'))
      .slice(0, 10)
      .map((l) => {
        const rawReward =
          l.reward && typeof l.reward === 'object'
            ? (l.reward as MailboxLetter['reward'] & { coins?: number })
            : undefined;
        let sanitizedReward: MailboxLetter['reward'] | undefined;
        if (rawReward) {
          const { coins: legacyCoins, ...rest } = rawReward;
          const hasNonCoinReward = Boolean(
            rest.foodId ||
              rest.ingredientId ||
              rest.furnitureType ||
              (rest.seeds && Object.values(rest.seeds).some((q) => (q ?? 0) > 0)) ||
              (rest.happinessPoints ?? 0) > 0 ||
              (rest.affinity ?? 0) > 0
          );
          if (hasNonCoinReward) {
            sanitizedReward = rest;
          } else if ((legacyCoins ?? 0) > 0 && !l.claimed) {
            sanitizedReward = { foodId: 'toast', foodQty: 1, seeds: { carrot: 2 } };
          }
        }
        const safeBody =
          typeof l.body === 'string'
            ? l.body
                .replace(/e uns trocadinhos\s*/gi, 'e um mimo especial ')
                .replace(/essas moedinhas extras e /gi, 'esse carinho e ')
            : '';
        const safeHint =
          typeof l.inviteHint === 'string'
            ? l.inviteHint.replace(/moedinhas e /gi, 'um Pão na Chapa e ')
            : undefined;

        return {
          id: l.id,
          category:
            l.category === 'invitation' || l.category === 'gift' || l.category === 'coupon'
              ? l.category
              : 'neighborhood',
          sender: typeof l.sender === 'string' && l.sender ? l.sender : 'Vizinhança',
          title: typeof l.title === 'string' && l.title ? l.title : 'Cartinha do bairro',
          body: safeBody,
          createdAt: typeof l.createdAt === 'number' && Number.isFinite(l.createdAt) ? l.createdAt : Date.now(),
          read: Boolean(l.read),
          claimed: sanitizedReward ? Boolean(l.claimed) : true,
          reward: sanitizedReward,
          inviteHint: safeHint,
        };
      });
    return {
      letters,
      lastLetterAt:
        typeof parsed.lastLetterAt === 'number' && Number.isFinite(parsed.lastLetterAt)
          ? parsed.lastLetterAt
          : Date.now(),
      totalReceived:
        typeof parsed.totalReceived === 'number' && Number.isFinite(parsed.totalReceived)
          ? parsed.totalReceived
          : letters.length,
    };
  } catch {
    return fallback;
  }
}

function loadStoredCityResidents(): CityResidentsSaveState {
  const nowMs = Date.now();
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CITY_RESIDENTS);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    const { state, needsPersist } = sanitizeCityResidentsState(parsed, nowMs);
    if (needsPersist) {
      localStorage.setItem(STORAGE_KEYS.CITY_RESIDENTS, JSON.stringify(state));
    }
    return state;
  } catch {
    const fresh = generateCityResidentsState(nowMs);
    try {
      localStorage.setItem(STORAGE_KEYS.CITY_RESIDENTS, JSON.stringify(fresh));
    } catch {
      // Ignore storage quota errors
    }
    return fresh;
  }
}

function loadStoredTrashCycleState(): TrashCycleState {
  const fallback: TrashCycleState = {
    activeSecondsAccumulated: 0,
    indoorFull: false,
    totalEmptiedCount: 0,
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.TRASH_CYCLE);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<TrashCycleState>;
    const secs =
      typeof parsed.activeSecondsAccumulated === 'number' &&
      Number.isFinite(parsed.activeSecondsAccumulated) &&
      parsed.activeSecondsAccumulated >= 0
        ? parsed.activeSecondsAccumulated
        : 0;
    const indoorFull =
      Boolean(parsed.indoorFull) || secs >= TRASH_CYCLE_ACTIVE_SECONDS;
    return {
      activeSecondsAccumulated: secs,
      indoorFull,
      totalEmptiedCount:
        typeof parsed.totalEmptiedCount === 'number' &&
        Number.isFinite(parsed.totalEmptiedCount) &&
        parsed.totalEmptiedCount >= 0
          ? Math.floor(parsed.totalEmptiedCount)
          : 0,
    };
  } catch {
    return fallback;
  }
}

function persistTrashCycleState(state: TrashCycleState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.TRASH_CYCLE, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function buildWishContext(
  furn: PlacedFurniture[],
  dirty: number,
  hasGardeningKit: boolean,
  plots: GardenPlot[] = [],
  indoorCooldowns: Record<string, number> = {},
  utilitiesCut = false,
  nowMs: number = Date.now()
) {
  return {
    dirtyDishes: dirty,
    hasBrokenObject: furn.some((f) => Boolean(f.isBroken)),
    hasComputer: furn.some((f) => isComputerFurniture(f.type) && !f.isBroken),
    hasEasel: furn.some((f) => f.type === 'easel'),
    hasBath: furn.some((f) => isBathFixtureFurniture(f.type) && !f.isBroken && !f.isDirty),
    hasGardeningKit,
    hasStove: furn.some((f) => isStoveFurniture(f.type) && !f.isBroken),
    hasIndoorPot: furn.some((f) => isIndoorPotFurniture(f.type)),
    hasWaterableIndoorPot: furn.some(
      (f) => isIndoorPotFurniture(f.type) && nowMs >= (indoorCooldowns[f.id] ?? 0)
    ),
    hasUnwateredPlot: plots.some((p) => Boolean(p.seed) && !p.watered && p.stage < 3),
    hasTv: furn.some((f) => isTvFurniture(f.type) && !f.isBroken),
    hasGuitar: furn.some((f) => isInstrumentFurniture(f.type)),
    hasArcade: furn.some((f) => f.type === 'arcade_cabinet' && !f.isBroken),
    hasToilet: furn.some((f) => isToiletFurniture(f.type) && !f.isBroken && !f.isDirty),
    hasDiary: furn.some((f) => f.type === 'diary'),
    hasBookshelf: furn.some((f) => isBookshelfFurniture(f.type)),
    utilitiesCut,
  };
}

function loadStoredDailyWishes(
  pet: PetState,
  furn: PlacedFurniture[],
  dirty: number,
  hasGardeningKit = false,
  plots: GardenPlot[] = [],
  utilitiesCut = false
): DailyWish[] {
  const saved = loadStoredArray<DailyWish>(STORAGE_KEYS.DAILY_WISHES, []).filter(
    (w) =>
      w &&
      typeof w.id === 'string' &&
      typeof w.kind === 'string' &&
      typeof w.title === 'string' &&
      typeof w.points === 'number'
  );
  return generateDailyWishes(
    pet,
    buildWishContext(furn, dirty, hasGardeningKit, plots, {}, utilitiesCut),
    saved,
    Date.now(),
    3
  );
}

function loadStoredMesses(): MessSpot[] {
  return loadStoredArray<MessSpot>(STORAGE_KEYS.MESSES, [])
    .filter(
      (m) =>
        m &&
        typeof m.id === 'string' &&
        typeof m.x === 'number' &&
        typeof m.y === 'number'
    )
    .slice(0, 2);
}

function hasExistingSave(): boolean {
  try {
    return Boolean(
      localStorage.getItem(STORAGE_KEYS.INITIALIZED) || localStorage.getItem(STORAGE_KEYS.PET)
    );
  } catch {
    return false;
  }
}

function formatClockText(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function normalizeFurnitureRotation(rot?: number): 0 | 90 | 180 | 270 {
  if (rot === 90 || rot === 180 || rot === 270) return rot;
  return 0;
}

function nextFurnitureRotation(rot?: number): 0 | 90 | 180 | 270 {
  const norm = normalizeFurnitureRotation(rot);
  return (((norm + 90) % 360) as 0 | 90 | 180 | 270);
}

function isValidHudBubbleText(text: string | null | undefined): boolean {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  return !/^[.…·\s\-_!?,;:]+$/.test(trimmed);
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const petRef = useRef<PetState>(loadStoredPet());
  const initialHouseTier: HouseTier = petRef.current.houseTier ?? loadStoredHouseTier();
  const furnitureRef = useRef<PlacedFurniture[]>(
    (() => {
      let loaded: PlacedFurniture[] = loadStoredArray<PlacedFurniture>(
        STORAGE_KEYS.FURNITURE,
        DEFAULT_FURNITURE
      )
        .filter(
          (item) =>
            item &&
            typeof item.id === 'string' &&
            VALID_FURNITURE_TYPES.has(item.type)
        )
        .map((item) => ({
          ...item,
          rotation: normalizeFurnitureRotation(item.rotation),
        }));
      try {
        if (localStorage.getItem(STORAGE_KEYS.FURNITURE_V2_MIGRATED) !== '1') {
          const starterDefaults = DEFAULT_FURNITURE.filter(
            (d) =>
              d.type === 'shower_basic' ||
              d.type === 'sofa' ||
              d.type === 'table' ||
              d.type === 'bookshelf'
          );
          for (const starter of starterDefaults) {
            const alreadyHas = loaded.some((item) => item.id === starter.id || item.type === starter.type);
            if (!alreadyHas) {
              const spot = canPlaceFurniture(
                starter.x,
                starter.y,
                FURNITURE_CATALOG[starter.type].radius,
                loaded,
                undefined,
                starter.type,
                initialHouseTier
              )
                ? { x: starter.x, y: starter.y }
                : findFirstValidGridSpot(starter.type, loaded, { x: starter.x, y: starter.y }, initialHouseTier);
              loaded.push({ ...starter, x: spot.x, y: spot.y });
            }
          }
          localStorage.setItem(STORAGE_KEYS.FURNITURE_V2_MIGRATED, '1');
        }
        if (localStorage.getItem(STORAGE_KEYS.YARD_DECOR_V1_MIGRATED) !== '1') {
          const yardDefaults = DEFAULT_FURNITURE.filter((d) => isNaturalYardDecor(d.type));
          for (const decor of yardDefaults) {
            const alreadyHas = loaded.some((item) => item.id === decor.id);
            if (
              !alreadyHas &&
              canPlaceFurniture(
                decor.x,
                decor.y,
                FURNITURE_CATALOG[decor.type].radius,
                loaded,
                undefined,
                decor.type,
                initialHouseTier
              )
            ) {
              loaded.push({ ...decor });
            }
          }
          localStorage.setItem(STORAGE_KEYS.YARD_DECOR_V1_MIGRATED, '1');
        }
        if (localStorage.getItem(STORAGE_KEYS.KITCHEN_RUGS_V3_MIGRATED) !== '1') {
          const kitchenAndRugs = DEFAULT_FURNITURE.filter(
            (d) => isModularKitchenFurniture(d.type) || isRugFurniture(d.type)
          );
          for (const starter of kitchenAndRugs) {
            const alreadyHas = loaded.some((item) => item.id === starter.id);
            if (!alreadyHas) {
              const spot = canPlaceFurniture(
                starter.x,
                starter.y,
                FURNITURE_CATALOG[starter.type].radius,
                loaded,
                undefined,
                starter.type,
                initialHouseTier
              )
                ? { x: starter.x, y: starter.y }
                : findFirstValidGridSpot(starter.type, loaded, { x: starter.x, y: starter.y }, initialHouseTier);
              loaded.push({ ...starter, x: spot.x, y: spot.y });
            }
          }
          localStorage.setItem(STORAGE_KEYS.KITCHEN_RUGS_V3_MIGRATED, '1');
        }
        if (localStorage.getItem(STORAGE_KEYS.KITNET_RELOCATED_V1) !== '1') {
          loaded = relocateOutOfBoundsFurniture(loaded, initialHouseTier);
          localStorage.setItem(STORAGE_KEYS.KITNET_RELOCATED_V1, '1');
        }
        if (localStorage.getItem(STORAGE_KEYS.KITNET_LAYOUT_V4_FIXED) !== '1') {
          if (initialHouseTier === 0) {
            const starterById = new Map(DEFAULT_FURNITURE.map((d) => [d.id, d]));
            loaded = loaded.map((item) => {
              const clean = starterById.get(item.id);
              if (clean && item.id.startsWith('starter-')) {
                return { ...item, x: clean.x, y: clean.y, rotation: clean.rotation ?? 0 };
              }
              return item;
            });
          }
          localStorage.setItem(STORAGE_KEYS.KITNET_LAYOUT_V4_FIXED, '1');
        }
        if (localStorage.getItem(STORAGE_KEYS.INDOOR_POTS_V1_MIGRATED) !== '1') {
          const stage3StarterIds = [
            'starter-toilet',
            'starter-side-table',
            'starter-phone',
            'starter-indoor-pot-1',
            'starter-indoor-pot-2',
          ];
          for (const starter of DEFAULT_FURNITURE.filter((d) => stage3StarterIds.includes(d.id))) {
            const alreadyHas =
              loaded.some((item) => item.id === starter.id) ||
              (starter.type === 'toilet_basic' && loaded.some((item) => isToiletFurniture(item.type))) ||
              (starter.type === 'phone_classic' && loaded.some((item) => isPhoneFurniture(item.type)));
            if (!alreadyHas) {
              if (starter.type === 'phone_classic') {
                const sideTable = loaded.find((f) => f.type === 'side_table' || f.type === 'table');
                const targetPos = sideTable
                  ? { x: sideTable.x, y: sideTable.y }
                  : findFirstValidGridSpot(
                      starter.type,
                      loaded,
                      { x: starter.x, y: starter.y },
                      initialHouseTier
                    );
                loaded.push({ ...starter, x: targetPos.x, y: targetPos.y, phoneTier: 'classic' });
              } else {
                const spot = canPlaceFurniture(
                  starter.x,
                  starter.y,
                  FURNITURE_CATALOG[starter.type].radius,
                  loaded,
                  undefined,
                  starter.type,
                  initialHouseTier
                )
                  ? { x: starter.x, y: starter.y }
                  : findFirstValidGridSpot(
                      starter.type,
                      loaded,
                      { x: starter.x, y: starter.y },
                      initialHouseTier
                    );
                loaded.push({ ...starter, x: spot.x, y: spot.y });
              }
            }
          }
          localStorage.setItem(STORAGE_KEYS.INDOOR_POTS_V1_MIGRATED, '1');
        }
        const starterTrash = DEFAULT_FURNITURE.find((d) => isIndoorTrashFurniture(d.type));
        if (starterTrash && !loaded.some((item) => isIndoorTrashFurniture(item.type))) {
          const trashSpot = canPlaceFurniture(
            starterTrash.x,
            starterTrash.y,
            FURNITURE_CATALOG[starterTrash.type].radius,
            loaded,
            undefined,
            starterTrash.type,
            initialHouseTier
          )
            ? { x: starterTrash.x, y: starterTrash.y }
            : findFirstValidGridSpot(
                starterTrash.type,
                loaded,
                { x: starterTrash.x, y: starterTrash.y },
                initialHouseTier
              );
          loaded.push({ ...starterTrash, x: trashSpot.x, y: trashSpot.y });
        }
      } catch {
        // Ignore storage errors
      }
      return sortFurnitureLayers(
        loaded.map((item) => ({
          ...item,
          ...normalizeFurnitureDurabilityState(item),
          ...normalizeFurnitureDirtinessState(item),
        }))
      );
    })()
  );
  const gardenPlotsRef = useRef<GardenPlot[]>(loadStoredGardenPlots(initialHouseTier));
  const cameraRef = useRef<{
    x: number;
    y: number;
    zoom: number;
    targetZoom: number;
    rotation: number;
    targetRotation: number;
    follow: boolean;
  }>({
    x: petRef.current.x,
    y: petRef.current.y,
    zoom: 1,
    targetZoom: 1,
    rotation: 0,
    targetRotation: 0,
    follow: true,
  });
  const diaryCaughtSeqRef = useRef<{
    active: boolean;
    startedAtMs: number;
    goal: Vec2;
    furnitureId: string | null;
  } | null>(null);
  const noticesRef = useRef<FloatingNotice[]>([]);
  const heartsRef = useRef<HeartParticle[]>([]);

  const paintInFlightRef = useRef(false);
  const soloPaintRequestedRef = useRef(false);
  const collabAttemptIdRef = useRef(0);
  const collabCompletedRef = useRef(false);
  const discoveryInFlightRef = useRef(false);
  const diaryInFlightRef = useRef(false);
  const memoryInFlightRef = useRef(false);
  const sentChatCountRef = useRef<number | null>(null);
  const lastPetPatAtRef = useRef(0);
  const pondSplashUntilRef = useRef(0);
  const lastOfflineSyncAtRef = useRef(0);
  const lastSpokenBubbleRef = useRef<string | null>(petRef.current.bubbleText);
  const lastHudBubbleRef = useRef<string | null>(null);
  const hudBubbleTimersRef = useRef<{ fade?: number; clear?: number }>({});

  const timeScaleRef = useRef<SimTimeScale>(1);
  const timeOfDayRef = useRef<TimeOfDay>(getTimeOfDayFromClock());
  const weatherRef = useRef<WeatherType>(
    (() => {
      const r = Math.random();
      if (r < 0.55) return 'sunny';
      if (r < 0.85) return 'cloudy';
      return 'rainy';
    })()
  );
  const placingTypeRef = useRef<FurnitureType | null>(null);
  const movingFurnitureIdRef = useRef<string | null>(null);
  const editDraftPosRef = useRef<Vec2 | null>(null);
  const editDraggingRef = useRef<boolean>(false);
  const activeSeedRef = useRef<SeedType | null>(null);
  const placingPaidPriceRef = useRef<number>(0);
  const placingFromInventoryTypeRef = useRef<FurnitureType | null>(null);
  const seedPaidPriceRef = useRef<number>(0);
  const pendingStarterSeedRef = useRef<'carrot' | 'tomato' | null>(null);
  const pendingOwnedSeedRef = useRef<SeedType | null>(null);
  const collabSketchBase64Ref = useRef<string>('');
  const collabSketchAnalysisRef = useRef<SketchAnalysis | null>(null);
  const insistenceTrackerRef = useRef<{ activity: string; count: number; lastAt: number }>({
    activity: '',
    count: 0,
    lastAt: 0,
  });
  const fridgeInspectCountRef = useRef<number>(0);
  const brokenTryTrackerRef = useRef<{ id: string; count: number; lastAt: number }>({
    id: '',
    count: 0,
    lastAt: 0,
  });
  const bathroomSpamTrackerRef = useRef<{ count: number; lastAt: number }>({
    count: 0,
    lastAt: 0,
  });

  const hoverWorldRef = useRef<Vec2 | null>(null);
  const hoveredFurnitureIdRef = useRef<string | null>(null);
  const hoveredPlotIdRef = useRef<string | null>(null);
  const hoveredGateRef = useRef<boolean>(false);
  const hoveredPondRef = useRef<boolean>(false);
  const hoveredMailboxRef = useRef<boolean>(false);
  const hoveredOutdoorTrashRef = useRef<boolean>(false);
  const selectedFurnitureIdRef = useRef<string | null>(null);
  const pendingGateCityMapRef = useRef<boolean>(false);

  const petStrokeRef = useRef<{
    active: boolean;
    startScreenX: number;
    startScreenY: number;
    lastX: number;
    lastY: number;
    strokeAccum: number;
    didStroke: boolean;
    lastHeartAt: number;
  }>({
    active: false,
    startScreenX: 0,
    startScreenY: 0,
    lastX: 0,
    lastY: 0,
    strokeAccum: 0,
    didStroke: false,
    lastHeartAt: 0,
  });

  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startScreenX: number;
    startScreenY: number;
    startCamX: number;
    startCamY: number;
  }>({
    active: false,
    moved: false,
    startScreenX: 0,
    startScreenY: 0,
    startCamX: 0,
    startCamY: 0,
  });

  const lastAnyPlayerActivityAtRef = useRef(Date.now());
  const lastDirectPetContactAtRef = useRef(Date.now());
  const lastAffectionOrPraiseAtRef = useRef(Date.now());
  const lastPhoneEventAtRef = useRef(Date.now());
  const lastTokTokAtRef = useRef(0);
  const lastNoKnockApproachAtRef = useRef(0);
  const lastOverspendApproachAtRef = useRef(0);
  const lastDirtyFourthWallAtRef = useRef(0);
  const lastReactiveApproachAtRef = useRef(0);
  const lastDeliveryComplaintAtRef = useRef(0);
  const dirtySinceAtRef = useRef<number | null>(null);
  const recentDeliveryOrdersRef = useRef<
    Array<{
      at: number;
      itemId: DeliveryItemId;
      itemName: string;
      price: number;
    }>
  >([]);
  const recentPurchasesRef = useRef<
    Array<{
      at: number;
      amount: number;
      category:
        | 'decor'
        | 'accessory'
        | 'espresso'
        | 'snack'
        | 'ingredient'
        | 'luxury'
        | 'utility'
        | 'general';
      itemName: string;
      itemKey?: string;
    }>
  >([]);
  const tokTokActiveRef = useRef(false);
  const lastApproachLineIdRef = useRef<string | null>(null);
  const recentApproachLineIdsRef = useRef<string[]>([]);
  const lastApproachToneRef = useRef<PetApproachTone | null>(null);
  const recentPhoneCallIndicesRef = useRef<number[]>([]);
  const lastSinkComplaintIndexRef = useRef<number>(-1);
  const lastMessComplaintIndexRef = useRef<number>(-1);
  const modalActionCooldownUntilRef = useRef<number>(0);
  const unansweredPhoneCallerRef = useRef<string | null>(null);
  const screenApproachTimersRef = useRef<{
    knock?: number;
    voice?: number;
    autoClose?: number;
  }>({});
  const triggerScreenApproachRef = useRef<
    ((
      mode: PetApproachMode,
      reason: PetApproachReason,
      opts?: {
        callerName?: string;
        itemName?: string;
        spentAmount?: number;
        purchaseCount?: number;
        disagreedCategory?:
          | 'decor'
          | 'accessory'
          | 'espresso'
          | 'snack'
          | 'ingredient'
          | 'food_excess'
          | 'food_repeat'
          | 'delivery_excess'
          | 'delivery_stuffed'
          | 'luxury'
          | 'sequence';
        actionKind?: 'affection' | 'overspending' | 'bath' | 'acknowledge';
        hygiene?: number;
        dirtyMinutes?: number;
        customText?: string;
        customTone?: PetApproachTone;
        customLineId?: string;
      }
    ) => void) | null
  >(null);
  const recordCoinPurchaseRef = useRef<
    ((opts: {
      amount: number;
      itemName: string;
      itemKey?: string;
      category:
        | 'decor'
        | 'accessory'
        | 'espresso'
        | 'snack'
        | 'ingredient'
        | 'luxury'
        | 'utility'
        | 'general';
      disagreedByPet?: boolean;
    }) => void) | null
  >(null);
  const lastApplianceBreakAtRef = useRef(0);
  const activeTvChannelRef = useRef<TvChannelId | null>(null);
  const tvChannelTimerRef = useRef<number | null>(null);
  const phoneRingTimeoutRef = useRef<number | null>(null);

  // React UI states
  const [hudStats, setHudStats] = useState({
    name: petRef.current.name,
    gender: petRef.current.gender,
    playerName: petRef.current.playerName ?? '',
    playerGender: petRef.current.playerGender ?? ('homem' as PlayerGender),
    age: petRef.current.age ?? 2,
    initialTemperament: petRef.current.initialTemperament,
    petTypeLabel: petRef.current.petTypeLabel,
    creatorTraits: petRef.current.creatorTraits ?? [],
    hunger: petRef.current.hunger,
    energy: petRef.current.energy,
    mentalEnergy: petRef.current.mentalEnergy,
    hygiene: petRef.current.hygiene,
    health: petRef.current.health,
    inspiration: petRef.current.inspiration,
    affinity: petRef.current.affinity,
    socialNeed: petRef.current.socialNeed ?? 78,
    chatResistance: petRef.current.chatResistance ?? 0,
    diaryApologyStatus: getPetDiaryApologyMeta(petRef.current).status,
    diaryApologyBlockedUntil: getPetDiaryApologyMeta(petRef.current).blockedUntil,
    bathroomUrgency: petRef.current.bathroomUrgency ?? 12,
    traits: petRef.current.traits,
    personalityCounters: sanitizePersonalityCounters(petRef.current.personalityCounters),
    mood: describePetMood(petRef.current),
    workCount: petRef.current.workCount,
    state: petRef.current.state,
    skills: sanitizePetSkills(petRef.current.skills),
    careerXp: petRef.current.careerXp ?? 0,
    careerLevel: petRef.current.careerLevel ?? 1,
    happinessPoints: petRef.current.happinessPoints ?? 0,
    boostProgressionOrder:
      petRef.current.boostProgressionOrder ??
      buildPetBoostProgressionOrder(petRef.current),
    unlockedHappinessRewards: petRef.current.unlockedHappinessRewards ?? [],
    workStartTime: petRef.current.workStartTime,
    workDurationMs: petRef.current.workDurationMs,
    workEndTime: petRef.current.workEndTime,
    activeWorkReward: petRef.current.activeWorkReward,
    activeWorkXp: petRef.current.activeWorkXp,
    activeWorkLabel: petRef.current.activeWorkLabel,
    grumpyTimer: petRef.current.grumpyTimer,
    embarrassedTimer: petRef.current.embarrassedTimer ?? 0,
    recentEvents: [...petRef.current.recentEvents],
    shortTermMemories: sanitizeShortTermMemories(
      petRef.current.shortTermMemories
    ) as ShortTermMemoryItem[],
  });

  const [petCooldownEndTime, setPetCooldownEndTime] = useState<number>(() =>
    loadStoredTimestamp(
      STORAGE_KEYS.PET_COOLDOWN_END,
      STORAGE_KEYS.LEGACY_LAST_PET,
      SOCIAL_COOLDOWN_MS
    )
  );
  const petCooldownEndRef = useRef<number>(petCooldownEndTime);
  petCooldownEndRef.current = petCooldownEndTime;

  const [praiseCooldownEndTime, setPraiseCooldownEndTime] = useState<number>(() =>
    loadStoredTimestamp(
      STORAGE_KEYS.PRAISE_COOLDOWN_END,
      STORAGE_KEYS.LEGACY_LAST_PRAISE,
      SOCIAL_COOLDOWN_MS
    )
  );
  const praiseCooldownEndRef = useRef<number>(praiseCooldownEndTime);
  praiseCooldownEndRef.current = praiseCooldownEndTime;

  const [soccerCooldownEndTime, setSoccerCooldownEndTime] = useState<number>(() =>
    loadStoredTimestamp(
      STORAGE_KEYS.SOCCER_COOLDOWN_END,
      STORAGE_KEYS.LEGACY_LAST_SOCCER,
      SOCCER_COOLDOWN_MS
    )
  );
  const soccerCooldownEndRef = useRef<number>(soccerCooldownEndTime);
  soccerCooldownEndRef.current = soccerCooldownEndTime;

  const [lakeCooldownEndTime, setLakeCooldownEndTime] = useState<number>(() =>
    loadStoredTimestamp(STORAGE_KEYS.LAKE_COOLDOWN_END)
  );
  const lakeCooldownEndRef = useRef<number>(lakeCooldownEndTime);
  lakeCooldownEndRef.current = lakeCooldownEndTime;

  const fishingCooldownEndRef = useRef<number>(
    loadStoredTimestamp(STORAGE_KEYS.FISHING_COOLDOWN_END)
  );
  const basketballCooldownEndRef = useRef<number>(
    loadStoredTimestamp(STORAGE_KEYS.BASKETBALL_COOLDOWN_END)
  );
  const arcadeCooldownEndRef = useRef<number>(
    loadStoredTimestamp(STORAGE_KEYS.ARCADE_COOLDOWN_END)
  );
  const guitarCooldownEndRef = useRef<number>(
    loadStoredTimestamp(STORAGE_KEYS.GUITAR_COOLDOWN_END)
  );
  const [tvCooldownEndTime, setTvCooldownEndTime] = useState<number>(() =>
    loadStoredTimestamp(STORAGE_KEYS.TV_COOLDOWN_END)
  );
  const tvCooldownEndRef = useRef<number>(tvCooldownEndTime);
  tvCooldownEndRef.current = tvCooldownEndTime;
  const [espressoCooldownEndTime, setEspressoCooldownEndTime] = useState<number>(() =>
    loadStoredTimestamp(STORAGE_KEYS.ESPRESSO_COOLDOWN_END)
  );
  const [diaryLockpickCooldownEndTime, setDiaryLockpickCooldownEndTime] = useState<number>(() =>
    loadStoredTimestamp(STORAGE_KEYS.DIARY_LOCKPICK_COOLDOWN_END)
  );
  const diaryLockpickCooldownEndRef = useRef<number>(diaryLockpickCooldownEndTime);
  diaryLockpickCooldownEndRef.current = diaryLockpickCooldownEndTime;
  const [quickGigCharges, setQuickGigCharges] = useState<QuickGigChargeState>(() =>
    readQuickGigCharges()
  );
  const [quickGigHourlyCap, setQuickGigHourlyCap] = useState<QuickGigHourlyCapState>(() =>
    readQuickGigHourlyCap()
  );
  const [activeQuickGigId, setActiveQuickGigId] = useState<AnyQuickGigId>('mercado_gig');
  const activeIceCreamGigVendorRef = useRef<string | null>(null);
  const indoorPotCooldownRef = useRef<Record<string, number>>({});
  const secretFenceClicksRef = useRef<{ count: number; lastClickAt: number }>({
    count: 0,
    lastClickAt: 0,
  });
  const freeWillStreakRef = useRef<number>(
    (() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.FREE_WILL_STREAK);
        const n = raw ? Number(raw) : 0;
        return Number.isFinite(n) && n >= 0 ? Math.min(2, Math.floor(n)) : 0;
      } catch {
        return 0;
      }
    })()
  );

  const [unlockedAccessories, setUnlockedAccessories] = useState<AccessoryStyle[]>(() => {
    const saved = loadStoredArray<AccessoryStyle>(STORAGE_KEYS.UNLOCKED_ACCESSORIES, []).filter(
      (a) => VALID_ACCESSORIES.has(a) && a !== 'none'
    );
    const starterAcc = petRef.current.appearance.accessory;
    if (starterAcc && starterAcc !== 'none' && !saved.includes(starterAcc)) {
      saved.push(starterAcc);
    }
    return saved;
  });
  const [equippedAccessory, setEquippedAccessory] = useState<AccessoryStyle>(
    () => petRef.current.appearance.accessory
  );

  const [soccerCooldownBanner, setSoccerCooldownBanner] = useState<string | null>(null);
  const soccerBannerTimerRef = useRef<number | null>(null);

  const [coins, setCoins] = useState<number>(() => loadStoredCoins());
  const coinsRef = useRef<number>(coins);
  coinsRef.current = coins;

  const [dirtyDishes, setDirtyDishes] = useState<number>(() => loadStoredDirtyDishes());
  const dirtyDishesRef = useRef<number>(dirtyDishes);
  dirtyDishesRef.current = dirtyDishes;
  const sinkComplaintEndRef = useRef<number>(
    loadStoredTimestamp(STORAGE_KEYS.SINK_COMPLAINT_COOLDOWN_END)
  );

  const [fridgeInventory, setFridgeInventory] = useState<FridgeInventory>(() =>
    loadStoredFridgeInventory()
  );
  const fridgeInventoryRef = useRef<FridgeInventory>(fridgeInventory);
  fridgeInventoryRef.current = fridgeInventory;

  const [pantry, setPantry] = useState<PantryInventory>(() => loadStoredPantry());
  const pantryRef = useRef<PantryInventory>(pantry);
  pantryRef.current = pantry;

  const [knownRecipes, setKnownRecipes] = useState<RecipeId[]>(() => loadStoredKnownRecipes());
  const knownRecipesRef = useRef<RecipeId[]>(knownRecipes);
  knownRecipesRef.current = knownRecipes;

  const [hasGardeningKit, setHasGardeningKit] = useState<boolean>(() =>
    loadStoredBoolean(STORAGE_KEYS.HAS_GARDENING_KIT, false)
  );
  const hasGardeningKitRef = useRef<boolean>(hasGardeningKit);
  hasGardeningKitRef.current = hasGardeningKit;

  const [hasFishingKit, setHasFishingKit] = useState<boolean>(
    () =>
      loadStoredBoolean(STORAGE_KEYS.HAS_FISHING_KIT, false) ||
      furnitureRef.current.some((f) => f.type === 'fishing_rod')
  );
  const hasFishingKitRef = useRef<boolean>(hasFishingKit);
  hasFishingKitRef.current = hasFishingKit;

  const [hasToolkit, setHasToolkit] = useState<boolean>(() =>
    loadStoredBoolean(STORAGE_KEYS.HAS_TOOLKIT, false)
  );
  const hasToolkitRef = useRef<boolean>(hasToolkit);
  hasToolkitRef.current = hasToolkit;

  const [starterSeeds, setStarterSeeds] = useState<{ carrot: number; tomato: number }>(() =>
    loadStoredStarterSeeds()
  );
  const starterSeedsRef = useRef<{ carrot: number; tomato: number }>(starterSeeds);
  starterSeedsRef.current = starterSeeds;

  const [seedInventory, setSeedInventory] = useState<Record<SeedType, number>>(() =>
    loadStoredSeedInventory()
  );
  const seedInventoryRef = useRef<Record<SeedType, number>>(seedInventory);
  seedInventoryRef.current = seedInventory;

  const [kitNoticeBanner, setKitNoticeBanner] = useState<string | null>(null);
  const kitBannerTimerRef = useRef<number | null>(null);

  const [houseBillState, setHouseBillState] = useState<HouseBillState>(() =>
    loadStoredHouseBills()
  );
  const houseBillStateRef = useRef<HouseBillState>(houseBillState);
  houseBillStateRef.current = houseBillState;

  const [mailboxState, setMailboxState] = useState<MailboxState>(() =>
    loadStoredMailbox(petRef.current.name)
  );
  const mailboxStateRef = useRef<MailboxState>(mailboxState);
  mailboxStateRef.current = mailboxState;
  const lastContextualGreetingRef = useRef<{ tag: string; at: number } | null>(null);

  const [cityResidents, setCityResidents] = useState<CityResidentsSaveState>(() =>
    loadStoredCityResidents()
  );
  const cityResidentsRef = useRef<CityResidentsSaveState>(cityResidents);
  cityResidentsRef.current = cityResidents;

  const [careerProgress, setCareerProgress] = useState<CareerProgressState>(() =>
    loadStoredCareerProgress()
  );
  const careerProgressRef = useRef<CareerProgressState>(careerProgress);
  careerProgressRef.current = careerProgress;

  const [petMemoryEngine, setPetMemoryEngine] = useState<PetMemoryEngineState>(() =>
    loadStoredPetMemoryEngine()
  );
  const petMemoryEngineRef = useRef<PetMemoryEngineState>(petMemoryEngine);
  petMemoryEngineRef.current = petMemoryEngine;

  const [cafeteriaAttendants, setCafeteriaAttendants] = useState<
    [CafeteriaAttendantSlot, CafeteriaAttendantSlot, CafeteriaAttendantSlot]
  >(() => buildCafeteriaAttendantsFromResidents(cityResidentsRef.current.residents));
  const cafeteriaAttendantsRef = useRef(cafeteriaAttendants);
  cafeteriaAttendantsRef.current = cafeteriaAttendants;

  const activeCareerTrackRef = useRef<CareerHubId | null>(
    (() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
        return raw && raw in CAREER_TRACK_DEFINITIONS ? (raw as CareerHubId) : null;
      } catch {
        return null;
      }
    })()
  );
  const resolveShiftCareerTrackId = (gigTitle: string): CareerHubId | null => {
    if (activeCareerTrackRef.current) return activeCareerTrackRef.current;
    for (const def of Object.values(CAREER_TRACK_DEFINITIONS)) {
      if (def.shifts.some((s) => s.title === gigTitle)) {
        return def.id;
      }
    }
    return careerProgressRef.current.activeEmployment?.trackId ?? null;
  };
  const [cafeteriaEventOpen, setCafeteriaEventOpen] = useState<boolean>(() =>
    isCafeteriaEventOpen(Date.now())
  );

  const [dailyWishes, setDailyWishes] = useState<DailyWish[]>(() =>
    loadStoredDailyWishes(
      petRef.current,
      furnitureRef.current,
      dirtyDishesRef.current,
      hasGardeningKitRef.current,
      gardenPlotsRef.current,
      houseBillStateRef.current.powerWaterCut
    )
  );
  const dailyWishesRef = useRef<DailyWish[]>(dailyWishes);
  dailyWishesRef.current = dailyWishes;
  const recentCompletedWishKindsRef = useRef<DailyWishKind[]>([]);
  const wishCycleRefillAtRef = useRef<number>(0);

  const [houseTier, setHouseTier] = useState<HouseTier>(() => initialHouseTier);
  const houseTierRef = useRef<HouseTier>(houseTier);
  houseTierRef.current = houseTier;

  const [roomFloors, setRoomFloors] = useState<HouseFloorMap>(() => loadStoredRoomFloors());
  const roomFloorsRef = useRef<HouseFloorMap>(roomFloors);
  roomFloorsRef.current = roomFloors;

  const [furniture, setFurniture] = useState<PlacedFurniture[]>(() => {
    const totalFood = getTotalFridgeItems(fridgeInventoryRef.current);
    const synced = furnitureRef.current.map((item) =>
      isFridgeFurniture(item.type)
        ? { ...item, foodStock: totalFood, maxFoodStock: Math.max(8, totalFood) }
        : item
    );
    furnitureRef.current = synced;
    return synced;
  });
  const [messes, setMesses] = useState<MessSpot[]>(() => loadStoredMesses());
  const messesRef = useRef<MessSpot[]>(messes);
  messesRef.current = messes;
  const hoveredMessIdRef = useRef<string | null>(null);
  const [cleaningMessId, setCleaningMessId] = useState<string | null>(null);
  const [cleaningMessSnapshot, setCleaningMessSnapshot] = useState<MessSpot | null>(null);
  const cleaningMessSnapshotRef = useRef<MessSpot | null>(null);
  cleaningMessSnapshotRef.current = cleaningMessSnapshot;
  const completedMessIdsRef = useRef<Set<string>>(new Set());
  const lastMessSpawnAtRef = useRef<number>(Date.now());
  const lastMessCleanedAtRef = useRef<number>(0);
  const [tvChannelModalId, setTvChannelModalId] = useState<string | null>(null);
  const [adultMode, setAdultMode] = useState<boolean>(() =>
    loadStoredBoolean(STORAGE_KEYS.ADULT_MODE, false)
  );
  const adultModeRef = useRef<boolean>(adultMode);
  adultModeRef.current = adultMode;
  const [aiOfflineMode, setAiOfflineModeState] = useState<boolean>(() => isAiOfflineMode());
  const aiOfflineModeRef = useRef<boolean>(aiOfflineMode);
  aiOfflineModeRef.current = aiOfflineMode;
  const [ringingPhoneCall, setRingingPhoneCall] = useState<ActivePhoneCall | null>(null);
  const ringingPhoneCallRef = useRef<ActivePhoneCall | null>(null);
  ringingPhoneCallRef.current = ringingPhoneCall;
  const [phoneCallModalOpen, setPhoneCallModalOpen] = useState(false);
  const [answeredPhoneCall, setAnsweredPhoneCall] = useState<AnsweredPhoneCallCard | null>(null);
  const [, setIndoorPotTick] = useState(0);
  const [gardenPlots, setGardenPlots] = useState<GardenPlot[]>(gardenPlotsRef.current);
  const [artworks, setArtworks] = useState<ArtworkEntry[]>(() =>
    loadStoredArray<ArtworkEntry>(STORAGE_KEYS.ARTWORKS, [])
  );
  const [discoveries, setDiscoveries] = useState<DiscoveryEntry[]>(() =>
    loadStoredArray<DiscoveryEntry>(STORAGE_KEYS.DISCOVERIES, [])
  );
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() =>
    loadStoredArray<DiaryEntry>(STORAGE_KEYS.DIARY, [])
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadStoredArray<ChatMessage>(STORAGE_KEYS.CHAT, [])
  );

  const [creatorState, setCreatorState] = useState<{ open: boolean; canCancel: boolean }>(() => ({
    open: !hasExistingSave(),
    canCancel: hasExistingSave(),
  }));
  const creatorOpenRef = useRef<boolean>(creatorState.open);
  creatorOpenRef.current = creatorState.open;

  const [hasUnreadGallery, setHasUnreadGallery] = useState(false);
  const [hasUnreadDiary, setHasUnreadDiary] = useState<boolean>(() =>
    loadStoredBoolean(STORAGE_KEYS.UNREAD_DIARY, false)
  );
  const hasUnreadDiaryRef = useRef<boolean>(hasUnreadDiary);
  hasUnreadDiaryRef.current = hasUnreadDiary;
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryTab, setGalleryTab] = useState<'art' | 'discoveries'>('art');

  const [ownedFurnitureInventory, setOwnedFurnitureInventory] =
    useState<OwnedFurnitureInventory>(() => {
      try {
        const raw = localStorage.getItem(STORAGE_KEYS.OWNED_FURNITURE_INVENTORY);
        return raw ? sanitizeOwnedFurnitureInventory(JSON.parse(raw)) : {};
      } catch {
        return {};
      }
    });
  const ownedFurnitureInventoryRef = useRef<OwnedFurnitureInventory>(ownedFurnitureInventory);
  ownedFurnitureInventoryRef.current = ownedFurnitureInventory;

  const [floorVouchers, setFloorVouchers] = useState<FloorVoucherItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.OWNED_FLOOR_VOUCHERS);
      return raw ? sanitizeFloorVouchers(JSON.parse(raw)) : [];
    } catch {
      return [];
    }
  });
  const floorVouchersRef = useRef<FloorVoucherItem[]>(floorVouchers);
  floorVouchersRef.current = floorVouchers;

  const [bookProgress, setBookProgress] = useState<Record<string, BookProgressEntry>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.BOOK_PROGRESS);
      return raw ? sanitizeBookProgress(JSON.parse(raw)) : createInitialBookProgress();
    } catch {
      return createInitialBookProgress();
    }
  });
  const bookProgressRef = useRef<Record<string, BookProgressEntry>>(bookProgress);
  bookProgressRef.current = bookProgress;

  const [achievements, setAchievements] = useState<AchievementUnlockMap>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS);
      return raw ? sanitizeAchievements(JSON.parse(raw)) : {};
    } catch {
      return {};
    }
  });
  const achievementsRef = useRef<AchievementUnlockMap>(achievements);
  achievementsRef.current = achievements;

  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [inventoryInitialCategory, setInventoryInitialCategory] =
    useState<InventoryCategoryKey | null>(null);
  const [bookshelfModalId, setBookshelfModalId] = useState<string | null>(null);
  const bookshelfModalIdRef = useRef<string | null>(null);
  bookshelfModalIdRef.current = bookshelfModalId;
  const [pendingBookIdForModal, setPendingBookIdForModal] = useState<string | null>(null);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [achievementToast, setAchievementToast] = useState<{
    id: string;
    title: string;
    emoji: string;
    rewardCoins: number;
  } | null>(null);
  const achievementToastTimerRef = useRef<number | null>(null);

  const [shopOpen, setShopOpen] = useState(false);
  const [shopVenue, setShopVenue] = useState<StoreVenue>('mercado');
  const [shopInitialTab, setShopInitialTab] = useState<ShopTab>('food');
  const [seedPickerPlotId, setSeedPickerPlotId] = useState<string | null>(null);
  const seedPickerPlotIdRef = useRef<string | null>(null);
  seedPickerPlotIdRef.current = seedPickerPlotId;
  const [fridgeModalId, setFridgeModalId] = useState<string | null>(null);
  const fridgeModalIdRef = useRef<string | null>(null);
  fridgeModalIdRef.current = fridgeModalId;
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [promotionBanner, setPromotionBanner] = useState<{
    level: number;
    title: string;
    payMultiplier: number;
  } | null>(null);
  const promotionBannerTimerRef = useRef<number | null>(null);
  const [careerCelebrationBanner, setCareerCelebrationBanner] =
    useState<CareerCelebrationBannerData | null>(null);
  const [careerDismissalNotice, setCareerDismissalNotice] =
    useState<CareerDismissalNotice | null>(() => careerProgressRef.current.lastDismissalNotice ?? null);
  const [workGateOpen, setWorkGateOpen] = useState(false);
  const workGateOpenRef = useRef(false);
  workGateOpenRef.current = workGateOpen;
  const [workContext, setWorkContext] = useState<CityWorkContext>('all');
  const [activeScene, setActiveScene] = useState<'home' | 'city' | 'park' | 'neighbor_house'>('home');
  const activeSceneRef = useRef<'home' | 'city' | 'park' | 'neighbor_house'>('home');
  activeSceneRef.current = activeScene;
  const sceneViewportRef = useRef<HTMLDivElement | null>(null);
  const outgoingSnapshotRef = useRef<HTMLCanvasElement | null>(null);
  const transitionOverlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneTransitionSeqRef = useRef(0);
  const sceneTransitionTimerRef = useRef<number | null>(null);
  const sceneEnterAnimRef = useRef<Animation | null>(null);
  const sceneExitAnimRef = useRef<Animation | null>(null);
  const [sceneTransition, setSceneTransition] = useState<{
    id: number;
    dir: 'zoom_out' | 'zoom_in';
    hasSnapshot: boolean;
  } | null>(null);

  const switchActiveScene = useCallback(
    (nextScene: 'home' | 'city' | 'park' | 'neighbor_house') => {
      if (nextScene === activeSceneRef.current) return;
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (!reducedMotion && typeof document !== 'undefined') {
        let hasSnapshot = false;
        const srcCanvas = sceneViewportRef.current?.querySelector('canvas');
        if (srcCanvas && srcCanvas.width > 0 && srcCanvas.height > 0) {
          const snap =
            outgoingSnapshotRef.current ?? document.createElement('canvas');
          outgoingSnapshotRef.current = snap;
          if (snap.width !== srcCanvas.width || snap.height !== srcCanvas.height) {
            snap.width = srcCanvas.width;
            snap.height = srcCanvas.height;
          }
          const sctx = snap.getContext('2d');
          if (sctx) {
            sctx.clearRect(0, 0, snap.width, snap.height);
            sctx.drawImage(srcCanvas, 0, 0);
            hasSnapshot = true;
          }
        }
        sceneTransitionSeqRef.current += 1;
        setSceneTransition({
          id: sceneTransitionSeqRef.current,
          dir: nextScene === 'city' ? 'zoom_out' : 'zoom_in',
          hasSnapshot,
        });
      }
      activeSceneRef.current = nextScene;
      setActiveScene(nextScene);
    },
    []
  );

  useLayoutEffect(() => {
    if (!sceneTransition) return;
    if (sceneTransitionTimerRef.current !== null) {
      window.clearTimeout(sceneTransitionTimerRef.current);
      sceneTransitionTimerRef.current = null;
    }
    sceneEnterAnimRef.current?.cancel();
    sceneExitAnimRef.current?.cancel();
    sceneEnterAnimRef.current = null;
    sceneExitAnimRef.current = null;

    const easing = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const viewportEl = sceneViewportRef.current;
    if (viewportEl && typeof viewportEl.animate === 'function') {
      sceneEnterAnimRef.current = viewportEl.animate(
        sceneTransition.dir === 'zoom_out'
          ? [
              { opacity: 0.28, transform: 'scale(1.06)' },
              { opacity: 1, transform: 'scale(1)' },
            ]
          : [
              { opacity: 0.28, transform: 'scale(0.93)' },
              { opacity: 1, transform: 'scale(1)' },
            ],
        { duration: 300, easing }
      );
    }

    const overlayEl = transitionOverlayCanvasRef.current;
    const snap = outgoingSnapshotRef.current;
    if (sceneTransition.hasSnapshot && overlayEl && snap) {
      if (overlayEl.width !== snap.width || overlayEl.height !== snap.height) {
        overlayEl.width = snap.width;
        overlayEl.height = snap.height;
      }
      const octx = overlayEl.getContext('2d');
      if (octx) {
        octx.clearRect(0, 0, overlayEl.width, overlayEl.height);
        octx.drawImage(snap, 0, 0);
      }
      if (typeof overlayEl.animate === 'function') {
        sceneExitAnimRef.current = overlayEl.animate(
          sceneTransition.dir === 'zoom_out'
            ? [
                { opacity: 1, transform: 'scale(1)' },
                { opacity: 0, transform: 'scale(0.91)' },
              ]
            : [
                { opacity: 1, transform: 'scale(1)' },
                { opacity: 0, transform: 'scale(1.07)' },
              ],
          { duration: 280, easing, fill: 'forwards' }
        );
      }
    }

    sceneTransitionTimerRef.current = window.setTimeout(() => {
      sceneTransitionTimerRef.current = null;
      sceneEnterAnimRef.current?.cancel();
      sceneExitAnimRef.current?.cancel();
      sceneEnterAnimRef.current = null;
      sceneExitAnimRef.current = null;
      setSceneTransition(null);
    }, 310);
  }, [sceneTransition?.id]);

  useEffect(() => {
    return () => {
      if (sceneTransitionTimerRef.current !== null) {
        window.clearTimeout(sceneTransitionTimerRef.current);
      }
      sceneEnterAnimRef.current?.cancel();
      sceneExitAnimRef.current?.cancel();
    };
  }, []);

  const openCityScene = useCallback(() => {
    setVisitingHouseId(null);
    setSelectedFurnitureId(null);
    switchActiveScene('city');
  }, [switchActiveScene]);
  const [visitingHouseId, setVisitingHouseId] = useState<string | null>(null);
  const [socialOpen, setSocialOpen] = useState(false);
  const [socialFocusResidentId, setSocialFocusResidentId] = useState<string | null>(null);
  const handleOpenSocialHub = useCallback((focusResidentId: string | null = null) => {
    setSocialFocusResidentId(focusResidentId);
    setSocialOpen(true);
  }, []);
  const [homePartnerModalId, setHomePartnerModalId] = useState<string | null>(null);
  const homePartnerModalIdRef = useRef<string | null>(null);
  homePartnerModalIdRef.current = homePartnerModalId;
  const homePartnerPosRef = useRef<{
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    pauseSec: number;
    walkCycle: number;
    isMoving: boolean;
    lookX: number;
    lookY: number;
  } | null>(null);
  const [trashCycle, setTrashCycle] = useState<TrashCycleState>(() => loadStoredTrashCycleState());
  const trashCycleRef = useRef<TrashCycleState>(trashCycle);
  trashCycleRef.current = trashCycle;
  const [trashPestKind, setTrashPestKind] = useState<TrashPestKind | null>(null);
  const trashPestKindRef = useRef<TrashPestKind | null>(null);
  trashPestKindRef.current = trashPestKind;
  const [phoneHubOpen, setPhoneHubOpen] = useState(false);
  const phoneHubOpenRef = useRef(false);
  phoneHubOpenRef.current = phoneHubOpen;
  const [homeVisitor, setHomeVisitor] = useState<HomeVisitorState | null>(null);
  const homeVisitorRef = useRef<HomeVisitorState | null>(null);
  homeVisitorRef.current = homeVisitor;
  const [homeVisitorModalId, setHomeVisitorModalId] = useState<string | null>(null);
  const homeVisitorModalIdRef = useRef<string | null>(null);
  homeVisitorModalIdRef.current = homeVisitorModalId;
  const homeVisitorPosRef = useRef<{
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    pauseSec: number;
    walkCycle: number;
    isMoving: boolean;
    lookX: number;
    lookY: number;
  } | null>(null);
  const [activeParkOuting, setActiveParkOuting] = useState<ActiveParkOuting | null>(null);
  const activeParkOutingRef = useRef<ActiveParkOuting | null>(null);
  activeParkOutingRef.current = activeParkOuting;
  const [socialMilestoneBanner, setSocialMilestoneBanner] =
    useState<SocialMilestoneBannerData | null>(null);
  const [curtirADoisScene, setCurtirADoisScene] =
    useState<CurtirADoisSceneData | null>(null);
  const [petCityLocation, setPetCityLocation] = useState<CityPlaceId>('home');
  const petCityLocationRef = useRef<CityPlaceId>('home');
  petCityLocationRef.current = petCityLocation;
  const [cityMapPetPos, setCityMapPetPos] = useState<Vec2>(() => ({
    x: CITY_HOUSES[0].doorX,
    y: CITY_HOUSES[0].doorY,
  }));
  const gateSwingUntilRef = useRef<number>(0);
  const returningHomeFromGateRef = useRef<boolean>(false);
  const shopOpenRef = useRef(false);
  shopOpenRef.current = shopOpen;
  const [quickGigOpen, setQuickGigOpen] = useState(false);
  const [wishesOpen, setWishesOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [penaltyOpen, setPenaltyOpen] = useState(false);
  const penaltyOpenRef = useRef(false);
  penaltyOpenRef.current = penaltyOpen;
  const [lakeActionOpen, setLakeActionOpen] = useState(false);
  const lakeActionOpenRef = useRef(false);
  lakeActionOpenRef.current = lakeActionOpen;
  const [fishingOpen, setFishingOpen] = useState(false);
  const fishingOpenRef = useRef(false);
  fishingOpenRef.current = fishingOpen;
  const [activeFishingFish, setActiveFishingFish] = useState<FishSpecies | null>(null);
  const [cookingStoveId, setCookingStoveId] = useState<string | null>(null);
  const cookingStoveIdRef = useRef<string | null>(null);
  cookingStoveIdRef.current = cookingStoveId;
  const [activeCookingSession, setActiveCookingSession] = useState<{
    recipeId: RecipeId;
    stoveId: string;
  } | null>(null);
  const [basketballOpen, setBasketballOpen] = useState(false);
  const basketballOpenRef = useRef(false);
  basketballOpenRef.current = basketballOpen;
  const [flappyOpen, setFlappyOpen] = useState(false);
  const flappyOpenRef = useRef(false);
  flappyOpenRef.current = flappyOpen;
  const [rhythmSession, setRhythmSession] = useState<{
    furnitureId: string;
    family: InstrumentFamily;
    instrumentName: string;
  } | null>(null);
  const rhythmSessionRef = useRef(rhythmSession);
  rhythmSessionRef.current = rhythmSession;
  const [easelModalOpen, setEaselModalOpen] = useState(false);
  const easelModalOpenRef = useRef(false);
  easelModalOpenRef.current = easelModalOpen;
  const [collabOpen, setCollabOpen] = useState(false);
  const collabOpenRef = useRef(false);
  collabOpenRef.current = collabOpen;
  const [collabSubmitting, setCollabSubmitting] = useState(false);
  const [collabError, setCollabError] = useState<string | null>(null);
  const [debugModalOpen, setDebugModalOpen] = useState(false);
  const { isGuarded: isSeedPickerGuarded } = useMenuOpenGuard(
    Boolean(seedPickerPlotId),
    750,
    seedPickerPlotId
  );
  const { isGuarded: isDebugModalGuarded } = useMenuOpenGuard(debugModalOpen, 750);
  const [actionQueue, setActionQueue] = useState<QueuedActionItem[]>([]);
  const actionQueueRef = useRef<QueuedActionItem[]>([]);
  actionQueueRef.current = actionQueue;
  const activeSinkActionRef = useRef<'hands' | 'dishes' | null>(null);
  const activeGardenActionRef = useRef<{
    mode: 'water' | 'plant_seed' | 'water_pot';
    seedType?: SeedType;
  } | null>(null);
  const [plantCareTargetLabel, setPlantCareTargetLabel] = useState<string | null>(null);
  const plantCareTargetLabelRef = useRef<string | null>(null);
  plantCareTargetLabelRef.current = plantCareTargetLabel;
  const [dishwashingOpen, setDishwashingOpen] = useState(false);
  const dishwashingOpenRef = useRef(false);
  dishwashingOpenRef.current = dishwashingOpen;
  const dishwashingMinigameCooldownEndRef = useRef<number>(0);
  const sinkPostCleanGraceUntilRef = useRef<number>(0);
  const dishwashingMinigameRewardedRef = useRef<boolean>(false);
  const [billMinigameOpen, setBillMinigameOpen] = useState(false);
  const billMinigameOpenRef = useRef(false);
  billMinigameOpenRef.current = billMinigameOpen;
  const pendingFishingFishRef = useRef<FishSpecies | null>(null);
  const pendingSinkIdRef = useRef<string | null>(null);
  const completeLakeSwimRewardsRef = useRef<() => void>(() => {});
  const finishWatchingTvRef = useRef<
    (furnitureId: string | null, channel: TvChannelId, pet: PetState) => void
  >(() => {});
  const cleaningMessIdRef = useRef<string | null>(null);
  cleaningMessIdRef.current = cleaningMessId;
  const [cleaningFurnitureId, setCleaningFurnitureId] = useState<string | null>(null);
  const cleaningFurnitureIdRef = useRef<string | null>(null);
  cleaningFurnitureIdRef.current = cleaningFurnitureId;
  const [bathroomMenuId, setBathroomMenuId] = useState<string | null>(null);
  const bathroomMenuIdRef = useRef<string | null>(null);
  bathroomMenuIdRef.current = bathroomMenuId;
  const tvChannelModalIdRef = useRef<string | null>(null);
  tvChannelModalIdRef.current = tvChannelModalId;
  const handleQueuedItemArrivedRef = useRef<(actionId: string) => void>(() => {});
  const advanceActionQueueRef = useRef<() => void>(() => {});
  const completeTrashDisposalRef = useRef<(clearedPests: boolean) => void>(() => {});
  const enqueueActionRef = useRef<
    (spec: Omit<QueuedActionItem, 'id' | 'phase' | 'createdAt'>) => boolean
  >(() => false);
  const finishSinkActionRef = useRef<(furnitureId: string | null) => void>(() => {});
  const finishGardeningActionRef = useRef<
    (targetPlotId: string | null, targetFurnitureId: string | null) => void
  >(() => {});
  const [hudBubble, setHudBubble] = useState<{
    text: string;
    kind: 'speech' | 'thought';
    visible: boolean;
  } | null>(null);
  const [screenApproach, setScreenApproach] = useState<ActiveScreenApproach | null>(null);
  const screenApproachRef = useRef<ActiveScreenApproach | null>(null);
  screenApproachRef.current = screenApproach;

  const [chatOpen, setChatOpen] = useState(false);
  const chatOpenRef = useRef(false);
  chatOpenRef.current = chatOpen;
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatActiveRef = useRef(false);
  chatActiveRef.current = chatOpen || chatSending;

  const [diaryModal, setDiaryModal] = useState<{
    open: boolean;
    furnitureId: string | null;
    phase: DiaryViewPhase;
  }>({ open: false, furnitureId: null, phase: 'choice' });
  const [diarySneakInfo, setDiarySneakInfo] = useState<DiarySneakInfo | null>(null);
  const diarySneakInfoRef = useRef<DiarySneakInfo | null>(null);
  diarySneakInfoRef.current = diarySneakInfo;
  const diarySneakOpenedAtRef = useRef<number>(0);
  const lastDiarySleepTickAtRef = useRef<number>(0);
  const lastDiarySneakClosedAtRef = useRef<number>(0);
  const lastDiarySleepElapsedRef = useRef<number>(0);
  const diarySleepDisturbanceBonusRef = useRef<number>(0);
  const diaryCaughtCooldownUntilRef = useRef<number>(0);
  const [diaryLockpickOpen, setDiaryLockpickOpen] = useState(false);
  const diaryLockpickOpenRef = useRef(false);
  diaryLockpickOpenRef.current = diaryLockpickOpen;
  const [diaryLockpickLastFailed, setDiaryLockpickLastFailed] = useState(false);
  const [diaryCaughtLoss, setDiaryCaughtLoss] = useState(15);
  const [diaryCaughtApproaching, setDiaryCaughtApproaching] = useState(false);

  // First-access tutorial pop-ups & persistent "Não exibir mais" preferences
  const [dismissedTutorials, setDismissedTutorials] = useState<TutorialTopicId[]>(() =>
    loadDismissedTutorials()
  );
  const dismissedTutorialsRef = useRef<TutorialTopicId[]>(dismissedTutorials);
  dismissedTutorialsRef.current = dismissedTutorials;
  const [activeTutorialTopicId, setActiveTutorialTopicId] = useState<TutorialTopicId | null>(null);
  const activeTutorialTopicIdRef = useRef<TutorialTopicId | null>(null);
  activeTutorialTopicIdRef.current = activeTutorialTopicId;
  const sessionShownTutorialsRef = useRef<Set<TutorialTopicId>>(new Set());

  const maybeTriggerTutorial = useCallback((topicId: TutorialTopicId) => {
    if (dismissedTutorialsRef.current.includes(topicId)) return;
    if (sessionShownTutorialsRef.current.has(topicId)) return;
    if (activeTutorialTopicIdRef.current) return;
    sessionShownTutorialsRef.current.add(topicId);
    activeTutorialTopicIdRef.current = topicId;
    setActiveTutorialTopicId(topicId);
  }, []);

  const handleContinueTutorial = useCallback((dontShowAgain: boolean) => {
    const currentId = activeTutorialTopicIdRef.current;
    activeTutorialTopicIdRef.current = null;
    setActiveTutorialTopicId(null);
    if (currentId === 'diary') {
      const now = Date.now();
      diarySneakOpenedAtRef.current = now;
      lastDiarySleepTickAtRef.current = now;
    }
    if (dontShowAgain && currentId) {
      setDismissedTutorials((prev) => {
        const next = dismissTutorialTopic(prev, currentId);
        dismissedTutorialsRef.current = next;
        return next;
      });
    }
  }, []);

  const handleResetTutorials = useCallback(() => {
    const next = resetDismissedTutorials();
    dismissedTutorialsRef.current = next;
    setDismissedTutorials(next);
    sessionShownTutorialsRef.current.clear();
  }, []);
  const [repairModal, setRepairModal] = useState<{
    open: boolean;
    furnitureId: string | null;
    initialMode: 'choice' | 'minigame';
  }>({ open: false, furnitureId: null, initialMode: 'choice' });
  const repairModalRef = useRef(repairModal);
  repairModalRef.current = repairModal;
  const openRepairModalImmediateRef = useRef<
    (furnitureId: string, mode?: 'choice' | 'minigame') => void
  >(() => {});
  const activeBallIdRef = useRef<string | null>(null);
  const activeBasketballHoopIdRef = useRef<string | null>(null);
  const activeFishingRodIdRef = useRef<string | null>(null);
  const activeEaselIdRef = useRef<string | null>(null);

  const [placingType, setPlacingType] = useState<FurnitureType | null>(null);
  const [movingFurnitureId, setMovingFurnitureId] = useState<string | null>(null);
  const [editDraftPos, setEditDraftPos] = useState<Vec2 | null>(null);
  const [editRotation, setEditRotation] = useState<0 | 90 | 180 | 270>(0);
  const editRotationRef = useRef<0 | 90 | 180 | 270>(0);
  editRotationRef.current = editRotation;
  const [activeSeedToPlant, setActiveSeedToPlant] = useState<SeedType | null>(null);
  const [selectedFurnitureId, setSelectedFurnitureId] = useState<string | null>(null);
  const [buildMode, setBuildMode] = useState(false);
  const buildModeRef = useRef(false);
  buildModeRef.current = buildMode;

  const [cameraFollowsPet, setCameraFollowsPet] = useState(true);
  const [cameraZoomState, setCameraZoomState] = useState(1);
  const [cameraRotationDegState, setCameraRotationDegState] = useState<CameraRotationDeg>(0);
  const cameraRotationDegRef = useRef<CameraRotationDeg>(0);
  const [timeScale, setTimeScale] = useState<SimTimeScale>(1);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(timeOfDayRef.current);
  const [weather, setWeather] = useState<WeatherType>(weatherRef.current);
  const [clockText, setClockText] = useState<string>(() => formatClockText(new Date()));
  const [petRadialMenu, setPetRadialMenu] = useState<{
    open: boolean;
    screenX: number;
    screenY: number;
    openedAtTimestamp: number;
  }>({ open: false, screenX: 0, screenY: 0, openedAtTimestamp: 0 });
  const petRadialMenuRef = useRef(petRadialMenu);
  petRadialMenuRef.current = petRadialMenu;
  const [volumeLevel, setVolumeLevel] = useState<SoundVolumeLevel>(() => soundFx.getVolumeLevel());
  const [isMuted, setIsMuted] = useState(() => soundFx.isMuted());
  const [rainSoundEnabled, setRainSoundEnabled] = useState<boolean>(() =>
    soundFx.isRainSoundEnabled()
  );
  const [apiErrorBanner, setApiErrorBanner] = useState<string | null>(null);
  const [socialBattery, setSocialBattery] = useState<SocialBatteryState>(() =>
    readSocialBattery()
  );
  const [offlineNotice, setOfflineNotice] = useState<{
    hoursAway: number;
    affinityLoss: number;
    petName: string;
    summary: string;
  } | null>(null);

  const showSafeApiBanner = useCallback((msg: string | null) => {
    setApiErrorBanner(msg || null);
  }, []);

  const triggerHudBubble = useCallback(
    (text: string | null | undefined, kind: 'speech' | 'thought' = 'speech') => {
      const clean = typeof text === 'string' ? text.trim() : '';
      if (!isValidHudBubbleText(clean)) return;
      if (hudBubbleTimersRef.current.fade !== undefined) {
        window.clearTimeout(hudBubbleTimersRef.current.fade);
      }
      if (hudBubbleTimersRef.current.clear !== undefined) {
        window.clearTimeout(hudBubbleTimersRef.current.clear);
      }
      const fadeMs =
        clean.length > 50
          ? Math.min(8200, 6200 + Math.round((clean.length - 50) * 40))
          : 5400;
      setHudBubble({ text: clean, kind, visible: true });
      hudBubbleTimersRef.current.fade = window.setTimeout(() => {
        setHudBubble((prev) => (prev ? { ...prev, visible: false } : null));
      }, fadeMs);
      hudBubbleTimersRef.current.clear = window.setTimeout(() => {
        setHudBubble(null);
      }, fadeMs + 450);
    },
    []
  );

  const dismissScreenApproach = useCallback(() => {
    if (screenApproachTimersRef.current.knock !== undefined) {
      window.clearTimeout(screenApproachTimersRef.current.knock);
      screenApproachTimersRef.current.knock = undefined;
    }
    if (screenApproachTimersRef.current.voice !== undefined) {
      window.clearTimeout(screenApproachTimersRef.current.voice);
      screenApproachTimersRef.current.voice = undefined;
    }
    if (screenApproachTimersRef.current.autoClose !== undefined) {
      window.clearTimeout(screenApproachTimersRef.current.autoClose);
      screenApproachTimersRef.current.autoClose = undefined;
    }
    tokTokActiveRef.current = false;
    setScreenApproach(null);
  }, []);

  useEffect(() => {
    return () => {
      if (hudBubbleTimersRef.current.fade !== undefined) {
        window.clearTimeout(hudBubbleTimersRef.current.fade);
      }
      if (hudBubbleTimersRef.current.clear !== undefined) {
        window.clearTimeout(hudBubbleTimersRef.current.clear);
      }
      if (screenApproachTimersRef.current.knock !== undefined) {
        window.clearTimeout(screenApproachTimersRef.current.knock);
      }
      if (screenApproachTimersRef.current.voice !== undefined) {
        window.clearTimeout(screenApproachTimersRef.current.voice);
      }
      if (screenApproachTimersRef.current.autoClose !== undefined) {
        window.clearTimeout(screenApproachTimersRef.current.autoClose);
      }
    };
  }, []);

  // Track general player activity (mouse/touch/keyboard) to separate ~3-min total AFK from direct pet contact
  useEffect(() => {
    let lastMoveTrackAt = 0;
    let lastX = -1;
    let lastY = -1;
    const markActivity = () => {
      lastAnyPlayerActivityAtRef.current = Date.now();
    };
    const handlePointerMove = (e: PointerEvent) => {
      const now = Date.now();
      if (now - lastMoveTrackAt < 800) return;
      if (lastX >= 0 && Math.hypot(e.clientX - lastX, e.clientY - lastY) < 4) return;
      lastX = e.clientX;
      lastY = e.clientY;
      lastMoveTrackAt = now;
      lastAnyPlayerActivityAtRef.current = now;
    };
    window.addEventListener('pointerdown', markActivity, { passive: true, capture: true });
    window.addEventListener('keydown', markActivity, { passive: true, capture: true });
    window.addEventListener('wheel', markActivity, { passive: true, capture: true });
    window.addEventListener('touchstart', markActivity, { passive: true, capture: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true, capture: true });
    return () => {
      window.removeEventListener('pointerdown', markActivity, { capture: true });
      window.removeEventListener('keydown', markActivity, { capture: true });
      window.removeEventListener('wheel', markActivity, { capture: true });
      window.removeEventListener('touchstart', markActivity, { capture: true });
      window.removeEventListener('pointermove', handlePointerMove, { capture: true });
    };
  }, []);

  useEffect(() => {
    const syncBattery = () => {
      const nowMs = Date.now();
      setSocialBattery(readSocialBattery(nowMs));
      setQuickGigCharges(readQuickGigCharges(nowMs));
      setQuickGigHourlyCap(readQuickGigHourlyCap(nowMs));
    };
    syncBattery();
    const timer = window.setInterval(syncBattery, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleConsumeSocialBattery = useCallback((cost: number): boolean => {
    const next = consumeSocialBattery(cost);
    setSocialBattery({
      energy: next.energy,
      lastRechargeAt: next.lastRechargeAt,
      nextRechargeMs: next.nextRechargeMs,
    });
    return next.ok;
  }, []);

  const artworksRef = useRef<ArtworkEntry[]>(artworks);
  artworksRef.current = artworks;
  const discoveriesRef = useRef<DiscoveryEntry[]>(discoveries);
  discoveriesRef.current = discoveries;
  const diaryEntriesRef = useRef<DiaryEntry[]>(diaryEntries);
  diaryEntriesRef.current = diaryEntries;
  const diaryModalRef = useRef(diaryModal);
  diaryModalRef.current = diaryModal;

  placingTypeRef.current = placingType;
  movingFurnitureIdRef.current = movingFurnitureId;
  editDraftPosRef.current = editDraftPos;
  activeSeedRef.current = activeSeedToPlant;
  selectedFurnitureIdRef.current = selectedFurnitureId;
  timeScaleRef.current = timeScale;

  // LocalStorage persistence effects
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FURNITURE, JSON.stringify(furniture));
    } catch {
      // Ignore quota errors
    }
  }, [furniture]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MESSES, JSON.stringify(messes));
    } catch {
      // Ignore quota errors
    }
  }, [messes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ADULT_MODE, JSON.stringify(adultMode));
    } catch {
      // Ignore quota errors
    }
  }, [adultMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GARDEN, JSON.stringify(gardenPlots));
    } catch {
      // Ignore quota errors
    }
  }, [gardenPlots]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.COINS, JSON.stringify(coins));
    } catch {
      // Ignore quota errors
    }
  }, [coins]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DIRTY_DISHES, JSON.stringify(dirtyDishes));
    } catch {
      // Ignore quota errors
    }
  }, [dirtyDishes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ARTWORKS, JSON.stringify(artworks));
    } catch {
      // Ignore quota errors
    }
  }, [artworks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DISCOVERIES, JSON.stringify(discoveries));
    } catch {
      // Ignore quota errors
    }
  }, [discoveries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DIARY, JSON.stringify(diaryEntries));
    } catch {
      // Ignore quota errors
    }
  }, [diaryEntries]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CHAT, JSON.stringify(chatMessages.slice(-40)));
    } catch {
      // Ignore quota errors
    }
  }, [chatMessages]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.UNLOCKED_ACCESSORIES, JSON.stringify(unlockedAccessories));
    } catch {
      // Ignore quota errors
    }
  }, [unlockedAccessories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FRIDGE_INVENTORY, JSON.stringify(fridgeInventory));
    } catch {
      // Ignore quota errors
    }
  }, [fridgeInventory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PANTRY_INGREDIENTS, JSON.stringify(pantry));
    } catch {
      // Ignore quota errors
    }
  }, [pantry]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.KNOWN_RECIPES, JSON.stringify(knownRecipes));
    } catch {
      // Ignore quota errors
    }
  }, [knownRecipes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HAS_GARDENING_KIT, JSON.stringify(hasGardeningKit));
    } catch {
      // Ignore quota errors
    }
  }, [hasGardeningKit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HAS_FISHING_KIT, JSON.stringify(hasFishingKit));
    } catch {
      // Ignore quota errors
    }
  }, [hasFishingKit]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HAS_TOOLKIT, JSON.stringify(hasToolkit));
    } catch {
      // Ignore quota errors
    }
  }, [hasToolkit]);

  useEffect(() => {
    persistCareerProgress(careerProgress);
  }, [careerProgress]);

  const runCareerDailyCycleCheck = useCallback(
    (nowMs: number = Date.now()) => {
      const evaluated = evaluateCareerDailyCycle(careerProgressRef.current, nowMs);
      if (evaluated.changed) {
        careerProgressRef.current = evaluated.state;
        setCareerProgress(evaluated.state);
      }
      if (evaluated.firedNotice) {
        const notice = evaluated.firedNotice;
        setCareerDismissalNotice(notice);
        soundFx.playStartle();
        const pet = petRef.current;
        pet.bubbleText = `Fui demitido(a) de ${notice.trackLabel} por ${notice.absencesCount} faltas em 7 dias...`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.5;
        lastSpokenBubbleRef.current = pet.bubbleText;
        pushPetMemory(
          pet,
          `Demissão por ${notice.absencesCount} faltas em 7 dias em ${notice.trackLabel} (Nv.${notice.previousLevel} → Nv.${notice.newLevel}).`
        );
        recordPetMemoryFact({
          category: 'career',
          text: `Demissão por faltas em ${notice.trackLabel}: recuou para Nível ${notice.newLevel} (${notice.newXp} XP).`,
          tags: [notice.trackId, 'demissao'],
        });
      }
    },
    []
  );

  useEffect(() => {
    runCareerDailyCycleCheck(Date.now());
    const id = window.setInterval(() => runCareerDailyCycleCheck(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [runCareerDailyCycleCheck]);

  useEffect(() => {
    if (workGateOpen || activeScene === 'city') {
      runCareerDailyCycleCheck(Date.now());
    }
  }, [workGateOpen, activeScene, runCareerDailyCycleCheck]);

  useEffect(() => {
    persistPetMemoryEngine(petMemoryEngine);
  }, [petMemoryEngine]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.CAFETERIA_ATTENDANTS,
        JSON.stringify(cafeteriaAttendants)
      );
    } catch {
      // Ignore quota errors
    }
  }, [cafeteriaAttendants]);

  const recordPetMemoryFact = useCallback(
    (input: Parameters<typeof recordStructuredPetMemoryFact>[1]) => {
      setPetMemoryEngine((prev) => {
        const next = recordStructuredPetMemoryFact(prev, input);
        petMemoryEngineRef.current = next;
        return next;
      });
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.STARTER_SEEDS, JSON.stringify(starterSeeds));
    } catch {
      // Ignore quota errors
    }
  }, [starterSeeds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SEED_INVENTORY, JSON.stringify(seedInventory));
    } catch {
      // Ignore quota errors
    }
  }, [seedInventory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HOUSE_BILLS, JSON.stringify(houseBillState));
    } catch {
      // Ignore quota errors
    }
  }, [houseBillState]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MAILBOX, JSON.stringify(mailboxState));
    } catch {
      // Ignore quota errors
    }
  }, [mailboxState]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CITY_RESIDENTS, JSON.stringify(cityResidents));
    } catch {
      // Ignore quota errors
    }
    const synced = buildCafeteriaAttendantsFromResidents(cityResidents.residents);
    setCafeteriaAttendants((prev) => {
      const changed = synced.some(
        (slot, idx) =>
          slot.residentId !== prev[idx]?.residentId ||
          slot.residentName !== prev[idx]?.residentName ||
          slot.shiftLabel !== prev[idx]?.shiftLabel ||
          slot.reservedForPhase2B !== prev[idx]?.reservedForPhase2B
      );
      if (!changed) return prev;
      cafeteriaAttendantsRef.current = synced;
      return synced;
    });
  }, [cityResidents]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.DAILY_WISHES, JSON.stringify(dailyWishes));
    } catch {
      // Ignore quota errors
    }
  }, [dailyWishes]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HOUSE_TIER, JSON.stringify(houseTier));
    } catch {
      // Ignore quota errors
    }
  }, [houseTier]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ROOM_FLOORS, JSON.stringify(roomFloors));
    } catch {
      // Ignore quota errors
    }
  }, [roomFloors]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.OWNED_FURNITURE_INVENTORY,
        JSON.stringify(ownedFurnitureInventory)
      );
    } catch {
      // Ignore quota errors
    }
  }, [ownedFurnitureInventory]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.OWNED_FLOOR_VOUCHERS, JSON.stringify(floorVouchers));
    } catch {
      // Ignore quota errors
    }
  }, [floorVouchers]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.BOOK_PROGRESS, JSON.stringify(bookProgress));
    } catch {
      // Ignore quota errors
    }
  }, [bookProgress]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(achievements));
    } catch {
      // Ignore quota errors
    }
  }, [achievements]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.UNREAD_DIARY, JSON.stringify(hasUnreadDiary));
    } catch {
      // Ignore quota errors
    }
  }, [hasUnreadDiary]);

  // Unlock Web Audio API on first gesture and pause inactivity affinity decay while player is active
  useEffect(() => {
    const markPlayerActive = () => {
      soundFx.unlock();
      petRef.current.secondsWithoutAttention = 0;
    };
    window.addEventListener('pointerdown', markPlayerActive, { passive: true });
    window.addEventListener('keydown', markPlayerActive, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', markPlayerActive);
      window.removeEventListener('keydown', markPlayerActive);
    };
  }, []);

  const addFloatingNotice = useCallback((x: number, y: number, text: string, color = '#047857') => {
    noticesRef.current.push({
      id: `${Date.now()}-${Math.random()}`,
      x,
      y,
      text,
      color,
      timer: 1.5,
      maxTimer: 1.5,
    });
  }, []);

  const incrementDirtyDishes = useCallback((delta = 1) => {
    if (delta > 0 && Date.now() < sinkPostCleanGraceUntilRef.current) {
      return;
    }
    setDirtyDishes((prev) => {
      const next = Math.max(0, prev + delta);
      dirtyDishesRef.current = next;
      return next;
    });
  }, []);

  const clearDirtyDishesImmediately = useCallback(() => {
    dirtyDishesRef.current = 0;
    setDirtyDishes(0);
    sinkPostCleanGraceUntilRef.current = Date.now() + 8_000;
    try {
      localStorage.setItem(STORAGE_KEYS.DIRTY_DISHES, '0');
    } catch {
      // Ignore quota errors
    }
    if (actionQueueRef.current.some((q, idx) => idx > 0 && q.kind === 'wash_dishes')) {
      const filtered = actionQueueRef.current.filter(
        (q, idx) => idx === 0 || q.kind !== 'wash_dishes'
      );
      actionQueueRef.current = filtered;
      setActionQueue(filtered);
    }
  }, []);

  const spawnParticleBurst = useCallback(
    (x: number, y: number, kind: ParticleKind = 'heart', count = 3) => {
      for (let i = 0; i < count; i++) {
        let vx = (Math.random() - 0.5) * 24;
        let vy = -(24 + Math.random() * 22);
        let size = 7 + Math.random() * 4;
        let maxTimer = 1.15;

        if (kind === 'star') {
          vx = (Math.random() - 0.5) * 68;
          vy = -(30 + Math.random() * 30);
          size = 6.5 + Math.random() * 4;
          maxTimer = 1.1;
        } else if (kind === 'water') {
          vx = (Math.random() - 0.5) * 84;
          vy = -(45 + Math.random() * 42);
          size = 4.5 + Math.random() * 3;
          maxTimer = 0.72;
        } else if (kind === 'dust') {
          vx = (Math.random() - 0.5) * 30;
          vy = -(8 + Math.random() * 12);
          size = 4.5 + Math.random() * 3;
          maxTimer = 0.52;
        }

        heartsRef.current.push({
          id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          x: x + (Math.random() - 0.5) * (kind === 'dust' ? 12 : 26),
          y: y + (Math.random() - 0.5) * (kind === 'dust' ? 6 : 14),
          vx,
          vy,
          size,
          timer: maxTimer,
          maxTimer,
          kind,
        });
      }
    },
    []
  );

  const spawnHeartBurst = useCallback(
    (x: number, y: number, count = 3) => {
      spawnParticleBurst(x, y, 'heart', count);
    },
    [spawnParticleBurst]
  );

  const persistPetSnapshot = useCallback((p: PetState) => {
    const now = Date.now();
    try {
      localStorage.setItem(
        STORAGE_KEYS.PET,
        JSON.stringify({
          name: p.name,
          gender: p.gender,
          age: p.age ?? 2,
          initialTemperament: p.initialTemperament,
          creatorTraits: p.creatorTraits ?? [],
          petArchetype: p.petArchetype,
          petTypeLabel: p.petTypeLabel,
          appearance: p.appearance,
          x: p.x,
          y: p.y,
          hunger: p.hunger,
          energy: p.energy,
          mentalEnergy: p.mentalEnergy,
          hygiene: p.hygiene,
          health: p.health,
          inspiration: p.inspiration,
          boredom: p.boredom,
          affinity: p.affinity,
          socialNeed: p.socialNeed ?? 78,
          bathroomUrgency: p.bathroomUrgency ?? 12,
          workCount: p.workCount,
          neglectCount: p.neglectCount,
          state: p.state === 'WORKING' || p.state === 'SLEEPING' ? p.state : 'WANDERING',
          activeWorkReward: p.activeWorkReward,
          activeWorkLabel: p.activeWorkLabel,
          workStartTime: p.workStartTime,
          workDurationMs: p.workDurationMs,
          workEndTime: p.workEndTime,
          sleepEndTime: p.sleepEndTime,
          sleepMode: p.sleepMode,
          sleepTargetEnergy: p.sleepTargetEnergy,
          targetFurnitureId: p.targetFurnitureId,
          grumpyTimer: p.grumpyTimer,
          embarrassedTimer: p.embarrassedTimer ?? 0,
          secondsWithoutAttention: p.secondsWithoutAttention,
          traits: p.traits,
          personalityCounters: sanitizePersonalityCounters(p.personalityCounters),
          longTermMemory: p.longTermMemory,
          recentEvents: p.recentEvents,
          shortTermMemories: sanitizeShortTermMemories(p.shortTermMemories),
          lastActiveAt: now,
          careerXp: p.careerXp ?? 0,
          careerLevel: p.careerLevel ?? 1,
          happinessPoints: p.happinessPoints ?? 0,
          lifetimeHappinessPoints: p.lifetimeHappinessPoints ?? 0,
          boostProgressionOrder:
            p.boostProgressionOrder ?? buildPetBoostProgressionOrder(p),
          unlockedHappinessRewards: p.unlockedHappinessRewards ?? [],
          activeWorkXp: p.activeWorkXp,
          skills: sanitizePetSkills(p.skills),
        })
      );
      if (localStorage.getItem(STORAGE_KEYS.INITIALIZED)) {
        localStorage.setItem(STORAGE_KEYS.LAST_SEEN, String(now));
      }
    } catch {
      // Ignore quota issues
    }
  }, []);

  const syncFridgeFoodStock = useCallback((nextInv: FridgeInventory) => {
    const total = getTotalFridgeItems(nextInv);
    const updated = furnitureRef.current.map((item) =>
      isFridgeFurniture(item.type)
        ? { ...item, foodStock: total, maxFoodStock: Math.max(8, total) }
        : item
    );
    furnitureRef.current = updated;
    setFurniture(updated);
  }, []);

  const applyTraitGain = useCallback((pet: PetState, key: TraitKey, baseDelta: number): number => {
    const mult = hasHappinessBoost(pet, 'mente_afiada_estante') ? 1.3 : 1;
    const actual = Number((baseDelta * mult).toFixed(2));
    pet.traits[key] = Math.min(100, pet.traits[key] + actual);
    return actual;
  }, []);

  const incrementPersonalityCounter = useCallback(
    (pet: PetState, key: keyof PetPersonalityCounters, amount = 1) => {
      const counters = sanitizePersonalityCounters(pet.personalityCounters);
      counters[key] = Math.max(0, (counters[key] ?? 0) + Math.max(1, Math.round(amount)));
      pet.personalityCounters = counters;
    },
    []
  );

  const applyAffinityGain = useCallback(
    (pet: PetState, baseDelta: number, isPetOrPraise = false): number => {
      const scaled = computeScaledAffinityGain(pet, baseDelta, isPetOrPraise);
      if (scaled <= 0) return 0;
      const prev = pet.affinity;
      pet.affinity = Number(Math.min(100, pet.affinity + scaled).toFixed(2));
      return Number(Math.max(0, pet.affinity - prev).toFixed(2));
    },
    []
  );

  const appendChatMessageUnique = useCallback((msg: ChatMessage) => {
    setChatMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.text.trim().toLowerCase() === msg.text.trim().toLowerCase()) {
        return prev;
      }
      return [...prev, msg];
    });
  }, []);

  const unlockAchievement = useCallback(
    (achievementId: string) => {
      if (achievementsRef.current[achievementId]) return false;
      const def = ACHIEVEMENT_CATALOG.find((a) => a.id === achievementId);
      if (!def) return false;
      const unlockedAt = Date.now();
      const nextMap: AchievementUnlockMap = {
        ...achievementsRef.current,
        [achievementId]: unlockedAt,
      };
      achievementsRef.current = nextMap;
      setAchievements(nextMap);

      if (def.rewardCoins > 0) {
        setCoins((c) => {
          const next = c + def.rewardCoins;
          coinsRef.current = next;
          return next;
        });
      }
      if (def.rewardHappiness > 0) {
        const pet = petRef.current;
        pet.happinessPoints = (pet.happinessPoints ?? 0) + def.rewardHappiness;
        pet.lifetimeHappinessPoints = (pet.lifetimeHappinessPoints ?? 0) + def.rewardHappiness;
        pet.unlockedHappinessRewards = getActiveHappinessRewards(
          pet.happinessPoints,
          pet.boostProgressionOrder
        );
        setHudStats((prev) => ({
          ...prev,
          happinessPoints: pet.happinessPoints ?? 0,
          boostProgressionOrder:
            pet.boostProgressionOrder ?? buildPetBoostProgressionOrder(pet),
          unlockedHappinessRewards: [...(pet.unlockedHappinessRewards ?? [])],
        }));
      }

      soundFx.playAchievementUnlock();
      setAchievementToast({
        id: def.id,
        title: def.title,
        emoji: def.emoji,
        rewardCoins: def.rewardCoins,
      });
      if (achievementToastTimerRef.current !== null) {
        window.clearTimeout(achievementToastTimerRef.current);
      }
      achievementToastTimerRef.current = window.setTimeout(() => {
        setAchievementToast(null);
        achievementToastTimerRef.current = null;
      }, 5200);
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 44,
        def.rewardCoins > 0
          ? `🏆 ${def.emoji} ${def.title}! (+${def.rewardCoins}🪙)`
          : `🏆 ${def.emoji} ${def.title}! (+${def.rewardHappiness} Felicidade)`,
        '#D97706'
      );
      return true;
    },
    [addFloatingNotice]
  );

  const awardSkillXp = useCallback(
    (skillKey: SkillKey, amount: number, noticePos?: { x: number; y: number }) => {
      if (amount <= 0) return null;
      const pet = petRef.current;
      const currentSkills = sanitizePetSkills(pet.skills);
      const res = addSkillXp(currentSkills, skillKey, amount);
      pet.skills = res.nextSkills;
      const meta = SKILL_META.find((m) => m.key === skillKey) ?? SKILL_META[0];
      const fxX = noticePos?.x ?? pet.x;
      const fxY = (noticePos?.y ?? pet.y) - 42;
      if (res.leveledUp) {
        soundFx.playSkillLevelUp();
        spawnParticleBurst(pet.x, pet.y - 18, 'star', 8);
        addFloatingNotice(
          fxX,
          fxY,
          `${meta.emoji} ${meta.label} Nv. ${res.newLevel}!`,
          '#D97706'
        );
        pushPetMemory(pet, `Alcancei Nível ${res.newLevel} em ${meta.label}!`);
      } else {
        addFloatingNotice(fxX, fxY, `+${amount} XP ${meta.emoji} ${meta.label}`, '#0369A1');
      }
      if (skillKey === 'musica') {
        if (res.newLevel >= 3) unlockAchievement('ach_music_clean');
        if (res.newLevel >= 6) unlockAchievement('ach_music_virtuoso');
      }
      setHudStats((prev) => ({
        ...prev,
        skills: sanitizePetSkills(pet.skills),
      }));
      persistPetSnapshot(pet);
      return res;
    },
    [addFloatingNotice, persistPetSnapshot, spawnParticleBurst, unlockAchievement]
  );

  const refreshDailyWishes = useCallback(
    (
      existing?: DailyWish[],
      targetCount = 3,
      excludedKinds: DailyWishKind[] = recentCompletedWishKindsRef.current
    ) => {
      const pet = petRef.current;
      const furn = furnitureRef.current;
      const next = generateDailyWishes(
        pet,
        buildWishContext(
          furn,
          dirtyDishesRef.current,
          hasGardeningKitRef.current,
          gardenPlotsRef.current,
          indoorPotCooldownRef.current,
          houseBillStateRef.current.powerWaterCut
        ),
        existing ?? dailyWishesRef.current,
        Date.now(),
        targetCount,
        excludedKinds
      );
      dailyWishesRef.current = next;
      setDailyWishes(next);
    },
    []
  );

  const syncHappinessAndBoosts = useCallback(
    (nowMs: number = Date.now(), notifyOnDeactivate = false) => {
      const pet = petRef.current;
      const prevRewards = pet.unlockedHappinessRewards ?? [];
      const res = applyRealTimeHappinessDecay(pet.happinessPoints ?? 0, nowMs);
      pet.happinessPoints = res.nextPoints;
      const nextRewards = getActiveHappinessRewards(
        res.nextPoints,
        pet.boostProgressionOrder
      );
      pet.unlockedHappinessRewards = nextRewards;
      if (notifyOnDeactivate) {
        const track = getPetBoostTrack(pet, res.nextPoints, nextRewards);
        for (const prevId of prevRewards) {
          if (!nextRewards.includes(prevId)) {
            const slot = track.find((s) => s.reward.id === prevId);
            const meta = slot?.reward ?? HAPPINESS_REWARDS.find((r) => r.id === prevId);
            const costThreshold = slot?.cost ?? meta?.cost;
            if (meta) {
              addFloatingNotice(
                pet.x,
                pet.y - 38,
                `${meta.emoji} ${meta.name} desativado (< ${costThreshold} pts)`,
                '#DC2626'
              );
            }
          }
        }
      }
      return { points: res.nextPoints, rewards: nextRewards, decayed: res.decayed };
    },
    [addFloatingNotice]
  );

  const rollFreeWillAcceptance = useCallback(
    (isChore = false, activityKey = 'generic'): boolean => {
      const pet = petRef.current;
      const streak = freeWillStreakRef.current;
      const criticalForChores =
        pet.hunger < 35 || pet.energy < 35 || pet.mentalEnergy < 30;
      const isBored = pet.mentalEnergy < 30;

      // Tarefas chatas com fome < 35%, energia < 35% ou diversão < 30% caem para 30% mesmo insistindo
      const chance =
        isChore && criticalForChores
          ? 0.3
          : isBored
            ? isChore
              ? streak >= 2
                ? 0.85
                : streak === 1
                  ? 0.55
                  : 0.25
              : streak >= 2
                ? 1.0
                : streak === 1
                  ? 0.65
                  : 0.35
            : streak >= 2
              ? 1.0
              : streak === 1
                ? 0.8
                : 0.5;

      const accepted = Math.random() < chance;
      const now = Date.now();
      const prevInsist = insistenceTrackerRef.current;
      if (prevInsist.activity === activityKey && now - prevInsist.lastAt < 45_000) {
        const nextCount = prevInsist.count + 1;
        insistenceTrackerRef.current = { activity: activityKey, count: nextCount, lastAt: now };
        if (nextCount >= 2 && streak > 0) {
          unlockAchievement('ach_teimoso_insistencia');
        }
      } else {
        insistenceTrackerRef.current = { activity: activityKey, count: 1, lastAt: now };
      }

      const nextStreak = accepted ? 0 : Math.min(2, streak + 1);
      freeWillStreakRef.current = nextStreak;
      try {
        localStorage.setItem(STORAGE_KEYS.FREE_WILL_STREAK, String(nextStreak));
      } catch {
        // Ignore storage quota errors
      }
      return accepted;
    },
    [unlockAchievement]
  );

  const awardWorkXpAndCheckPromotion = useCallback(
    (
      xpReward: number,
      allowWithoutShift = false
    ): { promoted: boolean; level: 1 | 2 | 3 | 4 | 5; title: string; payMultiplier: number } => {
      const pet = petRef.current;
      const prevLevel = pet.careerLevel ?? getCareerLevelInfo(pet.careerXp ?? 0).level;
      if (!allowWithoutShift && (pet.workCount ?? 0) <= 0) {
        const currentInfo = getCareerLevelInfo(pet.careerXp ?? 0);
        return {
          promoted: false,
          level: currentInfo.level,
          title: currentInfo.title,
          payMultiplier: currentInfo.payMultiplier,
        };
      }
      const nextXp = (pet.careerXp ?? 0) + Math.max(0, Math.round(xpReward));
      pet.careerXp = nextXp;
      const nextInfo = getCareerLevelInfo(nextXp);
      pet.careerLevel = nextInfo.level;
      const promoted = nextInfo.level > prevLevel;
      if (promoted) {
        soundFx.playPromotion();
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 3.0);
        pet.bubbleText = `🎉 Fui promovido a ${nextInfo.title} (Nível ${nextInfo.level})!`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.5;
        lastSpokenBubbleRef.current = pet.bubbleText;
        pet.pendingDiaryEntry = true;
        pushPetMemory(
          pet,
          `Recebi uma promoção no trabalho! Agora sou Nível ${nextInfo.level} (${nextInfo.title}).`
        );
        setPromotionBanner({
          level: nextInfo.level,
          title: nextInfo.title,
          payMultiplier: nextInfo.payMultiplier,
        });
        if (promotionBannerTimerRef.current !== null) {
          window.clearTimeout(promotionBannerTimerRef.current);
        }
        promotionBannerTimerRef.current = window.setTimeout(() => {
          setPromotionBanner(null);
          promotionBannerTimerRef.current = null;
        }, 6500);
      }
      setHudStats((prev) => ({
        ...prev,
        careerXp: nextXp,
        careerLevel: nextInfo.level,
      }));
      return {
        promoted,
        level: nextInfo.level,
        title: nextInfo.title,
        payMultiplier: nextInfo.payMultiplier,
      };
    },
    []
  );

  const completeWish = useCallback(
    (kind: DailyWishKind) => {
      const match = dailyWishesRef.current.find((w) => w.kind === kind);
      if (!match) return;
      const pet = petRef.current;
      syncHappinessAndBoosts(Date.now(), false);
      const prevRewards = pet.unlockedHappinessRewards ?? [];
      const fallback = getWishTemplateRewards(kind);
      const rewardCoins = Math.min(match.rewardCoins ?? fallback.rewardCoins, fallback.rewardCoins);
      const rewardAffinity = match.rewardAffinity ?? fallback.rewardAffinity;

      pet.happinessPoints = (pet.happinessPoints ?? 0) + match.points;
      pet.lifetimeHappinessPoints = (pet.lifetimeHappinessPoints ?? 0) + match.points;
      const nextRewards = getActiveHappinessRewards(
        pet.happinessPoints,
        pet.boostProgressionOrder
      );
      pet.unlockedHappinessRewards = nextRewards;

      if (rewardCoins > 0) {
        setCoins((c) => {
          const next = c + rewardCoins;
          coinsRef.current = next;
          return next;
        });
      }
      const actualAffinityGain = rewardAffinity > 0 ? applyAffinityGain(pet, rewardAffinity, true) : 0;
      const affLabel =
        actualAffinityGain > 0
          ? ` · +${actualAffinityGain >= 1 ? Math.round(actualAffinityGain) : actualAffinityGain.toFixed(1)} Afinidade`
          : '';
      const coinsLabel = rewardCoins > 0 ? ` · +${rewardCoins}🪙` : '';

      soundFx.playWishComplete();
      if (rewardCoins > 0) {
        soundFx.playCoin();
      }
      addFloatingNotice(
        pet.x,
        pet.y - 44,
        `⭐ "${match.title}"${coinsLabel} · +${match.points} Felicidade${affLabel}`,
        '#D97706'
      );
      for (const rewardId of nextRewards) {
        if (!prevRewards.includes(rewardId)) {
          const reward = HAPPINESS_REWARDS.find((r) => r.id === rewardId);
          if (reward) {
            soundFx.playPromotion();
            addFloatingNotice(
              pet.x,
              pet.y - 62,
              `${reward.emoji} Boost ativo: ${reward.name}!`,
              '#059669'
            );
          }
        }
      }

      recentCompletedWishKindsRef.current = [
        kind,
        ...recentCompletedWishKindsRef.current.filter((k) => k !== kind),
      ].slice(0, 4);

      const remaining = dailyWishesRef.current.filter((w) => w.id !== match.id);
      if (remaining.length <= 1) {
        wishCycleRefillAtRef.current = 0;
        refreshDailyWishes(remaining, 3, recentCompletedWishKindsRef.current);
      } else {
        dailyWishesRef.current = remaining;
        setDailyWishes(remaining);
        wishCycleRefillAtRef.current = Date.now() + 60_000;
      }

      setHudStats((prev) => ({
        ...prev,
        affinity: pet.affinity,
        happinessPoints: pet.happinessPoints ?? 0,
        unlockedHappinessRewards: [...nextRewards],
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      persistPetSnapshot,
      refreshDailyWishes,
      syncHappinessAndBoosts,
    ]
  );

  const showKitNoticeBanner = useCallback((msg: string) => {
    setKitNoticeBanner(msg);
    if (kitBannerTimerRef.current !== null) {
      window.clearTimeout(kitBannerTimerRef.current);
    }
    kitBannerTimerRef.current = window.setTimeout(() => {
      setKitNoticeBanner(null);
      kitBannerTimerRef.current = null;
    }, 4500);
  }, []);

  const recordFurnitureUsage = useCallback(
    (furnitureId: string, options?: { suppressRepairModal?: boolean }): boolean => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!target || target.isBroken) return false;
      const canBreak = isBreakableFurniture(target.type);
      const canSoil = isSoilableFurniture(target.type);
      if (!canBreak && !canSoil) return false;

      const pet = petRef.current;
      const nowMs = Date.now();
      const hasCarefulTouch = Boolean(hasHappinessBoost(pet, 'clima_casa_acolhedora'));

      const dmgResult = canBreak
        ? applyHiddenFurnitureDamage(target, hasCarefulTouch, target.type, hasToolkitRef.current)
        : null;
      const dirtResult = canSoil
        ? applyHiddenFurnitureDirtiness(target, hasCarefulTouch)
        : null;
      const justBecameDirty = Boolean(dirtResult && !target.isDirty && dirtResult.becameDirty);

      const updated = furnitureRef.current.map((item) =>
        item.id === furnitureId
          ? {
              ...item,
              ...(dmgResult
                ? {
                    durability: dmgResult.nextDurability,
                    maxDurability: dmgResult.maxDurability,
                    damage: dmgResult.nextDamage,
                    wearCount: dmgResult.nextDamage,
                    isBroken: dmgResult.broke,
                  }
                : {}),
              ...(dirtResult
                ? {
                    dirtiness: dirtResult.nextDirtiness,
                    isDirty: dirtResult.becameDirty,
                  }
                : {}),
            }
          : item
      );
      furnitureRef.current = updated;
      setFurniture(updated);

      if (dmgResult?.broke) {
        lastApplianceBreakAtRef.current = nowMs;
        soundFx.playStartle();
        spawnParticleBurst(
          target.x,
          target.y - 10,
          isWaterBrokenStyle(target.type) ? 'water' : 'star',
          7
        );
        const name = FURNITURE_CATALOG[target.type].shortName;
        addFloatingNotice(
          target.x,
          target.y - 30,
          `⚠️ ${name} quebrou! Escolha como consertar.`,
          '#DC2626'
        );
        pet.bubbleText = `Eita! ${name} quebrou! Dá pra consertar no minigame ou com moedas!`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 4.6;
        lastSpokenBubbleRef.current = pet.bubbleText;
        refreshDailyWishes();
        persistPetSnapshot(pet);
        if (
          !options?.suppressRepairModal &&
          !shopOpenRef.current &&
          !workGateOpenRef.current &&
          !diaryModalRef.current.open &&
          !repairModalRef.current.open &&
          activeSceneRef.current === 'home'
        ) {
          openRepairModalImmediateRef.current(furnitureId, 'choice');
        }
        return true;
      }

      if (justBecameDirty) {
        const name = FURNITURE_CATALOG[target.type].shortName;
        soundFx.playStartle();
        addFloatingNotice(
          target.x,
          target.y - 30,
          `🧽 ${name} ficou sujo! Precisa limpar.`,
          '#B45309'
        );
        pet.bubbleText = `Opa! ${name} ficou sujo e precisa de limpeza antes de usar de novo.`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 4.2;
        lastSpokenBubbleRef.current = pet.bubbleText;
        refreshDailyWishes();
        persistPetSnapshot(pet);
      }

      return false;
    },
    [addFloatingNotice, persistPetSnapshot, refreshDailyWishes, spawnParticleBurst]
  );

  const syncBillsAndCheck = useCallback(
    (nowMs: number = Date.now()) => {
      const evaluated = evaluateHouseBillState(
        houseBillStateRef.current,
        furnitureRef.current,
        nowMs,
        houseTierRef.current
      );
      const prev = houseBillStateRef.current;
      const changed =
        evaluated.billJustArrived ||
        evaluated.billDueSoon ||
        evaluated.utilitiesJustCut ||
        evaluated.nextState.powerWaterCut !== prev.powerWaterCut ||
        evaluated.nextState.currentBill?.id !== prev.currentBill?.id ||
        evaluated.nextState.currentBill?.dueSoonNotified !== prev.currentBill?.dueSoonNotified;

      let playedAlertSound = false;
      if (changed) {
        houseBillStateRef.current = evaluated.nextState;
        setHouseBillState(evaluated.nextState);
        if (evaluated.billJustArrived) {
          soundFx.playBillAlert();
          playedAlertSound = true;
          addFloatingNotice(
            petRef.current.x,
            petRef.current.y - 40,
            '📬 Conta de Luz/Água chegou no Correio!',
            '#D97706'
          );
        } else if (evaluated.billDueSoon) {
          soundFx.playBillAlert();
          playedAlertSound = true;
          addFloatingNotice(
            petRef.current.x,
            petRef.current.y - 40,
            '⏰ Conta de Luz/Água vence em breve no Correio!',
            '#D97706'
          );
        }
        if (evaluated.utilitiesJustCut) {
          soundFx.playStartle();
          addFloatingNotice(
            petRef.current.x,
            petRef.current.y - 42,
            '⚡ Luz e Água cortadas! Pague no Correio!',
            '#DC2626'
          );
        }
      }

      const mailEval = evaluateMailboxState(
        mailboxStateRef.current,
        petRef.current.name,
        houseTierRef.current,
        nowMs
      );
      if (mailEval.letterJustArrived) {
        mailboxStateRef.current = mailEval.nextState;
        setMailboxState(mailEval.nextState);
        if (!playedAlertSound) {
          soundFx.playBillAlert();
        }
        addFloatingNotice(
          petRef.current.x,
          petRef.current.y - 54,
          '💌 Nova cartinha chegou no Correio!',
          '#059669'
        );
      }
    },
    [addFloatingNotice]
  );

  const syncOfflineProgress = useCallback(
    (trigger: 'mount' | 'visibility') => {
      const now = Date.now();
      setSocialBattery(readSocialBattery(now));
      setQuickGigCharges(readQuickGigCharges(now));
      setQuickGigHourlyCap(readQuickGigHourlyCap(now));

      if (!hasExistingSave()) return;
      if (now - lastOfflineSyncAtRef.current < 1200) return;
      lastOfflineSyncAtRef.current = now;

      let prevSeenMs: number | undefined;
      try {
        const rawSeen = localStorage.getItem(STORAGE_KEYS.LAST_SEEN);
        if (rawSeen) {
          const parsedSeen = Number(rawSeen);
          if (Number.isFinite(parsedSeen) && parsedSeen > 0) {
            prevSeenMs = parsedSeen;
          }
        }
      } catch {
        // Ignore storage read errors
      }
      if (!prevSeenMs && petRef.current.lastActiveAt) {
        prevSeenMs = petRef.current.lastActiveAt;
      }
      if (!prevSeenMs) {
        try {
          localStorage.setItem(STORAGE_KEYS.LAST_SEEN, String(now));
        } catch {
          // Ignore
        }
        return;
      }

      const elapsedMs = Math.max(0, now - prevSeenMs);
      const elapsedSec = elapsedMs / 1000;
      const pet = petRef.current;
      const gm = getGenderMeta(pet.gender);
      const summaryLines: string[] = [];

      const wasWorkingOnSync =
        pet.state === 'WORKING' ||
        (pet.state === 'WALKING_TO_OBJECT' && pet.activeWorkReward > 0);
      const scheduledWorkEndMs = pet.workEndTime;

      // 1. Auto-finish offline work
      if (wasWorkingOnSync) {
        pet.secondsWithoutAttention = 0;
        if (pet.workEndTime && now >= pet.workEndTime) {
          const reward = pet.activeWorkReward > 0 ? pet.activeWorkReward : 65;
          const gigTitle = pet.activeWorkLabel || 'Turno na cidade';
          const xpEarned = pet.activeWorkXp ?? 10;
          const shiftStartMs = pet.workStartTime ?? now;
          const shiftEndMs = pet.workEndTime ?? now;
          pet.state = 'WANDERING';
          pet.path = [];
          pet.x = WORK_GATE.approachX;
          pet.y = WORK_GATE.approachY;
          pet.stateTimer = 2.2;
          pet.workCooldown = 25;
          pet.isLookingAtScreen = true;
          pet.activeWorkReward = 0;
          pet.activeWorkLabel = null;
          pet.activeWorkXp = undefined;
          pet.workStartTime = undefined;
          pet.workDurationMs = undefined;
          pet.workEndTime = undefined;
          lastDirectPetContactAtRef.current = now;

          setCoins((c) => {
            const next = c + reward;
            coinsRef.current = next;
            return next;
          });
          soundFx.playCoin();

          const finishedTrackId = resolveShiftCareerTrackId(gigTitle);
          activeCareerTrackRef.current = null;
          try {
            localStorage.removeItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
          } catch {
            // Ignore storage errors
          }

          let promoTitle = '';
          let didPromote = false;
          if (finishedTrackId) {
            const trackDef = CAREER_TRACK_DEFINITIONS[finishedTrackId];
            const baseState = careerProgressRef.current;
            const prevTrack = baseState.tracks[finishedTrackId];
            const attended = recordCareerAttendance(baseState, finishedTrackId, [
              getCareerLocalDayKey(shiftStartMs),
              getCareerLocalDayKey(shiftEndMs),
            ]);
            let nextState: CareerProgressState = {
              ...attended,
              tracks: {
                ...attended.tracks,
                [finishedTrackId]: {
                  ...prevTrack,
                  xp: prevTrack.xp + xpEarned,
                  shiftsCompleted: prevTrack.shiftsCompleted + 1,
                },
              },
            };
            const evalRes = evaluateCareerTrack(finishedTrackId, {
              careerProgress: nextState,
              bookProgress: bookProgressRef.current,
              skills: sanitizePetSkills(pet.skills),
              hasComputer: furnitureRef.current.some((f) => isComputerFurniture(f.type)),
              hasMiniLab: furnitureRef.current.some((f) => isMiniLabFurniture(f.type)),
              hasBookshelf: furnitureRef.current.some((f) => isBookshelfFurniture(f.type)),
              totalWorkShifts: pet.workCount ?? 0,
            });
            if (evalRes.canPromote && evalRes.nextLevel && evalRes.nextRoleTitle) {
              didPromote = true;
              promoTitle = evalRes.nextRoleTitle;
              const nextLevel = evalRes.nextLevel;
              nextState = {
                ...nextState,
                tracks: {
                  ...nextState.tracks,
                  [finishedTrackId]: {
                    ...nextState.tracks[finishedTrackId],
                    level: nextLevel,
                  },
                },
              };
              pet.careerLevel = Math.max(pet.careerLevel ?? 1, nextLevel) as 1 | 2 | 3 | 4 | 5;
              soundFx.playPromotion();
              setCareerCelebrationBanner({
                kind: 'promoted',
                trackId: finishedTrackId,
                venueTitle: trackDef.venueTitle,
                trackLabel: trackDef.trackLabel,
                roleTitle: evalRes.nextRoleTitle,
                level: nextLevel,
                emoji: trackDef.emoji,
                accentColor: trackDef.accentColor,
                payMultiplier: getTrackPayMultiplier(nextLevel),
                message: `${pet.name} concluiu o turno offline e subiu para ${evalRes.nextRoleTitle} (Nível ${nextLevel})!`,
              });
            }
            careerProgressRef.current = nextState;
            setCareerProgress(nextState);
          } else {
            const promo = awardWorkXpAndCheckPromotion(xpEarned);
            didPromote = promo.promoted;
            promoTitle = promo.title;
          }

          completeWish('work_shift');
          addFloatingNotice(
            WORK_GATE.approachX,
            WORK_GATE.approachY - 30,
            `+${reward} moedas`,
            '#D97706'
          );
          pushPetMemory(
            pet,
            `Terminei o trabalho "${gigTitle}" enquanto você estava fora e ganhei +${reward} moedas!`
          );
          pet.bubbleText = didPromote
            ? `Voltei promovido a ${promoTitle}! +${reward} moedas!`
            : `Voltei do trabalho (${gigTitle})! Ganhei +${reward} moedas!`;
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 5.0;
          lastSpokenBubbleRef.current = pet.bubbleText;
          summaryLines.push(
            didPromote
              ? `Terminou "${gigTitle}", ganhou +${reward} moedas e foi promovido a ${promoTitle}!`
              : `Terminou "${gigTitle}" e ganhou +${reward} moedas.`
          );
        } else if (pet.workEndTime && pet.workEndTime > now) {
          pet.state = 'WORKING';
          pet.path = [];
          pet.x = WORK_GATE.x;
          pet.y = WORK_GATE.y;
          pet.stateTimer = Math.max(1, (pet.workEndTime - now) / 1000);
          lastDirectPetContactAtRef.current = now;
        }
      }

      let workElapsedMs = 0;
      let nonWorkElapsedMs = elapsedMs;
      if (wasWorkingOnSync) {
        if (pet.state === 'WORKING') {
          workElapsedMs = elapsedMs;
          nonWorkElapsedMs = 0;
        } else if (scheduledWorkEndMs && Number.isFinite(scheduledWorkEndMs)) {
          workElapsedMs = Math.max(0, Math.min(now, scheduledWorkEndMs) - prevSeenMs);
          nonWorkElapsedMs = Math.max(0, now - Math.max(prevSeenMs, scheduledWorkEndMs));
        } else {
          workElapsedMs = elapsedMs;
          nonWorkElapsedMs = 0;
        }
      }

      // 2. Auto-finish or advance offline sleep
      if (pet.state === 'SLEEPING') {
        const mode = pet.sleepMode ?? 'deep';
        const targetEnergy =
          typeof pet.sleepTargetEnergy === 'number'
            ? pet.sleepTargetEnergy
            : mode === 'nap'
              ? Math.min(100, pet.energy + 38)
              : 100;
        if (pet.sleepEndTime && now >= pet.sleepEndTime) {
          pet.energy = Math.min(100, Math.max(pet.energy, targetEnergy));
          pet.mentalEnergy = Math.max(pet.mentalEnergy, mode === 'deep' ? 96 : pet.mentalEnergy);
          pet.state = 'WANDERING';
          pet.targetFurnitureId = null;
          pet.sleepEndTime = undefined;
          pet.sleepMode = undefined;
          pet.sleepTargetEnergy = undefined;
          summaryLines.push(
            mode === 'nap'
              ? `Tirou um cochilo rápido e recuperou energia.`
              : `Dormiu profundamente e recuperou 100% da energia.`
          );
        } else if (elapsedSec >= 2) {
          const rate = mode === 'nap' ? 38 / 30 : 100 / 210;
          pet.energy = Math.min(targetEnergy, pet.energy + elapsedSec * rate);
        }
      }

      // 3. Advance watered garden plots by real timestamp
      let gardenChanged = false;
      let readyCount = 0;
      const updatedPlots = gardenPlotsRef.current.map((plot) => {
        if (!plot.seed || !plot.watered || plot.stage >= 3) return plot;
        const info = SEED_CATALOG[plot.seed];
        const totalMs = info.growthSeconds * 1000;
        const endTime =
          plot.growthEndTime ?? now + Math.max(0, 1 - plot.growthProgress) * totalMs;
        if (now >= endTime) {
          gardenChanged = true;
          readyCount += 1;
          return {
            ...plot,
            growthProgress: 1,
            stage: 3 as const,
            watered: false,
            growthEndTime: undefined,
          };
        }
        const nextProgress = Math.max(
          plot.growthProgress,
          Math.min(1, 1 - (endTime - now) / totalMs)
        );
        const nextStage: 0 | 1 | 2 | 3 =
          nextProgress >= 1 ? 3 : nextProgress >= 0.5 ? 2 : 1;
        if (nextProgress !== plot.growthProgress || nextStage !== plot.stage) {
          gardenChanged = true;
        }
        return {
          ...plot,
          growthProgress: nextProgress,
          stage: nextStage,
          growthEndTime: endTime,
        };
      });
      if (gardenChanged) {
        gardenPlotsRef.current = updatedPlots;
        setGardenPlots(updatedPlots);
      }
      if (readyCount > 0) {
        summaryLines.push(`${readyCount} canteiro(s) da horta ficaram prontos para colher!`);
      }

      // 4. Proportional needs update with 15% safety floor (Clima de Casa Acolhedora / Fôlego / Estômago Regrado)
      if (elapsedSec >= 5) {
        const effectiveNeedHours = (workElapsedMs * 0.3 + nonWorkElapsedMs) / (1000 * 60 * 60);
        const stainlessFactor = hasHappinessBoost(pet, 'clima_casa_acolhedora') ? 0.75 : 1;
        const estomagoOfflineFactor = hasHappinessBoost(pet, 'estomago_regrado') ? 0.75 : 1;
        const folegoOfflineFactor = hasHappinessBoost(pet, 'folego_madrugada') ? 0.8 : 1;
        const applyFloorDecay = (val: number, drop: number) =>
          val > 15 ? Math.max(15, val - drop) : val;

        pet.hunger = applyFloorDecay(
          pet.hunger,
          effectiveNeedHours * 5 * stainlessFactor * estomagoOfflineFactor
        );
        pet.hygiene = applyFloorDecay(
          pet.hygiene ?? 100,
          effectiveNeedHours * 7 * stainlessFactor
        );
        if (pet.state !== 'SLEEPING') {
          pet.energy = applyFloorDecay(
            pet.energy,
            effectiveNeedHours * 3.2 * folegoOfflineFactor
          );
        }
        pet.mentalEnergy = applyFloorDecay(
          pet.mentalEnergy,
          effectiveNeedHours * 3.5 * folegoOfflineFactor
        );
        const socialOfflineFactor = hasHappinessBoost(pet, 'patinha_carinhosa') ? 0.8 : 1;
        pet.socialNeed = applyFloorDecay(
          pet.socialNeed ?? 78,
          effectiveNeedHours * 3.0 * socialOfflineFactor
        );
        pet.bathroomUrgency = Math.min(
          88,
          (pet.bathroomUrgency ?? 12) + effectiveNeedHours * 8 * estomagoOfflineFactor
        );
      }

      // 5. Offline affinity decay: NEVER counts hours spent working; only counts full hours outside work
      const fullHours = Math.floor(nonWorkElapsedMs / (1000 * 60 * 60));
      let actualLoss = 0;
      if (fullHours >= 1) {
        const prevAff = pet.affinity;
        const criticalCount = [
          pet.hunger < 25,
          pet.energy < 25,
          (pet.hygiene ?? 100) < 25,
          pet.mentalEnergy < 25,
          pet.health < 35,
        ].filter(Boolean).length;
        const hourlyLoss =
          prevAff < 15
            ? criticalCount >= 3
              ? 15
              : criticalCount === 2
                ? 10
                : criticalCount === 1
                  ? 7
                  : 5
            : 5;
        const patinhaFactor = hasHappinessBoost(pet, 'patinha_carinhosa') ? 0.7 : 1;
        const nextAff = Math.max(0, prevAff - fullHours * hourlyLoss * patinhaFactor);
        actualLoss = Math.round(prevAff - nextAff);
        pet.affinity = nextAff;
        if (nextAff <= 0 && prevAff > 0) {
          pet.chatResistance = 100;
        }
        if (actualLoss > 0) {
          pushPetMemory(
            pet,
            `Você ficou ${fullHours}h fora e eu senti muito a sua falta (-${actualLoss} Afinidade).`
          );
        }
      }

      syncBillsAndCheck(now);
      syncHappinessAndBoosts(now, false);
      pet.lastActiveAt = now;
      persistPetSnapshot(pet);

      setHudStats({
        name: pet.name,
        gender: pet.gender,
        playerName: pet.playerName ?? '',
        playerGender: pet.playerGender ?? 'homem',
        age: pet.age ?? 2,
        initialTemperament: pet.initialTemperament,
        petTypeLabel: pet.petTypeLabel,
        creatorTraits: pet.creatorTraits ?? [],
        hunger: pet.hunger,
        energy: pet.energy,
        mentalEnergy: pet.mentalEnergy,
        hygiene: pet.hygiene,
        health: pet.health,
        inspiration: pet.inspiration,
        affinity: pet.affinity,
        socialNeed: pet.socialNeed ?? 78,
        chatResistance: pet.chatResistance ?? 0,
        diaryApologyStatus: getPetDiaryApologyMeta(pet, now).status,
        diaryApologyBlockedUntil: getPetDiaryApologyMeta(pet, now).blockedUntil,
        bathroomUrgency: pet.bathroomUrgency ?? 12,
        traits: { ...pet.traits },
        personalityCounters: sanitizePersonalityCounters(pet.personalityCounters),
        mood: describePetMood(pet),
        workCount: pet.workCount,
        state: pet.state,
        skills: sanitizePetSkills(pet.skills),
        careerXp: pet.careerXp ?? 0,
        careerLevel: pet.careerLevel ?? 1,
        happinessPoints: pet.happinessPoints ?? 0,
        boostProgressionOrder:
          pet.boostProgressionOrder ?? buildPetBoostProgressionOrder(pet),
        unlockedHappinessRewards: [...(pet.unlockedHappinessRewards ?? [])],
        workStartTime: pet.workStartTime,
        workDurationMs: pet.workDurationMs,
        workEndTime: pet.workEndTime,
        activeWorkReward: pet.activeWorkReward,
        activeWorkXp: pet.activeWorkXp,
        activeWorkLabel: pet.activeWorkLabel,
        grumpyTimer: pet.grumpyTimer,
        embarrassedTimer: pet.embarrassedTimer ?? 0,
        recentEvents: [...pet.recentEvents],
        shortTermMemories: sanitizeShortTermMemories(pet.shortTermMemories),
      });

      const totalHoursAway = Math.max(0, Math.floor(elapsedMs / (1000 * 60 * 60)));
      if (summaryLines.length > 0 || fullHours >= 1) {
        const awaySummary =
          fullHours >= 4
            ? `${pet.name} passou ${fullHours}h${wasWorkingOnSync ? ' depois do expediente' : ''} esperando você voltar, descansou e manteve os cuidados no mínimo seguro.`
            : fullHours >= 1
              ? `${pet.name} sentiu sua falta durante ${fullHours}h${wasWorkingOnSync ? ' após o trabalho' : ' fora'} e ficou te esperando.`
              : wasWorkingOnSync
                ? `${pet.name} se dedicou ao trabalho enquanto você esteve fora.`
                : `${pet.name} continuou a rotina enquanto você esteve fora.`;

        setOfflineNotice({
          hoursAway: totalHoursAway,
          affinityLoss: actualLoss,
          petName: pet.name,
          summary:
            summaryLines.length > 0
              ? `${awaySummary} ${summaryLines.join(' ')}`
              : awaySummary,
        });
      }

      if (
        (trigger === 'mount' || trigger === 'visibility') &&
        elapsedMs > 90_000 &&
        pet.state !== 'WORKING' &&
        pet.state !== 'SLEEPING'
      ) {
        window.setTimeout(() => {
          if (petRef.current.state !== 'WORKING' && petRef.current.state !== 'SLEEPING') {
            startPetAffectionWalk(petRef.current, 'welcome_back');
          }
        }, 650);
      } else if (summaryLines.length > 0 && pet.state !== 'WORKING') {
        const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
        addFloatingNotice(
          pet.x,
          pet.y - 36,
          `${pa.bemVindo} de volta${pa.hasCustomName ? `, ${pa.name}` : ''}!`,
          '#059669'
        );
      }
    },
    [
      addFloatingNotice,
      awardWorkXpAndCheckPromotion,
      completeWish,
      persistPetSnapshot,
      syncBillsAndCheck,
      syncHappinessAndBoosts,
    ]
  );

  // Real-time lighting clock sync + natural weather progression + utility bills + offline sync on mount
  useEffect(() => {
    soundFx.setTimeOfDay(timeOfDayRef.current);
    soundFx.setWeather(weatherRef.current);
    const syncClock = () => {
      const now = new Date();
      const nextTod = getTimeOfDayFromClock(now);
      timeOfDayRef.current = nextTod;
      soundFx.setTimeOfDay(nextTod);
      setTimeOfDay(nextTod);
      setClockText(formatClockText(now));
      setCafeteriaEventOpen(isCafeteriaEventOpen(now.getTime()));
      syncBillsAndCheck(now.getTime());
      const syncedRes = syncCityResidentsWindows(cityResidentsRef.current, now.getTime());
      if (syncedRes.changed) {
        cityResidentsRef.current = syncedRes.nextState;
        setCityResidents(syncedRes.nextState);
      }
    };
    const clockTimer = window.setInterval(syncClock, 5000);

    let weatherTimeoutId = 0;
    const scheduleNextWeatherShift = () => {
      const delayMs = 55000 + Math.floor(Math.random() * 75000); // 55s - 130s natural interval
      weatherTimeoutId = window.setTimeout(() => {
        const cur = weatherRef.current;
        let next: WeatherType = cur;
        const r = Math.random();
        if (cur === 'sunny') {
          if (r < 0.38) next = 'cloudy';
          else if (r < 0.5) next = 'rainy';
        } else if (cur === 'cloudy') {
          if (r < 0.35) next = 'rainy';
          else if (r < 0.7) next = 'sunny';
        } else {
          if (r < 0.45) next = 'cloudy';
          else if (r < 0.7) next = 'sunny';
        }
        if (next !== cur) {
          weatherRef.current = next;
          setWeather(next);
        }
        scheduleNextWeatherShift();
      }, delayMs);
    };
    scheduleNextWeatherShift();

    syncOfflineProgress('mount');

    return () => {
      window.clearInterval(clockTimer);
      window.clearTimeout(weatherTimeoutId);
    };
  }, [syncBillsAndCheck, syncOfflineProgress]);

  const waterPlotsFromRain = useCallback(() => {
    const now = Date.now();
    const wateredPlots: GardenPlot[] = [];
    const next = gardenPlotsRef.current.map((p) => {
      if (p.seed && p.stage < 3 && !p.watered) {
        wateredPlots.push(p);
        const remainingMs =
          Math.max(0.05, 1 - p.growthProgress) * SEED_CATALOG[p.seed].growthSeconds * 1000;
        return {
          ...p,
          watered: true,
          growthEndTime: p.growthEndTime ?? now + remainingMs,
        };
      }
      return p;
    });
    if (wateredPlots.length > 0) {
      gardenPlotsRef.current = next;
      setGardenPlots(next);
      soundFx.playWater();
      for (const wp of wateredPlots) {
        spawnParticleBurst(wp.x, wp.y - 6, 'water', 4);
      }
      addFloatingNotice(
        gardenPlotsRef.current[1]?.x ?? 1090,
        (gardenPlotsRef.current[1]?.y ?? 760) - 34,
        'Chuva regou a horta!',
        '#0284C7'
      );
    }
  }, [addFloatingNotice, spawnParticleBurst]);

  useEffect(() => {
    soundFx.setWeather(weather);
    if (weather === 'rainy') {
      waterPlotsFromRain();
    }
  }, [weather, waterPlotsFromRain]);

  const cancelPlacementOrSeed = useCallback(() => {
    if (placingFromInventoryTypeRef.current) {
      const invType = placingFromInventoryTypeRef.current;
      placingFromInventoryTypeRef.current = null;
      const nextInv: OwnedFurnitureInventory = {
        ...ownedFurnitureInventoryRef.current,
        [invType]: (ownedFurnitureInventoryRef.current[invType] ?? 0) + 1,
      };
      ownedFurnitureInventoryRef.current = nextInv;
      setOwnedFurnitureInventory(nextInv);
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 30,
        '↩️ Item devolvido ao Inventário',
        '#0284C7'
      );
    } else if (placingPaidPriceRef.current > 0) {
      const refund = placingPaidPriceRef.current;
      placingPaidPriceRef.current = 0;
      setCoins((c) => {
        const next = c + refund;
        coinsRef.current = next;
        return next;
      });
      addFloatingNotice(petRef.current.x, petRef.current.y - 30, `+${refund} reembolso`, '#D97706');
    }
    if (seedPaidPriceRef.current > 0) {
      const refund = seedPaidPriceRef.current;
      seedPaidPriceRef.current = 0;
      setCoins((c) => {
        const next = c + refund;
        coinsRef.current = next;
        return next;
      });
      addFloatingNotice(petRef.current.x, petRef.current.y - 30, `+${refund} reembolso`, '#D97706');
    }
    editDraggingRef.current = false;
    editDraftPosRef.current = null;
    editRotationRef.current = 0;
    pendingStarterSeedRef.current = null;
    pendingOwnedSeedRef.current = null;
    setEditDraftPos(null);
    setEditRotation(0);
    setPlacingType(null);
    setMovingFurnitureId(null);
    setActiveSeedToPlant(null);
  }, [addFloatingNotice]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        cancelPlacementOrSeed();
        setSelectedFurnitureId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cancelPlacementOrSeed]);

  // Trigger Flagra if caught sneaking at diary:
  // 1) Immediately close diary UI & lock a 3s cooldown to prevent duplicate triggers
  // 2) Pet perceives & walks/approaches the diary/player
  // 3) Close-up grumpy reaction overlay + -15 affinity penalty
  const triggerDiaryCaught = useCallback(
    (options?: { wakeFromSleep?: boolean }) => {
      const nowMs = Date.now();
      if (diaryCaughtSeqRef.current?.active) return;
      if (nowMs < diaryCaughtCooldownUntilRef.current) return;
      const pet = petRef.current;
      if (
        petCityLocationRef.current !== 'home' ||
        pet.state === 'WORKING' ||
        !isPointInsideHouse(pet.x, pet.y, houseTierRef.current) ||
        (pet.state === 'SLEEPING' && !options?.wakeFromSleep)
      ) {
        return;
      }

      // Immediately close diary modal & clear sneak tracking so live-frame checks cannot re-fire
      diaryCaughtCooldownUntilRef.current = nowMs + 3000;
      diarySneakOpenedAtRef.current = 0;
      lastDiarySleepTickAtRef.current = 0;
      diarySleepDisturbanceBonusRef.current = 0;
      lastDiarySneakClosedAtRef.current = 0;
      lastDiarySleepElapsedRef.current = 0;
      diarySneakInfoRef.current = null;
      setDiarySneakInfo(null);
      if (diaryModalRef.current.open) {
        diaryModalRef.current = { ...diaryModalRef.current, open: false, phase: 'choice' };
      }
      setDiaryModal((prev) => (prev.open ? { ...prev, open: false, phase: 'choice' } : prev));

      if (pet.state === 'SLEEPING') {
        pet.sleepEndTime = undefined;
        pet.sleepMode = undefined;
        pet.sleepTargetEnergy = undefined;
        pet.state = 'WANDERING';
        pet.stateTimer = 2.0;
      }

      const diaryFurn =
        furnitureRef.current.find((f) => f.id === diaryModalRef.current.furnitureId) ??
        furnitureRef.current.find((f) => f.type === 'diary') ??
        null;

      const goal: Vec2 = diaryFurn
        ? getApproachPoint(diaryFurn, houseTierRef.current)
        : { x: pet.x, y: Math.min(885, pet.y + 42) };

      pet.targetFurnitureId = null;
      pet.targetPlotId = null;
      pet.pendingQueuedActionId = null;
      pet.activeComputerActivity = null;
      pet.interactionPauseTimer = 0;
      pet.grumpyTimer = Math.max(pet.grumpyTimer, 40);
      pet.isLookingAtScreen = true;
      pet.bubbleText = '❗ Ei!! Que você tá mexendo no meu diário?!';
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.2;
      triggerHudBubble(pet.bubbleText, 'speech');
      soundFx.playStartle();

      const distToGoal = Math.hypot(pet.x - goal.x, pet.y - goal.y);
      if (distToGoal > 34) {
        const path = findPath(pet, goal, houseTierRef.current);
        if (path.length > 0) {
          pet.path = path;
          pet.state = 'WALKING_TO_OBJECT';
        }
      }

      setHudStats((prev) => ({
        ...prev,
        state: pet.state,
        grumpyTimer: pet.grumpyTimer,
        mood: describePetMood(pet),
      }));

      diaryCaughtSeqRef.current = {
        active: true,
        startedAtMs: nowMs,
        goal,
        furnitureId: diaryFurn?.id ?? null,
      };
      setDiaryCaughtApproaching(true);
    },
    [triggerHudBubble]
  );

  // 1. Local Procedural Painting Handler (Solo encouragement OR 25-min zero-API autonomy)
  const handleRequestArtwork = useCallback(
    async (petSnapshot: PetState) => {
      const isSoloEncouraged = soloPaintRequestedRef.current;
      soloPaintRequestedRef.current = false;

      if (
        paintInFlightRef.current ||
        chatActiveRef.current ||
        (!isSoloEncouraged && !canRunAutonomousPaint())
      ) {
        const pet = petRef.current;
        if (pet.state === 'PAINTING') {
          pet.state = 'WANDERING';
          pet.targetFurnitureId = null;
          pet.paintCooldown = 90;
        }
        return;
      }

      paintInFlightRef.current = true;
      if (!isSoloEncouraged) {
        markAutonomousPaintUsed();
      }

      try {
        // Brief painting pause so the pet performs the easel animation before revealing the canvas
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 1800);
        });

        const curPet = petRef.current;
        if (curPet.state === 'WORKING') {
          return;
        }

        const mood = describePetMood(curPet);
        const previousTitles = artworksRef.current.slice(0, 6).map((a) => a.title);
        const memoryInspiration = pickArtworkMemoryInspiration(curPet, discoveriesRef.current);
        const generated = generateProceduralPainting({
          petName: curPet.name || petSnapshot.name,
          gender: curPet.gender,
          mood,
          timeOfDay: timeOfDayRef.current,
          appearance: curPet.appearance,
          previousTitles,
          isCollaborative: false,
          memoryInspiration,
        });

        const newEntry: ArtworkEntry = {
          id: `art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: generated.title,
          explanation: generated.explanation,
          svg: generated.svg,
          mood,
          timeOfDay: timeOfDayRef.current,
          createdAt: Date.now(),
          inspiredBy: generated.inspiredBy ?? memoryInspiration.inspiredBy,
          memoryCategory: generated.memoryCategory ?? memoryInspiration.category,
        };

        setArtworks((prev) => [newEntry, ...prev]);
        setGalleryTab('art');
        setHasUnreadGallery(true);
        soundFx.playArtworkReady();

        applyTraitGain(curPet, 'artistico', 3);
        incrementPersonalityCounter(curPet, 'creativeAndDiary', 1);
        awardSkillXp('criatividade', 15, { x: curPet.x, y: curPet.y });
        pushPetMemory(curPet, `Pintei o quadro "${generated.title}" inspirado por: ${memoryInspiration.hintTopic.slice(0, 55)}.`);
        pushShortTermMemory(curPet, {
          category: 'arte',
          observation: `Pintei "${generated.title}" lembrando de ${memoryInspiration.hintTopic.slice(0, 70)}.`,
          nextPullTopic: 'como cores e lembranças contam histórias sem palavras',
        });
        curPet.state = 'CALLING_PLAYER';
        curPet.stateTimer = 5.0;
        curPet.targetFurnitureId = null;
        curPet.paintCooldown = 120;
        curPet.boredom = 0;
        curPet.inspiration = Math.min(100, Math.max(55, curPet.inspiration + 12));
        curPet.isLookingAtScreen = true;
        curPet.bubbleText = 'Terminei um desenho ligado às minhas lembranças! Vem ver!';
        curPet.bubbleKind = 'speech';
        curPet.bubbleTimer = 5.0;
        lastSpokenBubbleRef.current = curPet.bubbleText;
        lastHudBubbleRef.current = curPet.bubbleText;
        triggerHudBubble(curPet.bubbleText, 'speech');
        completeWish('paint_art');
        persistPetSnapshot(curPet);
      } finally {
        paintInFlightRef.current = false;
      }
    },
    [applyTraitGain, awardSkillXp, completeWish, persistPetSnapshot, triggerHudBubble]
  );

  const canEnqueuePreRoll = useCallback(
    (
      kind: QueuedActionKind,
      furnitureId?: string,
      pos?: { x: number; y: number }
    ): boolean => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return false;
      }
      if (petCityLocationRef.current !== 'home') {
        addFloatingNotice(pet.x, pet.y - 28, 'Chame o pet da cidade primeiro!', '#D97706');
        return false;
      }
      const duplicate = actionQueueRef.current.some(
        (q) => q.kind === kind && q.furnitureId === furnitureId
      );
      if (duplicate) {
        addFloatingNotice(
          pos?.x ?? pet.x,
          (pos?.y ?? pet.y) - 26,
          'Já está na fila!',
          '#0284C7'
        );
        return false;
      }
      return true;
    },
    [addFloatingNotice]
  );

  // 1b. Collaborative Easel Execution (opens canvas on arrival after pre-walk checks)
  const executeCollabPaintOnArrival = useCallback(
    (preApproved = false) => {
      const pet = petRef.current;
      setEaselModalOpen(false);
      if (pet.state === 'WORKING') {
        const msg = `${pet.name} está trabalhando agora e não pode pintar!`;
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        triggerHudBubble(msg, 'thought');
        advanceActionQueueRef.current();
        return;
      }

      if (!preApproved) {
        const freshBattery = readSocialBattery();
        setSocialBattery(freshBattery);
        if (freshBattery.energy < 1) {
          const msg = 'Sem energia social (0 ⚡) para desenhar juntos agora!';
          addFloatingNotice(pet.x, pet.y - 28, 'Sem energia social (0 ⚡)!', '#DC2626');
          triggerHudBubble(msg, 'thought');
          advanceActionQueueRef.current();
          return;
        }

        handleConsumeSocialBattery(1);
        const accepted = rollFreeWillAcceptance();
        if (!accepted) {
          setSelectedFurnitureId(null);
          pet.secondsWithoutAttention = 0;
          pet.isLookingAtScreen = true;
          pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 2.5);
          pet.bubbleText = getFreeWillRefusalLine(pet, 'easel');
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 4.2;
          lastSpokenBubbleRef.current = pet.bubbleText;
          lastHudBubbleRef.current = pet.bubbleText;
          triggerHudBubble(pet.bubbleText, 'speech');
          soundFx.playPetVoice(pet.affinity < 26 ? 'grumpy' : 'happy', 2);
          addFloatingNotice(pet.x, pet.y - 34, 'Recusou desenhar (-1 ⚡)', '#6C6054');
          advanceActionQueueRef.current();
          return;
        }
      }

      const easel = furnitureRef.current.find((f) => f.type === 'easel');
      if (easel?.isBroken) {
        openRepairModalImmediateRef.current(easel.id, 'choice');
        advanceActionQueueRef.current();
        return;
      }
      activeEaselIdRef.current = easel?.id ?? null;

      setCollabError(null);
      setCollabOpen(true);
    },
    [addFloatingNotice, handleConsumeSocialBattery, rollFreeWillAcceptance, triggerHudBubble]
  );

  const handleStartCollabPaintRequest = useCallback(() => {
    const pet = petRef.current;
    const easel = furnitureRef.current.find((f) => f.type === 'easel');
    if (easel?.isBroken) {
      setEaselModalOpen(false);
      openRepairModalImmediateRef.current(easel.id, 'choice');
      return;
    }
    if (pet.state === 'WORKING') {
      addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
      triggerHudBubble(`${pet.name} está trabalhando agora e não pode pintar!`, 'thought');
      return;
    }
    if (easel && !canEnqueuePreRoll('paint_collab', easel.id, easel)) {
      return;
    }

    const freshBattery = readSocialBattery();
    setSocialBattery(freshBattery);
    if (freshBattery.energy < 1) {
      const msg = 'Sem energia social (0 ⚡) para desenhar juntos agora!';
      addFloatingNotice(pet.x, pet.y - 28, 'Sem energia social (0 ⚡)!', '#DC2626');
      triggerHudBubble(msg, 'thought');
      return;
    }

    // Evaluate ⚡ and Free Will BEFORE walking to the easel
    handleConsumeSocialBattery(1);
    const accepted = rollFreeWillAcceptance();
    if (!accepted) {
      setEaselModalOpen(false);
      setSelectedFurnitureId(null);
      pet.secondsWithoutAttention = 0;
      pet.isLookingAtScreen = true;
      pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 2.5);
      pet.bubbleText = getFreeWillRefusalLine(pet, 'easel');
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
      lastHudBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      soundFx.playPetVoice(pet.affinity < 26 ? 'grumpy' : 'happy', 2);
      addFloatingNotice(pet.x, pet.y - 34, 'Recusou desenhar (-1 ⚡)', '#6C6054');
      return;
    }

    setEaselModalOpen(false);
    if (!easel) {
      executeCollabPaintOnArrival(true);
      return;
    }
    const targetPt = getApproachPoint(easel, houseTierRef.current);
    enqueueActionRef.current({
      kind: 'paint_collab',
      label: 'Pintar Juntos',
      emoji: '🎨',
      targetPoint: targetPt,
      furnitureId: easel.id,
      preApproved: true,
    });
  }, [
    addFloatingNotice,
    canEnqueuePreRoll,
    executeCollabPaintOnArrival,
    handleConsumeSocialBattery,
    rollFreeWillAcceptance,
    triggerHudBubble,
  ]);

  // 1c. Encourage Pet to Paint Solo (Free, 0 ⚡, local procedural canvas)
  const executeSoloPaintOnArrival = useCallback(() => {
    const pet = petRef.current;
    setEaselModalOpen(false);
    if (pet.state === 'WORKING') {
      addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
      triggerHudBubble(`${pet.name} está trabalhando agora!`, 'thought');
      advanceActionQueueRef.current();
      return;
    }
    if (paintInFlightRef.current) {
      addFloatingNotice(pet.x, pet.y - 28, 'Já está pintando agora!', '#059669');
      advanceActionQueueRef.current();
      return;
    }
    const easel = furnitureRef.current.find((f) => f.type === 'easel');
    if (!easel) {
      addFloatingNotice(pet.x, pet.y - 28, 'Coloque um cavalete primeiro!', '#DC2626');
      advanceActionQueueRef.current();
      return;
    }
    if (easel.isBroken) {
      openRepairModalImmediateRef.current(easel.id, 'choice');
      advanceActionQueueRef.current();
      return;
    }
    setSelectedFurnitureId(null);
    pet.secondsWithoutAttention = 0;
    soloPaintRequestedRef.current = true;
    pet.targetFurnitureId = easel.id;
    pet.targetPlotId = null;
    pet.activeComputerActivity = null;
    pet.interactionPauseTimer = 0;
    pet.state = 'INSPIRING';
    pet.stateTimer = 1.6;
    pet.bubbleText = 'Oba! Indo pintar um quadro no cavalete!';
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 3.2;
    lastSpokenBubbleRef.current = pet.bubbleText;
    lastHudBubbleRef.current = pet.bubbleText;
    triggerHudBubble(pet.bubbleText, 'speech');
    soundFx.playPetVoice('happy', 2);
  }, [addFloatingNotice, triggerHudBubble]);

  const handleEncourageSoloPaint = useCallback(() => {
    const easel = furnitureRef.current.find((f) => f.type === 'easel');
    if (!easel) {
      addFloatingNotice(petRef.current.x, petRef.current.y - 28, 'Coloque um cavalete primeiro!', '#DC2626');
      return;
    }
    if (easel.isBroken) {
      setEaselModalOpen(false);
      openRepairModalImmediateRef.current(easel.id, 'choice');
      return;
    }
    if (paintInFlightRef.current) {
      addFloatingNotice(petRef.current.x, petRef.current.y - 28, 'Já está pintando agora!', '#059669');
      return;
    }
    setEaselModalOpen(false);
    enqueueActionRef.current({
      kind: 'paint_solo',
      label: 'Pintar Quadro',
      emoji: '🖌️',
      targetPoint: getApproachPoint(easel, houseTierRef.current),
      furnitureId: easel.id,
    });
  }, [addFloatingNotice]);

  // Finalizes collaborative painting (from Gemini API OR 12s procedural fallback)
  const finalizeCollabArtwork = useCallback(
    (
      data: { title: string; explanation: string; svg: string },
      usedFallback = false
    ) => {
      if (collabCompletedRef.current) return;
      collabCompletedRef.current = true;

      const pet = petRef.current;
      const mood = describePetMood(pet);
      const sketchB64 = collabSketchBase64Ref.current;
      const finalSvg =
        sketchB64 && !data.svg.includes('<image')
          ? composeCollaborativeSvg(sketchB64, data.svg, pet.name)
          : data.svg;
      collabSketchBase64Ref.current = '';
      collabSketchAnalysisRef.current = null;
      const newEntry: ArtworkEntry = {
        id: `collab-art-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: data.title,
        explanation: data.explanation,
        svg: finalSvg,
        mood,
        timeOfDay: timeOfDayRef.current,
        createdAt: Date.now(),
        isCollaborative: true,
      };

      setArtworks((prev) => [newEntry, ...prev]);
      setGalleryTab('art');
      setGalleryOpen(true);
      setHasUnreadGallery(false);
      if (!usedFallback) {
        setApiErrorBanner(null);
      }
      soundFx.playArtworkReady();

      const inAtelier =
        houseTierRef.current === 3 &&
        furnitureRef.current.some(
          (f) => f.type === 'easel' && isPointInRoom(f.x, f.y, 'bedroom2', 3)
        );
      const affDelta = applyAffinityGain(pet, 4);
      applyTraitGain(pet, 'artistico', inAtelier ? 5 : 4);
      incrementPersonalityCounter(pet, 'creativeAndDiary', 1);
      awardSkillXp('criatividade', inAtelier ? 18 : 12, { x: pet.x, y: pet.y });
      pet.inspiration = Math.min(100, pet.inspiration + (inAtelier ? 18 : 12));
      pet.boredom = 0;
      if (pet.grumpyTimer > 0) {
        pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 10);
      }
      if (inAtelier) {
        addFloatingNotice(
          pet.x,
          pet.y - 54,
          '✨ Bônus do 2º Quarto (Ateliê)! +6 Inspiração',
          '#7C3AED'
        );
      }
      pet.happyEyesTimer = 2.4;
      pet.isLookingAtScreen = true;
      pet.bubbleText = `Olha nossa obra em parceria: "${data.title}"!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 5.0;
      lastSpokenBubbleRef.current = pet.bubbleText;
      lastHudBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      pet.pendingDiaryEntry = true;
      const paPaint = getPlayerAddressMeta(pet.playerName, pet.playerGender);
      pushPetMemory(pet, `Fiz uma pintura em parceria ${paPaint.withPlayer}: "${data.title}"!`);

      addFloatingNotice(
        pet.x,
        pet.y - 36,
        usedFallback
          ? `+${affDelta} Afinidade · 🎨 Obra concluída localmente!`
          : `+${affDelta} Afinidade · 🤝 Obra em Parceria!`,
        '#EC4899'
      );
      completeWish('paint_art');
      unlockAchievement('ach_collab_artist');
      setHudStats((prev) => ({
        ...prev,
        affinity: pet.affinity,
        inspiration: pet.inspiration,
        traits: { ...pet.traits },
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      const usedEaselId =
        activeEaselIdRef.current ??
        furnitureRef.current.find((f) => f.type === 'easel' && !f.isBroken)?.id ??
        null;
      activeEaselIdRef.current = null;
      if (usedEaselId) {
        recordFurnitureUsage(usedEaselId, { suppressRepairModal: true });
      }
      setCollabSubmitting(false);
      setCollabError(null);
      setCollabOpen(false);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      awardSkillXp,
      completeWish,
      persistPetSnapshot,
      recordFurnitureUsage,
      triggerHudBubble,
      unlockAchievement,
    ]
  );

  // 1d. Collaborative Easel Painting Submit (with 12s auto-fallback so it never hangs)
  const handleSubmitCollabPaint = useCallback(
    async (imageBase64: string) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        setCollabError('Seu pet está trabalhando agora e não pode pintar!');
        return;
      }

      const attemptId = ++collabAttemptIdRef.current;
      collabCompletedRef.current = false;
      collabSketchBase64Ref.current = imageBase64;
      collabSketchAnalysisRef.current = null;
      setCollabSubmitting(true);
      setCollabError(null);
      pet.secondsWithoutAttention = 0;

      const sketchAnalysis = await analyzeSketchBase64(imageBase64);
      if (attemptId !== collabAttemptIdRef.current || collabCompletedRef.current) return;
      collabSketchAnalysisRef.current = sketchAnalysis;

      const mood = describePetMood(pet);
      const runFallback = () => {
        if (attemptId !== collabAttemptIdRef.current || collabCompletedRef.current) return;
        const fallback = generateProceduralPainting({
          petName: pet.name,
          gender: pet.gender,
          mood,
          timeOfDay: timeOfDayRef.current,
          appearance: pet.appearance,
          previousTitles: artworksRef.current.slice(0, 6).map((a) => a.title),
          isCollaborative: true,
          sketchAnalysis: collabSketchAnalysisRef.current,
        });
        finalizeCollabArtwork(fallback, true);
      };

      if (isAiOfflineMode()) {
        runFallback();
        return;
      }

      try {
        const timeoutPromise = new Promise<null>((resolve) => {
          window.setTimeout(() => resolve(null), 12000);
        });
        const apiPromise = collaborativePaintArtwork({
          imageBase64,
          petName: pet.name,
          gender: pet.gender,
          initialTemperament: pet.initialTemperament,
          affinity: pet.affinity,
          hygiene: pet.hygiene ?? 100,
          hunger: pet.hunger,
          mood,
          timeOfDay: timeOfDayRef.current,
          sketchSummary: sketchAnalysis?.summary,
          sketchElements: sketchAnalysis?.detectedElements,
        });

        const res = await Promise.race([apiPromise, timeoutPromise]);
        if (attemptId !== collabAttemptIdRef.current || collabCompletedRef.current) return;

        if (!res || !res.ok || !res.data.svg || !res.data.title || !res.data.explanation) {
          runFallback();
          return;
        }

        finalizeCollabArtwork(
          {
            title: res.data.title,
            explanation: res.data.explanation,
            svg: res.data.svg,
          },
          false
        );
      } catch {
        runFallback();
      }
    },
    [finalizeCollabArtwork]
  );

  const handleCollabTimeoutFallback = useCallback(() => {
    if (collabCompletedRef.current) return;
    const pet = petRef.current;
    const mood = describePetMood(pet);
    const fallback = generateProceduralPainting({
      petName: pet.name,
      gender: pet.gender,
      mood,
      timeOfDay: timeOfDayRef.current,
      appearance: pet.appearance,
      previousTitles: artworksRef.current.slice(0, 6).map((a) => a.title),
      isCollaborative: true,
      sketchAnalysis: collabSketchAnalysisRef.current,
    });
    finalizeCollabArtwork(fallback, true);
  }, [finalizeCollabArtwork]);

  // 2. Spontaneous PC Discovery Handler (1-2x/day random, chained from routine memories, preserves user ⚡ reserve)
  const handleRequestDiscovery = useCallback(
    async (petSnapshot: PetState) => {
      if (
        discoveryInFlightRef.current ||
        chatActiveRef.current ||
        !canRunAutonomousAi() ||
        !canRunSpontaneousPcSearch()
      ) {
        return;
      }
      discoveryInFlightRef.current = true;
      markAutonomousAiUsed();
      markSpontaneousPcSearchDone();

      try {
        const mood = describePetMood(petSnapshot);
        const previousTopics = discoveriesRef.current.slice(0, 8).map((d) => d.topic);
        const origin = buildCuriositySearchOrigin(petSnapshot, discoveriesRef.current);
        const batteryNow = readSocialBattery();

        let topic = '';
        let learned = '';
        let traitKey: TraitKey = 'curioso';
        let traitDelta = 3;
        let usedGeminiAi = false;

        if (!isAiOfflineMode() && batteryNow.energy > AUTO_PC_BATTERY_RESERVE) {
          const res = await discoverPetKnowledge({
            petName: petSnapshot.name,
            gender: petSnapshot.gender,
            initialTemperament: petSnapshot.initialTemperament,
            affinity: petSnapshot.affinity,
            hygiene: petSnapshot.hygiene ?? 100,
            mood,
            traits: petSnapshot.traits,
            previousTopics,
            triggerObservation: origin.triggerPrompt,
            petMemoryFacts: formatPetMemoryForPrompt(petMemoryEngineRef.current),
          });
          if (res.ok && res.data.topic && res.data.learned) {
            topic = res.data.topic;
            learned = res.data.learned;
            traitKey = res.data.traitKey ?? 'curioso';
            traitDelta = res.data.traitDelta ?? 3;
            usedGeminiAi = true;
          }
        }

        if (!usedGeminiAi) {
          const fallbackFact = buildLocalCuriosityDiscovery(origin.category, previousTopics);
          topic = fallbackFact.topic;
          learned = fallbackFact.learned;
          traitKey = fallbackFact.traitKey;
          traitDelta = fallbackFact.traitDelta;
        } else {
          // Only spend 1 ⚡ from the 10-energy pool when autonomous AI succeeded (with reserve preserved)
          handleConsumeSocialBattery(1);
        }

        const newDisc: DiscoveryEntry = {
          id: `disc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          topic,
          learned,
          traitKey,
          traitDelta,
          mood,
          createdAt: Date.now(),
          howItStarted: origin.howItStarted,
          sourceCategory: origin.category,
          isAutonomous: true,
        };

        setDiscoveries((prev) => [newDisc, ...prev]);
        setGalleryTab('discoveries');
        setHasUnreadGallery(true);
        setApiErrorBanner(null);
        soundFx.playDiscovery();

        const pet = petRef.current;
        applyTraitGain(pet, traitKey, traitDelta);
        incrementPersonalityCounter(pet, 'newsAndResearch', 1);
        awardSkillXp(
          'criatividade',
          hasHappinessBoost(pet, 'mente_afiada_estante') ? Math.round(12 * 1.3) : 12,
          { x: pet.x, y: pet.y }
        );
        pet.pendingDiaryEntry = true;
        pushPetMemory(pet, `Pesquisei no PC sobre "${topic}" (puxado pela minha rotina).`);
        pushShortTermMemory(pet, {
          category: 'pesquisa',
          observation: `Pesquisei sobre "${topic}" depois de notar ${origin.category}.`,
          nextPullTopic: `transformar "${topic.slice(0, 48)}" em um desenho ou papo`,
        });
        pet.state = 'CALLING_PLAYER';
        pet.stateTimer = 4.6;
        pet.targetFurnitureId = null;
        pet.computerCooldown = 70;
        pet.isLookingAtScreen = true;
        pet.bubbleText = `Ei! Fui pesquisar "${topic}" no PC — olha o que achei!`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.0;
        completeWish('pc_research');
        persistPetSnapshot(pet);
      } finally {
        discoveryInFlightRef.current = false;
      }
    },
    [
      applyTraitGain,
      awardSkillXp,
      completeWish,
      handleConsumeSocialBattery,
      persistPetSnapshot,
    ]
  );

  const focusCameraOnPet = useCallback(() => {
    const pet = petRef.current;
    cameraRef.current.follow = true;
    cameraRef.current.x = Math.max(120, Math.min(WORLD_WIDTH - 120, pet.x));
    cameraRef.current.y = Math.max(100, Math.min(WORLD_HEIGHT - 100, pet.y));
    setCameraFollowsPet(true);
  }, []);

  const triggerFreeWillRefusal = useCallback(
    (activity: FreeWillActivity, noticeText: string) => {
      const pet = petRef.current;
      pet.secondsWithoutAttention = 0;
      pet.isLookingAtScreen = true;
      pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 2.5);
      pet.bubbleText = getFreeWillRefusalLine(pet, activity, adultModeRef.current);
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
      lastHudBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      soundFx.playPetVoice(pet.affinity < 26 ? 'grumpy' : 'happy', 2);
      addFloatingNotice(pet.x, pet.y - 34, noticeText, '#6C6054');
      setSelectedFurnitureId(null);
    },
    [addFloatingNotice, triggerHudBubble]
  );

  // 2b. Player-Suggested Computer Research (1 ⚡ Social Battery, Free Will checked BEFORE walking)
  const executePcResearchOnArrival = useCallback(
    async (computerId: string, preApproved = false) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        advanceActionQueueRef.current();
        return;
      }
      if (discoveryInFlightRef.current) {
        addFloatingNotice(pet.x, pet.y - 28, 'Já está pesquisando agora!', '#0284C7');
        advanceActionQueueRef.current();
        return;
      }

      const pcItem = furnitureRef.current.find((f) => f.id === computerId);
      if (!pcItem) {
        advanceActionQueueRef.current();
        return;
      }
      if (pcItem.isBroken) {
        addFloatingNotice(pcItem.x, pcItem.y - 28, 'PC quebrado! Conserte antes.', '#DC2626');
        advanceActionQueueRef.current();
        return;
      }
      if (houseBillStateRef.current.powerWaterCut) {
        addFloatingNotice(pet.x, pet.y - 28, 'Luz cortada! Pague a conta no Correio!', '#DC2626');
        advanceActionQueueRef.current();
        return;
      }

      if (!preApproved) {
        const freshBattery = readSocialBattery();
        setSocialBattery(freshBattery);
        if (freshBattery.energy < 1) {
          addFloatingNotice(
            pet.x,
            pet.y - 28,
            'Sem energia social (0 ⚡)!',
            '#DC2626'
          );
          advanceActionQueueRef.current();
          return;
        }

        handleConsumeSocialBattery(1);
        const accepted = rollFreeWillAcceptance();
        if (!accepted) {
          triggerFreeWillRefusal('pc', 'Recusou pesquisar (-1 ⚡)');
          advanceActionQueueRef.current();
          return;
        }
      }

      setSelectedFurnitureId(null);
      focusCameraOnPet();
      discoveryInFlightRef.current = true;

      pet.secondsWithoutAttention = 0;
      pet.targetFurnitureId = pcItem.id;
      pet.targetPlotId = null;
      pet.activeComputerActivity = 'research';
      pet.state = 'BROWSING';
      pet.stateTimer = 5.0;
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 10);
      pet.bubbleText = '🔍 Boa ideia! Vou pesquisar no PC agora!';
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      recordFurnitureUsage(pcItem.id);

      try {
        const mood = describePetMood(pet);
        const previousTopics = discoveriesRef.current.slice(0, 8).map((d) => d.topic);
        let resolvedTopic = '';
        let resolvedLearned = '';
        let traitKey: TraitKey = 'curioso';
        let traitDelta = 3;

        if (isAiOfflineMode()) {
          const localFact = buildLocalCuriosityDiscovery('pesquisa', previousTopics);
          resolvedTopic = localFact.topic;
          resolvedLearned = localFact.learned;
          traitKey = localFact.traitKey;
          traitDelta = localFact.traitDelta;
        } else {
          const res = await discoverPetKnowledge({
            petName: pet.name,
            gender: pet.gender,
            initialTemperament: pet.initialTemperament,
            affinity: pet.affinity,
            hygiene: pet.hygiene ?? 100,
            mood,
            traits: pet.traits,
            previousTopics,
            petMemoryFacts: formatPetMemoryForPrompt(petMemoryEngineRef.current),
          });

          if (!res.ok || !res.data.topic || !res.data.learned) {
            if (!res.ok && (res.code === 'NO_API_KEY' || res.code === 'INVALID_API_KEY')) {
              showSafeApiBanner(res.error);
            }
            pet.activeComputerActivity = null;
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.bubbleText = 'A internet deu uma travada agora...';
            pet.bubbleKind = 'thought';
            pet.bubbleTimer = 3.0;
            return;
          }
          resolvedTopic = res.data.topic;
          resolvedLearned = res.data.learned;
          traitKey = res.data.traitKey ?? 'curioso';
          traitDelta = res.data.traitDelta ?? 3;
        }

        const newDisc: DiscoveryEntry = {
          id: `disc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          topic: resolvedTopic,
          learned: resolvedLearned,
          traitKey,
          traitDelta,
          mood,
          createdAt: Date.now(),
          howItStarted: 'Sugestão sua para pesquisar algo novo no computador agora.',
          sourceCategory: 'pesquisa',
          isAutonomous: false,
        };

        setDiscoveries((prev) => [newDisc, ...prev]);
        pushShortTermMemory(pet, {
          category: 'pesquisa',
          observation: `Pesquisei "${resolvedTopic}" no PC por sugestão sua.`,
          nextPullTopic: `relacionar "${resolvedTopic.slice(0, 48)}" com o nosso dia`,
        });
        setGalleryTab('discoveries');
        setHasUnreadGallery(true);
        setApiErrorBanner(null);
        soundFx.playDiscovery();

        const pcInStudio =
          houseTierRef.current === 3 &&
          Boolean(pcItem && isPointInRoom(pcItem.x, pcItem.y, 'bedroom2', 3));
        applyTraitGain(pet, traitKey, pcInStudio ? traitDelta + 1 : traitDelta);
        incrementPersonalityCounter(pet, 'newsAndResearch', 1);
        const affGain = applyAffinityGain(pet, 2);
        const baseResearchXp = pcInStudio ? 18 : 12;
        awardSkillXp(
          'criatividade',
          hasHappinessBoost(pet, 'mente_afiada_estante')
            ? Math.round(baseResearchXp * 1.3)
            : baseResearchXp,
          { x: pet.x, y: pet.y }
        );
        if (pcInStudio) {
          pet.inspiration = Math.min(100, pet.inspiration + 6);
          addFloatingNotice(
            pet.x,
            pet.y - 54,
            '✨ Bônus de Foco no 2º Quarto!',
            '#7C3AED'
          );
        }
        pet.pendingDiaryEntry = true;
        const paDisc = getPlayerAddressMeta(pet.playerName, pet.playerGender);
        pushPetMemory(pet, `Pesquisei sobre "${resolvedTopic}" no PC por sugestão ${paDisc.fromPlayer}!`);
        pet.activeComputerActivity = null;
        pet.state = 'CALLING_PLAYER';
        pet.stateTimer = 4.6;
        pet.targetFurnitureId = null;
        pet.computerCooldown = 50;
        pet.isLookingAtScreen = true;
        pet.bubbleText = `Ei! Olha o que eu descobri: "${resolvedTopic}"!`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.0;
        lastSpokenBubbleRef.current = pet.bubbleText;
        addFloatingNotice(
          pet.x,
          pet.y - 34,
          `+${affGain} Afinidade · Nova Descoberta!`,
          '#0284C7'
        );
        completeWish('pc_research');
        persistPetSnapshot(pet);
      } finally {
        discoveryInFlightRef.current = false;
      }
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      awardSkillXp,
      completeWish,
      focusCameraOnPet,
      handleConsumeSocialBattery,
      persistPetSnapshot,
      recordFurnitureUsage,
      rollFreeWillAcceptance,
      showSafeApiBanner,
      triggerFreeWillRefusal,
    ]
  );

  const handleSuggestPcResearch = useCallback(
    (computerId: string) => {
      const pcItem = furnitureRef.current.find((f) => f.id === computerId);
      if (!pcItem) return;
      if (pcItem.isBroken) {
        addFloatingNotice(pcItem.x, pcItem.y - 28, 'PC quebrado! Conserte antes.', '#DC2626');
        return;
      }
      if (houseBillStateRef.current.powerWaterCut) {
        addFloatingNotice(petRef.current.x, petRef.current.y - 28, 'Luz cortada! Pague a conta no Correio!', '#DC2626');
        return;
      }
      if (discoveryInFlightRef.current) {
        addFloatingNotice(petRef.current.x, petRef.current.y - 28, 'Já está pesquisando agora!', '#0284C7');
        return;
      }
      if (!canEnqueuePreRoll('pc_research', pcItem.id, pcItem)) {
        return;
      }

      const freshBattery = readSocialBattery();
      setSocialBattery(freshBattery);
      if (freshBattery.energy < 1) {
        addFloatingNotice(petRef.current.x, petRef.current.y - 28, 'Sem energia social (0 ⚡)!', '#DC2626');
        return;
      }

      handleConsumeSocialBattery(1);
      if (!rollFreeWillAcceptance()) {
        triggerFreeWillRefusal('pc', 'Recusou pesquisar (-1 ⚡)');
        return;
      }

      enqueueActionRef.current({
        kind: 'pc_research',
        label: 'Pesquisar no PC',
        emoji: '💻',
        targetPoint: getApproachPoint(pcItem, houseTierRef.current),
        furnitureId: pcItem.id,
        preApproved: true,
      });
    },
    [
      addFloatingNotice,
      canEnqueuePreRoll,
      handleConsumeSocialBattery,
      rollFreeWillAcceptance,
      triggerFreeWillRefusal,
    ]
  );

  // 3. Hybrid Layered Secret Diary (frequent zero-cost local layer + rare milestone AI layer)
  const handleRequestDiary = useCallback(async (petSnapshot: PetState) => {
    if (diaryInFlightRef.current) {
      return;
    }
    diaryInFlightRef.current = true;

    try {
      const mood = describePetMood(petSnapshot);
      const lastArt = artworksRef.current[0]?.title ?? '';
      const lastDisc = discoveriesRef.current[0]?.topic ?? '';
      const existing = diaryEntriesRef.current;

      const milestone = detectDiaryMilestoneEvent(
        petSnapshot,
        existing,
        lastArt,
        lastDisc
      );

      let entryTitle = '';
      let entryContent = '';

      if (
        !isAiOfflineMode() &&
        milestone.isMilestone &&
        !chatActiveRef.current &&
        canUseDiaryAiLayer(milestone.signature)
      ) {
        const res = await writePetDiary({
          petName: petSnapshot.name,
          gender: petSnapshot.gender,
          playerName: petSnapshot.playerName,
          playerGender: petSnapshot.playerGender,
          age: petSnapshot.age,
          initialTemperament: petSnapshot.initialTemperament,
          petTypeLabel: petSnapshot.petTypeLabel,
          creatorTraits: getCreatorTraitLabels(petSnapshot.creatorTraits),
          mood,
          affinity: petSnapshot.affinity,
          hunger: petSnapshot.hunger,
          energy: petSnapshot.energy,
          hygiene: petSnapshot.hygiene ?? 100,
          health: petSnapshot.health,
          traits: petSnapshot.traits,
          timeOfDay: timeOfDayRef.current,
          weather: weatherRef.current,
          recentEvents: petSnapshot.recentEvents,
          lastArtwork: lastArt,
          lastDiscovery: lastDisc,
          adultMode: adultModeRef.current,
          petMemoryFacts: formatPetMemoryForPrompt(petMemoryEngineRef.current),
        });

        if (res.ok && res.data.title && res.data.content) {
          recordDiaryAiCall(milestone.signature);
          entryTitle = res.data.title;
          entryContent = res.data.content;
          setPetMemoryEngine((prev) => {
            const next = cacheAiStyleSample(prev, {
              source: 'diary',
              title: res.data.title ?? '',
              body: res.data.content ?? '',
              mood,
              objectLabel: lastArt || lastDisc || 'casa',
            });
            petMemoryEngineRef.current = next;
            return next;
          });
        }
      }

      if (!entryTitle || !entryContent) {
        const local = generateLocalDiaryEntry({
          pet: petSnapshot,
          mood,
          timeOfDay: timeOfDayRef.current,
          weather: weatherRef.current,
          lastArtwork: lastArt,
          lastDiscovery: lastDisc,
          messCount: messesRef.current.length,
          existingEntries: existing,
          petMemoryEngine: petMemoryEngineRef.current,
        });
        entryTitle = local.title;
        entryContent = local.content;
      }

      const entry: DiaryEntry = {
        id: `diary-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: entryTitle,
        content: entryContent,
        mood,
        affinityAtTime: Math.round(petSnapshot.affinity),
        createdAt: Date.now(),
      };

      setDiaryEntries((prev) => [entry, ...prev]);
      setHasUnreadDiary(true);
    } finally {
      diaryInFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    const saveOnExit = () => {
      persistPetSnapshot(petRef.current);
      persistTrashCycleState(trashCycleRef.current);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        saveOnExit();
        soundFx.setWeather(weatherRef.current);
      } else if (document.visibilityState === 'visible') {
        soundFx.resumeIfUnlocked();
        syncOfflineProgress('visibility');
      }
    };
    window.addEventListener('beforeunload', saveOnExit);
    window.addEventListener('pagehide', saveOnExit);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', saveOnExit);
      window.removeEventListener('pagehide', saveOnExit);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [persistPetSnapshot, syncOfflineProgress]);

  const runBackgroundMemoryUpdate = useCallback(
    async (recentMessages: ChatMessage[]) => {
      if (isAiOfflineMode() || memoryInFlightRef.current) return;
      memoryInFlightRef.current = true;
      try {
        const pet = petRef.current;
        const res = await summarizePetMemory({
          petName: pet.name,
          gender: pet.gender,
          playerName: pet.playerName,
          playerGender: pet.playerGender,
          initialTemperament: pet.initialTemperament,
          affinity: pet.affinity,
          currentMemory: pet.longTermMemory,
          recentMessages: recentMessages.slice(-8),
          recentEvents: pet.recentEvents.slice(0, 6),
        });
        if (res.ok && typeof res.data.longTermMemory === 'string') {
          const updated = res.data.longTermMemory.trim().slice(0, 400);
          if (updated) {
            petRef.current.longTermMemory = updated;
            persistPetSnapshot(petRef.current);
          }
        }
      } catch {
        // Silent background failure
      } finally {
        memoryInFlightRef.current = false;
      }
    },
    [persistPetSnapshot]
  );

  // Contextual opening greeting when clicking Conversar
  const handleToggleChat = useCallback(() => {
    setChatOpen((wasOpen) => {
      const nextOpen = !wasOpen;
      if (nextOpen) {
        dismissScreenApproach();
        const now = Date.now();
        const pet = petRef.current;
        const furn = furnitureRef.current;
        const wateredPots = furn.filter(
          (f) => isIndoorPotFurniture(f.type) && now < (indoorPotCooldownRef.current[f.id] ?? 0)
        ).length;
        const wateredPlots = gardenPlotsRef.current.filter((p) => p.watered).length;
        const comfortNow = computeHouseComfortIndex({
          furniture: furn,
          houseTier: houseTierRef.current,
          roomFloors: roomFloorsRef.current,
          messCount: messesRef.current.length,
          dirtyDishes: dirtyDishesRef.current,
          wateredIndoorPotsCount: wateredPots,
          wateredGardenPlotsCount: wateredPlots,
          unlockedHappinessRewards: pet.unlockedHappinessRewards,
        });
        const brokenFurnitureNames = furn
          .filter((f) => f.isBroken)
          .map((f) => FURNITURE_CATALOG[f.type].shortName);

        const contextual = buildContextualConversationLine(pet, {
          weather: weatherRef.current,
          timeOfDay: timeOfDayRef.current,
          messCount: messesRef.current.length,
          dirtyDishes: dirtyDishesRef.current,
          brokenFurnitureNames,
          houseComfort: comfortNow,
          utilitiesCut: houseBillStateRef.current.powerWaterCut,
          suppressMessAlert: now < sinkComplaintEndRef.current,
        });

        const prevGreeting = lastContextualGreetingRef.current;
        const shouldAppend =
          !prevGreeting ||
          prevGreeting.tag !== contextual.tag ||
          now - prevGreeting.at > 35_000;

        if (shouldAppend) {
          lastContextualGreetingRef.current = { tag: contextual.tag, at: now };
          if (contextual.tag.startsWith('mess_')) {
            const endAt = now + SINK_COMPLAINT_COOLDOWN_MS;
            sinkComplaintEndRef.current = endAt;
            try {
              localStorage.setItem(STORAGE_KEYS.SINK_COMPLAINT_COOLDOWN_END, String(endAt));
            } catch {
              // Ignore storage quota errors
            }
          }
          const greetingMsg: ChatMessage = {
            id: `msg-ctx-${now}-${Math.random().toString(36).slice(2, 6)}`,
            sender: 'pet',
            text: contextual.text,
            createdAt: now,
          };
          appendChatMessageUnique(greetingMsg);
          if (pet.state !== 'WORKING' && pet.state !== 'SLEEPING') {
            pet.bubbleText =
              contextual.text.length > 74
                ? `${contextual.text.slice(0, 71)}...`
                : contextual.text;
            pet.bubbleKind = 'speech';
            pet.bubbleTimer = 4.2;
            lastSpokenBubbleRef.current = pet.bubbleText;
          }
        }
      }
      return nextOpen;
    });
  }, [appendChatMessageUnique, dismissScreenApproach]);

  // 4. Direct Memory Chat Handler (1 ⚡ Social Battery per reply, +2+ affinity)
  const handleSendChatMessage = useCallback(
    async (text: string, options?: { questionedDiscovery?: DiscoveryEntry }) => {
      const freshBattery = readSocialBattery();
      setSocialBattery(freshBattery);
      if (freshBattery.energy < 1) {
        return;
      }

      const userMsg: ChatMessage = {
        id: `msg-${Date.now()}-u`,
        sender: 'user',
        text,
        createdAt: Date.now(),
      };
      if (sentChatCountRef.current === null) {
        sentChatCountRef.current = chatMessages.filter((m) => m.sender === 'user').length;
      }
      sentChatCountRef.current += 1;
      const shouldSummarizeMemory = sentChatCountRef.current % 8 === 0;

      appendChatMessageUnique(userMsg);
      setChatError(null);
      setChatSending(true);

      try {
        const now = Date.now();
        const pet = petRef.current;
        pet.secondsWithoutAttention = 0;
        lastDirectPetContactAtRef.current = now;
        const mood = describePetMood(pet);
        const recentArtTitles = artworksRef.current.slice(0, 5).map((art) => art.title);
        const recentDiscoveryTitles = discoveriesRef.current
          .slice(0, 5)
          .map((disc) => disc.topic);
        const shortTermMemoryStrings = sanitizeShortTermMemories(pet.shortTermMemories)
          .slice(0, 5)
          .map((m) => `${m.observation} -> ${m.nextPullTopic}`);

        const furn = furnitureRef.current;
        const wateredPots = furn.filter(
          (f) => isIndoorPotFurniture(f.type) && now < (indoorPotCooldownRef.current[f.id] ?? 0)
        ).length;
        const wateredPlots = gardenPlotsRef.current.filter((p) => p.watered).length;
        const comfortNow = computeHouseComfortIndex({
          furniture: furn,
          houseTier: houseTierRef.current,
          roomFloors: roomFloorsRef.current,
          messCount: messesRef.current.length,
          dirtyDishes: dirtyDishesRef.current,
          wateredIndoorPotsCount: wateredPots,
          wateredGardenPlotsCount: wateredPlots,
        });
        const brokenItems = furn
          .filter((f) => f.isBroken)
          .slice(0, 5)
          .map((f) => FURNITURE_CATALOG[f.type].shortName);
        const acquiredTraits = getAcquiredTraitLabels({
          traits: pet.traits,
          skills: pet.skills,
          personalityCounters: pet.personalityCounters,
          workCount: pet.workCount,
          gender: pet.gender,
        });

        if (pet.diaryApologyBlockedUntil && now >= pet.diaryApologyBlockedUntil) {
          pet.diaryApologyBlockedUntil = undefined;
          pet.diaryApologyEligible = true;
        }
        const diaryApologyMeta = getPetDiaryApologyMeta(pet, now);

        let replyText = '';
        let replyAffinityDelta = 2;
        let replyNextResistance = pet.chatResistance ?? (pet.affinity <= 0 ? 100 : 0);
        let replyToneNote: string | undefined;
        let replyDiaryForgiven = false;
        let replyTraitKey: TraitKey | undefined;
        let replyTraitDelta = 0;

        if (isAiOfflineMode()) {
          const localChat = buildLocalChatReply({
            message: text,
            petName: pet.name,
            gender: pet.gender,
            playerName: pet.playerName,
            playerGender: pet.playerGender,
            age: pet.age,
            initialTemperament: pet.initialTemperament,
            petTypeLabel: pet.petTypeLabel,
            creatorTraits: pet.creatorTraits,
            affinity: pet.affinity,
            chatResistance: replyNextResistance,
            diaryApologyStatus: diaryApologyMeta.status,
            diaryApologyBlockedRemainingMin: diaryApologyMeta.blockedRemainingMin,
            hunger: pet.hunger,
            energy: pet.energy,
            hygiene: pet.hygiene ?? 100,
            isGrumpy: pet.grumpyTimer > 0 || pet.affinity < 26 || (pet.hygiene ?? 100) < 25,
            adultMode: adultModeRef.current,
            questionedDiscovery: options?.questionedDiscovery,
          });
          replyText = localChat.reply;
          replyAffinityDelta = localChat.affinityDelta;
          replyNextResistance = localChat.nextResistance;
          replyToneNote = localChat.toneNote;
          replyDiaryForgiven = Boolean(localChat.diaryForgiven);
          replyTraitKey = localChat.traitKey;
          replyTraitDelta = localChat.traitDelta;
        } else {
          const res = await chatWithPet({
            message: text,
            petName: pet.name,
            gender: pet.gender,
            playerName: pet.playerName,
            playerGender: pet.playerGender,
            age: pet.age,
            initialTemperament: pet.initialTemperament,
            petTypeLabel: pet.petTypeLabel,
            creatorTraits: getCreatorTraitLabels(pet.creatorTraits),
            mood,
            affinity: pet.affinity,
            chatResistance: replyNextResistance,
            diaryApologyStatus: diaryApologyMeta.status,
            diaryApologyBlockedRemainingMin: diaryApologyMeta.blockedRemainingMin,
            hunger: pet.hunger,
            energy: pet.energy,
            hygiene: pet.hygiene ?? 100,
            health: pet.health,
            isGrumpy: pet.grumpyTimer > 0 || pet.affinity < 26 || (pet.hygiene ?? 100) < 25,
            weather: weatherRef.current,
            timeOfDay: timeOfDayRef.current,
            bathroomUrgency: Math.round(pet.bathroomUrgency ?? 0),
            embarrassedTimer: Math.round(pet.embarrassedTimer ?? 0),
            messCount: messesRef.current.length,
            dirtyDishes: dirtyDishesRef.current,
            houseComfortScore: comfortNow.score,
            houseComfortLabel: comfortNow.label,
            brokenItems,
            acquiredTraits,
            longTermMemory: pet.longTermMemory,
            shortTermMemories: shortTermMemoryStrings,
            questionedDiscovery: options?.questionedDiscovery
              ? {
                  topic: options.questionedDiscovery.topic,
                  learned: options.questionedDiscovery.learned,
                  howItStarted: options.questionedDiscovery.howItStarted,
                }
              : undefined,
            recentArtTitles,
            recentDiscoveryTitles,
            recentEvents: pet.recentEvents.slice(0, 4),
            history: chatMessages.slice(-6),
            adultMode: adultModeRef.current,
            petMemoryFacts: formatPetMemoryForPrompt(petMemoryEngineRef.current),
          });

          if (!res.ok || !res.data.reply) {
            if (
              options?.questionedDiscovery &&
              !res.ok &&
              (res.code === 'NO_API_KEY' || res.code === 'INVALID_API_KEY')
            ) {
              const localReply = buildLocalQuestionReply(pet, options.questionedDiscovery);
              const fallbackMsg: ChatMessage = {
                id: `msg-${Date.now()}-p`,
                sender: 'pet',
                text: localReply,
                createdAt: Date.now(),
              };
              appendChatMessageUnique(fallbackMsg);
              soundFx.playChatReply();
              pet.bubbleText = localReply.length > 72 ? `${localReply.slice(0, 69)}...` : localReply;
              pet.bubbleKind = 'speech';
              pet.bubbleTimer = 4.5;
              return;
            }
            const errText = res.ok
              ? 'Seu pet ficou pensativo e não concluiu a resposta. Tente novamente!'
              : res.error;
            setChatError(errText);
            if (!res.ok && (res.code === 'NO_API_KEY' || res.code === 'INVALID_API_KEY')) {
              showSafeApiBanner(errText);
            }
            return;
          }

          replyText = res.data.reply;
          replyAffinityDelta = res.data.affinityDelta ?? 2;
          replyNextResistance =
            typeof res.data.nextResistance === 'number'
              ? Math.max(0, Math.min(100, res.data.nextResistance))
              : replyNextResistance;
          replyToneNote = res.data.toneNote;
          replyDiaryForgiven = Boolean(res.data.diaryForgiven);
          replyTraitKey = res.data.traitKey;
          replyTraitDelta = res.data.traitDelta ?? 0;
        }

        handleConsumeSocialBattery(1);

        const prevAff = pet.affinity;
        pet.chatResistance = replyNextResistance;
        let affDelta = 0;
        if (replyAffinityDelta < 0) {
          pet.affinity = Number(Math.max(0, prevAff + replyAffinityDelta).toFixed(2));
          affDelta = Number((pet.affinity - prevAff).toFixed(2));
          if (pet.affinity <= 0) {
            pet.chatResistance = Math.max(pet.chatResistance ?? 0, 80);
            pet.grumpyTimer = Math.max(pet.grumpyTimer ?? 0, 20);
          }
        } else if (replyAffinityDelta > 0) {
          if (diaryApologyMeta.status === 'eligible' || replyDiaryForgiven) {
            pet.affinity = Number(Math.min(100, prevAff + replyAffinityDelta).toFixed(2));
            affDelta = Number((pet.affinity - prevAff).toFixed(2));
          } else if (prevAff <= 0 || (replyNextResistance <= 30 && prevAff < 22)) {
            const directGain = Math.min(20 - prevAff, replyAffinityDelta);
            const appliedGain = Math.max(0.5, directGain > 0 ? directGain : Math.min(4, replyAffinityDelta));
            pet.affinity = Number(Math.min(100, prevAff + appliedGain).toFixed(2));
            affDelta = Number((pet.affinity - prevAff).toFixed(2));
          } else {
            affDelta = applyAffinityGain(pet, replyAffinityDelta);
          }
        }

        const paChatMem = getPlayerAddressMeta(pet.playerName, pet.playerGender);
        if (replyDiaryForgiven) {
          pet.diaryApologyEligible = false;
          pet.diaryApologyBlockedUntil = undefined;
          pet.grumpyTimer = 0;
          pet.happyEyesTimer = Math.max(pet.happyEyesTimer ?? 0, 4);
          pushPetMemory(pet, `Perdoei ${paChatMem.nameWithArticle} após o pedido de desculpas pelo diário.`);
        }

        const petMsg: ChatMessage = {
          id: `msg-${Date.now()}-p`,
          sender: 'pet',
          text: replyText,
          createdAt: Date.now(),
          affinityDelta: affDelta,
          toneNote: replyToneNote,
        };
        appendChatMessageUnique(petMsg);
        setChatError(null);
        setApiErrorBanner(null);
        soundFx.playChatReply();
        setPetMemoryEngine((prev) => {
          const next = cacheAiStyleSample(prev, {
            source: 'chat',
            body: replyText,
            mood,
            speechCategory: pet.grumpyTimer > 0 ? 'bronca_sujeira' : 'humor_alto',
          });
          petMemoryEngineRef.current = next;
          return next;
        });

        if (replyTraitKey && replyTraitDelta) {
          applyTraitGain(pet, replyTraitKey, replyTraitDelta);
        }
        incrementPersonalityCounter(pet, 'affectionAndCare', 1);
        if (pet.grumpyTimer > 0 && replyAffinityDelta > 0) {
          pet.grumpyTimer = Math.max(0, pet.grumpyTimer - (replyNextResistance <= 25 ? 18 : 8));
        }
        if (affDelta > 0) {
          addFloatingNotice(
            pet.x,
            pet.y - 34,
            `+${affDelta >= 1 ? Math.round(affDelta) : affDelta.toFixed(1)} Afinidade`,
            '#EC4899'
          );
        } else if (affDelta < 0) {
          addFloatingNotice(
            pet.x,
            pet.y - 34,
            `${Math.round(affDelta)} Afinidade`,
            '#DC2626'
          );
        }
        pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + (affDelta >= 0 ? 14 : 4));
        const updatedApologyMeta = getPetDiaryApologyMeta(pet, Date.now());
        pushPetMemory(pet, `Conversei ${paChatMem.withPlayer} sobre: "${text.slice(0, 50)}"`);
        setHudStats((prev) => ({
          ...prev,
          affinity: pet.affinity,
          socialNeed: pet.socialNeed ?? 78,
          chatResistance: pet.chatResistance ?? 0,
          diaryApologyStatus: updatedApologyMeta.status,
          diaryApologyBlockedUntil: updatedApologyMeta.blockedUntil,
          grumpyTimer: pet.grumpyTimer,
          personalityCounters: sanitizePersonalityCounters(pet.personalityCounters),
          recentEvents: [...pet.recentEvents],
        }));
        persistPetSnapshot(pet);
        pet.pendingDiaryEntry = true;

        pet.bubbleText =
          replyText.length > 72 ? `${replyText.slice(0, 69)}...` : replyText;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 4.2;

        if (
          activeScene === 'home' &&
          pet.state !== 'WORKING' &&
          pet.state !== 'SLEEPING' &&
          pet.state !== 'USING_TOILET' &&
          pet.state !== 'BATHING'
        ) {
          triggerScreenApproachRef.current?.('approach_no_knock', 'reactive_speech', {
            customText: replyText,
            customTone: pet.grumpyTimer > 0 || pet.affinity < 30 ? 'grumpy' : 'funny',
            customLineId: `chat_${Date.now()}`,
            actionKind: 'acknowledge',
          });
        }

        if (shouldSummarizeMemory && !isAiOfflineMode()) {
          void runBackgroundMemoryUpdate([...chatMessages.slice(-6), userMsg, petMsg]);
        }
      } catch {
        setChatError('Seu pet se distraiu por um momento. Tente enviar novamente!');
      } finally {
        setChatSending(false);
      }
    },
    [
      activeScene,
      addFloatingNotice,
      appendChatMessageUnique,
      applyAffinityGain,
      applyTraitGain,
      chatMessages,
      handleConsumeSocialBattery,
      incrementPersonalityCounter,
      runBackgroundMemoryUpdate,
      showSafeApiBanner,
    ]
  );

  const handleQuestionDiscovery = useCallback(
    (disc: DiscoveryEntry) => {
      setGalleryOpen(false);
      setChatOpen(true);
      const questionText = `Por que você pesquisou sobre "${disc.topic}"? Me conta como chegou nisso!`;
      const freshBattery = readSocialBattery();
      setSocialBattery(freshBattery);
      if (freshBattery.energy >= 1) {
        void handleSendChatMessage(questionText, { questionedDiscovery: disc });
        return;
      }
      const now = Date.now();
      const pet = petRef.current;
      appendChatMessageUnique({
        id: `msg-${now}-qu`,
        sender: 'user',
        text: questionText,
        createdAt: now,
      });
      const localReply = buildLocalQuestionReply(pet, disc);
      appendChatMessageUnique({
        id: `msg-${now + 1}-qp`,
        sender: 'pet',
        text: localReply,
        createdAt: now + 1,
      });
      soundFx.playChatReply();
      pet.bubbleText = localReply.length > 72 ? `${localReply.slice(0, 69)}...` : localReply;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.6;
    },
    [appendChatMessageUnique, handleSendChatMessage]
  );

  // Main 60 FPS Simulation & Canvas Render Loop
  useEffect(() => {
    let animId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let gardenSyncAccum = 0;
    let happinessSyncAccum = 0;
    let saveAccum = 0;
    let trashCycleSaveAccum = 0;
    let dustAccum = 0;

    const tick = (now: number) => {
      const dtReal = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      const nowMs = Date.now();
      if (timeScaleRef.current === 0) {
        const pausedDeltaMs = dtReal * 1000;
        const p = petRef.current;
        if (p.workStartTime) p.workStartTime += pausedDeltaMs;
        if (p.workEndTime) p.workEndTime += pausedDeltaMs;
        if (p.sleepEndTime) p.sleepEndTime += pausedDeltaMs;
        if (
          gardenPlotsRef.current.some(
            (plot) => plot.seed && plot.watered && plot.stage < 3 && plot.growthEndTime
          )
        ) {
          gardenPlotsRef.current = gardenPlotsRef.current.map((plot) =>
            plot.seed && plot.watered && plot.stage < 3 && plot.growthEndTime
              ? { ...plot, growthEndTime: plot.growthEndTime + pausedDeltaMs }
              : plot
          );
        }
      } else {
        // Persistent accumulated active play-time counter for Indoor Trash Can (30 active minutes)
        if (!creatorOpenRef.current) {
          const curTrash = trashCycleRef.current;
          if (!curTrash.indoorFull) {
            const nextSecs = curTrash.activeSecondsAccumulated + dtReal;
            if (nextSecs >= TRASH_CYCLE_ACTIVE_SECONDS) {
              const filledState: TrashCycleState = {
                ...curTrash,
                activeSecondsAccumulated: TRASH_CYCLE_ACTIVE_SECONDS,
                indoorFull: true,
              };
              trashCycleRef.current = filledState;
              setTrashCycle(filledState);
              persistTrashCycleState(filledState);
              trashCycleSaveAccum = 0;
              if (activeSceneRef.current === 'home') {
                const trashBin = getIndoorTrashFurniture(furnitureRef.current);
                addFloatingNotice(
                  trashBin?.x ?? 780,
                  (trashBin?.y ?? 500) - 26,
                  '🗑️ Lixeira interna cheia! Leve o lixo lá fora.',
                  '#D97706'
                );
              }
            } else {
              trashCycleRef.current = {
                ...curTrash,
                activeSecondsAccumulated: nextSecs,
              };
              trashCycleSaveAccum += dtReal;
              if (trashCycleSaveAccum >= 5) {
                trashCycleSaveAccum = 0;
                persistTrashCycleState(trashCycleRef.current);
              }
            }
          }
        }

        // Advance watered backyard garden plots via real-time timestamps
        let stageChanged = false;
        let anyGrowing = false;
        const nextPlots = gardenPlotsRef.current.map((plot) => {
          if (!plot.seed || !plot.watered || plot.stage >= 3) return plot;
          anyGrowing = true;
          const info = SEED_CATALOG[plot.seed];
          const totalMs = info.growthSeconds * 1000;
        let endTime =
          plot.growthEndTime ?? nowMs + Math.max(0, 1 - plot.growthProgress) * totalMs;
        if (timeScaleRef.current > 1) {
          endTime -= dtReal * (timeScaleRef.current - 1) * 1000;
        }
        const nextProgress = Math.min(
          1,
          Math.max(plot.growthProgress, 1 - Math.max(0, endTime - nowMs) / totalMs)
        );
        const nextStage: 0 | 1 | 2 | 3 =
          nextProgress >= 1 ? 3 : nextProgress >= 0.5 ? 2 : 1;
        if (nextStage !== plot.stage) {
          stageChanged = true;
          if (nextStage === 3) {
            addFloatingNotice(plot.x, plot.y - 26, 'Pronto para colher!', '#16A34A');
          }
        }
        return {
          ...plot,
          growthProgress: nextProgress,
          stage: nextStage,
          watered: nextStage < 3,
          growthEndTime: nextStage < 3 ? endTime : undefined,
        };
      });
      if (anyGrowing) {
        gardenPlotsRef.current = nextPlots;
        gardenSyncAccum += dtReal;
        if (stageChanged || gardenSyncAccum >= 0.5) {
          gardenSyncAccum = 0;
          setGardenPlots(nextPlots);
        }
      }

      if (wishCycleRefillAtRef.current > 0 && nowMs >= wishCycleRefillAtRef.current) {
        wishCycleRefillAtRef.current = 0;
        if (dailyWishesRef.current.length < 3) {
          refreshDailyWishes(dailyWishesRef.current, 3, recentCompletedWishKindsRef.current);
        }
      }

      const wateredIndoorPotsCount = furnitureRef.current.filter(
        (f) => isIndoorPotFurniture(f.type) && nowMs < (indoorPotCooldownRef.current[f.id] ?? 0)
      ).length;
      const wateredGardenPlotsCount = gardenPlotsRef.current.filter((p) => p.watered).length;
      const currentComfort = computeHouseComfortIndex({
        furniture: furnitureRef.current,
        houseTier: houseTierRef.current,
        roomFloors: roomFloorsRef.current,
        messCount: messesRef.current.length,
        dirtyDishes: dirtyDishesRef.current,
        wateredIndoorPotsCount,
        wateredGardenPlotsCount,
      });

      const autoAiBlocked = !canRunAutonomousAi() || !canRunSpontaneousPcSearch();
      const autoPaintAllowed = canRunAutonomousPaint();
      const prevPetState = petRef.current.state;
      const isPetOutInCity =
        petCityLocationRef.current !== 'home' && !returningHomeFromGateRef.current;
      const pauseIndoorWandering =
        petRef.current.state !== 'WORKING' &&
        (isPetOutInCity ||
          shopOpenRef.current ||
          workGateOpenRef.current ||
          activeSceneRef.current !== 'home');

      if (pauseIndoorWandering) {
        const pausedPet = petRef.current;
        pausedPet.vx = 0;
        pausedPet.vy = 0;
        if (pausedPet.bubbleTimer > 0) {
          pausedPet.bubbleTimer = Math.max(0, pausedPet.bubbleTimer - dtReal);
          if (pausedPet.bubbleTimer <= 0) {
            pausedPet.bubbleText = null;
          }
        }
      } else {
        stepPetSimulation(
        petRef.current,
        furnitureRef.current,
        gardenPlotsRef.current,
        coinsRef.current,
        dtReal,
        timeScaleRef.current,
        timeOfDayRef.current,
        weatherRef.current,
        paintInFlightRef.current || chatActiveRef.current,
        discoveryInFlightRef.current || chatActiveRef.current || autoAiBlocked,
        diaryInFlightRef.current || chatActiveRef.current,
        {
          onConsumeFood: (furnitureId) => {
            const updated = furnitureRef.current.map((item) =>
              item.id === furnitureId
                ? { ...item, foodStock: Math.max(0, item.foodStock - 1) }
                : item
            );
            furnitureRef.current = updated;
            setFurniture(updated);
          },
          onExtremeFridgeRaid: (fridgeId) => {
            const pickedId = pickFirstAvailableFoodId(fridgeInventoryRef.current);
            if (pickedId) {
              const nextInv: FridgeInventory = {
                ...fridgeInventoryRef.current,
                [pickedId]: Math.max(0, (fridgeInventoryRef.current[pickedId] || 0) - 1),
              };
              fridgeInventoryRef.current = nextInv;
              setFridgeInventory(nextInv);
              syncFridgeFoodStock(nextInv);
            }
            if (fridgeId) {
              recordFurnitureUsage(fridgeId);
            }
            incrementDirtyDishes(1);
            addFloatingNotice(
              petRef.current.x,
              petRef.current.y - 36,
              '-10 Afinidade · Assaltou a geladeira!',
              '#DC2626'
            );
          },
          onHarvestPlot: (plotId, seed) => {
            const targetPlot = gardenPlotsRef.current.find((p) => p.id === plotId);
            const updated = gardenPlotsRef.current.map((p) =>
              p.id === plotId
                ? { ...p, seed: null, stage: 0 as const, watered: false, growthProgress: 0 }
                : p
            );
            gardenPlotsRef.current = updated;
            setGardenPlots(updated);
            const hasLuckyHarvest = hasHappinessBoost(petRef.current, 'sorte_grande_bairro');
            const goldenCoins = hasLuckyHarvest ? Math.round(140 * 1.15) : 140;
            const veggieQty = hasLuckyHarvest && Math.random() < 0.25 ? 2 : 1;
            if (seed === 'golden') {
              setCoins((c) => {
                const next = c + goldenCoins;
                coinsRef.current = next;
                return next;
              });
              soundFx.playCoin();
            } else if (seed === 'carrot' || seed === 'tomato') {
              const nextPantry: PantryInventory = {
                ...pantryRef.current,
                garden_veggie: (pantryRef.current.garden_veggie || 0) + veggieQty,
              };
              pantryRef.current = nextPantry;
              setPantry(nextPantry);
            }
            awardSkillXp('jardinagem', 12, targetPlot);
            applyAffinityGain(petRef.current, 1.5);
            incrementPersonalityCounter(petRef.current, 'workAndChores', 1);
            if (targetPlot) {
              addFloatingNotice(
                targetPlot.x,
                targetPlot.y - 26,
                seed === 'golden'
                  ? `+${goldenCoins} moedas (Fruto Dourado)!`
                  : seed === 'sunflower'
                    ? '+Inspiração!'
                    : `+${veggieQty} 🥕 Legume da Horta!`,
                seed === 'golden' || seed === 'sunflower' ? '#D97706' : '#16A34A'
              );
            }
            completeWish('garden_care');
          },
          onFinishWork: (rewardCoins, gigTitle, xpReward, startedAtMs) => {
            const finishNowMs = Date.now();
            setPetCityLocation('home');
            petCityLocationRef.current = 'home';
            setCityMapPetPos({ x: CITY_HOUSES[0].doorX, y: CITY_HOUSES[0].doorY });
            const wp = petRef.current;
            const shiftStartMs = startedAtMs ?? wp.workStartTime ?? finishNowMs;
            wp.secondsWithoutAttention = 0;
            lastDirectPetContactAtRef.current = finishNowMs;
            const spawn = getGateExitSpawn();
            wp.x = spawn.x;
            wp.y = spawn.y;
            wp.path = buildReturnFromGatePath(houseTierRef.current, furnitureRef.current);
            wp.state = 'WALKING_TO_OBJECT';
            returningHomeFromGateRef.current = true;
            gateSwingUntilRef.current = finishNowMs + 1600;
            setCoins((c) => {
              const next = c + rewardCoins;
              coinsRef.current = next;
              return next;
            });
            soundFx.playCoin();
            const finishedTrackId = resolveShiftCareerTrackId(gigTitle);
            activeCareerTrackRef.current = null;
            try {
              localStorage.removeItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
            } catch {
              // Ignore storage quota errors
            }
            if (finishedTrackId) {
              const trackDef = CAREER_TRACK_DEFINITIONS[finishedTrackId];
              const baseState = careerProgressRef.current;
              const prevTrack = baseState.tracks[finishedTrackId];
              const attended = recordCareerAttendance(baseState, finishedTrackId, [
                getCareerLocalDayKey(shiftStartMs),
                getCareerLocalDayKey(finishNowMs),
              ]);
              let nextState: CareerProgressState = {
                ...attended,
                tracks: {
                  ...attended.tracks,
                  [finishedTrackId]: {
                    ...prevTrack,
                    xp: prevTrack.xp + xpReward,
                    shiftsCompleted: prevTrack.shiftsCompleted + 1,
                  },
                },
              };
              const evalRes = evaluateCareerTrack(finishedTrackId, {
                careerProgress: nextState,
                bookProgress: bookProgressRef.current,
                skills: sanitizePetSkills(wp.skills),
                hasComputer: furnitureRef.current.some((f) => isComputerFurniture(f.type)),
                hasMiniLab: furnitureRef.current.some((f) => isMiniLabFurniture(f.type)),
                hasBookshelf: furnitureRef.current.some((f) => isBookshelfFurniture(f.type)),
                totalWorkShifts: wp.workCount ?? 0,
              });
              if (evalRes.canPromote && evalRes.nextLevel && evalRes.nextRoleTitle) {
                const nextLevel = evalRes.nextLevel;
                const nextTitle = evalRes.nextRoleTitle;
                nextState = {
                  ...nextState,
                  tracks: {
                    ...nextState.tracks,
                    [finishedTrackId]: {
                      ...nextState.tracks[finishedTrackId],
                      level: nextLevel,
                    },
                  },
                };
                wp.careerLevel = Math.max(wp.careerLevel ?? 1, nextLevel) as 1 | 2 | 3 | 4 | 5;
                setHudStats((prev) => ({
                  ...prev,
                  careerLevel: Math.max(prev.careerLevel, nextLevel) as 1 | 2 | 3 | 4 | 5,
                }));
                soundFx.playPromotion();
                wp.happyEyesTimer = Math.max(wp.happyEyesTimer, 3.0);
                wp.bubbleText = `🚀 Fui promovido para ${nextTitle} (Nível ${nextLevel})!`;
                wp.bubbleKind = 'speech';
                wp.bubbleTimer = 5.0;
                lastSpokenBubbleRef.current = wp.bubbleText;
                setCareerCelebrationBanner({
                  kind: 'promoted',
                  trackId: finishedTrackId,
                  venueTitle: trackDef.venueTitle,
                  trackLabel: trackDef.trackLabel,
                  roleTitle: nextTitle,
                  level: nextLevel,
                  emoji: trackDef.emoji,
                  accentColor: trackDef.accentColor,
                  payMultiplier: getTrackPayMultiplier(nextLevel),
                  message: `${wp.name} brilhou no expediente e foi promovido(a) para ${nextTitle} (Nível ${nextLevel})!`,
                });
                recordPetMemoryFact({
                  category: 'career',
                  text: `Promoção automática para ${nextTitle} (Nível ${nextLevel}) em ${trackDef.trackLabel}!`,
                  tags: [finishedTrackId, `nivel_${nextLevel}`],
                });
              }
              careerProgressRef.current = nextState;
              setCareerProgress(nextState);
              recordPetMemoryFact({
                category: 'career',
                text: `Concluí turno de ${trackDef.trackLabel} (${gigTitle}) e ganhei +${xpReward} XP na carreira.`,
                tags: [finishedTrackId, trackDef.trackLabel],
              });
            } else {
              awardWorkXpAndCheckPromotion(xpReward);
            }
            incrementPersonalityCounter(petRef.current, 'workAndChores', 1);
            completeWish('work_shift');
            addFloatingNotice(
              WORK_GATE.approachX,
              WORK_GATE.approachY - 30,
              `+${rewardCoins} moedas · +${xpReward} XP`,
              '#D97706'
            );
            pushPetMemory(
              petRef.current,
              `Voltei do trabalho (${gigTitle}) e ganhei +${rewardCoins} moedas!`
            );
          },
          onFinishBath: (_bathType, stats) => {
            completeWish('relaxing_bath');
            const p = petRef.current;
            const tags: string[] = [`+${stats.hygieneGain}% Higiene`];
            if (stats.funGain > 0) tags.push(`+${stats.funGain}% Diversão`);
            if (stats.happinessGain > 0) tags.push(`+${stats.happinessGain} Felicidade`);
            if (stats.energyGain > 0) tags.push(`+${stats.energyGain}% Energia`);
            addFloatingNotice(p.x, p.y - 34, `🛁 ${tags.join(' · ')}`, '#0284C7');
            setHudStats((prev) => ({
              ...prev,
              hygiene: p.hygiene,
              mentalEnergy: p.mentalEnergy,
              energy: p.energy,
              happinessPoints: p.happinessPoints ?? 0,
              unlockedHappinessRewards: p.unlockedHappinessRewards ?? prev.unlockedHappinessRewards,
              affinity: p.affinity,
              mood: describePetMood(p),
            }));
          },
          onFinishToilet: () => {
            completeWish('use_toilet');
          },
          onPlayBathWater: (mode) => {
            soundFx.playBathWater(mode);
          },
          onPlayToiletFlush: () => {
            soundFx.playToiletFlush();
          },
          onFurnitureUsed: (furnitureId) => {
            const brokePrimary = recordFurnitureUsage(furnitureId);
            const usedFurn = furnitureRef.current.find((f) => f.id === furnitureId);
            if (
              usedFurn &&
              isBedFurniture(usedFurn.type) &&
              (timeOfDayRef.current === 'night' || timeOfDayRef.current === 'dusk')
            ) {
              const activeLamp = furnitureRef.current.find(
                (f) =>
                  (f.type === 'nightstand_lamp' || f.type === 'floor_lamp') && !f.isBroken
              );
              if (activeLamp) {
                recordFurnitureUsage(activeLamp.id, { suppressRepairModal: brokePrimary });
              }
            }
          },
          onStartPainting: (snapshot) => {
            void handleRequestArtwork(snapshot);
          },
          onStartDiscovery: (snapshot) => {
            void handleRequestDiscovery(snapshot);
          },
          onStartDiary: (snapshot) => {
            void handleRequestDiary(snapshot);
          },
          onPlayEatSound: () => {
            soundFx.playEat();
          },
          onPlayKickSound: () => {
            soundFx.playKick();
          },
          onFinishEating: () => {
            incrementDirtyDishes(1);
          },
          onBathroomAccident: (x, y, hygieneLoss, affinityLoss) => {
            const puddle: MessSpot = {
              id: `mess_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              x: Math.round(x),
              y: Math.round(y + 12),
              kind: 'spill',
              createdAt: Date.now(),
            };
            const nextMesses = [...messesRef.current, puddle].slice(-3);
            messesRef.current = nextMesses;
            setMesses(nextMesses);
            lastMessSpawnAtRef.current = Date.now();
            try {
              localStorage.setItem(STORAGE_KEYS.MESSES, JSON.stringify(nextMesses));
            } catch {
              // Ignore quota errors
            }
            soundFx.playStartle();
            addFloatingNotice(
              x,
              y - 36,
              `💧 Acidente! -${hygieneLoss}% Higiene · -${affinityLoss} Afinidade`,
              '#DC2626'
            );
            triggerHudBubble(
              petRef.current.bubbleText || 'Ai, que vergonha!! Não deu tempo de ir ao banheiro... 😳💧',
              'speech'
            );
            triggerScreenApproachRef.current?.('approach_no_knock', 'reactive_speech', {
              customText:
                petRef.current.bubbleText ||
                'Ai, que vergonha!! Não deu tempo de ir ao banheiro... 😳💧',
              customTone: 'serious',
              customLineId: `accident_${nowMs}`,
              actionKind: 'acknowledge',
            });
            setHudStats((prev) => ({
              ...prev,
              hygiene: petRef.current.hygiene,
              affinity: petRef.current.affinity,
              bathroomUrgency: 0,
              embarrassedTimer: petRef.current.embarrassedTimer ?? 90,
              mood: describePetMood(petRef.current),
            }));
          },
          onIdleAffinityDecay: (loss) => {
            addFloatingNotice(
              petRef.current.x,
              petRef.current.y - 34,
              `-${loss} Afinidade (sem atenção)`,
              '#DC2626'
            );
          },
          onMusicSessionTick: (xpGain, family) => {
            const musicLvl = getSkillProgress(petRef.current.skills?.musica ?? 0).level;
            soundFx.playInstrumentAutonomousPhrase(family, musicLvl);
            awardSkillXp('musica', xpGain, petRef.current);
            setCareerProgress((prev) => {
              const nextXp = (prev.instrumentMasteryXp[family] ?? 0) + 4;
              const next: CareerProgressState = {
                ...prev,
                instrumentMasteryXp: {
                  ...prev.instrumentMasteryXp,
                  [family]: nextXp,
                },
              };
              careerProgressRef.current = next;
              return next;
            });
          },
          onPlayWaterSound: () => {
            soundFx.playWater();
          },
          onQueuedActionArrived: (actionId) => {
            handleQueuedItemArrivedRef.current(actionId);
          },
          onFinishWashSink: (sinkId) => {
            finishSinkActionRef.current(sinkId);
          },
          onFinishGardening: (plotId, potId) => {
            finishGardeningActionRef.current(plotId, potId);
          },
          onFishingCastSplash: () => {
            pondSplashUntilRef.current = Math.max(pondSplashUntilRef.current, Date.now() + 1100);
            spawnParticleBurst(1142.5, 262.5, 'water', 9);
            soundFx.playWater();
          },
          onFinishFishingCast: () => {
            const p = petRef.current;
            const pescaLevel = getSkillProgress(p.skills?.pesca ?? 0).level;
            const fish = pendingFishingFishRef.current ?? rollCaughtFish(pescaLevel);
            pendingFishingFishRef.current = null;
            setActiveFishingFish(fish);
            setFishingOpen(true);
          },
          onFinishLakeSwim: () => {
            completeLakeSwimRewardsRef.current();
          },
          onFinishWatchingTv: (furnitureId, channel, simPet) => {
            finishWatchingTvRef.current(furnitureId, channel, simPet);
          },
        },
        petRadialMenuRef.current.open,
        houseBillStateRef.current.powerWaterCut,
        autoPaintAllowed,
        getRoomComfortBonus(houseTierRef.current, roomFloorsRef.current),
        messesRef.current.length,
        currentComfort,
        Boolean(
          fridgeModalIdRef.current ||
            cookingStoveIdRef.current ||
            repairModalRef.current.open ||
            cleaningMessIdRef.current ||
            cleaningFurnitureIdRef.current ||
            bathroomMenuIdRef.current ||
            tvChannelModalIdRef.current ||
            easelModalOpenRef.current ||
            collabOpenRef.current ||
            (diaryModalRef.current.open && diaryModalRef.current.phase !== 'reading_sneak') ||
            diaryLockpickOpenRef.current ||
            bookshelfModalIdRef.current ||
            seedPickerPlotIdRef.current ||
            lakeActionOpenRef.current ||
            fishingOpenRef.current ||
            penaltyOpenRef.current ||
            basketballOpenRef.current ||
            flappyOpenRef.current ||
            rhythmSessionRef.current ||
            plantCareTargetLabelRef.current ||
            dishwashingOpenRef.current ||
            billMinigameOpenRef.current ||
            trashPestKindRef.current ||
            phoneHubOpenRef.current ||
            homeVisitorModalIdRef.current ||
            Boolean(activeTutorialTopicIdRef.current) ||
            activeSceneRef.current !== 'home'
        ),
        petMemoryEngineRef.current
      );
      }
      if (prevPetState === 'SLEEPING' && petRef.current.state !== 'SLEEPING') {
        completeWish('sleep_rest');
      }
      if (prevPetState !== petRef.current.state) {
        const syncedState = petRef.current.state;
        setHudStats((prev) => (prev.state === syncedState ? prev : { ...prev, state: syncedState }));
      }
      if (
        returningHomeFromGateRef.current &&
        petRef.current.state !== 'WALKING_TO_OBJECT'
      ) {
        returningHomeFromGateRef.current = false;
      }

      if (pendingGateCityMapRef.current) {
        pendingGateCityMapRef.current = false;
      }

      // Dirty kitchen or floor mess complaint (strict 10-min minimum cooldown across both)
      if (
        (dirtyDishesRef.current >= 3 || messesRef.current.length > 0) &&
        petRef.current.state !== 'WORKING' &&
        petRef.current.state !== 'SLEEPING' &&
        nowMs >= sinkComplaintEndRef.current
      ) {
        const sinkSpot =
          dirtyDishesRef.current >= 3
            ? furnitureRef.current.find((f) => f.type === 'kitchen_sink') ??
              furnitureRef.current.find((f) => f.type === 'kitchen_counter')
            : undefined;
        const nearSink = Boolean(
          sinkSpot &&
            Math.hypot(petRef.current.x - sinkSpot.x, petRef.current.y - sinkSpot.y) < 140
        );
        const messSpot = messesRef.current[0];
        const nearMess = Boolean(
          messSpot &&
            Math.hypot(petRef.current.x - messSpot.x, petRef.current.y - messSpot.y) < 160
        );
        if (nearSink || nearMess) {
          const endAt = nowMs + SINK_COMPLAINT_COOLDOWN_MS;
          sinkComplaintEndRef.current = endAt;
          try {
            localStorage.setItem(STORAGE_KEYS.SINK_COMPLAINT_COOLDOWN_END, String(endAt));
          } catch {
            // Ignore storage quota errors
          }
          const p = petRef.current;
          if (nearSink && dirtyDishesRef.current >= 3) {
            const sinkLines = [
              'Eca! Quanta louça suja fedendo na pia...',
              'Essa pia tá virando uma torre de prato sujo! Bora lavar?',
              'Alô limpeza! Tem louça acumulada pedindo água e sabão aqui!',
              'Credo, até os talheres tão pedindo socorro nessa pia suja!',
            ];
            let sIdx = Math.floor(Math.random() * sinkLines.length);
            if (sinkLines.length > 1 && sIdx === lastSinkComplaintIndexRef.current) {
              sIdx = (sIdx + 1) % sinkLines.length;
            }
            lastSinkComplaintIndexRef.current = sIdx;
            p.affinity = Math.max(0, Number((p.affinity - 1).toFixed(2)));
            p.bubbleText = sinkLines[sIdx];
            p.bubbleKind = 'speech';
            p.bubbleTimer = 3.8;
            pushPetMemory(p, 'Senti um cheiro ruim de louça suja acumulada na pia.');
            recordPetMemoryFact({
              category: 'scolding',
              text: 'Reclamei da louça suja acumulada na pia.',
              tags: ['louça', 'sujeira'],
            });
            addFloatingNotice(p.x, p.y - 34, '-1 Afinidade (Pia suja!)', '#DC2626');
          } else {
            const messLines =
              messesRef.current.length > 1
                ? [
                    'Tem umas manchas feias no chão aqui... bora limpar?',
                    'O chão tá cheio de bagunça espalhada! Dá uma mãozinha aqui!',
                    'Desse jeito vou escorregar nessa sujeira do chão! Vamos limpar?',
                  ]
                : [
                    'Olha uma sujeirinha no chão! Vamos limpar?',
                    'Achei uma mancha ali no piso... bora deixar brilhando?',
                    'Tem um cantinho sujo bem aqui no chão! Que tal dar uma geral?',
                  ];
            let mIdx = Math.floor(Math.random() * messLines.length);
            if (messLines.length > 1 && mIdx === lastMessComplaintIndexRef.current) {
              mIdx = (mIdx + 1) % messLines.length;
            }
            lastMessComplaintIndexRef.current = mIdx;
            p.bubbleText = messLines[mIdx];
            p.bubbleKind = 'speech';
            p.bubbleTimer = 3.8;
          }
          if (
            nowMs - lastReactiveApproachAtRef.current >= REACTIVE_SPEECH_APPROACH_COOLDOWN_MS &&
            !screenApproachRef.current
          ) {
            triggerScreenApproachRef.current?.('approach_no_knock', 'reactive_speech', {
              customText: p.bubbleText,
              customTone: nearSink ? 'grumpy' : 'serious',
              customLineId: `mess_react_${Math.floor(nowMs / 60_000)}`,
              actionKind: 'acknowledge',
            });
          }
        }
      }

      // Voice blips & compact HUD portrait speech bubble when a new speech/thought bubble appears
      if (
        petRef.current.bubbleText &&
        petRef.current.bubbleKind !== 'icon' &&
        !isValidHudBubbleText(petRef.current.bubbleText)
      ) {
        petRef.current.bubbleText = null;
        petRef.current.bubbleTimer = 0;
      }
      const curBubble = petRef.current.bubbleText;
      if (curBubble !== lastSpokenBubbleRef.current) {
        lastSpokenBubbleRef.current = curBubble;
        if (curBubble && petRef.current.bubbleKind !== 'icon' && isValidHudBubbleText(curBubble)) {
          const isGrumpyNow =
            petRef.current.grumpyTimer > 0 ||
            petRef.current.affinity < 26 ||
            (petRef.current.hygiene ?? 100) < 25;
          soundFx.playPetVoice(
            isGrumpyNow ? 'grumpy' : petRef.current.bubbleKind === 'thought' ? 'thought' : 'happy',
            isGrumpyNow ? 2 : 3
          );
        }
      }
      if (!curBubble || petRef.current.bubbleTimer <= 0 || (petRef.current.bubbleKind !== 'icon' && !isValidHudBubbleText(curBubble))) {
        lastHudBubbleRef.current = null;
      } else if (
        curBubble !== lastHudBubbleRef.current &&
        petRef.current.bubbleKind !== 'icon'
      ) {
        lastHudBubbleRef.current = curBubble;
        triggerHudBubble(
          curBubble,
          petRef.current.bubbleKind === 'thought' ? 'thought' : 'speech'
        );
      }

      // If raining, automatically water any newly planted unwatered plots
      if (
        weatherRef.current === 'rainy' &&
        gardenPlotsRef.current.some((p) => p.seed && p.stage < 3 && !p.watered)
      ) {
        waterPlotsFromRain();
      }

      const petAwayFromHomeNow =
        petRef.current.state === 'WORKING' ||
        activeSceneRef.current !== 'home' ||
        (petCityLocationRef.current !== 'home' && !returningHomeFromGateRef.current);

      if (
        diaryModalRef.current.open &&
        diaryModalRef.current.phase !== 'locked_working' &&
        diaryModalRef.current.phase !== 'reading_lockpicked' &&
        petAwayFromHomeNow
      ) {
        diaryCaughtSeqRef.current = null;
        setDiaryCaughtApproaching(false);
        setDiarySneakInfo(null);
        setDiaryModal((prev) => ({ ...prev, phase: 'locked_working' }));
      } else if (!petAwayFromHomeNow) {
        const pNow = petRef.current;
        const canSneakImmediatelyNow =
          pNow.state === 'SLEEPING' ||
          !isPointInsideHouse(pNow.x, pNow.y, houseTierRef.current);
        if (diaryLockpickOpenRef.current) {
          setDiaryLockpickOpen(false);
          if (canSneakImmediatelyNow) {
            diarySneakOpenedAtRef.current = nowMs;
            lastDiarySleepTickAtRef.current = nowMs;
            diarySleepDisturbanceBonusRef.current = 0;
            setDiaryModal((prev) => ({ ...prev, open: true, phase: 'reading_sneak' }));
          } else {
            setDiaryModal((prev) => ({ ...prev, open: true, phase: 'choice' }));
          }
        } else if (
          diaryModalRef.current.open &&
          diaryModalRef.current.phase === 'locked_working'
        ) {
          if (canSneakImmediatelyNow) {
            diarySneakOpenedAtRef.current = nowMs;
            lastDiarySleepTickAtRef.current = nowMs;
            diarySleepDisturbanceBonusRef.current = 0;
            setDiaryModal((prev) => ({ ...prev, phase: 'reading_sneak' }));
          } else {
            setDiaryModal((prev) => ({ ...prev, phase: 'choice' }));
          }
        } else if (
          diaryModalRef.current.open &&
          diaryModalRef.current.phase === 'reading_lockpicked'
        ) {
          diarySneakOpenedAtRef.current = nowMs;
          lastDiarySleepTickAtRef.current = nowMs;
          diarySleepDisturbanceBonusRef.current = 0;
          setDiaryModal((prev) => ({ ...prev, phase: 'reading_sneak' }));
        }
      }

      // Complete Diary Flagra approach -> close-up grumpy confrontation (-15 affinity)
      const caughtSeq = diaryCaughtSeqRef.current;
      if (caughtSeq?.active) {
        const p = petRef.current;
        p.isLookingAtScreen = true;
        const dist = Math.hypot(p.x - caughtSeq.goal.x, p.y - caughtSeq.goal.y);
        const elapsed = nowMs - caughtSeq.startedAtMs;
        if ((dist <= 44 && elapsed >= 650) || elapsed >= 1650) {
          diaryCaughtSeqRef.current = null;
          diaryCaughtCooldownUntilRef.current = nowMs + 2800;
          setDiaryCaughtApproaching(false);

          const penalty = 15;
          const nextAffinity = Math.max(0, Number((p.affinity - penalty).toFixed(2)));
          const prevCaughtAt = p.lastDiaryCaughtAt ?? 0;
          const isRepeatWithin30Min =
            prevCaughtAt > 0 && nowMs - prevCaughtAt < DIARY_APOLOGY_WINDOW_MS;
          p.lastDiaryCaughtAt = nowMs;
          if (isRepeatWithin30Min) {
            p.diaryApologyEligible = false;
            p.diaryApologyBlockedUntil = nowMs + DIARY_APOLOGY_WINDOW_MS;
            p.chatResistance = Math.max(p.chatResistance ?? 0, 90);
          } else {
            p.diaryApologyEligible = true;
            p.diaryApologyBlockedUntil = undefined;
            p.chatResistance = Math.max(p.chatResistance ?? 0, 60);
          }

          p.affinity = nextAffinity;
          p.vx = 0;
          p.vy = 0;
          p.path = [];
          if (p.state !== 'WORKING' && p.state !== 'SLEEPING') {
            p.state = 'WANDERING';
            p.stateTimer = 3.6;
          }
          p.targetFurnitureId = null;
          p.grumpyTimer = Math.max(p.grumpyTimer, 45);
          p.isLookingAtScreen = true;
          p.pendingDiaryEntry = true;

          const reactLine = isRepeatWithin30Min
            ? 'De novo no meu diário?! Sem chances de desculpa dessa vez!'
            : 'Não acredito que você fez isso!! Mexer no meu diário escondido?!';
          p.bubbleText = reactLine;
          p.bubbleKind = 'speech';
          p.bubbleTimer = 4.6;
          triggerHudBubble(reactLine, 'speech');

          diarySneakInfoRef.current = null;
          setDiarySneakInfo(null);
          if (diaryModalRef.current.open) {
            diaryModalRef.current = { ...diaryModalRef.current, open: false, phase: 'choice' };
          }
          setDiaryModal((prev) => ({ ...prev, open: false, phase: 'choice' }));
          soundFx.playCaught();
          addFloatingNotice(
            p.x,
            p.y - 34,
            isRepeatWithin30Min
              ? `🚨 REINCIDÊNCIA! -${penalty} Afinidade (desculpas bloqueadas por 30 min)`
              : `🚨 FLAGRA! -${penalty} Afinidade`,
            '#DC2626'
          );
          const paDiaryCaught = getPlayerAddressMeta(p.playerName, p.playerGender);
          const gmDiaryCaught = getGenderMeta(p.gender);
          pushPetMemory(
            p,
            `Peguei ${paDiaryCaught.nameWithArticle} lendo meu diário escondido! Fiquei muito chatead${gmDiaryCaught.suffixAO} e emburrad${gmDiaryCaught.suffixAO} (-15 Afinidade).`
          );
          recordPetMemoryFact({
            category: 'scolding',
            text: 'Dei uma bronca porque tentaram ler meu diário escondido!',
            tags: ['diário', 'bronca'],
          });
          setDiaryCaughtLoss(penalty);
          const nextApologyMeta = getPetDiaryApologyMeta(p, nowMs);
          setHudStats((prev) => ({
            ...prev,
            affinity: nextAffinity,
            chatResistance: p.chatResistance ?? 0,
            diaryApologyStatus: nextApologyMeta.status,
            diaryApologyBlockedUntil: nextApologyMeta.blockedUntil,
            grumpyTimer: p.grumpyTimer,
            mood: describePetMood(p),
          }));
          persistPetSnapshot(p);

          triggerScreenApproachRef.current?.('approach_no_knock', 'diary_caught', {
            actionKind: 'acknowledge',
          });
        }
      }

      // Live Flagra & gradual sleep-risk checks while reading secret diary
      if (
        diaryModalRef.current.open &&
        diaryModalRef.current.phase === 'reading_sneak' &&
        diaryModalRef.current.furnitureId &&
        petCityLocationRef.current === 'home' &&
        petRef.current.state !== 'WORKING' &&
        !activeTutorialTopicIdRef.current &&
        !diaryCaughtSeqRef.current?.active &&
        nowMs >= diaryCaughtCooldownUntilRef.current
      ) {
        const p = petRef.current;
        const petInsideHouse = isPointInsideHouse(p.x, p.y, houseTierRef.current);

        if (!petInsideHouse) {
          // Sem flagra enquanto estiver fora da casa (quintal / calçada)
          const prevInfo = diarySneakInfoRef.current;
          if (!prevInfo || prevInfo.situation !== 'outside_yard') {
            setDiarySneakInfo({
              situation: 'outside_yard',
              tensionPct: 0,
              tier: 'low',
              elapsedSec: 0,
            });
          }
        } else if (p.state === 'SLEEPING') {
          if (diarySneakOpenedAtRef.current <= 0) {
            diarySneakOpenedAtRef.current = nowMs;
            lastDiarySleepTickAtRef.current = nowMs;
          }
          const sleepMode = p.sleepMode ?? 'deep';
          const elapsedSec =
            Math.max(0, (nowMs - diarySneakOpenedAtRef.current) / 1000) +
            diarySleepDisturbanceBonusRef.current;
          const risk = computeDiarySleepWakeRisk(sleepMode, elapsedSec);
          const nextSituation = sleepMode === 'nap' ? 'sleeping_light' : 'sleeping_deep';
          const prevInfo = diarySneakInfoRef.current;
          if (
            !prevInfo ||
            prevInfo.situation !== nextSituation ||
            prevInfo.tier !== risk.tier ||
            Math.abs(prevInfo.tensionPct - risk.tensionPct) >= 2
          ) {
            setDiarySneakInfo({
              situation: nextSituation,
              tensionPct: risk.tensionPct,
              tier: risk.tier,
              elapsedSec,
            });
          }

          if (nowMs - lastDiarySleepTickAtRef.current >= 2000) {
            lastDiarySleepTickAtRef.current = nowMs;
            const checkWakeChance =
              1 - Math.pow(1 - Math.max(0, Math.min(0.95, risk.perSecondChance)), 2);
            if (checkWakeChance > 0 && Math.random() < checkWakeChance) {
              triggerDiaryCaught({ wakeFromSleep: true });
            }
          }
        } else {
          const prevInfo = diarySneakInfoRef.current;
          const wokeUpDuringPeek =
            prevInfo?.situation === 'sleeping_deep' || prevInfo?.situation === 'sleeping_light';
          if (wokeUpDuringPeek) {
            triggerDiaryCaught();
          } else {
            if (!prevInfo || prevInfo.situation !== 'awake_inside') {
              setDiarySneakInfo({
                situation: 'awake_inside',
                tensionPct: 100,
                tier: 'critical',
                elapsedSec: 0,
              });
            }
            const diaryFurn = furnitureRef.current.find(
              (f) => f.id === diaryModalRef.current.furnitureId
            );
            if (diaryFurn && isPetSeeingFurniture(p, diaryFurn, houseTierRef.current)) {
              triggerDiaryCaught();
            }
          }
        }
      }
      }

      if (noticesRef.current.length > 0) {
        noticesRef.current = noticesRef.current
          .map((n) => ({ ...n, timer: n.timer - dtReal }))
          .filter((n) => n.timer > 0);
      }

      // Dust puffs at the pet's feet when walking fast
      const petSpeed = Math.hypot(petRef.current.vx, petRef.current.vy);
      if (
        petRef.current.state !== 'WORKING' &&
        (petSpeed > 110 || (timeScaleRef.current > 1 && petSpeed > 55))
      ) {
        dustAccum += dtReal;
        if (dustAccum >= 0.14) {
          dustAccum = 0;
          spawnParticleBurst(
            petRef.current.x - petRef.current.lookX * 6,
            petRef.current.y + 15,
            'dust',
            2
          );
        }
      } else {
        dustAccum = 0.08;
      }

      if (heartsRef.current.length > 0) {
        heartsRef.current = heartsRef.current
          .map((h) => ({
            ...h,
            x: h.x + h.vx * dtReal,
            y: h.y + h.vy * dtReal,
            vy: h.kind === 'water' ? h.vy + 220 * dtReal : h.vy,
            timer: h.timer - dtReal,
          }))
          .filter((h) => h.timer > 0);
      }

      const cam = cameraRef.current;
      const camSmoothLerp = 1 - Math.exp(-11 * dtReal);
      if (Math.abs(cam.targetZoom - cam.zoom) > 0.0005) {
        cam.zoom += (cam.targetZoom - cam.zoom) * camSmoothLerp;
      } else {
        cam.zoom = cam.targetZoom;
      }
      if (cam.rotation !== cam.targetRotation) {
        cam.rotation = cam.targetRotation;
      }

      if (cam.follow) {
        const lerp = 1 - Math.exp(-5.5 * dtReal);
        cam.x += (petRef.current.x - cam.x) * lerp;
        cam.y += (petRef.current.y - cam.y) * lerp;
      }

      cam.x = Math.max(120, Math.min(WORLD_WIDTH - 120, cam.x));
      cam.y = Math.max(100, Math.min(WORLD_HEIGHT - 100, cam.y));

      hudSyncAccum += dtReal;
      if (hudSyncAccum >= 0.18) {
        hudSyncAccum = 0;
        const p = petRef.current;
        setHudStats({
          name: p.name,
          gender: p.gender,
          playerName: p.playerName ?? '',
          playerGender: p.playerGender ?? 'homem',
          age: p.age ?? 2,
          initialTemperament: p.initialTemperament,
          petTypeLabel: p.petTypeLabel,
          creatorTraits: p.creatorTraits ?? [],
          hunger: p.hunger,
          energy: p.energy,
          mentalEnergy: p.mentalEnergy,
          hygiene: p.hygiene,
          health: p.health,
          inspiration: p.inspiration,
          affinity: p.affinity,
          socialNeed: p.socialNeed ?? 78,
          chatResistance: p.chatResistance ?? 0,
          diaryApologyStatus: getPetDiaryApologyMeta(p, nowMs).status,
          diaryApologyBlockedUntil: getPetDiaryApologyMeta(p, nowMs).blockedUntil,
          bathroomUrgency: p.bathroomUrgency ?? 12,
          traits: { ...p.traits },
          personalityCounters: sanitizePersonalityCounters(p.personalityCounters),
          mood: describePetMood(p),
          workCount: p.workCount,
          state: p.state,
          skills: sanitizePetSkills(p.skills),
          careerXp: p.careerXp ?? 0,
          careerLevel: p.careerLevel ?? 1,
          happinessPoints: p.happinessPoints ?? 0,
          boostProgressionOrder:
            p.boostProgressionOrder ?? buildPetBoostProgressionOrder(p),
          unlockedHappinessRewards: [...(p.unlockedHappinessRewards ?? [])],
          workStartTime: p.workStartTime,
          workDurationMs: p.workDurationMs,
          workEndTime: p.workEndTime,
          activeWorkReward: p.activeWorkReward,
          activeWorkXp: p.activeWorkXp,
          activeWorkLabel: p.activeWorkLabel,
          grumpyTimer: p.grumpyTimer,
          embarrassedTimer: p.embarrassedTimer ?? 0,
          recentEvents: [...p.recentEvents],
          shortTermMemories: sanitizeShortTermMemories(p.shortTermMemories),
        });
      }

      happinessSyncAccum += dtReal;
      if (happinessSyncAccum >= 2.0) {
        happinessSyncAccum = 0;
        syncHappinessAndBoosts(nowMs, true);
        const curPet = petRef.current;
        if (
          curPet.state !== 'WORKING' &&
          curPet.state !== 'SLEEPING' &&
          petCityLocationRef.current === 'home'
        ) {
          const curBill = houseBillStateRef.current.currentBill;
          const unpaidBillsCount = curBill && !curBill.paid ? 1 : 0;
          const brokenCount = furnitureRef.current.filter((f) => f.isBroken).length;
          const wateredPotsCount = furnitureRef.current.filter(
            (f) => isIndoorPotFurniture(f.type) && nowMs < (indoorPotCooldownRef.current[f.id] ?? 0)
          ).length;
          captureHouseObservationIfNeeded(
            {
              pet: curPet,
              weather: weatherRef.current,
              timeOfDay: timeOfDayRef.current,
              wateredPotsCount,
              gardenPlots: gardenPlotsRef.current,
              fridgeFoodCount: getTotalFridgeItems(fridgeInventoryRef.current),
              unpaidBillsCount,
              powerWaterCut: houseBillStateRef.current.powerWaterCut,
              dirtyDishes: dirtyDishesRef.current,
              messCount: messesRef.current.length,
              brokenCount,
              coins: coinsRef.current,
            },
            nowMs
          );
        }
      }

      saveAccum += dtReal;
      if (saveAccum >= 1.5) {
        saveAccum = 0;
        persistPetSnapshot(petRef.current);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const cssW = canvas.clientWidth || canvas.getBoundingClientRect().width;
        const cssH = canvas.clientHeight || canvas.getBoundingClientRect().height;
        const dpr = window.devicePixelRatio || 1;
        const targetW = Math.round(cssW * dpr);
        const targetH = Math.round(cssH * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          const hoverPos = hoverWorldRef.current;
          const draftPos = editDraftPosRef.current;
          const movingItem = movingFurnitureIdRef.current
            ? furnitureRef.current.find((f) => f.id === movingFurnitureIdRef.current)
            : null;
          const activeGhostType = movingItem?.type ?? placingTypeRef.current;
          const checkPos = draftPos ?? hoverPos;
          const snappedCheckPos = checkPos ? snapToGridCenter(checkPos.x, checkPos.y) : null;
          const canPlace =
            Boolean(activeGhostType && snappedCheckPos) &&
            canPlaceFurniture(
              snappedCheckPos!.x,
              snappedCheckPos!.y,
              FURNITURE_CATALOG[activeGhostType!].radius,
              furnitureRef.current,
              movingItem?.id,
              activeGhostType!,
              houseTierRef.current
            );

          const activeApproach = screenApproachRef.current;
          const approachRender: ScreenApproachRenderState | null = activeApproach
            ? {
                mode: activeApproach.mode,
                reason: activeApproach.reason,
                startedAtMs: activeApproach.startedAtMs,
                nowMs,
                knockTimestampsMs: activeApproach.knockTimestampsMs,
                petAppearance: petRef.current.appearance,
                moodEmotion:
                  activeApproach.reason === 'diary_caught'
                    ? 'emburrado'
                    : (petRef.current.embarrassedTimer ?? 0) > 0
                      ? 'envergonhado'
                      : activeApproach.tone === 'grumpy' ||
                          petRef.current.grumpyTimer > 0 ||
                          petRef.current.affinity < 20
                        ? 'bravo'
                        : activeApproach.tone === 'serious' && petRef.current.affinity < 45
                          ? 'emburrado'
                          : (petRef.current.happyEyesTimer ?? 0) > 0 ||
                              petRef.current.affinity >= 75
                            ? 'feliz'
                            : 'neutro',
                isGrumpy:
                  activeApproach.reason === 'diary_caught' ||
                  activeApproach.tone === 'grumpy' ||
                  petRef.current.grumpyTimer > 0 ||
                  petRef.current.affinity < 26,
                isHappyEyes:
                  activeApproach.reason !== 'diary_caught' &&
                  (petRef.current.happyEyesTimer ?? 0) > 0,
              }
            : null;

          const liveInPartner =
            activeSceneRef.current === 'home'
              ? cityResidentsRef.current.residents.find(
                  (r) =>
                    r.futureHomeHouseId === 'house-1' &&
                    r.cohabitation?.cohabiting &&
                    getResidentParkStatus(r, new Date(nowMs)) === 'at_home'
                ) ?? null
              : null;

          if (liveInPartner) {
            if (!homePartnerPosRef.current) {
              const initSpot = getRandomIndoorWalkablePoint(houseTierRef.current);
              homePartnerPosRef.current = {
                x: initSpot.x,
                y: initSpot.y,
                targetX: initSpot.x,
                targetY: initSpot.y,
                pauseSec: 2.2,
                walkCycle: 0,
                isMoving: false,
                lookX: 0,
                lookY: 0.4,
              };
            } else if (timeScaleRef.current > 0) {
              const hp = homePartnerPosRef.current;
              const dtPartner = dtReal * Math.min(2, timeScaleRef.current);
              if (hp.pauseSec > 0) {
                hp.pauseSec -= dtPartner;
                hp.isMoving = false;
                if (hp.pauseSec <= 0) {
                  const nextPt = getRandomIndoorWalkablePoint(houseTierRef.current);
                  hp.targetX = nextPt.x;
                  hp.targetY = nextPt.y;
                }
              } else {
                const dxp = hp.targetX - hp.x;
                const dyp = hp.targetY - hp.y;
                const distp = Math.hypot(dxp, dyp);
                if (distp <= 4) {
                  hp.x = hp.targetX;
                  hp.y = hp.targetY;
                  hp.isMoving = false;
                  hp.pauseSec = 2.4 + Math.random() * 3.6;
                } else {
                  const stepP = Math.min(distp, 46 * dtPartner);
                  hp.x += (dxp / distp) * stepP;
                  hp.y += (dyp / distp) * stepP;
                  hp.lookX = dxp / distp;
                  hp.lookY = dyp / distp;
                  hp.walkCycle += dtPartner * 4.6;
                  hp.isMoving = true;
                }
              }
            }
          } else if (
            !cityResidentsRef.current.residents.some(
              (r) => r.futureHomeHouseId === 'house-1' && r.cohabitation?.cohabiting
            )
          ) {
            homePartnerPosRef.current = null;
          }

          // Home visitor walking indoors & automatic departure after visit duration
          if (homeVisitorRef.current && nowMs >= homeVisitorRef.current.expiresAt) {
            const departingRes = cityResidentsRef.current.residents.find(
              (r) => r.id === homeVisitorRef.current?.residentId
            );
            homeVisitorRef.current = null;
            homeVisitorPosRef.current = null;
            setHomeVisitor(null);
            setHomeVisitorModalId((curId) =>
              curId === departingRes?.id ? null : curId
            );
            if (departingRes) {
              triggerHudBubble(
                `👋 ${departingRes.name} agradeceu a visita e voltou para casa.`,
                'speech'
              );
            }
          }

          const visitingResident =
            activeSceneRef.current === 'home' && homeVisitorRef.current
              ? cityResidentsRef.current.residents.find(
                  (r) => r.id === homeVisitorRef.current?.residentId
                ) ?? null
              : null;

          if (visitingResident) {
            if (!homeVisitorPosRef.current) {
              const initSpot = getRandomIndoorWalkablePoint(houseTierRef.current);
              homeVisitorPosRef.current = {
                x: initSpot.x,
                y: initSpot.y,
                targetX: initSpot.x,
                targetY: initSpot.y,
                pauseSec: 2.0,
                walkCycle: 0,
                isMoving: false,
                lookX: 0,
                lookY: 0.4,
              };
            } else if (timeScaleRef.current > 0) {
              const hv = homeVisitorPosRef.current;
              const dtVisitor = dtReal * Math.min(2, timeScaleRef.current);
              if (hv.pauseSec > 0) {
                hv.pauseSec -= dtVisitor;
                hv.isMoving = false;
                if (hv.pauseSec <= 0) {
                  const nextPt = getRandomIndoorWalkablePoint(houseTierRef.current);
                  hv.targetX = nextPt.x;
                  hv.targetY = nextPt.y;
                }
              } else {
                const dxv = hv.targetX - hv.x;
                const dyv = hv.targetY - hv.y;
                const distv = Math.hypot(dxv, dyv);
                if (distv <= 4) {
                  hv.x = hv.targetX;
                  hv.y = hv.targetY;
                  hv.isMoving = false;
                  hv.pauseSec = 2.6 + Math.random() * 3.4;
                } else {
                  const stepV = Math.min(distv, 44 * dtVisitor);
                  hv.x += (dxv / distv) * stepV;
                  hv.y += (dyv / distv) * stepV;
                  hv.lookX = dxv / distv;
                  hv.lookY = dyv / distv;
                  hv.walkCycle += dtVisitor * 4.4;
                  hv.isMoving = true;
                }
              }
            }
          } else {
            homeVisitorPosRef.current = null;
          }

          const unreadMailNow = mailboxStateRef.current.letters.filter(
            (l) => !l.read || (!l.claimed && Boolean(l.reward))
          ).length;
          const unpaidBillNow = Boolean(
            houseBillStateRef.current.currentBill && !houseBillStateRef.current.currentBill.paid
          );

          renderWorldCanvas({
            ctx,
            viewportWidth: cssW,
            viewportHeight: cssH,
            cameraX: cam.x,
            cameraY: cam.y,
            zoom: cam.zoom,
            cameraRotation: cam.rotation,
            timeSec,
            timeOfDay: timeOfDayRef.current,
            weather: weatherRef.current,
            pet:
              petRef.current.bubbleKind === 'icon'
                ? petRef.current
                : { ...petRef.current, bubbleText: null },
            cohabitingPartner:
              liveInPartner && homePartnerPosRef.current
                ? {
                    appearance: liveInPartner.appearance,
                    name: liveInPartner.name,
                    x: homePartnerPosRef.current.x,
                    y: homePartnerPosRef.current.y,
                    walkCycle: homePartnerPosRef.current.walkCycle,
                    isMoving: homePartnerPosRef.current.isMoving,
                    lookX: homePartnerPosRef.current.lookX,
                    lookY: homePartnerPosRef.current.lookY,
                    isHighlighted: homePartnerModalIdRef.current === liveInPartner.id,
                  }
                : null,
            visitingGuest:
              visitingResident && homeVisitorPosRef.current
                ? {
                    appearance: visitingResident.appearance,
                    name: visitingResident.name,
                    x: homeVisitorPosRef.current.x,
                    y: homeVisitorPosRef.current.y,
                    walkCycle: homeVisitorPosRef.current.walkCycle,
                    isMoving: homeVisitorPosRef.current.isMoving,
                    lookX: homeVisitorPosRef.current.lookX,
                    lookY: homeVisitorPosRef.current.lookY,
                    isHighlighted: homeVisitorModalIdRef.current === visitingResident.id,
                  }
                : null,
            furniture: furnitureRef.current,
            houseTier: houseTierRef.current,
            roomFloors: roomFloorsRef.current,
            gardenPlots: gardenPlotsRef.current,
            hasGardeningKit: hasGardeningKitRef.current,
            activeSeedToPlant: activeSeedRef.current,
            hoveredPlotId: hoveredPlotIdRef.current,
            hoveredGate: hoveredGateRef.current,
            unreadMailCount: unreadMailNow,
            hasUnpaidBill: unpaidBillNow,
            hoveredMailbox: hoveredMailboxRef.current,
            trashIndoorFull: trashCycleRef.current.indoorFull,
            hoveredOutdoorTrash: hoveredOutdoorTrashRef.current,
            petOutInCityLabel:
              petCityLocationRef.current !== 'home' && !returningHomeFromGateRef.current
                ? petCityLocationRef.current === 'mercado'
                  ? 'Na cidade · Mercadinho'
                  : petCityLocationRef.current === 'loja_moveis'
                    ? 'Na cidade · Loja Móveis'
                    : petCityLocationRef.current === 'parque'
                      ? 'Na cidade · Parque'
                      : petCityLocationRef.current === 'prefeitura'
                        ? 'Na cidade · Prefeitura'
                        : petCityLocationRef.current === 'laboratorio'
                          ? 'Na cidade · Laboratório'
                          : 'Na cidade · Bairro'
                : null,
            gateSwingOpen: nowMs < gateSwingUntilRef.current,
            hoveredPond: hoveredPondRef.current,
            lakeCooldownMs: Math.max(0, lakeCooldownEndRef.current - Date.now()),
            pondSplashUntil: pondSplashUntilRef.current,
            placingType: activeGhostType,
            movingFurnitureId: movingFurnitureIdRef.current,
            editDraftPos: draftPos,
            editingRotation: editRotationRef.current,
            hoverWorldPos: hoverPos,
            canPlaceAtHover: canPlace,
            hoveredFurnitureId: hoveredFurnitureIdRef.current,
            selectedFurnitureId: selectedFurnitureIdRef.current,
            dirtyDishes: dirtyDishesRef.current,
            utilitiesCut: houseBillStateRef.current.powerWaterCut,
            artworks: artworksRef.current,
            messes: messesRef.current,
            hoveredMessId: hoveredMessIdRef.current,
            hasUnreadDiary: hasUnreadDiaryRef.current,
            screenApproach: approachRender,
            notices: noticesRef.current,
            hearts: heartsRef.current,
            activeWalkTarget:
              petRef.current.state === 'WALKING_TO_OBJECT'
                ? petRef.current.pendingQueuedActionId &&
                  actionQueueRef.current[0]?.id === petRef.current.pendingQueuedActionId
                  ? {
                      x: actionQueueRef.current[0].targetPoint.x,
                      y: actionQueueRef.current[0].targetPoint.y,
                      emoji: actionQueueRef.current[0].emoji,
                    }
                  : petRef.current.path.length > 0
                    ? petRef.current.path[petRef.current.path.length - 1]
                    : null
                : null,
            queuedWalkTargets: actionQueueRef.current
              .filter(
                (q, idx) =>
                  !(
                    idx === 0 &&
                    petRef.current.state === 'WALKING_TO_OBJECT' &&
                    petRef.current.pendingQueuedActionId === q.id
                  )
              )
              .map((q) => ({ x: q.targetPoint.x, y: q.targetPoint.y, emoji: q.emoji })),
          });

          ctx.restore();
        }
      }

      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(animId);
  }, [
    addFloatingNotice,
    awardSkillXp,
    awardWorkXpAndCheckPromotion,
    completeWish,
    handleRequestArtwork,
    handleRequestDiary,
    handleRequestDiscovery,
    incrementDirtyDishes,
    persistPetSnapshot,
    recordFurnitureUsage,
    refreshDailyWishes,
    spawnParticleBurst,
    syncFridgeFoodStock,
    syncHappinessAndBoosts,
    triggerDiaryCaught,
    triggerHudBubble,
    waterPlotsFromRain,
  ]);

  const screenToWorld = useCallback((clientX: number, clientY: number): Vec2 | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cam = cameraRef.current;
    const vx = (clientX - rect.left - rect.width / 2) / cam.zoom;
    const vy = (clientY - rect.top - rect.height / 2) / cam.zoom;
    const cos = Math.cos(cam.rotation);
    const sin = Math.sin(cam.rotation);
    return {
      x: cam.x + vx * cos + vy * sin,
      y: cam.y - vx * sin + vy * cos,
    };
  }, []);

  const worldToScreen = useCallback((worldX: number, worldY: number): Vec2 | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const cam = cameraRef.current;
    const dx = worldX - cam.x;
    const dy = worldY - cam.y;
    const cos = Math.cos(cam.rotation);
    const sin = Math.sin(cam.rotation);
    return {
      x: rect.left + rect.width / 2 + (dx * cos - dy * sin) * cam.zoom,
      y: rect.top + rect.height / 2 + (dx * sin + dy * cos) * cam.zoom,
    };
  }, []);

  const performPetting = useCallback(
    (source: 'stroke' | 'menu') => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') return;
      pet.secondsWithoutAttention = 0;
      lastDirectPetContactAtRef.current = Date.now();

      if (pet.affinity < 26 || pet.grumpyTimer > 0) {
        const gm = getGenderMeta(pet.gender);
        const candidates: Vec2[] = [
          { x: pet.x + 70, y: pet.y + 20 },
          { x: pet.x - 70, y: pet.y + 20 },
          { x: pet.x, y: pet.y - 68 },
          getRandomIndoorWalkablePoint(houseTierRef.current),
        ];
        const escapeTarget =
          candidates.find((pt) => !isPointBlocked(pt.x, pt.y, 18, houseTierRef.current)) ??
          candidates[3];
        pet.interactionPauseTimer = 0;
        pet.targetFurnitureId = null;
        pet.targetPlotId = null;
        pet.path = findPath(pet, escapeTarget, houseTierRef.current);
        pet.state = 'WANDERING';
        pet.stateTimer = 2.4;
        pet.grumpyTimer = Math.max(pet.grumpyTimer, 14);
        pet.bubbleText = getLocalPetLine(pet, 'grumpy_pet', adultModeRef.current);
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 3.4;
        lastSpokenBubbleRef.current = pet.bubbleText;
        soundFx.playPetVoice('grumpy', 3);
        addFloatingNotice(pet.x, pet.y - 34, `Emburrad${gm.suffixAO}! Se afastou...`, '#DC2626');
        return;
      }

      const nowMs = Date.now();
      if (source === 'stroke' && nowMs - lastPetPatAtRef.current < 3000) {
        return;
      }

      const remainingMs =
        petCooldownEndRef.current > nowMs ? petCooldownEndRef.current - nowMs : 0;
      if (remainingMs > 0) {
        const timerText = formatCountdownClock(remainingMs);
        pet.bubbleText = `Já recebi carinho agora! Aguarde ${timerText}.`;
        pet.bubbleKind = 'thought';
        pet.bubbleTimer = 3.0;
        lastSpokenBubbleRef.current = pet.bubbleText;
        addFloatingNotice(pet.x, pet.y - 34, `Carinho (${timerText})`, '#6C6054');
        return;
      }

      lastPetPatAtRef.current = nowMs;
      lastAffectionOrPraiseAtRef.current = nowMs;
      const endAt = nowMs + SOCIAL_COOLDOWN_MS;
      petCooldownEndRef.current = endAt;
      setPetCooldownEndTime(endAt);
      try {
        localStorage.setItem(STORAGE_KEYS.PET_COOLDOWN_END, String(endAt));
      } catch {
        // Ignore storage quota errors
      }

      pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 2.2);
      pet.happyEyesTimer = 1.9;
      spawnHeartBurst(pet.x, pet.y - 16, source === 'stroke' ? 3 : 5);
      soundFx.playPetPurr();

      const affGain = applyAffinityGain(pet, 2, true);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 4);
      pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 8);
      applyTraitGain(pet, 'carinhoso', 1);
      incrementPersonalityCounter(pet, 'affectionAndCare', 1);
      if (pet.grumpyTimer > 0) {
        pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 6);
      }
      pet.bubbleText = getLocalPetLine(pet, 'happy_pet', adultModeRef.current);
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.0;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pet.pendingDiaryEntry = true;
      const paPetMem = getPlayerAddressMeta(pet.playerName, pet.playerGender);
      pushPetMemory(pet, `Recebi muito carinho ${paPetMem.fromPlayer}!`);
      addFloatingNotice(pet.x, pet.y - 34, `+${affGain} Afinidade · +4 Diversão`, '#EC4899');
      completeWish('pet_affection');
      setHudStats((prev) => ({
        ...prev,
        affinity: pet.affinity,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        recentEvents: [...pet.recentEvents],
      }));
    },
    [addFloatingNotice, applyAffinityGain, applyTraitGain, completeWish, spawnHeartBurst]
  );

  const performPraise = useCallback(() => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') return;
    pet.secondsWithoutAttention = 0;
    lastDirectPetContactAtRef.current = Date.now();

    const nowMs = Date.now();
    const activePraiseCooldownMs =
      pet.affinity < 26 ? PRAISE_GRUMPY_COOLDOWN_MS : SOCIAL_COOLDOWN_MS;
    const remainingMs =
      praiseCooldownEndRef.current > nowMs ? praiseCooldownEndRef.current - nowMs : 0;
    if (remainingMs > 0) {
      const timerText = formatCountdownClock(remainingMs);
      pet.bubbleText = `Elogios demais por agora! Aguarde ${timerText}.`;
      pet.bubbleKind = 'thought';
      pet.bubbleTimer = 3.0;
      lastSpokenBubbleRef.current = pet.bubbleText;
      addFloatingNotice(pet.x, pet.y - 34, `Elogiar (${timerText})`, '#6C6054');
      return;
    }

    lastAffectionOrPraiseAtRef.current = nowMs;
    const endAt = nowMs + activePraiseCooldownMs;
    praiseCooldownEndRef.current = endAt;
    setPraiseCooldownEndTime(endAt);
    try {
      localStorage.setItem(STORAGE_KEYS.PRAISE_COOLDOWN_END, String(endAt));
    } catch {
      // Ignore storage quota errors
    }

    const gm = getGenderMeta(pet.gender);
    if (pet.affinity < 26) {
      const basePraiseGain = pet.affinity < 15 ? 4 : 3;
      pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 2.2);
      const actualGain = applyAffinityGain(pet, basePraiseGain, true);
      pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 12);
      pet.bubbleText =
        pet.initialTemperament === 'rabugento'
          ? 'Hmph... valeu por tentar se aproximar.'
          : pet.initialTemperament === 'intelectual'
            ? 'Agradeço o reconhecimento.'
            : `Obrigado por lembrar de mim... ainda tô meio tímid${gm.suffixAO}.`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.4;
      lastSpokenBubbleRef.current = pet.bubbleText;
      spawnParticleBurst(pet.x, pet.y - 16, 'star', 3);
      soundFx.playPetVoice('happy', 2);
      addFloatingNotice(pet.x, pet.y - 34, `+${actualGain} Afinidade`, '#D97706');
    } else {
      pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 2.8);
      const actualGain = applyAffinityGain(pet, 3, true);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 6);
      pet.inspiration = Math.min(100, pet.inspiration + 4);
      applyTraitGain(pet, 'carinhoso', 1);
      incrementPersonalityCounter(pet, 'affectionAndCare', 1);
      pet.happyEyesTimer = 2.2;
      pet.isLookingAtScreen = true;
      const paPraise = getPlayerAddressMeta(pet.playerName, pet.playerGender);
      pet.bubbleText =
        pet.initialTemperament === 'rabugento'
          ? `Tsc... tá bom, até que você manda bem, ${paPraise.partner}!`
          : pet.initialTemperament === 'intelectual'
            ? 'Seu incentivo eleva minha produtividade. Muito obrigado!'
            : `Sério${paPraise.hasCustomName ? `, ${paPraise.name}` : ''}? Você é incrível! Obrigado!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.4;
      lastSpokenBubbleRef.current = pet.bubbleText;
      spawnParticleBurst(pet.x, pet.y - 16, 'star', 6);
      soundFx.playCheer();
      pushPetMemory(
        pet,
        `${paPraise.hasCustomName ? `${paPraise.article === 'a' ? 'A' : 'O'} ${paPraise.name}` : paPraise.isWoman ? 'Minha dona' : 'Meu dono'} me elogiou e me deu bastante atenção!`
      );
      addFloatingNotice(pet.x, pet.y - 34, `+${actualGain} Afinidade · +6 Diversão`, '#D97706');
    }
    pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 10);
    completeWish('praise_pet');

    setHudStats((prev) => ({
      ...prev,
      affinity: pet.affinity,
      mentalEnergy: pet.mentalEnergy,
      inspiration: pet.inspiration,
      socialNeed: pet.socialNeed ?? 78,
      recentEvents: [...pet.recentEvents],
    }));
  }, [addFloatingNotice, applyAffinityGain, applyTraitGain, completeWish, spawnParticleBurst]);

  const findFurnitureAt = useCallback((worldPos: Vec2): PlacedFurniture | null => {
    const matchesItem = (item: PlacedFurniture): boolean => {
      if (isRugFurniture(item.type)) {
        const rotated = item.rotation === 90 || item.rotation === 270;
        const baseHw =
          item.type === 'rug_living' ? 110 : item.type === 'rug_bedroom' ? 62 : 32;
        const baseHh =
          item.type === 'rug_living' ? 75 : item.type === 'rug_bedroom' ? 38 : 16;
        const hw = rotated ? baseHh : baseHw;
        const hh = rotated ? baseHw : baseHh;
        return (
          Math.abs(worldPos.x - item.x) <= hw &&
          Math.abs(worldPos.y - item.y) <= hh
        );
      }
      const r = FURNITURE_CATALOG[item.type].radius + 4;
      return Math.hypot(worldPos.x - item.x, worldPos.y - item.y) <= r;
    };

    // 1. Check tabletop items (classic phone on side table) first so they stay clickable
    for (let i = furnitureRef.current.length - 1; i >= 0; i--) {
      const item = furnitureRef.current[i];
      if (!isPhoneFurniture(item.type)) continue;
      if (matchesItem(item)) return item;
    }

    // 2. Check standing furniture
    let bestItem: PlacedFurniture | null = null;
    let bestDist = Infinity;
    for (let i = furnitureRef.current.length - 1; i >= 0; i--) {
      const item = furnitureRef.current[i];
      if (isRugFurniture(item.type) || isPhoneFurniture(item.type)) continue;
      if (!matchesItem(item)) continue;
      const d = Math.hypot(worldPos.x - item.x, worldPos.y - item.y);
      if (d < bestDist) {
        bestDist = d;
        bestItem = item;
      }
    }
    if (bestItem) return bestItem;

    // 3. Fallback to floor rugs
    let bestRug: PlacedFurniture | null = null;
    let bestRugDist = Infinity;
    for (let i = furnitureRef.current.length - 1; i >= 0; i--) {
      const item = furnitureRef.current[i];
      if (!isRugFurniture(item.type)) continue;
      if (!matchesItem(item)) continue;
      const d = Math.hypot(worldPos.x - item.x, worldPos.y - item.y);
      if (d < bestRugDist) {
        bestRugDist = d;
        bestRug = item;
      }
    }
    return bestRug;
  }, []);

  const findMessAt = useCallback((worldPos: Vec2): MessSpot | null => {
    let best: MessSpot | null = null;
    let bestDist = Infinity;
    for (const mess of messesRef.current) {
      const d = Math.hypot(worldPos.x - mess.x, worldPos.y - mess.y);
      if (d <= 24 && d < bestDist) {
        bestDist = d;
        best = mess;
      }
    }
    return best;
  }, []);

  const findPlotAt = useCallback((worldPos: Vec2): GardenPlot | null => {
    for (const plot of gardenPlotsRef.current) {
      if (Math.hypot(worldPos.x - plot.x, worldPos.y - plot.y) <= 46) {
        return plot;
      }
    }
    return null;
  }, []);

  const isPointOnWorkGate = useCallback((worldPos: Vec2): boolean => {
    return Math.hypot(worldPos.x - WORK_GATE.x, worldPos.y - WORK_GATE.y) <= 52;
  }, []);

  const isPointOnPet = useCallback((worldPos: Vec2): boolean => {
    const pet = petRef.current;
    if (
      pet.state === 'WORKING' ||
      (petCityLocationRef.current !== 'home' && !returningHomeFromGateRef.current)
    ) {
      return false;
    }
    return Math.hypot(worldPos.x - pet.x, worldPos.y - pet.y) <= 36;
  }, []);

  const openFridgeModalImmediate = useCallback(
    (fridgeId: string) => {
      setFridgeModalId(fridgeId);
      const nextCount = fridgeInspectCountRef.current + 1;
      fridgeInspectCountRef.current = nextCount;
      if (nextCount >= 4) {
        unlockAchievement('ach_geladeira_inspector');
      }
    },
    [unlockAchievement]
  );

  const handleOpenFridge = useCallback(
    (fridgeId: string) => {
      const target = furnitureRef.current.find(
        (f) => f.id === fridgeId && isFridgeFurniture(f.type)
      );
      if (!target) return;
      openFridgeModalImmediate(target.id);
    },
    [openFridgeModalImmediate]
  );

  const executeServeFoodOnArrival = useCallback(
    (foodId: FoodItemId, fridgeId: string) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }

      const target = furnitureRef.current.find(
        (f) => f.id === fridgeId && isFridgeFurniture(f.type)
      );
      if (!target) return;
      if (target.isBroken) {
        openRepairModalImmediateRef.current(target.id, 'choice');
        return;
      }
      if ((fridgeInventoryRef.current[foodId] || 0) <= 0) {
        addFloatingNotice(target.x, target.y - 24, 'Sem estoque desse item!', '#DC2626');
        return;
      }

      const foodMeta = FOOD_CATALOG[foodId];
      if (!foodMeta || foodMeta.isRawIngredientOnly) return;

      fridgeInspectCountRef.current = 0;
      lastDirectPetContactAtRef.current = Date.now();

      const nextInv: FridgeInventory = {
        ...fridgeInventoryRef.current,
        [foodId]: Math.max(0, (fridgeInventoryRef.current[foodId] || 0) - 1),
      };
      fridgeInventoryRef.current = nextInv;
      setFridgeInventory(nextInv);
      syncFridgeFoodStock(nextInv);

      const fx = computeFoodEffects(foodId, new Date());

      pet.secondsWithoutAttention = 0;
      pet.hunger = Math.min(100, pet.hunger + fx.hungerGain);
      pet.health = Math.min(100, pet.health + fx.healthGain);
      pet.energy = Math.min(100, pet.energy + fx.energyGain);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + fx.mentalGain);
      pet.inspiration = Math.min(100, pet.inspiration + fx.inspirationGain);
      pet.bathroomUrgency = Math.min(100, (pet.bathroomUrgency ?? 0) + fx.bathroomUrgencyDelta);
      const affGain = applyAffinityGain(pet, fx.affinityGain);
      applyTraitGain(pet, 'carinhoso', 1);
      incrementPersonalityCounter(pet, 'affectionAndCare', 1);
      if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 10);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.8);
      pet.pendingDiaryEntry = true;
      pet.bubbleText = fx.isRecommendedHour
        ? `${foodMeta.emoji} ${foodMeta.name} no horário certo! Delícia!`
        : `${foodMeta.emoji} ${foodMeta.name} bem gostoso!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(pet, `Comi ${foodMeta.name} fresquinho da geladeira!`);
      if (fx.isRecommendedHour) {
        recordPetMemoryFact({
          category: 'preference',
          text: `Adorei comer ${foodMeta.name} fresquinho no horário ideal!`,
          preferenceLabel: `${foodMeta.emoji} ${foodMeta.name}`,
          tags: ['comida', foodId],
        });
      }
      soundFx.playEat();
      incrementDirtyDishes(1);
      const fridgeBroke = recordFurnitureUsage(fridgeId);
      const diningTable = furnitureRef.current.find(
        (f) => f.type === 'dining_table' && !f.isBroken
      );
      if (diningTable) {
        recordFurnitureUsage(diningTable.id, { suppressRepairModal: fridgeBroke });
      }
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `${foodMeta.emoji} +${fx.hungerGain} Fome · +${affGain} Afinidade${fx.isRecommendedHour ? ' · Bônus Horário!' : ''}`,
        '#16A34A'
      );
      if (fx.isRecommendedHour) {
        completeWish('eat_on_time');
      }
      setHudStats((prev) => ({
        ...prev,
        hunger: pet.hunger,
        health: pet.health,
        energy: pet.energy,
        mentalEnergy: pet.mentalEnergy,
        inspiration: pet.inspiration,
        affinity: pet.affinity,
        bathroomUrgency: pet.bathroomUrgency ?? 0,
      }));
      persistPetSnapshot(pet);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      completeWish,
      incrementDirtyDishes,
      persistPetSnapshot,
      recordFurnitureUsage,
      syncFridgeFoodStock,
    ]
  );

  const handleServeFoodFromFridge = useCallback(
    (foodId: FoodItemId, fridgeId: string) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }

      const target = furnitureRef.current.find(
        (f) => f.id === fridgeId && isFridgeFurniture(f.type)
      );
      if (!target) return;
      if (target.isBroken) {
        addFloatingNotice(target.x, target.y - 28, 'Geladeira quebrada! Conserte antes.', '#DC2626');
        return;
      }
      if ((fridgeInventoryRef.current[foodId] || 0) <= 0) {
        addFloatingNotice(target.x, target.y - 24, 'Sem estoque desse item!', '#DC2626');
        return;
      }

      const foodMeta = FOOD_CATALOG[foodId];
      if (foodMeta?.isRawIngredientOnly) {
        soundFx.playStartle();
        addFloatingNotice(
          target.x,
          target.y - 28,
          '🐟 Peixe cru! Prepare no Fogão!',
          '#D97706'
        );
        const workingStove = furnitureRef.current.find(
          (f) => isStoveFurniture(f.type) && !f.isBroken
        );
        setFridgeModalId(null);
        if (workingStove) {
          setCookingStoveId(workingStove.id);
        }
        return;
      }

      if (!canEnqueuePreRoll('serve_food', target.id, target)) {
        return;
      }

      // Free Will check ONLY when already well-fed (hunger >= 75%) BEFORE walking
      if (pet.hunger >= 75 && !rollFreeWillAcceptance()) {
        setFridgeModalId(null);
        triggerFreeWillRefusal('food', 'Sem fome agora!');
        return;
      }

      setFridgeModalId(null);
      enqueueActionRef.current({
        kind: 'serve_food',
        label: `Servir ${foodMeta.name}`,
        emoji: foodMeta.emoji,
        targetPoint: getApproachPoint(target, houseTierRef.current),
        furnitureId: target.id,
        foodId,
        preApproved: true,
      });
    },
    [addFloatingNotice, canEnqueuePreRoll, rollFreeWillAcceptance, triggerFreeWillRefusal]
  );

  const executeOrderDeliveryOnArrival = useCallback(
    (deliveryId: DeliveryItemId, fridgeId: string) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }

      const target = furnitureRef.current.find(
        (f) => f.id === fridgeId && isFridgeFurniture(f.type)
      );
      if (!target) return;
      if (target.isBroken) {
        openRepairModalImmediateRef.current(target.id, 'choice');
        return;
      }

      const delivery = DELIVERY_CATALOG[deliveryId];
      if (!delivery) return;

      const now = Date.now();
      const recentDeliveries = recentDeliveryOrdersRef.current.filter((d) => now - d.at <= 15 * 60_000);

      if (pet.hunger >= 92) {
        addFloatingNotice(
          pet.x,
          pet.y - 32,
          'Barriga cheia! Não cabe mais delivery!',
          '#D97706'
        );
        if (
          now - lastDeliveryComplaintAtRef.current >= 22_000 &&
          pet.state !== 'SLEEPING' &&
          pet.state !== 'USING_TOILET' &&
          pet.state !== 'BATHING' &&
          triggerScreenApproachRef.current
        ) {
          lastDeliveryComplaintAtRef.current = now;
          lastOverspendApproachAtRef.current = now;
          triggerScreenApproachRef.current('approach_no_knock', 'overspending_fourth_wall', {
            itemName: delivery.name,
            spentAmount: delivery.price,
            purchaseCount: Math.max(1, recentDeliveries.length),
            disagreedCategory: 'delivery_stuffed',
            actionKind: 'overspending',
          });
        } else {
          const lineRes = buildScreenApproachEventLine(pet, {
            mode: 'approach_no_knock',
            reason: 'overspending_fourth_wall',
            adultMode: adultModeRef.current,
            lastLineId: lastApproachLineIdRef.current,
            recentLineIds: recentApproachLineIdsRef.current,
            lastTone: lastApproachToneRef.current,
            timeOfDay: timeOfDayRef.current,
            weather: weatherRef.current,
            itemName: delivery.name,
            spentAmount: delivery.price,
            purchaseCount: Math.max(1, recentDeliveries.length),
            disagreedCategory: 'delivery_stuffed',
          });
          lastApproachLineIdRef.current = lineRes.id;
          recentApproachLineIdsRef.current = [
            lineRes.id,
            ...recentApproachLineIdsRef.current.filter((id) => id !== lineRes.id),
          ].slice(0, 6);
          lastApproachToneRef.current = lineRes.tone;
          pet.bubbleText = lineRes.text;
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 5.2;
          lastSpokenBubbleRef.current = lineRes.text;
          triggerHudBubble(lineRes.text, 'speech');
        }
        return;
      }

      if (coinsRef.current < delivery.price) {
        addFloatingNotice(
          target.x,
          target.y - 28,
          `Precisa de ${delivery.price} moedas para o delivery!`,
          '#DC2626'
        );
        return;
      }

      setCoins((c) => {
        const next = Math.max(0, c - delivery.price);
        coinsRef.current = next;
        return next;
      });

      recentDeliveries.push({
        at: now,
        itemId: deliveryId,
        itemName: delivery.name,
        price: delivery.price,
      });
      recentDeliveryOrdersRef.current = recentDeliveries.slice(-12);

      const hungerBefore = pet.hunger;
      fridgeInspectCountRef.current = 0;
      lastDirectPetContactAtRef.current = now;

      pet.secondsWithoutAttention = 0;
      pet.hunger = Math.min(100, pet.hunger + delivery.hungerGain);
      pet.health = Math.max(10, Math.min(100, pet.health + delivery.healthGain));
      pet.energy = Math.min(100, pet.energy + delivery.energyGain);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + delivery.mentalGain);
      pet.bathroomUrgency = Math.min(100, (pet.bathroomUrgency ?? 0) + delivery.bathroomUrgencyDelta);
      const affGain = applyAffinityGain(pet, delivery.affinityGain);
      if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 6);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.2);
      pet.pendingDiaryEntry = true;
      pushPetMemory(pet, `Pedi ${delivery.name} por delivery na geladeira (-${delivery.price} moedas).`);
      soundFx.playEat();
      incrementDirtyDishes(1);
      const fridgeBroke = recordFurnitureUsage(fridgeId);
      const diningTable = furnitureRef.current.find(
        (f) => f.type === 'dining_table' && !f.isBroken
      );
      if (diningTable) {
        recordFurnitureUsage(diningTable.id, { suppressRepairModal: fridgeBroke });
      }

      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `🛵 ${delivery.name} (-${delivery.price}🪙) · +${delivery.hungerGain} Fome · +${affGain} Afinidade`,
        '#EA580C'
      );

      const isStuffed = hungerBefore >= 72 || pet.hunger >= 88;
      const isExcessDelivery = recentDeliveries.length >= 2;

      if (isStuffed || isExcessDelivery) {
        const complaintCategory = isStuffed ? 'delivery_stuffed' : 'delivery_excess';
        if (
          now - lastDeliveryComplaintAtRef.current >= 22_000 &&
          pet.state !== 'SLEEPING' &&
          pet.state !== 'USING_TOILET' &&
          pet.state !== 'BATHING' &&
          triggerScreenApproachRef.current
        ) {
          lastDeliveryComplaintAtRef.current = now;
          lastOverspendApproachAtRef.current = now;
          triggerScreenApproachRef.current('approach_no_knock', 'overspending_fourth_wall', {
            itemName: delivery.name,
            spentAmount: delivery.price,
            purchaseCount: recentDeliveries.length,
            disagreedCategory: complaintCategory,
            actionKind: 'overspending',
          });
        } else {
          const lineRes = buildScreenApproachEventLine(pet, {
            mode: 'approach_no_knock',
            reason: 'overspending_fourth_wall',
            adultMode: adultModeRef.current,
            lastLineId: lastApproachLineIdRef.current,
            recentLineIds: recentApproachLineIdsRef.current,
            lastTone: lastApproachToneRef.current,
            timeOfDay: timeOfDayRef.current,
            weather: weatherRef.current,
            itemName: delivery.name,
            spentAmount: delivery.price,
            purchaseCount: recentDeliveries.length,
            disagreedCategory: complaintCategory,
          });
          lastApproachLineIdRef.current = lineRes.id;
          recentApproachLineIdsRef.current = [
            lineRes.id,
            ...recentApproachLineIdsRef.current.filter((id) => id !== lineRes.id),
          ].slice(0, 6);
          lastApproachToneRef.current = lineRes.tone;
          pet.bubbleText = lineRes.text;
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 5.2;
          lastSpokenBubbleRef.current = lineRes.text;
          triggerHudBubble(lineRes.text, 'speech');
        }
      } else {
        pet.bubbleText = `${delivery.emoji} ${delivery.name} chegou na hora! (+${delivery.hungerGain} fome)`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 3.6;
        lastSpokenBubbleRef.current = pet.bubbleText;
      }

      setHudStats((prev) => ({
        ...prev,
        hunger: pet.hunger,
        health: pet.health,
        energy: pet.energy,
        mentalEnergy: pet.mentalEnergy,
        affinity: pet.affinity,
        bathroomUrgency: pet.bathroomUrgency ?? 0,
      }));
      persistPetSnapshot(pet);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      incrementDirtyDishes,
      persistPetSnapshot,
      recordFurnitureUsage,
      triggerHudBubble,
    ]
  );

  const handleOrderDeliveryFromFridge = useCallback(
    (deliveryId: DeliveryItemId, fridgeId: string) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }

      const target = furnitureRef.current.find(
        (f) => f.id === fridgeId && isFridgeFurniture(f.type)
      );
      if (!target) return;
      if (target.isBroken) {
        addFloatingNotice(target.x, target.y - 28, 'Geladeira quebrada! Conserte antes.', '#DC2626');
        return;
      }

      const delivery = DELIVERY_CATALOG[deliveryId];
      if (!delivery) return;

      const now = Date.now();
      const recentDeliveries = recentDeliveryOrdersRef.current.filter((d) => now - d.at <= 15 * 60_000);

      if (pet.hunger >= 92) {
        setFridgeModalId(null);
        addFloatingNotice(
          pet.x,
          pet.y - 32,
          'Barriga cheia! Não cabe mais delivery!',
          '#D97706'
        );
        if (
          now - lastDeliveryComplaintAtRef.current >= 22_000 &&
          pet.state !== 'SLEEPING' &&
          pet.state !== 'USING_TOILET' &&
          pet.state !== 'BATHING' &&
          triggerScreenApproachRef.current
        ) {
          lastDeliveryComplaintAtRef.current = now;
          lastOverspendApproachAtRef.current = now;
          triggerScreenApproachRef.current('approach_no_knock', 'overspending_fourth_wall', {
            itemName: delivery.name,
            spentAmount: delivery.price,
            purchaseCount: Math.max(1, recentDeliveries.length),
            disagreedCategory: 'delivery_stuffed',
            actionKind: 'overspending',
          });
        } else {
          const lineRes = buildScreenApproachEventLine(pet, {
            mode: 'approach_no_knock',
            reason: 'overspending_fourth_wall',
            adultMode: adultModeRef.current,
            lastLineId: lastApproachLineIdRef.current,
            recentLineIds: recentApproachLineIdsRef.current,
            lastTone: lastApproachToneRef.current,
            timeOfDay: timeOfDayRef.current,
            weather: weatherRef.current,
            itemName: delivery.name,
            spentAmount: delivery.price,
            purchaseCount: Math.max(1, recentDeliveries.length),
            disagreedCategory: 'delivery_stuffed',
          });
          lastApproachLineIdRef.current = lineRes.id;
          recentApproachLineIdsRef.current = [
            lineRes.id,
            ...recentApproachLineIdsRef.current.filter((id) => id !== lineRes.id),
          ].slice(0, 6);
          lastApproachToneRef.current = lineRes.tone;
          pet.bubbleText = lineRes.text;
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 5.2;
          lastSpokenBubbleRef.current = lineRes.text;
          triggerHudBubble(lineRes.text, 'speech');
        }
        return;
      }

      if (coinsRef.current < delivery.price) {
        addFloatingNotice(
          target.x,
          target.y - 28,
          `Precisa de ${delivery.price} moedas para o delivery!`,
          '#DC2626'
        );
        return;
      }

      setFridgeModalId(null);
      enqueueActionRef.current({
        kind: 'serve_delivery',
        label: `Delivery: ${delivery.name}`,
        emoji: delivery.emoji,
        targetPoint: getApproachPoint(target, houseTierRef.current),
        furnitureId: target.id,
        deliveryId,
      });
    },
    [addFloatingNotice, triggerHudBubble]
  );

  const handleCallTechnician = useCallback(
    (furnitureId: string) => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!target || !target.isBroken) return;
      const cost = getInstantRepairCost(
        hasToolkitRef.current,
        hasHappinessBoost(petRef.current, 'olho_clinico_reforma')
      );
      if (coinsRef.current < cost) {
        addFloatingNotice(target.x, target.y - 28, `Precisa de ${cost} moedas!`, '#DC2626');
        return;
      }
      setCoins((c) => {
        const next = Math.max(0, c - cost);
        coinsRef.current = next;
        return next;
      });
      const maxDur = getFurnitureDurabilityProfile(target.type).maxDurability;
      const updated = furnitureRef.current.map((item) =>
        item.id === furnitureId
          ? {
              ...item,
              isBroken: false,
              durability: maxDur,
              maxDurability: maxDur,
              wearCount: 0,
              damage: 0,
            }
          : item
      );
      furnitureRef.current = updated;
      setFurniture(updated);
      setRepairModal((prev) =>
        prev.furnitureId === furnitureId
          ? { open: false, furnitureId: null, initialMode: 'choice' }
          : prev
      );
      soundFx.playRepairSuccess();
      spawnParticleBurst(target.x, target.y - 10, 'star', 8);
      addFloatingNotice(
        target.x,
        target.y - 30,
        hasToolkitRef.current
          ? `🛠️ Consertado com Kit! (-${cost} moedas)`
          : `👷 Consertado na hora! (-${cost} moedas)`,
        '#059669'
      );
      incrementPersonalityCounter(petRef.current, 'cleaningAndRepairs', 1);
      applyAffinityGain(petRef.current, 1.5);
      completeWish('repair_object');
      refreshDailyWishes();
      recordCoinPurchaseRef.current?.({
        amount: cost,
        itemName: hasToolkitRef.current ? 'Conserto Rápido (Kit)' : 'Conserto na Hora',
        category: 'utility',
      });
    },
    [
      addFloatingNotice,
      completeWish,
      incrementPersonalityCounter,
      refreshDailyWishes,
      spawnParticleBurst,
    ]
  );

  const openRepairModalImmediate = useCallback(
    (furnitureId: string, mode: 'choice' | 'minigame' = 'choice') => {
      if (mode === 'choice') {
        const now = Date.now();
        const prev = brokenTryTrackerRef.current;
        if (prev.id === furnitureId && now - prev.lastAt < 30_000) {
          const nextCount = prev.count + 1;
          brokenTryTrackerRef.current = { id: furnitureId, count: nextCount, lastAt: now };
          if (nextCount >= 3) {
            unlockAchievement('ach_teimoso_quebrado');
          }
        } else {
          brokenTryTrackerRef.current = { id: furnitureId, count: 1, lastAt: now };
        }
      }
      setSelectedFurnitureId(null);
      setRepairModal({ open: true, furnitureId, initialMode: mode });
    },
    [unlockAchievement]
  );
  openRepairModalImmediateRef.current = openRepairModalImmediate;

  const handleOpenRepairChoice = useCallback(
    (furnitureId: string) => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!target) return;
      openRepairModalImmediate(target.id, 'choice');
    },
    [openRepairModalImmediate]
  );

  const handleOpenRepairMinigame = useCallback((furnitureId: string) => {
    const target = furnitureRef.current.find((f) => f.id === furnitureId);
    if (!target) return;
    enqueueActionRef.current({
      kind: 'repair_furniture',
      label: `Consertar ${FURNITURE_CATALOG[target.type].shortName}`,
      emoji: '🔧',
      targetPoint: getApproachPoint(target, houseTierRef.current),
      furnitureId: target.id,
      repairMode: 'minigame',
    });
  }, []);

  const handleRepairMinigameSuccess = useCallback(
    (furnitureId: string, xpGained: number) => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!target) return;
      const pet = petRef.current;
      const maxDur = getFurnitureDurabilityProfile(target.type).maxDurability;
      const updated = furnitureRef.current.map((item) =>
        item.id === furnitureId
          ? {
              ...item,
              isBroken: false,
              durability: maxDur,
              maxDurability: maxDur,
              wearCount: 0,
              damage: 0,
            }
          : item
      );
      furnitureRef.current = updated;
      setFurniture(updated);
      applyTraitGain(pet, 'nerd', 2);
      applyTraitGain(pet, 'trabalhador', 2);
      incrementPersonalityCounter(pet, 'cleaningAndRepairs', 1);
      const affGain = applyAffinityGain(pet, 3);
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 10);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 8);
      awardSkillXp('mecanica', xpGained || REPAIR_XP_REWARD, target);
      soundFx.playRepairSuccess();
      spawnParticleBurst(target.x, target.y - 10, 'star', 8);
      pet.secondsWithoutAttention = 0;
      const label = FURNITURE_CATALOG[target.type].shortName;
      pet.bubbleText = `🔧 Consertei ${label} sozinho! (+${xpGained || REPAIR_XP_REWARD} XP · -10% Higiene)`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(pet, `Consertei ${label} com minhas próprias mãos!`);
      addFloatingNotice(
        target.x,
        target.y - 30,
        `🔧 Consertado! +${xpGained || REPAIR_XP_REWARD} XP Mecânica${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}`,
        '#059669'
      );
      completeWish('repair_object');
      refreshDailyWishes();
      setHudStats((prev) => ({
        ...prev,
        hygiene: pet.hygiene,
        mentalEnergy: pet.mentalEnergy,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      awardSkillXp,
      completeWish,
      persistPetSnapshot,
      refreshDailyWishes,
      spawnParticleBurst,
    ]
  );

  const triggerSelfRepairRoll = useCallback(
    (furnitureId: string): boolean => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!target || !target.isBroken) return false;
      openRepairModalImmediate(furnitureId, 'minigame');
      return true;
    },
    [openRepairModalImmediate]
  );

  const handleRepairMinigameFail = useCallback(
    (furnitureId: string, xpGained: number) => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      const pet = petRef.current;
      applyTraitGain(pet, 'trabalhador', 1);
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 6);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 6);
      awardSkillXp('mecanica', xpGained || REPAIR_TRY_XP_REWARD, target ?? pet);
      soundFx.playRepairFail();
      pet.secondsWithoutAttention = 0;
      pet.bubbleText = 'Ops, quase consegui! Posso tentar de novo ou chamar o Técnico!';
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
      addFloatingNotice(
        target?.x ?? pet.x,
        (target?.y ?? pet.y) - 28,
        `Quase! +${xpGained || REPAIR_TRY_XP_REWARD} XP · -6% Higiene`,
        '#D97706'
      );
      setHudStats((prev) => ({
        ...prev,
        hygiene: pet.hygiene,
        mentalEnergy: pet.mentalEnergy,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    },
    [addFloatingNotice, applyTraitGain, awardSkillXp, persistPetSnapshot]
  );

  const handleWatchTv = useCallback(
    (tvId: string) => {
      const target = furnitureRef.current.find((f) => f.id === tvId && isTvFurniture(f.type));
      if (!target) return;
      if (target.isBroken) {
        handleOpenRepairChoice(tvId);
        return;
      }
      if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(target.type)) {
        addFloatingNotice(target.x, target.y - 28, '⚡ Luz cortada! Pague a conta.', '#DC2626');
        return;
      }
      const nowMs = Date.now();
      const remainingMs = tvCooldownEndRef.current > nowMs ? tvCooldownEndRef.current - nowMs : 0;
      if (remainingMs > 0) {
        const timerText = formatCountdownClock(remainingMs);
        const msg = `📺 TV em descanso! Volte em ${timerText}`;
        const pet = petRef.current;
        pet.bubbleText = `📺 TV em descanso! Assistimos de novo em ${timerText}.`;
        pet.bubbleKind = 'thought';
        pet.bubbleTimer = 3.2;
        lastSpokenBubbleRef.current = pet.bubbleText;
        addFloatingNotice(target.x, target.y - 28, msg, '#6C6054');
        setSoccerCooldownBanner(msg);
        if (soccerBannerTimerRef.current !== null) {
          window.clearTimeout(soccerBannerTimerRef.current);
        }
        soccerBannerTimerRef.current = window.setTimeout(() => {
          setSoccerCooldownBanner(null);
          soccerBannerTimerRef.current = null;
        }, 3600);
        return;
      }
      setTvChannelModalId(target.id);
    },
    [addFloatingNotice, handleOpenRepairChoice]
  );

  const finishWatchingTvOnTimer = useCallback(
    (tvId: string | null, channel: TvChannelId, pet: PetState) => {
      if (tvChannelTimerRef.current !== null) {
        window.clearTimeout(tvChannelTimerRef.current);
        tvChannelTimerRef.current = null;
      }
      activeTvChannelRef.current = null;
      const target =
        (tvId ? furnitureRef.current.find((f) => f.id === tvId && isTvFurniture(f.type)) : null) ??
        furnitureRef.current.find((f) => isTvFurniture(f.type)) ??
        null;
      const tierBonus = target ? getApplianceTierBonus(target.type).funBonus : 0;
      const noticeX = target?.x ?? pet.x;
      const noticeY = (target?.y ?? pet.y) - 28;

      pet.secondsWithoutAttention = 0;
      if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 6);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);
      pet.boredom = Math.max(0, pet.boredom - 18);

      if (channel === 'football') {
        const funGain = 14 + tierBonus;
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + funGain);
        applyTraitGain(pet, 'competitivo', 3);
        incrementPersonalityCounter(pet, 'sportsAndGames', 1);
        pet.bubbleText = '⚽ GOOOL! Que jogão emocionante na TV!';
        addFloatingNotice(
          noticeX,
          noticeY,
          `⚽ +${funGain} Diversão · +3 Competitivo`,
          '#059669'
        );
        pushPetMemory(pet, 'Assisti a um jogo de futebol emocionante na TV!');
      } else if (channel === 'news') {
        const funGain = 10 + tierBonus;
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + funGain);
        applyTraitGain(pet, 'curioso', 3);
        incrementPersonalityCounter(pet, 'newsAndResearch', 1);
        awardSkillXp('criatividade', 12, target ?? pet);
        pet.bubbleText = '📰 Que reportagem interessante no Jornal!';
        addFloatingNotice(
          noticeX,
          noticeY,
          `📰 +${funGain} Diversão · +12 XP Lógica · +3 Curioso`,
          '#0284C7'
        );
        pushPetMemory(pet, 'Assisti ao Jornal na TV e fiquei bem informado!');
      } else {
        const funGain = 12 + tierBonus;
        const inspGain = 10 + Math.round(tierBonus * 0.5);
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + funGain);
        pet.inspiration = Math.min(100, pet.inspiration + inspGain);
        applyTraitGain(pet, 'artistico', 3);
        incrementPersonalityCounter(pet, 'creativeAndDiary', 1);
        pet.bubbleText = '🎬 Esse filme da sessão da tarde é pura arte!';
        addFloatingNotice(
          noticeX,
          noticeY,
          `🎬 +${funGain} Diversão · +${inspGain} Inspiração · +3 Criativo`,
          '#7C3AED'
        );
        pushPetMemory(pet, 'Assisti a um filme inspirador na TV da sala!');
      }

      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.4;
      lastSpokenBubbleRef.current = pet.bubbleText;
      if (target) {
        recordFurnitureUsage(target.id);
      }
      completeWish('watch_tv_channel');
      setHudStats((prev) => ({
        ...prev,
        state: pet.state,
        mentalEnergy: pet.mentalEnergy,
        inspiration: pet.inspiration,
        traits: { ...pet.traits },
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    },
    [
      addFloatingNotice,
      applyTraitGain,
      awardSkillXp,
      completeWish,
      persistPetSnapshot,
      recordFurnitureUsage,
    ]
  );
  finishWatchingTvRef.current = finishWatchingTvOnTimer;

  const executeWatchTvChannelOnArrival = useCallback(
    (tvId: string, channel: TvChannelId): boolean => {
      const target = furnitureRef.current.find((f) => f.id === tvId && isTvFurniture(f.type));
      if (!target) return false;
      if (target.isBroken) {
        openRepairModalImmediateRef.current(target.id, 'choice');
        return false;
      }
      if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(target.type)) {
        addFloatingNotice(target.x, target.y - 28, '⚡ Luz cortada! Pague a conta.', '#DC2626');
        return false;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return false;
      }

      lastDirectPetContactAtRef.current = Date.now();
      pet.secondsWithoutAttention = 0;
      activeTvChannelRef.current = channel;
      if (tvChannelTimerRef.current !== null) {
        window.clearTimeout(tvChannelTimerRef.current);
      }
      tvChannelTimerRef.current = window.setTimeout(() => {
        activeTvChannelRef.current = null;
        tvChannelTimerRef.current = null;
      }, 6500);

      const dx = target.x - pet.x;
      const dy = target.y - pet.y;
      const dist = Math.hypot(dx, dy) || 1;
      pet.lookX = dx / dist;
      pet.lookY = dy / dist;
      pet.isLookingAtScreen = false;
      pet.targetFurnitureId = target.id;
      pet.pendingTvChannel = channel;
      pet.state = 'WATCHING_TV';
      pet.stateTimer = 3.2;
      pet.bubbleText =
        channel === 'football'
          ? '📺 Acompanhando o jogo perto do sofá...'
          : channel === 'news'
            ? '📺 Vendo as notícias na TV...'
            : '📺 Curtindo o filminho na sala...';
      pet.bubbleKind = 'thought';
      pet.bubbleTimer = 3.2;
      soundFx.playTvZap();
      setHudStats((prev) => ({ ...prev, state: pet.state }));
      return true;
    },
    [addFloatingNotice]
  );

  const handleSelectTvChannel = useCallback(
    (tvId: string, channel: TvChannelId) => {
      const target = furnitureRef.current.find((f) => f.id === tvId && isTvFurniture(f.type));
      setTvChannelModalId(null);
      if (!target || target.isBroken) return;
      if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(target.type)) {
        addFloatingNotice(target.x, target.y - 28, '⚡ Luz cortada! Pague a conta.', '#DC2626');
        return;
      }
      if (petRef.current.state === 'WORKING') {
        addFloatingNotice(petRef.current.x, petRef.current.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }
      const nowMs = Date.now();
      const remainingMs = tvCooldownEndRef.current > nowMs ? tvCooldownEndRef.current - nowMs : 0;
      if (remainingMs > 0) {
        const timerText = formatCountdownClock(remainingMs);
        addFloatingNotice(target.x, target.y - 28, `📺 TV em descanso! Volte em ${timerText}`, '#6C6054');
        return;
      }
      const endAt = nowMs + TV_COOLDOWN_MS;
      tvCooldownEndRef.current = endAt;
      setTvCooldownEndTime(endAt);
      try {
        localStorage.setItem(STORAGE_KEYS.TV_COOLDOWN_END, String(endAt));
      } catch {
        // Ignore storage quota errors
      }
      setSoccerCooldownBanner(null);

      const channelMeta =
        channel === 'football'
          ? { label: 'TV: Futebol', emoji: '⚽' }
          : channel === 'news'
            ? { label: 'TV: Jornal', emoji: '📰' }
            : { label: 'TV: Filmes', emoji: '🎬' };
      enqueueActionRef.current({
        kind: 'watch_tv_channel',
        label: channelMeta.label,
        emoji: channelMeta.emoji,
        targetPoint: getTvWatchApproachPoint(target, furnitureRef.current, houseTierRef.current),
        furnitureId: target.id,
        tvChannel: channel,
      });
    },
    [addFloatingNotice]
  );

  const handleSleepOnBed = useCallback(
    (bedId: string, mode: 'nap' | 'deep') => {
      const item = furnitureRef.current.find(
        (f) =>
          f.id === bedId &&
          (isBedFurniture(f.type) || f.type === 'sofa' || f.type === 'armchair')
      );
      if (!item) return;
      if (item.isBroken) {
        handleOpenRepairChoice(bedId);
        return;
      }
      enqueueActionRef.current({
        kind: 'sleep_bed',
        label: mode === 'nap' ? 'Cochilar' : 'Dormir',
        emoji: mode === 'nap' ? '💤' : '🛌',
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
        sleepMode: mode,
      });
    },
    [handleOpenRepairChoice]
  );

  const handleWakeUpPet = useCallback(() => {
    const pet = petRef.current;
    if (pet.state !== 'SLEEPING') return;
    const usedBedId = pet.targetFurnitureId;
    lastDirectPetContactAtRef.current = Date.now();
    pet.secondsWithoutAttention = 0;
    pet.state = 'WANDERING';
    pet.targetFurnitureId = null;
    pet.sleepEndTime = undefined;
    pet.sleepMode = undefined;
    pet.sleepTargetEnergy = undefined;
    pet.stateTimer = 1.6;
    pet.isLookingAtScreen = true;
    pet.bubbleText = '⏰ Acordei! Pronto pra mais uma!';
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 3.2;
    lastSpokenBubbleRef.current = pet.bubbleText;
    soundFx.playPlace();
    addFloatingNotice(pet.x, pet.y - 30, '⏰ Acordou agora!', '#D97706');
    setSelectedFurnitureId(null);
    if (usedBedId) {
      const bedBroke = recordFurnitureUsage(usedBedId);
      if (timeOfDayRef.current === 'night' || timeOfDayRef.current === 'dusk') {
        const activeLamp = furnitureRef.current.find(
          (f) => (f.type === 'nightstand_lamp' || f.type === 'floor_lamp') && !f.isBroken
        );
        if (activeLamp) {
          recordFurnitureUsage(activeLamp.id, { suppressRepairModal: bedBroke });
        }
      }
    }
    setHudStats((prev) => ({
      ...prev,
      state: pet.state,
      energy: pet.energy,
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
  }, [addFloatingNotice, persistPetSnapshot, recordFurnitureUsage]);

  const handleUseToilet = useCallback(
    (toiletId: string) => {
      const item = furnitureRef.current.find(
        (f) => f.id === toiletId && isToiletFurniture(f.type)
      );
      if (!item) return;
      if (item.isBroken) {
        handleOpenRepairChoice(toiletId);
        return;
      }
      if (item.isDirty) {
        setSelectedFurnitureId(null);
        setBathroomMenuId(item.id);
        return;
      }
      if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(item.type)) {
        addFloatingNotice(
          item.x,
          item.y - 26,
          'Água cortada! Pague no Correio!',
          '#DC2626'
        );
        return;
      }
      enqueueActionRef.current({
        kind: 'use_toilet',
        label: 'Usar Banheiro',
        emoji: '🚽',
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
      });
    },
    [addFloatingNotice, handleOpenRepairChoice]
  );

  const removeMessFromMapImmediately = useCallback((messId: string) => {
    if (hoveredMessIdRef.current === messId) {
      hoveredMessIdRef.current = null;
    }
    const nextMesses = messesRef.current.filter((m) => m.id !== messId);
    if (nextMesses.length !== messesRef.current.length) {
      messesRef.current = nextMesses;
      setMesses(nextMesses);
      lastMessCleanedAtRef.current = Date.now();
      try {
        localStorage.setItem(STORAGE_KEYS.MESSES, JSON.stringify(nextMesses));
      } catch {
        // Ignore quota errors
      }
    }
  }, []);

  const handleCompleteCleaningMess = useCallback(
    (messId: string, messOverride?: MessSpot | null) => {
      const target =
        messOverride ??
        messesRef.current.find((m) => m.id === messId) ??
        (cleaningMessSnapshotRef.current?.id === messId
          ? cleaningMessSnapshotRef.current
          : null);
      removeMessFromMapImmediately(messId);
      setCleaningMessId(null);
      setCleaningMessSnapshot(null);

      if (completedMessIdsRef.current.has(messId)) return;
      completedMessIdsRef.current.add(messId);
      if (completedMessIdsRef.current.size > 40) {
        const first = completedMessIdsRef.current.values().next().value;
        if (first) completedMessIdsRef.current.delete(first);
      }

      const CLEANING_MESS_HYGIENE_LOSS = 18;
      const pet = petRef.current;
      const noticeX = target?.x ?? pet.x;
      const noticeY = target?.y ?? pet.y;
      lastDirectPetContactAtRef.current = Date.now();
      pet.secondsWithoutAttention = 0;
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - CLEANING_MESS_HYGIENE_LOSS);
      const affGain = applyAffinityGain(pet, 2);
      incrementPersonalityCounter(pet, 'cleaningAndRepairs', 1);
      const cleanXpMult = hasHappinessBoost(pet, 'radar_pragas_bagunca') ? 1.4 : 1;
      const cleanXp = Math.round(6 * cleanXpMult);
      awardSkillXp('mecanica', cleanXp, { x: noticeX, y: noticeY });
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 6);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.8);
      pet.bubbleText = '🧽 Que alívio, a casa ficou limpinha de novo!';
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.8;
      lastSpokenBubbleRef.current = pet.bubbleText;
      soundFx.playCleanScrub();
      addFloatingNotice(
        noticeX,
        noticeY - 24,
        `🧽 Limpo! -${CLEANING_MESS_HYGIENE_LOSS}% Higiene · +${affGain} Afinidade`,
        '#059669'
      );
      setHudStats((prev) => ({
        ...prev,
        hygiene: pet.hygiene,
        mentalEnergy: pet.mentalEnergy,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    },
    [addFloatingNotice, applyAffinityGain, persistPetSnapshot, removeMessFromMapImmediately]
  );

  const handleCompleteCleaningFurniture = useCallback(
    (furnitureId: string) => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      setCleaningFurnitureId(null);
      if (!target) {
        advanceActionQueueRef.current();
        return;
      }

      const updated = furnitureRef.current.map((item) =>
        item.id === furnitureId
          ? {
              ...item,
              dirtiness: 0,
              isDirty: false,
            }
          : item
      );
      furnitureRef.current = updated;
      setFurniture(updated);

      const pet = petRef.current;
      const CLEANING_FIXTURE_HYGIENE_LOSS = 12;
      lastDirectPetContactAtRef.current = Date.now();
      pet.secondsWithoutAttention = 0;
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - CLEANING_FIXTURE_HYGIENE_LOSS);
      const affGain = applyAffinityGain(pet, 2);
      incrementPersonalityCounter(pet, 'cleaningAndRepairs', 1);
      const cleanXpMult = hasHappinessBoost(pet, 'radar_pragas_bagunca') ? 1.4 : 1;
      const cleanXp = Math.round(6 * cleanXpMult);
      awardSkillXp('mecanica', cleanXp, target);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 6);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.8);
      const shortName = FURNITURE_CATALOG[target.type].shortName;
      pet.bubbleText = `✨ ${shortName} está limpinho e pronto para uso!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.8;
      lastSpokenBubbleRef.current = pet.bubbleText;
      soundFx.playCleanScrub();
      spawnParticleBurst(target.x, target.y - 10, 'star', 7);
      pushPetMemory(pet, `Limpei ${shortName} no banheiro até ficar brilhando!`);
      addFloatingNotice(
        target.x,
        target.y - 28,
        `🧽 ${shortName} limpinho! -${CLEANING_FIXTURE_HYGIENE_LOSS}% Higiene · +${affGain} Afinidade`,
        '#059669'
      );
      refreshDailyWishes();
      setHudStats((prev) => ({
        ...prev,
        hygiene: pet.hygiene,
        mentalEnergy: pet.mentalEnergy,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      advanceActionQueueRef.current();
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      persistPetSnapshot,
      refreshDailyWishes,
      spawnParticleBurst,
    ]
  );

  const triggerScreenApproach = useCallback(
    (
      mode: PetApproachMode,
      reason: PetApproachReason,
      opts?: {
        callerName?: string;
        itemName?: string;
        spentAmount?: number;
        purchaseCount?: number;
        disagreedCategory?:
          | 'decor'
          | 'accessory'
          | 'espresso'
          | 'snack'
          | 'ingredient'
          | 'food_excess'
          | 'food_repeat'
          | 'delivery_excess'
          | 'delivery_stuffed'
          | 'luxury'
          | 'sequence';
        actionKind?: 'affection' | 'overspending' | 'bath' | 'acknowledge';
        hygiene?: number;
        dirtyMinutes?: number;
        customText?: string;
        customTone?: PetApproachTone;
        customLineId?: string;
      }
    ) => {
      const pet = petRef.current;
      if (
        pet.state === 'WORKING' ||
        pet.state === 'SLEEPING' ||
        pet.state === 'USING_TOILET' ||
        pet.state === 'BATHING'
      ) {
        return;
      }

      if (screenApproachTimersRef.current.knock !== undefined) {
        window.clearTimeout(screenApproachTimersRef.current.knock);
        screenApproachTimersRef.current.knock = undefined;
      }
      if (screenApproachTimersRef.current.voice !== undefined) {
        window.clearTimeout(screenApproachTimersRef.current.voice);
        screenApproachTimersRef.current.voice = undefined;
      }
      if (screenApproachTimersRef.current.autoClose !== undefined) {
        window.clearTimeout(screenApproachTimersRef.current.autoClose);
        screenApproachTimersRef.current.autoClose = undefined;
      }

      const now = Date.now();
      const lineRes = buildScreenApproachEventLine(pet, {
        mode,
        reason,
        adultMode: adultModeRef.current,
        callerName: opts?.callerName,
        lastLineId: lastApproachLineIdRef.current,
        recentLineIds: recentApproachLineIdsRef.current,
        lastTone: lastApproachToneRef.current,
        timeOfDay: timeOfDayRef.current,
        weather: weatherRef.current,
        itemName: opts?.itemName,
        spentAmount: opts?.spentAmount,
        purchaseCount: opts?.purchaseCount,
        disagreedCategory: opts?.disagreedCategory,
        hygiene: opts?.hygiene,
        dirtyMinutes: opts?.dirtyMinutes,
        customText: opts?.customText,
        customTone: opts?.customTone,
        customLineId: opts?.customLineId,
      });

      lastApproachLineIdRef.current = lineRes.id;
      recentApproachLineIdsRef.current = [
        lineRes.id,
        ...recentApproachLineIdsRef.current.filter((id) => id !== lineRes.id),
      ].slice(0, 6);
      lastApproachToneRef.current = lineRes.tone;

      pet.isLookingAtScreen = true;
      pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 2.8);

      const isTokTok = mode === 'tok_tok_idle';
      if (chatOpenRef.current) {
        tokTokActiveRef.current = false;
        appendChatMessageUnique({
          id: `msg-approach-${now}-${Math.random().toString(36).slice(2, 6)}`,
          sender: 'pet',
          text: lineRes.text,
          createdAt: now,
        });
        pet.bubbleText =
          lineRes.text.length > 74 ? `${lineRes.text.slice(0, 71)}...` : lineRes.text;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 4.2;
        lastSpokenBubbleRef.current = pet.bubbleText;
        soundFx.playReactiveApproachChime(lineRes.tone);
        return;
      }

      const knockTimestampsMs = isTokTok ? [now + 140, now + 315] : [];

      if (isTokTok) {
        lastTokTokAtRef.current = now;
        tokTokActiveRef.current = true;
        screenApproachTimersRef.current.knock = window.setTimeout(() => {
          if (tokTokActiveRef.current) {
            soundFx.playGlassKnock();
          }
        }, 140);
        screenApproachTimersRef.current.voice = window.setTimeout(() => {
          if (tokTokActiveRef.current) {
            soundFx.playPetVoice(lineRes.tone === 'grumpy' ? 'grumpy' : 'happy', 2);
          }
        }, 460);
      } else {
        tokTokActiveRef.current = false;
        if (reason === 'lack_of_affection' || reason === 'ignored_phone') {
          lastNoKnockApproachAtRef.current = now;
        }
        if (reason === 'reactive_speech') {
          lastReactiveApproachAtRef.current = now;
        }
        soundFx.playReactiveApproachChime(lineRes.tone);
      }

      const resolvedActionKind: ActiveScreenApproach['actionKind'] =
        opts?.actionKind ??
        (reason === 'overspending_fourth_wall'
          ? 'overspending'
          : reason === 'dirty_bath_fourth_wall'
            ? 'bath'
            : reason === 'reactive_speech'
              ? 'acknowledge'
              : 'affection');

      setScreenApproach({
        id: now,
        mode,
        reason,
        actionKind: resolvedActionKind,
        text: lineRes.text,
        tone: lineRes.tone,
        startedAtMs: now,
        knockTimestampsMs,
      });

      const autoDurationMs = isTokTok
        ? 12_000
        : reason === 'reactive_speech'
          ? 8_000
          : 10_500;
      screenApproachTimersRef.current.autoClose = window.setTimeout(() => {
        dismissScreenApproach();
      }, autoDurationMs);
    },
    [appendChatMessageUnique, dismissScreenApproach]
  );

  const recordCoinPurchaseAndCheckFourthWall = useCallback(
    (opts: {
      amount: number;
      itemName: string;
      itemKey?: string;
      category:
        | 'decor'
        | 'accessory'
        | 'espresso'
        | 'snack'
        | 'ingredient'
        | 'luxury'
        | 'utility'
        | 'general';
      disagreedByPet?: boolean;
    }) => {
      if (opts.amount <= 0) return;
      const now = Date.now();
      const recentWindow = recentPurchasesRef.current.filter((p) => now - p.at <= 150_000);
      recentWindow.push({
        at: now,
        amount: opts.amount,
        category: opts.category,
        itemName: opts.itemName,
        itemKey: opts.itemKey,
      });
      recentPurchasesRef.current = recentWindow.slice(-14);

      const pet = petRef.current;
      if (
        pet.state === 'WORKING' ||
        pet.state === 'SLEEPING' ||
        pet.state === 'USING_TOILET' ||
        pet.state === 'BATHING'
      ) {
        return;
      }
      if (now - lastOverspendApproachAtRef.current < OVERSPEND_FOURTH_WALL_COOLDOWN_MS) {
        return;
      }

      const isCurrentFood = opts.category === 'snack' || opts.category === 'ingredient';
      const foodEntries = recentWindow.filter(
        (p) => p.category === 'snack' || p.category === 'ingredient'
      );
      let consecutiveSameFoodCount = 0;
      if (isCurrentFood && opts.itemKey) {
        for (let i = recentWindow.length - 1; i >= 0; i--) {
          const entry = recentWindow[i];
          if (
            (entry.category === 'snack' || entry.category === 'ingredient') &&
            entry.itemKey === opts.itemKey
          ) {
            consecutiveSameFoodCount += 1;
          } else {
            break;
          }
        }
      }

      const isFoodRepeat = isCurrentFood && consecutiveSameFoodCount >= 3;
      const isFoodExcess = isCurrentFood && foodEntries.length >= 4;

      const countRecent = recentWindow.length;
      const totalRecent = recentWindow.reduce((sum, entry) => sum + entry.amount, 0);
      const isSequential = !isCurrentFood && (countRecent >= 3 || (countRecent >= 2 && totalRecent >= 220));
      const isExtravagant =
        opts.category === 'espresso' ||
        opts.category === 'accessory' ||
        (opts.category === 'luxury' && opts.amount >= 250) ||
        (opts.category === 'decor' && opts.amount >= 180) ||
        Boolean(opts.disagreedByPet);
      const isBadPriority =
        (pet.hunger < 45 || (pet.hygiene ?? 100) < 40) &&
        !isCurrentFood &&
        opts.category !== 'utility';

      if (!isFoodRepeat && !isFoodExcess && !isSequential && !isExtravagant && !isBadPriority) {
        return;
      }

      lastOverspendApproachAtRef.current = now;
      const disagreedCategory:
        | 'decor'
        | 'accessory'
        | 'espresso'
        | 'snack'
        | 'ingredient'
        | 'food_excess'
        | 'food_repeat'
        | 'luxury'
        | 'sequence' =
        opts.category === 'snack' || opts.category === 'ingredient'
          ? isFoodRepeat
            ? 'food_repeat'
            : isFoodExcess
              ? 'food_excess'
              : opts.category
          : isSequential && countRecent >= 3
            ? 'sequence'
            : opts.category === 'utility' || opts.category === 'general'
              ? 'luxury'
              : opts.category;

      const relevantCount = isCurrentFood
        ? isFoodRepeat
          ? consecutiveSameFoodCount
          : foodEntries.length
        : countRecent;

      triggerScreenApproach('approach_no_knock', 'overspending_fourth_wall', {
        itemName: opts.itemName,
        spentAmount: countRecent >= 2 ? totalRecent : opts.amount,
        purchaseCount: relevantCount,
        disagreedCategory,
        actionKind: 'overspending',
      });
    },
    [triggerScreenApproach]
  );

  triggerScreenApproachRef.current = triggerScreenApproach;
  recordCoinPurchaseRef.current = recordCoinPurchaseAndCheckFourthWall;

  const handleScreenApproachPet = useCallback(() => {
    const pet = petRef.current;
    const now = Date.now();
    lastDirectPetContactAtRef.current = now;
    lastAffectionOrPraiseAtRef.current = now;
    pet.secondsWithoutAttention = 0;

    if (pet.state !== 'WORKING') {
      const affGain = applyAffinityGain(pet, 2, true);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 5);
      applyTraitGain(pet, 'carinhoso', 1);
      incrementPersonalityCounter(pet, 'affectionAndCare', 1);
      if (pet.grumpyTimer > 0) {
        pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 8);
      }
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.0);
      pet.isLookingAtScreen = true;
      spawnHeartBurst(pet.x, pet.y - 16, 4);
      soundFx.playPetPurr();
      addFloatingNotice(pet.x, pet.y - 34, `+${affGain} Afinidade · +5 Diversão`, '#EC4899');
      completeWish('pet_affection');
      setHudStats((prev) => ({
        ...prev,
        affinity: pet.affinity,
        mentalEnergy: pet.mentalEnergy,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    }
    dismissScreenApproach();
  }, [
    addFloatingNotice,
    applyAffinityGain,
    applyTraitGain,
    completeWish,
    dismissScreenApproach,
    persistPetSnapshot,
    spawnHeartBurst,
  ]);

  const handleIgnorePhoneCall = useCallback(
    (callToDismiss?: ActivePhoneCall | null) => {
      const active = callToDismiss ?? ringingPhoneCallRef.current;
      if (phoneRingTimeoutRef.current !== null) {
        window.clearTimeout(phoneRingTimeoutRef.current);
        phoneRingTimeoutRef.current = null;
      }
      setPhoneCallModalOpen(false);
      setRingingPhoneCall(null);
      ringingPhoneCallRef.current = null;
      if (!active) return;

      const pet = petRef.current;
      if (pet.state !== 'WORKING' && pet.state !== 'SLEEPING') {
        const now = Date.now();
        const isLongIdle =
          now - lastDirectPetContactAtRef.current >= TOK_TOK_IDLE_MS - 30_000 ||
          pet.secondsWithoutAttention >= 270;
        if (isLongIdle) {
          unansweredPhoneCallerRef.current = active.caller;
          pet.isLookingAtScreen = true;
          pet.bubbleText = 'Chamada perdida...';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 3.2;
          triggerHudBubble(pet.bubbleText, 'thought');
        } else {
          triggerScreenApproach('approach_no_knock', 'ignored_phone', {
            callerName: active.caller,
          });
        }
      }
    },
    [triggerHudBubble, triggerScreenApproach]
  );

  const buildPhoneCallPetReply = useCallback((call: ActivePhoneCall, pet: PetState): string => {
    const callerLower = call.caller.toLowerCase();
    if (call.rewardCoins > 0) {
      return `Oba!! Valeu demais, ${call.caller}! Já guardei +${call.rewardCoins} moedas no cofrinho!`;
    }
    if (callerLower.includes('tia cotinha')) {
      return pet.hunger >= 55
        ? 'Oi Tia Cotinha!! Já comi direitinho sim, tô bem forte! Um cheiro pra senhora!'
        : 'Oi Tia Cotinha! Tô com um pouquinho de fome, mas já já vou atacar a geladeira!';
    }
    if (callerLower.includes('padaria') || callerLower.includes('seu zé')) {
      return 'Hmm, pão de queijo quentinho!! Daqui a pouco a gente passa aí na padaria, Seu Zé!';
    }
    if (callerLower.includes('dona clara')) {
      return 'Haha, esses gatos não param quietos mesmo, Dona Clara! Aqui em casa tá tudo sob controle!';
    }
    if (callerLower.includes('pizzaria')) {
      return 'Aqui não é o senhor Calabresa não, mas um petisco caiu superbem na ideia!';
    }
    if (callerLower.includes('rádio')) {
      return 'Adorei a previsão do tempo! Preguiça no sofá hoje é ordem oficial da rádio!';
    }
    if (callerLower.includes('bento')) {
      return 'Cuidado com o tapete, Carteiro Bento! Passa aqui no correio depois pra contar essa fofoca!';
    }
    if (callerLower.includes('fã-clube')) {
      return 'Sério que me acharam estiloso na janela?! Tô até ajeitando as orelhas aqui, obrigado!';
    }
    if (callerLower.includes('tio osvaldo')) {
      return 'Sei sei, Tio Osvaldo... o peixe gigante sempre escapa na curva! Mas um dia a gente pesca junto!';
    }
    if (callerLower.includes('maricota')) {
      return 'Haha! Uma meia gigante pro cachorro parece bem quentinha pro inverno, Dona Maricota!';
    }
    if (callerLower.includes('escola')) {
      return 'Força aí no violão! Se quiser, a gente ensaia um dueto depois aqui na sala!';
    }
    if (callerLower.includes('oficina')) {
      return 'Anotado! Nada de bater na TV — carinho no pet resolve tudo muito melhor!';
    }
    return `Adorei falar com você, ${call.caller}! Obrigado pela ligação e manda notícias logo!`;
  }, []);

  const handleAnswerPhoneCall = useCallback(() => {
    const active = ringingPhoneCallRef.current;
    if (phoneRingTimeoutRef.current !== null) {
      window.clearTimeout(phoneRingTimeoutRef.current);
      phoneRingTimeoutRef.current = null;
    }
    setRingingPhoneCall(null);
    ringingPhoneCallRef.current = null;
    if (!active) return;

    lastDirectPetContactAtRef.current = Date.now();
    const pet = petRef.current;
    pet.secondsWithoutAttention = 0;
    if (active.rewardCoins > 0) {
      setCoins((c) => {
        const next = c + active.rewardCoins;
        coinsRef.current = next;
        return next;
      });
      soundFx.playCoin();
    } else {
      soundFx.playChatReply();
    }
    const affGain = applyAffinityGain(pet, active.rewardAffinity);
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 10);
    pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 16);
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);
    const petReply = buildPhoneCallPetReply(active, pet);
    pet.bubbleText = petReply;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 5.0;
    lastSpokenBubbleRef.current = pet.bubbleText;
    triggerHudBubble(pet.bubbleText, 'speech');
    setAnsweredPhoneCall({
      call: active,
      petReply,
      affinityGain: affGain,
    });
    setPhoneCallModalOpen(true);
    pushPetMemory(pet, `Atendemos uma ligação de ${active.caller} no telefone clássico!`);
    addFloatingNotice(
      pet.x,
      pet.y - 36,
      active.rewardCoins > 0
        ? `☎️ +${active.rewardCoins}🪙 · +${affGain} Afinidade`
        : `☎️ Ligação atendida! · +10% Diversão · +${affGain} Afinidade`,
      '#059669'
    );
    setHudStats((prev) => ({
      ...prev,
      mentalEnergy: pet.mentalEnergy,
      socialNeed: pet.socialNeed ?? 78,
      affinity: pet.affinity,
      mood: describePetMood(pet),
      recentEvents: [...pet.recentEvents],
    }));
    persistPetSnapshot(pet);
    const activePhone = furnitureRef.current.find(
      (f) => isPhoneFurniture(f.type) && !f.isBroken
    );
    if (activePhone) {
      const phoneBroke = recordFurnitureUsage(activePhone.id);
      const sideTable = furnitureRef.current.find(
        (f) => (f.type === 'side_table' || f.type === 'table') && !f.isBroken
      );
      if (sideTable) {
        recordFurnitureUsage(sideTable.id, { suppressRepairModal: phoneBroke });
      }
    }
  }, [
    addFloatingNotice,
    applyAffinityGain,
    buildPhoneCallPetReply,
    persistPetSnapshot,
    recordFurnitureUsage,
    triggerHudBubble,
  ]);

  const handleSellFurniture = useCallback(
    (id: string) => {
      const target = furnitureRef.current.find((f) => f.id === id);
      if (!target) return;
      if (
        isIndoorTrashFurniture(target.type) &&
        furnitureRef.current.filter((f) => isIndoorTrashFurniture(f.type)).length <= 1
      ) {
        addFloatingNotice(
          target.x,
          target.y - 24,
          '🗑️ A lixeira interna é essencial — mova ou gire no modo Construção!',
          '#D97706'
        );
        return;
      }

      const sellPrice = getFurnitureSellPrice(
        target.type,
        petRef.current.unlockedHappinessRewards
      );
      const updated = furnitureRef.current.filter((item) => item.id !== id);
      furnitureRef.current = updated;
      setFurniture(updated);

      const pet = petRef.current;
      if (pet.targetFurnitureId === id) {
        pet.targetFurnitureId = null;
        if (pet.state !== 'WORKING') {
          pet.state = 'WANDERING';
          pet.stateTimer = 1.2;
        }
      }

      if (sellPrice > 0) {
        setCoins((c) => {
          const next = c + sellPrice;
          coinsRef.current = next;
          return next;
        });
        soundFx.playCoin();
        addFloatingNotice(
          target.x,
          target.y - 20,
          `+${sellPrice} moedas (Vendido)`,
          '#D97706'
        );
      } else {
        pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 6);
        pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 6);
        soundFx.playRemove();
        addFloatingNotice(
          target.x,
          target.y - 20,
          'Quintal limpo! -6% Higiene · -6% Diversão',
          '#6C6054'
        );
        setHudStats((prev) => ({
          ...prev,
          hygiene: pet.hygiene,
          mentalEnergy: pet.mentalEnergy,
          mood: describePetMood(pet),
        }));
        persistPetSnapshot(pet);
      }
      setSelectedFurnitureId(null);
      refreshDailyWishes();
    },
    [addFloatingNotice, persistPetSnapshot, refreshDailyWishes]
  );

  const handleSendToBath = useCallback(
    (furnitureId: string, forcedBathMode?: BathMode) => {
      const item = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!item || !isBathFixtureFurniture(item.type)) return;
      if (item.isBroken) {
        handleOpenRepairChoice(furnitureId);
        return;
      }
      if (item.isDirty) {
        setSelectedFurnitureId(null);
        setBathroomMenuId(item.id);
        return;
      }
      if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(item.type)) {
        addFloatingNotice(
          item.x,
          item.y - 26,
          'Luz/Água cortada! Pague no Correio!',
          '#DC2626'
        );
        return;
      }
      if (!forcedBathMode) {
        setSelectedFurnitureId(null);
        setBathroomMenuId(item.id);
        return;
      }
      const bathStats = getBathVariationStats(item.type, forcedBathMode);
      enqueueActionRef.current({
        kind: 'take_bath',
        label: bathStats.label,
        emoji: '🛁',
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
        bathMode: bathStats.mode,
      });
    },
    [addFloatingNotice, handleOpenRepairChoice]
  );

  const handleRequestCleanDirtyFurniture = useCallback(
    (furnitureId: string) => {
      const item = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!item || !item.isDirty) return;
      if (!canEnqueuePreRoll('clean_furniture', item.id, item)) {
        return;
      }
      // Evaluate Free Will refusal BEFORE the pet starts walking
      if (!rollFreeWillAcceptance(true, 'clean_fixture')) {
        triggerFreeWillRefusal('clean_fixture', '🧽 Recusou limpar agora!');
        return;
      }
      const shortName = FURNITURE_CATALOG[item.type].shortName;
      enqueueActionRef.current({
        kind: 'clean_furniture',
        label: `Limpar ${shortName}`,
        emoji: '🧽',
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
        preApproved: true,
      });
    },
    [canEnqueuePreRoll, rollFreeWillAcceptance, triggerFreeWillRefusal]
  );

  const handleWashHands = useCallback(
    (sinkId: string) => {
      const item = furnitureRef.current.find((f) => f.id === sinkId && f.type === 'kitchen_sink');
      if (!item) return;
      if (item.isBroken) {
        handleOpenRepairChoice(sinkId);
        return;
      }
      enqueueActionRef.current({
        kind: 'wash_hands',
        label: 'Lavar Mãos',
        emoji: '🧼',
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
      });
    },
    [handleOpenRepairChoice]
  );

  const handleWashDishes = useCallback(
    (sinkId: string) => {
      const item = furnitureRef.current.find((f) => f.id === sinkId && f.type === 'kitchen_sink');
      if (!item || dirtyDishesRef.current <= 0) return;
      if (item.isBroken) {
        handleOpenRepairChoice(sinkId);
        return;
      }
      if (!canEnqueuePreRoll('wash_dishes', item.id, item)) {
        return;
      }
      // Evaluate Free Will refusal BEFORE walking to the sink
      if (!rollFreeWillAcceptance(true, 'dishes')) {
        triggerFreeWillRefusal('dishes', '🍽️ Recusou lavar a louça!');
        return;
      }
      enqueueActionRef.current({
        kind: 'wash_dishes',
        label: 'Lavar Louça',
        emoji: '🍽️',
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
        preApproved: true,
      });
    },
    [canEnqueuePreRoll, handleOpenRepairChoice, rollFreeWillAcceptance, triggerFreeWillRefusal]
  );

  const getDiaryPermissionChance = (affinity: number): number => {
    if (affinity > 95) return 0.95;
    if (affinity > 80) return 0.5;
    if (affinity >= 40) return 0.1;
    return 0.05;
  };

  const isPetAwayFromHomeForDiary = useCallback((): boolean => {
    return (
      petRef.current.state === 'WORKING' ||
      activeSceneRef.current !== 'home' ||
      (petCityLocationRef.current !== 'home' && !returningHomeFromGateRef.current)
    );
  }, []);

  const startDiarySneakSession = useCallback(
    (furnitureId: string | null) => {
      const now = Date.now();
      const pet = petRef.current;
      const petInsideHouse = isPointInsideHouse(pet.x, pet.y, houseTierRef.current);
      let disturbanceBonus = 0;
      if (pet.state === 'SLEEPING' && lastDiarySneakClosedAtRef.current > 0) {
        const closedAgoMs = now - lastDiarySneakClosedAtRef.current;
        if (closedAgoMs < 5000) {
          disturbanceBonus = Math.min(
            6,
            Math.max(0, lastDiarySleepElapsedRef.current * (1 - closedAgoMs / 5000) * 0.3)
          );
        }
      }
      diarySneakOpenedAtRef.current = now;
      lastDiarySleepTickAtRef.current = now;
      diarySleepDisturbanceBonusRef.current = disturbanceBonus;

      if (!petInsideHouse) {
        setDiarySneakInfo({
          situation: 'outside_yard',
          tensionPct: 0,
          tier: 'low',
          elapsedSec: 0,
        });
      } else if (pet.state === 'SLEEPING') {
        const sleepMode = pet.sleepMode ?? 'deep';
        const initialRisk = computeDiarySleepWakeRisk(sleepMode, disturbanceBonus);
        setDiarySneakInfo({
          situation: sleepMode === 'nap' ? 'sleeping_light' : 'sleeping_deep',
          tensionPct: initialRisk.tensionPct,
          tier: initialRisk.tier,
          elapsedSec: disturbanceBonus,
        });
      } else {
        setDiarySneakInfo({
          situation: 'awake_inside',
          tensionPct: 100,
          tier: 'critical',
          elapsedSec: 0,
        });
      }

      setHasUnreadDiary(false);
      setDiaryModal({ open: true, furnitureId, phase: 'reading_sneak' });
      incrementPersonalityCounter(pet, 'creativeAndDiary', 1);
      completeWish('use_diary');
    },
    [completeWish, incrementPersonalityCounter]
  );

  const handleOpenDiaryModal = useCallback(
    (furnitureId: string) => {
      const now = Date.now();
      if (
        now < modalActionCooldownUntilRef.current ||
        now < diaryCaughtCooldownUntilRef.current ||
        diaryCaughtSeqRef.current?.active
      ) {
        return;
      }
      const item = furnitureRef.current.find(
        (f) => f.id === furnitureId && f.type === 'diary'
      );
      if (!item) return;
      modalActionCooldownUntilRef.current = now + 500;
      setDiaryCaughtApproaching(false);

      const pet = petRef.current;
      if (now >= diaryLockpickCooldownEndRef.current) {
        setDiaryLockpickLastFailed(false);
      }
      if (isPetAwayFromHomeForDiary()) {
        soundFx.playRemove();
        addFloatingNotice(
          item.x,
          item.y - 26,
          pet.state === 'WORKING'
            ? `🔒 Diário trancado enquanto ${pet.name} trabalha!`
            : `🔒 Diário trancado enquanto ${pet.name} está fora de casa!`,
          '#D97706'
        );
        setDiarySneakInfo(null);
        setDiaryModal({ open: true, furnitureId: item.id, phase: 'locked_working' });
        return;
      }

      const petInsideHouse = isPointInsideHouse(pet.x, pet.y, houseTierRef.current);
      if (pet.state === 'SLEEPING' || !petInsideHouse) {
        startDiarySneakSession(item.id);
        return;
      }

      setDiarySneakInfo(null);
      setDiaryModal({ open: true, furnitureId: item.id, phase: 'choice' });
    },
    [
      addFloatingNotice,
      isPetAwayFromHomeForDiary,
      startDiarySneakSession,
    ]
  );

  const handleAskDiaryPermission = () => {
    const now = Date.now();
    if (now < modalActionCooldownUntilRef.current) return;
    if (diaryCaughtSeqRef.current?.active) return;
    modalActionCooldownUntilRef.current = now + 500;
    const pet = petRef.current;
    if (isPetAwayFromHomeForDiary()) {
      setDiarySneakInfo(null);
      setDiaryModal((prev) => ({ ...prev, phase: 'locked_working' }));
      return;
    }
    if (pet.state === 'SLEEPING' || !isPointInsideHouse(pet.x, pet.y, houseTierRef.current)) {
      startDiarySneakSession(diaryModal.furnitureId);
      return;
    }
    const chance = getDiaryPermissionChance(pet.affinity);
    if (Math.random() < chance) {
      const okText = 'Claro! Confio em você para ler meu diário.';
      pet.bubbleText = okText;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.8;
      triggerHudBubble(okText, 'speech');
      setHasUnreadDiary(false);
      setDiarySneakInfo(null);
      setDiaryModal((prev) => ({ ...prev, phase: 'reading_permitted' }));
      incrementPersonalityCounter(pet, 'creativeAndDiary', 1);
      completeWish('use_diary');
    } else {
      const nextAffinity = Math.max(0, Number((pet.affinity - 3).toFixed(2)));
      pet.affinity = nextAffinity;
      if (nextAffinity <= 0) {
        pet.chatResistance = 100;
      }
      const refusedText =
        pet.affinity >= 80
          ? 'Hoje ainda não tô pronto pra mostrar meu diário... não insista.'
          : 'Ei, isso é muito pessoal! Não quero mostrar agora.';
      pet.bubbleText = refusedText;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.0;
      triggerHudBubble(refusedText, 'speech');
      addFloatingNotice(pet.x, pet.y - 34, '-3 Afinidade (Diário recusado)', '#DC2626');
      const paDiaryRefused = getPlayerAddressMeta(pet.playerName, pet.playerGender);
      pushPetMemory(pet, `Recusei mostrar meu diário quando ${paDiaryRefused.nameWithArticle} pediu.`);
      soundFx.playStartle();
      setHudStats((prev) => ({ ...prev, affinity: nextAffinity }));
      persistPetSnapshot(pet);
      setDiaryModal((prev) => ({ ...prev, phase: 'refused' }));
    }
  };

  const handleSneakReadDiary = () => {
    const now = Date.now();
    if (
      now < modalActionCooldownUntilRef.current ||
      now < diaryCaughtCooldownUntilRef.current ||
      diaryCaughtSeqRef.current?.active
    ) {
      return;
    }
    modalActionCooldownUntilRef.current = now + 500;
    const pet = petRef.current;
    if (isPetAwayFromHomeForDiary()) {
      setDiarySneakInfo(null);
      setDiaryModal((prev) => ({ ...prev, phase: 'locked_working' }));
      return;
    }
    if (pet.state === 'SLEEPING' || !isPointInsideHouse(pet.x, pet.y, houseTierRef.current)) {
      startDiarySneakSession(diaryModal.furnitureId);
      return;
    }
    const diaryFurn = furnitureRef.current.find((f) => f.id === diaryModal.furnitureId);
    const isAwakeInsideAtHome =
      petCityLocationRef.current === 'home' &&
      isPointInsideHouse(pet.x, pet.y, houseTierRef.current);
    if (isAwakeInsideAtHome) {
      const seesDiary = Boolean(
        diaryFurn && isPetSeeingFurniture(pet, diaryFurn, houseTierRef.current)
      );
      if (seesDiary || Math.random() < 0.25) {
        triggerDiaryCaught();
        return;
      }
    }
    startDiarySneakSession(diaryModal.furnitureId);
  };

  const handleTryDiaryLockpickWithClip = () => {
    const now = Date.now();
    if (now < modalActionCooldownUntilRef.current) return;
    if (diaryCaughtSeqRef.current?.active) return;
    modalActionCooldownUntilRef.current = now + 750;
    const pet = petRef.current;
    if (!isPetAwayFromHomeForDiary()) {
      setDiaryModal((prev) => ({ ...prev, phase: 'choice' }));
      return;
    }
    const remainingMs = Math.max(0, diaryLockpickCooldownEndRef.current - now);
    if (remainingMs > 0) {
      soundFx.playRemove();
      const diaryFurn = furnitureRef.current.find((f) => f.id === diaryModalRef.current.furnitureId);
      addFloatingNotice(
        diaryFurn?.x ?? pet.x,
        (diaryFurn?.y ?? pet.y) - 28,
        `⏳ Clips em recarga (${formatLockpickCooldownRemaining(remainingMs)})`,
        '#D97706'
      );
      return;
    }
    setDiaryModal((prev) => ({ ...prev, open: false }));
    setDiaryLockpickOpen(true);
  };

  const handleDiaryLockpickSuccess = () => {
    const pet = petRef.current;
    setDiaryLockpickOpen(false);
    setDiaryLockpickLastFailed(false);
    setHasUnreadDiary(false);
    incrementPersonalityCounter(pet, 'creativeAndDiary', 1);
    completeWish('use_diary');
    const diaryFurn =
      furnitureRef.current.find((f) => f.id === diaryModalRef.current.furnitureId) ??
      furnitureRef.current.find((f) => f.type === 'diary');
    addFloatingNotice(
      diaryFurn?.x ?? pet.x,
      (diaryFurn?.y ?? pet.y) - 28,
      '🔓 Cadeado aberto com clips!',
      '#16A34A'
    );
    if (isPetAwayFromHomeForDiary()) {
      setDiarySneakInfo(null);
      setDiaryModal({
        open: true,
        furnitureId: diaryFurn?.id ?? diaryModalRef.current.furnitureId,
        phase: 'reading_lockpicked',
      });
    } else {
      startDiarySneakSession(diaryFurn?.id ?? diaryModalRef.current.furnitureId);
    }
  };

  const handleDiaryLockpickFailed = useCallback(
    (_reason: 'minigame_fail' | 'post_roll') => {
      const endAt = Date.now() + DIARY_LOCKPICK_COOLDOWN_MS;
      diaryLockpickCooldownEndRef.current = endAt;
      setDiaryLockpickCooldownEndTime(endAt);
      setDiaryLockpickLastFailed(true);
      try {
        localStorage.setItem(STORAGE_KEYS.DIARY_LOCKPICK_COOLDOWN_END, String(endAt));
      } catch {
        // Ignore storage errors
      }
      const diaryFurn = furnitureRef.current.find((f) => f.id === diaryModalRef.current.furnitureId);
      addFloatingNotice(
        diaryFurn?.x ?? petRef.current.x,
        (diaryFurn?.y ?? petRef.current.y) - 28,
        '🔒 Cadeado não abriu! Clips em cooldown de 30 min.',
        '#DC2626'
      );
    },
    [addFloatingNotice]
  );

  const handleCloseDiaryLockpick = () => {
    setDiaryLockpickOpen(false);
    const diaryFurn =
      furnitureRef.current.find((f) => f.id === diaryModalRef.current.furnitureId) ??
      furnitureRef.current.find((f) => f.type === 'diary');
    setDiaryModal({
      open: true,
      furnitureId: diaryFurn?.id ?? diaryModalRef.current.furnitureId,
      phase: isPetAwayFromHomeForDiary() ? 'locked_working' : 'choice',
    });
  };

  // Shop handlers (compras vão para o Inventário Categorizado)
  const handleBuyFurniture = (type: FurnitureType) => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    const info = FURNITURE_CATALOG[type];
    const finalPrice = getDiscountedReformPrice(
      info.price,
      hasHappinessBoost(petRef.current, 'olho_clinico_reforma')
    );
    if (coinsRef.current < finalPrice) return;
    setCoins((c) => {
      const next = Math.max(0, c - finalPrice);
      coinsRef.current = next;
      return next;
    });
    const nextInv: OwnedFurnitureInventory = {
      ...ownedFurnitureInventoryRef.current,
      [type]: (ownedFurnitureInventoryRef.current[type] ?? 0) + 1,
    };
    ownedFurnitureInventoryRef.current = nextInv;
    setOwnedFurnitureInventory(nextInv);
    soundFx.playCoin();
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 34,
      `🎒 +1 ${info.shortName} no Inventário!`,
      '#059669'
    );
    const alreadyOwnsType =
      furnitureRef.current.some((f) => f.type === type) || (nextInv[type] ?? 0) > 1;
    const isDecorItem =
      isRugFurniture(type) || isNaturalYardDecor(type) || isIndoorPotFurniture(type);
    const isLuxuryOrDecor = isDecorItem || info.price >= 280;
    recordCoinPurchaseRef.current?.({
      amount: finalPrice,
      itemName: info.shortName,
      category: isDecorItem ? 'decor' : isLuxuryOrDecor ? 'luxury' : 'general',
      disagreedByPet: alreadyOwnsType || (isLuxuryOrDecor && info.price >= 220),
    });
  };

  const handleBuyFloorPack = useCallback(
    (config: RoomFloorConfig, price: number) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      if (coinsRef.current < price) return;
      setCoins((c) => {
        const next = Math.max(0, c - price);
        coinsRef.current = next;
        return next;
      });
      const voucher: FloorVoucherItem = {
        id: `fv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        style: config.style,
        color: config.color,
        price,
        purchasedAt: Date.now(),
      };
      const nextVouchers = [voucher, ...floorVouchersRef.current];
      floorVouchersRef.current = nextVouchers;
      setFloorVouchers(nextVouchers);
      soundFx.playCoin();
      const styleName = FLOOR_STYLE_CATALOG[config.style]?.name ?? 'Piso';
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 34,
        `🪵 Piso ${styleName} salvo no Inventário!`,
        '#D97706'
      );
      recordCoinPurchaseRef.current?.({
        amount: price,
        itemName: `Piso ${styleName}`,
        category: 'decor',
        disagreedByPet: price >= 200,
      });
    },
    [addFloatingNotice, showKitNoticeBanner]
  );

  const handleBuyBook = useCallback(
    (bookId: string) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      const book = BOOK_CATALOG.find((b) => b.id === bookId);
      if (!book) return;
      if (bookProgressRef.current[bookId]?.owned) return;
      const finalPrice = getDiscountedMarketPrice(
        book.price,
        hasHappinessBoost(petRef.current, 'farejador_ofertas')
      );
      if (coinsRef.current < finalPrice) return;
      setCoins((c) => {
        const next = Math.max(0, c - finalPrice);
        coinsRef.current = next;
        return next;
      });
      const prevEntry = bookProgressRef.current[bookId] ?? {
        owned: false,
        chaptersRead: 0,
        nextReadAt: 0,
      };
      const nextProgress = {
        ...bookProgressRef.current,
        [bookId]: { ...prevEntry, owned: true },
      };
      bookProgressRef.current = nextProgress;
      setBookProgress(nextProgress);
      soundFx.playDiscovery();
      pushPetMemory(petRef.current, `Comprei o livro "${book.title}" para ler na Estante!`);
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 34,
        `📚 "${book.title}" guardado na Estante & Inventário!`,
        '#7C3AED'
      );
      recordCoinPurchaseRef.current?.({
        amount: finalPrice,
        itemName: book.title,
        category: 'general',
      });
    },
    [addFloatingNotice, showKitNoticeBanner]
  );

  const handlePlaceFurnitureFromInventory = useCallback(
    (type: FurnitureType) => {
      const qty = ownedFurnitureInventoryRef.current[type] ?? 0;
      if (qty <= 0) return;
      cancelPlacementOrSeed();
      const nextInv: OwnedFurnitureInventory = {
        ...ownedFurnitureInventoryRef.current,
        [type]: Math.max(0, qty - 1),
      };
      if ((nextInv[type] ?? 0) <= 0) {
        delete nextInv[type];
      }
      ownedFurnitureInventoryRef.current = nextInv;
      setOwnedFurnitureInventory(nextInv);

      const initialSpot = findFirstValidGridSpot(
        type,
        furnitureRef.current,
        petCityLocationRef.current === 'home'
          ? { x: petRef.current.x, y: petRef.current.y }
          : undefined,
        houseTierRef.current
      );
      placingFromInventoryTypeRef.current = type;
      placingPaidPriceRef.current = 0;
      editDraftPosRef.current = initialSpot;
      editRotationRef.current = 0;
      setEditDraftPos(initialSpot);
      setEditRotation(0);
      setPlacingType(type);
      setSelectedFurnitureId(null);
      setInventoryOpen(false);
      setShopOpen(false);
      switchActiveScene('home');
      addFloatingNotice(
        initialSpot.x,
        initialSpot.y - 26,
        `Clique/arraste na casa para posicionar ${FURNITURE_CATALOG[type].shortName}`,
        '#0284C7'
      );
    },
    [addFloatingNotice, cancelPlacementOrSeed]
  );

  const handleUpgradeHouse = useCallback(
    (targetTier: HouseTier) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      const currentTier = houseTierRef.current;
      if (targetTier !== currentTier + 1) return;
      const petCurrent = petRef.current;
      const currentLevel =
        petCurrent.careerLevel ?? getCareerLevelInfo(petCurrent.careerXp ?? 0).level;
      const requiredLevel = HOUSE_TIER_REQUIRED_LEVEL[targetTier];
      if (
        targetTier > getMaxHouseTierForLevel(currentLevel) ||
        currentLevel < requiredLevel
      ) {
        addFloatingNotice(
          petCurrent.x,
          petCurrent.y - 34,
          `🔒 Requer Nível ${requiredLevel} para ampliar!`,
          '#D97706'
        );
        return;
      }
      const tierInfo = HOUSE_TIERS[targetTier];
      if (!tierInfo) return;
      const upgradePrice = getDiscountedReformPrice(
        tierInfo.price,
        hasHappinessBoost(petRef.current, 'olho_clinico_reforma')
      );
      if (coinsRef.current < upgradePrice) return;

      setCoins((c) => {
        const next = Math.max(0, c - upgradePrice);
        coinsRef.current = next;
        return next;
      });

      houseTierRef.current = targetTier;
      setHouseTier(targetTier);
      const syncedPlots = syncGardenPlotsForHouseTier(targetTier, gardenPlotsRef.current);
      gardenPlotsRef.current = syncedPlots;
      setGardenPlots(syncedPlots);
      const reorg = reorganizeFurnitureForHouseTier(furnitureRef.current, targetTier);
      furnitureRef.current = reorg.placed;
      setFurniture(reorg.placed);
      if (reorg.movedToInventory.length > 0) {
        const nextOwned: OwnedFurnitureInventory = { ...ownedFurnitureInventoryRef.current };
        for (const movedType of reorg.movedToInventory) {
          nextOwned[movedType] = (nextOwned[movedType] ?? 0) + 1;
        }
        ownedFurnitureInventoryRef.current = nextOwned;
        setOwnedFurnitureInventory(nextOwned);
        if (
          petRef.current.targetFurnitureId &&
          !reorg.placed.some((item) => item.id === petRef.current.targetFurnitureId)
        ) {
          petRef.current.targetFurnitureId = null;
          petRef.current.state = 'WANDERING';
          petRef.current.stateTimer = 1.0;
        }
      }
      if (reorg.relocatedCount > 0 || reorg.movedToInventory.length > 0) {
        const extraInvText =
          reorg.movedToInventory.length > 0
            ? ` (${reorg.movedToInventory.length} item(ns) guardados no inventário sem perda)`
            : '';
        showKitNoticeBanner(
          `📐 Móveis reajustados automaticamente para a nova planta!${extraInvText}`
        );
      }

      const pet = petRef.current;
      pet.houseTier = targetTier;
      if (isPointBlocked(pet.x, pet.y, 18, targetTier)) {
        const safePt = getRandomIndoorWalkablePoint(targetTier);
        pet.x = safePt.x;
        pet.y = safePt.y;
        pet.path = [];
      }
      const affGain = applyAffinityGain(pet, 5);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 20);
      pet.boredom = 0;
      pet.happyEyesTimer = 3.0;
      pet.bubbleText = `Nossa casa cresceu!! Agora é ${tierInfo.name} (${syncedPlots.length}/3 canteiros no quintal)!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 5.5;
      lastSpokenBubbleRef.current = pet.bubbleText;
      lastHudBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      pushPetMemory(pet, `Ampliamos nossa casa para ${tierInfo.name}!`);
      persistPetSnapshot(pet);
      soundFx.playPromotion();
      addFloatingNotice(
        pet.x,
        pet.y - 36,
        `🏠 ${tierInfo.name} · 🌱 ${syncedPlots.length}/3 canteiro(s)!${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}`,
        '#059669'
      );
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      persistPetSnapshot,
      showKitNoticeBanner,
      triggerHudBubble,
    ]
  );

  const handleWaterIndoorPot = useCallback(
    (potId: string) => {
      const pot = furnitureRef.current.find(
        (f) => f.id === potId && isIndoorPotFurniture(f.type)
      );
      if (!pot) return;
      const now = Date.now();
      const cooldownEnd = indoorPotCooldownRef.current[pot.id] ?? 0;
      if (now < cooldownEnd) {
        const secs = Math.max(1, Math.ceil((cooldownEnd - now) / 1000));
        spawnParticleBurst(pot.x, pot.y - 4, 'water', 2);
        addFloatingNotice(pot.x, pot.y - 24, `💧 Vaso já regado (${secs}s)`, '#0284C7');
        setIndoorPotTick((t) => t + 1);
        return;
      }

      enqueueActionRef.current({
        kind: 'water_indoor_pot',
        label: 'Regar Vaso',
        emoji: '🌸',
        targetPoint: getApproachPoint(pot, houseTierRef.current),
        furnitureId: pot.id,
      });
    },
    [addFloatingNotice, spawnParticleBurst]
  );

  // Live countdown ticker while an indoor plant pot is selected in InventoryBar
  useEffect(() => {
    const sel = furnitureRef.current.find((f) => f.id === selectedFurnitureId);
    if (!sel || !isIndoorPotFurniture(sel.type)) return;
    const timer = window.setInterval(() => {
      setIndoorPotTick((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [selectedFurnitureId]);

  // Rare sporadic mess spots (max 1 active, long intervals + cooldown after cleaning)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (activeScene !== 'home' || creatorState.open || timeScaleRef.current === 0) return;
      if (messesRef.current.length >= 1) return;
      if (
        petRef.current.state === 'WORKING' ||
        petRef.current.state === 'SLEEPING' ||
        petRef.current.state === 'WALKING_TO_OBJECT' ||
        petRef.current.state === 'USING_TOILET'
      ) {
        return;
      }
      if (now - lastMessSpawnAtRef.current < 1_200_000) return;
      if (now - lastMessCleanedAtRef.current < 600_000) return;
      const messChance = hasHappinessBoost(petRef.current, 'radar_pragas_bagunca')
        ? 0.078
        : 0.12;
      if (Math.random() > messChance) return;
      const spot = getSpawnableMessSpot(
        houseTierRef.current,
        furnitureRef.current,
        messesRef.current
      );
      if (!spot) return;
      const kinds: MessSpot['kind'][] = ['mud', 'crumbs', 'spill'];
      const nextMess: MessSpot = {
        id: `mess-${now}-${Math.random().toString(36).slice(2, 6)}`,
        x: spot.x,
        y: spot.y,
        kind: kinds[Math.floor(Math.random() * kinds.length)],
        createdAt: now,
      };
      const updated = [...messesRef.current, nextMess];
      messesRef.current = updated;
      lastMessSpawnAtRef.current = now;
      setMesses(updated);
      try {
        localStorage.setItem(STORAGE_KEYS.MESSES, JSON.stringify(updated));
      } catch {
        // Ignore quota errors
      }
    }, 360_000);
    return () => window.clearInterval(timer);
  }, [activeScene, creatorState.open]);

  // Rare sporadic classic telephone ring (never overlaps with Tok-Tok or idle periods)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      if (activeScene !== 'home' || creatorState.open || timeScaleRef.current === 0) return;
      if (ringingPhoneCallRef.current || phoneCallModalOpen) return;
      if (
        shopOpen ||
        repairModal.open ||
        cleaningMessId ||
        tvChannelModalId ||
        chatOpen ||
        mailboxOpen ||
        workGateOpen
      ) {
        return;
      }
      const hasPhone = furnitureRef.current.some((f) => isPhoneFurniture(f.type));
      if (!hasPhone) return;
      const pet = petRef.current;
      if (
        pet.state === 'WORKING' ||
        pet.state === 'SLEEPING' ||
        pet.state === 'USING_TOILET' ||
        pet.state === 'CALLING_PLAYER'
      ) {
        return;
      }
      // Guard: never trigger when player has been away / without recent direct pet contact
      if (
        now - lastDirectPetContactAtRef.current > 150_000 ||
        pet.secondsWithoutAttention > 150
      ) {
        return;
      }
      // Guard: never collide with Tok-Tok event
      if (tokTokActiveRef.current || now - lastTokTokAtRef.current < 90_000) {
        return;
      }
      // Long interval (~5 min) + low probability (22% per 45s check) so it stays rare & special
      if (now - lastPhoneEventAtRef.current < 300_000) return;
      if (Math.random() > 0.22) return;

      lastPhoneEventAtRef.current = now;
      const candidateIndices = PHONE_CALL_POOL.map((_, idx) => idx).filter(
        (idx) => !recentPhoneCallIndicesRef.current.includes(idx)
      );
      const validPool =
        candidateIndices.length > 0 ? candidateIndices : PHONE_CALL_POOL.map((_, idx) => idx);
      const pickedIdx = validPool[Math.floor(Math.random() * validPool.length)];
      recentPhoneCallIndicesRef.current = [pickedIdx, ...recentPhoneCallIndicesRef.current].slice(
        0,
        6
      );
      const picked = PHONE_CALL_POOL[pickedIdx];
      const newCall: ActivePhoneCall = {
        ...picked,
        id: `call-${now}`,
      };
      ringingPhoneCallRef.current = newCall;
      setRingingPhoneCall(newCall);
      soundFx.playPhoneRing();
      const phoneItem = furnitureRef.current.find((f) => isPhoneFurniture(f.type));
      if (phoneItem) {
        addFloatingNotice(phoneItem.x, phoneItem.y - 26, '☎️ Trimmm! Telefone tocando!', '#DC2626');
      }
      if (phoneRingTimeoutRef.current !== null) {
        window.clearTimeout(phoneRingTimeoutRef.current);
      }
      phoneRingTimeoutRef.current = window.setTimeout(() => {
        if (ringingPhoneCallRef.current?.id === newCall.id) {
          handleIgnorePhoneCall(newCall);
        }
      }, 17_000);
    }, 45_000);
    return () => window.clearInterval(timer);
  }, [
    activeScene,
    addFloatingNotice,
    chatOpen,
    cleaningMessId,
    creatorState.open,
    handleIgnorePhoneCall,
    mailboxOpen,
    phoneCallModalOpen,
    repairModal.open,
    shopOpen,
    tvChannelModalId,
    workGateOpen,
  ]);

  // Dismiss screen approach cleanly when leaving home / opening fullscreen minigames,
  // and dismiss ONLY idle approaches when opening regular modals or placement tools
  useEffect(() => {
    const active = screenApproachRef.current;
    if (!active) return;

    const hardBlocked =
      activeScene !== 'home' ||
      creatorState.open ||
      phoneCallModalOpen ||
      fishingOpen ||
      basketballOpen ||
      flappyOpen ||
      Boolean(rhythmSession) ||
      Boolean(plantCareTargetLabel) ||
      dishwashingOpen ||
      billMinigameOpen ||
      penaltyOpen ||
      diaryModal.open ||
      diaryLockpickOpen;

    const isIdleReason =
      active.reason === 'idle_tok_tok' ||
      active.reason === 'idle_unanswered_phone' ||
      active.reason === 'lack_of_affection';

    const softModalOrEditOpen =
      Boolean(placingType || movingFurnitureId || activeSeedToPlant) ||
      shopOpen ||
      inventoryOpen ||
      Boolean(bookshelfModalId) ||
      achievementsOpen ||
      profileOpen ||
      chatOpen ||
      mailboxOpen ||
      workGateOpen ||
      socialOpen ||
      galleryOpen ||
      repairModal.open ||
      Boolean(cleaningMessId || tvChannelModalId || fridgeModalId || cookingStoveId) ||
      lakeActionOpen ||
      quickGigOpen ||
      easelModalOpen ||
      collabOpen ||
      Boolean(activeTutorialTopicId);

    if (hardBlocked || (isIdleReason && softModalOrEditOpen)) {
      dismissScreenApproach();
    }
  }, [
    achievementsOpen,
    activeScene,
    activeSeedToPlant,
    activeTutorialTopicId,
    basketballOpen,
    billMinigameOpen,
    bookshelfModalId,
    chatOpen,
    cleaningMessId,
    collabOpen,
    cookingStoveId,
    creatorState.open,
    diaryLockpickOpen,
    diaryModal.open,
    dishwashingOpen,
    dismissScreenApproach,
    easelModalOpen,
    fishingOpen,
    flappyOpen,
    fridgeModalId,
    galleryOpen,
    inventoryOpen,
    lakeActionOpen,
    mailboxOpen,
    movingFurnitureId,
    penaltyOpen,
    phoneCallModalOpen,
    placingType,
    plantCareTargetLabel,
    profileOpen,
    quickGigOpen,
    repairModal.open,
    rhythmSession,
    shopOpen,
    socialOpen,
    tvChannelModalId,
    workGateOpen,
  ]);

  // First-access tutorial pop-up triggers for core systems
  useEffect(() => {
    if (creatorState.open) return;
    if (diaryModal.open && diaryModal.phase !== 'caught') {
      maybeTriggerTutorial('diary');
    }
  }, [creatorState.open, diaryModal.open, diaryModal.phase, maybeTriggerTutorial]);

  useEffect(() => {
    if (creatorState.open) return;
    if (chatOpen) {
      maybeTriggerTutorial('ai');
    }
  }, [chatOpen, creatorState.open, maybeTriggerTutorial]);

  useEffect(() => {
    if (creatorState.open) return;
    if (profileOpen) {
      maybeTriggerTutorial('affinity');
    }
  }, [creatorState.open, maybeTriggerTutorial, profileOpen]);

  useEffect(() => {
    if (creatorState.open) return;
    if (workGateOpen) {
      maybeTriggerTutorial('careers');
    }
  }, [creatorState.open, maybeTriggerTutorial, workGateOpen]);

  useEffect(() => {
    if (creatorState.open) return;
    if (socialOpen || activeScene === 'park' || activeScene === 'neighbor_house') {
      maybeTriggerTutorial('relationships');
    } else if (activeScene === 'city') {
      maybeTriggerTutorial('home_city_needs');
    }
  }, [activeScene, creatorState.open, maybeTriggerTutorial, socialOpen]);

  // Scheduler for ~3m total-idle Tok-Tok glass knock, ~5m no-direct-contact approach, and dirty-bath fourth-wall callout
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();
      const pet = petRef.current;
      const curHygiene = pet.hygiene ?? 100;

      if (curHygiene < 35 && pet.state !== 'BATHING') {
        if (dirtySinceAtRef.current === null) {
          dirtySinceAtRef.current = now;
        }
      } else if (curHygiene >= 48 || pet.state === 'BATHING') {
        dirtySinceAtRef.current = null;
      }

      if (activeScene !== 'home' || creatorState.open || timeScaleRef.current === 0) return;
      if (screenApproachRef.current) return;
      if (ringingPhoneCallRef.current || phoneCallModalOpen) return;
      if (
        fishingOpen ||
        basketballOpen ||
        flappyOpen ||
        Boolean(rhythmSession) ||
        Boolean(plantCareTargetLabel) ||
        dishwashingOpen ||
        billMinigameOpen ||
        penaltyOpen ||
        diaryModal.open ||
        diaryLockpickOpen ||
        debugModalOpen
      ) {
        return;
      }

      if (
        pet.state === 'WORKING' ||
        pet.state === 'SLEEPING' ||
        pet.state === 'USING_TOILET' ||
        pet.state === 'BATHING' ||
        petCityLocationRef.current !== 'home'
      ) {
        return;
      }

      const inModalOrPlacement =
        Boolean(
          placingTypeRef.current ||
            movingFurnitureIdRef.current ||
            activeSeedRef.current ||
            petRadialMenuRef.current.open
        ) ||
        shopOpen ||
        inventoryOpen ||
        Boolean(bookshelfModalId) ||
        achievementsOpen ||
        profileOpen ||
        chatOpen ||
        mailboxOpen ||
        workGateOpen ||
        galleryOpen ||
        repairModal.open ||
        Boolean(cleaningMessId || tvChannelModalId || fridgeModalId || cookingStoveId) ||
        lakeActionOpen ||
        quickGigOpen ||
        easelModalOpen ||
        collabOpen ||
        Boolean(seedPickerPlotId);

      // 1. Dirty & delayed bath fourth-wall demand (can fire on house canvas even if arranging, skipped inside blocking modals)
      const inBlockingModal =
        shopOpen ||
        inventoryOpen ||
        Boolean(bookshelfModalId) ||
        achievementsOpen ||
        profileOpen ||
        mailboxOpen ||
        workGateOpen ||
        galleryOpen ||
        repairModal.open ||
        Boolean(cleaningMessId || tvChannelModalId || fridgeModalId || cookingStoveId) ||
        lakeActionOpen ||
        quickGigOpen ||
        easelModalOpen ||
        collabOpen ||
        Boolean(seedPickerPlotId);

      if (
        !inBlockingModal &&
        dirtySinceAtRef.current !== null &&
        now - dirtySinceAtRef.current >= DIRTY_PET_BATH_DELAY_MS &&
        now - lastDirtyFourthWallAtRef.current >= DIRTY_FOURTH_WALL_COOLDOWN_MS &&
        now - lastNoKnockApproachAtRef.current >= 45_000
      ) {
        lastDirtyFourthWallAtRef.current = now;
        triggerScreenApproach('approach_no_knock', 'dirty_bath_fourth_wall', {
          hygiene: curHygiene,
          dirtyMinutes: Math.max(1, Math.round((now - dirtySinceAtRef.current) / 60_000)),
        });
        return;
      }

      if (inModalOrPlacement) {
        return;
      }

      const totalIdleMs = now - lastAnyPlayerActivityAtRef.current;
      const directIdleMs = now - lastDirectPetContactAtRef.current;
      const noAffectionMs = now - lastAffectionOrPraiseAtRef.current;
      const tokCooldownOk = now - lastTokTokAtRef.current >= TOK_TOK_COOLDOWN_MS;

      // 2. Exclusive Tok-Tok glass knock: ONLY after ~3 minutes totally idle doing nothing
      if (totalIdleMs >= TOK_TOK_IDLE_MS && tokCooldownOk) {
        const missedCaller = unansweredPhoneCallerRef.current;
        unansweredPhoneCallerRef.current = null;
        if (missedCaller) {
          triggerScreenApproach('tok_tok_idle', 'idle_unanswered_phone', {
            callerName: missedCaller,
          });
        } else {
          triggerScreenApproach('tok_tok_idle', 'idle_tok_tok');
        }
        return;
      }

      // 3. Non-knock larger-bubble approach: after ~5 minutes without direct interaction with the pet
      const noKnockCooldownOk =
        now - lastNoKnockApproachAtRef.current >= NO_KNOCK_APPROACH_COOLDOWN_MS;
      const lackingDirectAttention =
        directIdleMs >= AFFECTION_REMINDER_IDLE_MS ||
        noAffectionMs >= AFFECTION_REMINDER_IDLE_MS;

      if (lackingDirectAttention && noKnockCooldownOk) {
        triggerScreenApproach('approach_no_knock', 'lack_of_affection');
      }
    }, 5_000);
    return () => window.clearInterval(timer);
  }, [
    achievementsOpen,
    activeScene,
    basketballOpen,
    bookshelfModalId,
    chatOpen,
    cleaningMessId,
    collabOpen,
    cookingStoveId,
    creatorState.open,
    debugModalOpen,
    diaryLockpickOpen,
    diaryModal.open,
    easelModalOpen,
    fishingOpen,
    flappyOpen,
    fridgeModalId,
    galleryOpen,
    inventoryOpen,
    lakeActionOpen,
    mailboxOpen,
    penaltyOpen,
    phoneCallModalOpen,
    profileOpen,
    quickGigOpen,
    repairModal.open,
    rhythmSession,
    seedPickerPlotId,
    shopOpen,
    triggerScreenApproach,
    tvChannelModalId,
    workGateOpen,
  ]);

  const handleDebugAddCoins = useCallback(
    (amount: number) => {
      setCoins((c) => {
        const next = Math.max(0, c + amount);
        coinsRef.current = next;
        return next;
      });
      soundFx.playCoin();
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 34,
        `🛠️ +${amount.toLocaleString('pt-BR')} Moedas!`,
        '#D97706'
      );
    },
    [addFloatingNotice]
  );

  const handleDebugLevelUp = useCallback(() => {
    const pet = petRef.current;
    const currentXp = pet.careerXp ?? 0;
    const currentInfo = getCareerLevelInfo(currentXp);
    const nextLevelInfo = CAREER_LEVELS.find((l) => l.level === currentInfo.level + 1);
    const xpDelta = nextLevelInfo ? Math.max(1, nextLevelInfo.minXp - currentXp) : 100;
    const res = awardWorkXpAndCheckPromotion(xpDelta, true);
    persistPetSnapshot(pet);
    addFloatingNotice(
      pet.x,
      pet.y - 36,
      res.promoted
        ? `🛠️ Nível ${res.level} (${res.title}) desbloqueado!`
        : `🛠️ Nível máximo (Nv. ${res.level}) · +${xpDelta} XP!`,
      '#059669'
    );
  }, [addFloatingNotice, awardWorkXpAndCheckPromotion, persistPetSnapshot]);

  const handleDebugRestoreAllNeeds = useCallback(() => {
    const pet = petRef.current;
    pet.hunger = 100;
    pet.energy = 100;
    pet.mentalEnergy = 100;
    pet.hygiene = 100;
    pet.health = 100;
    pet.inspiration = 100;
    pet.boredom = 0;
    pet.bathroomUrgency = 0;
    pet.grumpyTimer = 0;
    pet.embarrassedTimer = 0;
    pet.sleepEndTime = undefined;
    pet.sleepMode = undefined;
    pet.sleepTargetEnergy = undefined;
    if (pet.state === 'SLEEPING' || pet.state === 'USING_TOILET') {
      pet.state = 'WANDERING';
      pet.targetFurnitureId = null;
      pet.stateTimer = 1.8;
    }
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.5);
    persistPetSnapshot(pet);
    setHudStats((prev) => ({
      ...prev,
      hunger: 100,
      energy: 100,
      mentalEnergy: 100,
      hygiene: 100,
      health: 100,
      inspiration: 100,
      bathroomUrgency: 0,
      grumpyTimer: 0,
      embarrassedTimer: 0,
      state: pet.state,
      mood: describePetMood(pet),
    }));
    soundFx.playPromotion();
    addFloatingNotice(pet.x, pet.y - 34, '🛠️ Necessidades 100% restauradas!', '#16A34A');
  }, [addFloatingNotice, persistPetSnapshot]);

  const handleDebugAdvanceTimeAndCooldowns = useCallback(() => {
    const now = Date.now();
    // 1. Zero all interaction & minigame cooldowns
    setPetCooldownEndTime(0);
    petCooldownEndRef.current = 0;
    setPraiseCooldownEndTime(0);
    praiseCooldownEndRef.current = 0;
    setSoccerCooldownEndTime(0);
    soccerCooldownEndRef.current = 0;
    setLakeCooldownEndTime(0);
    lakeCooldownEndRef.current = 0;
    fishingCooldownEndRef.current = 0;
    basketballCooldownEndRef.current = 0;
    arcadeCooldownEndRef.current = 0;
    guitarCooldownEndRef.current = 0;
    setTvCooldownEndTime(0);
    tvCooldownEndRef.current = 0;
    setEspressoCooldownEndTime(0);
    setDiaryLockpickCooldownEndTime(0);
    diaryLockpickCooldownEndRef.current = 0;
    setDiaryLockpickLastFailed(false);
    sinkComplaintEndRef.current = 0;
    indoorPotCooldownRef.current = {};

    try {
      [
        STORAGE_KEYS.PET_COOLDOWN_END,
        STORAGE_KEYS.PRAISE_COOLDOWN_END,
        STORAGE_KEYS.SOCCER_COOLDOWN_END,
        STORAGE_KEYS.LAKE_COOLDOWN_END,
        STORAGE_KEYS.FISHING_COOLDOWN_END,
        STORAGE_KEYS.BASKETBALL_COOLDOWN_END,
        STORAGE_KEYS.ARCADE_COOLDOWN_END,
        STORAGE_KEYS.GUITAR_COOLDOWN_END,
        STORAGE_KEYS.TV_COOLDOWN_END,
        STORAGE_KEYS.ESPRESSO_COOLDOWN_END,
        STORAGE_KEYS.DIARY_LOCKPICK_COOLDOWN_END,
        STORAGE_KEYS.SINK_COMPLAINT_COOLDOWN_END,
        STORAGE_KEYS.LEGACY_LAST_PET,
        STORAGE_KEYS.LEGACY_LAST_PRAISE,
        STORAGE_KEYS.LEGACY_LAST_SOCCER,
      ].forEach((k) => localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }

    // 2. Restore quick gig charges & social battery
    setQuickGigCharges(resetQuickGigCharges());
    setQuickGigHourlyCap(resetQuickGigHourlyCap());
    resetIceCreamGigCooldown();
    setSocialBattery(addSocialBattery(SOCIAL_BATTERY_MAX));
    resetDailyPcSearchGapForDebug();
    const resetSocialResidents = resetAllResidentsSocialCooldowns(cityResidentsRef.current);
    cityResidentsRef.current = resetSocialResidents;
    setCityResidents(resetSocialResidents);

    // 3. Mature all watered garden plots immediately
    const maturedPlots = gardenPlotsRef.current.map((p) =>
      p.seed && p.stage < 3
        ? { ...p, stage: 3 as const, growthProgress: 1, watered: false, growthEndTime: undefined }
        : p
    );
    gardenPlotsRef.current = maturedPlots;
    setGardenPlots(maturedPlots);

    // 4. Finish active sleep or work shift immediately
    const pet = petRef.current;
    pet.workCooldown = 0;
    pet.computerCooldown = 0;
    pet.paintCooldown = 0;
    pet.diaryCooldown = 0;
    pet.ballCooldown = 0;
    pet.affectionSeekCooldown = 0;
    if (pet.state === 'SLEEPING') {
      pet.sleepEndTime = now - 1000;
      pet.energy = 100;
      pet.state = 'WANDERING';
      pet.targetFurnitureId = null;
      pet.stateTimer = 1.6;
    } else if (pet.state === 'WORKING') {
      const reward = pet.activeWorkReward > 0 ? pet.activeWorkReward : 65;
      const xpEarned = pet.activeWorkXp ?? 40;
      pet.state = 'WANDERING';
      pet.x = WORK_GATE.approachX;
      pet.y = WORK_GATE.approachY;
      pet.stateTimer = 2.0;
      pet.activeWorkReward = 0;
      pet.activeWorkLabel = null;
      pet.activeWorkXp = undefined;
      pet.workStartTime = undefined;
      pet.workDurationMs = undefined;
      pet.workEndTime = undefined;
      setCoins((c) => {
        const next = c + reward;
        coinsRef.current = next;
        return next;
      });
      awardWorkXpAndCheckPromotion(xpEarned);
    }

    persistPetSnapshot(pet);
    setHudStats((prev) => ({
      ...prev,
      energy: pet.energy,
      state: pet.state,
      workStartTime: pet.workStartTime,
      workDurationMs: pet.workDurationMs,
      workEndTime: pet.workEndTime,
      activeWorkReward: pet.activeWorkReward,
      activeWorkXp: pet.activeWorkXp,
      activeWorkLabel: pet.activeWorkLabel,
      mood: describePetMood(pet),
    }));
    soundFx.playCoin();
    addFloatingNotice(pet.x, pet.y - 34, '🛠️ Tempo avançado & cooldowns zerados!', '#0284C7');
  }, [addFloatingNotice, awardWorkXpAndCheckPromotion, persistPetSnapshot]);

  const handleApplyRoomFloor = useCallback(
    (roomId: HouseRoomId, config: RoomFloorConfig, cost: number) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      const unlocked = HOUSE_TIERS[houseTierRef.current].unlockedRooms;
      if (!unlocked.includes(roomId)) return;
      if (coinsRef.current < cost) return;

      setCoins((c) => {
        const next = Math.max(0, c - cost);
        coinsRef.current = next;
        return next;
      });

      const nextFloors: HouseFloorMap = {
        ...roomFloorsRef.current,
        [roomId]: { ...config },
      };
      roomFloorsRef.current = nextFloors;
      setRoomFloors(nextFloors);

      const customizedCount = (
        ['main', 'kitchen', 'bedroom1', 'bedroom2', 'bathroom'] as HouseRoomId[]
      ).filter(
        (r) =>
          nextFloors[r].style !== DEFAULT_ROOM_FLOORS[r].style ||
          nextFloors[r].color !== DEFAULT_ROOM_FLOORS[r].color
      ).length;
      if (customizedCount >= 3) {
        unlockAchievement('ach_three_floors');
      }

      const roomName = ROOM_LABELS_BY_TIER[houseTierRef.current][roomId] ?? 'Cômodo';
      const styleName = FLOOR_STYLE_CATALOG[config.style]?.name ?? 'Piso';
      const pet = petRef.current;
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 8);
      applyAffinityGain(pet, 1);
      pet.happyEyesTimer = 2.0;
      pet.bubbleText = `Adorei o piso novo de ${styleName} no(a) ${roomName}!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      lastHudBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      persistPetSnapshot(pet);
      soundFx.playPlace();
      addFloatingNotice(pet.x, pet.y - 34, `🎨 Piso de ${roomName} renovado!`, '#D97706');
      recordCoinPurchaseRef.current?.({
        amount: cost,
        itemName: `Piso ${styleName}`,
        category: 'decor',
        disagreedByPet: cost >= 200,
      });
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      persistPetSnapshot,
      showKitNoticeBanner,
      triggerHudBubble,
      unlockAchievement,
    ]
  );

  const handleApplyFloorVoucher = useCallback(
    (voucherId: string, roomId: HouseRoomId) => {
      const unlocked = HOUSE_TIERS[houseTierRef.current].unlockedRooms;
      if (!unlocked.includes(roomId)) return;
      const voucher = floorVouchersRef.current.find((v) => v.id === voucherId);
      if (!voucher) return;

      const remaining = floorVouchersRef.current.filter((v) => v.id !== voucherId);
      floorVouchersRef.current = remaining;
      setFloorVouchers(remaining);

      const nextFloors: HouseFloorMap = {
        ...roomFloorsRef.current,
        [roomId]: { style: voucher.style, color: voucher.color },
      };
      roomFloorsRef.current = nextFloors;
      setRoomFloors(nextFloors);

      const customizedCount = (
        ['main', 'kitchen', 'bedroom1', 'bedroom2', 'bathroom'] as HouseRoomId[]
      ).filter(
        (r) =>
          nextFloors[r].style !== DEFAULT_ROOM_FLOORS[r].style ||
          nextFloors[r].color !== DEFAULT_ROOM_FLOORS[r].color
      ).length;
      if (customizedCount >= 3) {
        unlockAchievement('ach_three_floors');
      }

      const roomName = ROOM_LABELS_BY_TIER[houseTierRef.current][roomId] ?? 'Cômodo';
      const styleName = FLOOR_STYLE_CATALOG[voucher.style]?.name ?? 'Piso';
      const pet = petRef.current;
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 8);
      applyAffinityGain(pet, 1);
      pet.happyEyesTimer = 2.0;
      pet.bubbleText = `Adorei o piso novo de ${styleName} no(a) ${roomName}!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      lastHudBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      persistPetSnapshot(pet);
      soundFx.playPlace();
      addFloatingNotice(pet.x, pet.y - 34, `🪵 Piso aplicado em ${roomName}!`, '#059669');
    },
    [addFloatingNotice, applyAffinityGain, persistPetSnapshot, triggerHudBubble, unlockAchievement]
  );

  const handleEnterArrangeMode = useCallback(() => {
    setShopOpen(false);
    setSelectedFurnitureId(null);
    setBuildMode(true);
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 36,
      '🔨 Modo Construção ativo! Toque em um móvel para mover, girar ou guardar.',
      '#0284C7'
    );
    triggerHudBubble('Pode organizar os móveis do jeitinho que quiser!', 'speech');
  }, [addFloatingNotice, triggerHudBubble]);

  const handleToggleBuildMode = useCallback(() => {
    setBuildMode((wasActive) => {
      const next = !wasActive;
      if (!next) {
        cancelPlacementOrSeed();
        setSelectedFurnitureId(null);
      } else {
        setActiveSeedToPlant(null);
        pendingOwnedSeedRef.current = null;
        setPetRadialMenu((prev) => ({ ...prev, open: false }));
      }
      return next;
    });
  }, [cancelPlacementOrSeed]);

  const handleStoreFurniture = useCallback(
    (id: string) => {
      const target = furnitureRef.current.find((f) => f.id === id);
      if (!target || isNaturalYardDecor(target.type)) return;
      if (
        isIndoorTrashFurniture(target.type) &&
        furnitureRef.current.filter((f) => isIndoorTrashFurniture(f.type)).length <= 1
      ) {
        addFloatingNotice(
          target.x,
          target.y - 24,
          '🗑️ A lixeira interna é essencial — mova ou gire no modo Construção!',
          '#D97706'
        );
        return;
      }

      const updated = furnitureRef.current.filter((item) => item.id !== id);
      furnitureRef.current = updated;
      setFurniture(updated);

      const pet = petRef.current;
      if (pet.targetFurnitureId === id) {
        pet.targetFurnitureId = null;
        if (pet.state !== 'WORKING') {
          pet.sleepEndTime = undefined;
          pet.sleepMode = undefined;
          pet.sleepTargetEnergy = undefined;
          pet.state = 'WANDERING';
          pet.stateTimer = 1.2;
        }
      }

      const nextInv: OwnedFurnitureInventory = {
        ...ownedFurnitureInventoryRef.current,
        [target.type]: (ownedFurnitureInventoryRef.current[target.type] ?? 0) + 1,
      };
      ownedFurnitureInventoryRef.current = nextInv;
      setOwnedFurnitureInventory(nextInv);

      soundFx.playPlace();
      addFloatingNotice(
        target.x,
        target.y - 22,
        `🎒 ${FURNITURE_CATALOG[target.type].shortName} guardado no Inventário!`,
        '#0284C7'
      );
      setSelectedFurnitureId(null);
      persistPetSnapshot(pet);
      refreshDailyWishes();
    },
    [addFloatingNotice, persistPetSnapshot, refreshDailyWishes]
  );

  const handleRotateFurniture = useCallback(
    (furnitureId: string) => {
      const target = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!target) return;
      const nextRot = nextFurnitureRotation(target.rotation);
      const updated = sortFurnitureLayers(
        furnitureRef.current.map((item) =>
          item.id === furnitureId ? { ...item, rotation: nextRot } : item
        )
      );
      furnitureRef.current = updated;
      setFurniture(updated);
      try {
        localStorage.setItem(STORAGE_KEYS.FURNITURE, JSON.stringify(updated));
      } catch {
        // Ignore quota errors
      }
      soundFx.playPlace();
      addFloatingNotice(
        target.x,
        target.y - 24,
        `${FURNITURE_CATALOG[target.type].shortName} · ${nextRot}°`,
        '#0284C7'
      );
    },
    [addFloatingNotice]
  );

  const handleRotateEditing = useCallback(() => {
    const nextRot = nextFurnitureRotation(editRotationRef.current);
    editRotationRef.current = nextRot;
    setEditRotation(nextRot);
    soundFx.playPlace();
  }, []);

  const handleConfirmPlacement = useCallback(() => {
    const draft = editDraftPosRef.current;
    if (!draft) return;
    const snapped = snapToGridCenter(draft.x, draft.y);

    if (placingTypeRef.current) {
      const type = placingTypeRef.current;
      const radius = FURNITURE_CATALOG[type].radius;
      if (
        canPlaceFurniture(
          snapped.x,
          snapped.y,
          radius,
          furnitureRef.current,
          undefined,
          type,
          houseTierRef.current,
          editRotationRef.current
        )
      ) {
        const totalFridge = getTotalFridgeItems(fridgeInventoryRef.current);
        const maxDur = getFurnitureDurabilityProfile(type).maxDurability;
        const newItem: PlacedFurniture = {
          id: `${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type,
          x: snapped.x,
          y: snapped.y,
          foodStock: isFridgeFurniture(type) ? totalFridge : 0,
          maxFoodStock: isFridgeFurniture(type) ? Math.max(8, totalFridge) : 0,
          rotation: editRotationRef.current,
          noveltyBoost: 1.0,
          durability: maxDur,
          maxDurability: maxDur,
          damage: 0,
          wearCount: 0,
          isBroken: false,
          phoneTier: isPhoneFurniture(type) ? 'classic' : undefined,
        };
        const updated = sortFurnitureLayers([...furnitureRef.current, newItem]);
        furnitureRef.current = updated;
        setFurniture(updated);
        addFloatingNotice(newItem.x, newItem.y - 24, FURNITURE_CATALOG[type].shortName, '#059669');
        soundFx.playPlace();

        const pet = petRef.current;
        pet.secondsWithoutAttention = 0;
        if (!isNaturalYardDecor(type)) {
          applyAffinityGain(pet, 2);
          pet.pendingDiaryEntry = true;
          if (pet.state === 'WANDERING') {
            pet.stateTimer = Math.min(pet.stateTimer, 0.25);
          }
          pushPetMemory(pet, `Ganhei um novo objeto na casa: ${FURNITURE_CATALOG[type].name}!`);
        }

        placingPaidPriceRef.current = 0;
        placingFromInventoryTypeRef.current = null;
        editDraggingRef.current = false;
        editDraftPosRef.current = null;
        editRotationRef.current = 0;
        setEditDraftPos(null);
        setEditRotation(0);
        setPlacingType(null);
        setSelectedFurnitureId(null);
        refreshDailyWishes();
      } else {
        soundFx.playStartle();
        addFloatingNotice(
          snapped.x,
          snapped.y - 18,
          isBathFurniture(type)
            ? 'Posicione no Banheiro!'
            : isYardOnlyFurniture(type)
              ? 'Posicione no Quintal!'
              : isIndoorOnlyFurniture(type)
                ? 'Posicione dentro de Casa!'
                : 'Quadradinho bloqueado!',
          '#DC2626'
        );
      }
      return;
    }

    if (movingFurnitureIdRef.current) {
      const moveId = movingFurnitureIdRef.current;
      const target = furnitureRef.current.find((f) => f.id === moveId);
      if (!target) {
        editDraggingRef.current = false;
        editDraftPosRef.current = null;
        editRotationRef.current = 0;
        setEditDraftPos(null);
        setEditRotation(0);
        setMovingFurnitureId(null);
        return;
      }
      const radius = FURNITURE_CATALOG[target.type].radius;
      if (
        canPlaceFurniture(
          snapped.x,
          snapped.y,
          radius,
          furnitureRef.current,
          moveId,
          target.type,
          houseTierRef.current,
          editRotationRef.current
        )
      ) {
        const updated = sortFurnitureLayers(
          furnitureRef.current.map((item) =>
            item.id === moveId
              ? { ...item, x: snapped.x, y: snapped.y, rotation: editRotationRef.current }
              : item
          )
        );
        furnitureRef.current = updated;
        setFurniture(updated);
        petRef.current.secondsWithoutAttention = 0;
        addFloatingNotice(snapped.x, snapped.y - 24, 'Posição confirmada!', '#059669');
        soundFx.playPlace();
        editDraggingRef.current = false;
        editDraftPosRef.current = null;
        editRotationRef.current = 0;
        setEditDraftPos(null);
        setEditRotation(0);
        setMovingFurnitureId(null);
        setSelectedFurnitureId(moveId);
      } else {
        soundFx.playStartle();
        addFloatingNotice(
          snapped.x,
          snapped.y - 18,
          isBathFurniture(target.type)
            ? 'Posicione no Banheiro!'
            : isYardOnlyFurniture(target.type)
              ? 'Posicione no Quintal!'
              : isIndoorOnlyFurniture(target.type)
                ? 'Posicione dentro de Casa!'
                : 'Quadradinho bloqueado!',
          '#DC2626'
        );
      }
    }
  }, [addFloatingNotice, refreshDailyWishes]);

  const handleBuyFoodItem = useCallback(
    (foodId: FoodItemId) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      const item = FOOD_CATALOG[foodId];
      if (!item) return;
      const finalPrice = getDiscountedMarketPrice(
        item.price,
        hasHappinessBoost(petRef.current, 'farejador_ofertas')
      );
      if (coinsRef.current < finalPrice) return;
      setCoins((c) => {
        const next = Math.max(0, c - finalPrice);
        coinsRef.current = next;
        return next;
      });
      const nextInv: FridgeInventory = {
        ...fridgeInventoryRef.current,
        [foodId]: (fridgeInventoryRef.current[foodId] || 0) + 1,
      };
      fridgeInventoryRef.current = nextInv;
      setFridgeInventory(nextInv);
      syncFridgeFoodStock(nextInv);
      soundFx.playRefill();
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 30,
        `+1 ${item.emoji} ${item.name} na Geladeira`,
        '#059669'
      );
      recordCoinPurchaseRef.current?.({
        amount: finalPrice,
        itemName: item.name,
        itemKey: `food:${foodId}`,
        category: 'snack',
      });
    },
    [addFloatingNotice, showKitNoticeBanner, syncFridgeFoodStock]
  );

  const handleBuyIngredient = useCallback(
    (ingredientId: IngredientId) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      const meta = INGREDIENT_CATALOG[ingredientId];
      if (!meta || meta.price <= 0) return;
      const finalPrice = getDiscountedMarketPrice(
        meta.price,
        hasHappinessBoost(petRef.current, 'farejador_ofertas')
      );
      if (coinsRef.current < finalPrice) return;
      setCoins((c) => {
        const next = Math.max(0, c - finalPrice);
        coinsRef.current = next;
        return next;
      });
      const nextPantry: PantryInventory = {
        ...pantryRef.current,
        [ingredientId]: (pantryRef.current[ingredientId] || 0) + 1,
      };
      pantryRef.current = nextPantry;
      setPantry(nextPantry);
      soundFx.playRefill();
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 30,
        `+1 ${meta.emoji} ${meta.name} na Despensa`,
        '#059669'
      );
      recordCoinPurchaseRef.current?.({
        amount: finalPrice,
        itemName: meta.name,
        itemKey: `ing:${ingredientId}`,
        category: 'ingredient',
      });
    },
    [addFloatingNotice, showKitNoticeBanner]
  );

  const handleBuyRecipeBook = useCallback(
    (recipeId: RecipeId) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      const recipe = RECIPE_CATALOG[recipeId];
      if (!recipe || knownRecipesRef.current.includes(recipeId)) return;
      const finalPrice = getDiscountedMarketPrice(
        recipe.bookPrice,
        hasHappinessBoost(petRef.current, 'farejador_ofertas')
      );
      if (coinsRef.current < finalPrice) return;
      setCoins((c) => {
        const next = Math.max(0, c - finalPrice);
        coinsRef.current = next;
        return next;
      });
      const nextRecipes = [...knownRecipesRef.current, recipeId];
      knownRecipesRef.current = nextRecipes;
      setKnownRecipes(nextRecipes);
      soundFx.playDiscovery();
      const pet = petRef.current;
      pushPetMemory(pet, `Aprendi a receita "${recipe.name}" lendo o livro de culinária!`);
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `📖 Receita aprendida: ${recipe.emoji} ${recipe.name}!`,
        '#D97706'
      );
      recordCoinPurchaseRef.current?.({
        amount: finalPrice,
        itemName: `Livro ${recipe.name}`,
        category: 'general',
      });
    },
    [addFloatingNotice, showKitNoticeBanner]
  );

  const handleRequestStartCook = useCallback(
    (recipeId: RecipeId, stoveId: string) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }
      const stove = furnitureRef.current.find((f) => f.id === stoveId && isStoveFurniture(f.type));
      if (!stove) return;
      if (stove.isBroken) {
        addFloatingNotice(stove.x, stove.y - 26, 'Fogão quebrado! Conserte antes.', '#DC2626');
        return;
      }
      if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(stove.type)) {
        addFloatingNotice(stove.x, stove.y - 26, 'Luz cortada! Pague no Correio!', '#DC2626');
        return;
      }
      const recipe = RECIPE_CATALOG[recipeId];
      if (!recipe) return;
      if (!knownRecipesRef.current.includes(recipeId)) {
        addFloatingNotice(stove.x, stove.y - 26, 'Compre o livro desta receita!', '#DC2626');
        return;
      }
      const cookLvl = getSkillProgress(pet.skills?.culinaria ?? 0).level;
      if (cookLvl < recipe.requiredCookingLevel) {
        addFloatingNotice(
          stove.x,
          stove.y - 26,
          `Requer Culinária Nv. ${recipe.requiredCookingLevel}!`,
          '#DC2626'
        );
        return;
      }
      if (pet.energy < recipe.energyCost) {
        addFloatingNotice(
          pet.x,
          pet.y - 28,
          `⚡ Energia insuficiente (mín. ${recipe.energyCost}%)`,
          '#DC2626'
        );
        return;
      }
      if (!hasRecipeIngredients(recipe, pantryRef.current, fridgeInventoryRef.current)) {
        addFloatingNotice(stove.x, stove.y - 26, 'Faltam ingredientes!', '#DC2626');
        return;
      }
      if (!canEnqueuePreRoll('cook_stove_recipe', stove.id, stove)) {
        return;
      }

      // Evaluate Free Will refusal BEFORE walking to the stove or consuming ingredients/energy
      if (!rollFreeWillAcceptance()) {
        setCookingStoveId(null);
        setActiveCookingSession(null);
        triggerFreeWillRefusal('cooking', '🍳 Recusou cozinhar agora!');
        return;
      }

      setCookingStoveId(null);
      enqueueActionRef.current({
        kind: 'cook_stove_recipe',
        label: `Cozinhar ${recipe.name}`,
        emoji: recipe.emoji,
        targetPoint: getApproachPoint(stove, houseTierRef.current),
        furnitureId: stove.id,
        recipeId,
        preApproved: true,
      });
    },
    [
      addFloatingNotice,
      canEnqueuePreRoll,
      rollFreeWillAcceptance,
      triggerFreeWillRefusal,
    ]
  );

  const handleFinishCookingGame = useCallback(
    (payload: { recipeId: RecipeId; stoveId: string; hits: number; totalStages: number }) => {
      const recipe = RECIPE_CATALOG[payload.recipeId];
      const pet = petRef.current;
      const stove = furnitureRef.current.find((f) => f.id === payload.stoveId);
      setActiveCookingSession(null);
      setCookingStoveId(null);
      if (!recipe) return;

      if (payload.hits === 0) {
        // Queimou tudo: breaks the stove and -10% Higiene, +2 XP Culinária
        if (stove) {
          const maxDur = getFurnitureDurabilityProfile(stove.type).maxDurability;
          const updated = furnitureRef.current.map((item) =>
            item.id === stove.id
              ? {
                  ...item,
                  isBroken: true,
                  durability: 0,
                  maxDurability: maxDur,
                  damage: 100,
                  wearCount: 100,
                }
              : item
          );
          furnitureRef.current = updated;
          setFurniture(updated);
          refreshDailyWishes();
        }
        pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 10);
        pet.bubbleText = `🔥 Queimei "${recipe.name}" e o fogão quebrou!!`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 4.2;
        lastSpokenBubbleRef.current = pet.bubbleText;
        soundFx.playCookMiss();
        addFloatingNotice(
          pet.x,
          pet.y - 34,
          '🔥 Queimou tudo! Fogão quebrou · -10% Higiene',
          '#DC2626'
        );
        awardSkillXp('culinaria', 2, stove ?? pet);
        setHudStats((prev) => ({
          ...prev,
          hygiene: pet.hygiene,
          mood: describePetMood(pet),
        }));
        persistPetSnapshot(pet);
        if (stove) {
          openRepairModalImmediateRef.current(stove.id, 'choice');
        }
        return;
      }

      const excellent = payload.hits === payload.totalStages;
      const cookingLvl = getSkillProgress(pet.skills?.culinaria ?? 0).level;
      const outcome = computeCookedDishOutcome({
        recipe,
        cookingLevel: cookingLvl,
        excellent,
        date: new Date(),
        hasEstomagoRegrado: hasHappinessBoost(pet, 'estomago_regrado'),
      });
      const { hungerGain, healthGain, mentalGain, joyGain, baseAffinity, timeReaction } = outcome;

      pet.hunger = Math.min(100, pet.hunger + hungerGain);
      pet.health = Math.min(100, pet.health + healthGain);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + mentalGain);
      pet.inspiration = Math.min(100, pet.inspiration + joyGain);
      pet.bathroomUrgency = Math.min(
        100,
        (pet.bathroomUrgency ?? 0) + (payload.recipeId === 'veggie_soup' ? 13 : 9)
      );
      const affGain = baseAffinity > 0 ? applyAffinityGain(pet, baseAffinity) : 0;
      incrementPersonalityCounter(pet, 'affectionAndCare', 1);
      if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 10);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, excellent ? 2.2 : 1.3);
      pet.pendingDiaryEntry = true;
      pet.bubbleText = excellent
        ? `🍳 ${recipe.name} perfeito! ${timeReaction || 'Que aroma incrível!'}`
        : `😅 ${recipe.name} ficou meio queimadinho, mas deu pra comer!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(
        pet,
        excellent
          ? `Cozinhei um ${recipe.name} excelente no fogão!`
          : `Tentei cozinhar ${recipe.name}, ficou meio queimado mas valeu!`
      );

      soundFx.playCookComplete(excellent);
      soundFx.playEat();
      incrementDirtyDishes(1);
      const stoveBroke = stove ? recordFurnitureUsage(stove.id) : false;
      const prepSurface = furnitureRef.current.find(
        (f) =>
          (f.type === 'kitchen_counter' || f.type === 'dining_table') && !f.isBroken
      );
      if (prepSurface) {
        recordFurnitureUsage(prepSurface.id, { suppressRepairModal: stoveBroke });
      }
      awardSkillXp('culinaria', excellent ? 12 : 10, stove ?? pet);
      if (payload.recipeId === 'grilled_fish' && payload.hits > 0) {
        unlockAchievement('ach_master_chef_fish');
      }
      if (dailyWishesRef.current.some((w) => w.kind === 'cook_stove_meal')) {
        completeWish('cook_stove_meal');
      } else {
        completeWish('eat_on_time');
      }
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `${recipe.emoji} +${hungerGain}% Fome${joyGain > 0 ? ` · +${joyGain} Felicidade` : ''}${affGain > 0 ? ` · +${affGain} Afinidade` : ''}`,
        excellent ? '#16A34A' : '#D97706'
      );
      setHudStats((prev) => ({
        ...prev,
        hunger: pet.hunger,
        health: pet.health,
        mentalEnergy: pet.mentalEnergy,
        inspiration: pet.inspiration,
        affinity: pet.affinity,
        bathroomUrgency: pet.bathroomUrgency ?? 0,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      awardSkillXp,
      completeWish,
      incrementDirtyDishes,
      persistPetSnapshot,
      recordFurnitureUsage,
      refreshDailyWishes,
      unlockAchievement,
    ]
  );

  const handleBuyGardeningKit = useCallback(() => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    const kitPrice = getDiscountedMarketPrice(
      GARDENING_KIT_PRICE,
      hasHappinessBoost(petRef.current, 'farejador_ofertas')
    );
    if (hasGardeningKitRef.current || coinsRef.current < kitPrice) return;
    setCoins((c) => {
      const next = Math.max(0, c - kitPrice);
      coinsRef.current = next;
      return next;
    });
    hasGardeningKitRef.current = true;
    setHasGardeningKit(true);
    const nextStarter = {
      carrot: starterSeedsRef.current.carrot + 2,
      tomato: starterSeedsRef.current.tomato + 1,
    };
    starterSeedsRef.current = nextStarter;
    setStarterSeeds(nextStarter);
    soundFx.playCoin();
    soundFx.playPlace();
    refreshDailyWishes();
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 30,
      '🌱 Kit de Jardinagem! Horta liberada + 3 Sementes',
      '#16A34A'
    );
  }, [addFloatingNotice, refreshDailyWishes, showKitNoticeBanner]);

  const handleBuyFishingKit = useCallback(() => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    const kitPrice = getDiscountedMarketPrice(
      FISHING_KIT_PRICE,
      hasHappinessBoost(petRef.current, 'farejador_ofertas')
    );
    if (hasFishingKitRef.current || coinsRef.current < kitPrice) return;
    setCoins((c) => {
      const next = Math.max(0, c - kitPrice);
      coinsRef.current = next;
      return next;
    });
    hasFishingKitRef.current = true;
    setHasFishingKit(true);
    soundFx.playCoin();
    soundFx.playPlace();
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 30,
      '🎣 Kit de Pesca liberado! Vá até o lago pescar!',
      '#0284C7'
    );
  }, [addFloatingNotice, showKitNoticeBanner]);

  const handleBuyToolkit = useCallback(() => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    const kitPrice = getDiscountedReformPrice(
      TOOLKIT_SHOP_PRICE,
      hasHappinessBoost(petRef.current, 'olho_clinico_reforma')
    );
    if (hasToolkitRef.current || coinsRef.current < kitPrice) return;
    setCoins((c) => {
      const next = Math.max(0, c - kitPrice);
      coinsRef.current = next;
      return next;
    });
    hasToolkitRef.current = true;
    setHasToolkit(true);
    soundFx.playCoin();
    soundFx.playPlace();
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 30,
      '🛠️ Kit de Reparo de Móveis adquirido! Desgaste menor e consertos mais baratos.',
      '#D97706'
    );
  }, [addFloatingNotice, showKitNoticeBanner]);

  const handleRedeemHappinessReward = useCallback(
    (rewardId: HappinessRewardId) => {
      const reward = HAPPINESS_REWARDS.find((r) => r.id === rewardId);
      if (!reward) return;
      const pet = petRef.current;
      const track = getPetBoostTrack(
        pet,
        pet.happinessPoints ?? 0,
        pet.unlockedHappinessRewards ?? []
      );
      const slot = track.find((s) => s.reward.id === rewardId);
      const requiredCost = slot?.cost ?? reward.cost;
      const active = getActiveHappinessRewards(
        pet.happinessPoints ?? 0,
        pet.boostProgressionOrder
      );
      pet.unlockedHappinessRewards = active;
      if (!active.includes(rewardId)) {
        addFloatingNotice(
          pet.x,
          pet.y - 36,
          `${reward.emoji} Requer ≥ ${requiredCost} pts de Felicidade!`,
          '#D97706'
        );
      } else {
        soundFx.playPromotion();
        addFloatingNotice(
          pet.x,
          pet.y - 36,
          `${reward.emoji} ${reward.name} está ativo!`,
          '#059669'
        );
      }
      setHudStats((prev) => ({
        ...prev,
        happinessPoints: pet.happinessPoints ?? 0,
        boostProgressionOrder:
          pet.boostProgressionOrder ?? buildPetBoostProgressionOrder(pet),
        unlockedHappinessRewards: [...active],
      }));
      persistPetSnapshot(pet);
    },
    [addFloatingNotice, persistPetSnapshot]
  );

  const handlePayBill = useCallback(() => {
    const bill = houseBillStateRef.current.currentBill;
    if (!bill || bill.paid) return;
    if (coinsRef.current < bill.amount) {
      addFloatingNotice(petRef.current.x, petRef.current.y - 30, 'Moedas insuficientes!', '#DC2626');
      return;
    }
    const hasMinigame =
      typeof bill.hasPaymentMinigame === 'boolean'
        ? bill.hasPaymentMinigame
        : Math.random() < 0.45;
    if (bill.hasPaymentMinigame === undefined) {
      const updatedState: HouseBillState = {
        ...houseBillStateRef.current,
        currentBill: { ...bill, hasPaymentMinigame: hasMinigame },
      };
      houseBillStateRef.current = updatedState;
      setHouseBillState(updatedState);
    }
    if (hasMinigame) {
      // 100% chance of opening the minigame whenever the trigger is set for this 48h bill
      setBillMinigameOpen(true);
      return;
    }

    setCoins((c) => {
      const next = Math.max(0, c - bill.amount);
      coinsRef.current = next;
      return next;
    });
    const nextBills: HouseBillState = {
      cycleStartAt: Date.now(),
      currentBill: null,
      powerWaterCut: false,
    };
    houseBillStateRef.current = nextBills;
    setHouseBillState(nextBills);
    soundFx.playCoin();
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 32,
      `✅ Conta paga (-${bill.amount}🪙)! Luz e Água religadas!`,
      '#059669'
    );
    setMailboxOpen(false);
  }, [addFloatingNotice]);

  const handleCompleteBillMinigame = useCallback(() => {
    const bill = houseBillStateRef.current.currentBill;
    if (!bill || bill.paid) {
      setBillMinigameOpen(false);
      return;
    }
    if (coinsRef.current < bill.amount) {
      addFloatingNotice(petRef.current.x, petRef.current.y - 30, 'Moedas insuficientes!', '#DC2626');
      setBillMinigameOpen(false);
      return;
    }
    setCoins((c) => {
      const next = Math.max(0, c - bill.amount);
      coinsRef.current = next;
      return next;
    });
    const nextBills: HouseBillState = {
      cycleStartAt: Date.now(),
      currentBill: null,
      powerWaterCut: false,
    };
    houseBillStateRef.current = nextBills;
    setHouseBillState(nextBills);

    const pet = petRef.current;
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 8);
    pet.inspiration = Math.min(100, pet.inspiration + 5);
    incrementPersonalityCounter(pet, 'cleaningAndRepairs', 1);
    incrementPersonalityCounter(pet, 'workAndChores', 1);
    const affGain = applyAffinityGain(pet, 2);
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.0);
    pet.bubbleText = '📋 Contas conferidas e pagas em dia! Tudo organizadinho!';
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.2;
    lastSpokenBubbleRef.current = pet.bubbleText;
    pushPetMemory(pet, `Conferi e paguei a fatura da casa (-${bill.amount} moedas) com bônus de organização!`);
    soundFx.playCoin();
    addFloatingNotice(
      pet.x,
      pet.y - 34,
      `✅ Conta quitada (-${bill.amount}🪙) · +8% Diversão · +5 Felicidade${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}`,
      '#059669'
    );
    setHudStats((prev) => ({
      ...prev,
      mentalEnergy: pet.mentalEnergy,
      inspiration: pet.inspiration,
      affinity: pet.affinity,
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    setBillMinigameOpen(false);
    setMailboxOpen(false);
  }, [addFloatingNotice, applyAffinityGain, persistPetSnapshot]);

  const handleReadMailboxLetter = useCallback((letterId: string) => {
    const current = mailboxStateRef.current;
    const target = current.letters.find((l) => l.id === letterId);
    if (!target || target.read) return;
    const nextState: MailboxState = {
      ...current,
      letters: current.letters.map((l) => (l.id === letterId ? { ...l, read: true } : l)),
    };
    mailboxStateRef.current = nextState;
    setMailboxState(nextState);
  }, []);

  const handleClaimMailboxLetterReward = useCallback(
    (letterId: string) => {
      const current = mailboxStateRef.current;
      const target = current.letters.find((l) => l.id === letterId);
      if (!target) return;
      const reward = target.reward;
      const alreadyClaimed = target.claimed || !reward;

      const nextState: MailboxState = {
        ...current,
        letters: current.letters.map((l) =>
          l.id === letterId ? { ...l, read: true, claimed: true } : l
        ),
      };
      mailboxStateRef.current = nextState;
      setMailboxState(nextState);

      if (alreadyClaimed || !reward) return;

      const pet = petRef.current;
      const summaryTags: string[] = [];

      if (reward.happinessPoints && reward.happinessPoints > 0) {
        pet.happinessPoints = Number(
          ((pet.happinessPoints ?? 0) + reward.happinessPoints).toFixed(4)
        );
        pet.lifetimeHappinessPoints = Number(
          ((pet.lifetimeHappinessPoints ?? 0) + reward.happinessPoints).toFixed(4)
        );
        pet.unlockedHappinessRewards = getActiveHappinessRewards(
          pet.happinessPoints,
          pet.boostProgressionOrder
        );
        summaryTags.push(`+${reward.happinessPoints} Felicidade`);
      }

      if (reward.affinity && reward.affinity > 0) {
        const gained = applyAffinityGain(pet, reward.affinity);
        if (gained > 0) summaryTags.push(`+${gained} Afinidade`);
      }

      if (reward.foodId && (reward.foodQty ?? 1) > 0) {
        const qty = reward.foodQty ?? 1;
        const nextFridge: FridgeInventory = {
          ...fridgeInventoryRef.current,
          [reward.foodId]: (fridgeInventoryRef.current[reward.foodId] || 0) + qty,
        };
        fridgeInventoryRef.current = nextFridge;
        setFridgeInventory(nextFridge);
        syncFridgeFoodStock(nextFridge);
        const foodMeta = FOOD_CATALOG[reward.foodId];
        summaryTags.push(`+${qty}x ${foodMeta?.emoji ?? '🍽️'} ${foodMeta?.name ?? 'Lanche'}`);
      }

      if (reward.ingredientId && (reward.ingredientQty ?? 1) > 0) {
        const qty = reward.ingredientQty ?? 1;
        const nextPantry: PantryInventory = {
          ...pantryRef.current,
          [reward.ingredientId]: (pantryRef.current[reward.ingredientId] || 0) + qty,
        };
        pantryRef.current = nextPantry;
        setPantry(nextPantry);
        const ingMeta = INGREDIENT_CATALOG[reward.ingredientId];
        summaryTags.push(`+${qty}x ${ingMeta?.emoji ?? '🧺'} ${ingMeta?.name ?? 'Ingrediente'}`);
      }

      if (reward.furnitureType && (reward.furnitureQty ?? 1) > 0) {
        const qty = reward.furnitureQty ?? 1;
        const nextInv: OwnedFurnitureInventory = {
          ...ownedFurnitureInventoryRef.current,
          [reward.furnitureType]: (ownedFurnitureInventoryRef.current[reward.furnitureType] ?? 0) + qty,
        };
        ownedFurnitureInventoryRef.current = nextInv;
        setOwnedFurnitureInventory(nextInv);
        const furnMeta = FURNITURE_CATALOG[reward.furnitureType];
        summaryTags.push(`+${qty}x 🎁 ${furnMeta?.shortName ?? furnMeta?.name ?? 'Item'}`);
      }

      if (reward.seeds) {
        const nextSeedInv: Record<SeedType, number> = { ...seedInventoryRef.current };
        let addedSeeds = 0;
        for (const [seedKey, qty] of Object.entries(reward.seeds) as Array<[SeedType, number]>) {
          if (qty > 0) {
            nextSeedInv[seedKey] = (nextSeedInv[seedKey] || 0) + qty;
            addedSeeds += qty;
          }
        }
        if (addedSeeds > 0) {
          seedInventoryRef.current = nextSeedInv;
          setSeedInventory(nextSeedInv);
          summaryTags.push(`+${addedSeeds} Semente(s)`);
        }
      }

      soundFx.playPlace();
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `🎁 Mimo resgatado! ${summaryTags.join(' · ')}`,
        '#059669'
      );
      setHudStats((prev) => ({
        ...prev,
        affinity: pet.affinity,
        happinessPoints: pet.happinessPoints ?? 0,
        unlockedHappinessRewards: [...(pet.unlockedHappinessRewards ?? [])],
      }));
      persistPetSnapshot(pet);
    },
    [addFloatingNotice, applyAffinityGain, persistPetSnapshot, syncFridgeFoodStock]
  );

  const handleClearReadMailboxLetters = useCallback(() => {
    const current = mailboxStateRef.current;
    const nextLetters = current.letters.filter((l) => !l.read || (!l.claimed && Boolean(l.reward)));
    if (nextLetters.length === current.letters.length) return;
    const nextState: MailboxState = {
      ...current,
      letters: nextLetters,
    };
    mailboxStateRef.current = nextState;
    setMailboxState(nextState);
  }, []);

  const handleBuyTreat = () => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    const treatPrice = getDiscountedMarketPrice(
      10,
      hasHappinessBoost(petRef.current, 'farejador_ofertas')
    );
    if (coinsRef.current < treatPrice) return;
    setCoins((c) => {
      const next = Math.max(0, c - treatPrice);
      coinsRef.current = next;
      return next;
    });
    const pet = petRef.current;
    pet.secondsWithoutAttention = 0;
    pet.hunger = Math.min(100, pet.hunger + 25);
    pet.health = Math.min(100, pet.health + 10);
    pet.bathroomUrgency = Math.min(100, (pet.bathroomUrgency ?? 0) + 6);
    const affGain = applyAffinityGain(pet, 4);
    applyTraitGain(pet, 'carinhoso', 2);
    if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 8);
    pet.pendingDiaryEntry = true;
    pet.bubbleText = 'Que petisco delicioso! Obrigado!';
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 3.5;
    pushPetMemory(pet, 'Ganhei um petisco saudável delicioso!');
    soundFx.playEat();
    incrementDirtyDishes(1);
    addFloatingNotice(pet.x, pet.y - 30, `+25 Fome · +${affGain} Afinidade`, '#16A34A');
    setHudStats((prev) => ({
      ...prev,
      hunger: pet.hunger,
      health: pet.health,
      affinity: pet.affinity,
      bathroomUrgency: pet.bathroomUrgency ?? 0,
    }));
    setShopOpen(false);
    if (petCityLocationRef.current !== 'home') {
      triggerHudBubble('Que petisco delicioso! Obrigado!', 'speech');
      if (activeSceneRef.current === 'home') {
        openCityScene();
      }
    }
    recordCoinPurchaseRef.current?.({
      amount: treatPrice,
      itemName: 'Petisco Saudável',
      itemKey: 'treat:petisco',
      category: 'snack',
      disagreedByPet: pet.hunger >= 90,
    });
  };

  const handleBuySeed = (seed: SeedType) => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    if (!hasGardeningKitRef.current) {
      showKitNoticeBanner('Compre o Kit de Jardinagem na Loja de Móveis & Ferramentas (Cidade) para plantar');
      return;
    }
    const info = SEED_CATALOG[seed];
    const seedPrice = getDiscountedMarketPrice(
      info.price,
      hasHappinessBoost(petRef.current, 'farejador_ofertas')
    );
    if (coinsRef.current < seedPrice) return;
    setCoins((c) => {
      const next = Math.max(0, c - seedPrice);
      coinsRef.current = next;
      return next;
    });
    const nextInv: Record<SeedType, number> = {
      ...seedInventoryRef.current,
      [seed]: (seedInventoryRef.current[seed] || 0) + 1,
    };
    seedInventoryRef.current = nextInv;
    setSeedInventory(nextInv);
    soundFx.playCoin();
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 30,
      `🌱 +1 ${info.name} na mochila!`,
      '#16A34A'
    );
    recordCoinPurchaseRef.current?.({
      amount: seedPrice,
      itemName: info.name,
      category: 'general',
    });
  };

  const executePlantSeedOnPlot = useCallback(
    (plotId: string, seed: SeedType) => {
      if (!hasGardeningKitRef.current) {
        setSeedPickerPlotId(null);
        showKitNoticeBanner('Compre o Kit de Jardinagem na Loja de Móveis & Ferramentas (Cidade)');
        return;
      }
      const plot = gardenPlotsRef.current.find((p) => p.id === plotId);
      if (!plot || plot.seed) {
        setSeedPickerPlotId(null);
        return;
      }

      const boughtCount = seedInventoryRef.current[seed] || 0;
      const starterCount =
        seed === 'carrot' || seed === 'tomato' ? starterSeedsRef.current[seed] || 0 : 0;

      if (boughtCount <= 0 && starterCount <= 0) {
        addFloatingNotice(plot.x, plot.y - 24, 'Sem sementes! Visite o Mercadinho.', '#DC2626');
        return;
      }

      if (boughtCount > 0) {
        const nextInv = {
          ...seedInventoryRef.current,
          [seed]: Math.max(0, boughtCount - 1),
        };
        seedInventoryRef.current = nextInv;
        setSeedInventory(nextInv);
      } else if (seed === 'carrot' || seed === 'tomato') {
        const nextStarter = {
          ...starterSeedsRef.current,
          [seed]: Math.max(0, starterCount - 1),
        };
        starterSeedsRef.current = nextStarter;
        setStarterSeeds(nextStarter);
      }

      const growthEndTime = Date.now() + SEED_CATALOG[seed].growthSeconds * 1000;
      const updated = gardenPlotsRef.current.map((p) =>
        p.id === plot.id
          ? { ...p, seed, stage: 1 as const, watered: true, growthProgress: 0, growthEndTime }
          : p
      );
      gardenPlotsRef.current = updated;
      setGardenPlots(updated);

      const gardenPet = petRef.current;
      gardenPet.secondsWithoutAttention = 0;
      gardenPet.hygiene = Math.max(0, (gardenPet.hygiene ?? 100) - 5);
      setSeedPickerPlotId(null);
      spawnParticleBurst(plot.x, plot.y - 6, 'water', 6);
      soundFx.playWater();
      addFloatingNotice(plot.x, plot.y - 26, 'Plantado & Regado! (-5% Higiene)', '#16A34A');
      setHudStats((prev) => ({
        ...prev,
        hygiene: gardenPet.hygiene,
        mood: describePetMood(gardenPet),
      }));
      awardSkillXp('jardinagem', 10, plot);
      if (dailyWishesRef.current.some((w) => w.kind === 'water_plant')) {
        completeWish('water_plant');
      } else {
        completeWish('garden_care');
      }
    },
    [addFloatingNotice, awardSkillXp, completeWish, showKitNoticeBanner, spawnParticleBurst]
  );

  const handlePlantOwnedSeedOnPlot = useCallback(
    (plotId: string, seed: SeedType) => {
      if (!hasGardeningKitRef.current) {
        setSeedPickerPlotId(null);
        showKitNoticeBanner('Compre o Kit de Jardinagem na Loja de Móveis & Ferramentas (Cidade)');
        return;
      }
      const plot = gardenPlotsRef.current.find((p) => p.id === plotId);
      if (!plot || plot.seed) {
        setSeedPickerPlotId(null);
        return;
      }
      const boughtCount = seedInventoryRef.current[seed] || 0;
      const starterCount =
        seed === 'carrot' || seed === 'tomato' ? starterSeedsRef.current[seed] || 0 : 0;

      if (boughtCount <= 0 && starterCount <= 0) {
        addFloatingNotice(plot.x, plot.y - 24, 'Sem sementes! Visite o Mercadinho.', '#DC2626');
        return;
      }

      setSeedPickerPlotId(null);
      enqueueActionRef.current({
        kind: 'plant_plot_seed',
        label: `Plantar ${SEED_CATALOG[seed].name}`,
        emoji: '🌱',
        targetPoint: { x: plot.x, y: plot.y + 38 },
        plotId: plot.id,
        seedType: seed,
      });
    },
    [addFloatingNotice, showKitNoticeBanner]
  );

  const handleReturnHomeFromCity = useCallback(() => {
    setShopOpen(false);
    setWorkGateOpen(false);
    setActiveParkOuting(null);
    activeParkOutingRef.current = null;
    setVisitingHouseId(null);
    setHomePartnerModalId(null);
    switchActiveScene('home');
    setPetCityLocation('home');
    petCityLocationRef.current = 'home';
    setCityMapPetPos({ x: CITY_HOUSES[0].doorX, y: CITY_HOUSES[0].doorY });
    pendingGateCityMapRef.current = false;

    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      return;
    }

    const spawn = getGateExitSpawn();
    const returnPath = buildReturnFromGatePath(houseTierRef.current, furnitureRef.current);
    pet.x = spawn.x;
    pet.y = spawn.y;
    pet.vx = -65;
    pet.vy = 0;
    pet.lookX = -1;
    pet.lookY = 0;
    pet.targetFurnitureId = null;
    pet.targetPlotId = null;
    pet.activeComputerActivity = null;
    pet.sleepMode = undefined;
    pet.sleepEndTime = undefined;
    pet.sleepTargetEnergy = undefined;
    pet.interactionPauseTimer = 0;
    pet.path = returnPath;
    pet.state = 'WALKING_TO_OBJECT';
    pet.stateTimer = 0;
    pet.bubbleText = 'Que bom voltar pra casa!';
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 3.8;
    lastSpokenBubbleRef.current = pet.bubbleText;

    returningHomeFromGateRef.current = true;
    gateSwingUntilRef.current = Date.now() + 1600;
    cameraRef.current.x = WORK_GATE.approachX;
    cameraRef.current.y = WORK_GATE.approachY;
    cameraRef.current.follow = true;
    setCameraFollowsPet(true);
    soundFx.playPlace();
    persistPetSnapshot(pet);
  }, [persistPetSnapshot]);

  const handleWalkToCityGate = useCallback(() => {
    setSelectedFurnitureId(null);
    setPetRadialMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
    const pet = petRef.current;
    if (pet.state === 'WORKING' || petCityLocationRef.current !== 'home') {
      openCityScene();
      return;
    }
    enqueueActionRef.current({
      kind: 'city_gate',
      label: 'Ir ao Portão',
      emoji: '🏙️',
      targetPoint: { x: WORK_GATE.approachX, y: WORK_GATE.approachY },
    });
  }, [openCityScene]);

  const handleEquipAccessory = useCallback(
    (acc: AccessoryStyle) => {
      const pet = petRef.current;
      pet.appearance = { ...pet.appearance, accessory: acc };
      setEquippedAccessory(acc);
      persistPetSnapshot(pet);
      soundFx.playPlace();
      addFloatingNotice(pet.x, pet.y - 28, 'Visual atualizado!', '#059669');
    },
    [addFloatingNotice, persistPetSnapshot]
  );

  const handleBuyAccessory = (acc: Exclude<AccessoryStyle, 'none'>) => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    const item = ACCESSORY_SHOP_ITEMS.find((entry) => entry.id === acc);
    const price = getDiscountedMarketPrice(
      item?.price ?? 120,
      hasHappinessBoost(petRef.current, 'farejador_ofertas')
    );
    if (coinsRef.current < price || unlockedAccessories.includes(acc)) return;

    setCoins((c) => {
      const next = Math.max(0, c - price);
      coinsRef.current = next;
      return next;
    });
    setUnlockedAccessories((prev) => (prev.includes(acc) ? prev : [...prev, acc]));
    const pet = petRef.current;
    pet.appearance = { ...pet.appearance, accessory: acc };
    setEquippedAccessory(acc);
    applyAffinityGain(pet, 2);
    pet.secondsWithoutAttention = 0;
    pushPetMemory(pet, `Ganhei um novo acessório estiloso: ${item?.name ?? acc}!`);
    persistPetSnapshot(pet);
    soundFx.playCoin();
    addFloatingNotice(pet.x, pet.y - 30, `${item?.name ?? acc} equipado!`, '#D97706');
    recordCoinPurchaseRef.current?.({
      amount: price,
      itemName: item?.name ?? acc,
      category: 'accessory',
      disagreedByPet: true,
    });
  };

  const handleBuyEspresso = () => {
    if (petRef.current.state === 'WORKING') {
      showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
      return;
    }
    const nowMs = Date.now();
    const espressoPrice = getDiscountedMarketPrice(
      350,
      hasHappinessBoost(petRef.current, 'farejador_ofertas')
    );
    if (coinsRef.current < espressoPrice) return;
    if (espressoCooldownEndTime > nowMs) return;
    if (socialBattery.energy >= SOCIAL_BATTERY_MAX) return;

    setCoins((c) => {
      const next = Math.max(0, c - espressoPrice);
      coinsRef.current = next;
      return next;
    });
    const nextBattery = addSocialBattery(2, nowMs);
    setSocialBattery(nextBattery);
    petRef.current.bathroomUrgency = Math.min(100, (petRef.current.bathroomUrgency ?? 0) + 10);
    setHudStats((prev) => ({
      ...prev,
      bathroomUrgency: petRef.current.bathroomUrgency ?? 0,
    }));

    const endAt = nowMs + ESPRESSO_COOLDOWN_MS;
    setEspressoCooldownEndTime(endAt);
    try {
      localStorage.setItem(STORAGE_KEYS.ESPRESSO_COOLDOWN_END, String(endAt));
    } catch {
      // Ignore storage quota errors
    }
    soundFx.playRefill();
    addFloatingNotice(
      petRef.current.x,
      petRef.current.y - 32,
      `+2 ⚡ Bateria Social (${nextBattery.energy}/${SOCIAL_BATTERY_MAX})`,
      '#D97706'
    );
    setShopOpen(false);
    if (petCityLocationRef.current !== 'home') {
      triggerHudBubble(`+2 ⚡ Bateria Social (${nextBattery.energy}/${SOCIAL_BATTERY_MAX})`, 'speech');
      if (activeSceneRef.current === 'home') {
        openCityScene();
      }
    }
    recordCoinPurchaseRef.current?.({
      amount: espressoPrice,
      itemName: 'Café Expresso',
      category: 'espresso',
      disagreedByPet: true,
    });
  };

  const handleBuyCafeteriaItem = useCallback(
    (item: CafeteriaMenuItem) => {
      if (petRef.current.state === 'WORKING') {
        showKitNoticeBanner('💼 Não é possível concluir compras durante o expediente/turno.');
        return;
      }
      const itemPrice = getDiscountedMarketPrice(
        item.price,
        hasHappinessBoost(petRef.current, 'farejador_ofertas')
      );
      if (coinsRef.current < itemPrice) return;
      setCoins((c) => {
        const next = Math.max(0, c - itemPrice);
        coinsRef.current = next;
        return next;
      });
      const pet = petRef.current;
      const isSpecialOpen = isCafeteriaEventOpen(Date.now());
      const bonusMult = isSpecialOpen ? 1.25 : 1;
      pet.hunger = Math.min(100, pet.hunger + Math.round(item.hungerGain * bonusMult));
      pet.energy = Math.min(100, pet.energy + Math.round(item.energyGain * bonusMult));
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + Math.round(item.mentalGain * bonusMult));
      pet.inspiration = Math.min(100, pet.inspiration + item.inspirationGain);
      pet.bathroomUrgency = Math.min(100, (pet.bathroomUrgency ?? 0) + 8);
      pet.secondsWithoutAttention = 0;
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.4);
      const affGain = applyAffinityGain(pet, item.affinityGain);
      soundFx.playEat();
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `${item.emoji} ${item.name} · +${affGain} Afinidade${isSpecialOpen ? ' (Janela 18h!)' : ''}`,
        '#B45309'
      );
      pushPetMemory(
        pet,
        `Tomei ${item.name} na Cafeteria${isSpecialOpen ? ' na janela especial das 18h' : ''}!`
      );
      recordPetMemoryFact({
        category: 'preference',
        text: `Provei ${item.name} na Cafeteria${isSpecialOpen ? ' durante a janela especial das 18h' : ''}.`,
        preferenceLabel: `${item.emoji} ${item.name}`,
        tags: ['cafeteria', item.id],
      });
      setHudStats((prev) => ({
        ...prev,
        hunger: pet.hunger,
        energy: pet.energy,
        mentalEnergy: pet.mentalEnergy,
        inspiration: pet.inspiration,
        affinity: pet.affinity,
        bathroomUrgency: pet.bathroomUrgency ?? 0,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      setShopOpen(false);
      if (petCityLocationRef.current !== 'home') {
        triggerHudBubble(`${item.emoji} Que delícia o ${item.name} da Cafeteria!`, 'speech');
        if (activeSceneRef.current === 'home') {
          openCityScene();
        }
      }
    },
    [addFloatingNotice, applyAffinityGain, persistPetSnapshot, recordPetMemoryFact, showKitNoticeBanner, triggerHudBubble]
  );

  const handleSelectLaboratorioPath = useCallback((path: LaboratorioPathId) => {
    setCareerProgress((prev) => {
      const next: CareerProgressState = { ...prev, laboratorioPath: path };
      careerProgressRef.current = next;
      return next;
    });
    soundFx.playPlace();
  }, []);

  const handlePromoteCareerTrack = useCallback(
    (trackId: CareerHubId) => {
      const evaluation = evaluateCareerTrack(trackId, {
        careerProgress: careerProgressRef.current,
        bookProgress: bookProgressRef.current,
        skills: sanitizePetSkills(petRef.current.skills),
        hasComputer: furnitureRef.current.some((f) => isComputerFurniture(f.type)),
        hasMiniLab: furnitureRef.current.some((f) => isMiniLabFurniture(f.type)),
        hasBookshelf: furnitureRef.current.some((f) => isBookshelfFurniture(f.type)),
        totalWorkShifts: petRef.current.workCount ?? 0,
      });
      if (!evaluation.canPromote || !evaluation.nextLevel || !evaluation.nextRoleTitle) {
        soundFx.playStartle();
        return;
      }
      const nextLevel = evaluation.nextLevel;
      const nextTitle = evaluation.nextRoleTitle;
      const trackDef = CAREER_TRACK_DEFINITIONS[trackId];
      setCareerProgress((prev) => {
        const next: CareerProgressState = {
          ...prev,
          tracks: {
            ...prev.tracks,
            [trackId]: {
              ...prev.tracks[trackId],
              level: nextLevel,
            },
          },
        };
        careerProgressRef.current = next;
        return next;
      });
      const pet = petRef.current;
      pet.careerLevel = Math.max(pet.careerLevel ?? 1, nextLevel) as 1 | 2 | 3 | 4 | 5;
      setHudStats((prev) => ({
        ...prev,
        careerLevel: Math.max(prev.careerLevel, nextLevel) as 1 | 2 | 3 | 4 | 5,
      }));
      soundFx.playPromotion();
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 3.0);
      pet.bubbleText = `🚀 Fui promovido para ${nextTitle} (Nível ${nextLevel})!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 5.0;
      lastSpokenBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      setCareerCelebrationBanner({
        kind: 'promoted',
        trackId,
        venueTitle: trackDef.venueTitle,
        trackLabel: trackDef.trackLabel,
        roleTitle: nextTitle,
        level: nextLevel,
        emoji: trackDef.emoji,
        accentColor: trackDef.accentColor,
        payMultiplier: getTrackPayMultiplier(nextLevel),
        message: `${pet.name} alcançou todos os requisitos e foi promovido(a) para ${nextTitle} (Nível ${nextLevel})!`,
      });
      pushPetMemory(pet, `Fui promovido na cidade: agora sou ${nextTitle} (Nível ${nextLevel})!`);
      recordPetMemoryFact({
        category: 'career',
        text: `Promoção para ${nextTitle} (Nível ${nextLevel}) em ${trackDef.trackLabel}!`,
        tags: [trackId, `nivel_${nextLevel}`],
      });
      persistPetSnapshot(pet);
    },
    [persistPetSnapshot, recordPetMemoryFact, triggerHudBubble]
  );

  const handleApplyForCareerTrack = useCallback(
    (trackId: CareerHubId) => {
      const res = applyForCareerTrack(careerProgressRef.current, trackId, Date.now());
      if (!res.ok) {
        soundFx.playStartle();
        triggerHudBubble(res.message, 'speech');
        return;
      }
      careerProgressRef.current = res.state;
      setCareerProgress(res.state);
      const trackDef = CAREER_TRACK_DEFINITIONS[trackId];
      const pet = petRef.current;
      soundFx.playPromotion();
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.5);
      pet.bubbleText = `🎉 Fui contratado(a) como ${res.roleTitle} em ${trackDef.venueTitle}!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 5.0;
      lastSpokenBubbleRef.current = pet.bubbleText;
      triggerHudBubble(pet.bubbleText, 'speech');
      setCareerCelebrationBanner({
        kind: 'hired',
        trackId,
        venueTitle: trackDef.venueTitle,
        trackLabel: trackDef.trackLabel,
        roleTitle: res.roleTitle,
        level: res.level,
        emoji: trackDef.emoji,
        accentColor: trackDef.accentColor,
        payMultiplier: getTrackPayMultiplier(res.level),
        message: `${pet.name} assinou contrato em ${trackDef.venueTitle} como ${res.roleTitle}! Hoje está marcado como Contratação (sem faltas).`,
      });
      pushPetMemory(pet, `Fui contratado(a) como ${res.roleTitle} em ${trackDef.venueTitle}!`);
      recordPetMemoryFact({
        category: 'career',
        text: `Contratação como ${res.roleTitle} em ${trackDef.venueTitle} (${trackDef.trackLabel}).`,
        tags: [trackId, 'contratacao'],
      });
      persistPetSnapshot(pet);
    },
    [persistPetSnapshot, recordPetMemoryFact, triggerHudBubble]
  );

  const handleResignCareer = useCallback((): { ok: boolean; message?: string } => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      soundFx.playStartle();
      const msg = 'Conclua ou encerre o turno em andamento antes de pedir demissão.';
      triggerHudBubble(msg, 'speech');
      return { ok: false, message: msg };
    }
    const res = resignFromActiveCareer(careerProgressRef.current);
    if (!res.ok) {
      soundFx.playStartle();
      triggerHudBubble(res.message, 'speech');
      return { ok: false, message: res.message };
    }
    careerProgressRef.current = res.state;
    setCareerProgress(res.state);
    if (activeCareerTrackRef.current === res.trackId) {
      activeCareerTrackRef.current = null;
      try {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
      } catch {
        // Ignore storage errors
      }
    }
    const trackDef = CAREER_TRACK_DEFINITIONS[res.trackId];
    soundFx.playPlace();
    const bubbleMsg = `Pedi demissão de ${trackDef.trackLabel}. XP ajustado: ${res.previousXp} → ${res.newXp} (Nível ${res.newLevel}).`;
    pet.bubbleText = bubbleMsg;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 5.0;
    lastSpokenBubbleRef.current = bubbleMsg;
    triggerHudBubble(bubbleMsg, 'speech');
    pushPetMemory(
      pet,
      `Pedi demissão voluntária em ${trackDef.trackLabel} (-50% XP: ${res.previousXp} → ${res.newXp}, Nv.${res.newLevel}).`
    );
    recordPetMemoryFact({
      category: 'career',
      text: `Demissão voluntária de ${trackDef.trackLabel}: -50% XP (${res.previousXp} → ${res.newXp}, Nível ${res.newLevel}).`,
      tags: [res.trackId, 'demissao_voluntaria'],
    });
    persistPetSnapshot(pet);
    return { ok: true };
  }, [persistPetSnapshot, recordPetMemoryFact, triggerHudBubble]);

  const executeMiniLabOnArrival = useCallback(
    (labId: string) => {
      const pet = petRef.current;
      const lab = furnitureRef.current.find((f) => f.id === labId && isMiniLabFurniture(f.type));
      if (!lab) {
        advanceActionQueueRef.current();
        return;
      }
      if (lab.isBroken) {
        openRepairModalImmediateRef.current(lab.id, 'choice');
        return;
      }
      if (houseBillStateRef.current.powerWaterCut) {
        addFloatingNotice(lab.x, lab.y - 28, '⚡ Luz cortada! Pague a conta no Correio.', '#DC2626');
        advanceActionQueueRef.current();
        return;
      }
      if (pet.energy < 10) {
        addFloatingNotice(pet.x, pet.y - 28, '⚡ Energia insuficiente (mín. 10%)', '#DC2626');
        advanceActionQueueRef.current();
        return;
      }

      pet.energy = Math.max(0, pet.energy - 10);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 6);
      pet.inspiration = Math.min(100, pet.inspiration + 10);
      pet.secondsWithoutAttention = 0;
      pet.targetFurnitureId = lab.id;
      pet.targetPlotId = null;
      pet.state = 'CALLING_PLAYER';
      pet.stateTimer = 3.2;
      recordFurnitureUsage(lab.id);
      const labXp = hasHappinessBoost(pet, 'mente_afiada_estante')
        ? Math.round(14 * 1.3)
        : 14;
      awardSkillXp('criatividade', labXp, pet);
      applyTraitGain(pet, 'curioso', 2);
      applyTraitGain(pet, 'nerd', 2);
      const affGain = applyAffinityGain(pet, 1.5);
      spawnParticleBurst(lab.x, lab.y - 12, 'water', 6);
      soundFx.playDiscovery();

      let nextCount = 0;
      setCareerProgress((prev) => {
        nextCount = prev.scienceResearchCount + 1;
        const next: CareerProgressState = { ...prev, scienceResearchCount: nextCount };
        careerProgressRef.current = next;
        return next;
      });
      pet.bubbleText = `🔬 Pesquisa científica #${nextCount} concluída no Mini Laboratório!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(pet, `Realizei a pesquisa científica #${nextCount} no Mini Laboratório de casa!`);
      recordPetMemoryFact({
        category: 'achievement',
        text: `Concluí a pesquisa científica #${nextCount} no Mini Laboratório.`,
        tags: ['ciencia', 'laboratorio'],
      });
      addFloatingNotice(
        lab.x,
        lab.y - 34,
        `🔬 Pesquisa #${nextCount} · +${labXp} XP Lógica · +${affGain} Afinidade`,
        '#0D9488'
      );
      setHudStats((prev) => ({
        ...prev,
        energy: pet.energy,
        mentalEnergy: pet.mentalEnergy,
        inspiration: pet.inspiration,
        affinity: pet.affinity,
        traits: { ...pet.traits },
        skills: sanitizePetSkills(pet.skills),
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      setSelectedFurnitureId(null);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      awardSkillXp,
      persistPetSnapshot,
      recordFurnitureUsage,
      recordPetMemoryFact,
      spawnParticleBurst,
    ]
  );

  const handleUseMiniLab = useCallback(
    (labId: string) => {
      const lab = furnitureRef.current.find((f) => f.id === labId && isMiniLabFurniture(f.type));
      if (!lab) return;
      if (lab.isBroken) {
        openRepairModalImmediateRef.current(lab.id, 'choice');
        return;
      }
      if (!canEnqueuePreRoll('use_mini_lab', lab.id, lab)) {
        return;
      }
      enqueueActionRef.current({
        kind: 'use_mini_lab',
        label: 'Pesquisa Científica',
        emoji: '🔬',
        targetPoint: getApproachPoint(lab, houseTierRef.current),
        furnitureId: lab.id,
        preApproved: true,
      });
    },
    [canEnqueuePreRoll]
  );

  const executePcTechProjectOnArrival = useCallback(
    (computerId: string) => {
      const pet = petRef.current;
      const pc = furnitureRef.current.find((f) => f.id === computerId && isComputerFurniture(f.type));
      if (!pc) {
        advanceActionQueueRef.current();
        return;
      }
      if (pc.isBroken) {
        openRepairModalImmediateRef.current(pc.id, 'choice');
        return;
      }
      if (houseBillStateRef.current.powerWaterCut) {
        addFloatingNotice(pc.x, pc.y - 28, '⚡ Luz cortada! Pague a conta no Correio.', '#DC2626');
        advanceActionQueueRef.current();
        return;
      }
      if (pet.energy < 10) {
        addFloatingNotice(pet.x, pet.y - 28, '⚡ Energia insuficiente (mín. 10%)', '#DC2626');
        advanceActionQueueRef.current();
        return;
      }

      pet.energy = Math.max(0, pet.energy - 10);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 8);
      pet.secondsWithoutAttention = 0;
      pet.targetFurnitureId = pc.id;
      pet.activeComputerActivity = 'research';
      pet.state = 'CALLING_PLAYER';
      pet.stateTimer = 3.2;
      recordFurnitureUsage(pc.id);
      const techXp = hasHappinessBoost(pet, 'mente_afiada_estante')
        ? Math.round(15 * 1.3)
        : 15;
      awardSkillXp('criatividade', techXp, pet);
      applyTraitGain(pet, 'nerd', 3);
      const affGain = applyAffinityGain(pet, 1.5);
      soundFx.playDiscovery();

      let nextProjects = 0;
      setCareerProgress((prev) => {
        nextProjects = prev.techProjectCount + 1;
        const next: CareerProgressState = { ...prev, techProjectCount: nextProjects };
        careerProgressRef.current = next;
        return next;
      });
      pet.activeComputerActivity = null;
      pet.bubbleText = `🚀 App & Projeto Tech #${nextProjects} compilado no PC!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(pet, `Desenvolvi o projeto tech #${nextProjects} no meu Computador!`);
      recordPetMemoryFact({
        category: 'achievement',
        text: `Desenvolvi o App/Projeto Tech #${nextProjects} no PC.`,
        tags: ['tech', 'app'],
      });
      addFloatingNotice(
        pc.x,
        pc.y - 34,
        `🚀 Projeto Tech #${nextProjects} · +${techXp} XP Lógica · +${affGain} Afinidade`,
        '#4F46E5'
      );
      setHudStats((prev) => ({
        ...prev,
        energy: pet.energy,
        mentalEnergy: pet.mentalEnergy,
        affinity: pet.affinity,
        traits: { ...pet.traits },
        skills: sanitizePetSkills(pet.skills),
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      setSelectedFurnitureId(null);
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      awardSkillXp,
      persistPetSnapshot,
      recordFurnitureUsage,
      recordPetMemoryFact,
    ]
  );

  const handleStartPcTechProject = useCallback(
    (computerId: string) => {
      const pc = furnitureRef.current.find((f) => f.id === computerId && isComputerFurniture(f.type));
      if (!pc) return;
      if (pc.isBroken) {
        openRepairModalImmediateRef.current(pc.id, 'choice');
        return;
      }
      if (!canEnqueuePreRoll('pc_tech_project', pc.id, pc)) {
        return;
      }
      enqueueActionRef.current({
        kind: 'pc_tech_project',
        label: 'Desenvolver App / Tech',
        emoji: '🚀',
        targetPoint: getApproachPoint(pc, houseTierRef.current),
        furnitureId: pc.id,
        preApproved: true,
      });
    },
    [canEnqueuePreRoll]
  );

  const handleSelectWorkGig = (gig: WorkGig): boolean => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') return false;
    let careerLevelOverride: 1 | 2 | 3 | 4 | 5 | undefined;
    let careerStreakDays = 0;
    if (gig.careerTrack) {
      const contract = careerProgressRef.current.activeEmployment;
      if (!contract || contract.trackId !== gig.careerTrack) {
        soundFx.playStartle();
        triggerHudBubble(
          'Candidate-se a esta vaga antes de iniciar um turno fixo aqui!',
          'speech'
        );
        return false;
      }
      careerLevelOverride = careerProgressRef.current.tracks[gig.careerTrack].level;
      careerStreakDays = getCareerAttendanceStreak(contract, Date.now());
    }
    actionQueueRef.current = [];
    setActionQueue([]);
    pet.pendingQueuedActionId = null;
    activeSinkActionRef.current = null;
    activeGardenActionRef.current = null;
    const hasFoodInFridge = furnitureRef.current.some(
      (f) => isFridgeFurniture(f.type) && f.foodStock > 0
    );
    const outcome = sendPetToWork(pet, gig, {
      coins: coinsRef.current,
      hasFoodInFridge,
      careerLevelOverride,
      careerStreakDays,
    });
    setWorkGateOpen(false);
    if (!outcome.accepted) {
      soundFx.playStartle();
      addFloatingNotice(pet.x, pet.y - 34, 'Recusou trabalhar (Emburrado!)', '#DC2626');
      return false;
    }
    activeCareerTrackRef.current = gig.careerTrack ?? null;
    try {
      if (gig.careerTrack) {
        localStorage.setItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK, gig.careerTrack);
      } else {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
      }
    } catch {
      // Ignore storage quota errors
    }
    setActiveParkOuting(null);
    activeParkOutingRef.current = null;
    if (petCityLocationRef.current !== 'home' || activeSceneRef.current !== 'home') {
      pet.state = 'WORKING';
      pet.path = [];
      pet.x = WORK_GATE.x;
      pet.y = WORK_GATE.y;
      setVisitingHouseId(null);
      switchActiveScene('home');
      setPetCityLocation('home');
      petCityLocationRef.current = 'home';
      setCityMapPetPos({ x: CITY_HOUSES[0].doorX, y: CITY_HOUSES[0].doorY });
    }
    soundFx.playPlace();
    setHudStats((prev) => ({
      ...prev,
      state: pet.state,
      energy: pet.energy,
      mentalEnergy: pet.mentalEnergy,
      workCount: pet.workCount,
      workStartTime: pet.workStartTime,
      workDurationMs: pet.workDurationMs,
      workEndTime: pet.workEndTime,
      activeWorkReward: pet.activeWorkReward,
      activeWorkXp: pet.activeWorkXp,
      activeWorkLabel: pet.activeWorkLabel,
    }));
    persistPetSnapshot(pet);
    if (outcome.survivalMode) {
      addFloatingNotice(pet.x, pet.y - 34, 'Trabalhando por necessidade!', '#D97706');
    } else if (outcome.exploitedPenalty > 0) {
      soundFx.playStartle();
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `-${outcome.exploitedPenalty} Afinidade (Exploração!)`,
        '#DC2626'
      );
    }
    return true;
  };

  const handleSelectIceCreamWorkGig = (
    residentId: string,
    gig: WorkGig
  ): { ok: boolean; message?: string } => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      return {
        ok: false,
        message: 'Já existe um turno de trabalho em andamento.',
      };
    }
    const vendor = cityResidentsRef.current.residents.find((r) => r.id === residentId);
    if (!vendor) {
      return { ok: false, message: 'Morador sorveteiro não encontrado.' };
    }
    const gate = canWorkWithIceCreamVendor(vendor);
    if (!gate.unlocked) {
      return { ok: false, message: gate.reason };
    }
    const accepted = handleSelectWorkGig(gig);
    if (!accepted) {
      return {
        ok: false,
        message: `${pet.name} está emburrado e recusou iniciar o turno agora.`,
      };
    }
    triggerHudBubble(
      `🍦 Comecei o turno "${gig.title}" na Sorveteria com ${vendor.name}!`,
      'speech'
    );
    return {
      ok: true,
      message: `🍦 Turno "${gig.title}" iniciado! Compras bloqueadas até concluir ou encerrar cedo.`,
    };
  };

  const handleStartIceCreamQuickGig = (
    residentId: string
  ): { ok: boolean; message?: string } => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      return {
        ok: false,
        message: 'Não é possível fazer bico enquanto há um turno ativo.',
      };
    }
    const vendor = cityResidentsRef.current.residents.find((r) => r.id === residentId);
    if (!vendor) {
      return { ok: false, message: 'Morador sorveteiro não encontrado.' };
    }
    const gate = canWorkWithIceCreamVendor(vendor);
    if (!gate.unlocked) {
      return { ok: false, message: gate.reason };
    }
    const cooldown = readIceCreamGigCooldown(Date.now());
    if (cooldown.remainingMs > 0) {
      return {
        ok: false,
        message: `⏳ Bico na Sorveteria em cooldown! Aguarde ${formatIceCreamGigCooldown(cooldown.remainingMs)}.`,
      };
    }
    if (pet.energy < 10) {
      soundFx.playStartle();
      return {
        ok: false,
        message: '⚡ Energia insuficiente (mín. 10%) para trabalhar na sorveteria.',
      };
    }

    pet.energy = Math.max(0, pet.energy - 8);
    pet.secondsWithoutAttention = 0;
    setHudStats((prev) => ({
      ...prev,
      energy: pet.energy,
    }));
    persistPetSnapshot(pet);
    activeIceCreamGigVendorRef.current = residentId;
    setActiveQuickGigId('ice_cream_shop');
    setQuickGigOpen(true);
    return { ok: true };
  };

  const handleStartQuickGig = (gigId: QuickGigId) => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
      return;
    }

    const activeContract = careerProgressRef.current.activeEmployment;
    if (!activeContract) {
      soundFx.playStartle();
      addFloatingNotice(
        pet.x,
        pet.y - 30,
        '🔒 Contrate-se em um emprego antes de trabalhar!',
        '#D97706'
      );
      return;
    }
    const allowedGigId = getQuickGigIdForTrack(activeContract.trackId);
    if (gigId !== allowedGigId) {
      soundFx.playStartle();
      addFloatingNotice(
        pet.x,
        pet.y - 30,
        '🔒 Minigames só ficam disponíveis na carreira contratada!',
        '#D97706'
      );
      return;
    }

    if (pet.energy < 10) {
      soundFx.playStartle();
      addFloatingNotice(pet.x, pet.y - 30, '⚡ Energia insuficiente (mín. 10%)', '#DC2626');
      return;
    }

    const nowMs = Date.now();
    const chargeRes = consumeQuickGigCharge(nowMs);
    setQuickGigCharges({
      charges: chargeRes.charges,
      maxCharges: chargeRes.maxCharges,
      lastRechargeAt: chargeRes.lastRechargeAt,
      nextRechargeMs: chargeRes.nextRechargeMs,
    });
    if (!chargeRes.ok) {
      addFloatingNotice(
        pet.x,
        pet.y - 30,
        `⚡ Sem cargas (0/3)! Próxima em ${formatCountdownClock(chargeRes.nextRechargeMs)}`,
        '#6C6054'
      );
      return;
    }

    setWorkGateOpen(false);
    // 0% refusal: Quick Gigs are always accepted when charges and energy are available
    pet.energy = Math.max(0, pet.energy - 10);
    pet.secondsWithoutAttention = 0;
    setHudStats((prev) => ({
      ...prev,
      energy: pet.energy,
    }));
    persistPetSnapshot(pet);
    setActiveQuickGigId(gigId);
    setQuickGigOpen(true);
  };

  const handleQuickGigComplete = ({
    gigId,
    scoreCount,
    coinsEarned,
    xpEarned,
  }: {
    gigId: AnyQuickGigId;
    scoreCount: number;
    coinsEarned: number;
    xpEarned: number;
  }) => {
    const pet = petRef.current;
    const boostedCoinsEarned =
      coinsEarned > 0 && hasHappinessBoost(pet, 'sorte_grande_bairro')
        ? Math.round(coinsEarned * 1.12)
        : coinsEarned;

    if (gigId === 'ice_cream_shop') {
      const nowMs = Date.now();
      recordIceCreamGigPlayed(nowMs);
      if (boostedCoinsEarned > 0) {
        setCoins((c) => {
          const next = c + boostedCoinsEarned;
          coinsRef.current = next;
          return next;
        });
        soundFx.playCoin();
      } else {
        soundFx.playPlace();
      }
      const promo = awardWorkXpAndCheckPromotion(xpEarned, true);
      applyTraitGain(pet, 'trabalhador', 2);
      applyTraitGain(pet, 'carinhoso', 1);
      incrementPersonalityCounter(pet, 'workAndChores', 1);
      awardSkillXp('culinaria', 10);
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 4);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 4);
      pet.secondsWithoutAttention = 0;
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.4);

      const vendorId =
        activeIceCreamGigVendorRef.current ??
        cityResidentsRef.current.residents.find((r) => r.role === 'sorveteiro')?.id ??
        '';
      if (vendorId) {
        const res = applyResidentIceCreamGigReward(
          cityResidentsRef.current,
          vendorId,
          scoreCount,
          boostedCoinsEarned,
          pet.name,
          nowMs
        );
        cityResidentsRef.current = res.nextState;
        setCityResidents(res.nextState);
      }
      activeIceCreamGigVendorRef.current = null;

      addFloatingNotice(
        pet.x,
        pet.y - 36,
        `🍦 +${boostedCoinsEarned}🪙 · +${xpEarned} XP Prof. · +10 XP Culinária · +4 Amiz.`,
        '#DB2777'
      );
      pushPetMemory(
        pet,
        `Fiz o Bico na Sorveteria (${scoreCount} pedidos) e ganhei +${boostedCoinsEarned} moedas e +${xpEarned} XP!`
      );
      const speech = `Sorvetes servidos! Montei ${scoreCount} pedidos e ganhei +${boostedCoinsEarned} moedas e +${xpEarned} XP!`;
      if (!promo.promoted) {
        pet.bubbleText = speech;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.4;
        lastSpokenBubbleRef.current = speech;
      }
      if (activeSceneRef.current === 'park') {
        triggerHudBubble(speech, 'speech');
      }

      setHudStats((prev) => ({
        ...prev,
        hygiene: pet.hygiene,
        mentalEnergy: pet.mentalEnergy,
        careerXp: pet.careerXp ?? 0,
        careerLevel: promo.level,
        traits: { ...pet.traits },
        skills: sanitizePetSkills(pet.skills),
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      setQuickGigOpen(false);
      if (activeSceneRef.current === 'home' && petCityLocationRef.current !== 'home') {
        openCityScene();
      }
      return;
    }

    const nowMs = Date.now();
    const activeContract = careerProgressRef.current.activeEmployment;

    const capRes = recordQuickGigHourlyCoins(boostedCoinsEarned, nowMs);
    setQuickGigHourlyCap({
      coinsEarned: capRes.coinsEarned,
      capCoins: capRes.capCoins,
      remainingCoins: capRes.remainingCoins,
      windowStartAt: capRes.windowStartAt,
      resetInMs: capRes.resetInMs,
    });
    const awardedCoins = capRes.grantedCoins;
    if (awardedCoins > 0) {
      setCoins((c) => {
        const next = c + awardedCoins;
        coinsRef.current = next;
        return next;
      });
      soundFx.playCoin();
    } else {
      soundFx.playPlace();
    }

    applyTraitGain(pet, 'trabalhador', 2);
    incrementPersonalityCounter(pet, 'workAndChores', 1);
    pet.secondsWithoutAttention = 0;
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);

    let promotedInTrack = false;
    let effectiveCareerLevel = (pet.careerLevel ?? 1) as 1 | 2 | 3 | 4 | 5;
    let dailyMinigameCount = 0;
    let attendanceJustMarked = false;

    if (activeContract) {
      const contractTrackId = activeContract.trackId;
      const trackDef = CAREER_TRACK_DEFINITIONS[contractTrackId];
      const baseState = careerProgressRef.current;
      const prevTrack = baseState.tracks[contractTrackId];

      let nextState: CareerProgressState = {
        ...baseState,
        tracks: {
          ...baseState.tracks,
          [contractTrackId]: {
            ...prevTrack,
            xp: prevTrack.xp + xpEarned,
          },
        },
        techProjectCount:
          gigId === 'lab_tech_gig' ? baseState.techProjectCount + 1 : baseState.techProjectCount,
      };

      const minigameRes = recordCareerMinigameCompletion(nextState, contractTrackId, nowMs);
      nextState = minigameRes.state;
      dailyMinigameCount = minigameRes.dailyMinigameCount;
      attendanceJustMarked = minigameRes.attendanceJustMarked;

      const evalRes = evaluateCareerTrack(contractTrackId, {
        careerProgress: nextState,
        bookProgress: bookProgressRef.current,
        skills: sanitizePetSkills(pet.skills),
        hasComputer: furnitureRef.current.some((f) => isComputerFurniture(f.type)),
        hasMiniLab: furnitureRef.current.some((f) => isMiniLabFurniture(f.type)),
        hasBookshelf: furnitureRef.current.some((f) => isBookshelfFurniture(f.type)),
        totalWorkShifts: pet.workCount ?? 0,
      });

      if (evalRes.canPromote && evalRes.nextLevel && evalRes.nextRoleTitle) {
        promotedInTrack = true;
        const nextLevel = evalRes.nextLevel;
        const nextTitle = evalRes.nextRoleTitle;
        effectiveCareerLevel = nextLevel;
        nextState = {
          ...nextState,
          tracks: {
            ...nextState.tracks,
            [contractTrackId]: {
              ...nextState.tracks[contractTrackId],
              level: nextLevel,
            },
          },
        };
        pet.careerLevel = Math.max(pet.careerLevel ?? 1, nextLevel) as 1 | 2 | 3 | 4 | 5;
        soundFx.playPromotion();
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 3.0);
        pet.bubbleText = `🚀 Fui promovido para ${nextTitle} (Nível ${nextLevel})!`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.0;
        lastSpokenBubbleRef.current = pet.bubbleText;
        setCareerCelebrationBanner({
          kind: 'promoted',
          trackId: contractTrackId,
          venueTitle: trackDef.venueTitle,
          trackLabel: trackDef.trackLabel,
          roleTitle: nextTitle,
          level: nextLevel,
          emoji: trackDef.emoji,
          accentColor: trackDef.accentColor,
          payMultiplier: getTrackPayMultiplier(nextLevel),
          message: `${pet.name} arrasou nas entregas de ${trackDef.trackLabel} e foi promovido(a) para ${nextTitle} (Nível ${nextLevel})!`,
        });
        recordPetMemoryFact({
          category: 'career',
          text: `Promoção automática para ${nextTitle} (Nível ${nextLevel}) em ${trackDef.trackLabel}!`,
          tags: [contractTrackId, `nivel_${nextLevel}`],
        });
      }

      careerProgressRef.current = nextState;
      setCareerProgress(nextState);
    } else {
      const promo = awardWorkXpAndCheckPromotion(xpEarned, true);
      promotedInTrack = promo.promoted;
      effectiveCareerLevel = promo.level;
    }

    const coinLabel = capRes.capped
      ? `+${awardedCoins}🪙 (teto ${capRes.capCoins}/h)`
      : `+${awardedCoins}🪙`;
    const careerXpLabel = xpEarned > 0 ? ` · +${xpEarned} XP Carreira` : '';
    const attendanceSuffix = activeContract
      ? attendanceJustMarked
        ? ' · ✅ Ponto diário batido (3/3)!'
        : ` · Ponto: ${Math.min(DAILY_MINIGAMES_FOR_ATTENDANCE, dailyMinigameCount)}/${DAILY_MINIGAMES_FOR_ATTENDANCE} hoje`
      : '';

    if (gigId === 'musica_gig') {
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 3);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 4);
      applyTraitGain(pet, 'artistico', 2);
      awardSkillXp('musica', 10);
      addFloatingNotice(
        pet.x,
        pet.y - 36,
        `🎸 ${coinLabel}${careerXpLabel} · +10 XP Música${attendanceSuffix}`,
        '#9333EA'
      );
      pushPetMemory(
        pet,
        `Atuei na Loja de Instrumentos (${scoreCount} acertos musicais) e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
      );
      recordPetMemoryFact({
        category: 'extra_shift',
        text: `Minigame na Loja de Instrumentos (${scoreCount} acertos) rendeu +${awardedCoins} moedas.`,
        tags: ['minigame', 'musica'],
      });
      if (!promotedInTrack) {
        pet.bubbleText =
          awardedCoins > 0
            ? `Show afinado! Fiz ${scoreCount} acertos musicais e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
            : `Show afinado! Fiz ${scoreCount} acertos musicais e ganhei +${xpEarned} XP (teto 180🪙/h atingido).`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.4;
        lastSpokenBubbleRef.current = pet.bubbleText;
      }
    } else if (gigId === 'prefeitura_gig') {
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 3);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 7);
      applyTraitGain(pet, 'carinhoso', 2);
      incrementPersonalityCounter(pet, 'newsAndResearch', 1);
      addFloatingNotice(
        pet.x,
        pet.y - 36,
        `🏛️ ${coinLabel}${careerXpLabel} · -7% Diversão${attendanceSuffix}`,
        '#0284C7'
      );
      pushPetMemory(
        pet,
        `Despachei ${scoreCount} processos na Prefeitura Municipal e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
      );
      recordPetMemoryFact({
        category: 'extra_shift',
        text: `Minigame na Prefeitura (${scoreCount} processos) rendeu +${awardedCoins} moedas.`,
        tags: ['minigame', 'prefeitura'],
      });
      if (!promotedInTrack) {
        pet.bubbleText =
          awardedCoins > 0
            ? `Protocolos em dia! Resolvi ${scoreCount} demandas e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
            : `Protocolos em dia! Resolvi ${scoreCount} demandas e ganhei +${xpEarned} XP (teto 180🪙/h atingido).`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.4;
        lastSpokenBubbleRef.current = pet.bubbleText;
      }
    } else if (gigId === 'lab_ciencia_gig') {
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 6);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 8);
      applyTraitGain(pet, 'curioso', 2);
      awardSkillXp('criatividade', 10);
      incrementPersonalityCounter(pet, 'newsAndResearch', 1);
      addFloatingNotice(
        pet.x,
        pet.y - 36,
        `🔬 ${coinLabel}${careerXpLabel} · +10 XP Lógica${attendanceSuffix}`,
        '#0D9488'
      );
      pushPetMemory(
        pet,
        `Conclui ${scoreCount} análises no Laboratório de Ciência e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
      );
      recordPetMemoryFact({
        category: 'extra_shift',
        text: `Minigame Científico (${scoreCount} amostras) rendeu +${awardedCoins} moedas.`,
        tags: ['minigame', 'ciencia'],
      });
      if (!promotedInTrack) {
        pet.bubbleText =
          awardedCoins > 0
            ? `Experimento bem-sucedido! Analisei ${scoreCount} amostras e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
            : `Experimento bem-sucedido! Analisei ${scoreCount} amostras e ganhei +${xpEarned} XP (teto 180🪙/h atingido).`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.4;
        lastSpokenBubbleRef.current = pet.bubbleText;
      }
    } else if (gigId === 'lab_tech_gig') {
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 3);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 7);
      applyTraitGain(pet, 'nerd', 3);
      incrementPersonalityCounter(pet, 'newsAndResearch', 1);
      awardSkillXp('criatividade', 12);
      addFloatingNotice(
        pet.x,
        pet.y - 36,
        `💻 ${coinLabel}${careerXpLabel} · +12 XP Lógica${attendanceSuffix}`,
        '#4F46E5'
      );
      pushPetMemory(
        pet,
        `Resolvi ${scoreCount} tickets e incidentes na Área Tech e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
      );
      recordPetMemoryFact({
        category: 'extra_shift',
        text: `Minigame na Área Tech (${scoreCount} deploys/hotfixes) rendeu +${awardedCoins} moedas.`,
        tags: ['minigame', 'tech'],
      });
      if (!promotedInTrack) {
        pet.bubbleText =
          awardedCoins > 0
            ? `Deploy no ar! Resolvi ${scoreCount} sistemas e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
            : `Deploy no ar! Resolvi ${scoreCount} sistemas e ganhei +${xpEarned} XP (teto 180🪙/h atingido).`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.4;
        lastSpokenBubbleRef.current = pet.bubbleText;
      }
    } else {
      pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 5);
      pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 5);
      awardSkillXp('culinaria', 10);
      addFloatingNotice(
        pet.x,
        pet.y - 36,
        `🛒 ${coinLabel}${careerXpLabel} · +10 XP Culinária${attendanceSuffix}`,
        '#059669'
      );
      pushPetMemory(
        pet,
        `Atendi no Mercadinho do Bairro (${scoreCount} entregas) e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
      );
      recordPetMemoryFact({
        category: 'extra_shift',
        text: `Minigame no Mercadinho (${scoreCount} atendimentos) rendeu +${awardedCoins} moedas.`,
        tags: ['minigame', 'mercado'],
      });
      if (!promotedInTrack) {
        pet.bubbleText =
          awardedCoins > 0
            ? `Caixa zerado! Fiz ${scoreCount} atendimentos no Mercadinho e ganhei +${awardedCoins} moedas e +${xpEarned} XP!`
            : `Caixa zerado! Fiz ${scoreCount} atendimentos no Mercadinho e ganhei +${xpEarned} XP (teto 180🪙/h atingido).`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 5.4;
        lastSpokenBubbleRef.current = pet.bubbleText;
      }
    }

    setHudStats((prev) => ({
      ...prev,
      hygiene: pet.hygiene,
      mentalEnergy: pet.mentalEnergy,
      careerXp: pet.careerXp ?? 0,
      careerLevel: effectiveCareerLevel,
      traits: { ...pet.traits },
      skills: sanitizePetSkills(pet.skills),
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    setQuickGigOpen(false);
    if (activeSceneRef.current === 'home' && petCityLocationRef.current !== 'home') {
      openCityScene();
    }
  };

  const handleAbandonWorkEarly = () => {
    const pet = petRef.current;
    if (pet.state !== 'WORKING') return;

    const nowMs = Date.now();
    const shiftStartMs = pet.workStartTime ?? nowMs;
    const payout = computeEarlyAbandonPayout({
      nowMs,
      workStartTime: pet.workStartTime,
      workDurationMs: pet.workDurationMs,
      workEndTime: pet.workEndTime,
      activeWorkReward: pet.activeWorkReward,
      activeWorkXp: pet.activeWorkXp,
    });
    const gigLabel = pet.activeWorkLabel || 'Turno';

    const spawn = getGateExitSpawn();
    pet.x = spawn.x;
    pet.y = spawn.y;
    pet.path = buildReturnFromGatePath(houseTierRef.current, furnitureRef.current);
    pet.state = 'WALKING_TO_OBJECT';
    returningHomeFromGateRef.current = true;
    gateSwingUntilRef.current = Date.now() + 1600;
    pet.targetFurnitureId = null;
    pet.activeWorkReward = 0;
    pet.activeWorkLabel = null;
    pet.activeWorkXp = undefined;
    pet.workStartTime = undefined;
    pet.workDurationMs = undefined;
    pet.workEndTime = undefined;
    pet.workCooldown = 15;
    pet.stateTimer = 0;
    pet.isLookingAtScreen = true;
    pet.secondsWithoutAttention = 0;

    setPetCityLocation('home');
    petCityLocationRef.current = 'home';
    setCityMapPetPos({ x: CITY_HOUSES[0].doorX, y: CITY_HOUSES[0].doorY });

    const abandonedTrackId = resolveShiftCareerTrackId(gigLabel);

    if (payout.coins > 0 || payout.xp > 0) {
      if (payout.coins > 0) {
        setCoins((c) => {
          const next = c + payout.coins;
          coinsRef.current = next;
          return next;
        });
        soundFx.playCoin();
      } else {
        soundFx.playPlace();
      }
      activeCareerTrackRef.current = null;
      try {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
      } catch {
        // Ignore storage quota errors
      }
      let didPromote = false;
      if (abandonedTrackId) {
        const trackDef = CAREER_TRACK_DEFINITIONS[abandonedTrackId];
        let nextState = careerProgressRef.current;
        if (payout.elapsedMs >= 15 * 60 * 1000 || payout.proporcaoTrabalhada >= 0.25) {
          nextState = recordCareerAttendance(nextState, abandonedTrackId, [
            getCareerLocalDayKey(shiftStartMs),
            getCareerLocalDayKey(nowMs),
          ]);
        }
        if (payout.xp > 0) {
          const track = nextState.tracks[abandonedTrackId];
          nextState = {
            ...nextState,
            tracks: {
              ...nextState.tracks,
              [abandonedTrackId]: {
                ...track,
                xp: track.xp + payout.xp,
              },
            },
          };
        }
        const evalRes = evaluateCareerTrack(abandonedTrackId, {
          careerProgress: nextState,
          bookProgress: bookProgressRef.current,
          skills: sanitizePetSkills(pet.skills),
          hasComputer: furnitureRef.current.some((f) => isComputerFurniture(f.type)),
          hasMiniLab: furnitureRef.current.some((f) => isMiniLabFurniture(f.type)),
          hasBookshelf: furnitureRef.current.some((f) => isBookshelfFurniture(f.type)),
          totalWorkShifts: pet.workCount ?? 0,
        });
        if (evalRes.canPromote && evalRes.nextLevel && evalRes.nextRoleTitle) {
          didPromote = true;
          const nextLevel = evalRes.nextLevel;
          const nextTitle = evalRes.nextRoleTitle;
          nextState = {
            ...nextState,
            tracks: {
              ...nextState.tracks,
              [abandonedTrackId]: {
                ...nextState.tracks[abandonedTrackId],
                level: nextLevel,
              },
            },
          };
          pet.careerLevel = Math.max(pet.careerLevel ?? 1, nextLevel) as 1 | 2 | 3 | 4 | 5;
          soundFx.playPromotion();
          setCareerCelebrationBanner({
            kind: 'promoted',
            trackId: abandonedTrackId,
            venueTitle: trackDef.venueTitle,
            trackLabel: trackDef.trackLabel,
            roleTitle: nextTitle,
            level: nextLevel,
            emoji: trackDef.emoji,
            accentColor: trackDef.accentColor,
            payMultiplier: getTrackPayMultiplier(nextLevel),
            message: `${pet.name} foi promovido(a) para ${nextTitle} (Nível ${nextLevel})!`,
          });
        }
        careerProgressRef.current = nextState;
        setCareerProgress(nextState);
      } else {
        const promo = awardWorkXpAndCheckPromotion(payout.xp);
        didPromote = promo.promoted;
      }
      addFloatingNotice(
        WORK_GATE.approachX,
        WORK_GATE.approachY - 34,
        `🏠 Turno encerrado cedo (+${payout.coins}🪙 · +${payout.xp} XP · 50% prop.)`,
        '#D97706'
      );
      pushPetMemory(
        pet,
        `Abandonei "${gigLabel}" mais cedo e recebi 50% proporcional (+${payout.coins} moedas).`
      );
      if (!didPromote) {
        pet.bubbleText = `Voltei pra casa mais cedo! Recebi +${payout.coins} moedas (50% do tempo trabalhado).`;
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 4.5;
        lastSpokenBubbleRef.current = pet.bubbleText;
      }
    } else {
      activeCareerTrackRef.current = null;
      try {
        localStorage.removeItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
      } catch {
        // Ignore storage quota errors
      }
      soundFx.playPlace();
      addFloatingNotice(
        WORK_GATE.approachX,
        WORK_GATE.approachY - 34,
        '🏠 Turno encerrado cedo (+0🪙)',
        '#6C6054'
      );
      pushPetMemory(pet, `Encerrei "${gigLabel}" logo no início.`);
      pet.bubbleText = 'Voltei pra casa logo no início do turno!';
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
    }

    setWorkGateOpen(false);
    focusCameraOnPet();
    setHudStats((prev) => ({
      ...prev,
      state: pet.state,
      workStartTime: undefined,
      workDurationMs: undefined,
      workEndTime: undefined,
      activeWorkReward: 0,
      activeWorkXp: undefined,
      activeWorkLabel: null,
    }));
    persistPetSnapshot(pet);
  };

  const executePenaltyGameOnArrival = useCallback(
    (ballPos?: { x: number; y: number }, ballId?: string, preApproved = false): boolean => {
      const ball = ballId
        ? furnitureRef.current.find((f) => f.id === ballId)
        : furnitureRef.current.find((f) => f.type === 'ball');
      if (ball?.isBroken) {
        openRepairModalImmediate(ball.id, 'choice');
        return false;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return false;
      }

      if (!preApproved) {
        const nowMs = Date.now();
        const remainingMs =
          soccerCooldownEndRef.current > nowMs ? soccerCooldownEndRef.current - nowMs : 0;

        if (remainingMs > 0) {
          const timerText = formatCountdownClock(remainingMs);
          const msg = `⚽ O pet precisa descansar as pernas! Jogue novamente em ${timerText}`;
          pet.bubbleText = `Preciso descansar as pernas! Jogamos de novo em ${timerText}.`;
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 3.2;
          lastSpokenBubbleRef.current = pet.bubbleText;

          const fxX = ballPos?.x ?? pet.x;
          const fxY = (ballPos?.y ?? pet.y) - 28;
          addFloatingNotice(fxX, fxY, msg, '#6C6054');
          setSoccerCooldownBanner(msg);
          if (soccerBannerTimerRef.current !== null) {
            window.clearTimeout(soccerBannerTimerRef.current);
          }
          soccerBannerTimerRef.current = window.setTimeout(() => {
            setSoccerCooldownBanner(null);
            soccerBannerTimerRef.current = null;
          }, 3600);
          return false;
        }

        // Activate 30-min cooldown immediately (even if pet refuses via Free Will)
        const endAt = nowMs + SOCCER_COOLDOWN_MS;
        soccerCooldownEndRef.current = endAt;
        setSoccerCooldownEndTime(endAt);
        try {
          localStorage.setItem(STORAGE_KEYS.SOCCER_COOLDOWN_END, String(endAt));
        } catch {
          // Ignore storage quota errors
        }

        setSoccerCooldownBanner(null);
        const accepted = rollFreeWillAcceptance();
        if (!accepted) {
          triggerFreeWillRefusal('ball', '⚽ Recusou jogar bola! (Cooldown 6m)');
          return false;
        }
      }

      activeBallIdRef.current = ball?.id ?? null;
      setSelectedFurnitureId(null);
      setPenaltyOpen(true);
      return true;
    },
    [addFloatingNotice, openRepairModalImmediate, rollFreeWillAcceptance, triggerFreeWillRefusal]
  );

  const showMinigameCooldownNotice = useCallback(
    (label: string, remainingMs: number, pos?: { x: number; y: number }) => {
      const pet = petRef.current;
      const timerText = formatCountdownClock(remainingMs);
      const msg = `${label} em descanso! Volte em ${timerText}`;
      pet.bubbleText = `${label} em descanso! Tentamos em ${timerText}.`;
      pet.bubbleKind = 'thought';
      pet.bubbleTimer = 3.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
      addFloatingNotice(pos?.x ?? pet.x, (pos?.y ?? pet.y) - 28, msg, '#6C6054');
      setSoccerCooldownBanner(msg);
      if (soccerBannerTimerRef.current !== null) {
        window.clearTimeout(soccerBannerTimerRef.current);
      }
      soccerBannerTimerRef.current = window.setTimeout(() => {
        setSoccerCooldownBanner(null);
        soccerBannerTimerRef.current = null;
      }, 3600);
    },
    [addFloatingNotice]
  );

  const handleOpenPenaltyGame = useCallback(
    (ballPos?: { x: number; y: number }, ballId?: string) => {
      const ball = ballId
        ? furnitureRef.current.find((f) => f.id === ballId)
        : furnitureRef.current.find((f) => f.type === 'ball');
      if (ball?.isBroken) {
        handleOpenRepairChoice(ball.id);
        return;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }
      if (ball && !canEnqueuePreRoll('play_ball_penalty', ball.id, ballPos ?? ball)) {
        return;
      }
      const nowMs = Date.now();
      const remainingMs =
        soccerCooldownEndRef.current > nowMs ? soccerCooldownEndRef.current - nowMs : 0;
      if (remainingMs > 0) {
        showMinigameCooldownNotice('⚽ Futebol', remainingMs, ballPos);
        return;
      }

      // Activate cooldown & evaluate Free Will BEFORE walking to the ball
      const endAt = nowMs + SOCCER_COOLDOWN_MS;
      soccerCooldownEndRef.current = endAt;
      setSoccerCooldownEndTime(endAt);
      try {
        localStorage.setItem(STORAGE_KEYS.SOCCER_COOLDOWN_END, String(endAt));
      } catch {
        // Ignore storage quota errors
      }
      setSoccerCooldownBanner(null);
      if (!rollFreeWillAcceptance()) {
        triggerFreeWillRefusal('ball', '⚽ Recusou jogar bola! (Cooldown 6m)');
        return;
      }

      if (!ball) {
        executePenaltyGameOnArrival(ballPos, undefined, true);
        return;
      }
      enqueueActionRef.current({
        kind: 'play_ball_penalty',
        label: 'Jogar Bola',
        emoji: '⚽',
        targetPoint: getApproachPoint(ball, houseTierRef.current),
        furnitureId: ball.id,
        preApproved: true,
      });
    },
    [
      addFloatingNotice,
      canEnqueuePreRoll,
      executePenaltyGameOnArrival,
      handleOpenRepairChoice,
      rollFreeWillAcceptance,
      showMinigameCooldownNotice,
      triggerFreeWillRefusal,
    ]
  );

  const tryOpenLocalMinigame = useCallback(
    (
      opts: {
        cooldownRef: React.MutableRefObject<number>;
        storageKey: string;
        label: string;
        freeWillKey: FreeWillActivity;
        refusalBanner: string;
        cooldownMs?: number;
        preApproved?: boolean;
        openModal: () => void;
      },
      pos?: { x: number; y: number }
    ): boolean => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return false;
      }
      if (!opts.preApproved) {
        const nowMs = Date.now();
        const remainingMs =
          opts.cooldownRef.current > nowMs ? opts.cooldownRef.current - nowMs : 0;
        if (remainingMs > 0) {
          showMinigameCooldownNotice(opts.label, remainingMs, pos);
          return false;
        }

        // Activate real-time cooldown immediately (even if pet refuses via Free Will)
        const endAt = nowMs + (opts.cooldownMs ?? MINIGAME_COOLDOWN_MS);
        opts.cooldownRef.current = endAt;
        try {
          localStorage.setItem(opts.storageKey, String(endAt));
        } catch {
          // Ignore storage quota errors
        }

        setSoccerCooldownBanner(null);
        if (!rollFreeWillAcceptance()) {
          triggerFreeWillRefusal(opts.freeWillKey, opts.refusalBanner);
          return false;
        }
      }
      setSelectedFurnitureId(null);
      opts.openModal();
      return true;
    },
    [addFloatingNotice, rollFreeWillAcceptance, showMinigameCooldownNotice, triggerFreeWillRefusal]
  );

  const startLakeFishing = useCallback(
    (pos?: { x: number; y: number }, rodId?: string, preApproved = false): boolean => {
      if (!hasFishingKitRef.current) {
        const msg = 'Compre o Kit de Pesca na Loja (95 moedas) para pescar no lago!';
        addFloatingNotice(pos?.x ?? 1142.5, (pos?.y ?? 262.5) - 20, `🔒 ${msg}`, '#0284C7');
        showKitNoticeBanner(`🎣 ${msg}`);
        return false;
      }
      const rod = rodId
        ? furnitureRef.current.find((f) => f.id === rodId)
        : furnitureRef.current.find((f) => f.type === 'fishing_rod' && !f.isBroken);
      if (rodId && rod?.isBroken) {
        openRepairModalImmediate(rod.id, 'choice');
        return false;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return false;
      }
      if (pet.energy < 20) {
        addFloatingNotice(
          pos?.x ?? pet.x,
          (pos?.y ?? pet.y) - 28,
          '⚡ Energia baixa para pescar (mín. 20%)',
          '#DC2626'
        );
        return false;
      }

      setLakeActionOpen(false);
      setSelectedFurnitureId(null);

      // Free Will rule (with Pity System) BEFORE deducting energy
      if (!preApproved && !rollFreeWillAcceptance()) {
        triggerFreeWillRefusal('fishing', '🎣 Recusou pescar agora!');
        return false;
      }

      activeFishingRodIdRef.current = rod && !rod.isBroken ? rod.id : null;
      pet.secondsWithoutAttention = 0;
      const fishingEnergyCost = hasHappinessBoost(pet, 'ritmo_corrida_leve') ? 11 : 15;
      pet.energy = Math.max(0, pet.energy - fishingEnergyCost);
      const pescaLevel = getSkillProgress(pet.skills?.pesca ?? 0).level;
      const rolledFish = rollCaughtFish(
        pescaLevel,
        hasHappinessBoost(pet, 'sorte_grande_bairro')
      );
      if (activeSceneRef.current === 'park') {
        setActiveFishingFish(rolledFish);
        setFishingOpen(true);
        setHudStats((prev) => ({ ...prev, energy: pet.energy }));
        persistPetSnapshot(pet);
        return true;
      }

      // On the home lake shore: play fishing rod pull-back & cast animation before opening FishingMinigameModal
      pendingFishingFishRef.current = rolledFish;
      const dxPond = 1142.5 - pet.x;
      const dyPond = 262.5 - pet.y;
      const distPond = Math.hypot(dxPond, dyPond) || 1;
      pet.lookX = dxPond / distPond;
      pet.lookY = dyPond / distPond;
      pet.path = [];
      pet.vx = 0;
      pet.vy = 0;
      pet.targetFurnitureId = null;
      pet.targetPlotId = null;
      pet.activeComputerActivity = null;
      pet.state = 'FISHING_CAST';
      pet.stateTimer = 1.65;
      pet.bubbleText = '🎣 Lançando a linha no lago...';
      pet.bubbleKind = 'thought';
      pet.bubbleTimer = 1.7;
      setHudStats((prev) => ({ ...prev, energy: pet.energy, state: pet.state }));
      persistPetSnapshot(pet);
      return true;
    },
    [
      addFloatingNotice,
      openRepairModalImmediate,
      persistPetSnapshot,
      rollFreeWillAcceptance,
      showKitNoticeBanner,
      triggerFreeWillRefusal,
    ]
  );

  const handleOpenFishingGame = useCallback(
    (pos?: { x: number; y: number }, rodId?: string) => {
      if (!hasFishingKitRef.current) {
        const msg = 'Compre o Kit de Pesca na Loja (95 moedas) para pescar no lago!';
        addFloatingNotice(pos?.x ?? 1142.5, (pos?.y ?? 262.5) - 20, `🔒 ${msg}`, '#0284C7');
        showKitNoticeBanner(`🎣 ${msg}`);
        return;
      }
      const rod = rodId ? furnitureRef.current.find((f) => f.id === rodId) : null;
      if (rod?.isBroken) {
        handleOpenRepairChoice(rod.id);
        return;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }
      if (pet.energy < 20) {
        addFloatingNotice(
          pos?.x ?? pet.x,
          (pos?.y ?? pet.y) - 28,
          '⚡ Energia baixa para pescar (mín. 20%)',
          '#DC2626'
        );
        return;
      }
      if (activeSceneRef.current === 'park') {
        startLakeFishing(pos, rodId, false);
        return;
      }
      if (!canEnqueuePreRoll('lake_fish', rod?.id, pos)) {
        return;
      }
      if (!rollFreeWillAcceptance()) {
        setLakeActionOpen(false);
        triggerFreeWillRefusal('fishing', '🎣 Recusou pescar agora!');
        return;
      }
      setLakeActionOpen(false);
      const targetPt = rod
        ? getApproachPoint(rod, houseTierRef.current)
        : getPondApproachPoint(pet, houseTierRef.current);
      enqueueActionRef.current({
        kind: 'lake_fish',
        label: 'Pescar',
        emoji: '🎣',
        targetPoint: targetPt,
        furnitureId: rod?.id,
        preApproved: true,
      });
    },
    [
      addFloatingNotice,
      canEnqueuePreRoll,
      handleOpenRepairChoice,
      rollFreeWillAcceptance,
      showKitNoticeBanner,
      startLakeFishing,
      triggerFreeWillRefusal,
    ]
  );

  const completeLakeSwimRewards = useCallback(() => {
    const pet = petRef.current;
    const pondPos = { x: 1142.5, y: 262.5 };
    pet.secondsWithoutAttention = 0;
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 18);
    pet.health = Math.min(100, pet.health + 10);
    pet.inspiration = Math.min(100, pet.inspiration + 15);
    const affGain = applyAffinityGain(pet, 2);
    applyTraitGain(pet, 'curioso', 1);
    if (pet.hunger > 0 && pet.hygiene >= 25 && pet.grumpyTimer > 0) {
      pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 10);
    }
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);
    pet.pendingDiaryEntry = true;
    pushPetMemory(pet, 'Nadei e me refresquei no lago do quintal!');
    pushShortTermMemory(pet, {
      category: 'lago',
      observation: 'Dei um mergulho refrescante no lago do quintal.',
      nextPullTopic: 'como os peixes e plantas vivem debaixo da água',
    });
    pet.bubbleText = '🏊 Que delícia nadar no lago! +18% Diversão!';
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.4;
    lastSpokenBubbleRef.current = pet.bubbleText;

    addFloatingNotice(
      pondPos.x,
      pondPos.y - 20,
      `+18% Diversão · +10% Saúde · +15 Felicidade${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}`,
      '#0284C7'
    );
    setHudStats((prev) => ({
      ...prev,
      state: pet.state,
      health: pet.health,
      mentalEnergy: pet.mentalEnergy,
      inspiration: pet.inspiration,
      affinity: pet.affinity,
      traits: { ...pet.traits },
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
  }, [addFloatingNotice, applyAffinityGain, applyTraitGain, persistPetSnapshot]);
  completeLakeSwimRewardsRef.current = completeLakeSwimRewards;

  const startLakeSwimAnimation = useCallback(
    (preApproved = false): boolean => {
      const nowMs = Date.now();
      const pet = petRef.current;
      const pondPos = { x: 1142.5, y: 262.5 };

      if (pet.state === 'WORKING') {
        pondSplashUntilRef.current = Math.max(pondSplashUntilRef.current, nowMs + 1000);
        spawnParticleBurst(pondPos.x, pondPos.y, 'water', 6);
        soundFx.playWater();
        addFloatingNotice(pondPos.x, pondPos.y - 16, 'Pet trabalhando agora!', '#D97706');
        setLakeActionOpen(false);
        return false;
      }

      if (!preApproved) {
        const remainingMs =
          lakeCooldownEndRef.current > nowMs ? lakeCooldownEndRef.current - nowMs : 0;
        if (remainingMs > 0) {
          const timerText = formatCountdownClock(remainingMs);
          spawnParticleBurst(pondPos.x, pondPos.y, 'water', 6);
          soundFx.playWater();
          pondSplashUntilRef.current = Math.max(pondSplashUntilRef.current, nowMs + 1200);
          pet.bubbleText = `🏊 Lago em descanso! Volte em ${timerText}.`;
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 3.2;
          addFloatingNotice(
            pondPos.x,
            pondPos.y - 18,
            `🏊 Lago em descanso · ${timerText}`,
            '#475569'
          );
          setLakeActionOpen(false);
          return false;
        }

        const endAt = nowMs + LAKE_COOLDOWN_MS;
        setLakeCooldownEndTime(endAt);
        lakeCooldownEndRef.current = endAt;
        try {
          localStorage.setItem(STORAGE_KEYS.LAKE_COOLDOWN_END, String(endAt));
        } catch {
          // Ignore storage quota errors
        }

        setLakeActionOpen(false);
        if (!rollFreeWillAcceptance()) {
          triggerFreeWillRefusal('lake', '🏊 Recusou pular no lago! (Cooldown 6m)');
          return false;
        }
      }

      pondSplashUntilRef.current = nowMs + 3600;
      spawnParticleBurst(pondPos.x, pondPos.y, 'water', 14);
      soundFx.playWater();

      pet.secondsWithoutAttention = 0;
      pet.path = [];
      pet.x = pondPos.x;
      pet.y = pondPos.y;
      pet.vx = 0;
      pet.vy = 0;
      pet.targetFurnitureId = null;
      pet.targetPlotId = null;
      pet.activeComputerActivity = null;
      pet.state = 'SWIMMING_LAKE';
      pet.stateTimer = 3.6;
      pet.bubbleText = '🏊 Que delícia nadar no lago!';
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.6;
      setHudStats((prev) => ({ ...prev, state: pet.state }));
      persistPetSnapshot(pet);
      return true;
    },
    [
      addFloatingNotice,
      persistPetSnapshot,
      rollFreeWillAcceptance,
      spawnParticleBurst,
      triggerFreeWillRefusal,
    ]
  );

  const handleLakeSwim = useCallback(() => {
    const nowMs = Date.now();
    const pet = petRef.current;
    const pondPos = { x: 1142.5, y: 262.5 };

    if (pet.state === 'WORKING') {
      pondSplashUntilRef.current = Math.max(pondSplashUntilRef.current, nowMs + 1000);
      spawnParticleBurst(pondPos.x, pondPos.y, 'water', 6);
      soundFx.playWater();
      addFloatingNotice(pondPos.x, pondPos.y - 16, 'Pet trabalhando agora!', '#D97706');
      setLakeActionOpen(false);
      return;
    }
    if (!canEnqueuePreRoll('lake_swim', undefined, pondPos)) {
      return;
    }

    const remainingMs =
      lakeCooldownEndRef.current > nowMs ? lakeCooldownEndRef.current - nowMs : 0;
    if (remainingMs > 0) {
      const timerText = formatCountdownClock(remainingMs);
      spawnParticleBurst(pondPos.x, pondPos.y, 'water', 6);
      soundFx.playWater();
      pondSplashUntilRef.current = Math.max(pondSplashUntilRef.current, nowMs + 1200);
      pet.bubbleText = `🏊 Lago em descanso! Volte em ${timerText}.`;
      pet.bubbleKind = 'thought';
      pet.bubbleTimer = 3.2;
      addFloatingNotice(
        pondPos.x,
        pondPos.y - 18,
        `🏊 Lago em descanso · ${timerText}`,
        '#475569'
      );
      setLakeActionOpen(false);
      return;
    }

    // Start 10-min cooldown & check Free Will BEFORE walking to the lake
    const endAt = nowMs + LAKE_COOLDOWN_MS;
    setLakeCooldownEndTime(endAt);
    lakeCooldownEndRef.current = endAt;
    try {
      localStorage.setItem(STORAGE_KEYS.LAKE_COOLDOWN_END, String(endAt));
    } catch {
      // Ignore storage quota errors
    }

    setLakeActionOpen(false);
    if (!rollFreeWillAcceptance()) {
      triggerFreeWillRefusal('lake', '🏊 Recusou pular no lago! (Cooldown 6m)');
      return;
    }

    const shore = getPondApproachPoint(pet, houseTierRef.current);
    enqueueActionRef.current({
      kind: 'lake_swim',
      label: 'Nadar no Lago',
      emoji: '🏊',
      targetPoint: shore,
      preApproved: true,
    });
  }, [
    addFloatingNotice,
    canEnqueuePreRoll,
    rollFreeWillAcceptance,
    spawnParticleBurst,
    triggerFreeWillRefusal,
  ]);

  const handleFishingSnapPenalty = useCallback(() => {
    awardSkillXp('pesca', 2);
  }, [awardSkillXp]);

  const handleFishingRecast = useCallback((): FishSpecies | null => {
    const pet = petRef.current;
    if (pet.energy < 20) {
      addFloatingNotice(pet.x, pet.y - 28, '⚡ Energia baixa para pescar (mín. 20%)', '#DC2626');
      return null;
    }
    const fishingEnergyCost = hasHappinessBoost(pet, 'ritmo_corrida_leve') ? 11 : 15;
    pet.energy = Math.max(0, pet.energy - fishingEnergyCost);
    const pescaLevel = getSkillProgress(pet.skills?.pesca ?? 0).level;
    const nextFish = rollCaughtFish(
      pescaLevel,
      hasHappinessBoost(pet, 'sorte_grande_bairro')
    );
    setActiveFishingFish(nextFish);
    setHudStats((prev) => ({ ...prev, energy: pet.energy }));
    persistPetSnapshot(pet);
    return nextFish;
  }, [addFloatingNotice, persistPetSnapshot]);

  const applyFishCatchBaseRewards = useCallback(
    (fish: FishSpecies) => {
      const pet = petRef.current;
      const affGain = applyAffinityGain(pet, 3);
      pet.boredom = 0;
      pet.secondsWithoutAttention = 0;
      if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 10);
      pet.pendingDiaryEntry = true;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.2;
      const isRareDrop = fish.rarity === 'epic' || fish.rarity === 'legendary';
      const xpEarned = isRareDrop ? 37 : 12;
      awardSkillXp('pesca', xpEarned, pet);
      if (activeFishingRodIdRef.current) {
        recordFurnitureUsage(activeFishingRodIdRef.current);
        activeFishingRodIdRef.current = null;
      }
      return affGain;
    },
    [applyAffinityGain, awardSkillXp, recordFurnitureUsage]
  );

  const handleStoreCaughtFish = useCallback(
    (fish: FishSpecies) => {
      const pet = petRef.current;
      const affGain = applyFishCatchBaseRewards(fish);
      const nextInv: FridgeInventory = {
        ...fridgeInventoryRef.current,
        [fish.id]: (fridgeInventoryRef.current[fish.id] || 0) + 2,
      };
      fridgeInventoryRef.current = nextInv;
      setFridgeInventory(nextInv);
      syncFridgeFoodStock(nextInv);
      soundFx.playRefill();
      const fishIcon = fish.rarity === 'legendary' ? '🐉' : '🐟';
      pet.bubbleText = `${fishIcon} Guardamos 2 porções de ${fish.name} na Geladeira!`;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(pet, `Pesquei um ${fish.name} e guardei 2 porções na geladeira!`);
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `+2 ${fishIcon} na Geladeira · +${affGain} Afinidade`,
        '#0284C7'
      );
      setHudStats((prev) => ({
        ...prev,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      setFishingOpen(false);
      setActiveFishingFish(null);
    },
    [addFloatingNotice, applyFishCatchBaseRewards, persistPetSnapshot, syncFridgeFoodStock]
  );

  const handleSellCaughtFish = useCallback(
    (fish: FishSpecies) => {
      const pet = petRef.current;
      const affGain = applyFishCatchBaseRewards(fish);
      const finalSellPrice = hasHappinessBoost(pet, 'sorte_grande_bairro')
        ? Math.round(fish.sellPrice * 1.15)
        : fish.sellPrice;
      setCoins((c) => {
        const next = c + finalSellPrice;
        coinsRef.current = next;
        return next;
      });
      soundFx.playCoin();
      const fishIcon = fish.rarity === 'legendary' ? '🐉' : '🐟';
      pet.bubbleText = `${fishIcon} Vendemos ${fish.name} por +${finalSellPrice} moedas!!`;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(pet, `Pesquei um ${fish.name} e vendi por +${finalSellPrice} moedas!`);
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `+${finalSellPrice}🪙 (${fish.name}) · +${affGain} Afinidade`,
        '#D97706'
      );
      setHudStats((prev) => ({
        ...prev,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      setFishingOpen(false);
      setActiveFishingFish(null);
    },
    [addFloatingNotice, applyFishCatchBaseRewards, persistPetSnapshot]
  );

  const executeBasketballGameOnArrival = useCallback(
    (pos?: { x: number; y: number }, hoopId?: string, preApproved = false): boolean => {
      const hoop = hoopId
        ? furnitureRef.current.find((f) => f.id === hoopId)
        : furnitureRef.current.find((f) => f.type === 'basketball_hoop');
      if (hoop?.isBroken) {
        openRepairModalImmediate(hoop.id, 'choice');
        return false;
      }
      activeBasketballHoopIdRef.current = hoop?.id ?? null;
      return tryOpenLocalMinigame(
        {
          cooldownRef: basketballCooldownEndRef,
          storageKey: STORAGE_KEYS.BASKETBALL_COOLDOWN_END,
          label: '🏀 Basquete',
          freeWillKey: 'basketball',
          refusalBanner: '🏀 Recusou jogar basquete! (Cooldown 6m)',
          preApproved,
          openModal: () => setBasketballOpen(true),
        },
        pos
      );
    },
    [openRepairModalImmediate, tryOpenLocalMinigame]
  );

  const handleOpenBasketballGame = useCallback(
    (pos?: { x: number; y: number }, hoopId?: string) => {
      const hoop = hoopId
        ? furnitureRef.current.find((f) => f.id === hoopId)
        : furnitureRef.current.find((f) => f.type === 'basketball_hoop');
      if (hoop?.isBroken) {
        handleOpenRepairChoice(hoop.id);
        return;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }
      if (hoop && !canEnqueuePreRoll('play_basketball', hoop.id, pos ?? hoop)) {
        return;
      }
      const nowMs = Date.now();
      const remainingMs =
        basketballCooldownEndRef.current > nowMs ? basketballCooldownEndRef.current - nowMs : 0;
      if (remainingMs > 0) {
        showMinigameCooldownNotice('🏀 Basquete', remainingMs, pos);
        return;
      }

      // Activate cooldown & evaluate Free Will BEFORE walking
      const endAt = nowMs + MINIGAME_COOLDOWN_MS;
      basketballCooldownEndRef.current = endAt;
      try {
        localStorage.setItem(STORAGE_KEYS.BASKETBALL_COOLDOWN_END, String(endAt));
      } catch {
        // Ignore storage quota errors
      }
      setSoccerCooldownBanner(null);
      if (!rollFreeWillAcceptance()) {
        triggerFreeWillRefusal('basketball', '🏀 Recusou jogar basquete! (Cooldown 6m)');
        return;
      }

      if (!hoop) {
        executeBasketballGameOnArrival(pos, undefined, true);
        return;
      }
      enqueueActionRef.current({
        kind: 'play_basketball',
        label: 'Jogar Basquete',
        emoji: '🏀',
        targetPoint: getApproachPoint(hoop, houseTierRef.current),
        furnitureId: hoop.id,
        preApproved: true,
      });
    },
    [
      addFloatingNotice,
      canEnqueuePreRoll,
      executeBasketballGameOnArrival,
      handleOpenRepairChoice,
      rollFreeWillAcceptance,
      showMinigameCooldownNotice,
      triggerFreeWillRefusal,
    ]
  );

  const handleBasketballComplete = (result: { baskets: number; totalShots: number }) => {
    const pet = petRef.current;
    const affGain = applyAffinityGain(pet, 3);
    applyTraitGain(pet, 'competitivo', 2);
    incrementPersonalityCounter(pet, 'sportsAndGames', 1);
    const hasHumorBoost = hasHappinessBoost(pet, 'chave_humor_zoeiro');
    const funGain = hasHumorBoost ? 12 : 10;
    pet.health = Math.min(100, pet.health + 5);
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + funGain);
    pet.boredom = 0;
    pet.secondsWithoutAttention = 0;
    if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 8);
    pet.pendingDiaryEntry = true;
    pet.bubbleText = `🏀 Fizemos ${result.baskets} de ${result.totalShots} cestas!`;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 3.8;
    lastSpokenBubbleRef.current = pet.bubbleText;
    pushPetMemory(pet, `Jogamos basquete no quintal (${result.baskets}/${result.totalShots} cestas)!`);
    soundFx.playChatReply();
    addFloatingNotice(
      pet.x,
      pet.y - 32,
      `+5% Saúde · +${funGain}% Diversão${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}`,
      '#EA580C'
    );
    setHudStats((prev) => ({
      ...prev,
      health: pet.health,
      mentalEnergy: pet.mentalEnergy,
      affinity: pet.affinity,
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    setBasketballOpen(false);
    if (activeBasketballHoopIdRef.current) {
      recordFurnitureUsage(activeBasketballHoopIdRef.current);
      activeBasketballHoopIdRef.current = null;
    }
  };

  const activeArcadeIdRef = useRef<string | null>(null);
  const executeFlappyGameOnArrival = useCallback(
    (pos?: { x: number; y: number }, arcadeId?: string, preApproved = false): boolean => {
      const arcade = arcadeId
        ? furnitureRef.current.find((f) => f.id === arcadeId)
        : furnitureRef.current.find((f) => f.type === 'arcade_cabinet');
      if (arcade?.isBroken) {
        addFloatingNotice(arcade.x, arcade.y - 28, 'Fliperama quebrado! Conserte antes.', '#DC2626');
        return false;
      }
      if (houseBillStateRef.current.powerWaterCut) {
        addFloatingNotice(
          petRef.current.x,
          petRef.current.y - 28,
          'Luz cortada! Pague a conta no Correio!',
          '#DC2626'
        );
        return false;
      }
      activeArcadeIdRef.current = arcade?.id ?? null;
      return tryOpenLocalMinigame(
        {
          cooldownRef: arcadeCooldownEndRef,
          storageKey: STORAGE_KEYS.ARCADE_COOLDOWN_END,
          label: '🕹️ Fliperama',
          freeWillKey: 'arcade',
          refusalBanner: '🕹️ Recusou jogar fliperama! (Cooldown 6m)',
          preApproved,
          openModal: () => setFlappyOpen(true),
        },
        pos
      );
    },
    [addFloatingNotice, tryOpenLocalMinigame]
  );

  const handleOpenFlappyGame = useCallback(
    (pos?: { x: number; y: number }, arcadeId?: string) => {
      const arcade = arcadeId
        ? furnitureRef.current.find((f) => f.id === arcadeId)
        : furnitureRef.current.find((f) => f.type === 'arcade_cabinet');
      if (arcade?.isBroken) {
        handleOpenRepairChoice(arcade.id);
        return;
      }
      if (houseBillStateRef.current.powerWaterCut) {
        addFloatingNotice(
          petRef.current.x,
          petRef.current.y - 28,
          'Luz cortada! Pague a conta no Correio!',
          '#DC2626'
        );
        return;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }
      if (arcade && !canEnqueuePreRoll('play_arcade', arcade.id, pos ?? arcade)) {
        return;
      }
      const nowMs = Date.now();
      const remainingMs =
        arcadeCooldownEndRef.current > nowMs ? arcadeCooldownEndRef.current - nowMs : 0;
      if (remainingMs > 0) {
        showMinigameCooldownNotice('🕹️ Fliperama', remainingMs, pos);
        return;
      }

      // Activate cooldown & evaluate Free Will BEFORE walking
      const endAt = nowMs + MINIGAME_COOLDOWN_MS;
      arcadeCooldownEndRef.current = endAt;
      try {
        localStorage.setItem(STORAGE_KEYS.ARCADE_COOLDOWN_END, String(endAt));
      } catch {
        // Ignore storage quota errors
      }
      setSoccerCooldownBanner(null);
      if (!rollFreeWillAcceptance()) {
        triggerFreeWillRefusal('arcade', '🕹️ Recusou jogar fliperama! (Cooldown 6m)');
        return;
      }

      if (!arcade) {
        executeFlappyGameOnArrival(pos, arcadeId, true);
        return;
      }
      enqueueActionRef.current({
        kind: 'play_arcade',
        label: 'Fliperama',
        emoji: '🕹️',
        targetPoint: getApproachPoint(arcade, houseTierRef.current),
        furnitureId: arcade.id,
        preApproved: true,
      });
    },
    [
      addFloatingNotice,
      canEnqueuePreRoll,
      executeFlappyGameOnArrival,
      handleOpenRepairChoice,
      rollFreeWillAcceptance,
      showMinigameCooldownNotice,
      triggerFreeWillRefusal,
    ]
  );

  const handleFlappyComplete = (result: { score: number; coinsEarned: number }) => {
    const pet = petRef.current;
    const affGain = applyAffinityGain(pet, 3);
    applyTraitGain(pet, 'competitivo', 2);
    incrementPersonalityCounter(pet, 'sportsAndGames', 1);
    const funGain = hasHappinessBoost(pet, 'chave_humor_zoeiro') ? 12 : 10;
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + funGain);
    pet.boredom = 0;
    pet.secondsWithoutAttention = 0;
    if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 8);
    if (result.coinsEarned > 0) {
      setCoins((c) => {
        const next = c + result.coinsEarned;
        coinsRef.current = next;
        return next;
      });
      soundFx.playCoin();
    } else {
      soundFx.playChatReply();
    }
    awardSkillXp('criatividade', result.score >= 2 ? 12 : 2, pet);
    pet.pendingDiaryEntry = true;
    pet.bubbleText = `🕹️ Flappy Pet (${result.score} pts)!`;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 3.8;
    lastSpokenBubbleRef.current = pet.bubbleText;
    pushPetMemory(pet, `Jogamos Flappy Pet no fliperama e fizemos ${result.score} pontos!`);
    addFloatingNotice(
      pet.x,
      pet.y - 32,
      `+${funGain}% Diversão${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}${result.coinsEarned > 0 ? ` · +${result.coinsEarned} moedas` : ''}`,
      '#4F46E5'
    );
    setHudStats((prev) => ({
      ...prev,
      mentalEnergy: pet.mentalEnergy,
      affinity: pet.affinity,
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    if (activeArcadeIdRef.current) {
      recordFurnitureUsage(activeArcadeIdRef.current);
      activeArcadeIdRef.current = null;
    }
    completeWish('use_arcade');
    setFlappyOpen(false);
  };

  const handlePlayInstrumentSolo = useCallback(
    (furnitureId: string) => {
      const item = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!item || !isInstrumentFurniture(item.type)) return;
      if (item.isBroken) {
        handleOpenRepairChoice(item.id);
        return;
      }
      const family = getInstrumentFamily(item.type);
      const emoji = family === 'drums' ? '🥁' : family === 'keyboard' ? '🎹' : '🎸';
      enqueueActionRef.current({
        kind: 'play_instrument_solo',
        label: `Tocar ${FURNITURE_CATALOG[item.type].shortName}`,
        emoji,
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
      });
    },
    [handleOpenRepairChoice]
  );

  const executeInstrumentRhythmOnArrival = useCallback(
    (furnitureId: string, pos?: { x: number; y: number }, preApproved = false): boolean => {
      const item = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!item || !isInstrumentFurniture(item.type)) return false;
      if (item.isBroken) {
        openRepairModalImmediate(item.id, 'choice');
        return false;
      }
      const family = getInstrumentFamily(item.type);
      const shortName = FURNITURE_CATALOG[item.type].shortName;
      return tryOpenLocalMinigame(
        {
          cooldownRef: guitarCooldownEndRef,
          storageKey: STORAGE_KEYS.GUITAR_COOLDOWN_END,
          label: `🎶 ${shortName}`,
          freeWillKey: 'guitar',
          cooldownMs: MUSIC_COOLDOWN_MS,
          refusalBanner: `🎶 Recusou tocar ${shortName}! (Cooldown 5m)`,
          preApproved,
          openModal: () =>
            setRhythmSession({
              furnitureId: item.id,
              family,
              instrumentName: shortName,
            }),
        },
        pos ?? { x: item.x, y: item.y }
      );
    },
    [openRepairModalImmediate, tryOpenLocalMinigame]
  );

  const handleOpenInstrumentRhythm = useCallback(
    (furnitureId: string, pos?: { x: number; y: number }) => {
      const item = furnitureRef.current.find((f) => f.id === furnitureId);
      if (!item || !isInstrumentFurniture(item.type)) return;
      if (item.isBroken) {
        handleOpenRepairChoice(item.id);
        return;
      }
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return;
      }
      if (!canEnqueuePreRoll('play_instrument_rhythm', item.id, pos ?? item)) {
        return;
      }
      const shortName = FURNITURE_CATALOG[item.type].shortName;
      const nowMs = Date.now();
      const remainingMs =
        guitarCooldownEndRef.current > nowMs ? guitarCooldownEndRef.current - nowMs : 0;
      if (remainingMs > 0) {
        showMinigameCooldownNotice(`🎶 ${shortName}`, remainingMs, pos ?? { x: item.x, y: item.y });
        return;
      }

      // Activate cooldown & evaluate Free Will BEFORE walking
      const endAt = nowMs + MUSIC_COOLDOWN_MS;
      guitarCooldownEndRef.current = endAt;
      try {
        localStorage.setItem(STORAGE_KEYS.GUITAR_COOLDOWN_END, String(endAt));
      } catch {
        // Ignore storage quota errors
      }
      setSoccerCooldownBanner(null);
      if (!rollFreeWillAcceptance()) {
        triggerFreeWillRefusal('guitar', `🎶 Recusou tocar ${shortName}! (Cooldown 5m)`);
        return;
      }

      const family = getInstrumentFamily(item.type);
      const emoji = family === 'drums' ? '🥁' : family === 'keyboard' ? '🎹' : '🎸';
      enqueueActionRef.current({
        kind: 'play_instrument_rhythm',
        label: `Ritmo ${shortName}`,
        emoji,
        targetPoint: getApproachPoint(item, houseTierRef.current),
        furnitureId: item.id,
        preApproved: true,
      });
    },
    [
      addFloatingNotice,
      canEnqueuePreRoll,
      handleOpenRepairChoice,
      rollFreeWillAcceptance,
      showMinigameCooldownNotice,
      triggerFreeWillRefusal,
    ]
  );

  const handleRhythmComplete = useCallback(
    (result: {
      family: InstrumentFamily;
      hits: number;
      misses: number;
      totalNotes: number;
      score: number;
      maxCombo: number;
    }) => {
      const session = rhythmSession;
      setRhythmSession(null);
      const pet = petRef.current;
      const xpGain = Math.max(18, result.hits * 2);
      const affGain = applyAffinityGain(pet, 3);
      applyTraitGain(pet, 'artistico', 2);
      incrementPersonalityCounter(pet, 'creativeAndDiary', 1);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 16);
      pet.inspiration = Math.min(100, pet.inspiration + 10);
      pet.boredom = 0;
      pet.secondsWithoutAttention = 0;
      if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 10);
      if (session?.furnitureId) {
        recordFurnitureUsage(session.furnitureId);
      }
      awardSkillXp('musica', xpGain, pet);
      const fam = result.family;
      const instXpGain = Math.max(12, Math.round(result.hits * 1.6));
      const prevInstLvl = getInstrumentMasteryLevel(careerProgressRef.current.instrumentMasteryXp[fam] ?? 0);
      const nextInstXp = (careerProgressRef.current.instrumentMasteryXp[fam] ?? 0) + instXpGain;
      const nextInstLvl = getInstrumentMasteryLevel(nextInstXp);
      setCareerProgress((prev) => {
        const next: CareerProgressState = {
          ...prev,
          instrumentMasteryXp: {
            ...prev.instrumentMasteryXp,
            [fam]: (prev.instrumentMasteryXp[fam] ?? 0) + instXpGain,
          },
        };
        careerProgressRef.current = next;
        return next;
      });
      if (nextInstLvl > prevInstLvl) {
        const famLabel = INSTRUMENT_FAMILY_LABELS[fam];
        recordPetMemoryFact({
          category: 'achievement',
          text: `Alcancei Nível ${nextInstLvl} em ${famLabel.name}!`,
          tags: ['musica', fam],
        });
        addFloatingNotice(
          pet.x,
          pet.y - 52,
          `${famLabel.emoji} Domínio Musical Nv.${nextInstLvl}!`,
          '#9333EA'
        );
      }
      pet.pendingDiaryEntry = true;
      pet.bubbleText =
        result.hits >= Math.floor(result.totalNotes * 0.75)
          ? `🎶 Que show incrível no ${session?.instrumentName ?? 'instrumento'}! (${result.hits}/${result.totalNotes})`
          : `🎵 Foi ótimo ensaiar juntos no ${session?.instrumentName ?? 'instrumento'}!`;
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
      pushPetMemory(
        pet,
        `Tocamos juntos no ${session?.instrumentName ?? 'instrumento'} (${result.hits} acertos)!`
      );
      soundFx.playArtworkReady();
      addFloatingNotice(
        pet.x,
        pet.y - 34,
        `+${xpGain} XP Música · +16% Diversão${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}`,
        '#7C3AED'
      );
      setHudStats((prev) => ({
        ...prev,
        mentalEnergy: pet.mentalEnergy,
        inspiration: pet.inspiration,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      completeWish('use_guitar');
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      awardSkillXp,
      completeWish,
      persistPetSnapshot,
      recordFurnitureUsage,
      rhythmSession,
    ]
  );

  const handleRequestReadBook = useCallback(
    (shelfId: string, bookId: string) => {
      const shelf = furnitureRef.current.find(
        (f) => f.id === shelfId && isBookshelfFurniture(f.type)
      );
      if (!shelf) return;
      if (shelf.isBroken) {
        setBookshelfModalId(null);
        handleOpenRepairChoice(shelf.id);
        return;
      }
      if (!canEnqueuePreRoll('open_bookshelf', shelf.id, shelf)) {
        return;
      }
      const book = BOOK_CATALOG.find((b) => b.id === bookId);
      setPendingBookIdForModal(null);
      setBookshelfModalId(null);
      enqueueActionRef.current({
        kind: 'open_bookshelf',
        label: book ? `Ler: ${book.title}` : 'Ler Livro',
        emoji: book?.emoji ?? '📖',
        targetPoint: getApproachPoint(shelf, houseTierRef.current),
        furnitureId: shelf.id,
        bookId,
      });
    },
    [canEnqueuePreRoll, handleOpenRepairChoice]
  );

  const handleCompleteBookChapterQuiz = useCallback(
    (payload: { bookId: string; chapterNumber: number; correct: boolean }) => {
      const book = BOOK_CATALOG.find((b) => b.id === payload.bookId);
      if (!book) return;
      const now = Date.now();
      const prevEntry = bookProgressRef.current[book.id] ?? {
        owned: true,
        chaptersRead: 0,
        nextReadAt: 0,
      };
      const wasCompleted = prevEntry.chaptersRead >= 5 || Boolean(prevEntry.completedAt);
      const nextChaptersRead = Math.max(prevEntry.chaptersRead, payload.chapterNumber);
      const completedNow = nextChaptersRead >= 5;

      const nextMap = {
        ...bookProgressRef.current,
        [book.id]: {
          owned: true,
          chaptersRead: nextChaptersRead,
          nextReadAt: completedNow ? 0 : now + BOOK_CHAPTER_COOLDOWN_MS,
          completedAt: completedNow ? (prevEntry.completedAt ?? now) : prevEntry.completedAt,
        },
      };
      bookProgressRef.current = nextMap;
      setBookProgress(nextMap);

      const pet = petRef.current;
      lastDirectPetContactAtRef.current = now;
      pet.secondsWithoutAttention = 0;
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + BOOK_CHAPTER_FUN);
      applyAffinityGain(pet, 1);
      applyTraitGain(pet, 'nerd', 1);
      if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 6);

      const mindBoostMult = hasHappinessBoost(pet, 'mente_afiada_estante') ? 1.3 : 1;
      const chapterXp = Math.round((BOOK_CHAPTER_XP + (payload.correct ? 6 : 0)) * mindBoostMult);
      const bookBonusXp = Math.round(BOOK_COMPLETE_BONUS_XP * mindBoostMult);
      awardSkillXp(book.skillKey, chapterXp, pet);

      if (completedNow && !wasCompleted) {
        awardSkillXp(book.skillKey, bookBonusXp, pet);
        unlockAchievement('ach_first_book_done');
        soundFx.playPromotion();
        pet.bubbleText = `📚 Concluí os 5 capítulos de "${book.title}"!`;
        pushPetMemory(pet, `Terminei o livro completo "${book.title}" na Estante!`);
        recordPetMemoryFact({
          category: 'achievement',
          text: `Concluí o livro completo "${book.title}" na estante de casa!`,
          tags: ['livro', book.id],
        });
        addFloatingNotice(
          pet.x,
          pet.y - 42,
          `📚 Livro Concluído! +${bookBonusXp} XP Extra`,
          '#059669'
        );
      } else {
        soundFx.playDiscovery();
        pet.bubbleText = payload.correct
          ? `📖 Capítulo ${payload.chapterNumber} de "${book.title}" entendido certinho!`
          : `📖 Li o capítulo ${payload.chapterNumber} de "${book.title}" — aprendi algo novo!`;
        addFloatingNotice(
          pet.x,
          pet.y - 32,
          `+${chapterXp} XP · +${BOOK_CHAPTER_FUN}% Diversão`,
          '#D97706'
        );
      }
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 4.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
      completeWish('read_book');
      setHudStats((prev) => ({
        ...prev,
        mentalEnergy: pet.mentalEnergy,
        affinity: pet.affinity,
        traits: { ...pet.traits },
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      if (bookshelfModalIdRef.current) {
        const shelfBroke = recordFurnitureUsage(bookshelfModalIdRef.current);
        if (shelfBroke) {
          setBookshelfModalId(null);
        }
      }
    },
    [
      addFloatingNotice,
      applyAffinityGain,
      applyTraitGain,
      awardSkillXp,
      completeWish,
      persistPetSnapshot,
      recordFurnitureUsage,
      unlockAchievement,
    ]
  );

  const handlePenaltyComplete = (result: {
    goals: number;
    saves: number;
    maxKicks: number;
  }) => {
    const pet = petRef.current;
    const perfectDefense = result.saves === result.maxKicks && result.goals === 0;

    const nowMs = Date.now();
    const endAt = nowMs + SOCCER_COOLDOWN_MS;
    soccerCooldownEndRef.current = endAt;
    setSoccerCooldownEndTime(endAt);
    try {
      localStorage.setItem(STORAGE_KEYS.SOCCER_COOLDOWN_END, String(endAt));
    } catch {
      // Ignore storage quota errors
    }

    const penaltyFunGain = hasHappinessBoost(pet, 'chave_humor_zoeiro') ? 6 : 0;
    pet.health = Math.min(100, pet.health + 18);
    pet.inspiration = Math.min(100, pet.inspiration + 16);
    if (penaltyFunGain > 0) {
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + penaltyFunGain);
    }
    pet.boredom = 0;
    const affinityGain = applyAffinityGain(pet, 3);
    applyTraitGain(pet, 'competitivo', 2);
    incrementPersonalityCounter(pet, 'sportsAndGames', 1);
    pet.secondsWithoutAttention = 0;
    if (pet.grumpyTimer > 0) {
      pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 12);
    }
    pet.pendingDiaryEntry = true;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.4;

    if (perfectDefense) {
      pet.bubbleText = 'DEFENDI TODOS OS PÊNALTIS!! 🏆';
      const celebrationMsg: ChatMessage = {
        id: `msg-${Date.now()}-gk`,
        sender: 'pet',
        text: `DEFENDI TODOS OS ${result.maxKicks} PÊNALTIS!! 🏆🧤 Nenhuma bola passou por mim hoje! Tô muito orgulhoso, obrigado por jogar comigo!`,
        createdAt: Date.now(),
      };
      appendChatMessageUnique(celebrationMsg);
      soundFx.playArtworkReady();
    } else {
      pet.bubbleText = 'Que partida divertida! Tô cheio de energia!';
      soundFx.playChatReply();
    }

    pushPetMemory(
      pet,
      `Jogamos pênaltis juntos! Foram ${result.goals} gols e ${result.saves} defesas minhas.`
    );
    addFloatingNotice(
      pet.x,
      pet.y - 32,
      `+18 Saúde · +16 Felicidade${affinityGain > 0 ? ` · +${affinityGain >= 1 ? Math.round(affinityGain) : affinityGain.toFixed(1)} Afinidade` : ''}`,
      '#16A34A'
    );
    setPenaltyOpen(false);
    if (activeBallIdRef.current) {
      recordFurnitureUsage(activeBallIdRef.current);
      activeBallIdRef.current = null;
    }
  };

  // --- The Sims-Style Action Queue Engine & Physical Walk-Before-Act ---
  const resolveTargetPointForQueueItem = useCallback((item: QueuedActionItem): Vec2 | null => {
    const tier = houseTierRef.current;
    if (item.kind === 'city_gate') {
      return { x: WORK_GATE.approachX, y: WORK_GATE.approachY };
    }
    if (item.kind === 'open_mailbox') {
      return { x: HOUSE_MAILBOX.approachX, y: HOUSE_MAILBOX.approachY };
    }
    if (item.kind === 'take_out_trash') {
      return getIndoorTrashApproachPoint(furnitureRef.current, tier);
    }
    if (item.kind === 'deposit_outdoor_trash') {
      return { x: OUTDOOR_TRASH.approachX, y: OUTDOOR_TRASH.approachY };
    }
    if (item.kind === 'open_lake' || item.kind === 'lake_swim' || (item.kind === 'lake_fish' && !item.furnitureId)) {
      return getPondApproachPoint(petRef.current, tier);
    }
    if (item.kind === 'clean_mess') {
      const mess = messesRef.current.find((m) => m.id === item.messId);
      return mess ? { x: mess.x, y: mess.y + 18 } : null;
    }
    if (
      item.kind === 'water_plot' ||
      item.kind === 'harvest_plot' ||
      item.kind === 'plant_plot_picker' ||
      item.kind === 'plant_plot_seed'
    ) {
      const plot = gardenPlotsRef.current.find((p) => p.id === item.plotId);
      return plot ? { x: plot.x, y: plot.y + 38 } : null;
    }
    if (item.furnitureId) {
      const furn = furnitureRef.current.find((f) => f.id === item.furnitureId);
      if (!furn) return null;
      if (item.kind === 'watch_tv_channel') {
        return getTvWatchApproachPoint(furn, furnitureRef.current, tier);
      }
      return getApproachPoint(furn, tier);
    }
    return item.targetPoint;
  }, []);

  const isPetBusyForQueueStart = useCallback((pet: PetState): boolean => {
    if (
      pet.state === 'SLEEPING' ||
      pet.state === 'BATHING' ||
      pet.state === 'USING_TOILET' ||
      pet.state === 'EATING' ||
      pet.state === 'PLAYING_MUSIC' ||
      pet.state === 'PLAYING_BALL' ||
      pet.state === 'BROWSING' ||
      pet.state === 'WATCHING_TV' ||
      pet.state === 'INSPIRING' ||
      pet.state === 'PAINTING' ||
      pet.state === 'HARVESTING_GARDEN' ||
      pet.state === 'WASHING_SINK' ||
      pet.state === 'GARDENING' ||
      pet.state === 'FISHING_CAST' ||
      pet.state === 'SWIMMING_LAKE' ||
      pet.state === 'WRITING_DIARY'
    ) {
      return true;
    }
    if (
      pet.state === 'WALKING_TO_OBJECT' &&
      (Boolean(pet.pendingQueuedActionId) ||
        pet.hunger <= 0 ||
        (pet.bathroomUrgency ?? 0) >= 82)
    ) {
      return true;
    }
    return false;
  }, []);

  const advanceActionQueue = useCallback(() => {
    const rest = actionQueueRef.current.slice(1);
    actionQueueRef.current = rest;
    setActionQueue(rest);
    petRef.current.pendingQueuedActionId = null;
    activeSinkActionRef.current = null;
    activeGardenActionRef.current = null;
  }, []);
  advanceActionQueueRef.current = advanceActionQueue;

  const startQueuedItem = useCallback(
    (item: QueuedActionItem) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING' || petCityLocationRef.current !== 'home') return;
      const targetPt = resolveTargetPointForQueueItem(item);
      if (!targetPt) {
        advanceActionQueue();
        return;
      }

      const updatedQueue = actionQueueRef.current.map((q) =>
        q.id === item.id ? { ...q, targetPoint: targetPt, phase: 'walking' as const } : q
      );
      actionQueueRef.current = updatedQueue;
      setActionQueue(updatedQueue);

      pet.sleepMode = undefined;
      pet.sleepEndTime = undefined;
      pet.sleepTargetEnergy = undefined;
      pet.activeComputerActivity = null;
      pet.interactionPauseTimer = 0;
      pet.secondsWithoutAttention = 0;
      returningHomeFromGateRef.current = false;
      pet.targetFurnitureId = item.furnitureId ?? null;
      pet.targetPlotId = item.plotId ?? null;

      const dist = Math.hypot(pet.x - targetPt.x, pet.y - targetPt.y);
      if (dist <= 20) {
        pet.pendingQueuedActionId = null;
        pet.path = [];
        pet.vx = 0;
        pet.vy = 0;
        handleQueuedItemArrivedRef.current(item.id);
        return;
      }

      pet.pendingQueuedActionId = item.id;
      pet.path = findPath(pet, targetPt, houseTierRef.current);
      pet.state = 'WALKING_TO_OBJECT';
      pet.bubbleText = `Indo: ${item.label}...`;
      pet.bubbleKind = 'thought';
      pet.bubbleTimer = 2.6;
      lastSpokenBubbleRef.current = pet.bubbleText;
    },
    [advanceActionQueue, resolveTargetPointForQueueItem]
  );

  const handleQueuedItemArrived = useCallback(
    (actionId: string) => {
      const idx = actionQueueRef.current.findIndex((q) => q.id === actionId);
      if (idx === -1) return;
      const item = actionQueueRef.current[idx];
      const pet = petRef.current;

      const nextQueue = actionQueueRef.current.map((q) =>
        q.id === actionId ? { ...q, phase: 'acting' as const } : q
      );
      actionQueueRef.current = nextQueue;
      setActionQueue(nextQueue);

      pet.pendingQueuedActionId = null;
      pet.interactionPauseTimer = 0;
      pet.secondsWithoutAttention = 0;
      lastDirectPetContactAtRef.current = Date.now();

      switch (item.kind) {
        case 'use_toilet': {
          const furn = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isToiletFurniture(f.type)
          );
          if (!furn) {
            advanceActionQueue();
            return;
          }
          if (furn.isBroken) {
            openRepairModalImmediate(furn.id, 'choice');
            return;
          }
          if (furn.isDirty) {
            setBathroomMenuId(furn.id);
            advanceActionQueue();
            return;
          }
          if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(furn.type)) {
            addFloatingNotice(furn.x, furn.y - 26, 'Água cortada! Pague no Correio!', '#DC2626');
            advanceActionQueue();
            return;
          }
          const now = Date.now();
          const prevSpam = bathroomSpamTrackerRef.current;
          const nextSpamCount = now - prevSpam.lastAt < 45_000 ? prevSpam.count + 1 : 1;
          bathroomSpamTrackerRef.current = { count: nextSpamCount, lastAt: now };
          if (nextSpamCount >= 3) {
            unlockAchievement('ach_banheiro_spam');
          }
          pet.targetFurnitureId = furn.id;
          pet.targetPlotId = null;
          pet.state = 'USING_TOILET';
          pet.stateTimer = 4.2;
          pet.bubbleText = null;
          pet.bubbleTimer = 0;
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'take_bath': {
          const furn = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isBathFixtureFurniture(f.type)
          );
          if (!furn) {
            advanceActionQueue();
            return;
          }
          if (furn.isBroken) {
            openRepairModalImmediate(furn.id, 'choice');
            return;
          }
          if (furn.isDirty) {
            setBathroomMenuId(furn.id);
            advanceActionQueue();
            return;
          }
          if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(furn.type)) {
            addFloatingNotice(furn.x, furn.y - 26, 'Luz/Água cortada! Pague no Correio!', '#DC2626');
            advanceActionQueue();
            return;
          }
          const now = Date.now();
          const prevSpam = bathroomSpamTrackerRef.current;
          const nextSpamCount = now - prevSpam.lastAt < 45_000 ? prevSpam.count + 1 : 1;
          bathroomSpamTrackerRef.current = { count: nextSpamCount, lastAt: now };
          if (nextSpamCount >= 3) {
            unlockAchievement('ach_banheiro_spam');
          }
          dirtySinceAtRef.current = null;
          if (screenApproachRef.current?.reason === 'dirty_bath_fourth_wall') {
            dismissScreenApproach();
          }
          const isTub =
            furn.type === 'ofuro' ||
            furn.type === 'bathtub' ||
            furn.type === 'bathtub_hydro';
          const bathStats = getBathVariationStats(furn.type, item.bathMode);
          soundFx.playBathWater(isTub ? 'tub' : 'shower');
          pet.targetFurnitureId = furn.id;
          pet.targetPlotId = null;
          pet.bathMode = bathStats.mode;
          pet.state = 'BATHING';
          pet.stateTimer = bathStats.durationSec;
          pet.bubbleText =
            furn.type === 'ofuro'
              ? 'Que Spa quentinho e relaxante...'
              : isTub
                ? 'Banho completo na banheira!!'
                : bathStats.mode === 'quick'
                  ? 'Tomando uma ducha rápida!'
                  : 'Tomando um banho relaxante!';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = bathStats.mode === 'quick' ? 2.2 : Math.min(5.2, bathStats.durationSec);
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'sleep_bed': {
          const bed = furnitureRef.current.find(
            (f) =>
              f.id === item.furnitureId &&
              (isBedFurniture(f.type) || f.type === 'sofa' || f.type === 'armchair')
          );
          if (!bed) {
            advanceActionQueue();
            return;
          }
          if (bed.isBroken) {
            openRepairModalImmediate(bed.id, 'choice');
            return;
          }
          const mode = item.sleepMode ?? 'nap';
          const targetEnergy = mode === 'nap' ? Math.min(100, pet.energy + 38) : 100;
          const durationSec =
            mode === 'nap' ? 30 : Math.max(45, ((100 - pet.energy) / 100) * 210);
          pet.targetFurnitureId = bed.id;
          pet.targetPlotId = null;
          pet.sleepMode = mode;
          pet.sleepTargetEnergy = targetEnergy;
          pet.sleepEndTime = Date.now() + durationSec * 1000;
          pet.state = 'SLEEPING';
          pet.stateTimer = durationSec;
          pet.bubbleText = 'Zzz...';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 3.2;
          soundFx.playPlace();
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          persistPetSnapshot(pet);
          return;
        }
        case 'wash_hands': {
          const sink = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && f.type === 'kitchen_sink'
          );
          if (!sink) {
            advanceActionQueue();
            return;
          }
          if (sink.isBroken) {
            openRepairModalImmediate(sink.id, 'choice');
            return;
          }
          activeSinkActionRef.current = 'hands';
          pet.targetFurnitureId = sink.id;
          pet.targetPlotId = null;
          pet.state = 'WASHING_SINK';
          pet.stateTimer = 1.9;
          soundFx.playWater();
          spawnParticleBurst(sink.x, sink.y - 8, 'water', 6);
          pet.bubbleText = '🧼 Lavando as patinhas na pia...';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 2.2;
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'wash_dishes': {
          const sink = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && f.type === 'kitchen_sink'
          );
          if (!sink || dirtyDishesRef.current <= 0) {
            advanceActionQueue();
            return;
          }
          if (sink.isBroken) {
            openRepairModalImmediate(sink.id, 'choice');
            return;
          }
          if (!item.preApproved) {
            const accepted = rollFreeWillAcceptance(true, 'dishes');
            if (!accepted) {
              triggerFreeWillRefusal('dishes', '🍽️ Recusou lavar a louça!');
              advanceActionQueue();
              return;
            }
          }
          activeSinkActionRef.current = 'dishes';
          pet.targetFurnitureId = sink.id;
          pet.targetPlotId = null;
          pet.state = 'WASHING_SINK';
          pet.stateTimer = 2.5;
          soundFx.playWater();
          spawnParticleBurst(sink.x, sink.y - 8, 'water', 8);
          pet.bubbleText = '🍽️ Lavando a louça na pia...';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 2.6;
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'open_fridge': {
          const fridge = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isFridgeFurniture(f.type)
          );
          if (!fridge) {
            advanceActionQueue();
            return;
          }
          if (fridge.isBroken) {
            openRepairModalImmediate(fridge.id, 'choice');
            return;
          }
          openFridgeModalImmediate(fridge.id);
          return;
        }
        case 'serve_food': {
          if (item.furnitureId && item.foodId) {
            executeServeFoodOnArrival(item.foodId, item.furnitureId);
          }
          advanceActionQueue();
          return;
        }
        case 'serve_delivery': {
          if (item.furnitureId && item.deliveryId) {
            executeOrderDeliveryOnArrival(item.deliveryId, item.furnitureId);
          }
          advanceActionQueue();
          return;
        }
        case 'cook_stove': {
          const stove = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isStoveFurniture(f.type)
          );
          if (!stove) {
            advanceActionQueue();
            return;
          }
          if (stove.isBroken) {
            openRepairModalImmediate(stove.id, 'choice');
            return;
          }
          setCookingStoveId(stove.id);
          return;
        }
        case 'cook_stove_recipe': {
          const stove = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isStoveFurniture(f.type)
          );
          const recipe = item.recipeId ? RECIPE_CATALOG[item.recipeId] : null;
          if (!stove || !recipe) {
            advanceActionQueue();
            return;
          }
          if (stove.isBroken) {
            openRepairModalImmediate(stove.id, 'choice');
            return;
          }
          if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(stove.type)) {
            addFloatingNotice(
              stove.x,
              stove.y - 28,
              '⚡ Luz/Gás cortado! Pague a conta no Correio.',
              '#DC2626'
            );
            advanceActionQueue();
            return;
          }
          if (pet.energy < recipe.energyCost) {
            addFloatingNotice(
              pet.x,
              pet.y - 28,
              `⚡ Energia insuficiente (mín. ${recipe.energyCost}%)`,
              '#DC2626'
            );
            advanceActionQueue();
            return;
          }
          if (!hasRecipeIngredients(recipe, pantryRef.current, fridgeInventoryRef.current)) {
            addFloatingNotice(stove.x, stove.y - 26, 'Faltam ingredientes!', '#DC2626');
            advanceActionQueue();
            return;
          }
          const consumed = consumeRecipeIngredients(
            recipe,
            pantryRef.current,
            fridgeInventoryRef.current
          );
          if (!consumed.ok) {
            addFloatingNotice(stove.x, stove.y - 26, 'Faltam ingredientes!', '#DC2626');
            advanceActionQueue();
            return;
          }
          pantryRef.current = consumed.nextPantry;
          setPantry(consumed.nextPantry);
          fridgeInventoryRef.current = consumed.nextFridge;
          setFridgeInventory(consumed.nextFridge);
          syncFridgeFoodStock(consumed.nextFridge);
          pet.secondsWithoutAttention = 0;
          pet.energy = Math.max(0, pet.energy - recipe.energyCost);
          setCookingStoveId(stove.id);
          setActiveCookingSession({ recipeId: recipe.id, stoveId: stove.id });
          setHudStats((prev) => ({ ...prev, energy: pet.energy }));
          persistPetSnapshot(pet);
          return;
        }
        case 'water_plot': {
          const plot = gardenPlotsRef.current.find((p) => p.id === item.plotId);
          if (!plot || !plot.seed || plot.watered || plot.stage >= 3) {
            advanceActionQueue();
            return;
          }
          activeGardenActionRef.current = { mode: 'water' };
          pet.targetPlotId = plot.id;
          pet.targetFurnitureId = null;
          pet.state = 'GARDENING';
          pet.stateTimer = 1.6;
          soundFx.playWater();
          spawnParticleBurst(plot.x, plot.y - 6, 'water', 6);
          pet.bubbleText = '💧 Regando o canteiro...';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 2.0;
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'harvest_plot': {
          const plot = gardenPlotsRef.current.find((p) => p.id === item.plotId);
          if (!plot || !plot.seed || plot.stage < 3) {
            advanceActionQueue();
            return;
          }
          pet.targetPlotId = plot.id;
          pet.targetFurnitureId = null;
          pet.state = 'HARVESTING_GARDEN';
          pet.stateTimer = 1.9;
          pet.bubbleText =
            plot.seed === 'sunflower' ? 'Admirando o girassol...' : 'Colhendo da horta!';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 2.2;
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'plant_plot_picker': {
          const plot = gardenPlotsRef.current.find((p) => p.id === item.plotId);
          if (!plot || plot.seed) {
            advanceActionQueue();
            return;
          }
          if (!hasGardeningKitRef.current) {
            const msg = 'Compre o Kit de Jardinagem na Loja de Móveis & Ferramentas (Cidade)';
            addFloatingNotice(plot.x, plot.y - 26, `🌱 ${msg}`, '#D97706');
            showKitNoticeBanner(`🌱 ${msg}`);
            advanceActionQueue();
            return;
          }
          setSeedPickerPlotId(plot.id);
          return;
        }
        case 'plant_plot_seed': {
          const plot = gardenPlotsRef.current.find((p) => p.id === item.plotId);
          if (!plot || plot.seed || !item.seedType || !hasGardeningKitRef.current) {
            advanceActionQueue();
            return;
          }
          activeGardenActionRef.current = { mode: 'plant_seed', seedType: item.seedType };
          pet.targetPlotId = plot.id;
          pet.targetFurnitureId = null;
          pet.state = 'GARDENING';
          pet.stateTimer = 1.6;
          soundFx.playWater();
          spawnParticleBurst(plot.x, plot.y - 6, 'water', 5);
          pet.bubbleText = '🌱 Plantando na horta...';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 2.0;
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'water_indoor_pot': {
          const pot = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isIndoorPotFurniture(f.type)
          );
          if (!pot) {
            advanceActionQueue();
            return;
          }
          const now = Date.now();
          const cooldownEnd = indoorPotCooldownRef.current[pot.id] ?? 0;
          if (now < cooldownEnd) {
            const secs = Math.max(1, Math.ceil((cooldownEnd - now) / 1000));
            addFloatingNotice(pot.x, pot.y - 24, `💧 Vaso já regado (${secs}s)`, '#0284C7');
            advanceActionQueue();
            return;
          }
          activeGardenActionRef.current = { mode: 'water_pot' };
          pet.targetFurnitureId = pot.id;
          pet.targetPlotId = null;
          pet.state = 'GARDENING';
          pet.stateTimer = 1.4;
          soundFx.playWater();
          spawnParticleBurst(pot.x, pot.y - 6, 'water', 5);
          pet.bubbleText = '🌸 Cuidando da plantinha...';
          pet.bubbleKind = 'thought';
          pet.bubbleTimer = 2.0;
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'pc_research': {
          if (item.furnitureId) {
            void executePcResearchOnArrival(item.furnitureId, Boolean(item.preApproved));
          } else {
            advanceActionQueue();
          }
          return;
        }
        case 'use_mini_lab': {
          if (item.furnitureId) {
            executeMiniLabOnArrival(item.furnitureId);
          } else {
            advanceActionQueue();
          }
          return;
        }
        case 'pc_tech_project': {
          if (item.furnitureId) {
            executePcTechProjectOnArrival(item.furnitureId);
          } else {
            advanceActionQueue();
          }
          return;
        }
        case 'watch_tv': {
          const tv = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isTvFurniture(f.type)
          );
          if (!tv) {
            advanceActionQueue();
            return;
          }
          if (tv.isBroken) {
            openRepairModalImmediate(tv.id, 'choice');
            return;
          }
          if (houseBillStateRef.current.powerWaterCut && isBlockedByUtilityCut(tv.type)) {
            addFloatingNotice(tv.x, tv.y - 28, '⚡ Luz cortada! Pague a conta.', '#DC2626');
            advanceActionQueue();
            return;
          }
          setTvChannelModalId(tv.id);
          return;
        }
        case 'watch_tv_channel': {
          if (
            !item.furnitureId ||
            !item.tvChannel ||
            !executeWatchTvChannelOnArrival(item.furnitureId, item.tvChannel)
          ) {
            advanceActionQueue();
          }
          return;
        }
        case 'play_instrument_solo': {
          const inst = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isInstrumentFurniture(f.type)
          );
          if (!inst) {
            advanceActionQueue();
            return;
          }
          if (inst.isBroken) {
            openRepairModalImmediate(inst.id, 'choice');
            return;
          }
          pet.targetFurnitureId = inst.id;
          pet.targetPlotId = null;
          pet.activeComputerActivity = null;
          pet.state = 'PLAYING_MUSIC';
          pet.stateTimer = 7.4;
          pet.boredom = Math.max(0, pet.boredom - 18);
          pet.bubbleText = '🎵';
          pet.bubbleKind = 'icon';
          pet.bubbleTimer = 7.0;
          soundFx.playPlace();
          addFloatingNotice(
            inst.x,
            inst.y - 26,
            `🎶 Tocando ${FURNITURE_CATALOG[inst.type].shortName} sozinho!`,
            '#7C3AED'
          );
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'play_instrument_rhythm': {
          if (
            !item.furnitureId ||
            !executeInstrumentRhythmOnArrival(
              item.furnitureId,
              item.targetPoint,
              Boolean(item.preApproved)
            )
          ) {
            advanceActionQueue();
          }
          return;
        }
        case 'open_bookshelf': {
          const shelf = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && isBookshelfFurniture(f.type)
          );
          if (!shelf) {
            advanceActionQueue();
            return;
          }
          if (shelf.isBroken) {
            openRepairModalImmediate(shelf.id, 'choice');
            return;
          }
          setPendingBookIdForModal(item.bookId ?? null);
          setBookshelfModalId(shelf.id);
          return;
        }
        case 'open_easel': {
          const easel = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && f.type === 'easel'
          );
          if (!easel) {
            advanceActionQueue();
            return;
          }
          if (easel.isBroken) {
            openRepairModalImmediate(easel.id, 'choice');
            return;
          }
          setEaselModalOpen(true);
          return;
        }
        case 'paint_collab': {
          executeCollabPaintOnArrival(Boolean(item.preApproved));
          return;
        }
        case 'paint_solo': {
          executeSoloPaintOnArrival();
          return;
        }
        case 'open_diary': {
          const diary = furnitureRef.current.find(
            (f) => f.id === item.furnitureId && f.type === 'diary'
          );
          if (!diary) {
            advanceActionQueue();
            return;
          }
          const pet = petRef.current;
          if (isPetAwayFromHomeForDiary()) {
            setDiarySneakInfo(null);
            setDiaryModal({ open: true, furnitureId: diary.id, phase: 'locked_working' });
          } else if (
            pet.state === 'SLEEPING' ||
            !isPointInsideHouse(pet.x, pet.y, houseTierRef.current)
          ) {
            startDiarySneakSession(diary.id);
          } else {
            setDiarySneakInfo(null);
            setDiaryModal({ open: true, furnitureId: diary.id, phase: 'choice' });
          }
          return;
        }
        case 'play_ball_penalty': {
          if (
            !executePenaltyGameOnArrival(
              item.targetPoint,
              item.furnitureId,
              Boolean(item.preApproved)
            )
          ) {
            advanceActionQueue();
          }
          return;
        }
        case 'play_basketball': {
          if (
            !executeBasketballGameOnArrival(
              item.targetPoint,
              item.furnitureId,
              Boolean(item.preApproved)
            )
          ) {
            advanceActionQueue();
          }
          return;
        }
        case 'play_arcade': {
          if (
            !executeFlappyGameOnArrival(
              item.targetPoint,
              item.furnitureId,
              Boolean(item.preApproved)
            )
          ) {
            advanceActionQueue();
          }
          return;
        }
        case 'open_lake': {
          setLakeActionOpen(true);
          return;
        }
        case 'lake_fish': {
          if (!startLakeFishing(item.targetPoint, item.furnitureId, Boolean(item.preApproved))) {
            advanceActionQueue();
          }
          return;
        }
        case 'lake_swim': {
          if (!startLakeSwimAnimation(Boolean(item.preApproved))) {
            advanceActionQueue();
          }
          return;
        }
        case 'repair_furniture': {
          const furn = furnitureRef.current.find((f) => f.id === item.furnitureId);
          if (!furn || !furn.isBroken) {
            advanceActionQueue();
            return;
          }
          if (item.repairMode === 'minigame') {
            if (!triggerSelfRepairRoll(furn.id)) {
              advanceActionQueue();
            }
          } else {
            openRepairModalImmediate(furn.id, 'choice');
          }
          return;
        }
        case 'clean_furniture': {
          const furn = furnitureRef.current.find((f) => f.id === item.furnitureId);
          if (!furn || !furn.isDirty) {
            advanceActionQueue();
            return;
          }
          setCleaningFurnitureId(furn.id);
          return;
        }
        case 'clean_mess': {
          const mess = messesRef.current.find((m) => m.id === item.messId);
          if (!mess) {
            advanceActionQueue();
            return;
          }
          setCleaningMessSnapshot(mess);
          setCleaningMessId(mess.id);
          return;
        }
        case 'city_gate': {
          gateSwingUntilRef.current = Date.now() + 1400;
          soundFx.playPlace();
          openCityScene();
          return;
        }
        case 'open_mailbox': {
          soundFx.playPlace();
          setMailboxOpen(true);
          return;
        }
        case 'open_phone_hub': {
          soundFx.playPlace();
          setPhoneHubOpen(true);
          return;
        }
        case 'take_out_trash': {
          if (!trashCycleRef.current.indoorFull) {
            advanceActionQueue();
            return;
          }
          pet.carryingTrashBag = true;
          soundFx.playPlace();
          pet.bubbleText = '🗑️ Peguei o saco de lixo! Levando para a lixeira da frente...';
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 3.2;
          lastSpokenBubbleRef.current = pet.bubbleText;

          const outPt = { x: OUTDOOR_TRASH.approachX, y: OUTDOOR_TRASH.approachY };
          const convertedQueue = actionQueueRef.current.map((q) =>
            q.id === actionId
              ? {
                  ...q,
                  kind: 'deposit_outdoor_trash' as const,
                  label: 'Depositar Lixo na Lixeira Externa',
                  emoji: '🛍️',
                  targetPoint: outPt,
                  phase: 'walking' as const,
                }
              : q
          );
          actionQueueRef.current = convertedQueue;
          setActionQueue(convertedQueue);
          pet.pendingQueuedActionId = actionId;
          pet.path = findPath(pet, outPt, houseTierRef.current);
          pet.state = 'WALKING_TO_OBJECT';
          setHudStats((prev) => ({ ...prev, state: pet.state }));
          return;
        }
        case 'deposit_outdoor_trash': {
          pet.carryingTrashBag = false;
          soundFx.playPlace();
          spawnParticleBurst(OUTDOOR_TRASH.x, OUTDOOR_TRASH.y - 8, 'star', 8);

          const pestChance = hasHappinessBoost(pet, 'radar_pragas_bagunca') ? 0.12 : 0.25;
          if (Math.random() < pestChance) {
            const pestKind: TrashPestKind = Math.random() < 0.5 ? 'cockroaches' : 'rats';
            soundFx.playStartle();
            pet.bubbleText =
              pestKind === 'rats'
                ? '😱 Ratos perto da lixeira! Me ajuda a espantar!'
                : '😱 Baratas na lixeira! Vamos espantar!';
            pet.bubbleKind = 'speech';
            pet.bubbleTimer = 4.0;
            lastSpokenBubbleRef.current = pet.bubbleText;
            setTrashPestKind(pestKind);
            return;
          }

          completeTrashDisposalRef.current(false);
          advanceActionQueue();
          return;
        }
      }
    },
    [
      addFloatingNotice,
      advanceActionQueue,
      dismissScreenApproach,
      executeBasketballGameOnArrival,
      executeCollabPaintOnArrival,
      executeFlappyGameOnArrival,
      executeInstrumentRhythmOnArrival,
      executeMiniLabOnArrival,
      executeOrderDeliveryOnArrival,
      executePcResearchOnArrival,
      executePcTechProjectOnArrival,
      executePenaltyGameOnArrival,
      executeServeFoodOnArrival,
      executeSoloPaintOnArrival,
      executeWatchTvChannelOnArrival,
      openFridgeModalImmediate,
      openRepairModalImmediate,
      persistPetSnapshot,
      rollFreeWillAcceptance,
      showKitNoticeBanner,
      spawnParticleBurst,
      startLakeFishing,
      startLakeSwimAnimation,
      syncFridgeFoodStock,
      triggerFreeWillRefusal,
      triggerSelfRepairRoll,
      unlockAchievement,
    ]
  );
  handleQueuedItemArrivedRef.current = handleQueuedItemArrived;

  finishSinkActionRef.current = (sinkId) => {
    const mode = activeSinkActionRef.current;
    activeSinkActionRef.current = null;
    const pet = petRef.current;
    const item = sinkId ? furnitureRef.current.find((f) => f.id === sinkId) : null;
    if (mode === 'hands') {
      pet.hygiene = Math.min(100, (pet.hygiene ?? 100) + 10);
      soundFx.playWater();
      if (item) spawnParticleBurst(item.x, item.y - 8, 'water', 8);
      spawnParticleBurst(pet.x, pet.y - 12, 'water', 6);
      pet.bubbleText = '🧼 Mãos bem limpinhas! Que frescor!';
      pet.bubbleKind = 'speech';
      pet.bubbleTimer = 3.2;
      lastSpokenBubbleRef.current = pet.bubbleText;
      addFloatingNotice(item?.x ?? pet.x, (item?.y ?? pet.y) - 26, '+10% Higiene', '#0284C7');
      if (sinkId) recordFurnitureUsage(sinkId);
      setHudStats((prev) => ({
        ...prev,
        state: pet.state,
        hygiene: pet.hygiene,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    } else if (mode === 'dishes') {
      // 100% chance to open the interactive dishwashing minigame when washing dishes
      dishwashingMinigameRewardedRef.current = false;
      pendingSinkIdRef.current = sinkId ?? null;
      setDishwashingOpen(true);
      return;
    }
    advanceActionQueue();
  };

  const handleCompleteDishwashingMinigame = useCallback(() => {
    if (dishwashingMinigameRewardedRef.current) {
      setDishwashingOpen(false);
      return;
    }
    dishwashingMinigameRewardedRef.current = true;
    const pet = petRef.current;
    const sinkId = pendingSinkIdRef.current;
    pendingSinkIdRef.current = null;
    const item = sinkId ? furnitureRef.current.find((f) => f.id === sinkId) : null;
    clearDirtyDishesImmediately();
    dishwashingMinigameCooldownEndRef.current = Date.now() + 6 * 60 * 1000;
    pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 6);
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 4);
    soundFx.playWater();
    if (item) spawnParticleBurst(item.x, item.y - 8, 'water', 12);
    pet.bubbleText = '✨ Louça brilhando como nova! (+4% Diversão)';
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.4;
    lastSpokenBubbleRef.current = pet.bubbleText;
    pushPetMemory(pet, 'Lavei a louça no capricho na pia da cozinha!');
    addFloatingNotice(
      item?.x ?? pet.x,
      (item?.y ?? pet.y) - 28,
      '🍽️ Louça brilhando! +4% Diversão · -6% Higiene',
      '#059669'
    );
    if (sinkId) recordFurnitureUsage(sinkId);
    incrementPersonalityCounter(pet, 'cleaningAndRepairs', 1);
    const dishAffGain = applyAffinityGain(pet, 1.5);
    completeWish('wash_dishes');
    setHudStats((prev) => ({
      ...prev,
      state: pet.state,
      hygiene: pet.hygiene,
      mentalEnergy: pet.mentalEnergy,
      affinity: pet.affinity,
      mood: describePetMood(pet),
    }));
    if (dishAffGain > 0) {
      addFloatingNotice(pet.x, pet.y - 44, `+${dishAffGain.toFixed(1)} Afinidade`, '#EC4899');
    }
    persistPetSnapshot(pet);
    setDishwashingOpen(false);
    advanceActionQueue();
  }, [
    addFloatingNotice,
    advanceActionQueue,
    clearDirtyDishesImmediately,
    completeWish,
    persistPetSnapshot,
    recordFurnitureUsage,
    spawnParticleBurst,
  ]);

  const handleCompletePlantCareMinigame = useCallback(() => {
    const pet = petRef.current;
    const targetLabel = plantCareTargetLabelRef.current ?? 'Planta';
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 10);
    pet.inspiration = Math.min(100, pet.inspiration + 6);
    const affGain = applyAffinityGain(pet, 1);
    awardSkillXp('jardinagem', 16, pet);
    soundFx.playWater();
    spawnParticleBurst(pet.x, pet.y - 10, 'star', 8);
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);
    pet.bubbleText = `🌿 Cuidei direitinho de ${targetLabel}! (+16 XP Jardinagem)`;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.2;
    lastSpokenBubbleRef.current = pet.bubbleText;
    pushPetMemory(pet, `Tirei pragas e hidratei ${targetLabel} no ponto ideal!`);
    addFloatingNotice(
      pet.x,
      pet.y - 34,
      `🌿 Cuidado Perfeito! +16 XP Jardinagem · +10% Diversão${affGain > 0 ? ` · +${affGain >= 1 ? Math.round(affGain) : affGain.toFixed(1)} Afinidade` : ''}`,
      '#059669'
    );
    if (dailyWishesRef.current.some((w) => w.kind === 'water_plant')) {
      completeWish('water_plant');
    } else {
      completeWish('garden_care');
    }
    setHudStats((prev) => ({
      ...prev,
      mentalEnergy: pet.mentalEnergy,
      inspiration: pet.inspiration,
      affinity: pet.affinity,
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    setPlantCareTargetLabel(null);
    advanceActionQueue();
  }, [
    addFloatingNotice,
    advanceActionQueue,
    applyAffinityGain,
    awardSkillXp,
    completeWish,
    persistPetSnapshot,
    spawnParticleBurst,
  ]);

  finishGardeningActionRef.current = (plotId, potId) => {
    const action = activeGardenActionRef.current;
    activeGardenActionRef.current = null;
    const pet = petRef.current;
    if (action?.mode === 'water' && plotId) {
      const plot = gardenPlotsRef.current.find((p) => p.id === plotId);
      if (plot && plot.seed && !plot.watered && plot.stage < 3) {
        pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 5);
        const remainingMs =
          Math.max(0.05, 1 - plot.growthProgress) * SEED_CATALOG[plot.seed].growthSeconds * 1000;
        const growthEndTime = Date.now() + remainingMs;
        const updated = gardenPlotsRef.current.map((p) =>
          p.id === plot.id ? { ...p, watered: true, growthEndTime } : p
        );
        gardenPlotsRef.current = updated;
        setGardenPlots(updated);
        spawnParticleBurst(plot.x, plot.y - 6, 'water', 6);
        soundFx.playWater();
        addFloatingNotice(plot.x, plot.y - 24, 'Regado! (-5% Higiene)', '#0284C7');
        awardSkillXp('jardinagem', 10, plot);
        applyAffinityGain(pet, 1);
        if (dailyWishesRef.current.some((w) => w.kind === 'water_plant')) {
          completeWish('water_plant');
        } else {
          completeWish('garden_care');
        }
        setHudStats((prev) => ({
          ...prev,
          state: pet.state,
          hygiene: pet.hygiene,
          affinity: pet.affinity,
          mood: describePetMood(pet),
        }));
        // 10% chance to open special plant-care minigame on watering
        if (Math.random() < 0.1) {
          setPlantCareTargetLabel(SEED_CATALOG[plot.seed].name);
          return;
        }
      }
    } else if (action?.mode === 'plant_seed' && plotId && action.seedType) {
      executePlantSeedOnPlot(plotId, action.seedType);
    } else if (action?.mode === 'water_pot' && potId) {
      const pot = furnitureRef.current.find(
        (f) => f.id === potId && isIndoorPotFurniture(f.type)
      );
      if (pot) {
        const now = Date.now();
        indoorPotCooldownRef.current[pot.id] = now + 45_000;
        setIndoorPotTick((t) => t + 1);
        spawnParticleBurst(pot.x, pot.y - 6, 'water', 7);
        spawnHeartBurst(pot.x, pot.y - 16, 2);
        soundFx.playWater();
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 6);
        pet.boredom = Math.max(0, (pet.boredom ?? 0) - 12);
        pet.inspiration = Math.min(100, pet.inspiration + 3);
        applyAffinityGain(pet, 1);
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.0);
        pet.bubbleText = '🌸 A plantinha da sala ficou linda e o ambiente mais fresco!';
        pet.bubbleKind = 'speech';
        pet.bubbleTimer = 3.6;
        lastSpokenBubbleRef.current = pet.bubbleText;
        triggerHudBubble(pet.bubbleText, 'speech');
        addFloatingNotice(pot.x, pot.y - 26, '🌸 Vaso cuidado! +6% Diversão · Conforto', '#059669');
        completeWish('water_plant');
        setHudStats((prev) => ({
          ...prev,
          state: pet.state,
          mentalEnergy: pet.mentalEnergy,
          inspiration: pet.inspiration,
          affinity: pet.affinity,
          mood: describePetMood(pet),
        }));
        persistPetSnapshot(pet);
        // 10% chance to open special plant-care minigame when watering indoor pot
        if (Math.random() < 0.1) {
          setPlantCareTargetLabel(FURNITURE_CATALOG[pot.type].shortName);
          return;
        }
      }
    }
    advanceActionQueue();
  };

  const enqueueAction = useCallback(
    (spec: Omit<QueuedActionItem, 'id' | 'phase' | 'createdAt'>): boolean => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        addFloatingNotice(pet.x, pet.y - 28, 'Pet trabalhando agora!', '#D97706');
        return false;
      }
      if (petCityLocationRef.current !== 'home') {
        if (spec.kind === 'city_gate') {
          openCityScene();
          return true;
        }
        addFloatingNotice(pet.x, pet.y - 28, 'Chame o pet da cidade primeiro!', '#D97706');
        return false;
      }

      const duplicate = actionQueueRef.current.some(
        (q) =>
          q.kind === spec.kind &&
          q.furnitureId === spec.furnitureId &&
          q.plotId === spec.plotId &&
          q.messId === spec.messId &&
          q.seedType === spec.seedType &&
          q.foodId === spec.foodId &&
          q.deliveryId === spec.deliveryId &&
          q.recipeId === spec.recipeId &&
          q.tvChannel === spec.tvChannel &&
          q.bookId === spec.bookId
      );
      if (duplicate) {
        addFloatingNotice(spec.targetPoint.x, spec.targetPoint.y - 26, 'Já está na fila!', '#0284C7');
        return false;
      }

      const newItem: QueuedActionItem = {
        ...spec,
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        phase: 'walking',
        createdAt: Date.now(),
      };
      const nextQueue = [...actionQueueRef.current, newItem];
      actionQueueRef.current = nextQueue;
      setActionQueue(nextQueue);
      setSelectedFurnitureId(null);
      setPetRadialMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
      soundFx.playPlace();

      if (nextQueue.length === 1 && !isPetBusyForQueueStart(pet)) {
        startQueuedItem(newItem);
      } else {
        addFloatingNotice(
          spec.targetPoint.x,
          spec.targetPoint.y - 26,
          `⏳ Na fila (${nextQueue.length}): ${spec.emoji} ${spec.label}`,
          '#059669'
        );
      }
      return true;
    },
    [addFloatingNotice, isPetBusyForQueueStart, startQueuedItem]
  );
  enqueueActionRef.current = enqueueAction;

  const handleCancelQueuedAction = useCallback(
    (id: string) => {
      const pet = petRef.current;
      if (id === '__autonomous__') {
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.targetPlotId = null;
        pet.pendingQueuedActionId = null;
        pet.path = [];
        pet.vx = 0;
        pet.vy = 0;
        pet.sleepMode = undefined;
        pet.sleepEndTime = undefined;
        pet.sleepTargetEnergy = undefined;
        pet.activeComputerActivity = null;
        pet.stateTimer = 0.8;
        soundFx.playPlace();
        addFloatingNotice(pet.x, pet.y - 28, '❌ Ação atual cancelada', '#6C6054');
        setHudStats((prev) => ({ ...prev, state: pet.state }));
        if (actionQueueRef.current.length > 0) {
          startQueuedItem(actionQueueRef.current[0]);
        }
        return;
      }

      const idx = actionQueueRef.current.findIndex((q) => q.id === id);
      if (idx === -1) return;
      const targetItem = actionQueueRef.current[idx];
      const nextQueue = actionQueueRef.current.filter((q) => q.id !== id);
      actionQueueRef.current = nextQueue;
      setActionQueue(nextQueue);
      soundFx.playPlace();

      if (idx === 0) {
        pet.pendingQueuedActionId = null;
        pet.carryingTrashBag = false;
        activeSinkActionRef.current = null;
        activeGardenActionRef.current = null;
        pet.path = [];
        pet.vx = 0;
        pet.vy = 0;
        pet.targetFurnitureId = null;
        pet.targetPlotId = null;
        pet.sleepMode = undefined;
        pet.sleepEndTime = undefined;
        pet.sleepTargetEnergy = undefined;
        pet.activeComputerActivity = null;
        if (pet.state !== 'WORKING') {
          pet.state = 'WANDERING';
          pet.stateTimer = 0.8;
        }
        setHudStats((prev) => ({ ...prev, state: pet.state }));
        if (nextQueue.length > 0 && !isPetBusyForQueueStart(pet)) {
          startQueuedItem(nextQueue[0]);
        }
      }

      addFloatingNotice(
        pet.x,
        pet.y - 28,
        `❌ Removido: ${targetItem.emoji} ${targetItem.label}`,
        '#6C6054'
      );
    },
    [addFloatingNotice, isPetBusyForQueueStart, startQueuedItem]
  );

  // Sync queue lifecycle: advance when acting modal/state finishes, or start next queued action when autonomous task finishes
  useEffect(() => {
    if (actionQueue.length === 0) return;
    const current = actionQueue[0];
    const pet = petRef.current;

    if (current.phase === 'walking') {
      const alreadyWalkingThis =
        pet.state === 'WALKING_TO_OBJECT' && pet.pendingQueuedActionId === current.id;
      if (!alreadyWalkingThis && !isPetBusyForQueueStart(pet)) {
        startQueuedItem(current);
      }
      return;
    }

    const isStillActing = (() => {
      switch (current.kind) {
        case 'use_toilet':
          return (
            pet.state === 'USING_TOILET' ||
            (repairModal.open && repairModal.furnitureId === current.furnitureId)
          );
        case 'take_bath':
          return (
            pet.state === 'BATHING' ||
            (repairModal.open && repairModal.furnitureId === current.furnitureId)
          );
        case 'sleep_bed':
          return pet.state === 'SLEEPING';
        case 'wash_hands':
          return pet.state === 'WASHING_SINK';
        case 'wash_dishes':
          return pet.state === 'WASHING_SINK' || dishwashingOpen;
        case 'water_plot':
        case 'water_indoor_pot':
          return pet.state === 'GARDENING' || Boolean(plantCareTargetLabel);
        case 'plant_plot_seed':
          return pet.state === 'GARDENING';
        case 'harvest_plot':
          return pet.state === 'HARVESTING_GARDEN';
        case 'open_fridge':
          return (
            Boolean(fridgeModalId) ||
            (repairModal.open && repairModal.furnitureId === current.furnitureId)
          );
        case 'cook_stove':
        case 'cook_stove_recipe':
          return (
            Boolean(cookingStoveId) ||
            Boolean(activeCookingSession) ||
            (repairModal.open && repairModal.furnitureId === current.furnitureId)
          );
        case 'serve_delivery':
          return false;
        case 'plant_plot_picker':
          return Boolean(seedPickerPlotId);
        case 'pc_research':
          return pet.state === 'BROWSING' || discoveryInFlightRef.current;
        case 'watch_tv':
          return (
            Boolean(tvChannelModalId) ||
            (repairModal.open && repairModal.furnitureId === current.furnitureId)
          );
        case 'watch_tv_channel':
          return pet.state === 'WATCHING_TV';
        case 'play_instrument_solo':
          return pet.state === 'PLAYING_MUSIC';
        case 'play_instrument_rhythm':
          return Boolean(rhythmSession);
        case 'open_bookshelf':
          return Boolean(bookshelfModalId);
        case 'open_easel':
          return (
            easelModalOpen ||
            collabOpen ||
            pet.state === 'INSPIRING' ||
            pet.state === 'PAINTING' ||
            paintInFlightRef.current
          );
        case 'paint_collab':
          return collabOpen;
        case 'paint_solo':
          return (
            pet.state === 'INSPIRING' ||
            pet.state === 'PAINTING' ||
            paintInFlightRef.current
          );
        case 'open_diary':
          return diaryModal.open || diaryLockpickOpen;
        case 'play_ball_penalty':
          return penaltyOpen;
        case 'play_basketball':
          return basketballOpen;
        case 'play_arcade':
          return (
            flappyOpen ||
            (repairModal.open && repairModal.furnitureId === current.furnitureId)
          );
        case 'open_lake':
          return (
            lakeActionOpen ||
            fishingOpen ||
            pet.state === 'FISHING_CAST' ||
            pet.state === 'SWIMMING_LAKE'
          );
        case 'lake_fish':
          return fishingOpen || pet.state === 'FISHING_CAST';
        case 'lake_swim':
          return pet.state === 'SWIMMING_LAKE';
        case 'repair_furniture':
          return repairModal.open;
        case 'clean_furniture':
          return Boolean(cleaningFurnitureId);
        case 'clean_mess':
          return Boolean(cleaningMessId);
        case 'city_gate':
          return (
            activeScene === 'city' ||
            petCityLocation !== 'home' ||
            shopOpen ||
            workGateOpen ||
            quickGigOpen
          );
        case 'open_mailbox':
          return mailboxOpen;
        case 'open_phone_hub':
          return phoneHubOpen;
        case 'take_out_trash':
          return Boolean(pet.carryingTrashBag);
        case 'deposit_outdoor_trash':
          return Boolean(trashPestKind);
        default:
          return false;
      }
    })();

    if (!isStillActing) {
      advanceActionQueue();
    }
  }, [
    actionQueue,
    activeCookingSession,
    activeScene,
    advanceActionQueue,
    basketballOpen,
    bookshelfModalId,
    cleaningFurnitureId,
    cleaningMessId,
    collabOpen,
    cookingStoveId,
    diaryLockpickOpen,
    diaryModal.open,
    dishwashingOpen,
    easelModalOpen,
    fishingOpen,
    flappyOpen,
    fridgeModalId,
    hudStats.state,
    isPetBusyForQueueStart,
    lakeActionOpen,
    mailboxOpen,
    penaltyOpen,
    petCityLocation,
    phoneHubOpen,
    plantCareTargetLabel,
    quickGigOpen,
    repairModal.furnitureId,
    repairModal.open,
    rhythmSession,
    seedPickerPlotId,
    shopOpen,
    startQueuedItem,
    trashPestKind,
    tvChannelModalId,
    workGateOpen,
  ]);

  const topHudQueueItems: TopHudQueueItem[] = (() => {
    const pet = petRef.current;
    const autonomousDescriptor = ((): TopHudQueueItem | null => {
      if (hudStats.state === 'SLEEPING') {
        return {
          id: '__autonomous__',
          label: pet.sleepMode === 'deep' ? 'Dormindo' : 'Cochilando',
          emoji: '💤',
          phase: 'acting',
          isAutonomous: true,
        };
      }
      if (hudStats.state === 'BATHING') {
        return { id: '__autonomous__', label: 'Tomando Banho', emoji: '🛁', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'USING_TOILET') {
        return { id: '__autonomous__', label: 'No Banheiro', emoji: '🚽', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'PLAYING_MUSIC') {
        return { id: '__autonomous__', label: 'Tocando Música', emoji: '🎵', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'PLAYING_BALL') {
        return { id: '__autonomous__', label: 'Brincando', emoji: '⚽', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'BROWSING') {
        return { id: '__autonomous__', label: 'No Computador', emoji: '💻', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'WATCHING_TV') {
        return { id: '__autonomous__', label: 'Assistindo TV', emoji: '📺', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'INSPIRING' || hudStats.state === 'PAINTING') {
        return { id: '__autonomous__', label: 'Pintando', emoji: '🎨', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'WRITING_DIARY') {
        return { id: '__autonomous__', label: 'Escrevendo Diário', emoji: '📔', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'HARVESTING_GARDEN') {
        return { id: '__autonomous__', label: 'Colhendo Horta', emoji: '🧺', phase: 'acting', isAutonomous: true };
      }
      if (hudStats.state === 'EATING') {
        return { id: '__autonomous__', label: 'Comendo', emoji: '🍽️', phase: 'acting', isAutonomous: true };
      }
      return null;
    })();

    const mappedQueue: TopHudQueueItem[] = actionQueue.map((q) => ({
      id: q.id,
      label: q.label,
      emoji: q.emoji,
      phase: q.phase,
    }));

    if (mappedQueue.length === 0) {
      return autonomousDescriptor ? [autonomousDescriptor] : [];
    }
    if (
      autonomousDescriptor &&
      actionQueue[0].phase === 'walking' &&
      pet.pendingQueuedActionId !== actionQueue[0].id
    ) {
      return [autonomousDescriptor, ...mappedQueue];
    }
    return mappedQueue;
  })();

  const handleConfirmCompanion = (payload: CompanionConfirmPayload) => {
    setAdultMode(payload.adultMode);
    adultModeRef.current = payload.adultMode;
    setAiOfflineMode(payload.aiOfflineMode);
    aiOfflineModeRef.current = payload.aiOfflineMode;
    setAiOfflineModeState(payload.aiOfflineMode);
    const emptyFurnitureInv: OwnedFurnitureInventory = {};
    ownedFurnitureInventoryRef.current = emptyFurnitureInv;
    setOwnedFurnitureInventory(emptyFurnitureInv);
    floorVouchersRef.current = [];
    setFloorVouchers([]);
    const initialBooks = createInitialBookProgress();
    bookProgressRef.current = initialBooks;
    setBookProgress(initialBooks);
    achievementsRef.current = {};
    setAchievements({});
    hasUnreadDiaryRef.current = false;
    setHasUnreadDiary(false);

    const freshPet = createDefaultPet({
      name: payload.name,
      gender: payload.gender,
      playerName: payload.playerName,
      playerGender: payload.playerGender,
      age: payload.age,
      initialTemperament: payload.initialTemperament,
      creatorTraits: payload.creatorTraits,
      petArchetype: payload.petArchetype,
      petTypeLabel: payload.petTypeLabel,
      appearance: payload.appearance,
      traits: payload.traits,
      bubbleText: payload.tagline,
    });
    petRef.current = freshPet;
    const starterInv: FridgeInventory = { ...DEFAULT_FRIDGE_INVENTORY };
    const totalStarterFood = getTotalFridgeItems(starterInv);
    const starterFurniture = DEFAULT_FURNITURE.map((item) => {
      const maxDur = getFurnitureDurabilityProfile(item.type).maxDurability;
      return {
        ...item,
        foodStock: isFridgeFurniture(item.type) ? totalStarterFood : item.foodStock,
        maxFoodStock: isFridgeFurniture(item.type) ? Math.max(8, totalStarterFood) : item.maxFoodStock,
        durability: maxDur,
        maxDurability: maxDur,
        wearCount: 0,
        damage: 0,
        isBroken: false,
      };
    });
    const starterGarden = syncGardenPlotsForHouseTier(0);
    const freshBillState = createInitialHouseBillState();
    const freshMailboxState = createInitialMailboxState(payload.name);
    const freshCityResidents = generateCityResidentsState(Date.now(), {
      name: payload.name,
      catalogId: payload.appearance.catalogId,
      species: payload.appearance.species,
      primaryColor: payload.appearance.primaryColor,
      secondaryColor: payload.appearance.secondaryColor,
    });
    const freshAttendants = buildCafeteriaAttendantsFromResidents(
      freshCityResidents.residents
    );
    recentCompletedWishKindsRef.current = [];
    wishCycleRefillAtRef.current = 0;
    const freshWishes = generateDailyWishes(
      freshPet,
      buildWishContext(starterFurniture, 0, false, starterGarden, {}, false),
      [],
      Date.now(),
      3
    );

    const starterPantry: PantryInventory = { ...DEFAULT_PANTRY_INVENTORY };
    const starterKnownRecipes: RecipeId[] = [...DEFAULT_KNOWN_RECIPES];
    furnitureRef.current = starterFurniture;
    gardenPlotsRef.current = starterGarden;
    coinsRef.current = 100;
    fridgeInventoryRef.current = starterInv;
    pantryRef.current = starterPantry;
    knownRecipesRef.current = starterKnownRecipes;
    hasGardeningKitRef.current = false;
    hasFishingKitRef.current = false;
    hasToolkitRef.current = false;
    starterSeedsRef.current = { carrot: 0, tomato: 0 };
    houseBillStateRef.current = freshBillState;
    mailboxStateRef.current = freshMailboxState;
    cityResidentsRef.current = freshCityResidents;
    cafeteriaAttendantsRef.current = freshAttendants;
    lastContextualGreetingRef.current = null;
    dailyWishesRef.current = freshWishes;
    houseTierRef.current = 0;
    const defaultFloors: HouseFloorMap = {
      main: { ...DEFAULT_ROOM_FLOORS.main },
      kitchen: { ...DEFAULT_ROOM_FLOORS.kitchen },
      bedroom1: { ...DEFAULT_ROOM_FLOORS.bedroom1 },
      bedroom2: { ...DEFAULT_ROOM_FLOORS.bedroom2 },
      bathroom: { ...DEFAULT_ROOM_FLOORS.bathroom },
    };
    roomFloorsRef.current = defaultFloors;

    setHouseTier(0);
    setRoomFloors(defaultFloors);
    setFurniture(starterFurniture);
    messesRef.current = [];
    setMesses([]);
    actionQueueRef.current = [];
    setActionQueue([]);
    setCleaningMessId(null);
    setCleaningMessSnapshot(null);
    setTvChannelModalId(null);
    activeTvChannelRef.current = null;
    setRingingPhoneCall(null);
    ringingPhoneCallRef.current = null;
    setAnsweredPhoneCall(null);
    setPhoneCallModalOpen(false);
    setBuildMode(false);
    lastDirectPetContactAtRef.current = Date.now();
    lastAffectionOrPraiseAtRef.current = Date.now();
    lastPhoneEventAtRef.current = Date.now();
    lastTokTokAtRef.current = 0;
    lastNoKnockApproachAtRef.current = 0;
    unansweredPhoneCallerRef.current = null;
    dismissScreenApproach();
    lastApplianceBreakAtRef.current = 0;
    setGardenPlots(starterGarden);
    setCoins(100);
    setFridgeInventory(starterInv);
    setPantry(starterPantry);
    setKnownRecipes(starterKnownRecipes);
    setHasGardeningKit(false);
    setHasFishingKit(false);
    setHasToolkit(false);
    setStarterSeeds({ carrot: 0, tomato: 0 });
    setHouseBillState(freshBillState);
    setMailboxState(freshMailboxState);
    setCityResidents(freshCityResidents);
    setCafeteriaAttendants(freshAttendants);
    setDailyWishes(freshWishes);
    setFridgeModalId(null);
    setCookingStoveId(null);
    setActiveCookingSession(null);
    setRepairModal({ open: false, furnitureId: null, initialMode: 'choice' });
    setPlantCareTargetLabel(null);
    setDishwashingOpen(false);
    setBillMinigameOpen(false);
    setLakeActionOpen(false);
    setActiveFishingFish(null);
    setMailboxOpen(false);
    const resetTrash: TrashCycleState = {
      activeSecondsAccumulated: 0,
      indoorFull: false,
      totalEmptiedCount: 0,
    };
    trashCycleRef.current = resetTrash;
    setTrashCycle(resetTrash);
    setTrashPestKind(null);
    setPhoneHubOpen(false);
    setHomeVisitor(null);
    homeVisitorRef.current = null;
    homeVisitorPosRef.current = null;
    setHomeVisitorModalId(null);
    freshPet.carryingTrashBag = false;
    setPromotionBanner(null);
    setArtworks([]);
    setDiscoveries([]);
    setDiaryEntries([]);
    setChatMessages([]);
    setSelectedFurnitureId(null);
    setPlacingType(null);
    setMovingFurnitureId(null);
    setEditDraftPos(null);
    editDraftPosRef.current = null;
    editDraggingRef.current = false;
    pendingStarterSeedRef.current = null;
    setActiveSeedToPlant(null);
    placingPaidPriceRef.current = 0;
    seedPaidPriceRef.current = 0;
    cameraRef.current = {
      x: freshPet.x,
      y: freshPet.y,
      zoom: 1,
      targetZoom: 1,
      rotation: 0,
      targetRotation: 0,
      follow: true,
    };
    cameraRotationDegRef.current = 0;
    setCameraRotationDegState(0);
    setCameraZoomState(1);
    setCameraFollowsPet(true);

    sentChatCountRef.current = 0;
    dirtyDishesRef.current = 0;
    setDirtyDishes(0);
    sinkComplaintEndRef.current = 0;
    petCooldownEndRef.current = 0;
    praiseCooldownEndRef.current = 0;
    soccerCooldownEndRef.current = 0;
    fishingCooldownEndRef.current = 0;
    basketballCooldownEndRef.current = 0;
    arcadeCooldownEndRef.current = 0;
    guitarCooldownEndRef.current = 0;
    tvCooldownEndRef.current = 0;
    setPetCooldownEndTime(0);
    setPraiseCooldownEndTime(0);
    setSoccerCooldownEndTime(0);
    setLakeCooldownEndTime(0);
    setTvCooldownEndTime(0);
    setEspressoCooldownEndTime(0);
    setDiaryLockpickCooldownEndTime(0);
    diaryLockpickCooldownEndRef.current = 0;
    setDiaryLockpickLastFailed(false);
    setQuickGigCharges(resetQuickGigCharges());
    setQuickGigHourlyCap(resetQuickGigHourlyCap());
    resetIceCreamGigCooldown();
    freeWillStreakRef.current = 0;
    resetHappinessDecayClock();
    const emptySeeds: Record<SeedType, number> = {
      carrot: 0,
      tomato: 0,
      sunflower: 0,
      golden: 0,
    };
    seedInventoryRef.current = emptySeeds;
    setSeedInventory(emptySeeds);
    pendingGateCityMapRef.current = false;
    setSeedPickerPlotId(null);
    setQuickGigOpen(false);
    setSoccerCooldownBanner(null);
    setKitNoticeBanner(null);
    const starterAcc = freshPet.appearance.accessory;
    setUnlockedAccessories(starterAcc && starterAcc !== 'none' ? [starterAcc] : []);
    setEquippedAccessory(starterAcc);
    setHudStats({
      name: freshPet.name,
      gender: freshPet.gender,
      playerName: freshPet.playerName ?? '',
      playerGender: freshPet.playerGender ?? 'homem',
      age: freshPet.age ?? 2,
      initialTemperament: freshPet.initialTemperament,
      petTypeLabel: freshPet.petTypeLabel,
      creatorTraits: freshPet.creatorTraits ?? [],
      hunger: freshPet.hunger,
      energy: freshPet.energy,
      mentalEnergy: freshPet.mentalEnergy,
      hygiene: freshPet.hygiene,
      health: freshPet.health,
      inspiration: freshPet.inspiration,
      affinity: freshPet.affinity,
      socialNeed: freshPet.socialNeed ?? 78,
      chatResistance: freshPet.chatResistance ?? 0,
      diaryApologyStatus: 'none',
      diaryApologyBlockedUntil: undefined,
      bathroomUrgency: freshPet.bathroomUrgency ?? 12,
      traits: { ...freshPet.traits },
      personalityCounters: { ...DEFAULT_PERSONALITY_COUNTERS },
      mood: describePetMood(freshPet),
      workCount: freshPet.workCount,
      state: freshPet.state,
      skills: createDefaultPetSkills(),
      careerXp: 0,
      careerLevel: 1,
      happinessPoints: 0,
      boostProgressionOrder:
        freshPet.boostProgressionOrder ?? buildPetBoostProgressionOrder(freshPet),
      unlockedHappinessRewards: [],
      workStartTime: undefined,
      workDurationMs: undefined,
      workEndTime: undefined,
      activeWorkReward: 0,
      activeWorkXp: undefined,
      activeWorkLabel: null,
      grumpyTimer: 0,
      embarrassedTimer: 0,
      recentEvents: [...freshPet.recentEvents],
      shortTermMemories: [],
    });
    try {
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
      localStorage.setItem(STORAGE_KEYS.FURNITURE_V2_MIGRATED, '1');
      localStorage.setItem(STORAGE_KEYS.YARD_DECOR_V1_MIGRATED, '1');
      localStorage.setItem(STORAGE_KEYS.KITCHEN_RUGS_V3_MIGRATED, '1');
      localStorage.setItem(STORAGE_KEYS.INDOOR_POTS_V1_MIGRATED, '1');
      localStorage.setItem(STORAGE_KEYS.KITNET_RELOCATED_V1, '1');
      localStorage.removeItem(STORAGE_KEYS.MESSES);
      localStorage.removeItem(STORAGE_KEYS.HOUSE_TIER);
      localStorage.removeItem(STORAGE_KEYS.ROOM_FLOORS);
      localStorage.removeItem(STORAGE_KEYS.DIRTY_DISHES);
      localStorage.removeItem(STORAGE_KEYS.SINK_COMPLAINT_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.PET_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.PRAISE_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.SOCCER_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.LAKE_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.FISHING_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.BASKETBALL_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.ARCADE_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.GUITAR_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.TV_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.ESPRESSO_COOLDOWN_END);
      localStorage.removeItem(STORAGE_KEYS.FREE_WILL_STREAK);
      localStorage.removeItem('quickGigCooldownEndTime');
      localStorage.removeItem(STORAGE_KEYS.UNLOCKED_ACCESSORIES);
      localStorage.removeItem(STORAGE_KEYS.FRIDGE_INVENTORY);
      localStorage.removeItem(STORAGE_KEYS.PANTRY_INGREDIENTS);
      localStorage.removeItem(STORAGE_KEYS.KNOWN_RECIPES);
      localStorage.removeItem(STORAGE_KEYS.DAILY_WISHES);
      localStorage.removeItem(STORAGE_KEYS.HOUSE_BILLS);
      localStorage.removeItem(STORAGE_KEYS.HAS_GARDENING_KIT);
      localStorage.removeItem(STORAGE_KEYS.HAS_FISHING_KIT);
      localStorage.removeItem(STORAGE_KEYS.HAS_TOOLKIT);
      localStorage.removeItem(STORAGE_KEYS.STARTER_SEEDS);
      localStorage.removeItem(STORAGE_KEYS.SEED_INVENTORY);
      localStorage.removeItem(STORAGE_KEYS.OWNED_FURNITURE_INVENTORY);
      localStorage.removeItem(STORAGE_KEYS.OWNED_FLOOR_VOUCHERS);
      localStorage.removeItem(STORAGE_KEYS.BOOK_PROGRESS);
      localStorage.removeItem(STORAGE_KEYS.ACHIEVEMENTS);
      localStorage.removeItem(STORAGE_KEYS.UNREAD_DIARY);
      localStorage.removeItem(STORAGE_KEYS.TRASH_CYCLE);
      clearDiaryEngineStorage();
      clearCuriosityMemoryStorage();
      localStorage.removeItem(STORAGE_KEYS.LEGACY_LAST_PET);
      localStorage.removeItem(STORAGE_KEYS.LEGACY_LAST_PRAISE);
      localStorage.removeItem(STORAGE_KEYS.LEGACY_LAST_SOCCER);
      localStorage.setItem(STORAGE_KEYS.CITY_RESIDENTS, JSON.stringify(freshCityResidents));
      localStorage.setItem(STORAGE_KEYS.CAFETERIA_ATTENDANTS, JSON.stringify(freshAttendants));
      persistPetSnapshot(freshPet);
    } catch {
      // Ignore storage quota errors
    }

    soundFx.playArtworkReady();
    setCreatorState({ open: false, canCancel: true });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) {
      cancelPlacementOrSeed();
      return;
    }
    const worldPos = screenToWorld(e.clientX, e.clientY);
    if (!worldPos) return;

    // 1 & 2. Sims 3 Grid Edit Mode (never auto-saves on tap or drag — previews snapped grid cell only)
    if (placingTypeRef.current || movingFurnitureIdRef.current) {
      e.currentTarget.setPointerCapture(e.pointerId);
      editDraggingRef.current = true;
      const snapped = snapToGridCenter(worldPos.x, worldPos.y);
      editDraftPosRef.current = snapped;
      setEditDraftPos(snapped);
      return;
    }

    // 3. Planting bought or starter seed in a backyard plot (walks to plot first, deducts on plant)
    if (activeSeedRef.current) {
      if (!hasGardeningKitRef.current) {
        cancelPlacementOrSeed();
        showKitNoticeBanner('Compre o Kit de Jardinagem na Loja para preparar a terra e plantar');
        return;
      }
      const seed = activeSeedRef.current;
      const plot = findPlotAt(worldPos);
      if (!plot) {
        addFloatingNotice(worldPos.x, worldPos.y - 14, 'Clique em um canteiro!', '#DC2626');
        return;
      }
      if (plot.seed) {
        addFloatingNotice(plot.x, plot.y - 20, 'Canteiro ocupado!', '#DC2626');
        return;
      }
      pendingStarterSeedRef.current = null;
      pendingOwnedSeedRef.current = null;
      seedPaidPriceRef.current = 0;
      setActiveSeedToPlant(null);
      enqueueActionRef.current({
        kind: 'plant_plot_seed',
        label: `Plantar ${SEED_CATALOG[seed].name}`,
        emoji: '🌱',
        targetPoint: { x: plot.x, y: plot.y + 38 },
        plotId: plot.id,
        seedType: seed,
      });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);

    // Clicking / touching directly on the pet initiates tap menu (pauses movement) or stroke-petting on drag
    if (isPointOnPet(worldPos)) {
      e.stopPropagation();
      pendingGateCityMapRef.current = false;
      const pet = petRef.current;
      pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 5.0);
      pet.vx = 0;
      pet.vy = 0;
      petStrokeRef.current = {
        active: true,
        startScreenX: e.clientX,
        startScreenY: e.clientY,
        lastX: worldPos.x,
        lastY: worldPos.y,
        strokeAccum: 0,
        didStroke: false,
        lastHeartAt: 0,
      };
      return;
    }

    if (petRadialMenuRef.current.open) {
      if (Date.now() - petRadialMenuRef.current.openedAtTimestamp < 750) {
        return;
      }
      setPetRadialMenu((prev) => ({ ...prev, open: false }));
    }

    dragStateRef.current = {
      active: true,
      moved: false,
      startScreenX: e.clientX,
      startScreenY: e.clientY,
      startCamX: cameraRef.current.x,
      startCamY: cameraRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const worldPos = screenToWorld(e.clientX, e.clientY);
    hoverWorldRef.current = worldPos;

    if ((placingTypeRef.current || movingFurnitureIdRef.current) && editDraggingRef.current && worldPos) {
      const snapped = snapToGridCenter(worldPos.x, worldPos.y);
      editDraftPosRef.current = snapped;
      setEditDraftPos(snapped);
      return;
    }

    // Handle direct stroke petting on the pet ONLY after deliberate drag (>= 12px) so taps never conflict
    const stroke = petStrokeRef.current;
    if (stroke.active && worldPos) {
      const pet = petRef.current;
      const screenMoved = Math.hypot(
        e.clientX - stroke.startScreenX,
        e.clientY - stroke.startScreenY
      );
      const moveDist = Math.hypot(worldPos.x - stroke.lastX, worldPos.y - stroke.lastY);
      stroke.lastX = worldPos.x;
      stroke.lastY = worldPos.y;

      const distToPet = Math.hypot(worldPos.x - pet.x, worldPos.y - pet.y);
      if (screenMoved >= 12 && distToPet <= 78 && moveDist > 0.5) {
        pet.interactionPauseTimer = Math.max(pet.interactionPauseTimer, 1.5);
        pet.vx = 0;
        pet.vy = 0;
        stroke.strokeAccum += moveDist;
        const nowMs = Date.now();
        if (pet.affinity >= 26 && pet.grumpyTimer <= 0) {
          pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 0.9);
          if (nowMs - stroke.lastHeartAt >= 180) {
            stroke.lastHeartAt = nowMs;
            spawnHeartBurst(pet.x, pet.y - 16, 1);
          }
        }
        if (!stroke.didStroke && stroke.strokeAccum >= 32) {
          stroke.didStroke = true;
          setPetRadialMenu((prev) => (prev.open ? { ...prev, open: false } : prev));
          performPetting('stroke');
        }
      }
      return;
    }

    if (
      worldPos &&
      !placingTypeRef.current &&
      !movingFurnitureIdRef.current &&
      !activeSeedRef.current
    ) {
      const hovered = findFurnitureAt(worldPos);
      const hoveredMess = findMessAt(worldPos);
      hoveredMessIdRef.current =
        hoveredMess && (!hovered || isRugFurniture(hovered.type)) ? hoveredMess.id : null;
      hoveredFurnitureIdRef.current = hoveredMessIdRef.current
        ? null
        : hovered
          ? hovered.id
          : null;
      const hoveredPlot = findPlotAt(worldPos);
      hoveredPlotIdRef.current = hoveredPlot ? hoveredPlot.id : null;
      hoveredGateRef.current = isPointOnWorkGate(worldPos);
      hoveredMailboxRef.current = isPointOnMailbox(worldPos);
      hoveredOutdoorTrashRef.current = isPointOnOutdoorTrash(worldPos);
      hoveredPondRef.current =
        ((worldPos.x - 1142.5) / 86) ** 2 + ((worldPos.y - 262.5) / 66) ** 2 <= 1;
    } else if (worldPos && activeSeedRef.current) {
      const hoveredPlot = findPlotAt(worldPos);
      hoveredPlotIdRef.current = hoveredPlot ? hoveredPlot.id : null;
      hoveredFurnitureIdRef.current = null;
      hoveredMessIdRef.current = null;
      hoveredGateRef.current = false;
      hoveredMailboxRef.current = false;
      hoveredOutdoorTrashRef.current = false;
      hoveredPondRef.current = false;
    } else {
      hoveredFurnitureIdRef.current = null;
      hoveredMessIdRef.current = null;
      hoveredPlotIdRef.current = null;
      hoveredGateRef.current = false;
      hoveredMailboxRef.current = false;
      hoveredOutdoorTrashRef.current = false;
      hoveredPondRef.current = false;
    }

    const drag = dragStateRef.current;
    if (drag.active) {
      const dx = e.clientX - drag.startScreenX;
      const dy = e.clientY - drag.startScreenY;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
        if (cameraRef.current.follow) {
          cameraRef.current.follow = false;
          setCameraFollowsPet(false);
        }
      }
      if (drag.moved) {
        const cam = cameraRef.current;
        const vx = -dx / cam.zoom;
        const vy = -dy / cam.zoom;
        const cos = Math.cos(cam.rotation);
        const sin = Math.sin(cam.rotation);
        const worldDx = vx * cos + vy * sin;
        const worldDy = -vx * sin + vy * cos;
        cam.x = Math.max(120, Math.min(WORLD_WIDTH - 120, drag.startCamX + worldDx));
        cam.y = Math.max(100, Math.min(WORLD_HEIGHT - 100, drag.startCamY + worldDy));
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (editDraggingRef.current) {
      editDraggingRef.current = false;
      return;
    }
    const stroke = petStrokeRef.current;
    if (stroke.active) {
      stroke.active = false;
      e.stopPropagation();
      if (!stroke.didStroke) {
        const pet = petRef.current;
        if (pet.state === 'BROWSING' && pet.activeComputerActivity === 'sus') {
          soundFx.playCaught();
          pet.interactionPauseTimer = 0;
          pet.state = 'WANDERING';
          pet.activeComputerActivity = null;
          pet.targetFurnitureId = null;
          pet.computerCooldown = 28;
          pet.stateTimer = 2.0;
          pet.isLookingAtScreen = true;
          pet.bubbleText = 'AI!! Não era nada, juro!!';
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 4.2;
          lastSpokenBubbleRef.current = pet.bubbleText;
          pet.pendingDiaryEntry = true;
          const paSusCatch1 = getPlayerAddressMeta(pet.playerName, pet.playerGender);
          pushPetMemory(
            pet,
            `${paSusCatch1.hasCustomName ? `${paSusCatch1.article === 'a' ? 'A' : 'O'} ${paSusCatch1.name}` : paSusCatch1.isWoman ? 'Minha dona' : 'Meu dono'} me flagrou vendo coisas suspeitas no computador e eu fechei tudo rápido!`
          );
          addFloatingNotice(pet.x, pet.y - 36, 'Flagra no PC!', '#DC2626');
          return;
        }

        // Pause movement while menu is open and record openedAtTimestamp for 750ms open/close guard
        pet.interactionPauseTimer = 5.0;
        pet.vx = 0;
        pet.vy = 0;
        pet.isLookingAtScreen = true;
        const screenPos = worldToScreen(pet.x, pet.y);
        if (screenPos) {
          setSelectedFurnitureId(null);
          setPetRadialMenu({
            open: true,
            screenX: screenPos.x,
            screenY: screenPos.y,
            openedAtTimestamp: Date.now(),
          });
        }
      }
      return;
    }

    const drag = dragStateRef.current;
    if (!drag.active) return;
    drag.active = false;

    if (!drag.moved) {
      const worldPos = screenToWorld(e.clientX, e.clientY);
      if (!worldPos) return;

      // Secret Debug / Test Panel: 5 consecutive clicks on the top-left fence post
      if (
        worldPos.x >= 12 &&
        worldPos.x <= 78 &&
        worldPos.y >= 10 &&
        worldPos.y <= 62
      ) {
        const nowTap = Date.now();
        const prev = secretFenceClicksRef.current;
        const nextCount = nowTap - prev.lastClickAt <= 2500 ? prev.count + 1 : 1;
        secretFenceClicksRef.current = { count: nextCount, lastClickAt: nowTap };
        if (nextCount >= 5) {
          secretFenceClicksRef.current = { count: 0, lastClickAt: 0 };
          soundFx.playPlace();
          setDebugModalOpen(true);
        }
        return;
      }
      secretFenceClicksRef.current.count = 0;

      // 1. Catching or tapping pet (fallback if pet moved under cursor)
      if (isPointOnPet(worldPos)) {
        e.stopPropagation();
        const pet = petRef.current;
        if (pet.state === 'BROWSING' && pet.activeComputerActivity === 'sus') {
          soundFx.playCaught();
          pet.state = 'WANDERING';
          pet.activeComputerActivity = null;
          pet.targetFurnitureId = null;
          pet.computerCooldown = 28;
          pet.stateTimer = 2.0;
          pet.isLookingAtScreen = true;
          pet.bubbleText = 'AI!! Não era nada, juro!!';
          pet.bubbleKind = 'speech';
          pet.bubbleTimer = 4.2;
          lastSpokenBubbleRef.current = pet.bubbleText;
          pet.pendingDiaryEntry = true;
          const paSusCatch2 = getPlayerAddressMeta(pet.playerName, pet.playerGender);
          pushPetMemory(
            pet,
            `${paSusCatch2.hasCustomName ? `${paSusCatch2.article === 'a' ? 'A' : 'O'} ${paSusCatch2.name}` : paSusCatch2.isWoman ? 'Minha dona' : 'Meu dono'} me flagrou vendo coisas suspeitas no computador e eu fechei tudo rápido!`
          );
          addFloatingNotice(pet.x, pet.y - 36, 'Flagra no PC!', '#DC2626');
          return;
        }

        pet.interactionPauseTimer = 5.0;
        pet.vx = 0;
        pet.vy = 0;
        pet.isLookingAtScreen = true;
        const screenPos = worldToScreen(pet.x, pet.y);
        if (screenPos) {
          setSelectedFurnitureId(null);
          setPetRadialMenu({
            open: true,
            screenX: screenPos.x,
            screenY: screenPos.y,
            openedAtTimestamp: Date.now(),
          });
        }
        return;
      }

      // 1b. Tapping cohabiting partner inside Pitoco's home
      const liveInPartnerAtHome = cityResidentsRef.current.residents.find(
        (r) =>
          r.futureHomeHouseId === 'house-1' &&
          r.cohabitation?.cohabiting &&
          getResidentParkStatus(r, new Date()) === 'at_home'
      );
      if (liveInPartnerAtHome && homePartnerPosRef.current) {
        const distPartner = Math.hypot(
          worldPos.x - homePartnerPosRef.current.x,
          worldPos.y - homePartnerPosRef.current.y
        );
        if (distPartner <= 30) {
          e.stopPropagation();
          setSelectedFurnitureId(null);
          setHomePartnerModalId(liveInPartnerAtHome.id);
          return;
        }
      }

      // 1c. Tapping invited phone visitor inside Pitoco's home
      if (homeVisitorRef.current && homeVisitorPosRef.current) {
        const distVisitor = Math.hypot(
          worldPos.x - homeVisitorPosRef.current.x,
          worldPos.y - homeVisitorPosRef.current.y
        );
        if (distVisitor <= 30) {
          e.stopPropagation();
          setSelectedFurnitureId(null);
          setHomeVisitorModalId(homeVisitorRef.current.residentId);
          return;
        }
      }

      if (buildModeRef.current) {
        const hitInBuild = findFurnitureAt(worldPos);
        pendingGateCityMapRef.current = false;
        setSelectedFurnitureId(hitInBuild ? hitInBuild.id : null);
        return;
      }

      // 2. Clicking the Work Gate -> Pet walks to the gate, then opens City Minimap
      if (isPointOnWorkGate(worldPos)) {
        handleWalkToCityGate();
        return;
      }

      // 2b. Clicking the physical Mailbox near the gate
      if (isPointOnMailbox(worldPos)) {
        enqueueActionRef.current({
          kind: 'open_mailbox',
          label: 'Abrir Caixa de Correio',
          emoji: '📬',
          targetPoint: { x: HOUSE_MAILBOX.approachX, y: HOUSE_MAILBOX.approachY },
        });
        return;
      }

      // 2c. Clicking the Outdoor Trash Can near the exterior sidewalk
      if (isPointOnOutdoorTrash(worldPos)) {
        if (petRef.current.carryingTrashBag) {
          enqueueActionRef.current({
            kind: 'deposit_outdoor_trash',
            label: 'Depositar Lixo na Lixeira Externa',
            emoji: '🗑️',
            targetPoint: { x: OUTDOOR_TRASH.approachX, y: OUTDOOR_TRASH.approachY },
          });
        } else {
          addFloatingNotice(
            OUTDOOR_TRASH.x,
            OUTDOOR_TRASH.y - 24,
            trashCycleRef.current.indoorFull
              ? '🗑️ Clique na lixeira de dentro para levar o lixo!'
              : '🗑️ Lixeira externa pronta para coleta!',
            '#57534E'
          );
        }
        return;
      }

      // 3. Clicking a Garden Plot (Walks to plot, then Water, Harvest, or Open Seed Picker)
      const plot = findPlotAt(worldPos);
      if (plot) {
        if (plot.seed && plot.stage === 3) {
          enqueueActionRef.current({
            kind: 'harvest_plot',
            label: 'Colher Horta',
            emoji: '🧺',
            targetPoint: { x: plot.x, y: plot.y + 38 },
            plotId: plot.id,
          });
          return;
        }
        if (plot.seed && !plot.watered && plot.stage < 3) {
          enqueueActionRef.current({
            kind: 'water_plot',
            label: 'Regar Horta',
            emoji: '💧',
            targetPoint: { x: plot.x, y: plot.y + 38 },
            plotId: plot.id,
          });
          return;
        }
        if (!plot.seed) {
          pendingGateCityMapRef.current = false;
          if (!hasGardeningKitRef.current) {
            const msg = 'Compre o Kit de Jardinagem na Loja de Móveis & Ferramentas (Cidade)';
            addFloatingNotice(plot.x, plot.y - 26, `🌱 ${msg}`, '#D97706');
            showKitNoticeBanner(`🌱 ${msg}`);
            return;
          }
          setSeedPickerPlotId(plot.id);
          return;
        }
      }

      // 4. Clicking the Pond -> Open Choice Modal ("🏊 Nadar no Lago" or "🎣 Pescar no Lago") immediately without walking
      const pondNorm =
        ((worldPos.x - 1142.5) / 86) ** 2 + ((worldPos.y - 262.5) / 66) ** 2;
      if (pondNorm <= 1) {
        const nowMs = Date.now();
        const pet = petRef.current;

        if (pet.state === 'WORKING') {
          pondSplashUntilRef.current = Math.max(pondSplashUntilRef.current, nowMs + 1000);
          spawnParticleBurst(worldPos.x, worldPos.y, 'water', 6);
          soundFx.playWater();
          addFloatingNotice(worldPos.x, worldPos.y - 16, 'Pet trabalhando agora!', '#D97706');
          setSelectedFurnitureId(null);
          return;
        }

        setSelectedFurnitureId(null);
        setLakeActionOpen(true);
        return;
      }

      // 5. Clicking floor mess spots or placed furniture (including indoor flower pots)
      const hit = findFurnitureAt(worldPos);
      const messHit = findMessAt(worldPos);
      if (messHit && (!hit || isRugFurniture(hit.type))) {
        pendingGateCityMapRef.current = false;
        enqueueActionRef.current({
          kind: 'clean_mess',
          label: 'Limpar Bagunça',
          emoji: '🧽',
          targetPoint: { x: messHit.x, y: messHit.y + 18 },
          messId: messHit.id,
        });
        return;
      }
      if (hit) {
        pendingGateCityMapRef.current = false;
        if (hit.isBroken && isBreakableFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          handleOpenRepairChoice(hit.id);
          return;
        }
        if (isFridgeFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          handleOpenFridge(hit.id);
          return;
        }
        if (isStoveFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          setCookingStoveId(hit.id);
          return;
        }
        if (hit.type === 'easel') {
          setSelectedFurnitureId(null);
          setEaselModalOpen(true);
          return;
        }
        if (hit.type === 'diary') {
          setSelectedFurnitureId(null);
          handleOpenDiaryModal(hit.id);
          return;
        }
        if (isBookshelfFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          setPendingBookIdForModal(null);
          setBookshelfModalId(hit.id);
          return;
        }
        if (isTvFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          handleWatchTv(hit.id);
          return;
        }
        if (hit.type === 'ball') {
          setSelectedFurnitureId(null);
          handleOpenPenaltyGame({ x: hit.x, y: hit.y }, hit.id);
          return;
        }
        if (hit.type === 'fishing_rod') {
          setSelectedFurnitureId(null);
          handleOpenFishingGame({ x: hit.x, y: hit.y }, hit.id);
          return;
        }
        if (hit.type === 'basketball_hoop') {
          setSelectedFurnitureId(null);
          handleOpenBasketballGame({ x: hit.x, y: hit.y }, hit.id);
          return;
        }
        if (hit.type === 'arcade_cabinet') {
          setSelectedFurnitureId(null);
          handleOpenFlappyGame({ x: hit.x, y: hit.y }, hit.id);
          return;
        }
        if (isBathFixtureFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          handleSendToBath(hit.id);
          return;
        }
        if (isToiletFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          handleUseToilet(hit.id);
          return;
        }
        if (isIndoorPotFurniture(hit.type)) {
          setSelectedFurnitureId(null);
          handleWaterIndoorPot(hit.id);
          return;
        }
        if (hit.type === 'kitchen_sink' && dirtyDishesRef.current <= 0) {
          setSelectedFurnitureId(null);
          handleWashHands(hit.id);
          return;
        }
        if (isPhoneFurniture(hit.type)) {
          if (ringingPhoneCallRef.current) {
            const now = Date.now();
            if (now >= modalActionCooldownUntilRef.current) {
              modalActionCooldownUntilRef.current = now + 1000;
              setSelectedFurnitureId(null);
              handleAnswerPhoneCall();
            }
            return;
          }
          setSelectedFurnitureId(null);
          setPhoneHubOpen(true);
          return;
        }
        if (isIndoorTrashFurniture(hit.type)) {
          setSelectedFurnitureId(hit.id);
          if (trashCycleRef.current.indoorFull) {
            enqueueActionRef.current({
              kind: 'take_out_trash',
              label: 'Levar Lixo pra Fora',
              emoji: '🗑️',
              targetPoint: getIndoorTrashApproachPoint(
                furnitureRef.current,
                houseTierRef.current,
                hit
              ),
            });
          } else {
            const mins = Math.floor(
              trashCycleRef.current.activeSecondsAccumulated / 60
            );
            addFloatingNotice(
              hit.x,
              hit.y - 24,
              `🗑️ Lixeira tranquila (${mins}/30 min)`,
              '#57534E'
            );
          }
          return;
        }
        setSelectedFurnitureId(hit.id);
      } else {
        setSelectedFurnitureId(null);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    const nextZoom = Number(
      Math.max(MIN_CAMERA_ZOOM, Math.min(MAX_CAMERA_ZOOM, cameraRef.current.targetZoom + delta)).toFixed(2)
    );
    cameraRef.current.targetZoom = nextZoom;
    setCameraZoomState(nextZoom);
  };

  const handleCameraZoomIn = useCallback(() => {
    const nextZoom = Number(
      Math.min(MAX_CAMERA_ZOOM, cameraRef.current.targetZoom + CAMERA_ZOOM_STEP).toFixed(2)
    );
    cameraRef.current.targetZoom = nextZoom;
    setCameraZoomState(nextZoom);
  }, []);

  const handleCameraZoomOut = useCallback(() => {
    const nextZoom = Number(
      Math.max(MIN_CAMERA_ZOOM, cameraRef.current.targetZoom - CAMERA_ZOOM_STEP).toFixed(2)
    );
    cameraRef.current.targetZoom = nextZoom;
    setCameraZoomState(nextZoom);
  }, []);

  const handleCameraRotateLeft = useCallback(() => {
    const nextDeg = ((cameraRotationDegRef.current + 270) % 360) as CameraRotationDeg;
    const nextRad = cameraDegToRad(nextDeg);
    cameraRotationDegRef.current = nextDeg;
    setCameraRotationDegState(nextDeg);
    cameraRef.current.targetRotation = nextRad;
    cameraRef.current.rotation = nextRad;
  }, []);

  const handleCameraRotateRight = useCallback(() => {
    const nextDeg = ((cameraRotationDegRef.current + 90) % 360) as CameraRotationDeg;
    const nextRad = cameraDegToRad(nextDeg);
    cameraRotationDegRef.current = nextDeg;
    setCameraRotationDegState(nextDeg);
    cameraRef.current.targetRotation = nextRad;
    cameraRef.current.rotation = nextRad;
  }, []);

  const handleCenterOnPet = () => {
    if (
      petRef.current.state === 'WORKING' ||
      (petCityLocationRef.current !== 'home' && !returningHomeFromGateRef.current)
    ) {
      cameraRef.current.x = WORK_GATE.approachX;
      cameraRef.current.y = WORK_GATE.approachY;
      cameraRef.current.follow = false;
      setCameraFollowsPet(false);
      return;
    }
    cameraRef.current.follow = true;
    setCameraFollowsPet(true);
  };

  const handleChangePetName = (newName: string) => {
    petRef.current.name = newName;
    setHudStats((prev) => ({ ...prev, name: newName }));
    persistPetSnapshot(petRef.current);
  };

  const handleChangePlayerProfile = (newPlayerName: string, newPlayerGender: PlayerGender) => {
    const cleanedName = newPlayerName.trim().slice(0, 24);
    petRef.current.playerName = cleanedName || undefined;
    petRef.current.playerGender = newPlayerGender;
    setHudStats((prev) => ({
      ...prev,
      playerName: cleanedName,
      playerGender: newPlayerGender,
    }));
    persistPetSnapshot(petRef.current);
  };

  const handleChangePetAge = (newAge: number) => {
    const cleanAge = Number.isFinite(newAge) ? Math.max(1, Math.round(newAge)) : 2;
    petRef.current.age = cleanAge;
    setHudStats((prev) => ({ ...prev, age: cleanAge }));
    persistPetSnapshot(petRef.current);
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    soundFx.setMuted(nextMuted);
    setIsMuted(soundFx.isMuted());
    setVolumeLevel(soundFx.getVolumeLevel());
  };

  const handleChangeVolumeLevel = (level: SoundVolumeLevel) => {
    soundFx.setVolumeLevel(level);
    setVolumeLevel(soundFx.getVolumeLevel());
    setIsMuted(soundFx.isMuted());
  };

  const handleToggleRainSound = () => {
    const nextEnabled = !soundFx.isRainSoundEnabled();
    soundFx.setRainSoundEnabled(nextEnabled);
    setRainSoundEnabled(soundFx.isRainSoundEnabled());
  };

  const handleToggleAiOfflineMode = useCallback(() => {
    const next = !aiOfflineModeRef.current;
    setAiOfflineMode(next);
    aiOfflineModeRef.current = next;
    setAiOfflineModeState(next);
  }, []);

  const handleToggleHangArtwork = useCallback(
    (id: string) => {
      const target = artworksRef.current.find((a) => a.id === id);
      if (!target) return;
      const willHang = !target.hungOnWall;
      setArtworks((prev) => {
        if (!willHang) {
          return prev.map((a) => (a.id === id ? { ...a, hungOnWall: false } : a));
        }
        const hungIds = prev.filter((a) => a.hungOnWall && a.id !== id).map((a) => a.id);
        const dropId = hungIds.length >= 4 ? hungIds[hungIds.length - 1] : null;
        return prev.map((a) => {
          if (a.id === id) return { ...a, hungOnWall: true };
          if (dropId && a.id === dropId) return { ...a, hungOnWall: false };
          return a;
        });
      });
      soundFx.playPlace();
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 32,
        willHang ? `🖼️ "${target.title}" pendurado na parede!` : 'Quadro guardado na galeria.',
        willHang ? '#059669' : '#6C6054'
      );
    },
    [addFloatingNotice]
  );

  const handleSellArtwork = useCallback(
    (id: string) => {
      const target = artworksRef.current.find((a) => a.id === id);
      if (!target) return;
      const criatLevel = getSkillProgress(
        sanitizePetSkills(petRef.current.skills).criatividade
      ).level;
      const price = getArtworkSellPrice(target, criatLevel);
      setArtworks((prev) => prev.filter((a) => a.id !== id));
      setCoins((prev) => {
        const next = prev + price;
        coinsRef.current = next;
        return next;
      });
      soundFx.playCoin();
      addFloatingNotice(
        petRef.current.x,
        petRef.current.y - 34,
        `+${price} 🪙 ("${target.title}")`,
        '#D97706'
      );
    },
    [addFloatingNotice]
  );

  const handleExportSave = useCallback(() => {
    persistPetSnapshot(petRef.current);
    const storage: Record<string, string> = {};
    const keysToBackup = [
      ...Object.values(STORAGE_KEYS),
      SOCIAL_BATTERY_STORAGE_KEY,
      AUTONOMOUS_AI_STORAGE_KEY,
      AUTO_PAINT_STORAGE_KEY,
      SOUND_VOLUME_STORAGE_KEY,
      RAIN_SOUND_STORAGE_KEY,
      QUICK_GIG_CHARGES_STORAGE_KEY,
      QUICK_GIG_HOURLY_CAP_STORAGE_KEY,
      HAPPINESS_DECAY_STORAGE_KEY,
      AI_OFFLINE_MODE_STORAGE_KEY,
      TUTORIAL_STORAGE_KEY,
    ];
    try {
      for (const key of keysToBackup) {
        if (key === 'cantinho_pet_gemini_api_key_v1') continue;
        const val = localStorage.getItem(key);
        if (val !== null) {
          storage[key] = val;
        }
      }
    } catch {
      // Ignore storage access issues
    }

    const payload = {
      app: 'Cantinho do Pet',
      version: 1,
      exportedAt: new Date().toISOString(),
      petName: petRef.current.name,
      storage,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const safeName = (petRef.current.name || 'pet')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'pet';
    const dateStr = new Date().toISOString().slice(0, 10);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `cantinho-do-pet-save-${safeName}-${dateStr}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    soundFx.playPlace();
  }, [persistPetSnapshot]);

  const handleImportSave = useCallback(
    (jsonText: string): { ok: boolean; message: string } => {
      try {
        const parsed = JSON.parse(jsonText) as {
          storage?: Record<string, unknown>;
          [k: string]: unknown;
        };
        const rawStorage: Record<string, unknown> =
          parsed && typeof parsed === 'object' && parsed.storage && typeof parsed.storage === 'object'
            ? (parsed.storage as Record<string, unknown>)
            : parsed && typeof parsed === 'object'
              ? parsed
              : {};

        const petEntry = rawStorage[STORAGE_KEYS.PET];
        if (!petEntry) {
          return {
            ok: false,
            message: 'Arquivo inválido: dados do pet não encontrados no save.',
          };
        }

        const petObj =
          typeof petEntry === 'string'
            ? (JSON.parse(petEntry) as Record<string, unknown>)
            : (petEntry as Record<string, unknown>);
        if (!petObj || typeof petObj !== 'object' || typeof petObj.name !== 'string') {
          return {
            ok: false,
            message: 'Arquivo corrompido: estado do pet inválido.',
          };
        }

        const allowedKeys = new Set<string>([
          ...Object.values(STORAGE_KEYS),
          SOCIAL_BATTERY_STORAGE_KEY,
          AUTONOMOUS_AI_STORAGE_KEY,
          AUTO_PAINT_STORAGE_KEY,
          SOUND_VOLUME_STORAGE_KEY,
          RAIN_SOUND_STORAGE_KEY,
          QUICK_GIG_CHARGES_STORAGE_KEY,
          QUICK_GIG_HOURLY_CAP_STORAGE_KEY,
          HAPPINESS_DECAY_STORAGE_KEY,
          AI_OFFLINE_MODE_STORAGE_KEY,
          TUTORIAL_STORAGE_KEY,
        ]);

        for (const key of allowedKeys) {
          if (key === 'cantinho_pet_gemini_api_key_v1') continue;
          if (Object.prototype.hasOwnProperty.call(rawStorage, key)) {
            const val = rawStorage[key];
            if (typeof val === 'string') {
              localStorage.setItem(key, val);
            } else if (val !== null && val !== undefined) {
              localStorage.setItem(key, JSON.stringify(val));
            }
          } else {
            localStorage.removeItem(key);
          }
        }
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
        if (!localStorage.getItem(STORAGE_KEYS.FURNITURE_V2_MIGRATED)) {
          localStorage.setItem(STORAGE_KEYS.FURNITURE_V2_MIGRATED, '1');
        }
        if (!localStorage.getItem(STORAGE_KEYS.YARD_DECOR_V1_MIGRATED)) {
          localStorage.setItem(STORAGE_KEYS.YARD_DECOR_V1_MIGRATED, '1');
        }
        if (!localStorage.getItem(STORAGE_KEYS.KITCHEN_RUGS_V3_MIGRATED)) {
          localStorage.setItem(STORAGE_KEYS.KITCHEN_RUGS_V3_MIGRATED, '1');
        }

        const restoredPet = loadStoredPet();
        petRef.current = restoredPet;
        const restoredHouseTier = restoredPet.houseTier ?? loadStoredHouseTier();
        houseTierRef.current = restoredHouseTier;
        setHouseTier(restoredHouseTier);

        const restoredRoomFloors = loadStoredRoomFloors();
        roomFloorsRef.current = restoredRoomFloors;
        setRoomFloors(restoredRoomFloors);

        const restoredFridge = loadStoredFridgeInventory();
        fridgeInventoryRef.current = restoredFridge;
        setFridgeInventory(restoredFridge);
        const totalFood = getTotalFridgeItems(restoredFridge);

        const restoredFurniture = loadStoredArray<PlacedFurniture>(
          STORAGE_KEYS.FURNITURE,
          DEFAULT_FURNITURE
        )
          .filter(
            (item) =>
              item &&
              typeof item.id === 'string' &&
              VALID_FURNITURE_TYPES.has(item.type)
          )
          .map((item) => ({
            ...item,
            foodStock: isFridgeFurniture(item.type) ? totalFood : item.foodStock,
            maxFoodStock: isFridgeFurniture(item.type)
              ? Math.max(8, totalFood)
              : item.maxFoodStock,
            ...normalizeFurnitureDurabilityState(item),
            ...normalizeFurnitureDirtinessState(item),
          }));
        const normalizedImportedFurniture =
          restoredHouseTier === 0 &&
          localStorage.getItem(STORAGE_KEYS.KITNET_LAYOUT_V4_FIXED) !== '1'
            ? (() => {
                const starterById = new Map(DEFAULT_FURNITURE.map((d) => [d.id, d]));
                localStorage.setItem(STORAGE_KEYS.KITNET_LAYOUT_V4_FIXED, '1');
                return restoredFurniture.map((item) => {
                  const clean = starterById.get(item.id);
                  if (clean && item.id.startsWith('starter-')) {
                    return { ...item, x: clean.x, y: clean.y, rotation: clean.rotation ?? 0 };
                  }
                  return item;
                });
              })()
            : restoredFurniture;
        const layeredRestored = sortFurnitureLayers(normalizedImportedFurniture);
        furnitureRef.current = layeredRestored;
        setFurniture(layeredRestored);

        const restoredMesses = loadStoredMesses();
        messesRef.current = restoredMesses;
        setMesses(restoredMesses);
        const restoredAdult = loadStoredBoolean(STORAGE_KEYS.ADULT_MODE, false);
        adultModeRef.current = restoredAdult;
        setAdultMode(restoredAdult);
        const restoredAiOffline = isAiOfflineMode();
        aiOfflineModeRef.current = restoredAiOffline;
        setAiOfflineModeState(restoredAiOffline);

        const restoredOwnedFurn = (() => {
          try {
            const r = localStorage.getItem(STORAGE_KEYS.OWNED_FURNITURE_INVENTORY);
            return r ? sanitizeOwnedFurnitureInventory(JSON.parse(r)) : {};
          } catch {
            return {};
          }
        })();
        ownedFurnitureInventoryRef.current = restoredOwnedFurn;
        setOwnedFurnitureInventory(restoredOwnedFurn);

        const restoredVouchers = (() => {
          try {
            const r = localStorage.getItem(STORAGE_KEYS.OWNED_FLOOR_VOUCHERS);
            return r ? sanitizeFloorVouchers(JSON.parse(r)) : [];
          } catch {
            return [];
          }
        })();
        floorVouchersRef.current = restoredVouchers;
        setFloorVouchers(restoredVouchers);

        const restoredBooks = (() => {
          try {
            const r = localStorage.getItem(STORAGE_KEYS.BOOK_PROGRESS);
            return r ? sanitizeBookProgress(JSON.parse(r)) : createInitialBookProgress();
          } catch {
            return createInitialBookProgress();
          }
        })();
        bookProgressRef.current = restoredBooks;
        setBookProgress(restoredBooks);

        const restoredAchievements = (() => {
          try {
            const r = localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS);
            return r ? sanitizeAchievements(JSON.parse(r)) : {};
          } catch {
            return {};
          }
        })();
        achievementsRef.current = restoredAchievements;
        setAchievements(restoredAchievements);

        const restoredUnreadDiary = loadStoredBoolean(STORAGE_KEYS.UNREAD_DIARY, false);
        hasUnreadDiaryRef.current = restoredUnreadDiary;
        setHasUnreadDiary(restoredUnreadDiary);

        const restoredPlots = loadStoredGardenPlots(restoredHouseTier);
        gardenPlotsRef.current = restoredPlots;
        setGardenPlots(restoredPlots);

        const restoredCoins = loadStoredCoins();
        coinsRef.current = restoredCoins;
        setCoins(restoredCoins);

        const restoredDishes = loadStoredDirtyDishes();
        dirtyDishesRef.current = restoredDishes;
        setDirtyDishes(restoredDishes);

        const restoredPantry = loadStoredPantry();
        pantryRef.current = restoredPantry;
        setPantry(restoredPantry);

        const restoredRecipes = loadStoredKnownRecipes();
        knownRecipesRef.current = restoredRecipes;
        setKnownRecipes(restoredRecipes);

        const restoredGardeningKit = loadStoredBoolean(STORAGE_KEYS.HAS_GARDENING_KIT, false);
        hasGardeningKitRef.current = restoredGardeningKit;
        setHasGardeningKit(restoredGardeningKit);

        const restoredFishingKit =
          loadStoredBoolean(STORAGE_KEYS.HAS_FISHING_KIT, false) ||
          restoredFurniture.some((f) => f.type === 'fishing_rod');
        hasFishingKitRef.current = restoredFishingKit;
        setHasFishingKit(restoredFishingKit);

        const restoredToolkit = loadStoredBoolean(STORAGE_KEYS.HAS_TOOLKIT, false);
        hasToolkitRef.current = restoredToolkit;
        setHasToolkit(restoredToolkit);

        const restoredStarterSeeds = loadStoredStarterSeeds();
        starterSeedsRef.current = restoredStarterSeeds;
        setStarterSeeds(restoredStarterSeeds);

        const restoredSeedInventory = loadStoredSeedInventory();
        seedInventoryRef.current = restoredSeedInventory;
        setSeedInventory(restoredSeedInventory);

        const restoredBills = loadStoredHouseBills();
        houseBillStateRef.current = restoredBills;
        setHouseBillState(restoredBills);

        const restoredMailbox = loadStoredMailbox(restoredPet.name);
        mailboxStateRef.current = restoredMailbox;
        setMailboxState(restoredMailbox);
        const restoredTrash = loadStoredTrashCycleState();
        trashCycleRef.current = restoredTrash;
        setTrashCycle(restoredTrash);
        setTrashPestKind(null);
        setPhoneHubOpen(false);
        setHomeVisitor(null);
        homeVisitorRef.current = null;
        homeVisitorPosRef.current = null;
        setHomeVisitorModalId(null);
        const restoredResidents = loadStoredCityResidents();
        cityResidentsRef.current = restoredResidents;
        setCityResidents(restoredResidents);
        const restoredCareers = loadStoredCareerProgress();
        const checkedCareers = evaluateCareerDailyCycle(restoredCareers, Date.now());
        careerProgressRef.current = checkedCareers.state;
        setCareerProgress(checkedCareers.state);
        setCareerCelebrationBanner(null);
        setCareerDismissalNotice(
          checkedCareers.firedNotice ?? checkedCareers.state.lastDismissalNotice ?? null
        );
        const restoredMemoryEngine = loadStoredPetMemoryEngine();
        petMemoryEngineRef.current = restoredMemoryEngine;
        setPetMemoryEngine(restoredMemoryEngine);
        const restoredAttendants = buildCafeteriaAttendantsFromResidents(
          restoredResidents.residents
        );
        cafeteriaAttendantsRef.current = restoredAttendants;
        setCafeteriaAttendants(restoredAttendants);
        activeCareerTrackRef.current = (() => {
          try {
            const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_CAREER_TRACK);
            return raw && raw in CAREER_TRACK_DEFINITIONS ? (raw as CareerHubId) : null;
          } catch {
            return null;
          }
        })();
        setCafeteriaEventOpen(isCafeteriaEventOpen(Date.now()));
        setActiveParkOuting(null);
        activeParkOutingRef.current = null;
        lastContextualGreetingRef.current = null;

        const restoredWishes = loadStoredDailyWishes(
          restoredPet,
          restoredFurniture,
          restoredDishes,
          restoredGardeningKit
        );
        dailyWishesRef.current = restoredWishes;
        setDailyWishes(restoredWishes);
        setRepairModal({ open: false, furnitureId: null, initialMode: 'choice' });

        const restoredArtworks = loadStoredArray<ArtworkEntry>(STORAGE_KEYS.ARTWORKS, []);
        artworksRef.current = restoredArtworks;
        setArtworks(restoredArtworks);

        const restoredDiscoveries = loadStoredArray<DiscoveryEntry>(
          STORAGE_KEYS.DISCOVERIES,
          []
        );
        discoveriesRef.current = restoredDiscoveries;
        setDiscoveries(restoredDiscoveries);

        setDiaryEntries(loadStoredArray<DiaryEntry>(STORAGE_KEYS.DIARY, []));
        setChatMessages(loadStoredArray<ChatMessage>(STORAGE_KEYS.CHAT, []));

        const savedAccs = loadStoredArray<AccessoryStyle>(
          STORAGE_KEYS.UNLOCKED_ACCESSORIES,
          []
        ).filter((a) => VALID_ACCESSORIES.has(a) && a !== 'none');
        if (
          restoredPet.appearance.accessory &&
          restoredPet.appearance.accessory !== 'none' &&
          !savedAccs.includes(restoredPet.appearance.accessory)
        ) {
          savedAccs.push(restoredPet.appearance.accessory);
        }
        setUnlockedAccessories(savedAccs);
        setEquippedAccessory(restoredPet.appearance.accessory);

        const restoredPetCd = loadStoredTimestamp(
          STORAGE_KEYS.PET_COOLDOWN_END,
          STORAGE_KEYS.LEGACY_LAST_PET,
          SOCIAL_COOLDOWN_MS
        );
        petCooldownEndRef.current = restoredPetCd;
        setPetCooldownEndTime(restoredPetCd);

        const restoredPraiseCd = loadStoredTimestamp(
          STORAGE_KEYS.PRAISE_COOLDOWN_END,
          STORAGE_KEYS.LEGACY_LAST_PRAISE,
          SOCIAL_COOLDOWN_MS
        );
        praiseCooldownEndRef.current = restoredPraiseCd;
        setPraiseCooldownEndTime(restoredPraiseCd);

        const restoredSoccerCd = loadStoredTimestamp(
          STORAGE_KEYS.SOCCER_COOLDOWN_END,
          STORAGE_KEYS.LEGACY_LAST_SOCCER,
          SOCCER_COOLDOWN_MS
        );
        soccerCooldownEndRef.current = restoredSoccerCd;
        setSoccerCooldownEndTime(restoredSoccerCd);

        const restoredLakeCd = loadStoredTimestamp(STORAGE_KEYS.LAKE_COOLDOWN_END);
        lakeCooldownEndRef.current = restoredLakeCd;
        setLakeCooldownEndTime(restoredLakeCd);

        fishingCooldownEndRef.current = loadStoredTimestamp(
          STORAGE_KEYS.FISHING_COOLDOWN_END
        );
        basketballCooldownEndRef.current = loadStoredTimestamp(
          STORAGE_KEYS.BASKETBALL_COOLDOWN_END
        );
        arcadeCooldownEndRef.current = loadStoredTimestamp(
          STORAGE_KEYS.ARCADE_COOLDOWN_END
        );
        guitarCooldownEndRef.current = loadStoredTimestamp(
          STORAGE_KEYS.GUITAR_COOLDOWN_END
        );
        const restoredTvCd = loadStoredTimestamp(STORAGE_KEYS.TV_COOLDOWN_END);
        tvCooldownEndRef.current = restoredTvCd;
        setTvCooldownEndTime(restoredTvCd);
        setEspressoCooldownEndTime(
          loadStoredTimestamp(STORAGE_KEYS.ESPRESSO_COOLDOWN_END)
        );
        const restoredLockpickCd = loadStoredTimestamp(STORAGE_KEYS.DIARY_LOCKPICK_COOLDOWN_END);
        diaryLockpickCooldownEndRef.current = restoredLockpickCd;
        setDiaryLockpickCooldownEndTime(restoredLockpickCd);
        setDiaryLockpickLastFailed(false);
        setQuickGigCharges(readQuickGigCharges());
        setQuickGigHourlyCap(readQuickGigHourlyCap());
        try {
          const streakRaw = localStorage.getItem(STORAGE_KEYS.FREE_WILL_STREAK);
          const n = streakRaw ? Number(streakRaw) : 0;
          freeWillStreakRef.current =
            Number.isFinite(n) && n >= 0 ? Math.min(2, Math.floor(n)) : 0;
        } catch {
          freeWillStreakRef.current = 0;
        }
        sinkComplaintEndRef.current = loadStoredTimestamp(
          STORAGE_KEYS.SINK_COMPLAINT_COOLDOWN_END
        );

        setSocialBattery(readSocialBattery());
        syncHappinessAndBoosts(Date.now(), false);

        const volRaw = localStorage.getItem(SOUND_VOLUME_STORAGE_KEY);
        if (
          volRaw === 'mute' ||
          volRaw === 'low' ||
          volRaw === 'medium' ||
          volRaw === 'high'
        ) {
          soundFx.setVolumeLevel(volRaw);
          setVolumeLevel(soundFx.getVolumeLevel());
          setIsMuted(soundFx.isMuted());
        }
        const rainRaw = localStorage.getItem(RAIN_SOUND_STORAGE_KEY);
        const restoredRain = rainRaw !== '0' && rainRaw !== 'false';
        soundFx.setRainSoundEnabled(restoredRain);
        setRainSoundEnabled(soundFx.isRainSoundEnabled());

        const restoredTutorials = loadDismissedTutorials();
        dismissedTutorialsRef.current = restoredTutorials;
        setDismissedTutorials(restoredTutorials);
        sessionShownTutorialsRef.current.clear();

        setHudStats({
          name: restoredPet.name,
          gender: restoredPet.gender,
          playerName: restoredPet.playerName ?? '',
          playerGender: restoredPet.playerGender ?? 'homem',
          age: restoredPet.age ?? 2,
          initialTemperament: restoredPet.initialTemperament,
          petTypeLabel: restoredPet.petTypeLabel,
          creatorTraits: restoredPet.creatorTraits ?? [],
          hunger: restoredPet.hunger,
          energy: restoredPet.energy,
          mentalEnergy: restoredPet.mentalEnergy,
          hygiene: restoredPet.hygiene,
          health: restoredPet.health,
          inspiration: restoredPet.inspiration,
          affinity: restoredPet.affinity,
          socialNeed: restoredPet.socialNeed ?? 78,
          chatResistance: restoredPet.chatResistance ?? 0,
          diaryApologyStatus: getPetDiaryApologyMeta(restoredPet).status,
          diaryApologyBlockedUntil: getPetDiaryApologyMeta(restoredPet).blockedUntil,
          bathroomUrgency: restoredPet.bathroomUrgency ?? 12,
          traits: { ...restoredPet.traits },
          personalityCounters: sanitizePersonalityCounters(restoredPet.personalityCounters),
          mood: describePetMood(restoredPet),
          workCount: restoredPet.workCount,
          state: restoredPet.state,
          skills: sanitizePetSkills(restoredPet.skills),
          careerXp: restoredPet.careerXp ?? 0,
          careerLevel: restoredPet.careerLevel ?? 1,
          happinessPoints: restoredPet.happinessPoints ?? 0,
          boostProgressionOrder:
            restoredPet.boostProgressionOrder ??
            buildPetBoostProgressionOrder(restoredPet),
          unlockedHappinessRewards: [
            ...(restoredPet.unlockedHappinessRewards ?? []),
          ],
          workStartTime: restoredPet.workStartTime,
          workDurationMs: restoredPet.workDurationMs,
          workEndTime: restoredPet.workEndTime,
          activeWorkReward: restoredPet.activeWorkReward,
          activeWorkXp: restoredPet.activeWorkXp,
          activeWorkLabel: restoredPet.activeWorkLabel,
          grumpyTimer: restoredPet.grumpyTimer ?? 0,
          embarrassedTimer: restoredPet.embarrassedTimer ?? 0,
          recentEvents: [...restoredPet.recentEvents],
          shortTermMemories: sanitizeShortTermMemories(restoredPet.shortTermMemories),
        });

        cameraRef.current = {
          x: restoredPet.x,
          y: restoredPet.y,
          zoom: 1,
          targetZoom: 1,
          rotation: 0,
          targetRotation: 0,
          follow: true,
        };
        cameraRotationDegRef.current = 0;
        setCameraRotationDegState(0);
        setCameraZoomState(1);
        setCameraFollowsPet(true);
        setSelectedFurnitureId(null);
        actionQueueRef.current = [];
        setActionQueue([]);
        activeSinkActionRef.current = null;
        activeGardenActionRef.current = null;
        setEaselModalOpen(false);
        setCollabOpen(false);
        setCreatorState({ open: false, canCancel: true });
        setOfflineNotice(null);
        soundFx.playArtworkReady();
        addFloatingNotice(
          restoredPet.x,
          restoredPet.y - 36,
          '💾 Save Point restaurado!',
          '#059669'
        );
        triggerHudBubble(
          `Oi! Save de ${restoredPet.name} carregado com sucesso!`,
          'speech'
        );

        return {
          ok: true,
          message: `Save de ${restoredPet.name} restaurado com sucesso!`,
        };
      } catch {
        return {
          ok: false,
          message: 'Não foi possível ler o arquivo .json selecionado.',
        };
      }
    },
    [addFloatingNotice, syncHappinessAndBoosts, triggerHudBubble]
  );

  const handleOpenGallery = () => {
    setHasUnreadGallery(false);
    setGalleryOpen(true);
  };

  const handleResetForNewPet = () => {
    cancelPlacementOrSeed();
    setSelectedFurnitureId(null);
    setActiveTutorialTopicId(null);
    activeTutorialTopicIdRef.current = null;
    setChatOpen(false);
    setProfileOpen(false);
    setWishesOpen(false);
    setShopOpen(false);
    setWorkGateOpen(false);
    setQuickGigOpen(false);
    setMailboxOpen(false);
    setGalleryOpen(false);
    setFridgeModalId(null);
    setCookingStoveId(null);
    setActiveCookingSession(null);
    setRepairModal({ open: false, furnitureId: null, initialMode: 'choice' });
    setLakeActionOpen(false);
    setPenaltyOpen(false);
    setFishingOpen(false);
    setBasketballOpen(false);
    setFlappyOpen(false);
    setRhythmSession(null);
    setInventoryOpen(false);
    setBookshelfModalId(null);
    setAchievementsOpen(false);
    setEaselModalOpen(false);
    setCollabOpen(false);
    setCleaningMessId(null);
    setCleaningMessSnapshot(null);
    setTvChannelModalId(null);
    activeTvChannelRef.current = null;
    setRingingPhoneCall(null);
    ringingPhoneCallRef.current = null;
    setAnsweredPhoneCall(null);
    setPhoneCallModalOpen(false);
    setInventoryInitialCategory(null);
    setBuildMode(false);
    setSocialOpen(false);
    setSocialFocusResidentId(null);
    setActiveParkOuting(null);
    activeParkOutingRef.current = null;
    setVisitingHouseId(null);
    setHomePartnerModalId(null);
    homePartnerPosRef.current = null;
    setActiveScene('home');
    setPetCityLocation('home');
    petCityLocationRef.current = 'home';
    setCityMapPetPos({ x: CITY_HOUSES[0].doorX, y: CITY_HOUSES[0].doorY });
    returningHomeFromGateRef.current = false;
    setSeedPickerPlotId(null);
    pendingGateCityMapRef.current = false;
    actionQueueRef.current = [];
    setActionQueue([]);
    activeSinkActionRef.current = null;
    activeGardenActionRef.current = null;
    recentCompletedWishKindsRef.current = [];
    wishCycleRefillAtRef.current = 0;
    setDiaryModal({ open: false, furnitureId: null, phase: 'choice' });
    setDiarySneakInfo(null);
    diarySneakOpenedAtRef.current = 0;
    lastDiarySleepTickAtRef.current = 0;
    lastDiarySneakClosedAtRef.current = 0;
    lastDiarySleepElapsedRef.current = 0;
    diarySleepDisturbanceBonusRef.current = 0;
    diaryCaughtCooldownUntilRef.current = 0;
    diaryCaughtSeqRef.current = null;
    setDiaryCaughtApproaching(false);
    setDiaryLockpickOpen(false);
    setDiaryLockpickCooldownEndTime(0);
    diaryLockpickCooldownEndRef.current = 0;
    setDiaryLockpickLastFailed(false);
    const freshCareers = createInitialCareerProgress();
    careerProgressRef.current = freshCareers;
    setCareerProgress(freshCareers);
    setCareerCelebrationBanner(null);
    setCareerDismissalNotice(null);
    const freshMemoryEngine = createInitialPetMemoryEngine();
    petMemoryEngineRef.current = freshMemoryEngine;
    setPetMemoryEngine(freshMemoryEngine);
    const freshAttendants = createInitialCafeteriaAttendants();
    cafeteriaAttendantsRef.current = freshAttendants;
    setCafeteriaAttendants(freshAttendants);
    activeCareerTrackRef.current = null;

    try {
      for (const key of Object.values(STORAGE_KEYS)) {
        localStorage.removeItem(key);
      }
      localStorage.removeItem('quickGigCooldownEndTime');
      localStorage.removeItem(QUICK_GIG_CHARGES_STORAGE_KEY);
      localStorage.removeItem(QUICK_GIG_HOURLY_CAP_STORAGE_KEY);
      localStorage.removeItem(HAPPINESS_DECAY_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }

    setAiOfflineMode(false);
    aiOfflineModeRef.current = false;
    setAiOfflineModeState(false);
    setTimeScale(1);
    setCreatorState({ open: true, canCancel: false });
  };

  const selectedFurniture = furniture.find((f) => f.id === selectedFurnitureId) ?? null;
  const indoorPotCooldownSec =
    selectedFurniture && isIndoorPotFurniture(selectedFurniture.type)
      ? Math.max(
          0,
          Math.ceil(
            ((indoorPotCooldownRef.current[selectedFurniture.id] ?? 0) - Date.now()) / 1000
          )
        )
      : 0;
  const movingFurnitureItem = movingFurnitureId
    ? furniture.find((f) => f.id === movingFurnitureId) ?? null
    : null;
  const editActiveType = placingType ?? movingFurnitureItem?.type ?? null;
  const snappedEditDraft = editDraftPos
    ? snapToGridCenter(editDraftPos.x, editDraftPos.y)
    : null;
  const canConfirmEdit = Boolean(
    editActiveType &&
      snappedEditDraft &&
      canPlaceFurniture(
        snappedEditDraft.x,
        snappedEditDraft.y,
        FURNITURE_CATALOG[editActiveType].radius,
        furniture,
        movingFurnitureId ?? undefined,
        editActiveType,
        houseTier,
        editRotation
      )
  );
  const hasFridge = furniture.some((f) => isFridgeFurniture(f.type));
  const fridgeTotalCount = getTotalFridgeItems(fridgeInventory);
  const hasFoodInFridge = hasFridge && fridgeTotalCount > 0;
  const activeFridgeForModal = fridgeModalId
    ? furniture.find((f) => f.id === fridgeModalId && isFridgeFurniture(f.type)) ?? null
    : null;
  const activeStoveForModal = cookingStoveId
    ? furniture.find((f) => f.id === cookingStoveId && isStoveFurniture(f.type)) ?? null
    : null;
  const activeTvForModal = tvChannelModalId
    ? furniture.find((f) => f.id === tvChannelModalId && isTvFurniture(f.type)) ?? null
    : null;
  const activeMessForModal = cleaningMessId
    ? messes.find((m) => m.id === cleaningMessId) ?? cleaningMessSnapshot
    : null;
  const activeCleaningFurniture = cleaningFurnitureId
    ? furniture.find((f) => f.id === cleaningFurnitureId) ?? null
    : null;
  const activeBathroomMenuFurniture = bathroomMenuId
    ? furniture.find((f) => f.id === bathroomMenuId) ?? null
    : null;
  const activeRepairFurniture = repairModal.furnitureId
    ? furniture.find((f) => f.id === repairModal.furnitureId) ?? null
    : null;
  const cookingLevel = getSkillProgress(hudStats.skills.culinaria).level;
  const criatividadeLevel = getSkillProgress(hudStats.skills.criatividade).level;
  const pescaLevel = getSkillProgress(hudStats.skills.pesca).level;
  const hasProRod = furniture.some((f) => f.type === 'fishing_rod');
  const hasComputer = furniture.some((f) => isComputerFurniture(f.type));
  const hasMiniLab = furniture.some((f) => isMiniLabFurniture(f.type));
  const hasUnpaidBill = Boolean(
    houseBillState.currentBill && !houseBillState.currentBill.paid
  );
  const billDueSoon = isBillDueSoon(houseBillState.currentBill);
  const unreadMailCount = mailboxState.letters.filter(
    (l) => !l.read || (!l.claimed && Boolean(l.reward))
  ).length;
  const wateredIndoorPotsNow = furniture.filter(
    (f) => isIndoorPotFurniture(f.type) && Date.now() < (indoorPotCooldownRef.current[f.id] ?? 0)
  ).length;
  const wateredGardenPlotsNow = gardenPlots.filter((p) => p.watered).length;
  const houseComfort = computeHouseComfortIndex({
    furniture,
    houseTier,
    roomFloors,
    messCount: messes.length,
    dirtyDishes,
    wateredIndoorPotsCount: wateredIndoorPotsNow,
    wateredGardenPlotsCount: wateredGardenPlotsNow,
    unlockedHappinessRewards: hudStats.unlockedHappinessRewards,
  });
  const hasRepairBoost = hasHappinessBoost(
    hudStats.unlockedHappinessRewards,
    'olho_clinico_reforma'
  );
  const hasMarketDiscountBoost = hasHappinessBoost(
    hudStats.unlockedHappinessRewards,
    'farejador_ofertas'
  );
  const hasReformDiscountBoost = hasRepairBoost;
  const hasLuckyBoost = hasHappinessBoost(
    hudStats.unlockedHappinessRewards,
    'sorte_grande_bairro'
  );
  const hasEnergySaverBoost = hasHappinessBoost(
    hudStats.unlockedHappinessRewards,
    'ritmo_corrida_leve'
  );
  const hasBookshelf = furniture.some((f) => isBookshelfFurniture(f.type));
  const activeBookshelfForModal = bookshelfModalId
    ? furniture.find((f) => f.id === bookshelfModalId && isBookshelfFurniture(f.type)) ?? null
    : null;
  const completedBooksCount = countCompletedBooks(bookProgress);
  const achievementsUnlockedCount = ACHIEVEMENT_CATALOG.filter((a) =>
    Boolean(achievements[a.id])
  ).length;
  const combinedInventorySeeds: Record<SeedType, number> = {
    carrot: (seedInventory.carrot || 0) + (starterSeeds.carrot || 0),
    tomato: (seedInventory.tomato || 0) + (starterSeeds.tomato || 0),
    sunflower: seedInventory.sunflower || 0,
    golden: seedInventory.golden || 0,
  };
  const inventoryCategoryCounts = getInventoryCategoryCounts({
    ownedFurniture: ownedFurnitureInventory,
    floorVouchers,
    fridgeInventory,
    pantryInventory: pantry,
    seeds: combinedInventorySeeds,
    bookProgress,
    hasToolkit,
    hasGardeningKit,
    hasFishingKit,
    ownedAccessoryCount: unlockedAccessories.filter((a) => a !== 'none').length,
  });
  const inventoryTotalCount =
    inventoryCategoryCounts.moveis +
    inventoryCategoryCounts.construcao +
    inventoryCategoryCounts.alimentos +
    inventoryCategoryCounts.livros_instrumentos;
  const canRedeemWish = false;

  const parkMoodEmotion: PetMoodEmotion =
    hudStats.embarrassedTimer > 0
      ? 'envergonhado'
      : hudStats.grumpyTimer > 0 || hudStats.affinity < 20 || hudStats.hunger < 20
        ? 'bravo'
        : hudStats.affinity < 40 ||
            hudStats.hygiene < 25 ||
            hudStats.mentalEnergy < 30 ||
            hudStats.energy < 20
          ? 'emburrado'
          : hudStats.affinity >= 75 &&
              hudStats.hunger >= 50 &&
              hudStats.energy >= 40 &&
              hudStats.hygiene >= 40 &&
              hudStats.mentalEnergy >= 45
            ? 'feliz'
            : 'neutro';

  const handleParkBenchRest = () => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      return { ok: false, notice: 'Pet trabalhando agora!', color: '#D97706' };
    }
    pet.secondsWithoutAttention = 0;
    pet.energy = Math.min(100, pet.energy + 10);
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 15);
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.0);
    if (pet.grumpyTimer > 0) pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 6);
    soundFx.playPlace();
    const msg = '🪑 Que brisa gostosa aqui no banco do parque!';
    pet.bubbleText = msg;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.8;
    triggerHudBubble(msg, 'speech');
    setHudStats((prev) => ({
      ...prev,
      energy: pet.energy,
      mentalEnergy: pet.mentalEnergy,
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    return { ok: true, notice: '+10% Energia · +15% Diversão', color: '#B45309' };
  };

  const handleParkContemplateLake = () => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      return { ok: false, notice: 'Pet trabalhando agora!', color: '#D97706' };
    }
    pet.secondsWithoutAttention = 0;
    pet.inspiration = Math.min(100, pet.inspiration + 15);
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 10);
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.0);
    applyTraitGain(pet, 'curioso', 1);
    soundFx.playWater();
    const msg = '🌉 Olhar o lago da ponte me deu ótimas ideias!';
    pet.bubbleText = msg;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.8;
    triggerHudBubble(msg, 'speech');
    setHudStats((prev) => ({
      ...prev,
      inspiration: pet.inspiration,
      mentalEnergy: pet.mentalEnergy,
      traits: { ...pet.traits },
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    return { ok: true, notice: '+15 Inspiração · +10% Diversão', color: '#0369A1' };
  };

  const handleParkPlayTrail = () => {
    const pet = petRef.current;
    if (pet.state === 'WORKING') {
      return { ok: false, notice: 'Pet trabalhando agora!', color: '#D97706' };
    }
    if (pet.energy < 10) {
      return {
        ok: false,
        notice: '⚡ Energia baixa para correr na trilha! Descanse no banco.',
        color: '#DC2626',
      };
    }
    const trailFunGain = hasHappinessBoost(pet, 'charme_natural_passeio')
      ? Math.round(16 * 1.15)
      : 16;
    const trailEnergyLoss = hasHappinessBoost(pet, 'ritmo_corrida_leve') ? 6 : 8;
    pet.secondsWithoutAttention = 0;
    pet.mentalEnergy = Math.min(100, pet.mentalEnergy + trailFunGain);
    pet.health = Math.min(100, pet.health + 10);
    pet.energy = Math.max(0, pet.energy - trailEnergyLoss);
    pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 4);
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);
    applyTraitGain(pet, 'curioso', 1);
    soundFx.playCheer();
    const msg = '🌳 Passear na trilha verde do parque renova minhas energias!';
    pet.bubbleText = msg;
    pet.bubbleKind = 'speech';
    pet.bubbleTimer = 4.8;
    triggerHudBubble(msg, 'speech');
    setHudStats((prev) => ({
      ...prev,
      mentalEnergy: pet.mentalEnergy,
      health: pet.health,
      energy: pet.energy,
      hygiene: pet.hygiene,
      traits: { ...pet.traits },
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);
    completeWish('park_outing');
    return {
      ok: true,
      notice: `+${trailFunGain}% Diversão · +10% Saúde · -${trailEnergyLoss}% Energia · -4% Higiene`,
      color: '#047857',
    };
  };

  const handleSyncResidentWindows = useCallback(() => {
    const synced = syncCityResidentsWindows(cityResidentsRef.current, Date.now());
    if (synced.changed) {
      cityResidentsRef.current = synced.nextState;
      setCityResidents(synced.nextState);
    }
  }, []);

  const handleGreetParkResident = useCallback(
    (residentId: string) => {
      const pet = petRef.current;
      const res = applyResidentGreeting(
        cityResidentsRef.current,
        residentId,
        pet.name,
        Date.now(),
        adultModeRef.current,
        pet.unlockedHappinessRewards
      );
      if (res.nextState !== cityResidentsRef.current) {
        cityResidentsRef.current = res.nextState;
        setCityResidents(res.nextState);
      }
      if (res.inCooldown && res.resident) {
        if (res.insistedPenalized) {
          soundFx.playStartle();
          applyResidentSocialOutcomeToPet(pet, {
            residentName: res.resident.name,
            tone: 'hostile',
            petMentalDelta: -2,
            petAffinityDelta: -0.3,
            petHappinessDelta: 0,
            milestoneTitle: res.unlockedMilestone?.title,
            adultMode: adultModeRef.current,
          });
          if (res.unlockedMilestone) {
            setSocialMilestoneBanner(res.unlockedMilestone);
            if (res.unlockedMilestone.id === 'inimigo') {
              soundFx.playStartle();
            }
            recordPetMemoryFact({
              category: 'outing',
              text: `${pet.name} alcançou o marco "${res.unlockedMilestone.title}" com ${res.unlockedMilestone.residentName}!`,
              tags: ['marco_social', res.unlockedMilestone.id, res.unlockedMilestone.residentName],
            });
          }
          setHudStats((prev) => ({
            ...prev,
            mentalEnergy: pet.mentalEnergy,
            socialNeed: pet.socialNeed ?? 78,
            affinity: pet.affinity,
            grumpyTimer: pet.grumpyTimer ?? 0,
            mood: describePetMood(pet),
            recentEvents: [...pet.recentEvents],
          }));
          persistPetSnapshot(pet);
          triggerHudBubble(`💢 ${res.resident.name}: "${res.speechLine}"`, 'speech');
          return {
            ok: false,
            playerLine: res.playerLine,
            speechLine: res.speechLine,
            axisDeltas: res.axisDeltas,
            firstContact: false,
            inCooldown: true,
            insistedPenalized: true,
            message: res.message,
          };
        }
        triggerHudBubble(`💬 ${res.resident.name}: "${res.speechLine}"`, 'speech');
        return {
          ok: false,
          playerLine: res.playerLine,
          speechLine: res.speechLine,
          axisDeltas: res.axisDeltas,
          firstContact: false,
          inCooldown: true,
          insistedPenalized: false,
          message: res.message,
        };
      }
      pet.secondsWithoutAttention = 0;
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.8);
      pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + (res.firstContact ? 16 : 12));
      if (res.firstContact) {
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 4);
      }
      soundFx.playPlace();
      if (res.resident) {
        const bubble = res.firstContact
          ? `👋 Oi ${res.resident.name}! Prazer te conhecer!`
          : `👋 Oi de novo, ${res.resident.name}!`;
        triggerHudBubble(bubble, 'speech');
      }
      setHudStats((prev) => ({
        ...prev,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      return {
        ok: true,
        playerLine: res.playerLine,
        speechLine: res.speechLine,
        axisDeltas: res.axisDeltas,
        firstContact: res.firstContact,
      };
    },
    [persistPetSnapshot, recordPetMemoryFact, triggerHudBubble]
  );

  const handleBuyParkIceCream = useCallback(
    (residentId: string, item: IceCreamMenuItem) => {
      const pet = petRef.current;
      if (pet.state === 'WORKING') {
        return {
          ok: false,
          message: 'Não é possível concluir compras durante o expediente/turno ativo.',
        };
      }
      const itemPrice = getDiscountedMarketPrice(
        item.price,
        hasHappinessBoost(pet, 'farejador_ofertas')
      );
      if (coinsRef.current < itemPrice) {
        return {
          ok: false,
          message: `Moedas insuficientes! Você precisa de ${itemPrice} moedas.`,
        };
      }

      const nextCoins = coinsRef.current - itemPrice;
      coinsRef.current = nextCoins;
      setCoins(nextCoins);

      pet.secondsWithoutAttention = 0;
      pet.hunger = Math.min(100, pet.hunger + item.hungerGain);
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + item.mentalGain);
      pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 10);
      pet.inspiration = Math.min(100, pet.inspiration + item.inspirationGain);
      pet.happinessPoints = (pet.happinessPoints ?? 0) + item.happinessGain;
      pet.lifetimeHappinessPoints =
        (pet.lifetimeHappinessPoints ?? 0) + item.happinessGain;
      pet.unlockedHappinessRewards = getActiveHappinessRewards(
        pet.happinessPoints,
        pet.boostProgressionOrder
      );
      pet.bathroomUrgency = Math.min(100, (pet.bathroomUrgency ?? 0) + 6);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.4);
      applyAffinityGain(pet, item.affinityGain);

      const purchaseRes = applyResidentIceCreamPurchase(
        cityResidentsRef.current,
        residentId,
        item,
        pet.name,
        Date.now()
      );
      cityResidentsRef.current = purchaseRes.nextState;
      setCityResidents(purchaseRes.nextState);

      soundFx.playCheer();
      const msg = `${item.emoji} Que delícia de ${item.name}! Refrescou o passeio!`;
      triggerHudBubble(msg, 'speech');
      setHudStats((prev) => ({
        ...prev,
        hunger: pet.hunger,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        inspiration: pet.inspiration,
        happinessPoints: pet.happinessPoints ?? 0,
        unlockedHappinessRewards: [...(pet.unlockedHappinessRewards ?? [])],
        bathroomUrgency: pet.bathroomUrgency ?? 0,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);

      return {
        ok: true,
        message: `${item.emoji} ${item.name} saboreado! (+${item.hungerGain}🍖 · +${item.mentalGain}🎉 · +${item.happinessGain}✨)`,
        speechLine: purchaseRes.speechLine,
      };
    },
    [applyAffinityGain, persistPetSnapshot, triggerHudBubble]
  );

  const handleResidentSocialAction = useCallback(
    (residentId: string, actionId: CityResidentSocialActionId) => {
      const pet = petRef.current;
      const res = applyResidentSocialAction(
        cityResidentsRef.current,
        residentId,
        actionId,
        pet.name,
        adultModeRef.current,
        Date.now(),
        getPetSocialReadinessContext(pet)
      );
      if (!res.ok) {
        if (res.nextState !== cityResidentsRef.current) {
          cityResidentsRef.current = res.nextState;
          setCityResidents(res.nextState);
        }
        if (res.inCooldown && res.resident) {
          if (res.insistedPenalized) {
            soundFx.playStartle();
            applyResidentSocialOutcomeToPet(pet, {
              residentName: res.resident.name,
              tone: 'hostile',
              petMentalDelta: res.petMentalDelta,
              petAffinityDelta: res.petAffinityDelta,
              petHappinessDelta: res.petHappinessDelta,
              milestoneTitle: res.unlockedMilestone?.title,
              adultMode: adultModeRef.current,
            });
            if (res.unlockedMilestone) {
              setSocialMilestoneBanner(res.unlockedMilestone);
              if (res.unlockedMilestone.id === 'inimigo') {
                soundFx.playStartle();
              }
              recordPetMemoryFact({
                category: 'outing',
                text: `${pet.name} alcançou o marco "${res.unlockedMilestone.title}" com ${res.unlockedMilestone.residentName}!`,
                tags: ['marco_social', res.unlockedMilestone.id, res.unlockedMilestone.residentName],
              });
            }
            setHudStats((prev) => ({
              ...prev,
              mentalEnergy: pet.mentalEnergy,
              socialNeed: pet.socialNeed ?? 78,
              affinity: pet.affinity,
              grumpyTimer: pet.grumpyTimer ?? 0,
              mood: describePetMood(pet),
              recentEvents: [...pet.recentEvents],
            }));
            persistPetSnapshot(pet);
            triggerHudBubble(`💢 ${res.resident.name}: "${res.speechLine}"`, 'speech');
          } else {
            triggerHudBubble(`💬 ${res.resident.name}: "${res.speechLine}"`, 'speech');
          }
        }
        return {
          ok: false,
          message: res.message,
          playerLine: res.playerLine,
          speechLine: res.speechLine,
          axisDeltas: res.axisDeltas,
          tone: res.tone,
          inCooldown: res.inCooldown,
          insistedPenalized: res.insistedPenalized,
        };
      }

      cityResidentsRef.current = res.nextState;
      setCityResidents(res.nextState);
      pet.secondsWithoutAttention = 0;

      applyResidentSocialOutcomeToPet(pet, {
        residentName: res.resident?.name ?? 'Morador',
        tone: res.tone,
        petMentalDelta: res.petMentalDelta,
        petAffinityDelta: res.petAffinityDelta,
        petHappinessDelta: res.petHappinessDelta,
        milestoneTitle: res.unlockedMilestone?.title,
        curtirADoisAccepted: Boolean(res.curtirScene),
        adultMode: adultModeRef.current,
      });

      if (res.curtirScene) {
        soundFx.playCheer();
        setCurtirADoisScene(res.curtirScene);
        recordPetMemoryFact({
          category: 'outing',
          text: `${pet.name} e ${res.curtirScene.residentName} viveram o momento especial "Curtir a Dois"!`,
          tags: ['romance', 'curtir_a_dois', res.curtirScene.residentName],
        });
      } else if (res.tone === 'hostile') {
        soundFx.playStartle();
      } else if (res.tone === 'romantic' || res.tone === 'compliment') {
        soundFx.playCheer();
      } else {
        soundFx.playPlace();
      }

      if (res.unlockedMilestone) {
        setSocialMilestoneBanner(res.unlockedMilestone);
        if (res.unlockedMilestone.id === 'inimigo') {
          soundFx.playStartle();
        } else {
          soundFx.playPromotion();
        }
        recordPetMemoryFact({
          category: 'outing',
          text: `${pet.name} alcançou o marco "${res.unlockedMilestone.title}" com ${res.unlockedMilestone.residentName}!`,
          tags: ['marco_social', res.unlockedMilestone.id, res.unlockedMilestone.residentName],
        });
      }

      if (res.resident) {
        const bubblePrefix = res.curtirScene
          ? '💘'
          : res.tone === 'romantic'
            ? '💘'
            : res.tone === 'funny'
              ? '😂'
              : res.tone === 'compliment'
                ? '🌟'
                : res.tone === 'hostile'
                  ? '💢'
                  : '💬';
        triggerHudBubble(`${bubblePrefix} ${res.resident.name}: "${res.speechLine}"`, 'speech');
      }

      setHudStats((prev) => ({
        ...prev,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        energy: pet.energy,
        affinity: pet.affinity,
        happinessPoints: pet.happinessPoints ?? 0,
        unlockedHappinessRewards: [...(pet.unlockedHappinessRewards ?? [])],
        traits: { ...pet.traits },
        grumpyTimer: pet.grumpyTimer ?? 0,
        mood: describePetMood(pet),
        recentEvents: [...pet.recentEvents],
      }));
      persistPetSnapshot(pet);

      return {
        ok: true,
        message: res.message,
        playerLine: res.playerLine,
        speechLine: res.speechLine,
        axisDeltas: res.axisDeltas,
        tone: res.tone,
      };
    },
    [persistPetSnapshot, recordPetMemoryFact, triggerHudBubble]
  );

  const handleInviteResidentOuting = useCallback(
    (residentId: string, mode: ParkOutingMode) => {
      const pet = petRef.current;
      const synced = syncCityResidentsWindows(cityResidentsRef.current, Date.now());
      if (synced.changed) {
        cityResidentsRef.current = synced.nextState;
        setCityResidents(synced.nextState);
      }
      const target = synced.nextState.residents.find((r) => r.id === residentId);
      if (!target) {
        return { ok: false, message: 'Morador não encontrado.' };
      }

      const status = getResidentParkStatus(target, new Date());
      const check = canInviteResidentForOuting(
        target,
        status,
        mode,
        pet.state === 'WORKING'
      );
      if (!check.ok) {
        return {
          ok: false,
          message: check.reason ?? 'Não foi possível convidar agora.',
        };
      }

      const outing: ActiveParkOuting = {
        residentId: target.id,
        mode,
        startedAt: Date.now(),
        activitiesDone: [],
        affinityEarned: 0,
      };
      activeParkOutingRef.current = outing;
      setActiveParkOuting(outing);
      setSelectedFurnitureId(null);
      setPetCityLocation('parque');
      petCityLocationRef.current = 'parque';
      switchActiveScene('park');
      completeWish('park_outing');

      pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 10);
      soundFx.playCheer();
      const msg =
        mode === 'date'
          ? `💘 ${target.name} aceitou seu convite para um Encontro no Parque!`
          : `🎉 ${target.name} topou dar um Rolê no Parque com vocês!`;
      triggerHudBubble(msg, 'speech');
      setHudStats((prev) => ({
        ...prev,
        socialNeed: pet.socialNeed ?? 78,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);

      return { ok: true, message: msg };
    },
    [completeWish, persistPetSnapshot, triggerHudBubble]
  );

  const handleInviteCohabitation = useCallback(
    (residentId: string) => {
      const pet = petRef.current;
      const res = moveResidentIntoPlayerHouse(
        cityResidentsRef.current,
        residentId,
        houseTierRef.current,
        pet.name,
        Date.now()
      );
      if (!res.ok || !res.resident) {
        return {
          ok: false,
          message: res.message,
          speechLine: res.speechLine,
        };
      }

      cityResidentsRef.current = res.nextState;
      setCityResidents(res.nextState);
      const spawn = getRandomIndoorWalkablePoint(houseTierRef.current);
      homePartnerPosRef.current = {
        x: spawn.x,
        y: spawn.y,
        targetX: spawn.x,
        targetY: spawn.y,
        pauseSec: 2.5,
        walkCycle: 0,
        isMoving: false,
        lookX: 0,
        lookY: 0.4,
      };
      pet.secondsWithoutAttention = 0;
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 18);
      pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 24);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 3.5);
      applyAffinityGain(pet, 4);
      soundFx.playCheer();
      triggerHudBubble(res.message, 'speech');
      recordPetMemoryFact({
        category: 'outing',
        text: `${res.resident.name} mudou-se para a Casa do ${pet.name} para morarem juntos!`,
        tags: ['morar_junto', res.resident.name],
      });
      setHudStats((prev) => ({
        ...prev,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        affinity: pet.affinity,
        mood: describePetMood(pet),
        recentEvents: [...pet.recentEvents],
      }));
      persistPetSnapshot(pet);

      return {
        ok: true,
        message: res.message,
        speechLine: res.speechLine,
      };
    },
    [applyAffinityGain, persistPetSnapshot, triggerHudBubble]
  );

  const handleParkOutingActivity = useCallback(
    (activity: ParkOutingActivityId) => {
      const pet = petRef.current;
      const outing = activeParkOutingRef.current;
      if (!outing) {
        return { ok: false, message: 'Nenhum rolê ou encontro ativo no momento.' };
      }
      if (pet.state === 'WORKING') {
        return {
          ok: false,
          message: 'Aguarde o fim do turno ativo antes de realizar atividades juntos.',
        };
      }

      if (activity === 'ice_cream') {
        const vendor = cityResidentsRef.current.residents.find(
          (r) => r.role === 'sorveteiro'
        );
        const nowDate = new Date();
        if (vendor && vendor.id === outing.residentId) {
          return {
            ok: false,
            message: `${vendor.name} está acompanhando você no passeio agora, então o carrinho está fechado.`,
          };
        }
        if (!vendor || !isVendorOnCartSchedule(vendor, nowDate)) {
          return {
            ok: false,
            message:
              'Carrinho de sorvetes fechado agora (funciona 09h–18h, exceto dia de folga do sorveteiro).',
          };
        }
        const sharedPrice = getDiscountedMarketPrice(
          14,
          hasHappinessBoost(pet, 'farejador_ofertas')
        );
        if (coinsRef.current < sharedPrice) {
          return {
            ok: false,
            message: `Moedas insuficientes! Tomar sorvete juntos custa ${sharedPrice} moedas.`,
          };
        }
        const nextCoins = coinsRef.current - sharedPrice;
        coinsRef.current = nextCoins;
        setCoins(nextCoins);
        pet.hunger = Math.min(100, pet.hunger + 16);
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 18);
        pet.happinessPoints = (pet.happinessPoints ?? 0) + 12;
        pet.lifetimeHappinessPoints = (pet.lifetimeHappinessPoints ?? 0) + 12;
        pet.unlockedHappinessRewards = getActiveHappinessRewards(
          pet.happinessPoints,
          pet.boostProgressionOrder
        );
        pet.bathroomUrgency = Math.min(100, (pet.bathroomUrgency ?? 0) + 6);
      } else if (activity === 'trail_bridge') {
        const trailFun = hasHappinessBoost(pet, 'charme_natural_passeio')
          ? Math.round(14 * 1.15)
          : 14;
        const trailEnergyLoss = hasHappinessBoost(pet, 'ritmo_corrida_leve') ? 4 : 6;
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + trailFun);
        pet.health = Math.min(100, pet.health + 10);
        pet.energy = Math.max(0, pet.energy - trailEnergyLoss);
      } else {
        const outingFun = hasHappinessBoost(pet, 'charme_natural_passeio')
          ? Math.round(12 * 1.15)
          : 12;
        pet.mentalEnergy = Math.min(100, pet.mentalEnergy + outingFun);
        pet.energy = Math.min(100, pet.energy + 8);
      }

      const res = applyParkOutingActivity(
        cityResidentsRef.current,
        outing.residentId,
        outing.mode,
        activity,
        pet.name,
        Date.now(),
        pet.unlockedHappinessRewards
      );
      cityResidentsRef.current = res.nextState;
      setCityResidents(res.nextState);

      pet.secondsWithoutAttention = 0;
      pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 18);
      pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.5);
      applyAffinityGain(pet, res.affinityGain);

      const updatedActivities = outing.activitiesDone.includes(activity)
        ? outing.activitiesDone
        : [...outing.activitiesDone, activity];
      const nextOuting: ActiveParkOuting = {
        ...outing,
        activitiesDone: updatedActivities,
        affinityEarned: outing.affinityEarned + res.affinityGain,
      };
      activeParkOutingRef.current = nextOuting;
      setActiveParkOuting(nextOuting);

      completeWish('park_outing');
      soundFx.playCheer();
      if (res.unlockedMilestone) {
        setSocialMilestoneBanner(res.unlockedMilestone);
        if (res.unlockedMilestone.id === 'inimigo') {
          soundFx.playStartle();
        } else {
          soundFx.playPromotion();
        }
      }
      if (res.resident) {
        triggerHudBubble(
          `${outing.mode === 'date' ? '💘' : '🎉'} ${res.resident.name}: "${res.speechLine}"`,
          'speech'
        );
      }

      setHudStats((prev) => ({
        ...prev,
        hunger: pet.hunger,
        energy: pet.energy,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        health: pet.health,
        happinessPoints: pet.happinessPoints ?? 0,
        unlockedHappinessRewards: [...(pet.unlockedHappinessRewards ?? [])],
        bathroomUrgency: pet.bathroomUrgency ?? 0,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);

      return {
        ok: true,
        message: `${outing.mode === 'date' ? '💘' : '🎉'} ${res.deltaSummary}`,
      };
    },
    [applyAffinityGain, completeWish, persistPetSnapshot, triggerHudBubble]
  );

  const handleFinishParkOuting = useCallback(() => {
    const pet = petRef.current;
    const outing = activeParkOutingRef.current;
    if (!outing) {
      return { ok: false, message: 'Nenhum passeio ativo para encerrar.' };
    }

    const done = completeParkOutingSession(
      cityResidentsRef.current,
      outing,
      pet.name,
      Date.now()
    );
    cityResidentsRef.current = done.nextState;
    setCityResidents(done.nextState);
    activeParkOutingRef.current = null;
    setActiveParkOuting(null);

    applyAffinityGain(pet, 2);
    pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + 12);
    completeWish('park_outing');
    soundFx.playPlace();
    if (done.unlockedMilestone) {
      setSocialMilestoneBanner(done.unlockedMilestone);
      if (done.unlockedMilestone.id === 'inimigo') {
        soundFx.playStartle();
      } else {
        soundFx.playPromotion();
      }
    }

    const message = done.resident
      ? `👋 ${outing.mode === 'date' ? 'Encontro' : 'Rolê'} com ${done.resident.name} concluído! (${done.bonusSummary})`
      : '👋 Passeio encerrado com sucesso!';
    if (done.resident) {
      recordPetMemoryFact({
        category: 'outing',
        text: `${outing.mode === 'date' ? 'Encontro' : 'Rolê no Parque'} com ${done.resident.name}.`,
        tags: ['passeio', done.resident.name],
      });
    }
    triggerHudBubble(message, 'speech');

    setHudStats((prev) => ({
      ...prev,
      affinity: pet.affinity,
      socialNeed: pet.socialNeed ?? 78,
      mood: describePetMood(pet),
    }));
    persistPetSnapshot(pet);

    return { ok: true, message };
  }, [applyAffinityGain, completeWish, persistPetSnapshot, triggerHudBubble]);

  const completeTrashDisposal = useCallback(
    (clearedPests: boolean) => {
      const pet = petRef.current;
      const resetTrash: TrashCycleState = {
        activeSecondsAccumulated: 0,
        indoorFull: false,
        totalEmptiedCount: (trashCycleRef.current.totalEmptiedCount ?? 0) + 1,
      };
      trashCycleRef.current = resetTrash;
      setTrashCycle(resetTrash);
      persistTrashCycleState(resetTrash);

      pet.carryingTrashBag = false;
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + (clearedPests ? 6 : 3));
      if (clearedPests) {
        pet.hygiene = Math.min(100, (pet.hygiene ?? 100) + 6);
        const nextCoins = coinsRef.current + 12;
        coinsRef.current = nextCoins;
        setCoins(nextCoins);
        soundFx.playCheer();
        addFloatingNotice(
          OUTDOOR_TRASH.x,
          OUTDOOR_TRASH.y - 30,
          '🧹 Pragas espantadas! +12🪙 · +6% Higiene',
          '#059669'
        );
        if (hasHappinessBoost(pet, 'radar_pragas_bagunca')) {
          awardSkillXp('mecanica', Math.round(5 * 1.4), OUTDOOR_TRASH);
        }
        triggerHudBubble('Ufa! Lixo descartado e calçada limpinha!', 'speech');
      } else {
        soundFx.playPlace();
        addFloatingNotice(
          OUTDOOR_TRASH.x,
          OUTDOOR_TRASH.y - 26,
          '🗑️ Lixo colocado na lixeira da frente!',
          '#059669'
        );
        triggerHudBubble('🗑️ Lixo levado para fora certinho!', 'speech');
      }
      incrementPersonalityCounter(pet, 'cleaningAndRepairs', 1);
      setHudStats((prev) => ({
        ...prev,
        hygiene: pet.hygiene,
        mentalEnergy: pet.mentalEnergy,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
    },
    [addFloatingNotice, persistPetSnapshot, triggerHudBubble]
  );
  completeTrashDisposalRef.current = completeTrashDisposal;

  const handleOutgoingCallChat = useCallback(
    (residentId: string) => {
      const pet = petRef.current;
      const result = evaluateOutgoingPhoneCall(
        cityResidentsRef.current,
        residentId,
        'chat',
        pet.name,
        Date.now()
      );
      if (result.nextState !== cityResidentsRef.current) {
        cityResidentsRef.current = result.nextState;
        setCityResidents(result.nextState);
      }
      if (result.petMentalDelta !== 0) {
        pet.mentalEnergy = Math.max(0, Math.min(100, pet.mentalEnergy + result.petMentalDelta));
      }
      if (result.petAffinityDelta > 0) {
        applyAffinityGain(pet, result.petAffinityDelta);
      }
      if (result.answered) {
        pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + (result.accepted ? 14 : 6));
      }
      if (result.accepted) {
        soundFx.playCheer();
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);
      } else {
        soundFx.playPlace();
      }
      setHudStats((prev) => ({
        ...prev,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      return result;
    },
    [applyAffinityGain, persistPetSnapshot]
  );

  const handleOutgoingCallInviteVisit = useCallback(
    (residentId: string) => {
      const pet = petRef.current;
      const result = evaluateOutgoingPhoneCall(
        cityResidentsRef.current,
        residentId,
        'invite_visit',
        pet.name,
        Date.now()
      );
      if (result.nextState !== cityResidentsRef.current) {
        cityResidentsRef.current = result.nextState;
        setCityResidents(result.nextState);
      }
      if (result.petMentalDelta !== 0) {
        pet.mentalEnergy = Math.max(0, Math.min(100, pet.mentalEnergy + result.petMentalDelta));
      }
      if (result.petAffinityDelta > 0) {
        applyAffinityGain(pet, result.petAffinityDelta);
      }
      if (result.answered) {
        pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + (result.accepted ? 18 : 6));
      }
      if (result.answered && result.accepted && result.resident) {
        const visitorState: HomeVisitorState = {
          residentId: result.resident.id,
          arrivedAt: Date.now(),
          expiresAt: Date.now() + 8 * 60 * 1000,
        };
        homeVisitorRef.current = visitorState;
        setHomeVisitor(visitorState);
        const spawn = getRandomIndoorWalkablePoint(houseTierRef.current);
        homeVisitorPosRef.current = {
          x: spawn.x,
          y: spawn.y,
          targetX: spawn.x,
          targetY: spawn.y,
          pauseSec: 2.0,
          walkCycle: 0,
          isMoving: false,
          lookX: 0,
          lookY: 0.4,
        };
        soundFx.playCheer();
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.8);
        triggerHudBubble(
          `🏠 ${result.resident.name} chegou para visitar nossa casa!`,
          'speech'
        );
      } else {
        soundFx.playPlace();
      }
      setHudStats((prev) => ({
        ...prev,
        mentalEnergy: pet.mentalEnergy,
        socialNeed: pet.socialNeed ?? 78,
        affinity: pet.affinity,
        mood: describePetMood(pet),
      }));
      persistPetSnapshot(pet);
      return result;
    },
    [applyAffinityGain, persistPetSnapshot, triggerHudBubble]
  );

  const handleDismissHomeVisitor = useCallback(() => {
    const cur = homeVisitorRef.current;
    const res = cur
      ? cityResidentsRef.current.residents.find((r) => r.id === cur.residentId)
      : null;
    homeVisitorRef.current = null;
    homeVisitorPosRef.current = null;
    setHomeVisitor(null);
    setHomeVisitorModalId(null);
    soundFx.playPlace();
    if (res) {
      triggerHudBubble(`👋 Até a próxima, ${res.name}!`, 'speech');
    }
  }, [triggerHudBubble]);

  const handleEnterParkScene = useCallback(() => {
    const pet = petRef.current;
    const rolled = rollParkTouristVisitor(cityResidentsRef.current, Date.now(), {
      name: pet.name,
      catalogId: undefined,
    });
    if (rolled.nextState !== cityResidentsRef.current) {
      cityResidentsRef.current = rolled.nextState;
      setCityResidents(rolled.nextState);
    }
    setSelectedFurnitureId(null);
    setPetCityLocation('parque');
    petCityLocationRef.current = 'parque';
    switchActiveScene('park');
    completeWish('park_outing');
    if (rolled.spawnedTourist) {
      triggerHudBubble(
        `🧳 Olha só! ${rolled.spawnedTourist.name} está visitando o parque hoje!`,
        'speech'
      );
    }
  }, [completeWish, switchActiveScene, triggerHudBubble]);

  const handleNeighborReachedPark = useCallback((residentId: string) => {
    const next = applyNeighborWalkToParkOverride(
      cityResidentsRef.current,
      residentId,
      Date.now()
    );
    cityResidentsRef.current = next;
    setCityResidents(next);
  }, []);

  return (
    <div className="fixed inset-0 w-full h-[100dvh] overflow-hidden select-none bg-[#1E1A16]">
      {activeScene === 'home' && (
        <TopHud
          petName={hudStats.name}
          onChangePetName={handleChangePetName}
          playerName={hudStats.playerName}
          playerGender={hudStats.playerGender}
          onChangePlayerProfile={handleChangePlayerProfile}
          coins={coins}
          timeOfDay={timeOfDay}
          weather={weather}
          clockText={clockText}
          timeScale={timeScale}
          onChangeTimeScale={setTimeScale}
          cameraFollowsPet={cameraFollowsPet}
          onCenterOnPet={handleCenterOnPet}
          galleryTotalCount={artworks.length + discoveries.length}
          hasUnreadGallery={hasUnreadGallery}
          onOpenGallery={handleOpenGallery}
          onResetNewPet={handleResetForNewPet}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          volumeLevel={volumeLevel}
          onChangeVolumeLevel={handleChangeVolumeLevel}
          rainSoundEnabled={rainSoundEnabled}
          onToggleRainSound={handleToggleRainSound}
          onExportSave={handleExportSave}
          onImportSave={handleImportSave}
          adultMode={adultMode}
          onToggleAdultMode={() => setAdultMode((prev) => !prev)}
          actionQueue={topHudQueueItems}
          onCancelQueuedAction={handleCancelQueuedAction}
          showActionQueue={activeScene === 'home'}
          cameraZoom={cameraZoomState}
          minCameraZoom={MIN_CAMERA_ZOOM}
          maxCameraZoom={MAX_CAMERA_ZOOM}
          cameraRotationDeg={cameraRotationDegState}
          onZoomIn={handleCameraZoomIn}
          onZoomOut={handleCameraZoomOut}
          onRotateLeft={handleCameraRotateLeft}
          onRotateRight={handleCameraRotateRight}
          buildMode={buildMode}
          onToggleBuildMode={handleToggleBuildMode}
          isWorking={hudStats.state === 'WORKING'}
          activeWorkLabel={hudStats.activeWorkLabel}
          workStartTime={hudStats.workStartTime}
          workDurationMs={hudStats.workDurationMs}
          workEndTime={hudStats.workEndTime}
          activeWorkReward={hudStats.activeWorkReward}
          activeWorkXp={hudStats.activeWorkXp}
          onAbandonWorkEarly={handleAbandonWorkEarly}
          cafeteriaOpen={cafeteriaEventOpen}
          aiOfflineMode={aiOfflineMode}
          onToggleAiOfflineMode={handleToggleAiOfflineMode}
          dismissedTutorials={dismissedTutorials}
          onResetTutorials={handleResetTutorials}
        />
      )}

      {activeScene === 'home' &&
        petCityLocation !== 'home' &&
        !shopOpen &&
        !workGateOpen &&
        !quickGigOpen &&
        hudStats.state !== 'WORKING' && (
          <div
            role="status"
            className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] left-1/2 -translate-x-1/2 z-[22] w-[min(28rem,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1rem))] bg-[#FAF7F2]/96 backdrop-blur-md border-2 border-sky-400 text-[#2B2520] rounded-2xl px-3.5 py-2 shadow-xl flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <span className="font-semibold text-sky-950 truncate">
              🏙️ <strong>{hudStats.name}</strong> está na cidade (
              {petCityLocation === 'mercado'
                ? 'Mercadinho'
                : petCityLocation === 'cafeteria'
                  ? 'Cafeteria'
                  : petCityLocation === 'loja_moveis'
                    ? 'Loja de Móveis'
                    : petCityLocation === 'loja_instrumentos'
                      ? 'Loja de Instrumentos'
                      : petCityLocation === 'parque'
                        ? 'Parque'
                        : petCityLocation === 'prefeitura'
                          ? 'Prefeitura'
                          : petCityLocation === 'laboratorio'
                            ? 'Laboratório'
                            : 'Vizinhança'}
              )
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={openCityScene}
                className="px-2.5 py-1.5 rounded-xl bg-sky-700 text-white text-[11px] font-bold hover:bg-sky-800 cursor-pointer"
              >
                🗺️ Voltar para a Cidade
              </button>
              <button
                type="button"
                onClick={handleReturnHomeFromCity}
                className="px-2.5 py-1.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-[11px] font-bold hover:bg-[#3D352E] cursor-pointer"
              >
                🏠 Chamar p/ Casa
              </button>
            </div>
          </div>
        )}

      {ringingPhoneCall && !phoneCallModalOpen && activeScene === 'home' && (
        <div
          role="status"
          className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] left-1/2 -translate-x-1/2 z-[54] w-[min(24rem,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1rem))] bg-rose-50/98 backdrop-blur-md border-2 border-rose-400 text-[#2B2520] rounded-2xl px-4 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-2.5 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-lg animate-bounce">☎️</span>
            <div className="min-w-0">
              <p className="font-bold text-rose-900 truncate">Telefone tocando!</p>
              <p className="text-[11px] text-rose-800 truncate">{ringingPhoneCall.caller}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleIgnorePhoneCall()}
              className="px-2.5 py-1.5 rounded-xl bg-white border border-rose-200 text-[#4A4036] font-semibold hover:bg-rose-100 cursor-pointer"
            >
              Ignorar
            </button>
            <button
              type="button"
              onClick={() => {
                const now = Date.now();
                if (now < modalActionCooldownUntilRef.current) return;
                modalActionCooldownUntilRef.current = now + 1000;
                handleAnswerPhoneCall();
              }}
              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700 cursor-pointer"
            >
              Atender
            </button>
          </div>
        </div>
      )}

      <WishesPanel
        isOpen={wishesOpen}
        onClose={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setWishesOpen(false);
        }}
        wishes={dailyWishes}
        happinessPoints={hudStats.happinessPoints}
        unlockedRewards={hudStats.unlockedHappinessRewards}
        boostProgressionOrder={hudStats.boostProgressionOrder}
      />

      {promotionBanner && (
        <div
          role="status"
          className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] left-1/2 -translate-x-1/2 z-[56] w-[min(28rem,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1rem))] bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-400 text-[#2B2520] rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3"
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
              🎉 Promoção na Carreira!
            </p>
            <p className="text-sm font-display font-bold text-[#2B2520]">
              Nível {promotionBanner.level}: {promotionBanner.title} ({Math.round(promotionBanner.payMultiplier * 100)}% pagamento)
            </p>
            {promotionBanner.level === 2 && (
              <p className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                🏠 Planta liberada na Loja: +1 ampliação (Casa 1 Quarto).
              </p>
            )}
            {promotionBanner.level === 3 && (
              <p className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                🏠 Planta liberada na Loja: +1 nova ampliação (Cozinha Separada).
              </p>
            )}
            {promotionBanner.level === 4 && (
              <p className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                🏠 Planta completa liberada na Loja: os 3 últimos pedaços (Casa Grande)!
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setPromotionBanner(null)}
            className="px-2.5 py-1 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer shrink-0"
          >
            Legal!
          </button>
        </div>
      )}

      {achievementToast && (
        <div
          role="status"
          className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] right-[max(0.75rem,env(safe-area-inset-right))] sm:right-[max(1.5rem,env(safe-area-inset-right))] z-[57] max-w-[min(24rem,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1.5rem))] bg-gradient-to-r from-amber-50 to-yellow-50 border-2 border-amber-400 text-[#2B2520] rounded-2xl px-4 py-3 shadow-2xl flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
              🏆 Conquista Desbloqueada!
            </p>
            <p className="text-xs sm:text-sm font-display font-bold text-[#2B2520] truncate">
              {achievementToast.emoji} {achievementToast.title}
            </p>
            {achievementToast.rewardCoins > 0 && (
              <p className="text-[11px] font-semibold text-amber-900">
                +{achievementToast.rewardCoins} 🪙 de recompensa
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              const now = Date.now();
              if (now < modalActionCooldownUntilRef.current) return;
              modalActionCooldownUntilRef.current = now + 1000;
              setAchievementToast(null);
              setAchievementsOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
          >
            Ver
          </button>
        </div>
      )}

      <PetRadialMenu
        isOpen={petRadialMenu.open}
        openedAtTimestamp={petRadialMenu.openedAtTimestamp}
        petName={hudStats.name}
        screenX={petRadialMenu.screenX}
        screenY={petRadialMenu.screenY}
        isGrumpy={hudStats.affinity < 26}
        lastPetTime={petCooldownEndTime}
        lastPraiseTime={praiseCooldownEndTime}
        petCooldownMs={SOCIAL_COOLDOWN_MS}
        praiseCooldownMs={
          hudStats.affinity < 26 ? PRAISE_GRUMPY_COOLDOWN_MS : SOCIAL_COOLDOWN_MS
        }
        onPet={() => {
          setPetRadialMenu((prev) => ({ ...prev, open: false }));
          performPetting('menu');
        }}
        onPraise={() => {
          setPetRadialMenu((prev) => ({ ...prev, open: false }));
          performPraise();
        }}
        onChat={() => {
          setPetRadialMenu((prev) => ({ ...prev, open: false }));
          if (!chatOpen) {
            handleToggleChat();
          }
        }}
        onClose={() => setPetRadialMenu((prev) => ({ ...prev, open: false }))}
      />

      {offlineNotice && (
        <div
          role="status"
          className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] left-1/2 -translate-x-1/2 z-30 w-[min(28rem,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1rem))] max-h-[60dvh] overflow-y-auto bg-[#FAF7F2]/96 backdrop-blur-md border border-[#DFD5C5] text-[#2B2520] rounded-2xl px-4 py-3.5 shadow-xl flex flex-wrap sm:flex-nowrap items-start gap-3 text-xs"
        >
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-sm text-[#2B2520]">
                Enquanto você estava fora ({offlineNotice.hoursAway}h)
              </span>
              {offlineNotice.affinityLoss > 0 && (
                <span className="px-2 py-0.5 rounded-lg bg-rose-100 text-rose-800 font-bold text-[11px] tabular-nums">
                  -{offlineNotice.affinityLoss} Afinidade
                </span>
              )}
            </div>
            <p className="text-[#5C5044] leading-relaxed">{offlineNotice.summary}</p>
          </div>
          <button
            type="button"
            onClick={() => setOfflineNotice(null)}
            className="px-2.5 py-1.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] font-semibold hover:bg-[#3D352E] cursor-pointer shrink-0"
          >
            Entendi
          </button>
        </div>
      )}

      {soccerCooldownBanner && (
        <div
          role="status"
          className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] left-1/2 -translate-x-1/2 z-[52] max-w-[calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1rem)] bg-[#FAF7F2]/96 backdrop-blur-md border border-[#DFD5C5] text-[#2B2520] rounded-2xl px-4 py-2.5 shadow-lg text-xs font-semibold tabular-nums text-center"
        >
          {soccerCooldownBanner}
        </div>
      )}

      {kitNoticeBanner && (
        <div
          role="status"
          className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] left-1/2 -translate-x-1/2 z-[53] w-[min(28rem,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1rem))] bg-amber-50/98 backdrop-blur-md border-2 border-amber-400 text-[#2B2520] rounded-2xl px-4 py-2.5 shadow-xl flex items-center justify-between gap-3 text-xs font-semibold"
        >
          <span className="leading-snug">{kitNoticeBanner}</span>
          <button
            type="button"
            onClick={() => setKitNoticeBanner(null)}
            className="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 cursor-pointer shrink-0"
          >
            Entendi
          </button>
        </div>
      )}

      {apiErrorBanner && (
        <div
          role="alert"
          className="fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] right-[max(0.75rem,env(safe-area-inset-right))] z-[55] max-w-[min(24rem,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1.5rem))] bg-rose-50 border border-rose-200 text-rose-900 rounded-2xl px-4 py-3 shadow-lg flex items-start gap-3 text-xs"
        >
          <div className="flex-1 leading-relaxed">{apiErrorBanner}</div>
          <button
            type="button"
            onClick={() => setApiErrorBanner(null)}
            className="text-rose-700 font-semibold hover:underline cursor-pointer shrink-0"
          >
            Fechar
          </button>
        </div>
      )}

      <div ref={sceneViewportRef} className="w-full h-full">
        {activeScene === 'park' ? (
        <ParkScene
          petName={hudStats.name}
          appearance={petRef.current.appearance}
          moodEmotion={parkMoodEmotion}
          bubbleText={null}
          energy={hudStats.energy}
          coins={coins}
          careerXp={hudStats.careerXp}
          hasFishingKit={hasFishingKit}
          isWorking={hudStats.state === 'WORKING'}
          workStartTime={hudStats.workStartTime}
          workDurationMs={hudStats.workDurationMs}
          workEndTime={hudStats.workEndTime}
          activeWorkReward={hudStats.activeWorkReward}
          activeWorkXp={hudStats.activeWorkXp}
          activeWorkLabel={hudStats.activeWorkLabel}
          houseTier={houseTier}
          adultMode={adultMode}
          hasMarketDiscountBoost={hasMarketDiscountBoost}
          residents={cityResidents.residents}
          households={cityResidents.households}
          activeOuting={activeParkOuting}
          onSyncResidentWindows={handleSyncResidentWindows}
          onGreetResident={handleGreetParkResident}
          onSocialAction={handleResidentSocialAction}
          onInviteOuting={handleInviteResidentOuting}
          onInviteCohabitation={handleInviteCohabitation}
          onOutingActivity={handleParkOutingActivity}
          onFinishOuting={handleFinishParkOuting}
          onBuyIceCream={handleBuyParkIceCream}
          onStartIceCreamQuickGig={handleStartIceCreamQuickGig}
          onSelectIceCreamWorkGig={handleSelectIceCreamWorkGig}
          onAbandonWorkEarly={handleAbandonWorkEarly}
          onBackHome={handleReturnHomeFromCity}
          onOpenCityMap={() => {
            const parqueLm = CITY_LANDMARKS.find((l) => l.id === 'parque');
            if (parqueLm) {
              setCityMapPetPos({ x: parqueLm.doorX, y: parqueLm.doorY });
            }
            setPetCityLocation('parque');
            petCityLocationRef.current = 'parque';
            openCityScene();
          }}
          onBenchRest={handleParkBenchRest}
          onContemplateLake={handleParkContemplateLake}
          onPlayGreenTrail={handleParkPlayTrail}
          onOpenFishingFromPark={() => startLakeFishing({ x: 1142.5, y: 262.5 })}
          onOpenSocial={() => handleOpenSocialHub(null)}
          onOpenResidentInSocial={(residentId) => handleOpenSocialHub(residentId)}
          timeOfDay={timeOfDay}
          weather={weather}
        />
      ) : activeScene === 'city' ? (
        <CityMapModal
          isOpen
          onClose={() => switchActiveScene('home')}
          petName={hudStats.name}
          petAppearance={petRef.current.appearance}
          equippedAccessory={equippedAccessory}
          energy={hudStats.energy}
          careerXp={hudStats.careerXp}
          isWorking={hudStats.state === 'WORKING'}
          workStartTime={hudStats.workStartTime}
          workDurationMs={hudStats.workDurationMs}
          workEndTime={hudStats.workEndTime}
          activeWorkReward={hudStats.activeWorkReward}
          activeWorkXp={hudStats.activeWorkXp}
          activeWorkLabel={hudStats.activeWorkLabel}
          hasGardeningKit={hasGardeningKit}
          hasFishingKit={hasFishingKit}
          houseTier={houseTier}
          adultMode={adultMode}
          hasMarketDiscountBoost={hasMarketDiscountBoost}
          coins={coins}
          residents={cityResidents.residents}
          households={cityResidents.households}
          cafeteriaAttendants={cafeteriaAttendants}
          activeOutingResidentId={activeParkOuting?.residentId ?? null}
          onSyncResidentWindows={handleSyncResidentWindows}
          onGreetResident={handleGreetParkResident}
          onSocialAction={handleResidentSocialAction}
          onInviteOuting={handleInviteResidentOuting}
          onBuyIceCream={handleBuyParkIceCream}
          onStartIceCreamQuickGig={handleStartIceCreamQuickGig}
          onSelectIceCreamWorkGig={handleSelectIceCreamWorkGig}
          onAbandonWorkEarly={handleAbandonWorkEarly}
          initialPetPos={cityMapPetPos}
          onPetMapPosChange={(pos, placeId) => {
            setCityMapPetPos(pos);
            setPetCityLocation(placeId);
            petCityLocationRef.current = placeId;
            if (placeId !== 'home' && petRef.current.state !== 'WORKING') {
              const gateSpawn = getGateExitSpawn();
              petRef.current.x = gateSpawn.x;
              petRef.current.y = gateSpawn.y;
              petRef.current.path = [];
              petRef.current.vx = 0;
              petRef.current.vy = 0;
              gateSwingUntilRef.current = Date.now() + 1400;
            }
          }}
          onGoHome={handleReturnHomeFromCity}
          onEnterPark={handleEnterParkScene}
          onOpenShop={(venue, tab) => {
            setShopVenue(venue);
            setShopInitialTab(tab);
            setShopOpen(true);
          }}
          onOpenWorkContext={(ctx) => {
            setVisitingHouseId(null);
            setWorkContext(ctx);
            setWorkGateOpen(true);
          }}
          onVisitNeighborHouse={(houseId) => {
            setSelectedFurnitureId(null);
            setVisitingHouseId(houseId);
            setPetCityLocation('bairro');
            petCityLocationRef.current = 'bairro';
            switchActiveScene('neighbor_house');
          }}
          onInviteCohabitation={handleInviteCohabitation}
          onOpenResidentInSocial={(residentId) => handleOpenSocialHub(residentId)}
          timeOfDay={timeOfDay}
          weather={weather}
          onNeighborReachedPark={handleNeighborReachedPark}
          careerProgress={careerProgress}
        />
      ) : activeScene === 'neighbor_house' && visitingHouseId ? (
        (() => {
          const targetHouse = CITY_HOUSES.find((h) => h.id === visitingHouseId);
          if (!targetHouse) return null;
          return (
            <NeighborHouseScene
              house={targetHouse}
              petName={hudStats.name}
              appearance={petRef.current.appearance}
              moodEmotion={parkMoodEmotion}
              energy={hudStats.energy}
              coins={coins}
              careerXp={hudStats.careerXp}
              isWorking={hudStats.state === 'WORKING'}
              workStartTime={hudStats.workStartTime}
              workDurationMs={hudStats.workDurationMs}
              workEndTime={hudStats.workEndTime}
              activeWorkReward={hudStats.activeWorkReward}
              activeWorkXp={hudStats.activeWorkXp}
              activeWorkLabel={hudStats.activeWorkLabel}
              houseTier={houseTier}
              adultMode={adultMode}
              hasMarketDiscountBoost={hasMarketDiscountBoost}
              residents={cityResidents.residents}
              households={cityResidents.households}
              activeOutingResidentId={activeParkOuting?.residentId ?? null}
              onSyncResidentWindows={handleSyncResidentWindows}
              onGreetResident={handleGreetParkResident}
              onSocialAction={handleResidentSocialAction}
              onInviteOuting={handleInviteResidentOuting}
              onInviteCohabitation={handleInviteCohabitation}
              onBuyIceCream={handleBuyParkIceCream}
              onStartIceCreamQuickGig={handleStartIceCreamQuickGig}
              onSelectIceCreamWorkGig={handleSelectIceCreamWorkGig}
              onAbandonWorkEarly={handleAbandonWorkEarly}
              onBackToCityMap={openCityScene}
              onBackHome={handleReturnHomeFromCity}
              onOpenResidentInSocial={(residentId) => handleOpenSocialHub(residentId)}
            />
          );
        })()
      ) : (
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            hoverWorldRef.current = null;
            hoveredFurnitureIdRef.current = null;
            hoveredMessIdRef.current = null;
            hoveredPlotIdRef.current = null;
            hoveredGateRef.current = false;
            hoveredMailboxRef.current = false;
            hoveredOutdoorTrashRef.current = false;
            hoveredPondRef.current = false;
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            cancelPlacementOrSeed();
          }}
          onWheel={handleWheel}
          className={`w-full h-full block touch-none ${
            placingType || movingFurnitureId || activeSeedToPlant
              ? 'cursor-crosshair'
              : 'cursor-grab active:cursor-grabbing'
          }`}
        />
      )}
      </div>

      {sceneTransition?.hasSnapshot && (
        <canvas
          ref={transitionOverlayCanvasRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[15] w-full h-[100dvh]"
        />
      )}

      <ChatDrawer
        isOpen={chatOpen}
        onToggleOpen={handleToggleChat}
        petName={hudStats.name}
        gender={hudStats.gender}
        initialTemperament={hudStats.initialTemperament}
        mood={hudStats.mood}
        affinity={hudStats.affinity}
        traits={hudStats.traits}
        skills={hudStats.skills}
        careerXp={hudStats.careerXp}
        happinessPoints={hudStats.happinessPoints}
        unlockedHappinessRewards={hudStats.unlockedHappinessRewards}
        boostProgressionOrder={hudStats.boostProgressionOrder}
        onRedeemHappinessReward={handleRedeemHappinessReward}
        socialBattery={socialBattery.energy}
        socialBatteryMax={SOCIAL_BATTERY_MAX}
        socialBatteryNextRechargeMs={socialBattery.nextRechargeMs}
        messages={chatMessages}
        isSending={chatSending}
        errorMessage={chatError}
        onDismissError={() => setChatError(null)}
        onSendMessage={handleSendChatMessage}
        bottomBarCollapsed={false}
        hasBottomBanner={Boolean(
          selectedFurniture || placingType || movingFurnitureId || activeSeedToPlant
        )}
        equippedAccessory={equippedAccessory}
        unlockedAccessories={unlockedAccessories}
        onSelectAccessory={handleEquipAccessory}
        hideFloatingLauncher
        chatResistance={hudStats.chatResistance}
        diaryApologyStatus={hudStats.diaryApologyStatus}
        diaryApologyBlockedUntil={hudStats.diaryApologyBlockedUntil}
        isGrumpy={hudStats.grumpyTimer > 0}
      />

      {activeScene === 'home' && !chatOpen && screenApproach && (() => {
        const dockedTop = Boolean(
          shopOpen ||
            chatOpen ||
            profileOpen ||
            mailboxOpen ||
            workGateOpen ||
            socialOpen ||
            galleryOpen ||
            repairModal.open ||
            cleaningMessId ||
            tvChannelModalId ||
            fridgeModalId ||
            cookingStoveId ||
            lakeActionOpen ||
            quickGigOpen ||
            easelModalOpen ||
            collabOpen ||
            dishwashingOpen ||
            billMinigameOpen ||
            plantCareTargetLabel
        );
        const hasBottomBanner = Boolean(
          selectedFurniture || placingType || movingFurnitureId || activeSeedToPlant
        );
        const bathFixture =
          screenApproach.reason === 'dirty_bath_fourth_wall'
            ? furniture.find((f) => isBathFixtureFurniture(f.type) && !f.isBroken) ?? null
            : null;
        const headerBadge =
          screenApproach.mode === 'tok_tok_idle'
            ? `🪟 ${hudStats.name} bateu na tela`
            : screenApproach.reason === 'diary_caught'
              ? `📖💢 ${hudStats.name} te pegou no flagra!`
              : screenApproach.reason === 'overspending_fourth_wall'
                ? `💸 ${hudStats.name} tá de olho nas moedas`
                : screenApproach.reason === 'dirty_bath_fourth_wall'
                  ? `🫧 ${hudStats.name} quer banho agora`
                  : screenApproach.reason === 'reactive_speech'
                    ? `💬 ${hudStats.name} falou com você`
                    : `💬 ${hudStats.name} se aproximou`;

        return (
          <div
            role="dialog"
            aria-live="polite"
            aria-label={`Fala de ${hudStats.name}`}
            className={`pointer-events-none fixed inset-x-0 flex justify-center px-3 ${
              dockedTop
                ? 'top-16 sm:top-20 z-[55]'
                : hasBottomBanner
                  ? 'bottom-[224px] sm:bottom-[216px] lg:bottom-[178px] z-[19]'
                  : 'bottom-[132px] sm:bottom-[134px] lg:bottom-[92px] z-[19]'
            }`}
          >
            <div
              className={`relative max-w-[min(430px,92vw)] rounded-3xl px-4 py-3 sm:px-5 sm:py-3.5 border-2 shadow-[0_16px_36px_rgba(27,22,18,0.28)] transition-all duration-200 ${
                screenApproach.tone === 'grumpy'
                  ? 'bg-[#FFF7F5] border-rose-300'
                  : screenApproach.tone === 'serious'
                    ? 'bg-[#F8FAFC] border-slate-300'
                    : 'bg-[#FFFDF9] border-[#D6C3A5]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                  {headerBadge}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (Date.now() - screenApproach.startedAtMs < 900) return;
                    dismissScreenApproach();
                  }}
                  aria-label="Fechar fala do pet"
                  className="pointer-events-auto w-6 h-6 rounded-full flex items-center justify-center text-[#6C6054] hover:text-[#2B2520] hover:bg-black/5 transition-colors cursor-pointer text-xs font-bold"
                >
                  ✕
                </button>
              </div>
              <p className="text-sm sm:text-[15px] font-semibold text-[#2B2520] leading-snug break-words">
                {screenApproach.text}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
                {screenApproach.actionKind === 'affection' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (Date.now() - screenApproach.startedAtMs < 900) return;
                        dismissScreenApproach();
                      }}
                      className="pointer-events-auto px-3 py-1.5 rounded-xl bg-white/90 border border-[#DFD5C5] text-xs font-semibold text-[#5A4F45] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
                    >
                      Agora não
                    </button>
                    {bathFixture && (
                      <button
                        type="button"
                        onClick={() => {
                          if (Date.now() - screenApproach.startedAtMs < 900) return;
                          handleSendToBath(bathFixture.id);
                          dismissScreenApproach();
                        }}
                        className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        🛁 Mandar pro banho
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (Date.now() - screenApproach.startedAtMs < 900) return;
                        handleScreenApproachPet();
                      }}
                      className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      💗 Fazer carinho (+Afinidade)
                    </button>
                  </>
                )}

                {screenApproach.actionKind === 'overspending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (Date.now() - screenApproach.startedAtMs < 900) return;
                        dismissScreenApproach();
                      }}
                      className="pointer-events-auto px-3 py-1.5 rounded-xl bg-white/90 border border-[#DFD5C5] text-xs font-semibold text-[#5A4F45] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
                    >
                      Fechar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (Date.now() - screenApproach.startedAtMs < 900) return;
                        dismissScreenApproach();
                      }}
                      className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      Segurar / Entendi
                    </button>
                  </>
                )}

                {screenApproach.actionKind === 'bath' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (Date.now() - screenApproach.startedAtMs < 900) return;
                        dismissScreenApproach();
                      }}
                      className="pointer-events-auto px-3 py-1.5 rounded-xl bg-white/90 border border-[#DFD5C5] text-xs font-semibold text-[#5A4F45] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
                    >
                      Depois
                    </button>
                    {bathFixture ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (Date.now() - screenApproach.startedAtMs < 900) return;
                          handleSendToBath(bathFixture.id);
                          dismissScreenApproach();
                        }}
                        className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        🛁 Mandar pro banho
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (Date.now() - screenApproach.startedAtMs < 900) return;
                          dismissScreenApproach();
                        }}
                        className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                      >
                        Entendi
                      </button>
                    )}
                  </>
                )}

                {screenApproach.actionKind === 'acknowledge' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (Date.now() - screenApproach.startedAtMs < 900) return;
                        dismissScreenApproach();
                      }}
                      className="pointer-events-auto px-3 py-1.5 rounded-xl bg-white/90 border border-[#DFD5C5] text-xs font-semibold text-[#5A4F45] hover:bg-[#F3ECE1] transition-colors cursor-pointer"
                    >
                      Fechar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (Date.now() - screenApproach.startedAtMs < 900) return;
                        dismissScreenApproach();
                      }}
                      className="pointer-events-auto px-3.5 py-1.5 rounded-xl bg-[#2B2520] hover:bg-[#3D352E] text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                    >
                      Entendi
                    </button>
                  </>
                )}
              </div>
              {!dockedTop && (
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-[8px] left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 border-r-2 border-b-2 ${
                    screenApproach.tone === 'grumpy'
                      ? 'bg-[#FFF7F5] border-rose-300'
                      : screenApproach.tone === 'serious'
                        ? 'bg-[#F8FAFC] border-slate-300'
                        : 'bg-[#FFFDF9] border-[#D6C3A5]'
                  }`}
                />
              )}
            </div>
          </div>
        );
      })()}

      {activeScene !== 'city' && (
        <InventoryBar
          coins={coins}
        petName={hudStats.name}
        petAppearance={petRef.current.appearance}
        petState={hudStats.state}
        petAffinity={hudStats.affinity}
        petGrumpyTimer={hudStats.grumpyTimer}
        petEmbarrassedTimer={hudStats.embarrassedTimer}
        hunger={hudStats.hunger}
        energy={hudStats.energy}
        hygiene={hudStats.hygiene}
        mentalEnergy={hudStats.mentalEnergy}
        health={hudStats.health}
        socialBattery={socialBattery.energy}
        socialBatteryMax={SOCIAL_BATTERY_MAX}
        chatOpen={chatOpen}
        wishesOpen={wishesOpen}
        canRedeemWish={canRedeemWish}
        profileOpen={profileOpen}
        socialOpen={socialOpen}
        socialMetCount={cityResidents.residents.filter((r) => r.hasMet).length}
        hasActiveSocialOuting={Boolean(activeParkOuting)}
        hasUnreadGallery={hasUnreadGallery}
        hasUnreadDiary={hasUnreadDiary}
        inventoryTotalCount={inventoryTotalCount}
        placingType={placingType}
        movingFurnitureId={movingFurnitureId}
        movingFurnitureType={movingFurnitureItem?.type ?? null}
        canConfirmEdit={canConfirmEdit}
        activeSeedToPlant={activeSeedToPlant}
        onConfirmPlacement={handleConfirmPlacement}
        onCancelPlacementOrSeed={cancelPlacementOrSeed}
        selectedFurniture={selectedFurniture}
        onStartMoveFurniture={(id) => {
          const item = furnitureRef.current.find((f) => f.id === id);
          cancelPlacementOrSeed();
          if (!item) return;
          const snapped = snapToGridCenter(item.x, item.y);
          const rot = normalizeFurnitureRotation(item.rotation);
          editDraftPosRef.current = snapped;
          editRotationRef.current = rot;
          setEditDraftPos(snapped);
          setEditRotation(rot);
          setMovingFurnitureId(id);
          setSelectedFurnitureId(null);
        }}
        onRotateFurniture={handleRotateFurniture}
        editingRotation={editRotation}
        onRotateEditing={handleRotateEditing}
        fridgeTotalCount={fridgeTotalCount}
        utilitiesCut={houseBillState.powerWaterCut}
        hasToolkit={hasToolkit}
        unlockedHappinessRewards={hudStats.unlockedHappinessRewards}
        hasUnpaidBill={hasUnpaidBill}
        billDueSoon={billDueSoon}
        unreadMailCount={unreadMailCount}
        onOpenInventory={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setInventoryInitialCategory(null);
          setInventoryOpen(true);
        }}
        buildMode={buildMode}
        onToggleBuildMode={handleToggleBuildMode}
        ownedFurniture={ownedFurnitureInventory}
        onPlaceFurnitureFromInventory={handlePlaceFurnitureFromInventory}
        onStoreFurniture={handleStoreFurniture}
        onOpenFurnitureInventory={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setInventoryInitialCategory(null);
          setInventoryOpen(true);
        }}
        onOpenFridge={handleOpenFridge}
        onOpenCooking={(id) => {
          const stove = furnitureRef.current.find((f) => f.id === id);
          if (!stove) return;
          if (stove.isBroken) {
            handleOpenRepairChoice(stove.id);
            return;
          }
          setCookingStoveId(stove.id);
        }}
        onCallTechnician={handleCallTechnician}
        onOpenRepairMinigame={handleOpenRepairMinigame}
        onOpenMailbox={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setMailboxOpen(true);
        }}
        onOpenDiary={handleOpenDiaryModal}
        isAtHome={activeScene === 'home'}
        isAwayFromHome={
          hudStats.state === 'WORKING' || activeScene !== 'home' || petCityLocation !== 'home'
        }
        onOpenBookshelf={(id) => {
          const shelf = furnitureRef.current.find((f) => f.id === id);
          if (!shelf) return;
          if (shelf.isBroken) {
            handleOpenRepairChoice(shelf.id);
            return;
          }
          setPendingBookIdForModal(null);
          setBookshelfModalId(shelf.id);
        }}
        onOpenCollabPaint={handleStartCollabPaintRequest}
        onEncourageSoloPaint={handleEncourageSoloPaint}
        onSuggestPcResearch={handleSuggestPcResearch}
        onStartPcTechProject={handleStartPcTechProject}
        onUseMiniLab={handleUseMiniLab}
        onWatchTv={handleWatchTv}
        tvCooldownEndTime={tvCooldownEndTime}
        onOpenPenaltyGame={() =>
          handleOpenPenaltyGame(
            selectedFurniture ? { x: selectedFurniture.x, y: selectedFurniture.y } : undefined,
            selectedFurniture?.id
          )
        }
        onOpenFishingGame={(id) => {
          const item = furnitureRef.current.find((f) => f.id === id);
          handleOpenFishingGame(item ? { x: item.x, y: item.y } : undefined, id);
        }}
        onOpenBasketballGame={(id) => {
          const item = furnitureRef.current.find((f) => f.id === id);
          handleOpenBasketballGame(item ? { x: item.x, y: item.y } : undefined, id);
        }}
        onOpenFlappyGame={(id) => {
          const item = furnitureRef.current.find((f) => f.id === id);
          handleOpenFlappyGame(item ? { x: item.x, y: item.y } : undefined, id);
        }}
        onOpenSimonGame={(id) => handleOpenInstrumentRhythm(id)}
        onPlayInstrumentSolo={handlePlayInstrumentSolo}
        onOpenInstrumentRhythm={(id) => handleOpenInstrumentRhythm(id)}
        onSendToBath={handleSendToBath}
        onUseToilet={handleUseToilet}
        bathroomUrgency={hudStats.bathroomUrgency}
        onSleepOnBed={handleSleepOnBed}
        onWakeUpPet={handleWakeUpPet}
        indoorPotCooldownSec={indoorPotCooldownSec}
        onWaterIndoorPot={handleWaterIndoorPot}
        indoorTrashCount={furniture.filter((f) => isIndoorTrashFurniture(f.type)).length}
        trashIndoorFull={trashCycle.indoorFull}
        trashActiveSeconds={trashCycle.activeSecondsAccumulated}
        onTakeOutTrash={(id) => {
          const bin = furnitureRef.current.find((f) => f.id === id);
          if (trashCycleRef.current.indoorFull) {
            enqueueActionRef.current({
              kind: 'take_out_trash',
              label: 'Levar Lixo pra Fora',
              emoji: '🗑️',
              targetPoint: getIndoorTrashApproachPoint(
                furnitureRef.current,
                houseTierRef.current,
                bin
              ),
            });
          } else {
            const mins = Math.floor(
              trashCycleRef.current.activeSecondsAccumulated / 60
            );
            addFloatingNotice(
              bin?.x ?? 780,
              (bin?.y ?? 500) - 24,
              `🗑️ Lixeira tranquila (${mins}/30 min)`,
              '#57534E'
            );
          }
        }}
        phoneRinging={Boolean(ringingPhoneCall)}
        onAnswerPhone={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          handleAnswerPhoneCall();
        }}
        onOpenPhoneHub={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setSelectedFurnitureId(null);
          setPhoneHubOpen(true);
        }}
        dirtyDishes={dirtyDishes}
        onWashHands={handleWashHands}
        onWashDishes={handleWashDishes}
        onSellFurniture={handleSellFurniture}
        onClearSelection={() => setSelectedFurnitureId(null)}
        onToggleChat={handleToggleChat}
        onGoToCityGate={handleWalkToCityGate}
        onToggleWishes={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setWishesOpen((o) => !o);
        }}
        onOpenProfile={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setProfileOpen(true);
        }}
        onOpenSocial={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          handleOpenSocialHub(null);
        }}
        cameraFollowsPet={cameraFollowsPet}
        onCenterOnPet={handleCenterOnPet}
        hudBubble={screenApproach || chatOpen ? null : hudBubble}
        />
      )}

      <PetProfileModal
        isOpen={profileOpen}
        onClose={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setProfileOpen(false);
        }}
        petName={hudStats.name}
        onChangePetName={handleChangePetName}
        appearance={petRef.current.appearance}
        gender={hudStats.gender}
        age={hudStats.age}
        onChangePetAge={handleChangePetAge}
        initialTemperament={hudStats.initialTemperament}
        petTypeLabel={hudStats.petTypeLabel}
        creatorTraits={hudStats.creatorTraits}
        mood={hudStats.mood}
        affinity={hudStats.affinity}
        socialNeed={hudStats.socialNeed}
        inspiration={hudStats.inspiration}
        houseComfort={houseComfort}
        traits={hudStats.traits}
        personalityCounters={hudStats.personalityCounters}
        skills={hudStats.skills}
        careerXp={hudStats.careerXp}
        workCount={hudStats.workCount}
        happinessPoints={hudStats.happinessPoints}
        unlockedHappinessRewards={hudStats.unlockedHappinessRewards}
        boostProgressionOrder={hudStats.boostProgressionOrder}
        onRedeemHappinessReward={handleRedeemHappinessReward}
        equippedAccessory={equippedAccessory}
        unlockedAccessories={unlockedAccessories}
        onSelectAccessory={handleEquipAccessory}
        galleryTotalCount={artworks.length + discoveries.length}
        hasUnreadGallery={hasUnreadGallery}
        onOpenGallery={handleOpenGallery}
        completedBooksCount={completedBooksCount}
        achievementsUnlockedCount={achievementsUnlockedCount}
        achievementsTotalCount={ACHIEVEMENT_CATALOG.length}
        recentEvents={hudStats.recentEvents}
        shortTermMemories={hudStats.shortTermMemories}
        petMemoryEngine={petMemoryEngine}
        careerProgress={careerProgress}
        isWorking={hudStats.state === 'WORKING'}
        onOpenAchievements={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          modalActionCooldownUntilRef.current = now + 1000;
          setAchievementsOpen(true);
        }}
      />

      <CompanionCreatorModal
        isOpen={creatorState.open}
        canCancel={creatorState.canCancel}
        initialPlayerName={hudStats.playerName}
        initialPlayerGender={hudStats.playerGender}
        onCancel={() => setCreatorState((prev) => ({ ...prev, open: false }))}
        socialBattery={socialBattery.energy}
        socialBatteryNextRechargeMs={socialBattery.nextRechargeMs}
        onConsumeSocialBattery={handleConsumeSocialBattery}
        onConfirmCompanion={handleConfirmCompanion}
      />

      <ShopModal
        isOpen={shopOpen}
        storeVenue={shopVenue}
        initialTab={shopInitialTab}
        inCity={petCityLocation !== 'home'}
        isWorking={hudStats.state === 'WORKING'}
        onClose={() => {
          setShopOpen(false);
          if (activeSceneRef.current === 'home' && petCityLocationRef.current !== 'home') {
            openCityScene();
          }
        }}
        coins={coins}
        careerLevel={hudStats.careerLevel}
        houseTier={houseTier}
        roomFloors={roomFloors}
        hasFridge={hasFridge}
        fridgeInventory={fridgeInventory}
        hasGardeningKit={hasGardeningKit}
        hasFishingKit={hasFishingKit}
        hasToolkit={hasToolkit}
        unlockedHappinessRewards={hudStats.unlockedHappinessRewards}
        hasMarketDiscountBoost={hasMarketDiscountBoost}
        hasReformDiscountBoost={hasReformDiscountBoost}
        seedInventory={seedInventory}
        starterSeeds={starterSeeds}
        pantry={pantry}
        knownRecipes={knownRecipes}
        cookingLevel={cookingLevel}
        bookProgress={bookProgress}
        hasBookshelf={hasBookshelf}
        unlockedAccessories={unlockedAccessories}
        equippedAccessory={equippedAccessory}
        socialBattery={socialBattery.energy}
        socialBatteryMax={SOCIAL_BATTERY_MAX}
        espressoCooldownEndTime={espressoCooldownEndTime}
        onBuyFurniture={handleBuyFurniture}
        onBuyFoodItem={handleBuyFoodItem}
        onBuyIngredient={handleBuyIngredient}
        onBuyRecipeBook={handleBuyRecipeBook}
        onBuyBook={handleBuyBook}
        onBuyTreat={handleBuyTreat}
        onBuySeed={handleBuySeed}
        onBuyGardeningKit={handleBuyGardeningKit}
        onBuyFishingKit={handleBuyFishingKit}
        onBuyToolkit={handleBuyToolkit}
        onBuyAccessory={handleBuyAccessory}
        onEquipAccessory={handleEquipAccessory}
        onBuyEspresso={handleBuyEspresso}
        onUpgradeHouse={handleUpgradeHouse}
        onApplyRoomFloor={handleApplyRoomFloor}
        onBuyFloorPack={handleBuyFloorPack}
        onEnterArrangeMode={handleEnterArrangeMode}
        instrumentMasteryXp={careerProgress.instrumentMasteryXp}
        cafeteriaAttendants={cafeteriaAttendants}
        residents={cityResidents.residents}
        onBuyCafeteriaItem={handleBuyCafeteriaItem}
        onOpenCareerFromShop={(ctx) => {
          setShopOpen(false);
          setWorkContext(ctx);
          setWorkGateOpen(true);
        }}
      />

      <FridgeModal
        isOpen={Boolean(activeFridgeForModal)}
        fridge={activeFridgeForModal}
        inventory={fridgeInventory}
        pantry={pantry}
        coins={coins}
        hasToolkit={hasToolkit}
        hasRepairBoost={hasRepairBoost}
        petName={hudStats.name}
        hunger={hudStats.hunger}
        onClose={() => setFridgeModalId(null)}
        onServeFood={handleServeFoodFromFridge}
        onOrderDelivery={handleOrderDeliveryFromFridge}
        onOpenStove={() => {
          setFridgeModalId(null);
          const stove = furnitureRef.current.find((f) => isStoveFurniture(f.type));
          if (stove) {
            if (stove.isBroken) {
              handleOpenRepairChoice(stove.id);
            } else {
              setCookingStoveId(stove.id);
            }
          }
        }}
        onCallTechnician={handleCallTechnician}
        onOpenRepairMinigame={(id) => {
          setFridgeModalId(null);
          handleOpenRepairMinigame(id);
        }}
      />

      <CookingMinigameModal
        isOpen={Boolean(activeStoveForModal)}
        stove={activeStoveForModal}
        petName={hudStats.name}
        energy={hudStats.energy}
        coins={coins}
        hasToolkit={hasToolkit}
        hasRepairBoost={hasRepairBoost}
        utilitiesCut={houseBillState.powerWaterCut}
        cookingLevel={cookingLevel}
        knownRecipes={knownRecipes}
        pantry={pantry}
        fridgeInventory={fridgeInventory}
        activeCookingSession={activeCookingSession}
        onClose={() => {
          setActiveCookingSession(null);
          setCookingStoveId(null);
        }}
        onRequestStartCook={handleRequestStartCook}
        onFinishCookingGame={handleFinishCookingGame}
        onCallTechnician={handleCallTechnician}
        onOpenRepairMinigame={(id) => {
          setActiveCookingSession(null);
          setCookingStoveId(null);
          handleOpenRepairMinigame(id);
        }}
      />

      <RepairModal
        isOpen={repairModal.open && Boolean(activeRepairFurniture)}
        furniture={activeRepairFurniture}
        coins={coins}
        petName={hudStats.name}
        hasToolkit={hasToolkit}
        hasRepairBoost={hasRepairBoost}
        initialMode={repairModal.initialMode}
        onClose={() =>
          setRepairModal({ open: false, furnitureId: null, initialMode: 'choice' })
        }
        onCallTechnician={handleCallTechnician}
        onChooseMinigameWalk={handleOpenRepairMinigame}
        onRepairMinigameSuccess={handleRepairMinigameSuccess}
        onRepairMinigameFail={handleRepairMinigameFail}
      />

      <TvChannelModal
        isOpen={Boolean(activeTvForModal)}
        tv={activeTvForModal}
        petName={hudStats.name}
        utilitiesCut={houseBillState.powerWaterCut}
        onClose={() => setTvChannelModalId(null)}
        onSelectChannel={handleSelectTvChannel}
      />

      <BathroomFixtureModal
        isOpen={Boolean(activeBathroomMenuFurniture)}
        furniture={activeBathroomMenuFurniture}
        petName={hudStats.name}
        utilitiesCut={houseBillState.powerWaterCut}
        onClose={() => setBathroomMenuId(null)}
        onChooseBath={(furnitureId, bathMode) => handleSendToBath(furnitureId, bathMode)}
        onChooseClean={handleRequestCleanDirtyFurniture}
      />

      <CleaningMinigameModal
        isOpen={Boolean(activeMessForModal || activeCleaningFurniture)}
        mess={activeMessForModal}
        dirtyFurniture={activeCleaningFurniture}
        petName={hudStats.name}
        onClose={() => {
          setCleaningMessId(null);
          setCleaningMessSnapshot(null);
          setCleaningFurnitureId(null);
        }}
        onSpotCleaned={removeMessFromMapImmediately}
        onCompleteCleaning={handleCompleteCleaningMess}
        onCompleteFurnitureCleaning={handleCompleteCleaningFurniture}
      />

      <PhoneCallModal
        isOpen={
          phoneHubOpen ||
          (phoneCallModalOpen && Boolean(ringingPhoneCall || answeredPhoneCall))
        }
        mode={
          phoneHubOpen && !ringingPhoneCall && !answeredPhoneCall
            ? 'hub'
            : 'incoming'
        }
        call={ringingPhoneCall}
        answeredCard={answeredPhoneCall}
        petName={hudStats.name}
        residents={cityResidents.residents}
        activeHomeVisitorId={homeVisitor?.residentId ?? null}
        onAnswer={handleAnswerPhoneCall}
        onIgnore={() => handleIgnorePhoneCall()}
        onCloseAnswered={() => {
          setAnsweredPhoneCall(null);
          setPhoneCallModalOpen(false);
        }}
        onCloseHub={() => setPhoneHubOpen(false)}
        onCallChat={handleOutgoingCallChat}
        onCallInviteVisit={handleOutgoingCallInviteVisit}
      />

      <LakeActionModal
        isOpen={lakeActionOpen}
        petName={hudStats.name}
        energy={hudStats.energy}
        pescaLevel={pescaLevel}
        hasFishingKit={hasFishingKit}
        hasProRod={hasProRod}
        lakeCooldownMs={Math.max(0, lakeCooldownEndTime - Date.now())}
        onClose={() => setLakeActionOpen(false)}
        onChooseSwim={handleLakeSwim}
        onChooseFish={() => handleOpenFishingGame({ x: 1142.5, y: 262.5 })}
      />

      <MailboxModal
        isOpen={mailboxOpen}
        billState={houseBillState}
        mailboxState={mailboxState}
        coins={coins}
        onClose={() => setMailboxOpen(false)}
        onPayBill={handlePayBill}
        onReadLetter={handleReadMailboxLetter}
        onClaimLetterReward={handleClaimMailboxLetterReward}
        onClearReadLetters={handleClearReadMailboxLetters}
      />

      <PlantCareMinigameModal
        isOpen={Boolean(plantCareTargetLabel)}
        petName={hudStats.name}
        targetLabel={plantCareTargetLabel ?? 'Planta'}
        onClose={() => setPlantCareTargetLabel(null)}
        onCompleteCare={handleCompletePlantCareMinigame}
      />

      <DishwashingMinigameModal
        isOpen={dishwashingOpen}
        petName={hudStats.name}
        dirtyCount={dirtyDishes}
        onClose={() => {
          pendingSinkIdRef.current = null;
          setDishwashingOpen(false);
          advanceActionQueue();
        }}
        onDishesCleared={clearDirtyDishesImmediately}
        onCompleteDishwashing={handleCompleteDishwashingMinigame}
      />

      <BillPaymentMinigameModal
        isOpen={billMinigameOpen}
        bill={houseBillState.currentBill}
        petName={hudStats.name}
        coins={coins}
        onClose={() => setBillMinigameOpen(false)}
        onCompletePayment={handleCompleteBillMinigame}
      />

      <WorkGateModal
        isOpen={workGateOpen}
        inCity={petCityLocation !== 'home'}
        onClose={() => {
          setWorkGateOpen(false);
          if (activeSceneRef.current === 'home' && petCityLocationRef.current !== 'home') {
            openCityScene();
          }
        }}
        workContext={workContext}
        onChangeWorkContext={setWorkContext}
        petName={hudStats.name}
        hunger={hudStats.hunger}
        energy={hudStats.energy}
        affinity={hudStats.affinity}
        isAlreadyWorking={hudStats.state === 'WORKING'}
        workStartTime={hudStats.workStartTime}
        workDurationMs={hudStats.workDurationMs}
        workEndTime={hudStats.workEndTime}
        activeWorkReward={hudStats.activeWorkReward}
        activeWorkXp={hudStats.activeWorkXp}
        activeWorkLabel={hudStats.activeWorkLabel}
        workCount={hudStats.workCount}
        careerXp={hudStats.careerXp}
        traits={hudStats.traits}
        coins={coins}
        hasFoodInFridge={hasFoodInFridge}
        hasComputer={hasComputer}
        quickGigCharges={quickGigCharges}
        quickGigHourlyCap={quickGigHourlyCap}
        onSelectGig={handleSelectWorkGig}
        onStartQuickGig={handleStartQuickGig}
        onAbandonWorkEarly={handleAbandonWorkEarly}
        careerProgress={careerProgress}
        residents={cityResidents.residents}
        skills={hudStats.skills}
        hasBookshelf={hasBookshelf}
        completedBooksCount={completedBooksCount}
        hasMiniLab={hasMiniLab}
        onSelectLaboratorioPath={handleSelectLaboratorioPath}
        onPromoteCareerTrack={handlePromoteCareerTrack}
        onApplyForCareerTrack={handleApplyForCareerTrack}
        onResignCareer={handleResignCareer}
        onOpenShopForRequirement={(venue, tab) => {
          setWorkGateOpen(false);
          setShopVenue(venue);
          if (tab) setShopInitialTab(tab);
          setShopOpen(true);
        }}
      />

      {(() => {
        const homePartner = homePartnerModalId
          ? cityResidents.residents.find((r) => r.id === homePartnerModalId) ?? null
          : null;
        const homePartnerStatus = homePartner
          ? getResidentParkStatus(homePartner, new Date())
          : null;
        return (
          <ParkResidentModal
            isOpen={Boolean(homePartner)}
            mode="resident"
            presentation="compact"
            resident={homePartner}
            status={homePartnerStatus}
            initialShowMenu={false}
            petName={hudStats.name}
            coins={coins}
            energy={hudStats.energy}
            careerXp={hudStats.careerXp}
            isWorking={hudStats.state === 'WORKING'}
            workStartTime={hudStats.workStartTime}
            workDurationMs={hudStats.workDurationMs}
            workEndTime={hudStats.workEndTime}
            activeWorkReward={hudStats.activeWorkReward}
            activeWorkXp={hudStats.activeWorkXp}
            activeWorkLabel={hudStats.activeWorkLabel}
            houseTier={houseTier}
            adultMode={adultMode}
            hasMarketDiscountBoost={hasMarketDiscountBoost}
            interactionContext="player_home"
            allResidents={cityResidents.residents}
            households={cityResidents.households}
            isOnOutingWithThisResident={
              Boolean(activeParkOuting && homePartner?.id === activeParkOuting.residentId)
            }
            onClose={() => setHomePartnerModalId(null)}
            onOpenFullInSocial={(residentId) => {
              setHomePartnerModalId(null);
              handleOpenSocialHub(residentId);
            }}
            onGreet={handleGreetParkResident}
            onSocialAction={handleResidentSocialAction}
            onInviteOuting={(residentId, mode) => {
              const res = handleInviteResidentOuting(residentId, mode);
              if (res.ok) {
                setHomePartnerModalId(null);
              }
              return res;
            }}
            onInviteCohabitation={handleInviteCohabitation}
            onBuyIceCream={handleBuyParkIceCream}
            onStartIceCreamQuickGig={handleStartIceCreamQuickGig}
            onSelectIceCreamWorkGig={handleSelectIceCreamWorkGig}
            onAbandonWorkEarly={handleAbandonWorkEarly}
          />
        );
      })()}

      <SocialHubModal
        isOpen={socialOpen}
        initialResidentId={socialFocusResidentId}
        onClose={() => {
          setSocialOpen(false);
          setSocialFocusResidentId(null);
        }}
        petName={hudStats.name}
        coins={coins}
        energy={hudStats.energy}
        careerXp={hudStats.careerXp}
        isWorking={hudStats.state === 'WORKING'}
        workStartTime={hudStats.workStartTime}
        workDurationMs={hudStats.workDurationMs}
        workEndTime={hudStats.workEndTime}
        activeWorkReward={hudStats.activeWorkReward}
        activeWorkXp={hudStats.activeWorkXp}
        activeWorkLabel={hudStats.activeWorkLabel}
        houseTier={houseTier}
        adultMode={adultMode}
        hasMarketDiscountBoost={hasMarketDiscountBoost}
        activeScene={activeScene}
        visitingHouseId={visitingHouseId}
        residents={cityResidents.residents}
        households={cityResidents.households}
        activeOutingResidentId={activeParkOuting?.residentId ?? null}
        onSyncResidentWindows={handleSyncResidentWindows}
        onGreetResident={handleGreetParkResident}
        onSocialAction={handleResidentSocialAction}
        onInviteOuting={(residentId, mode) => {
          const res = handleInviteResidentOuting(residentId, mode);
          if (res.ok) {
            setSocialOpen(false);
            setSocialFocusResidentId(null);
          }
          return res;
        }}
        onInviteCohabitation={handleInviteCohabitation}
        onBuyIceCream={handleBuyParkIceCream}
        onStartIceCreamQuickGig={handleStartIceCreamQuickGig}
        onSelectIceCreamWorkGig={handleSelectIceCreamWorkGig}
        onAbandonWorkEarly={handleAbandonWorkEarly}
      />

      {seedPickerPlotId && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Plantar no Canteiro"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isSeedPickerGuarded()) {
              setSeedPickerPlotId(null);
            }
          }}
        >
          <div className="w-full max-w-sm safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl p-4 sm:p-5 space-y-3.5 overflow-y-auto">
            <div className="space-y-1">
              <h3 className="font-display font-bold text-base text-[#2B2520]">
                🌱 Plantar no Canteiro
              </h3>
              <p className="text-xs text-[#6C6054]">
                Escolha uma semente da sua mochila para plantar e regar agora.
              </p>
            </div>

            {(() => {
              const seedKeys: SeedType[] = ['carrot', 'tomato', 'sunflower', 'golden'];
              const availableSeeds = seedKeys
                .map((key) => {
                  const extra =
                    key === 'carrot'
                      ? starterSeeds.carrot
                      : key === 'tomato'
                        ? starterSeeds.tomato
                        : 0;
                  return {
                    key,
                    count: (seedInventory[key] || 0) + extra,
                    info: SEED_CATALOG[key],
                  };
                })
                .filter((s) => s.count > 0);

              if (availableSeeds.length === 0) {
                return (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs text-amber-950 leading-relaxed">
                    Você não tem sementes na mochila. Vá até a cidade pelo portão e compre sementes no <strong>Mercadinho</strong>!
                  </div>
                );
              }

              return (
                <div className="space-y-2">
                  {availableSeeds.map((entry) => (
                    <button
                      key={entry.key}
                      type="button"
                      onClick={() => {
                        if (isSeedPickerGuarded()) return;
                        handlePlantOwnedSeedOnPlot(seedPickerPlotId, entry.key);
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white border border-[#E5DDD0] hover:bg-emerald-50 hover:border-emerald-300 transition-colors cursor-pointer text-left"
                    >
                      <div>
                        <p className="font-display font-bold text-xs text-[#2B2520]">
                          {entry.info.name}
                        </p>
                        <p className="text-[11px] text-[#6C6054]">{entry.info.description}</p>
                      </div>
                      <span className="px-2 py-1 rounded-xl bg-emerald-700 text-white text-[11px] font-bold shrink-0 tabular-nums">
                        x{entry.count}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })()}

            <button
              type="button"
              onClick={() => {
                if (isSeedPickerGuarded()) return;
                setSeedPickerPlotId(null);
              }}
              className="w-full py-2 px-4 rounded-xl bg-[#EFE8DC] text-[#5C5044] text-xs font-semibold hover:bg-[#E5DDD0] cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      <QuickGigMinigameModal
        isOpen={quickGigOpen}
        gigId={activeQuickGigId}
        petName={hudStats.name}
        appearance={petRef.current.appearance}
        careerLevel={
          activeQuickGigId !== 'ice_cream_shop' && careerProgress.activeEmployment
            ? careerProgress.tracks[careerProgress.activeEmployment.trackId].level
            : (hudStats.careerLevel as 1 | 2 | 3 | 4 | 5)
        }
        streakDays={
          activeQuickGigId !== 'ice_cream_shop' && careerProgress.activeEmployment
            ? getCareerAttendanceStreak(careerProgress.activeEmployment)
            : 0
        }
        hourlyRemainingCoins={
          activeQuickGigId === 'ice_cream_shop' ? undefined : quickGigHourlyCap.remainingCoins
        }
        onClose={() => {
          setQuickGigOpen(false);
          if (activeSceneRef.current === 'home' && petCityLocationRef.current !== 'home') {
            openCityScene();
          }
        }}
        onComplete={handleQuickGigComplete}
      />

      <PenaltyMinigameModal
        isOpen={penaltyOpen}
        petName={hudStats.name}
        appearance={petRef.current.appearance}
        onClose={() => setPenaltyOpen(false)}
        onComplete={handlePenaltyComplete}
      />

      <FishingMinigameModal
        isOpen={fishingOpen}
        petName={hudStats.name}
        appearance={petRef.current.appearance}
        pescaLevel={pescaLevel}
        hasProRod={hasProRod}
        energy={hudStats.energy}
        hasLuckyBoost={hasLuckyBoost}
        hasEnergySaverBoost={hasEnergySaverBoost}
        activeFish={activeFishingFish}
        onClose={() => {
          activeFishingRodIdRef.current = null;
          setFishingOpen(false);
          setActiveFishingFish(null);
        }}
        onSnapPenalty={handleFishingSnapPenalty}
        onRecast={handleFishingRecast}
        onStoreInFridge={handleStoreCaughtFish}
        onSellFish={handleSellCaughtFish}
      />

      <BasketballMinigameModal
        isOpen={basketballOpen}
        petName={hudStats.name}
        appearance={petRef.current.appearance}
        onClose={() => setBasketballOpen(false)}
        onComplete={handleBasketballComplete}
      />

      <FlappyPetModal
        isOpen={flappyOpen}
        petName={hudStats.name}
        appearance={petRef.current.appearance}
        onClose={() => setFlappyOpen(false)}
        onComplete={handleFlappyComplete}
      />

      <RhythmMinigameModal
        isOpen={Boolean(rhythmSession)}
        family={rhythmSession?.family ?? 'guitar'}
        instrumentName={rhythmSession?.instrumentName ?? 'Instrumento'}
        petName={hudStats.name}
        musicLevel={getSkillProgress(hudStats.skills.musica).level}
        onClose={() => setRhythmSession(null)}
        onComplete={handleRhythmComplete}
      />

      <InventoryModal
        isOpen={inventoryOpen}
        initialCategory={inventoryInitialCategory}
        reformasMode={activeScene === 'home'}
        onClose={() => {
          setInventoryOpen(false);
          setInventoryInitialCategory(null);
        }}
        petName={hudStats.name}
        houseTier={houseTier}
        roomFloors={roomFloors}
        ownedFurniture={ownedFurnitureInventory}
        floorVouchers={floorVouchers}
        fridgeInventory={fridgeInventory}
        hasFridgeInHouse={hasFridge}
        hasStoveInHouse={furniture.some((f) => isStoveFurniture(f.type))}
        hasBookshelfInHouse={hasBookshelf}
        pantry={pantry}
        seeds={combinedInventorySeeds}
        bookProgress={bookProgress}
        hasToolkit={hasToolkit}
        hasGardeningKit={hasGardeningKit}
        hasFishingKit={hasFishingKit}
        unlockedAccessories={unlockedAccessories}
        equippedAccessory={equippedAccessory}
        onPlaceFurniture={handlePlaceFurnitureFromInventory}
        onApplyFloorVoucher={handleApplyFloorVoucher}
        onOpenFridgeFromInventory={() => {
          const f = furnitureRef.current.find((x) => isFridgeFurniture(x.type));
          if (f) {
            setInventoryOpen(false);
            handleOpenFridge(f.id);
          }
        }}
        onOpenStoveFromInventory={() => {
          const s = furnitureRef.current.find((x) => isStoveFurniture(x.type));
          if (s) {
            setInventoryOpen(false);
            if (s.isBroken) {
              handleOpenRepairChoice(s.id);
            } else {
              setCookingStoveId(s.id);
            }
          }
        }}
        onSelectSeed={(seed) => {
          cancelPlacementOrSeed();
          pendingOwnedSeedRef.current = seed;
          setActiveSeedToPlant(seed);
          setInventoryOpen(false);
          switchActiveScene('home');
        }}
        onOpenBookshelfFromInventory={() => {
          const shelf = furnitureRef.current.find((x) => isBookshelfFurniture(x.type));
          if (shelf) {
            setInventoryOpen(false);
            if (shelf.isBroken) {
              handleOpenRepairChoice(shelf.id);
              return;
            }
            setPendingBookIdForModal(null);
            setBookshelfModalId(shelf.id);
          }
        }}
        onEquipAccessory={handleEquipAccessory}
        onGoToCityGate={() => {
          setInventoryOpen(false);
          handleWalkToCityGate();
        }}
      />

      <BookshelfModal
        isOpen={Boolean(activeBookshelfForModal)}
        bookshelf={activeBookshelfForModal}
        petName={hudStats.name}
        bookProgress={bookProgress}
        initialBookId={pendingBookIdForModal}
        onClose={() => {
          setPendingBookIdForModal(null);
          setBookshelfModalId(null);
        }}
        onRequestReadBook={handleRequestReadBook}
        onCompleteChapterQuiz={handleCompleteBookChapterQuiz}
      />

      <AchievementsModal
        isOpen={achievementsOpen}
        onClose={() => setAchievementsOpen(false)}
        achievements={achievements}
      />

      <EaselModal
        isOpen={easelModalOpen}
        petName={hudStats.name}
        isWorking={hudStats.state === 'WORKING'}
        socialBattery={socialBattery.energy}
        socialBatteryNextRechargeMs={socialBattery.nextRechargeMs}
        onClose={() => setEaselModalOpen(false)}
        onChooseCollabPaint={handleStartCollabPaintRequest}
        onChooseSoloPaint={handleEncourageSoloPaint}
      />

      <CollaborativeCanvasModal
        isOpen={collabOpen}
        petName={hudStats.name}
        socialBattery={socialBattery.energy}
        socialBatteryNextRechargeMs={socialBattery.nextRechargeMs}
        isSubmitting={collabSubmitting}
        errorMessage={collabError}
        onClose={() => {
          if (!collabSubmitting) setCollabOpen(false);
        }}
        onSubmitSketch={handleSubmitCollabPaint}
        onSubmissionTimeout={handleCollabTimeoutFallback}
      />

      <ArtGalleryModal
        isOpen={galleryOpen}
        initialTab={galleryTab}
        onClose={() => setGalleryOpen(false)}
        artworks={artworks}
        discoveries={discoveries}
        petName={hudStats.name}
        criatividadeLevel={criatividadeLevel}
        onToggleHangArtwork={handleToggleHangArtwork}
        onSellArtwork={handleSellArtwork}
        onDeleteArtwork={(id) => setArtworks((prev) => prev.filter((a) => a.id !== id))}
        onDeleteDiscovery={(id) => setDiscoveries((prev) => prev.filter((d) => d.id !== id))}
        onQuestionDiscovery={handleQuestionDiscovery}
      />

      <DiaryModal
        isOpen={diaryModal.open}
        phase={diaryModal.phase}
        petName={hudStats.name}
        affinity={hudStats.affinity}
        entries={diaryEntries}
        hasUnreadEntry={hasUnreadDiary}
        isCaughtApproaching={diaryCaughtApproaching}
        caughtAffinityLoss={diaryCaughtLoss}
        refusalAffinityLoss={3}
        lockpickCooldownEndTime={diaryLockpickCooldownEndTime}
        lockpickLastFailed={diaryLockpickLastFailed}
        awayReason={hudStats.state === 'WORKING' ? 'working' : 'away'}
        sneakInfo={diarySneakInfo}
        onClose={() => {
          const now = Date.now();
          if (now < modalActionCooldownUntilRef.current) return;
          if (diaryCaughtSeqRef.current?.active) return;
          modalActionCooldownUntilRef.current = now + 400;
          if (
            diaryModalRef.current.phase === 'reading_sneak' &&
            petRef.current.state === 'SLEEPING'
          ) {
            lastDiarySneakClosedAtRef.current = now;
            lastDiarySleepElapsedRef.current =
              Math.max(0, (now - diarySneakOpenedAtRef.current) / 1000) +
              diarySleepDisturbanceBonusRef.current;
          }
          setDiarySneakInfo(null);
          setDiaryModal((prev) => ({ ...prev, open: false }));
        }}
        onAskPermission={handleAskDiaryPermission}
        onSneakRead={handleSneakReadDiary}
        onTryLockpickWithClip={handleTryDiaryLockpickWithClip}
      />

      <DiaryLockpickMinigameModal
        isOpen={diaryLockpickOpen}
        petName={hudStats.name}
        awayReason={hudStats.state === 'WORKING' ? 'working' : 'away'}
        onClose={handleCloseDiaryLockpick}
        onAttemptSuccess={handleDiaryLockpickSuccess}
        onAttemptFailed={handleDiaryLockpickFailed}
      />

      <TrashPestMinigameModal
        isOpen={Boolean(trashPestKind)}
        petName={hudStats.name}
        pestKind={trashPestKind ?? 'cockroaches'}
        onClose={() => {
          setTrashPestKind(null);
          completeTrashDisposalRef.current(false);
          advanceActionQueue();
        }}
        onCompleteSuccess={() => {
          setTrashPestKind(null);
          completeTrashDisposalRef.current(true);
          advanceActionQueue();
        }}
      />

      {(() => {
        const visitor =
          homeVisitor && homeVisitorModalId === homeVisitor.residentId
            ? cityResidents.residents.find((r) => r.id === homeVisitor.residentId) ?? null
            : null;
        const visitorStatus = visitor
          ? getResidentParkStatus(visitor, new Date())
          : null;
        return (
          <ParkResidentModal
            isOpen={Boolean(visitor)}
            mode="resident"
            presentation="compact"
            resident={visitor}
            status={visitorStatus}
            initialShowMenu={false}
            petName={hudStats.name}
            coins={coins}
            energy={hudStats.energy}
            careerXp={hudStats.careerXp}
            isWorking={hudStats.state === 'WORKING'}
            workStartTime={hudStats.workStartTime}
            workDurationMs={hudStats.workDurationMs}
            workEndTime={hudStats.workEndTime}
            activeWorkReward={hudStats.activeWorkReward}
            activeWorkXp={hudStats.activeWorkXp}
            activeWorkLabel={hudStats.activeWorkLabel}
            houseTier={houseTier}
            adultMode={adultMode}
            hasMarketDiscountBoost={hasMarketDiscountBoost}
            interactionContext="player_home"
            isVisitingPlayerHome={true}
            onDismissHomeVisitor={handleDismissHomeVisitor}
            allResidents={cityResidents.residents}
            households={cityResidents.households}
            isOnOutingWithThisResident={
              Boolean(activeParkOuting && visitor?.id === activeParkOuting.residentId)
            }
            onClose={() => setHomeVisitorModalId(null)}
            onOpenFullInSocial={(residentId) => {
              setHomeVisitorModalId(null);
              handleOpenSocialHub(residentId);
            }}
            onGreet={handleGreetParkResident}
            onSocialAction={handleResidentSocialAction}
            onInviteOuting={(residentId, mode) => {
              const res = handleInviteResidentOuting(residentId, mode);
              if (res.ok) {
                setHomeVisitorModalId(null);
              }
              return res;
            }}
            onInviteCohabitation={handleInviteCohabitation}
            onBuyIceCream={handleBuyParkIceCream}
            onStartIceCreamQuickGig={handleStartIceCreamQuickGig}
            onSelectIceCreamWorkGig={handleSelectIceCreamWorkGig}
            onAbandonWorkEarly={handleAbandonWorkEarly}
          />
        );
      })()}

      {debugModalOpen && (
        <div
          className="fixed inset-0 z-[95] bg-black/45 backdrop-blur-xs flex items-center justify-center safe-modal-backdrop"
          onClick={() => {
            if (!isDebugModalGuarded()) setDebugModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-sm safe-modal-panel bg-[#FAF7F2] border-2 border-[#D9CBB8] rounded-3xl shadow-2xl p-4 space-y-3 text-[#2B2520] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#E5DDD0] pb-2.5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Painel Oculto
                </p>
                <h2 className="font-display font-bold text-base text-[#2B2520]">
                  🛠️ Modo Teste / Debug
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!isDebugModalGuarded()) setDebugModalOpen(false);
                }}
                className="px-2.5 py-1 rounded-xl bg-[#EFE8DC] text-[#4A4036] text-xs font-bold hover:bg-[#E5DDD0] cursor-pointer"
              >
                Fechar
              </button>
            </div>

            <div className="bg-[#F3ECE1] rounded-2xl px-3 py-2 text-[11px] text-[#5C5044] flex items-center justify-between">
              <span>
                🪙 <strong>{coins.toLocaleString('pt-BR')}</strong>
              </span>
              <span>
                ⭐ Carreira <strong>Nv. {hudStats.careerLevel}</strong>
              </span>
              <span>
                🏠 Casa <strong>Nv. {houseTier + 1}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (!isDebugModalGuarded()) handleDebugAddCoins(1000);
                  }}
                  className="px-3 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors cursor-pointer"
                >
                  🪙 +1.000 Moedas
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!isDebugModalGuarded()) handleDebugAddCoins(10000);
                  }}
                  className="px-3 py-2.5 rounded-xl bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 transition-colors cursor-pointer"
                >
                  💰 +10.000 Moedas
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (!isDebugModalGuarded()) handleDebugLevelUp();
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                ⬆️ +1 Nível do Pet / XP
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isDebugModalGuarded()) handleDebugRestoreAllNeeds();
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 transition-colors cursor-pointer"
              >
                💖 Restaurar Todas as Necessidades (100%)
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isDebugModalGuarded()) handleDebugAdvanceTimeAndCooldowns();
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700 transition-colors cursor-pointer"
              >
                ⏩ Avançar Tempo / Resetar Cooldowns
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Card de Grande Conquista Social */}
      {socialMilestoneBanner && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Conquista Social: ${socialMilestoneBanner.title}`}
          onClick={() => setSocialMilestoneBanner(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md safe-modal-panel bg-[#FAF7F2] rounded-3xl shadow-2xl flex flex-col overflow-hidden border-2 ${
              socialMilestoneBanner.tone === 'pink'
                ? 'border-pink-400'
                : socialMilestoneBanner.tone === 'amber'
                  ? 'border-amber-400'
                  : socialMilestoneBanner.tone === 'rose'
                    ? 'border-rose-500'
                    : 'border-emerald-400'
            }`}
          >
            <div
              className={`px-5 py-4 text-center text-white ${
                socialMilestoneBanner.tone === 'pink'
                  ? 'bg-gradient-to-r from-pink-600 via-rose-500 to-pink-600'
                  : socialMilestoneBanner.tone === 'amber'
                    ? 'bg-gradient-to-r from-amber-600 via-pink-600 to-amber-600'
                    : socialMilestoneBanner.tone === 'rose'
                      ? 'bg-gradient-to-r from-rose-700 via-red-700 to-rose-700'
                      : 'bg-gradient-to-r from-emerald-700 via-teal-600 to-emerald-700'
              }`}
            >
              <p className="text-[10.5px] font-bold uppercase tracking-widest opacity-90">
                {socialMilestoneBanner.id === 'inimigo'
                  ? '⚡ Virada de Relação'
                  : '🎉 Grande Conquista Social'}
              </p>
              <h2 className="font-display font-bold text-xl mt-0.5 flex items-center justify-center gap-2">
                <span>{socialMilestoneBanner.emoji}</span>
                <span>{socialMilestoneBanner.title}</span>
              </h2>
            </div>

            <div className="p-4 sm:p-5 text-center space-y-4 overflow-y-auto">
              {(() => {
                const milestoneResident = cityResidents.residents.find(
                  (r) => r.id === socialMilestoneBanner.residentId
                );
                if (!milestoneResident) return null;
                return (
                  <div className="mx-auto w-24 h-24 rounded-3xl bg-white border-2 border-[#DFD5C5] flex items-center justify-center shadow-md">
                    <ResidentPortrait
                      resident={milestoneResident}
                      isVendorOnDuty={false}
                      size={84}
                    />
                  </div>
                );
              })()}

              <div className="space-y-1.5">
                <p className="text-sm font-bold text-[#2B2520]">
                  {hudStats.name} &amp; {socialMilestoneBanner.residentName}
                </p>
                <p className="text-xs text-[#5C5044] leading-relaxed">
                  {socialMilestoneBanner.subtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSocialMilestoneBanner(null)}
                className={`w-full py-2.5 px-4 rounded-xl text-white text-xs font-bold shadow-sm cursor-pointer transition-colors ${
                  socialMilestoneBanner.tone === 'pink'
                    ? 'bg-pink-600 hover:bg-pink-700'
                    : socialMilestoneBanner.tone === 'amber'
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : socialMilestoneBanner.tone === 'rose'
                        ? 'bg-rose-700 hover:bg-rose-800'
                        : 'bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cena Especial "Curtir a Dois" — Cortina Fechada com Corações Subindo */}
      {curtirADoisScene && (
        <div
          className="fixed inset-0 z-[76] flex items-center justify-center safe-modal-backdrop bg-[#180C12]/78 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Curtir a Dois"
          onClick={() => setCurtirADoisScene(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border-2 border-pink-300 rounded-3xl shadow-2xl overflow-y-auto"
          >
            {/* Palco da Cortina Fechada + Corações Subindo */}
            <div className="relative h-56 w-full overflow-hidden bg-[#4A0D1D] border-b-2 border-amber-300/70">
              {/* Cortina esquerda e direita fechadas com dobras */}
              <div
                className="absolute inset-y-0 left-0 w-1/2 border-r border-amber-300/40"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, #6E1029 0px, #9B163A 18px, #580B1F 34px)',
                }}
              />
              <div
                className="absolute inset-y-0 right-0 w-1/2 border-l border-amber-300/40"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(90deg, #580B1F 0px, #9B163A 16px, #6E1029 34px)',
                }}
              />
              {/* Bandô dourado no topo da cortina */}
              <div className="absolute top-0 inset-x-0 h-5 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600/90 shadow-md z-10 flex items-center justify-around px-3">
                {Array.from({ length: 7 }).map((_, i) => (
                  <span
                    key={i}
                    className="w-2.5 h-2.5 rounded-full bg-amber-100/90 border border-amber-700/40"
                  />
                ))}
              </div>
              {/* Brilho suave central atrás dos corações */}
              <div className="absolute inset-0 bg-radial from-pink-400/20 via-transparent to-black/35 pointer-events-none" />

              {/* Vários corações subindo continuamente */}
              {[
                { left: '10%', delay: '0s', dur: '2.5s', emoji: '❤️', size: 'text-xl' },
                { left: '18%', delay: '0.7s', dur: '2.9s', emoji: '💖', size: 'text-2xl' },
                { left: '26%', delay: '0.25s', dur: '2.3s', emoji: '💕', size: 'text-lg' },
                { left: '34%', delay: '1.1s', dur: '2.7s', emoji: '💘', size: 'text-2xl' },
                { left: '43%', delay: '0.45s', dur: '2.4s', emoji: '❤️', size: 'text-3xl' },
                { left: '50%', delay: '1.35s', dur: '2.8s', emoji: '💖', size: 'text-2xl' },
                { left: '57%', delay: '0.15s', dur: '2.2s', emoji: '💕', size: 'text-xl' },
                { left: '66%', delay: '0.9s', dur: '2.6s', emoji: '💘', size: 'text-2xl' },
                { left: '75%', delay: '0.55s', dur: '2.4s', emoji: '❤️', size: 'text-xl' },
                { left: '84%', delay: '1.25s', dur: '3.0s', emoji: '💖', size: 'text-2xl' },
                { left: '90%', delay: '0.35s', dur: '2.5s', emoji: '💕', size: 'text-lg' },
                { left: '47%', delay: '0.8s', dur: '2.1s', emoji: '💓', size: 'text-2xl' },
                { left: '22%', delay: '1.5s', dur: '2.6s', emoji: '💓', size: 'text-xl' },
                { left: '71%', delay: '1.7s', dur: '2.4s', emoji: '❤️', size: 'text-2xl' },
              ].map((h, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`animate-heart-rise select-none pointer-events-none z-20 ${h.size}`}
                  style={{
                    left: h.left,
                    bottom: '-18px',
                    animationDelay: h.delay,
                    animationDuration: h.dur,
                  }}
                >
                  {h.emoji}
                </span>
              ))}

              {/* Etiqueta central sobre a cortina fechada */}
              <div className="absolute inset-x-0 bottom-4 z-30 flex justify-center px-4">
                <div className="px-4 py-1.5 rounded-2xl bg-[#2B0C16]/85 border border-pink-300/60 backdrop-blur-xs text-center shadow-lg">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-pink-200">
                    Cortinas Fechadas
                  </p>
                  <p className="font-display font-bold text-sm text-white">
                    💘 Curtir a Dois · {curtirADoisScene.petName} &amp;{' '}
                    {curtirADoisScene.residentName}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 text-center space-y-3.5">
              <p className="text-xs text-[#4C4239] bg-white border border-[#E5DDD0] rounded-2xl px-3.5 py-2.5 leading-relaxed">
                <strong className="text-pink-700">{curtirADoisScene.residentName}:</strong>{' '}
                “{curtirADoisScene.speechLine}”
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] font-bold">
                <span className="px-2.5 py-1 rounded-xl bg-pink-100 border border-pink-200 text-pink-900">
                  +{curtirADoisScene.romanceGain} 💘 Romance
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-sky-100 border border-sky-200 text-sky-900">
                  +{curtirADoisScene.funGain}% 🎉 Diversão
                </span>
                <span className="px-2.5 py-1 rounded-xl bg-amber-100 border border-amber-200 text-amber-900">
                  +{curtirADoisScene.happinessGain}✨ Felicidade
                </span>
              </div>

              <button
                type="button"
                onClick={() => setCurtirADoisScene(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      <CareerCelebrationBanner
        banner={careerCelebrationBanner}
        petName={hudStats.name}
        onClose={() => setCareerCelebrationBanner(null)}
      />

      <CareerDismissalModal
        notice={careerDismissalNotice}
        petName={hudStats.name}
        onClose={() => {
          setCareerDismissalNotice(null);
          const cleared = clearCareerDismissalNotice(careerProgressRef.current);
          if (cleared !== careerProgressRef.current) {
            careerProgressRef.current = cleared;
            setCareerProgress(cleared);
          }
        }}
      />

      <TutorialPopupModal
        topic={activeTutorialTopicId ? TUTORIAL_TOPICS_BY_ID[activeTutorialTopicId] : null}
        onContinue={handleContinueTutorial}
      />
    </div>
  );
}
