export type FurnitureType =
  | 'fridge'
  | 'fridge_duplex'
  | 'fridge_frostfree'
  | 'fridge_smart_luxury'
  | 'mat'
  | 'bed'
  | 'bed_box'
  | 'bed_comfy'
  | 'bed_luxury'
  | 'easel'
  | 'computer'
  | 'pc_mid'
  | 'pc_gamer'
  | 'pc_ultra_luxury'
  | 'diary'
  | 'ball'
  | 'sofa'
  | 'armchair'
  | 'table'
  | 'side_table'
  | 'dining_table'
  | 'bookshelf'
  | 'kitchen_sink'
  | 'kitchen_counter'
  | 'kitchen_stove'
  | 'kitchen_stove_inox'
  | 'stove_cooktop'
  | 'stove_chef_luxury'
  | 'rug_living'
  | 'rug_bedroom'
  | 'rug_bathroom'
  | 'shower_basic'
  | 'shower_electric'
  | 'bathtub'
  | 'bathtub_hydro'
  | 'ofuro'
  | 'toilet_basic'
  | 'toilet_modern'
  | 'grass_tuft'
  | 'pebble_stone'
  | 'wildflower'
  | 'bush'
  | 'indoor_pot'
  | 'fishing_rod'
  | 'basketball_hoop'
  | 'arcade_cabinet'
  | 'acoustic_guitar'
  | 'guitar_electric'
  | 'guitar_pro'
  | 'keyboard_basic'
  | 'piano_upright'
  | 'piano_grand'
  | 'drums_basic'
  | 'drums_rock'
  | 'drums_pro'
  | 'bookshelf_classic'
  | 'bookshelf_luxury'
  | 'nightstand_lamp'
  | 'floor_lamp'
  | 'tv'
  | 'tv_led'
  | 'tv_4k'
  | 'tv_oled_luxury'
  | 'phone_classic'
  | 'mini_lab'
  | 'indoor_trash';

export type TimeOfDay = 'day' | 'dusk' | 'night';

export type WeatherType = 'sunny' | 'cloudy' | 'rainy';

export type PetStatusState =
  | 'WANDERING'
  | 'WALKING_TO_OBJECT'
  | 'EATING'
  | 'HUNGRY_COMPLAINT'
  | 'SLEEPING'
  | 'INSPIRING'
  | 'PAINTING'
  | 'BROWSING'
  | 'WRITING_DIARY'
  | 'PLAYING_BALL'
  | 'PLAYING_MUSIC'
  | 'HARVESTING_GARDEN'
  | 'GARDENING'
  | 'WASHING_SINK'
  | 'FISHING_CAST'
  | 'SWIMMING_LAKE'
  | 'WATCHING_TV'
  | 'BATHING'
  | 'USING_TOILET'
  | 'WORKING'
  | 'CALLING_PLAYER';

export type ComputerActivity = 'gaming' | 'videos' | 'research' | 'sus';

export type TvChannelId = 'football' | 'news' | 'movies';

export interface MessSpot {
  id: string;
  x: number;
  y: number;
  kind: 'mud' | 'crumbs' | 'spill';
  createdAt: number;
}

export type SeedType = 'carrot' | 'tomato' | 'sunflower' | 'golden';

export interface GardenPlot {
  id: string;
  x: number;
  y: number;
  seed: SeedType | null;
  stage: 0 | 1 | 2 | 3;
  watered: boolean;
  growthProgress: number;
  /** Real-time timestamp (ms) when the watered plant finishes growing to stage 3 */
  growthEndTime?: number;
}

export type TraitKey =
  | 'curioso'
  | 'nerd'
  | 'filosofo'
  | 'artistico'
  | 'carinhoso'
  | 'trabalhador'
  | 'preguicoso'
  | 'competitivo';

export interface PetTraits {
  curioso: number;
  nerd: number;
  filosofo: number;
  artistico: number;
  carinhoso: number;
  trabalhador: number;
  preguicoso: number;
  competitivo: number;
}

export type PetGender = 'masculino' | 'feminino';

export type PlayerGender = 'homem' | 'mulher';

export type InitialTemperament =
  | 'fofinho'
  | 'rabugento'
  | 'descolado'
  | 'intelectual';

export type EvolutionStage = 'baixa' | 'media' | 'parceirao';

export type BodyShape = 'round' | 'boxy_robot' | 'ghost_tail' | 'chubby';
export type EarType = 'cat' | 'bat_pointed' | 'bear_round' | 'antennas' | 'horns' | 'none';
export type BackFeature = 'bat_wings' | 'angel_wings' | 'tail' | 'jetpack' | 'none';
export type FaceFeature = 'cute_eyes' | 'robot_visor' | 'fangs' | 'beak';
export type AccessoryStyle =
  | 'scarf'
  | 'crown'
  | 'bow'
  | 'glasses'
  | 'cap'
  | 'sunglasses'
  | 'headphones'
  | 'none';

export type PetCreatorTraitId =
  | 'alegre'
  | 'sonolento'
  | 'triste'
  | 'feliz'
  | 'sortudo'
  | 'zoeiro'
  | 'rabugento'
  | 'carinhoso'
  | 'descolado'
  | 'ativo'
  | 'curioso'
  | 'criativo'
  | 'preguicoso'
  | 'intelectual'
  | 'corajoso';

export type PetArchetypeId =
  | 'fofinho'
  | 'zoeiro'
  | 'descolado'
  | 'rabugento'
  | 'sonolento'
  | 'ativo'
  | 'intelectual'
  | 'sortudo'
  | 'melancolico';

export interface PetAppearance {
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
  accentColor?: string;
  bodyShape: BodyShape;
  earType: EarType;
  backFeature: BackFeature;
  faceFeature: FaceFeature;
  accessory: AccessoryStyle;
  descriptionPrompt?: string;
  /** Optional preset from the 50-animal/creature catalog */
  catalogId?: string;
  species?: PetResidentSpecies;
  speciesLabel?: string;
  earTrait?: PetResidentEarTrait;
}

export interface Vec2 {
  x: number;
  y: number;
}

export type LeisureActivityKey = 'easel' | 'computer' | 'ball' | 'diary' | 'garden' | 'music';

export type FoodSlotPeriod = 'morning' | 'meal' | 'snack';

export type FoodItemId =
  | 'coffee'
  | 'toast'
  | 'fruits'
  | 'pf'
  | 'soup'
  | 'roasted_fish'
  | 'cake'
  | 'snack'
  | 'fish_lambari'
  | 'fish_carpa'
  | 'fish_salmao'
  | 'fish_robalo'
  | 'fish_dragao';

export type FridgeInventory = Record<FoodItemId, number>;

export type SkillKey =
  | 'culinaria'
  | 'pesca'
  | 'jardinagem'
  | 'mecanica'
  | 'criatividade'
  | 'musica';

export type PetSkills = Record<SkillKey, number>;

export type IngredientId =
  | 'eggs_bread'
  | 'seasoning_noodles'
  | 'gourmet_kit'
  | 'garden_veggie';

export type PantryInventory = Record<IngredientId, number>;

export type RecipeId =
  | 'toast_eggs'
  | 'veggie_soup'
  | 'grilled_fish'
  | 'yakisoba'
  | 'gourmet_banquet';

export type FishRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface FishSpecies {
  id: FoodItemId;
  name: string;
  rarity: FishRarity;
  rarityLabel: string;
  sellPrice: number;
  description: string;
  color: string;
  accentColor: string;
  hungerGain: number;
  healthGain: number;
  mentalGain: number;
  inspirationGain: number;
}

export type HappinessRewardId =
  | 'folego_madrugada'
  | 'chave_humor_zoeiro'
  | 'mente_afiada_estante'
  | 'patinha_carinhosa'
  | 'clima_casa_acolhedora'
  | 'farejador_ofertas'
  | 'charme_natural_passeio'
  | 'casca_grossa_drama'
  | 'ritmo_corrida_leve'
  | 'radar_pragas_bagunca'
  | 'sintonia_romance'
  | 'memoria_boa_conversa'
  | 'estomago_regrado'
  | 'olho_clinico_reforma'
  | 'sorte_grande_bairro';

export type DailyWishKind =
  | 'eat_on_time'
  | 'cook_stove_meal'
  | 'relaxing_bath'
  | 'pet_affection'
  | 'praise_pet'
  | 'pc_research'
  | 'wash_dishes'
  | 'work_shift'
  | 'garden_care'
  | 'water_plant'
  | 'watch_tv_channel'
  | 'park_outing'
  | 'use_guitar'
  | 'use_arcade'
  | 'use_toilet'
  | 'use_diary'
  | 'sleep_rest'
  | 'paint_art'
  | 'repair_object'
  | 'read_book';

export interface DailyWish {
  id: string;
  kind: DailyWishKind;
  title: string;
  description: string;
  points: number;
  rewardCoins?: number;
  rewardXp?: number;
  rewardAffinity?: number;
  createdAt: number;
}

export interface HouseComfortSummary {
  score: number;
  label: string;
  energyDrainMult: number;
  funDrainMult: number;
  recoveryMult: number;
  drainReductionPct: number;
  hasLamp: boolean;
  wateredPlantsCount: number;
  cleanFloor: boolean;
}

export interface HouseBill {
  id: string;
  amount: number;
  createdAt: number;
  dueAt: number;
  paid: boolean;
  breakdown: string;
  dueSoonNotified?: boolean;
  hasPaymentMinigame?: boolean;
}

export interface HouseBillState {
  cycleStartAt: number;
  currentBill: HouseBill | null;
  powerWaterCut: boolean;
}

export type MailboxLetterCategory = 'neighborhood' | 'invitation' | 'gift' | 'coupon';

export interface MailboxLetterReward {
  happinessPoints?: number;
  affinity?: number;
  foodId?: FoodItemId;
  foodQty?: number;
  ingredientId?: IngredientId;
  ingredientQty?: number;
  furnitureType?: FurnitureType;
  furnitureQty?: number;
  seeds?: Partial<Record<SeedType, number>>;
}

export interface MailboxLetter {
  id: string;
  category: MailboxLetterCategory;
  sender: string;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  claimed: boolean;
  reward?: MailboxLetterReward;
  inviteHint?: string;
}

export interface MailboxState {
  letters: MailboxLetter[];
  lastLetterAt: number;
  totalReceived: number;
}

export interface PetPersonalityCounters {
  newsAndResearch: number;
  cleaningAndRepairs: number;
  creativeAndDiary: number;
  sportsAndGames: number;
  affectionAndCare: number;
  workAndChores: number;
}

export type AcquiredTraitId =
  | 'competitivo'
  | 'informado'
  | 'sonhador'
  | 'organizado'
  | 'afetuoso'
  | 'dedicado'
  | 'explorador'
  | 'relaxado';

export interface AcquiredTraitInfo {
  id: AcquiredTraitId;
  label: string;
  emoji: string;
  description: string;
  acquired: boolean;
  dominant: boolean;
  score: number;
  hint: string;
}

export interface PlacedFurniture {
  id: string;
  type: FurnitureType;
  x: number;
  y: number;
  foodStock: number;
  maxFoodStock: number;
  /** Optional orientation in degrees for future rotation system (default 0) */
  rotation?: 0 | 90 | 180 | 270;
  /** Optional custom tint color for future painting system */
  color?: string;
  /** 0..1 temporary novelty boost when newly placed on the map */
  noveltyBoost?: number;
  /** True for initial free house furniture */
  isStarter?: boolean;
  /** Accumulated usage count (legacy save compatibility) */
  wearCount?: number;
  /** Hidden 0..100 wear percentage for legacy save compatibility */
  damage?: number;
  /** Hidden remaining durability points (starts at tier maxDurability; never shown as numbers in UI) */
  durability?: number;
  /** Hidden maximum durability points for this furniture tier */
  maxDurability?: number;
  /** True when the appliance/furniture is broken and needs repair */
  isBroken?: boolean;
  /** Hidden 0..100 dirtiness level for soilable bathroom fixtures (never shown numerically in UI) */
  dirtiness?: number;
  /** True when dirtiness reaches 100 and the fixture requires cleaning */
  isDirty?: boolean;
  /** Future-ready telephone evolution tier */
  phoneTier?: 'classic' | 'smartphone';
}

export interface PetState {
  name: string;
  gender: PetGender;
  playerName?: string;
  playerGender?: PlayerGender;
  age?: number;
  initialTemperament: InitialTemperament;
  creatorTraits?: PetCreatorTraitId[];
  petArchetype?: PetArchetypeId;
  petTypeLabel?: string;
  appearance: PetAppearance;
  x: number;
  y: number;
  vx: number;
  vy: number;
  lookX: number;
  lookY: number;
  /** 0..100 where 100 is full and < 35 triggers hunger seeking */
  hunger: number;
  /** 0..100 where 100 is rested and < 30 triggers sleep seeking */
  energy: number;
  /** 0..100 mental energy consumed by painting, browsing, and writing diary */
  mentalEnergy: number;
  /** 0..100 physical hygiene (drops over time, restored by bathroom bath) */
  hygiene: number;
  /** 0..100 physical health affected by sedentary habits vs exercise/natural food */
  health: number;
  /** 0..100 creative inspiration / happiness gauge */
  inspiration: number;
  /** 0..100 internal boredom */
  boredom: number;
  /** 0..100 social convivencia need (100 = satisfied, < 38 = lonely) */
  socialNeed?: number;
  /** 0..100 player-pet affinity */
  affinity: number;
  /** 0..100 residual chat resistance when affinity reaches 0 or after hostile chat */
  chatResistance?: number;
  /** Timestamp (ms) of the last diary-caught confrontation */
  lastDiaryCaughtAt?: number;
  /** Whether the current diary-caught offense can still be forgiven with an apology in chat */
  diaryApologyEligible?: boolean;
  /** Timestamp (ms) until which diary apology is blocked after a repeat offense within 30 min */
  diaryApologyBlockedUntil?: number;
  traits: PetTraits;
  /** Counters of player actions that shape acquired personality traits */
  personalityCounters?: PetPersonalityCounters;
  workCount: number;
  /** Accumulated professional XP */
  careerXp: number;
  /** Career level 1..5 */
  careerLevel: 1 | 2 | 3 | 4 | 5;
  /** Spendable Happiness Points earned from Daily Wishes */
  happinessPoints: number;
  /** Lifetime Happiness Points earned */
  lifetimeHappinessPoints: number;
  /** Unlocked active Happiness Boosts */
  unlockedHappinessRewards: HappinessRewardId[];
  /** Per-pet ordered progression track across the 15-boost pool (early pet-aligned + randomized progression) */
  boostProgressionOrder?: HappinessRewardId[];
  /** Accumulated XP per global skill (levels 1..5 derived from XP) */
  skills?: PetSkills;
  /** Cumulative count of severe neglect incidents (0% hunger or filthy hygiene) */
  neglectCount: number;
  activeComputerActivity: ComputerActivity | null;
  pendingTvChannel?: TvChannelId | null;
  activeWorkReward: number;
  activeWorkLabel: string | null;
  activeWorkXp?: number;
  /** Real-time timestamp (ms) when active work started */
  workStartTime?: number;
  /** Total scheduled duration (ms) of active work shift */
  workDurationMs?: number;
  /** Real-time timestamp (ms) when active work finishes */
  workEndTime?: number;
  /** Real-time timestamp (ms) when active sleep finishes */
  sleepEndTime?: number;
  /** Sleep mode chosen on bed/mat: quick nap (~30s) or deep sleep (100% in ~3.5m) */
  sleepMode?: 'nap' | 'deep';
  /** Target energy percentage for the active sleep session */
  sleepTargetEnergy?: number;
  /** 0..100 bathroom urgency (0 = relieved, >= 70 = urgent) */
  bathroomUrgency?: number;
  targetPlotId: string | null;
  /** True while the pet is carrying the full trash bag out to the exterior trash bin */
  carryingTrashBag?: boolean;
  /** Seconds remaining while grumpy after being caught or neglected */
  grumpyTimer: number;
  /** Seconds remaining while embarrassed after a bathroom accident */
  embarrassedTimer?: number;
  /** Seconds remaining with happy closed eyes during petting/praise */
  happyEyesTimer: number;
  /** Seconds remaining where pet movement is paused for direct interaction */
  interactionPauseTimer: number;
  /** Cooldown before pet proactively walks up to seek affection again */
  affectionSeekCooldown: number;
  /** Short rolling memory log of recent events for chat & diary */
  recentEvents: string[];
  /** Short-term chained observation memories ("um puxa o outro") */
  shortTermMemories?: ShortTermMemoryItem[];
  /** Compact evolutionary long-term memory summary (up to 400 chars) */
  longTermMemory: string;
  /** Timestamp (ms) of last persisted activity */
  lastActiveAt?: number;
  state: PetStatusState;
  stateTimer: number;
  targetFurnitureId: string | null;
  pendingQueuedActionId?: string | null;
  path: Vec2[];
  bubbleText: string | null;
  bubbleKind: 'speech' | 'thought' | 'icon';
  bubbleTimer: number;
  isLookingAtScreen: boolean;
  blinkTimer: number;
  isBlinking: boolean;
  walkCycle: number;
  paintCooldown: number;
  computerCooldown: number;
  diaryCooldown: number;
  ballCooldown: number;
  workCooldown: number;
  musicCooldown?: number;
  pendingDiaryEntry: boolean;
  secondsWithoutAttention: number;
  lastUsedActivityType: LeisureActivityKey | null;
  consecutiveUseCount: number;
  satiationMap: Partial<Record<LeisureActivityKey, number>>;
  /** House expansion tier (0=Kitnet, 1=1 Quarto, 2=Cozinha Separada, 3=2 Quartos) */
  houseTier?: HouseTier;
  /** Selected bath variation during an active BATHING session */
  bathMode?: 'quick' | 'relax' | 'tub';
}

export type MemoryTopicCategory =
  | 'plantas'
  | 'comida'
  | 'contas'
  | 'rotina'
  | 'humor'
  | 'arte'
  | 'pesquisa'
  | 'lago'
  | 'limpeza';

export interface ShortTermMemoryItem {
  id: string;
  category: MemoryTopicCategory;
  observation: string;
  nextPullTopic: string;
  linkedFrom?: string;
  createdAt: number;
}

export interface DailyPcSearchTracker {
  dayKey: string;
  targetCount: 1 | 2;
  usedCount: number;
  lastSearchAt: number;
}

export interface ArtworkEntry {
  id: string;
  title: string;
  explanation: string;
  svg: string;
  mood: string;
  timeOfDay: TimeOfDay;
  createdAt: number;
  isCollaborative?: boolean;
  hungOnWall?: boolean;
  inspiredBy?: string;
  memoryCategory?: MemoryTopicCategory;
}

export interface DiscoveryEntry {
  id: string;
  topic: string;
  learned: string;
  traitKey: TraitKey;
  traitDelta: number;
  mood: string;
  createdAt: number;
  howItStarted?: string;
  sourceCategory?: MemoryTopicCategory;
  isAutonomous?: boolean;
}

export interface DiaryEntry {
  id: string;
  title: string;
  content: string;
  mood: string;
  affinityAtTime: number;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'pet';
  text: string;
  createdAt: number;
  affinityDelta?: number;
  toneNote?: string;
}

export interface WallRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type HouseTier = 0 | 1 | 2 | 3;

export type HouseRoomId = 'main' | 'kitchen' | 'bedroom1' | 'bedroom2' | 'bathroom';

export type FloorStyleId =
  | 'taco'
  | 'porcelanato'
  | 'marmore'
  | 'xadrez'
  | 'cimento'
  | 'carpete';

export interface RoomFloorConfig {
  style: FloorStyleId;
  color: string;
}

export type HouseFloorMap = Record<HouseRoomId, RoomFloorConfig>;

export interface HouseTierInfo {
  tier: HouseTier;
  name: string;
  shortName: string;
  price: number;
  description: string;
  unlockedRooms: HouseRoomId[];
  areaLabel: string;
}

export interface FloorStyleInfo {
  id: FloorStyleId;
  name: string;
  price: number;
  comfortBonus: number;
  description: string;
  defaultColor: string;
  swatches: string[];
}

export interface ZoneArea {
  id: string;
  roomId?: HouseRoomId;
  label: string;
  floor: 'wood-warm' | 'wood-cozy' | 'tile-kitchen' | 'tile-bathroom' | 'grass';
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface FurnitureCatalogItem {
  type: FurnitureType;
  name: string;
  shortName: string;
  description: string;
  radius: number;
  price: number;
  sellPrice?: number;
}

export interface WorkGig {
  id: string;
  title: string;
  shiftHours: 2 | 4 | 6 | 8;
  durationSec: number;
  rewardCoins: number;
  xpReward: number;
  energyCost: number;
  mentalCost: number;
  healthDelta: number;
  traitBoost: TraitKey;
  careerTrack?: CareerHubId;
  requiredLevel?: 1 | 2 | 3 | 4 | 5;
}

export type QuickGigId =
  | 'mercado_gig'
  | 'musica_gig'
  | 'prefeitura_gig'
  | 'lab_ciencia_gig'
  | 'lab_tech_gig';
export type AnyQuickGigId = QuickGigId | 'ice_cream_shop';

export type InstrumentFamily = 'guitar' | 'keyboard' | 'drums';

export type InventoryCategoryKey =
  | 'moveis'
  | 'construcao'
  | 'alimentos'
  | 'livros_instrumentos';

export interface FloorVoucherItem {
  id: string;
  style: FloorStyleId;
  color: string;
  price: number;
  purchasedAt: number;
}

export interface BookChapter {
  chapterNumber: number;
  title: string;
  excerpt: string;
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
}

export interface BookDefinition {
  id: string;
  title: string;
  categoryLabel: string;
  skillKey: SkillKey;
  careerXpBonus: number;
  price: number;
  emoji: string;
  description: string;
  chapters: BookChapter[];
}

export interface BookProgressEntry {
  owned: boolean;
  chaptersRead: number;
  nextReadAt: number;
  completedAt?: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  emoji: string;
  categoryLabel: string;
  rewardCoins: number;
  rewardHappiness: number;
}

export type AchievementUnlockMap = Record<string, number>;

export type QueuedActionKind =
  | 'use_toilet'
  | 'take_bath'
  | 'sleep_bed'
  | 'wash_hands'
  | 'wash_dishes'
  | 'open_fridge'
  | 'serve_food'
  | 'serve_delivery'
  | 'cook_stove'
  | 'cook_stove_recipe'
  | 'water_plot'
  | 'harvest_plot'
  | 'plant_plot_picker'
  | 'plant_plot_seed'
  | 'water_indoor_pot'
  | 'pc_research'
  | 'watch_tv'
  | 'watch_tv_channel'
  | 'play_instrument_solo'
  | 'play_instrument_rhythm'
  | 'open_bookshelf'
  | 'open_easel'
  | 'paint_collab'
  | 'paint_solo'
  | 'open_diary'
  | 'play_ball_penalty'
  | 'play_basketball'
  | 'play_arcade'
  | 'open_lake'
  | 'lake_fish'
  | 'lake_swim'
  | 'repair_furniture'
  | 'clean_furniture'
  | 'clean_mess'
  | 'use_mini_lab'
  | 'pc_tech_project'
  | 'city_gate'
  | 'open_mailbox'
  | 'take_out_trash'
  | 'deposit_outdoor_trash'
  | 'open_phone_hub';

export interface QueuedActionItem {
  id: string;
  kind: QueuedActionKind;
  label: string;
  emoji: string;
  targetPoint: Vec2;
  furnitureId?: string;
  plotId?: string;
  messId?: string;
  sleepMode?: 'nap' | 'deep';
  bathMode?: 'quick' | 'relax' | 'tub';
  seedType?: SeedType;
  foodId?: FoodItemId;
  deliveryId?: 'delivery_snack' | 'delivery_pizza' | 'delivery_marmita';
  recipeId?: RecipeId;
  tvChannel?: TvChannelId;
  bookId?: string;
  preApproved?: boolean;
  repairMode?: 'choice' | 'minigame';
  phase: 'walking' | 'acting';
  createdAt: number;
}

// ============================================================================
// FASE 1A: CITY RESIDENTS, PARK STROLL & ICE CREAM VENDOR
// ============================================================================

export type ResidentGender = 'masculino' | 'feminino';

export type ResidentRole = 'sorveteiro' | 'morador';

export type ResidentLocationStatus =
  | 'at_cart'
  | 'strolling_park'
  | 'working'
  | 'at_home';

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type PetResidentSpecies =
  | 'dog_floppy'
  | 'dog_perky'
  | 'cat'
  | 'rabbit'
  | 'fox'
  | 'bear'
  | 'panda'
  | 'hamster'
  | 'raccoon'
  | 'capybara'
  | 'owl'
  | 'duck_bird'
  | 'turtle'
  | 'axolotl'
  | 'mini_dragon'
  | 'magic_creature';

export type PetResidentEarTrait =
  | 'default'
  | 'spotted'
  | 'striped'
  | 'tufted'
  | 'starry'
  | 'fluffy';

export type PetResidentAccessory =
  | 'none'
  | 'apron'
  | 'glasses'
  | 'bow'
  | 'cap'
  | 'scarf'
  | 'ribbon';

export interface CityResidentAppearance {
  catalogId: string;
  species: PetResidentSpecies;
  speciesLabel: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  eyeColor: string;
  earTrait: PetResidentEarTrait;
  accessory: PetResidentAccessory;
  apronColor?: string;
}

export interface PetResidentCatalogEntry {
  id: string;
  name: string;
  gender: ResidentGender;
  species: PetResidentSpecies;
  speciesLabel: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  eyeColor: string;
  earTrait: PetResidentEarTrait;
  accessory: PetResidentAccessory;
  apronColor?: string;
}

export interface CityResidentRelationshipAxes {
  friendship: number;
  romance: number;
  hostility: number;
  trust: number;
  sympathy: number;
}

export type FriendshipStageId =
  | 'desconhecido'
  | 'conhecido'
  | 'colega'
  | 'amigo'
  | 'melhor_amigo';

export type RomanceStageId =
  | 'sem_interesse'
  | 'paquera'
  | 'interesse_romantico'
  | 'ficante'
  | 'namorado'
  | 'conjuge';

export type HostilityStageId =
  | 'sem_atrito'
  | 'desgosto'
  | 'desafeto'
  | 'inimigo';

export type ComplementaryBondId =
  | 'colega_trabalho'
  | 'confidente_role'
  | 'rivais_amigaveis'
  | 'desconfianca_rixa';

export interface ComplementaryBondBadge {
  id: ComplementaryBondId;
  label: string;
  emoji: string;
  tone: 'sky' | 'emerald' | 'amber' | 'rose';
  description: string;
}

export type CityResidentSocialTone =
  | 'talk'
  | 'compliment'
  | 'funny'
  | 'romantic'
  | 'hostile'
  | 'friendly';

export type CityResidentSocialActionId =
  // Conversar (talk)
  | 'talk_day'
  | 'talk_neighborhood'
  | 'talk_career'
  | 'talk_news'
  | 'talk_advice'
  | 'talk_deep'
  | 'talk_gossip'
  | 'talk_relationship_status'
  | 'talk_apologize'
  // Elogiar (compliment)
  | 'compliment_style'
  | 'compliment_sympathy'
  | 'compliment_talent'
  | 'compliment_energy'
  | 'compliment_best_friend'
  // Piada (funny)
  | 'funny_pun'
  | 'funny_daily'
  | 'funny_imitation'
  | 'funny_inside'
  | 'funny_acid'
  // Paquera / Romântico (romantic)
  | 'romantic_charming_look'
  | 'romantic_gallant'
  | 'romantic_pickup'
  | 'romantic_close_flirt'
  | 'romantic_hold_hands'
  | 'romantic_kiss'
  | 'romantic_curtir_a_dois'
  // Rude / Hostil (hostile)
  | 'hostile_snub'
  | 'hostile_irony'
  | 'hostile_provoke'
  | 'hostile_criticize_style'
  | 'hostile_insult'
  // Legacy action IDs (backward compatibility)
  | 'friendly_chat'
  | 'friendly_compliment'
  | 'friendly_work_tips'
  | 'friendly_confide'
  | 'funny_joke'
  | 'funny_tease_rival'
  | 'romantic_flirt'
  | 'romantic_gift_smile'
  | 'romantic_date_proposal'
  | 'hostile_ignore';

export type ResidentPersonalityArchetype =
  | 'intelectual'
  | 'zoeiro'
  | 'carinhoso'
  | 'rabugento'
  | 'fofoqueiro'
  | 'serio'
  | 'reservado'
  | 'romantico'
  | 'amigavel'
  | 'curioso';

export type ResidentSocialPreference = 'loves' | 'neutral' | 'dislikes';

export interface CityResidentPersonality {
  archetype: ResidentPersonalityArchetype;
  label: string;
  emoji: string;
  bioHint: string;
  gossipStance: 'loves' | 'normal' | 'hates';
  jokesPreference: ResidentSocialPreference;
  directFlirtPreference: ResidentSocialPreference;
  exaggeratedComplimentPreference: ResidentSocialPreference;
  deepTalkPreference: ResidentSocialPreference;
}

export type SocialMilestoneId =
  | 'melhor_amigo'
  | 'namorado'
  | 'conjuge'
  | 'inimigo';

export interface SocialMilestoneBannerData {
  id: SocialMilestoneId;
  residentId: string;
  residentName: string;
  appearance: CityResidentAppearance;
  title: string;
  subtitle: string;
  emoji: string;
  tone: 'emerald' | 'pink' | 'amber' | 'rose';
}

export interface CurtirADoisSceneData {
  residentId: string;
  residentName: string;
  petName: string;
  appearance: CityResidentAppearance;
  speechLine: string;
  romanceGain: number;
  funGain: number;
  happinessGain: number;
}

export interface CityResidentSocialStats {
  workTalkCount: number;
  funnyCount: number;
  deepTalkCount: number;
  romanticCount: number;
  conflictCount: number;
  ignoreCount: number;
  outingCount: number;
  dateCount: number;
  lastInteractionAt?: number;
  recentActionIds?: string[];
  sessionInteractionCount?: number;
  socialSaturation?: number;
  socialCooldownUntil?: number;
  cooldownInsistCount?: number;
  unlockedMilestones?: SocialMilestoneId[];
  curtirADoisCount?: number;
}

export type HouseholdBondType = 'irmaos' | 'casal' | 'melhores_amigos';

export type CityWorkplaceVenueId =
  | 'parque'
  | 'cafeteria'
  | 'mercado'
  | 'loja_instrumentos'
  | 'prefeitura'
  | 'laboratorio';

export interface CityResidentWorkSchedule {
  venueId: CityWorkplaceVenueId;
  venueLabel: string;
  occupationLabel: string;
  startHour: number;
  endHour: number;
  workWeekdays: WeekdayIndex[];
  cafeteriaSlotIndex?: 1 | 2 | 3;
  laboratorioPath?: LaboratorioPathId;
  scheduleSummary: string;
}

export interface CityResidentHouseholdBond {
  bondType: HouseholdBondType;
  bondLabel: string;
  housemateIds: string[];
}

export interface CityHouseholdInfo {
  houseId: string;
  houseNumber: string;
  houseLabel: string;
  sizeVariant: 'terrea' | 'sobrado' | 'mansao';
  maxCapacity: 1 | 2 | 3;
  residentIds: string[];
  bondType: HouseholdBondType | null;
  bondLabel: string | null;
  bondDescription: string | null;
}

export interface CityResidentCohabitationMeta {
  requiredHouseLevel: 3;
  cohabiting: boolean;
  futureMoveInNote: string;
  householdBondContext?: HouseholdBondType | null;
}

export type ParkOutingMode = 'outing' | 'date';

export type ParkOutingActivityId = 'ice_cream' | 'trail_bridge' | 'benches';

export interface ActiveParkOuting {
  residentId: string;
  mode: ParkOutingMode;
  startedAt: number;
  activitiesDone: ParkOutingActivityId[];
  affinityEarned: number;
}

export interface CityResidentInteractionRecord {
  id: string;
  kind:
    | 'greet'
    | 'ice_cream'
    | 'talk'
    | 'compliment'
    | 'friendly'
    | 'funny'
    | 'romantic'
    | 'hostile'
    | 'curtir_a_dois'
    | 'outing'
    | 'date';
  summary: string;
  timestamp: number;
}

export interface CityResidentParkRoll {
  windowId: number;
  windowEndsAt: number;
  inPark: boolean;
  offParkState: 'working' | 'at_home';
}

export interface CityResident {
  id: string;
  name: string;
  gender: ResidentGender;
  age?: number;
  role: ResidentRole;
  dayOffWeekday: WeekdayIndex;
  appearance: CityResidentAppearance;
  personality?: CityResidentPersonality;
  hasMet: boolean;
  firstMetAt?: number;
  lastGreetedAt?: number;
  greetCount: number;
  iceCreamsBought: number;
  relationship: CityResidentRelationshipAxes;
  socialStats: CityResidentSocialStats;
  cohabitation: CityResidentCohabitationMeta;
  interactionHistory: CityResidentInteractionRecord[];
  parkRoll: CityResidentParkRoll;
  /** Cross-house romantic partner ID (random neighborhood romance) */
  romanticPartnerResidentId?: string | null;
  /** True once the player learned whether this resident is single or dating */
  relationshipStatusRevealed?: boolean;
  /** True for out-of-town tourists who visit Parque Municipal (5% roll on entry) */
  isTouristVisitor?: boolean;
  /** Origin city name when isTouristVisitor is true */
  touristOriginCity?: string;
  /** Unlocked contact on the player's house phone (needed for long-distance tourists) */
  unlockedPhoneContact?: boolean;
  /** Temporary park override timestamp (e.g. neighbor seen walking to the park on CityMap) */
  parkOverrideUntil?: number;
  /** Residential lot assigned in the neighborhood (e.g. house-2..house-8) */
  futureHomeHouseId: string;
  /** Household bond when sharing a house with 2 or 3 pets */
  householdBond?: CityResidentHouseholdBond | null;
  /** Workplace & real-clock schedule in the city */
  workSchedule?: CityResidentWorkSchedule;
  /** Job metadata for displays and Sorveteria gig */
  futureJobMeta: {
    occupationLabel: string;
    canOfferPartTimeGig: boolean;
    gigId?: string;
  };
}

export interface CityResidentsSaveState {
  version: 1 | 2 | 3;
  generatedAt: number;
  residents: CityResident[];
  households?: Record<string, CityHouseholdInfo>;
  crossHouseRomancesSeeded?: boolean;
}

export interface TrashCycleState {
  activeSecondsAccumulated: number;
  indoorFull: boolean;
  pestPendingOutdoorDisposal?: boolean;
  totalEmptiedCount: number;
}

export interface HomeVisitorState {
  residentId: string;
  arrivedAt: number;
  expiresAt: number;
}

export type IceCreamMenuItemId =
  | 'popsicle_fruit'
  | 'cone_vanilla'
  | 'double_scoop'
  | 'park_sundae';

export interface IceCreamMenuItem {
  id: IceCreamMenuItemId;
  name: string;
  emoji: string;
  price: number;
  hungerGain: number;
  mentalGain: number;
  happinessGain: number;
  inspirationGain: number;
  affinityGain: number;
  description: string;
}

// ============================================================================
// FASE 2A: EXPANDED CITY, TIERED CAREERS, CAFETERIA & PET MEMORY ENGINE
// ============================================================================

export type CareerHubId =
  | 'mercado'
  | 'loja_instrumentos'
  | 'prefeitura'
  | 'laboratorio_ciencia'
  | 'laboratorio_tech';

export type CityWorkplaceEstablishmentId =
  | 'mercado'
  | 'loja_instrumentos'
  | 'prefeitura'
  | 'laboratorio';

export type LaboratorioPathId = 'ciencia' | 'tech';

export interface CareerTrackState {
  level: 1 | 2 | 3 | 4 | 5;
  xp: number;
  shiftsCompleted: number;
}

export interface ActiveCareerContract {
  trackId: CareerHubId;
  establishmentId: CityWorkplaceEstablishmentId;
  /** Local YYYY-MM-DD when the pet was hired (exempt from absence check) */
  hiredDayKey: string;
  hiredAt: number;
  /** Local YYYY-MM-DD keys where at least one shift or 3 minigames were completed/attended */
  attendedDayKeys: string[];
  /** Local YYYY-MM-DD keys counted as absences within the rolling 7-day window */
  absenceDayKeys: string[];
  /** Last completed local YYYY-MM-DD key evaluated for absence checking */
  lastAbsenceCheckDayKey: string;
  /** Local YYYY-MM-DD key for tracking daily quick minigames toward attendance (3/day) */
  dailyMinigameDayKey?: string;
  /** Count of career minigames completed on dailyMinigameDayKey */
  dailyMinigameCount?: number;
}

export interface DailyVacanciesState {
  dayKey: string;
  openEstablishments: CityWorkplaceEstablishmentId[];
}

export interface CareerDismissalNotice {
  trackId: CareerHubId;
  trackLabel: string;
  emoji: string;
  previousLevel: 1 | 2 | 3 | 4 | 5;
  newLevel: 1 | 2 | 3 | 4 | 5;
  newXp: number;
  absencesCount: number;
  firedAt: number;
}

export interface CareerCelebrationBannerData {
  kind: 'hired' | 'promoted';
  trackId: CareerHubId;
  trackLabel: string;
  venueTitle: string;
  emoji: string;
  level: 1 | 2 | 3 | 4 | 5;
  roleTitle: string;
  payMultiplier: number;
  accentColor: string;
  message: string;
}

export interface CareerProgressState {
  version: 1;
  tracks: Record<CareerHubId, CareerTrackState>;
  laboratorioPath: LaboratorioPathId;
  instrumentMasteryXp: Record<InstrumentFamily, number>;
  scienceResearchCount: number;
  techProjectCount: number;
  activeEmployment?: ActiveCareerContract | null;
  dailyVacancies?: DailyVacanciesState;
  lastDismissalNotice?: CareerDismissalNotice | null;
}

export interface CareerRequirementCheck {
  id: string;
  label: string;
  currentText: string;
  met: boolean;
}

export interface CareerTrackEvaluation {
  trackId: CareerHubId;
  currentLevel: 1 | 2 | 3 | 4 | 5;
  nextLevel: (1 | 2 | 3 | 4 | 5) | null;
  currentRoleTitle: string;
  nextRoleTitle: string | null;
  xp: number;
  xpRequiredForNext: number | null;
  shiftsCompleted: number;
  requirementsForNext: CareerRequirementCheck[];
  canPromote: boolean;
}

export type CafeteriaMenuItemId =
  | 'cafeteria_cappuccino'
  | 'cafeteria_croissant'
  | 'cafeteria_matcha_latte'
  | 'cafeteria_chocolate_cake';

export interface CafeteriaMenuItem {
  id: CafeteriaMenuItemId;
  name: string;
  emoji: string;
  price: number;
  hungerGain: number;
  energyGain: number;
  mentalGain: number;
  inspirationGain: number;
  affinityGain: number;
  description: string;
}

export interface CafeteriaAttendantSlot {
  slotIndex: 1 | 2 | 3;
  shiftLabel: string;
  residentId: string | null;
  residentName: string | null;
  reservedForPhase2B?: boolean;
}

export type StructuredMemoryCategory =
  | 'preference'
  | 'scolding'
  | 'achievement'
  | 'outing'
  | 'extra_shift'
  | 'career';

export interface StructuredPetMemoryFact {
  id: string;
  category: StructuredMemoryCategory;
  text: string;
  tags: string[];
  createdAt: number;
}

export type StyleCacheSource = 'diary' | 'chat' | 'thought';

export interface CachedStyleTemplate {
  id: string;
  source: StyleCacheSource;
  titleTemplate?: string;
  bodyTemplate: string;
  moodTag?: string;
  objectTag?: string;
  createdAt: number;
}

export type LocalSpeechCategory =
  | 'humor_alto'
  | 'cansaco'
  | 'bronca_sujeira'
  | 'conquista'
  | 'periodo_dia'
  | 'relacionamentos_cidade';

export interface SpeechBankEntry {
  id: string;
  category: LocalSpeechCategory;
  template: string;
  learnedFromAi?: boolean;
  createdAt: number;
}

export interface PetMemoryEngineState {
  version: 1;
  facts: StructuredPetMemoryFact[];
  preferencesLearned: string[];
  styleCache: CachedStyleTemplate[];
  speechBank: Record<LocalSpeechCategory, SpeechBankEntry[]>;
}



