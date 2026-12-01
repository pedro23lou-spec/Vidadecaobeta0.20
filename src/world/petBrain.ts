import type {
  CityResidentSocialTone,
  ComputerActivity,
  FurnitureType,
  GardenPlot,
  HouseComfortSummary,
  HouseTier,
  InstrumentFamily,
  LeisureActivityKey,
  PetMemoryEngineState,
  PetState,
  PlacedFurniture,
  SeedType,
  TimeOfDay,
  TraitKey,
  TvChannelId,
  Vec2,
  WeatherType,
  WorkGig,
} from '../types/game';
import {
  getAcquiredPersonalityTraits,
  getEvolutionStage,
  getGenderMeta,
  getLocalPetLine,
  getPlayerAddressMeta,
} from '../services/petPersonality';
import { buildChainedSpontaneousThought } from '../services/curiosityMemory';
import { composeLocalSmartSpeech, resolveLocalSpeechCategory } from '../services/petMemoryEngine';
import {
  computeScaledAffinityGain,
  getActiveHappinessRewards,
  getBathVariationStats,
  getScaledWorkReward,
  HAPPINESS_MAX_POINTS,
  hasHappinessBoost,
  isBlockedByUtilityCut,
  type BathVariationStats,
  type PetSocialReadinessContext,
} from '../services/lifeSystems';
import { getScaledCareerShiftReward, getScaledCareerShiftXp } from '../services/careers';
import {
  computeHouseComfortIndex,
  findPath,
  getApplianceTierBonus,
  getIndoorWindowSpotsForTier,
  getInstrumentFamily,
  getRandomIndoorWalkablePoint,
  getRandomWalkablePoint,
  getZoneNameAt,
  isBathFixtureFurniture,
  isBedFurniture,
  isComputerFurniture,
  isFridgeFurniture,
  isInstrumentFurniture,
  isLampFurniture,
  isPointBlocked,
  isPointInRoom,
  isToiletFurniture,
  isTvFurniture,
  WORK_GATE,
} from './mapData';

const WANDER_THOUGHTS_DAY = [
  'Que dia gostoso para passear!',
  'Adoro explorar cada cantinho.',
  'O que será que tem para fazer?',
];

const WANDER_THOUGHTS_NIGHT = [
  'Os vaga-lumes no quintal são lindos...',
  'A casa fica tão calma à noite.',
  'Será que já é hora de dormir?',
];

const WANDER_THOUGHTS_RAIN = [
  'Adoro o barulhinho da chuva lá fora...',
  'Olhando as gotinhas na janela!',
  'Dia de chuva combina com ficar quentinho em casa.',
];

export const SEEK_PLAYER_TARGET_ID = '__SEEK_PLAYER__';

export function startPetAffectionWalk(
  pet: PetState,
  reason: 'welcome_back' | 'low_mental' | 'low_social'
): void {
  if (pet.state === 'WORKING') return;
  pet.targetFurnitureId = SEEK_PLAYER_TARGET_ID;
  pet.targetPlotId = null;
  pet.activeComputerActivity = null;
  pet.affectionSeekCooldown = 85;

  const houseTier: HouseTier = pet.houseTier ?? 0;
  const frontY = Math.min(885, pet.y + 52);
  const goal: Vec2 = !isPointBlocked(pet.x, frontY, 18, houseTier)
    ? { x: pet.x, y: frontY }
    : { x: 540, y: 660 };

  pet.path = findPath(pet, goal, houseTier);
  pet.state = 'WALKING_TO_OBJECT';
  pet.isLookingAtScreen = true;
  const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
  if (reason === 'low_social') {
    if (pet.initialTemperament === 'rabugento') {
      pet.bubbleText =
        getEvolutionStage(pet.affinity) === 'parceirao'
          ? `Ei ${pa.partner}, tô precisando bater papo ou dar uma volta no parque...`
          : `Ei ${pa.name}, tô mofando sem conversar com ninguém... bora sair ou ir ao parque?`;
    } else if (pet.initialTemperament === 'intelectual') {
      pet.bubbleText = `${pa.name}, sinto falta de uma boa conversa... que tal irmos ao parque conhecer pessoas?`;
    } else {
      pet.bubbleText = `Ei ${pa.name}! Tô carente de papo... vamos conversar ou ir ao parque conhecer gente?`;
    }
  } else {
    pet.bubbleText =
      reason === 'welcome_back'
        ? getLocalPetLine(pet, 'welcome_back')
        : `Ei ${pa.name}... tô meio carente, vem me dar atenção?`;
    if (reason === 'low_mental' && pet.initialTemperament === 'rabugento') {
      pet.bubbleText =
        getEvolutionStage(pet.affinity) === 'parceirao'
          ? `Ei ${pa.partner}, tô precisando trocar uma ideia...`
          : `Ei ${pa.name}... não tô pedindo carinho nem nada, mas aparece aí.`;
    }
  }
  pet.bubbleKind = 'speech';
  pet.bubbleTimer = 5.0;
}

export interface PetTickCallbacks {
  onConsumeFood: (furnitureId: string) => void;
  onExtremeFridgeRaid?: (furnitureId: string | null) => void;
  onHarvestPlot: (plotId: string, seed: SeedType) => void;
  onFinishWork: (
    rewardCoins: number,
    gigTitle: string,
    xpReward: number,
    shiftStartMs?: number
  ) => void;
  onFinishBath?: (bathType: FurnitureType, stats: BathVariationStats) => void;
  onFinishToilet?: () => void;
  onPlayBathWater?: (mode: 'shower' | 'tub') => void;
  onPlayToiletFlush?: () => void;
  onFurnitureUsed?: (furnitureId: string) => void;
  onStartPainting: (petSnapshot: PetState) => void;
  onStartDiscovery: (petSnapshot: PetState) => void;
  onStartDiary: (petSnapshot: PetState) => void;
  onPlayEatSound: () => void;
  onPlayKickSound: () => void;
  onPlayWaterSound?: () => void;
  onFinishEating?: () => void;
  onBathroomAccident?: (x: number, y: number, hygieneLoss: number, affinityLoss: number) => void;
  onIdleAffinityDecay?: (loss: number) => void;
  onMusicSessionTick?: (xpGain: number, family: InstrumentFamily, instrumentType: FurnitureType) => void;
  onQueuedActionArrived?: (actionId: string, pet: PetState) => void;
  onFinishWashSink?: (furnitureId: string | null, pet: PetState) => void;
  onFinishGardening?: (targetPlotId: string | null, targetFurnitureId: string | null, pet: PetState) => void;
  onFishingCastSplash?: () => void;
  onFinishFishingCast?: (pet: PetState) => void;
  onFinishLakeSwim?: (pet: PetState) => void;
  onFinishWatchingTv?: (furnitureId: string | null, channel: TvChannelId, pet: PetState) => void;
}

function addTraitWithBonus(pet: PetState, key: TraitKey, baseDelta: number): void {
  const mult = hasHappinessBoost(pet, 'mente_afiada_estante') ? 1.25 : 1;
  pet.traits[key] = Math.min(100, pet.traits[key] + baseDelta * mult);
}

function addAffinityWithBonus(pet: PetState, baseDelta: number): void {
  const scaled = computeScaledAffinityGain(pet, baseDelta, false);
  pet.affinity = Number(Math.min(100, pet.affinity + scaled).toFixed(2));
}

export function pushPetMemory(pet: PetState, eventText: string): void {
  const cleaned = eventText.trim().slice(0, 120);
  if (!cleaned) return;
  if (pet.recentEvents[0] === cleaned) return;
  pet.recentEvents = [cleaned, ...pet.recentEvents].slice(0, 8);
}

export function describePetMood(pet: PetState): string {
  const gm = getGenderMeta(pet.gender);
  const stage = getEvolutionStage(pet.affinity);
  if ((pet.embarrassedTimer ?? 0) > 0) {
    return `super envergonhad${gm.suffixAO} pelo acidente`;
  }
  if ((pet.hygiene ?? 100) < 25) {
    return `${gm.dirtyAdj} e ${gm.grumpyAdj} precisando de banho`;
  }
  if (pet.affinity <= 0) {
    return `ressentid${gm.suffixAO} e hostil`;
  }
  if (pet.grumpyTimer > 0) {
    return `${gm.grumpyAdj} e ressentid${gm.suffixAO}`;
  }
  if (stage === 'baixa') {
    if (pet.initialTemperament === 'rabugento') return `rabugent${gm.suffixAO} e desconfiad${gm.suffixAO}`;
    if (pet.initialTemperament === 'fofinho') return `${gm.shyAdj} e carente`;
    if (pet.initialTemperament === 'descolado') return `fechad${gm.suffixAO} e zueiro`;
    return `reservad${gm.suffixAO} e analítico`;
  }
  const creatorTraits = pet.creatorTraits ?? [];
  if (pet.hunger < 35) return `${gm.hungryAdj} e dramático`;
  if ((pet.socialNeed ?? 78) < 28) return `carente de conversa e companhia`;
  if (pet.mentalEnergy < 30) return `entediad${gm.suffixAO} querendo diversão`;
  if (pet.health < 40) return `meio sedentário e abatid${gm.suffixAO}`;
  if (pet.energy < (creatorTraits.includes('sonolento') ? 38 : 30)) {
    return `sonolent${gm.suffixAO} e aconchegad${gm.suffixAO}`;
  }
  if (pet.inspiration > 75) return `super inspirad${gm.suffixAO} e criativo`;
  if (pet.boredom > 50) return `entediad${gm.suffixAO} procurando algo novo`;
  if (creatorTraits.includes('triste') && pet.inspiration < 45 && pet.affinity < 75) {
    return `sensível e pensativ${gm.suffixAO}`;
  }
  if (creatorTraits.includes('zoeiro')) {
    return `zueir${gm.suffixAO} e chei${gm.suffixAO} de energia`;
  }
  if (creatorTraits.includes('sortudo')) {
    return `confiante e sortud${gm.suffixAO}`;
  }
  if (creatorTraits.includes('ativo')) {
    return `ativ${gm.suffixAO} e pront${gm.suffixAO} pra agito`;
  }
  if (stage === 'parceirao') {
    return pet.initialTemperament === 'rabugento'
      ? `rabugentinho de fachada, mas ${gm.partnerTitle.toLowerCase()}`
      : `${gm.happyAdj}, leal e super à vontade`;
  }
  return `${gm.happyAdj}, curios${gm.suffixAO} e tranquil${gm.suffixAO}`;
}

export function sendPetToWork(
  pet: PetState,
  gig: WorkGig,
  survivalContext?: {
    coins: number;
    hasFoodInFridge: boolean;
    careerLevelOverride?: 1 | 2 | 3 | 4 | 5;
    careerStreakDays?: number;
  }
): { accepted: boolean; exploitedPenalty: number; reason?: 'grumpy'; survivalMode?: boolean } {
  const gm = getGenderMeta(pet.gender);
  const isSurvivalNeed = Boolean(
    survivalContext &&
      pet.hunger < 30 &&
      (survivalContext.coins < 25 || !survivalContext.hasFoodInFridge)
  );

  pet.targetFurnitureId = null;
  pet.targetPlotId = null;
  pet.activeComputerActivity = null;
  pet.interactionPauseTimer = 0;
  pet.secondsWithoutAttention = 0;
  const startedAt = Date.now();
  const durationMs = gig.durationSec * 1000;
  const streakDays = survivalContext?.careerStreakDays ?? 0;
  const baseWorkReward =
    gig.careerTrack && survivalContext?.careerLevelOverride
      ? getScaledCareerShiftReward(gig.rewardCoins, survivalContext.careerLevelOverride, streakDays)
      : getScaledWorkReward(gig.rewardCoins, pet.careerXp ?? 0);
  pet.activeWorkReward = hasHappinessBoost(pet, 'sorte_grande_bairro')
    ? Math.max(1, Math.round(baseWorkReward * 1.12))
    : baseWorkReward;
  pet.activeWorkLabel = gig.title;
  pet.activeWorkXp = gig.careerTrack
    ? getScaledCareerShiftXp(gig.xpReward, gig.shiftHours, streakDays)
    : gig.xpReward;
  pet.stateTimer = gig.durationSec;
  pet.workStartTime = startedAt;
  pet.workDurationMs = durationMs;
  pet.workEndTime = startedAt + durationMs;
  pet.path = findPath(pet, { x: WORK_GATE.approachX, y: WORK_GATE.approachY }, pet.houseTier ?? 0);
  pet.state = 'WALKING_TO_OBJECT';

  let exploitedPenalty = 0;
  const survivalMode = pet.affinity < 26 && isSurvivalNeed;

  if (survivalMode) {
    pet.grumpyTimer = Math.max(pet.grumpyTimer, 12);
    pet.bubbleText =
      `Ainda estou chatead${gm.suffixAO} com você, mas minha barriga tá roncando e preciso comer...`;
    pushPetMemory(
      pet,
      `Fui trabalhar como ${gig.title} por necessidade porque estava com fome e sem recursos.`
    );
  } else if (pet.hunger < 30 || pet.energy < 30) {
    exploitedPenalty = pet.hunger < 30 && pet.energy < 30 ? 8 : 6;
    pet.affinity = Math.max(0, pet.affinity - exploitedPenalty);
    pet.grumpyTimer = Math.max(pet.grumpyTimer, 22);
    pet.bubbleText =
      pet.hunger < 30
        ? 'Isso é exploração! Tô morrendo de fome e ainda tenho que trabalhar?!'
        : `Isso é exploração! Tô exaust${gm.suffixAO} e você me manda trabalhar?!`;
    pushPetMemory(
      pet,
      `Fui mandado trabalhar como ${gig.title} mesmo com fome/exausto. Me senti explorado!`
    );
  } else if (pet.affinity < 26 || pet.grumpyTimer > 0) {
    pet.bubbleText = `Hmph... tô de mau humor, mas vou cumprir o turno "${gig.title}"!`;
    pushPetMemory(pet, `Cumpri o turno "${gig.title}" mesmo estando emburrado.`);
  } else if (pet.traits.preguicoso >= 45 && pet.traits.trabalhador < 45) {
    pet.bubbleText = 'Aff... trabalhar de novo?! Que preguiça...';
    pushPetMemory(pet, `Fui trabalhar como ${gig.title} mesmo com preguiça.`);
  } else {
    pet.bubbleText =
      pet.initialTemperament === 'rabugento'
        ? `Tá bom, indo fazer ${gig.title}...`
        : `Partiu ${gig.title}!`;
    pushPetMemory(pet, `Fui trabalhar na cidade como ${gig.title}.`);
  }
  pet.bubbleKind = 'speech';
  pet.bubbleTimer = pet.bubbleText.length > 50 ? 5.8 : 4.2;

  pet.energy = Math.max(5, pet.energy - gig.energyCost);
  pet.mentalEnergy = Math.max(0, pet.mentalEnergy - gig.mentalCost);
  pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 6);
  pet.health = Math.max(10, Math.min(100, pet.health + gig.healthDelta));
  pet.workCount += 1;
  addTraitWithBonus(pet, 'trabalhador', 8);
  pet.traits.preguicoso = Math.max(0, pet.traits.preguicoso - 6);
  addTraitWithBonus(pet, gig.traitBoost, 2);
  pet.pendingDiaryEntry = true;

  return { accepted: true, exploitedPenalty, survivalMode };
}

function findClosestFurniture(
  pet: Vec2,
  furniture: PlacedFurniture[],
  predicate: (item: PlacedFurniture) => boolean
): PlacedFurniture | null {
  let best: PlacedFurniture | null = null;
  let bestDist = Infinity;
  for (const item of furniture) {
    if (!predicate(item)) continue;
    const d = Math.hypot(item.x - pet.x, item.y - pet.y);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

export function getApproachPoint(item: PlacedFurniture, houseTier: HouseTier = 0): Vec2 {
  const candidates: Vec2[] =
    isBedFurniture(item.type) ||
    isBathFixtureFurniture(item.type) ||
    isToiletFurniture(item.type)
      ? [{ x: item.x, y: item.y + 2 }]
      : isFridgeFurniture(item.type)
        ? [
            { x: item.x - 22, y: item.y + 38 },
            { x: item.x + 36, y: item.y + 18 },
            { x: item.x, y: item.y + 42 },
          ]
        : [
            { x: item.x, y: item.y + 34 },
            { x: item.x - 34, y: item.y + 12 },
            { x: item.x + 34, y: item.y + 12 },
            { x: item.x, y: item.y - 34 },
          ];

  for (const c of candidates) {
    if (!isPointBlocked(c.x, c.y, 16, houseTier)) {
      return c;
    }
  }
  return { x: item.x, y: item.y + 34 };
}

export function getTvWatchApproachPoint(
  tv: PlacedFurniture,
  furniture: PlacedFurniture[],
  houseTier: HouseTier = 0
): Vec2 {
  const seats = furniture
    .filter((f) => !f.isBroken && (f.type === 'sofa' || f.type === 'armchair'))
    .map((f) => ({
      item: f,
      priority: f.type === 'sofa' ? 0 : 1,
      dist: Math.hypot(f.x - tv.x, f.y - tv.y),
    }))
    .filter((entry) => entry.dist <= 340)
    .sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : a.dist - b.dist));

  const isSpotFree = (pt: Vec2): boolean => {
    if (isPointBlocked(pt.x, pt.y, 16, houseTier)) return false;
    if (Math.hypot(pt.x - tv.x, pt.y - tv.y) < 26) return false;
    return true;
  };

  for (const seatEntry of seats) {
    const seat = seatEntry.item;
    const dx = tv.x - seat.x;
    const dy = tv.y - seat.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    const candidates: Vec2[] = [
      { x: seat.x + ux * 34, y: seat.y + uy * 34 },
      { x: seat.x + ux * 42, y: seat.y + uy * 42 },
      { x: seat.x, y: seat.y + 34 },
      { x: seat.x + 36, y: seat.y + 8 },
      { x: seat.x - 36, y: seat.y + 8 },
      { x: seat.x, y: seat.y - 34 },
    ];
    for (const c of candidates) {
      if (isSpotFree(c)) {
        return c;
      }
    }
  }

  return getApproachPoint(tv, houseTier);
}

export function getPondApproachPoint(from: Vec2, houseTier: HouseTier = 0): Vec2 {
  const shorePoints: Vec2[] = [
    { x: 1034, y: 266 },
    { x: 1142, y: 356 },
    { x: 1252, y: 266 },
    { x: 1142, y: 174 },
  ];
  let best = shorePoints[0];
  let bestDist = Infinity;
  for (const pt of shorePoints) {
    if (isPointBlocked(pt.x, pt.y, 16, houseTier)) continue;
    const d = Math.hypot(pt.x - from.x, pt.y - from.y);
    if (d < bestDist) {
      bestDist = d;
      best = pt;
    }
  }
  return best;
}

export function sendPetToBath(pet: PetState, bathItem: PlacedFurniture): void {
  if (pet.state === 'WORKING') return;
  const houseTier: HouseTier = pet.houseTier ?? 0;
  pet.targetFurnitureId = bathItem.id;
  pet.targetPlotId = null;
  pet.activeComputerActivity = null;
  pet.sleepMode = undefined;
  pet.sleepTargetEnergy = undefined;
  pet.interactionPauseTimer = 0;
  pet.path = findPath(pet, getApproachPoint(bathItem, houseTier), houseTier);
  pet.state = 'WALKING_TO_OBJECT';
  setBubble(pet, 'Indo tomar um banho no banheiro!', 'thought', 2.8);
}

export function sendPetToToilet(pet: PetState, toiletItem: PlacedFurniture): void {
  if (pet.state === 'WORKING') return;
  const houseTier: HouseTier = pet.houseTier ?? 0;
  pet.targetFurnitureId = toiletItem.id;
  pet.targetPlotId = null;
  pet.activeComputerActivity = null;
  pet.sleepMode = undefined;
  pet.sleepTargetEnergy = undefined;
  pet.interactionPauseTimer = 0;
  pet.path = findPath(pet, getApproachPoint(toiletItem, houseTier), houseTier);
  pet.state = 'WALKING_TO_OBJECT';
  setBubble(pet, 'Com licença, indo ao banheiro...', 'thought', 2.8);
}

export function sendPetToBed(
  pet: PetState,
  bedItem: PlacedFurniture,
  mode: 'nap' | 'deep'
): void {
  if (pet.state === 'WORKING') return;
  const houseTier: HouseTier = pet.houseTier ?? 0;
  pet.targetFurnitureId = bedItem.id;
  pet.targetPlotId = null;
  pet.activeComputerActivity = null;
  pet.sleepMode = mode;
  pet.sleepTargetEnergy = mode === 'nap' ? Math.min(100, pet.energy + 38) : 100;
  pet.sleepEndTime = undefined;
  pet.interactionPauseTimer = 0;
  pet.path = findPath(pet, getApproachPoint(bedItem, houseTier), houseTier);
  pet.state = 'WALKING_TO_OBJECT';
  setBubble(
    pet,
    mode === 'nap' ? 'Indo tirar um cochilo rápido!' : 'Indo dormir profundamente até recarregar tudo!',
    'thought',
    3.0
  );
}

export function sendPetToPaint(pet: PetState, easelItem: PlacedFurniture): void {
  if (pet.state === 'WORKING') return;
  const houseTier: HouseTier = pet.houseTier ?? 0;
  pet.targetFurnitureId = easelItem.id;
  pet.targetPlotId = null;
  pet.activeComputerActivity = null;
  pet.interactionPauseTimer = 0;
  pet.path = findPath(pet, getApproachPoint(easelItem, houseTier), houseTier);
  pet.state = 'WALKING_TO_OBJECT';
  setBubble(pet, 'Oba! Indo pintar um quadro no cavalete!', 'speech', 3.2);
}

export function sendPetToPlayMusic(pet: PetState, instrumentItem: PlacedFurniture): void {
  if (pet.state === 'WORKING') return;
  const houseTier: HouseTier = pet.houseTier ?? 0;
  const family = getInstrumentFamily(instrumentItem.type);
  pet.targetFurnitureId = instrumentItem.id;
  pet.targetPlotId = null;
  pet.activeComputerActivity = null;
  pet.interactionPauseTimer = 0;
  pet.path = findPath(pet, getApproachPoint(instrumentItem, houseTier), houseTier);
  pet.state = 'WALKING_TO_OBJECT';
  setBubble(
    pet,
    family === 'drums'
      ? 'Bora mandar um som na bateria!'
      : family === 'keyboard'
        ? 'Indo tocar umas notas no teclado!'
        : 'Indo tirar um som nas cordas!',
    'speech',
    3.2
  );
}

function chooseComputerActivity(pet: PetState, allowResearch = true): ComputerActivity {
  const highGamerNerd = pet.traits.nerd >= 65;
  const ct = pet.creatorTraits ?? [];
  const weights: Array<{ act: ComputerActivity; w: number }> = [
    {
      act: 'gaming',
      w:
        20 +
        pet.traits.nerd * 0.48 +
        pet.traits.preguicoso * 0.3 +
        (highGamerNerd ? 25 : 0) +
        (ct.includes('zoeiro') ? 18 : 0),
    },
    {
      act: 'videos',
      w:
        22 +
        pet.traits.preguicoso * 0.4 +
        (ct.includes('sonolento') || ct.includes('preguicoso') ? 16 : 0),
    },
    {
      act: 'research',
      w:
        24 +
        pet.traits.curioso * 0.5 +
        pet.traits.filosofo * 0.3 +
        (ct.includes('intelectual') || ct.includes('curioso') ? 20 : 0),
    },
    { act: 'sus', w: 14 + pet.traits.curioso * 0.2 + (ct.includes('zoeiro') ? 10 : 0) },
  ];
  if (!allowResearch || pet.mentalEnergy <= 15) {
    weights[2].w = 0;
  }
  const total = weights.reduce((s, item) => s + item.w, 0);
  let r = Math.random() * total;
  for (const item of weights) {
    r -= item.w;
    if (r <= 0) return item.act;
  }
  return 'videos';
}

function recordActivityUse(
  pet: PetState,
  activity: LeisureActivityKey,
  usedItem?: PlacedFurniture | null
): void {
  if (pet.lastUsedActivityType === activity) {
    pet.consecutiveUseCount = (pet.consecutiveUseCount || 0) + 1;
  } else {
    pet.lastUsedActivityType = activity;
    pet.consecutiveUseCount = 1;
  }

  const prevSat = pet.satiationMap?.[activity] ?? 0;
  const step =
    activity === 'computer' && pet.traits.nerd >= 65
      ? 0.1
      : 0.32 + Math.min(0.18, (pet.consecutiveUseCount - 1) * 0.08);

  pet.satiationMap = {
    ...(pet.satiationMap ?? {}),
    [activity]: Math.min(1, prevSat + step),
  };

  if (usedItem && typeof usedItem.noveltyBoost === 'number' && usedItem.noveltyBoost > 0) {
    usedItem.noveltyBoost = Math.max(0, usedItem.noveltyBoost - 0.28);
  }
}

function isValidBubbleText(
  text: string | null | undefined,
  kind: 'speech' | 'thought' | 'icon' = 'speech'
): boolean {
  if (typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (kind === 'icon') return true;
  return !/^[.…·\s\-_!?,;:]+$/.test(trimmed);
}

function setBubble(
  pet: PetState,
  text: string,
  kind: 'speech' | 'thought' | 'icon' = 'speech',
  duration = 4.6
): void {
  if (!isValidBubbleText(text, kind)) {
    pet.bubbleText = null;
    pet.bubbleTimer = 0;
    return;
  }
  const clean = text.trim();
  pet.bubbleText = clean;
  pet.bubbleKind = kind;
  if (kind === 'icon') {
    pet.bubbleTimer = duration;
    return;
  }
  const readableMin =
    clean.length > 48
      ? Math.min(8.2, 5.6 + (clean.length - 48) * 0.04)
      : Math.max(4.6, duration);
  pet.bubbleTimer = Math.max(duration, readableMin);
}

export function stepPetSimulation(
  pet: PetState,
  furniture: PlacedFurniture[],
  gardenPlots: GardenPlot[],
  coins: number,
  dtReal: number,
  timeScale: number,
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  isPaintingApiBusy: boolean,
  isDiscoveryApiBusy: boolean,
  isDiaryApiBusy: boolean,
  callbacks: PetTickCallbacks,
  isRadialMenuOpen = false,
  utilitiesCut = false,
  canAutonomousPaint = true,
  roomComfortBonus = 0,
  messCount = 0,
  houseComfort?: HouseComfortSummary,
  holdIdleAtTarget = false,
  petMemoryEngine?: PetMemoryEngineState
): void {
  const dt = Math.min(dtReal * timeScale, 0.12);
  const nowMs = Date.now();
  const gm = getGenderMeta(pet.gender);
  const houseTier: HouseTier = pet.houseTier ?? 0;
  const resolvedComfort =
    houseComfort ??
    computeHouseComfortIndex({
      furniture,
      houseTier,
      messCount,
      wateredGardenPlotsCount: gardenPlots.filter((p) => p.watered).length,
      unlockedHappinessRewards: pet.unlockedHappinessRewards,
    });
  const comfortMult = Math.max(
    0.82,
    resolvedComfort.recoveryMult + Math.min(0.1, Math.max(0, roomComfortBonus) * 0.008)
  );

  // Blinking
  pet.blinkTimer -= dtReal;
  if (pet.blinkTimer <= 0) {
    if (pet.isBlinking) {
      pet.isBlinking = false;
      pet.blinkTimer = 2.4 + Math.random() * 2.8;
    } else {
      pet.isBlinking = true;
      pet.blinkTimer = 0.13;
    }
  }

  // Cooldowns (AI API cooldowns tick in real seconds so 5x speed does not spam API quota)
  if (pet.paintCooldown > 0) pet.paintCooldown = Math.max(0, pet.paintCooldown - dtReal);
  if (pet.computerCooldown > 0) pet.computerCooldown = Math.max(0, pet.computerCooldown - dtReal);
  if (pet.diaryCooldown > 0) pet.diaryCooldown = Math.max(0, pet.diaryCooldown - dtReal);
  if (pet.ballCooldown > 0) pet.ballCooldown = Math.max(0, pet.ballCooldown - dt);
  if (pet.workCooldown > 0) pet.workCooldown = Math.max(0, pet.workCooldown - dt);
  if ((pet.musicCooldown ?? 0) > 0) pet.musicCooldown = Math.max(0, (pet.musicCooldown ?? 0) - dt);
  const hasCascaGrossa = hasHappinessBoost(pet, 'casca_grossa_drama');
  if (pet.grumpyTimer > 0) {
    pet.grumpyTimer = Math.max(0, pet.grumpyTimer - dtReal * (hasCascaGrossa ? 2 : 1));
  }
  if ((pet.embarrassedTimer ?? 0) > 0) {
    pet.embarrassedTimer = Math.max(0, (pet.embarrassedTimer ?? 0) - dtReal);
  }
  if (pet.happyEyesTimer > 0) pet.happyEyesTimer = Math.max(0, pet.happyEyesTimer - dtReal);
  if (pet.interactionPauseTimer > 0) {
    pet.interactionPauseTimer = Math.max(0, pet.interactionPauseTimer - dtReal);
  }
  if (pet.affectionSeekCooldown > 0) {
    pet.affectionSeekCooldown = Math.max(0, pet.affectionSeekCooldown - dtReal);
  }

  // Natural recovery of satiation & slow decay of furniture novelty
  if (pet.satiationMap) {
    const keys: LeisureActivityKey[] = ['easel', 'computer', 'ball', 'diary', 'garden', 'music'];
    for (const k of keys) {
      const val = pet.satiationMap[k];
      if (typeof val === 'number' && val > 0) {
        pet.satiationMap[k] = Math.max(0, val - 0.015 * dt);
      }
    }
  }
  for (const item of furniture) {
    if (typeof item.noveltyBoost === 'number' && item.noveltyBoost > 0) {
      item.noveltyBoost = Math.max(0, item.noveltyBoost - 0.006 * dtReal);
    }
  }

  if (pet.bubbleTimer > 0) {
    pet.bubbleTimer -= dtReal;
    if (pet.bubbleTimer <= 0) {
      pet.bubbleText = null;
    }
  }

  const hasCozyHome = hasHappinessBoost(pet, 'clima_casa_acolhedora');
  const hasFolegoMadrugada = hasHappinessBoost(pet, 'folego_madrugada');
  const hasEstomagoRegrado = hasHappinessBoost(pet, 'estomago_regrado');
  const cozyHygieneFactor = hasCozyHome ? 0.78 : 1;
  const estomagoFactor = hasEstomagoRegrado ? 0.75 : 1;
  const isDuskOrNight = timeOfDay === 'night' || timeOfDay === 'dusk';
  const folegoFactor = hasFolegoMadrugada ? (isDuskOrNight ? 0.7 : 0.8) : 1;

  // Work state uses real-time workEndTime timestamp (also accelerated proportionally when timeScale > 1)
  if (pet.state === 'WORKING') {
    pet.vx = 0;
    pet.vy = 0;
    pet.secondsWithoutAttention = 0;
    // Gentle drain during multi-hour real shifts so 2h/4h/8h shifts don't zero needs while online
    pet.hunger = Math.max(12, pet.hunger - 0.002 * estomagoFactor * dt);
    pet.energy = Math.max(12, pet.energy - 0.0018 * folegoFactor * dt);
    pet.hygiene = Math.max(10, (pet.hygiene ?? 100) - 0.004 * cozyHygieneFactor * dt);
    pet.mentalEnergy = Math.max(8, pet.mentalEnergy - 0.006 * folegoFactor * dt);
    pet.socialNeed = Math.max(12, (pet.socialNeed ?? 78) - 0.004 * dt);

    if (!pet.workEndTime) {
      pet.workEndTime = nowMs + Math.max(1, pet.stateTimer) * 1000;
    } else if (timeScale > 1) {
      const accelMs = (dt - dtReal) * 1000;
      pet.workEndTime -= accelMs;
      if (pet.workStartTime) {
        pet.workStartTime -= accelMs;
      }
    }

    const remainingMs = Math.max(0, pet.workEndTime - nowMs);
    pet.stateTimer = remainingMs / 1000;

    if (remainingMs <= 0) {
      const reward = pet.activeWorkReward || 65;
      const label = pet.activeWorkLabel || 'Turno na cidade';
      const xpReward = pet.activeWorkXp ?? 10;
      const shiftStartMs = pet.workStartTime;
      pet.x = WORK_GATE.approachX;
      pet.y = WORK_GATE.approachY;
      pet.state = 'WANDERING';
      pet.secondsWithoutAttention = 0;
      pet.activeWorkReward = 0;
      pet.activeWorkLabel = null;
      pet.activeWorkXp = undefined;
      pet.workStartTime = undefined;
      pet.workDurationMs = undefined;
      pet.workEndTime = undefined;
      pet.workCooldown = 25;
      pet.stateTimer = 1.5;
      setBubble(pet, `Voltei! Ganhei +${reward} moedas!`, 'speech', 5.0);
      callbacks.onFinishWork(reward, label, xpReward, shiftStartMs);
    }
    return;
  }

  // Need rates: reduced passively by house comfort / cozy score
  if (pet.state !== 'EATING') {
    pet.hunger = Math.max(0, pet.hunger - 0.3 * estomagoFactor * dt);
  }
  if (pet.state !== 'SLEEPING') {
    pet.energy = Math.max(0, pet.energy - 0.19 * resolvedComfort.energyDrainMult * folegoFactor * dt);
  }
  const hasLampInHouse = resolvedComfort.hasLamp || furniture.some((f) => isLampFurniture(f.type));
  const nearLampInHouse = hasLampInHouse
    ? furniture.some((f) => isLampFurniture(f.type) && Math.hypot(f.x - pet.x, f.y - pet.y) <= 185)
    : false;
  if (
    pet.state !== 'SLEEPING' &&
    pet.state !== 'BATHING' &&
    pet.state !== 'USING_TOILET' &&
    pet.state !== 'PLAYING_BALL' &&
    pet.state !== 'PLAYING_MUSIC' &&
    pet.state !== 'WATCHING_TV' &&
    !(pet.state === 'BROWSING' && pet.activeComputerActivity !== 'research')
  ) {
    const messFunDrain = messCount > 0 ? Math.min(0.16, messCount * 0.07) : 0;
    const funDecay = (nearLampInHouse ? 0.15 : hasLampInHouse ? 0.2 : 0.25) + messFunDrain;
    pet.mentalEnergy = Math.max(
      0,
      pet.mentalEnergy - funDecay * resolvedComfort.funDrainMult * folegoFactor * dt
    );
  }
  if (pet.state !== 'SLEEPING' && pet.state !== 'USING_TOILET') {
    pet.bathroomUrgency = Math.min(100, (pet.bathroomUrgency ?? 0) + 0.16 * estomagoFactor * dt);
  }
  const hygieneDrain =
    pet.state === 'BATHING' || pet.state === 'USING_TOILET'
      ? 0
      : pet.state === 'PLAYING_BALL'
        ? 0.42
        : pet.state === 'SLEEPING'
          ? 0.08
          : 0.22;
  pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - hygieneDrain * cozyHygieneFactor * dt);

  // Social need (convívio): drops gradually when isolated and gently erodes Diversão when low
  const socialBoostFactor = hasHappinessBoost(pet, 'patinha_carinhosa') ? 0.8 : 1;
  const socialDecayRate = pet.state === 'SLEEPING' ? 0.04 : 0.14 * socialBoostFactor;
  pet.socialNeed = Math.max(0, (pet.socialNeed ?? 78) - socialDecayRate * dt);
  if ((pet.socialNeed ?? 78) < 40 && pet.state !== 'SLEEPING') {
    const lonelinessFunDrain = (pet.socialNeed ?? 78) < 20 ? 0.16 : 0.09;
    pet.mentalEnergy = Math.max(0, pet.mentalEnergy - lonelinessFunDrain * dt);
    pet.boredom = Math.min(100, pet.boredom + 0.25 * dt);
  }

  // Bathroom accident when Banheiro reaches 0% (bathroomUrgency >= 100)
  if (
    (pet.bathroomUrgency ?? 0) >= 100 &&
    pet.state !== 'USING_TOILET' &&
    pet.state !== 'SLEEPING'
  ) {
    pet.bathroomUrgency = 0;
    const prevHygiene = pet.hygiene ?? 100;
    pet.hygiene = Math.max(0, prevHygiene - 45);
    const hygieneLoss = Math.max(0, Math.round(prevHygiene - pet.hygiene));
    const prevAff = pet.affinity;
    pet.affinity = Math.max(0, prevAff - 6);
    const affinityLoss = Math.max(0, Math.round(prevAff - pet.affinity));
    pet.embarrassedTimer = 90;
    pet.happyEyesTimer = 0;
    pet.isLookingAtScreen = false;
    pet.targetFurnitureId = null;
    pet.targetPlotId = null;
    pet.activeComputerActivity = null;
    pet.path = [];
    pet.state = 'WANDERING';
    pet.stateTimer = 2.8;
    pet.pendingDiaryEntry = true;
    pushPetMemory(
      pet,
      'Não consegui segurar a tempo e fiz xixi na calça... morri de vergonha!'
    );
    setBubble(
      pet,
      `Ai, que vergonha!! Não deu tempo de ir ao banheiro... 😳💧`,
      'speech',
      5.5
    );
    callbacks.onBathroomAccident?.(pet.x, pet.y, hygieneLoss, affinityLoss);
  }

  // Neglect check: hunger === 0 or filthy hygiene (< 25) causes temporary resentment even for sweet pets
  if (pet.hunger <= 0 || pet.hygiene < 25) {
    const wasResentful = pet.grumpyTimer > 0.5;
    pet.grumpyTimer = Math.max(pet.grumpyTimer, 18);
    if (!wasResentful) {
      pet.neglectCount = (pet.neglectCount ?? 0) + 1;
      pet.pendingDiaryEntry = true;
      pushPetMemory(
        pet,
        pet.hunger <= 0
          ? 'Fiquei com a barriga zerada de fome e fiquei ressentido.'
          : 'Fiquei sujo e fedendo precisando de banho no banheiro.'
      );
      if (pet.hygiene < 25 && !pet.bubbleText) {
        setBubble(pet, getLocalPetLine(pet, 'dirty'), 'speech', 3.6);
      }
    }
  }

  if (
    pet.state !== 'PAINTING' &&
    pet.state !== 'INSPIRING' &&
    pet.state !== 'BROWSING' &&
    pet.state !== 'WRITING_DIARY' &&
    pet.state !== 'PLAYING_BALL' &&
    pet.state !== 'PLAYING_MUSIC' &&
    pet.state !== 'WASHING_SINK' &&
    pet.state !== 'GARDENING' &&
    pet.state !== 'FISHING_CAST' &&
    pet.state !== 'SWIMMING_LAKE' &&
    pet.state !== 'WATCHING_TV'
  ) {
    pet.boredom = Math.min(100, pet.boredom + 1.1 * dt);
  }

  // Dynamic affinity decay: gradual after grace, escalating sharply below 15% based on critical needs count
  const criticalNeedsCount = [
    pet.hunger < 30,
    pet.energy < 30,
    (pet.hygiene ?? 100) < 30,
    pet.mentalEnergy < 30,
    pet.health < 35,
  ].filter(Boolean).length;

  const INACTIVITY_GRACE_SECONDS = 480;
  const INACTIVITY_DECAY_INTERVAL_SECONDS = hasHappinessBoost(pet, 'patinha_carinhosa')
    ? Math.round(160 / 0.7)
    : 160;
  pet.secondsWithoutAttention = (pet.secondsWithoutAttention ?? 0) + dtReal;
  if (
    pet.secondsWithoutAttention >=
    INACTIVITY_GRACE_SECONDS + INACTIVITY_DECAY_INTERVAL_SECONDS
  ) {
    const overtime = pet.secondsWithoutAttention - INACTIVITY_GRACE_SECONDS;
    const ticks = Math.floor(overtime / INACTIVITY_DECAY_INTERVAL_SECONDS);
    pet.secondsWithoutAttention -= ticks * INACTIVITY_DECAY_INTERVAL_SECONDS;
    const prevAff = pet.affinity;
    pet.affinity = Math.max(0, pet.affinity - ticks);
    if (pet.affinity <= 0 && prevAff > 0) {
      pet.chatResistance = 100;
    }
    const actualLoss = Math.max(0, Math.round(prevAff - pet.affinity));
    if (actualLoss > 0) {
      setBubble(
        pet,
        `Ei... tô me sentindo meio esquecid${gm.suffixAO} aqui...`,
        'thought',
        3.4
      );
      pushPetMemory(pet, 'Fiquei esperando você interagir comigo por um bom tempo.');
      callbacks.onIdleAffinityDecay?.(actualLoss);
    }
  }

  // Critical needs + low affinity (< 15%) escalating decay to 0 (Ressentido / Hostil)
  if (pet.affinity > 0 && pet.affinity < 15 && criticalNeedsCount >= 1) {
    const escalatedRate =
      criticalNeedsCount >= 3 ? 0.95 : criticalNeedsCount === 2 ? 0.5 : 0.22;
    const prevAff = pet.affinity;
    pet.affinity = Math.max(0, pet.affinity - escalatedRate * dtReal);
    if (prevAff > 0 && pet.affinity <= 0) {
      pet.chatResistance = 100;
      pet.grumpyTimer = Math.max(pet.grumpyTimer, 35);
      pet.pendingDiaryEntry = true;
      pushPetMemory(
        pet,
        `Minha afinidade zerou com ${criticalNeedsCount} necessidades críticas sem cuidado. Estou ressentido e hostil.`
      );
      setBubble(
        pet,
        `Cansei de esperar com tudo no vermelho... tô ressentid${gm.suffixAO}!`,
        'speech',
        5.0
      );
    }
  } else if (pet.secondsWithoutAttention >= INACTIVITY_GRACE_SECONDS) {
    if (pet.hunger < 20 && pet.state !== 'EATING') {
      pet.affinity = Math.max(0, pet.affinity - 0.45 * dtReal);
      if (pet.affinity <= 0) pet.chatResistance = 100;
    }
    if (pet.energy < 15 && pet.state !== 'SLEEPING') {
      pet.affinity = Math.max(0, pet.affinity - 0.35 * dtReal);
      if (pet.affinity <= 0) pet.chatResistance = 100;
    }
  }

  // Sedentary health effect vs outdoor walking
  if (pet.state === 'BROWSING' && pet.activeComputerActivity === 'gaming') {
    pet.health = Math.max(10, pet.health - 0.8 * dt);
  } else if (pet.state === 'SLEEPING') {
    if (pet.workCount === 0 && pet.traits.preguicoso < 65) {
      pet.traits.preguicoso = Math.min(65, pet.traits.preguicoso + 0.14 * dt);
    }
  } else if (pet.state === 'WANDERING') {
    const lamps = furniture.filter((f) => isLampFurniture(f.type));
    const nearLamp = lamps.some((l) => Math.hypot(l.x - pet.x, l.y - pet.y) <= 185);
    const hasLamp = lamps.length > 0;
    const lampInspBonus = nearLamp ? 0.65 : hasLamp ? 0.22 : 0;
    pet.inspiration = Math.min(hasLamp ? 95 : 85, pet.inspiration + (0.4 + lampInspBonus) * dt);
    const zone = getZoneNameAt(pet.x, pet.y, houseTier);
    if (zone === 'Quintal') {
      pet.health = Math.min(100, pet.health + 0.2 * dt);
    } else {
      pet.health = Math.max(15, pet.health - 0.08 * dt);
    }
    if ((pet.creatorTraits ?? []).includes('ativo') && zone === 'Quintal') {
      pet.health = Math.min(100, pet.health + 0.14 * dt);
    }
    if ((pet.creatorTraits ?? []).includes('sortudo') && Math.random() < 0.008 * dt) {
      pet.inspiration = Math.min(100, pet.inspiration + 1.5);
    }
    if (pet.workCount === 0 && pet.traits.preguicoso < 55) {
      pet.traits.preguicoso = Math.min(55, pet.traits.preguicoso + 0.06 * dt);
    }
  } else if (pet.state === 'INSPIRING' || pet.state === 'PAINTING') {
    pet.inspiration = Math.min(100, pet.inspiration + 12 * dt);
  }

  // Validate target furniture still exists
  if (pet.targetFurnitureId && pet.targetFurnitureId !== SEEK_PLAYER_TARGET_ID) {
    const stillExists = furniture.some((f) => f.id === pet.targetFurnitureId);
    if (
      !stillExists &&
      pet.state !== 'PAINTING' &&
      pet.state !== 'BROWSING' &&
      pet.state !== 'WRITING_DIARY'
    ) {
      pet.targetFurnitureId = null;
      pet.path = [];
      pet.state = 'WANDERING';
      pet.stateTimer = 0.5;
      pet.isLookingAtScreen = false;
    }
  }

  // Pause pet movement smoothly while the radial menu is open or shortly after interaction
  if (
    isRadialMenuOpen ||
    (pet.interactionPauseTimer > 0 &&
      (pet.state === 'WANDERING' ||
        pet.state === 'WALKING_TO_OBJECT' ||
        pet.state === 'CALLING_PLAYER'))
  ) {
    pet.vx = 0;
    pet.vy = 0;
    pet.isLookingAtScreen = true;
    return;
  }

  switch (pet.state) {
    case 'CALLING_PLAYER': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = true;
      pet.stateTimer -= dtReal;
      if (pet.stateTimer <= 0) {
        pet.isLookingAtScreen = false;
        pet.state = 'WANDERING';
        pet.stateTimer = 1.5;
      }
      return;
    }

    case 'EATING': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      pet.hunger = Math.min(100, pet.hunger + 22 * dt);
      pet.stateTimer -= dt;
      if (pet.stateTimer <= 0 || pet.hunger >= 96) {
        pet.bathroomUrgency = Math.min(
          100,
          (pet.bathroomUrgency ?? 0) + (hasEstomagoRegrado ? 6 : 8)
        );
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.stateTimer = 2.0;
        setBubble(pet, 'Barriguinha cheia, que delícia!', 'speech', 3.0);
        callbacks.onFinishEating?.();
      }
      return;
    }

    case 'SLEEPING': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      const bedItem = furniture.find((f) => f.id === pet.targetFurnitureId);
      const sleepMode = pet.sleepMode ?? 'deep';
      const targetEnergy =
        typeof pet.sleepTargetEnergy === 'number'
          ? pet.sleepTargetEnergy
          : bedItem
            ? sleepMode === 'nap'
              ? Math.min(100, pet.energy + 38)
              : 100
            : 48;

      if (!pet.sleepEndTime) {
        const durationSec =
          sleepMode === 'nap'
            ? 30
            : bedItem
              ? Math.max(45, ((100 - pet.energy) / 100) * 210)
              : 45;
        pet.sleepEndTime = nowMs + durationSec * 1000;
        pet.sleepTargetEnergy = targetEnergy;
      } else if (timeScale > 1) {
        pet.sleepEndTime -= (dt - dtReal) * 1000;
      }

      const remainingSec = Math.max(0.1, (pet.sleepEndTime - nowMs) / 1000);
      const remainingEnergy = Math.max(0, targetEnergy - pet.energy);
      const sleepRate = remainingEnergy / remainingSec;
      const hasLamp = furniture.some((f) => isLampFurniture(f.type));

      pet.energy = Math.min(
        targetEnergy,
        pet.energy + sleepRate * (hasFolegoMadrugada ? 1.18 : 1) * dt
      );
      pet.mentalEnergy = Math.min(
        100,
        pet.mentalEnergy + (1.4 + (hasLamp ? 0.6 : 0)) * comfortMult * dt
      );
      if (hasLamp) {
        pet.inspiration = Math.min(100, pet.inspiration + 0.6 * dt);
      }
      pet.boredom = Math.max(0, pet.boredom - 1.5 * dt);

      if (pet.energy >= targetEnergy - 0.3 || nowMs >= pet.sleepEndTime) {
        pet.energy = Math.min(100, Math.max(pet.energy, targetEnergy));
        const finishedMode = sleepMode;
        const usedBedId = bedItem?.id ?? null;
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.sleepEndTime = undefined;
        pet.sleepMode = undefined;
        pet.sleepTargetEnergy = undefined;
        pet.stateTimer = 1.5;
        if (usedBedId) {
          callbacks.onFurnitureUsed?.(usedBedId);
        }
        setBubble(
          pet,
          finishedMode === 'nap'
            ? 'Cochilo bom! Já recarreguei um gás!'
            : 'Sono profundo completo! 100% renovado!',
          'speech',
          3.2
        );
      }
      return;
    }

    case 'USING_TOILET': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      const toiletItem = furniture.find((f) => f.id === pet.targetFurnitureId);
      pet.stateTimer -= dt;
      if (pet.stateTimer <= 0) {
        pet.bathroomUrgency = 0;
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.4);
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.stateTimer = 1.6;
        callbacks.onPlayToiletFlush?.();
        callbacks.onFinishToilet?.();
        if (toiletItem) {
          callbacks.onFurnitureUsed?.(toiletItem.id);
        }
        setBubble(pet, 'Prontinho! Bem mais aliviado!', 'speech', 2.8);
      }
      return;
    }

    case 'INSPIRING': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      pet.stateTimer -= dt;
      if (pet.stateTimer <= 0) {
        const easelItem = furniture.find((f) => f.id === pet.targetFurnitureId);
        const inStudioRoom = Boolean(
          houseTier === 3 &&
            easelItem &&
            isPointInRoom(easelItem.x, easelItem.y, 'bedroom2', houseTier)
        );
        pet.state = 'PAINTING';
        pet.stateTimer = 3.5;
        pet.boredom = 0;
        pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 18);
        if (inStudioRoom) {
          pet.inspiration = Math.min(100, pet.inspiration + 6);
          addTraitWithBonus(pet, 'artistico', 1);
        }
        pet.pendingDiaryEntry = true;
        setBubble(
          pet,
          inStudioRoom
            ? 'Foco total no meu ateliê (2º Quarto)! Pintando...'
            : 'Pintando minha nova obra...',
          'thought',
          5.0
        );
        callbacks.onStartPainting({ ...pet });
      }
      return;
    }

    case 'PAINTING': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      pet.stateTimer -= dtReal;
      if (pet.stateTimer <= 0 && !isPaintingApiBusy) {
        const usedEaselId = pet.targetFurnitureId;
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.paintCooldown = Math.max(pet.paintCooldown, 60);
        pet.stateTimer = 2.0;
        if (usedEaselId) {
          callbacks.onFurnitureUsed?.(usedEaselId);
        }
      }
      return;
    }

    case 'BROWSING': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      pet.boredom = Math.max(0, pet.boredom - 14 * dt);

      const activeItem = furniture.find((f) => f.id === pet.targetFurnitureId);
      const inStudioRoom = Boolean(
        houseTier === 3 &&
          activeItem &&
          isComputerFurniture(activeItem.type) &&
          isPointInRoom(activeItem.x, activeItem.y, 'bedroom2', houseTier)
      );
      const tierBonus = activeItem ? getApplianceTierBonus(activeItem.type).funBonus * 0.15 : 0;
      if (pet.activeComputerActivity === 'videos' || pet.activeComputerActivity === 'gaming') {
        pet.mentalEnergy = Math.min(
          100,
          pet.mentalEnergy + (5.2 + tierBonus) * comfortMult * dt
        );
        if (pet.activeComputerActivity === 'gaming' || inStudioRoom) {
          pet.inspiration = Math.min(100, pet.inspiration + (inStudioRoom ? 6 : 4) * dt);
        }
      } else if (inStudioRoom) {
        pet.inspiration = Math.min(100, pet.inspiration + 3.5 * dt);
      }

      pet.stateTimer -= dtReal;
      if (
        pet.stateTimer <= 0 &&
        (pet.activeComputerActivity !== 'research' || !isDiscoveryApiBusy)
      ) {
        const finishedAct = pet.activeComputerActivity;
        pet.activeComputerActivity = null;
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.computerCooldown = Math.max(pet.computerCooldown, 50);
        pet.stateTimer = 1.5;
        if (finishedAct === 'videos') {
          setBubble(pet, 'Que vídeo divertido! Deu uma animada boa!', 'speech', 4.6);
        } else if (finishedAct === 'gaming') {
          addTraitWithBonus(pet, 'nerd', 1.5);
          setBubble(pet, 'Uhuul, bati meu recorde!', 'speech', 4.6);
        } else if (finishedAct === 'sus') {
          setBubble(pet, 'Ninguém viu nada... hehehe', 'thought', 4.2);
        }
      }
      return;
    }

    case 'WATCHING_TV': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      const tvItem = furniture.find((f) => f.id === pet.targetFurnitureId && isTvFurniture(f.type));
      if (tvItem) {
        const dx = tvItem.x - pet.x;
        const dy = tvItem.y - pet.y;
        const dist = Math.hypot(dx, dy) || 1;
        pet.lookX = dx / dist;
        pet.lookY = dy / dist;
      }
      pet.boredom = Math.max(0, pet.boredom - 12 * dtReal);
      pet.stateTimer -= dtReal;
      if (pet.stateTimer <= 0) {
        const finishedTvId = pet.targetFurnitureId;
        const finishedChannel: TvChannelId = pet.pendingTvChannel ?? 'movies';
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.pendingTvChannel = null;
        pet.stateTimer = 1.4;
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.0);
        callbacks.onFinishWatchingTv?.(finishedTvId, finishedChannel, pet);
      }
      return;
    }

    case 'WRITING_DIARY': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      pet.stateTimer -= dtReal;
      if (pet.stateTimer <= 0 && !isDiaryApiBusy) {
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.diaryCooldown = Math.max(pet.diaryCooldown, 110);
        pet.pendingDiaryEntry = false;
        pet.stateTimer = 1.8;
        setBubble(pet, 'Pronto... segredinho guardado.', 'thought', 4.2);
      }
      return;
    }

    case 'PLAYING_BALL': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      pet.health = Math.min(100, pet.health + 4 * dt);
      pet.inspiration = Math.min(100, pet.inspiration + 5 * dt);
      const ballFunMult = hasHappinessBoost(pet, 'chave_humor_zoeiro') ? 1.2 : 1;
      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 6.5 * ballFunMult * dt);
      pet.boredom = Math.max(0, pet.boredom - 12 * dt);
      pet.stateTimer -= dt;
      if (pet.stateTimer <= 0) {
        const usedBallId = pet.targetFurnitureId;
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.ballCooldown = 22;
        pet.stateTimer = 1.5;
        if (usedBallId) {
          callbacks.onFurnitureUsed?.(usedBallId);
        }
        setBubble(pet, `Que partida boa! Tô cheio de saúde e energia!`, 'speech', 4.6);
      }
      return;
    }

    case 'PLAYING_MUSIC': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      const instItem = furniture.find((f) => f.id === pet.targetFurnitureId);
      const instType: FurnitureType = instItem?.type ?? 'acoustic_guitar';
      const instFamily = getInstrumentFamily(instType);
      const tierBonus = instItem ? getApplianceTierBonus(instItem.type).funBonus * 0.14 : 0;

      const prevBucket = Math.floor(pet.stateTimer / 1.8);
      pet.stateTimer -= dtReal;
      const nextBucket = Math.floor(pet.stateTimer / 1.8);

      pet.mentalEnergy = Math.min(100, pet.mentalEnergy + (5.8 + tierBonus) * comfortMult * dt);
      pet.inspiration = Math.min(100, pet.inspiration + 4.5 * dt);
      pet.boredom = Math.max(0, pet.boredom - 14 * dt);

      if (prevBucket !== nextBucket && pet.stateTimer > 0) {
        // Minimal autonomous Music XP per phrase (jogar junto grants much more!)
        callbacks.onMusicSessionTick?.(1, instFamily, instType);
      }

      if (pet.stateTimer <= 0) {
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.musicCooldown = 26;
        pet.stateTimer = 1.6;
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.4);
        addAffinityWithBonus(pet, 0.8);
        if (instItem) {
          callbacks.onFurnitureUsed?.(instItem.id);
        }
        setBubble(
          pet,
          instFamily === 'drums'
            ? 'Batuque bom demais! Me animei todo!'
            : instFamily === 'keyboard'
              ? 'Adorei praticar umas teclas agora!'
              : 'Som gostoso demais! Relaxei a mente!',
          'speech',
          4.2
        );
      }
      return;
    }

    case 'HARVESTING_GARDEN': {
      pet.vx = 0;
      pet.vy = 0;
      pet.stateTimer -= dt;
      if (pet.stateTimer <= 0) {
        const plot = gardenPlots.find((p) => p.id === pet.targetPlotId);
        if (plot && plot.seed && plot.stage === 3) {
          callbacks.onHarvestPlot(plot.id, plot.seed);
          if (plot.seed === 'golden') {
            pet.inspiration = Math.min(100, pet.inspiration + 12);
            pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 5);
            setBubble(pet, 'Uau!! Colhi um fruto dourado (+140 moedas)!', 'speech', 4.8);
          } else if (plot.seed === 'sunflower') {
            pet.inspiration = Math.min(100, pet.inspiration + 20);
            pet.mentalEnergy = Math.min(100, pet.mentalEnergy + 14);
            pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 4);
            setBubble(pet, 'Que girassol radiante!', 'speech', 4.6);
          } else {
            const hungerGain = plot.seed === 'tomato' ? 35 : 30;
            const healthGain = plot.seed === 'tomato' ? 18 : 15;
            pet.hunger = Math.min(100, pet.hunger + hungerGain);
            pet.health = Math.min(100, pet.health + healthGain);
            pet.hygiene = Math.max(0, (pet.hygiene ?? 100) - 5);
            callbacks.onPlayEatSound();
            callbacks.onFinishEating?.();
            setBubble(pet, 'Fresquinho da horta! Delícia!', 'speech', 4.6);
          }
        }
        pet.targetPlotId = null;
        pet.state = 'WANDERING';
        pet.stateTimer = 1.5;
      }
      return;
    }

    case 'WASHING_SINK': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      const prevBucket = Math.floor(pet.stateTimer * 1.1);
      pet.stateTimer -= dt;
      const nextBucket = Math.floor(pet.stateTimer * 1.1);
      if (prevBucket !== nextBucket && pet.stateTimer > 0) {
        callbacks.onPlayWaterSound?.();
      }
      if (pet.stateTimer <= 0) {
        const sinkId = pet.targetFurnitureId;
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.stateTimer = 1.2;
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.4);
        callbacks.onFinishWashSink?.(sinkId, pet);
      }
      return;
    }

    case 'GARDENING': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      pet.stateTimer -= dt;
      if (pet.stateTimer <= 0) {
        const plotId = pet.targetPlotId;
        const potId = pet.targetFurnitureId;
        pet.state = 'WANDERING';
        pet.targetPlotId = null;
        pet.targetFurnitureId = null;
        pet.stateTimer = 1.2;
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.4);
        callbacks.onFinishGardening?.(plotId, potId, pet);
      }
      return;
    }

    case 'FISHING_CAST': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      const dxPond = 1142.5 - pet.x;
      const dyPond = 262.5 - pet.y;
      const distPond = Math.hypot(dxPond, dyPond) || 1;
      pet.lookX = dxPond / distPond;
      pet.lookY = dyPond / distPond;
      const prevTimer = pet.stateTimer;
      pet.stateTimer -= dtReal;
      if (prevTimer > 0.72 && pet.stateTimer <= 0.72) {
        callbacks.onFishingCastSplash?.();
      }
      if (pet.stateTimer <= 0) {
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.targetPlotId = null;
        pet.stateTimer = 1.2;
        callbacks.onFinishFishingCast?.(pet);
      }
      return;
    }

    case 'SWIMMING_LAKE': {
      pet.isLookingAtScreen = false;
      const prevBucket = Math.floor(pet.stateTimer * 1.1);
      pet.stateTimer -= dtReal;
      const nextBucket = Math.floor(pet.stateTimer * 1.1);
      const t = Math.max(0, 3.6 - pet.stateTimer);
      const targetX = 1142.5 + Math.cos(t * 2.2) * 26;
      const targetY = 262.5 + Math.sin(t * 4.4) * 11;
      const dx = targetX - pet.x;
      const dy = targetY - pet.y;
      pet.vx = dx * 4;
      pet.vy = dy * 4;
      pet.x = targetX;
      pet.y = targetY;
      const spd = Math.hypot(pet.vx, pet.vy) || 1;
      pet.lookX = pet.vx / spd;
      pet.lookY = pet.vy / spd;
      pet.walkCycle += dtReal * 5.2;
      if (prevBucket !== nextBucket && pet.stateTimer > 0) {
        callbacks.onPlayWaterSound?.();
      }
      if (pet.stateTimer <= 0) {
        const shorePt = getPondApproachPoint(pet, houseTier);
        pet.x = shorePt.x;
        pet.y = shorePt.y;
        pet.vx = 0;
        pet.vy = 0;
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.targetPlotId = null;
        pet.stateTimer = 1.4;
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.0);
        callbacks.onFinishLakeSwim?.(pet);
      }
      return;
    }

    case 'BATHING': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = false;
      const bathItem = furniture.find((f) => f.id === pet.targetFurnitureId);
      const bathType = bathItem?.type ?? 'shower_basic';
      const prevTimer = pet.stateTimer;
      pet.stateTimer -= dt;

      // Trigger periodic soothing water/bubble SFX roughly once per second
      if (Math.floor(prevTimer * 0.8) !== Math.floor(pet.stateTimer * 0.8)) {
        callbacks.onPlayBathWater?.(
          bathType === 'bathtub' || bathType === 'bathtub_hydro' || bathType === 'ofuro'
            ? 'tub'
            : 'shower'
        );
      }

      if (pet.stateTimer <= 0) {
        const stats = getBathVariationStats(bathType, pet.bathMode, hasCozyHome);
        pet.hygiene = Math.min(100, (pet.hygiene ?? 0) + stats.hygieneGain);
        if (stats.funGain > 0) {
          pet.mentalEnergy = Math.min(100, pet.mentalEnergy + stats.funGain);
        }
        if (stats.energyGain > 0) {
          pet.energy = Math.min(100, pet.energy + stats.energyGain);
        }
        if (stats.happinessGain > 0) {
          pet.happinessPoints = Math.min(
            HAPPINESS_MAX_POINTS,
            Number(((pet.happinessPoints ?? 0) + stats.happinessGain).toFixed(4))
          );
          pet.lifetimeHappinessPoints = Number(
            ((pet.lifetimeHappinessPoints ?? 0) + stats.happinessGain).toFixed(4)
          );
          pet.unlockedHappinessRewards = getActiveHappinessRewards(
            pet.happinessPoints,
            pet.boostProgressionOrder
          );
        }
        if (stats.affinityGain > 0) {
          addAffinityWithBonus(pet, stats.affinityGain);
        }

        if (pet.hunger > 0 && pet.grumpyTimer > 0 && pet.hygiene >= 25) {
          pet.grumpyTimer = Math.max(0, pet.grumpyTimer - 14);
        }
        pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 1.8);
        pet.state = 'WANDERING';
        pet.targetFurnitureId = null;
        pet.bathMode = undefined;
        pet.stateTimer = 1.8;
        pushPetMemory(
          pet,
          bathItem
            ? `Tomei ${stats.mode === 'quick' ? 'uma ducha rápida' : stats.mode === 'relax' ? 'um banho relaxante' : 'um banho completo'} no ${
                bathType === 'ofuro'
                  ? 'Spa de Luxo'
                  : bathType === 'bathtub_hydro'
                    ? 'hidromassagem'
                    : bathType === 'bathtub'
                      ? 'banheira clássica'
                      : bathType === 'shower_electric'
                        ? 'chuveiro elétrico'
                        : 'chuveiro'
              }!`
            : 'Tomei um banho caprichado no banheiro!'
        );
        setBubble(
          pet,
          bathType === 'ofuro'
            ? `Spa de luxo perfeito! Super relaxad${gm.suffixAO}!`
            : bathType === 'bathtub' || bathType === 'bathtub_hydro'
              ? `Banheira incrível! Super relaxad${gm.suffixAO}!`
              : stats.mode === 'quick'
                ? `Ducha rápida feita! Tô cheiros${gm.suffixAO}!`
                : `Banho relaxante delicioso! Tô cheiros${gm.suffixAO}!`,
          'speech',
          3.4
        );
        if (bathItem) {
          callbacks.onFurnitureUsed?.(bathItem.id);
        }
        callbacks.onFinishBath?.(bathType, stats);
      }
      return;
    }

    case 'HUNGRY_COMPLAINT': {
      pet.vx = 0;
      pet.vy = 0;
      pet.isLookingAtScreen = true;
      pet.stateTimer -= dt;

      // Only extreme survival (hunger === 0) triggers autonomous fridge raid
      if (pet.hunger <= 0) {
        const anyFridge = findClosestFurniture(pet, furniture, (f) => isFridgeFurniture(f.type));
        if (anyFridge) {
          pet.isLookingAtScreen = false;
          pet.targetFurnitureId = anyFridge.id;
          pet.path = findPath(pet, getApproachPoint(anyFridge, houseTier), houseTier);
          pet.state = 'WALKING_TO_OBJECT';
          setBubble(pet, 'Não aguento mais... vou assaltar a geladeira!!', 'speech', 3.2);
          return;
        }
      }

      if (pet.hunger >= 35) {
        pet.state = 'WANDERING';
        pet.stateTimer = 1.5;
        return;
      }

      if (pet.stateTimer <= 0) {
        pet.state = 'WANDERING';
        pet.stateTimer = 2.0;
        setBubble(pet, getLocalPetLine(pet, 'hungry'), 'speech', 3.6);
      }
      return;
    }

    case 'WALKING_TO_OBJECT': {
      pet.isLookingAtScreen = pet.targetFurnitureId === SEEK_PLAYER_TARGET_ID;
      const arrived = followPath(pet, dt, 128);
      if (arrived) {
        if (pet.pendingQueuedActionId) {
          const actionId = pet.pendingQueuedActionId;
          pet.pendingQueuedActionId = null;
          pet.vx = 0;
          pet.vy = 0;
          pet.isLookingAtScreen = false;
          pet.state = 'WANDERING';
          pet.stateTimer = 0.8;
          callbacks.onQueuedActionArrived?.(actionId, pet);
          return;
        }
        if (pet.targetFurnitureId === SEEK_PLAYER_TARGET_ID) {
          pet.targetFurnitureId = null;
          pet.state = 'CALLING_PLAYER';
          pet.stateTimer = 4.2;
          pet.isLookingAtScreen = true;
          pet.happyEyesTimer = Math.max(pet.happyEyesTimer, 2.2);
          return;
        }
        if (pet.activeWorkReward > 0) {
          pet.state = 'WORKING';
          return;
        }

        if (pet.targetPlotId) {
          const plot = gardenPlots.find((p) => p.id === pet.targetPlotId);
          if (plot && plot.seed && plot.stage === 3) {
            pet.state = 'HARVESTING_GARDEN';
            pet.stateTimer = 2.0;
            setBubble(
              pet,
              plot.seed === 'sunflower' ? 'Admirando o girassol...' : 'Colhendo da horta!',
              'thought',
              2.0
            );
            return;
          }
          pet.targetPlotId = null;
          pet.state = 'WANDERING';
          return;
        }

        const target = furniture.find((f) => f.id === pet.targetFurnitureId);
        if (!target) {
          pet.state = 'WANDERING';
          pet.targetFurnitureId = null;
          pet.stateTimer = 1.0;
          return;
        }

        if (isFridgeFurniture(target.type)) {
          // Extreme survival fridge raid when hunger hits 0%
          if (pet.hunger <= 0) {
            callbacks.onExtremeFridgeRaid?.(target.id);
            callbacks.onPlayEatSound();
            pet.hunger = 38;
            pet.affinity = Math.max(0, pet.affinity - 10);
            pet.grumpyTimer = Math.max(pet.grumpyTimer, 24);
            pet.pendingDiaryEntry = true;
            pet.state = 'EATING';
            pet.stateTimer = 2.6;
            pushPetMemory(
              pet,
              'Minha fome chegou a 0% e tive que assaltar a geladeira sozinho! Fiquei muito chateado (-10 Afinidade).'
            );
            setBubble(pet, 'Assaltei a geladeira de tanta fome! (-10 Afinidade)', 'speech', 4.2);
          } else {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(pet, getLocalPetLine(pet, 'hungry'), 'speech', 3.4);
          }
        } else if (isBedFurniture(target.type)) {
          if (target.isBroken) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(pet, 'A cama quebrou! Precisa de conserto!', 'speech', 3.4);
            return;
          }
          if (typeof target.noveltyBoost === 'number' && target.noveltyBoost > 0) {
            target.noveltyBoost = Math.max(0, target.noveltyBoost - 0.55);
          }
          const mode = pet.sleepMode ?? 'nap';
          const targetEnergy =
            typeof pet.sleepTargetEnergy === 'number'
              ? pet.sleepTargetEnergy
              : mode === 'nap'
                ? Math.min(100, pet.energy + 38)
                : 100;
          const durationSec =
            mode === 'nap' ? 30 : Math.max(45, ((100 - pet.energy) / 100) * 210);
          pet.sleepMode = mode;
          pet.sleepTargetEnergy = targetEnergy;
          pet.state = 'SLEEPING';
          pet.stateTimer = durationSec;
          pet.sleepEndTime = nowMs + durationSec * 1000;
          setBubble(pet, 'Zzz...', 'thought', 3.2);
        } else if (target.type === 'easel') {
          if (target.isBroken) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(pet, 'O cavalete quebrou! Precisa de conserto!', 'speech', 3.4);
            return;
          }
          recordActivityUse(pet, 'easel', target);
          pet.state = 'INSPIRING';
          pet.stateTimer = 1.6;
          setBubble(pet, 'Tive uma ideia brilhante!', 'thought', 2.4);
        } else if (target.type === 'ball') {
          if (target.isBroken) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(pet, 'A bola furou! Precisa de conserto!', 'speech', 3.4);
            return;
          }
          recordActivityUse(pet, 'ball', target);
          callbacks.onPlayKickSound();
          pet.state = 'PLAYING_BALL';
          pet.stateTimer = 3.8;
          setBubble(pet, 'Chuta pro gol!', 'speech', 3.2);
        } else if (isComputerFurniture(target.type)) {
          if (target.isBroken || utilitiesCut) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(
              pet,
              target.isBroken ? 'O computador quebrou!' : 'Sem energia para usar o PC!',
              'speech',
              3.2
            );
            return;
          }
          recordActivityUse(pet, 'computer', target);
          callbacks.onFurnitureUsed?.(target.id);
          const activity = chooseComputerActivity(pet, !isDiscoveryApiBusy);
          pet.activeComputerActivity = activity;
          pet.state = 'BROWSING';
          pet.stateTimer = 5.2;
          pet.boredom = Math.max(0, pet.boredom - 30);

          const inStudioRoom = Boolean(
            houseTier === 3 && isPointInRoom(target.x, target.y, 'bedroom2', houseTier)
          );
          if (activity === 'gaming') {
            setBubble(pet, '🎮', 'icon', 5.2);
          } else if (activity === 'videos') {
            setBubble(pet, '▶️', 'icon', 5.2);
          } else if (activity === 'sus') {
            setBubble(pet, '👀', 'icon', 5.4);
          } else {
            pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 12);
            if (inStudioRoom) {
              pet.inspiration = Math.min(100, pet.inspiration + 6);
              addTraitWithBonus(pet, 'nerd', 1);
            }
            setBubble(pet, '🔍', 'icon', 5.2);
            callbacks.onStartDiscovery({ ...pet });
          }
        } else if (isTvFurniture(target.type)) {
          if (target.isBroken || utilitiesCut) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(
              pet,
              target.isBroken ? 'A TV quebrou!' : 'Sem energia para assistir TV!',
              'speech',
              3.2
            );
            return;
          }
          recordActivityUse(pet, 'computer', target);
          callbacks.onFurnitureUsed?.(target.id);
          pet.activeComputerActivity = 'videos';
          pet.state = 'BROWSING';
          pet.stateTimer = 4.8;
          pet.boredom = Math.max(0, pet.boredom - 28);
          setBubble(pet, '📺', 'icon', 4.8);
        } else if (target.type === 'diary') {
          recordActivityUse(pet, 'diary', target);
          pet.state = 'WRITING_DIARY';
          pet.stateTimer = 3.4;
          pet.mentalEnergy = Math.max(0, pet.mentalEnergy - 10);
          pet.pendingDiaryEntry = false;
          setBubble(pet, 'Escrevendo no meu diário secreto...', 'thought', 3.4);
          callbacks.onStartDiary({ ...pet });
        } else if (isToiletFurniture(target.type)) {
          if (target.isBroken || target.isDirty || (utilitiesCut && isBlockedByUtilityCut(target.type))) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(
              pet,
              target.isBroken
                ? 'O vaso sanitário quebrou!'
                : target.isDirty
                  ? 'O vaso sanitário está sujo! Precisa limpar antes!'
                  : 'Água cortada! Pague a conta no Correio!',
              'speech',
              3.4
            );
            return;
          }
          pet.state = 'USING_TOILET';
          pet.stateTimer = 4.2;
          pet.bubbleText = null;
          pet.bubbleTimer = 0;
        } else if (isBathFixtureFurniture(target.type)) {
          if (target.isBroken || target.isDirty || (utilitiesCut && isBlockedByUtilityCut(target.type))) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.bathMode = undefined;
            pet.stateTimer = 1.5;
            setBubble(
              pet,
              target.isBroken
                ? 'Esse banho está quebrado!'
                : target.isDirty
                  ? 'Está sujo! Precisa limpar antes de tomar banho!'
                  : 'Água/luz cortada! Pague a conta no Correio!',
              'speech',
              3.4
            );
            return;
          }
          if (typeof target.noveltyBoost === 'number' && target.noveltyBoost > 0) {
            target.noveltyBoost = Math.max(0, target.noveltyBoost - 0.65);
          }
          const isTub =
            target.type === 'bathtub' || target.type === 'bathtub_hydro' || target.type === 'ofuro';
          const autoStats = getBathVariationStats(
            target.type,
            isTub ? 'tub' : 'relax',
            hasCozyHome
          );
          pet.bathMode = autoStats.mode;
          callbacks.onPlayBathWater?.(isTub ? 'tub' : 'shower');
          pet.state = 'BATHING';
          pet.stateTimer = autoStats.durationSec;
          setBubble(
            pet,
            target.type === 'ofuro'
              ? 'Que Spa quentinho e relaxante...'
              : isTub
                ? 'Banho de banheira!!'
                : 'Tomando um banho caprichado!',
            'thought',
            autoStats.mode === 'quick' ? 2.2 : Math.min(5.2, autoStats.durationSec)
          );
        } else if (isInstrumentFurniture(target.type)) {
          if (target.isBroken) {
            pet.state = 'WANDERING';
            pet.targetFurnitureId = null;
            pet.stateTimer = 1.5;
            setBubble(pet, 'Esse instrumento quebrou! Precisa de conserto!', 'speech', 3.4);
            return;
          }
          recordActivityUse(pet, 'music', target);
          const fam = getInstrumentFamily(target.type);
          pet.state = 'PLAYING_MUSIC';
          pet.stateTimer = 6.2;
          pet.boredom = Math.max(0, pet.boredom - 22);
          callbacks.onMusicSessionTick?.(1, fam, target.type);
          setBubble(pet, '🎵', 'icon', 5.8);
        }
      }
      return;
    }

    case 'WANDERING':
    default: {
      pet.isLookingAtScreen = false;

      // Priority 1: EXTREME SURVIVAL ONLY — if hunger reaches 0%, pet raids the fridge alone (-10 Affinity)
      if (pet.hunger <= 0) {
        const anyFridge = findClosestFurniture(pet, furniture, (f) => isFridgeFurniture(f.type));
        if (anyFridge) {
          pet.targetFurnitureId = anyFridge.id;
          pet.path = findPath(pet, getApproachPoint(anyFridge, houseTier), houseTier);
          pet.state = 'WALKING_TO_OBJECT';
          setBubble(pet, 'Fome 0%!! Vou assaltar a geladeira!', 'speech', 3.4);
          return;
        }
        // Fallback if player sold all fridges
        callbacks.onExtremeFridgeRaid?.(null);
        callbacks.onPlayEatSound();
        pet.hunger = 30;
        pet.affinity = Math.max(0, pet.affinity - 10);
        pet.grumpyTimer = Math.max(pet.grumpyTimer, 24);
        pet.pendingDiaryEntry = true;
        pushPetMemory(pet, 'Passei tanta fome (0%) que revirei a cozinha sozinho (-10 Afinidade).');
        setBubble(pet, 'Morrendo de fome! (-10 Afinidade)', 'speech', 3.8);
        return;
      }

      if (holdIdleAtTarget) {
        pet.vx = 0;
        pet.vy = 0;
        pet.path = [];
        return;
      }

      // Hungry (< 35%): never eats on its own — just asks player verbally
      if (pet.hunger < 35 && !pet.bubbleText && Math.random() < 0.025) {
        setBubble(pet, getLocalPetLine(pet, 'hungry'), 'speech', 4.8);
      }

      // Low social need (< 38%): complains asking to talk, go out, or meet people at the park
      if ((pet.socialNeed ?? 78) < 38 && !pet.bubbleText && Math.random() < 0.025) {
        const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
        const socialLines =
          pet.initialTemperament === 'rabugento'
            ? [
                'Tô falando com as paredes já... bora conversar ou dar uma volta no parque?',
                `Ei ${pa.name}, tô precisando ver gente... que tal sair e conversar com o pessoal da cidade?`,
                'Ficar trancado sem papo cansa... vamos ao parque conhecer alguém!',
              ]
            : pet.initialTemperament === 'intelectual'
              ? [
                  'Sinto falta de trocar ideias... podemos conversar ou ir ao parque conhecer pessoas?',
                  `${pa.name}, meu convívio social está baixo! Uma boa conversa ou passeio no parque faria bem.`,
                  'Um pouco de diálogo ou uma ida ao parque para ver pessoas ia animar meu dia!',
                ]
              : [
                  `Tô me sentindo tão sozinh${gm.suffixAO}... queria conversar com alguém ou ir ao parque conhecer pessoas!`,
                  `Ei ${pa.name}, bora bater um papo ou sair pra conhecer gente nova no parque?`,
                  'Tô carente de conversa! Que tal puxar assunto comigo ou passear na cidade?',
                ];
        const pickedLine = socialLines[Math.floor(Math.random() * socialLines.length)];
        setBubble(pet, pickedLine, 'speech', 5.4);
      }

      // Bored (< 30% Diversão): complains verbally asking for fun
      if (pet.mentalEnergy < 30 && !pet.bubbleText && Math.random() < 0.024) {
        setBubble(
          pet,
          pet.initialTemperament === 'rabugento'
            ? 'Tédio absoluto aqui... não tem nada legal pra fazer?!'
            : 'Tô entediado... bora brincar, assistir TV ou dar um passeio no parque?',
          'speech',
          5.2
        );
      }

      // Priority 2.5: Bathroom urgency >= 82 -> seek working toilet
      if ((pet.bathroomUrgency ?? 0) >= 82) {
        const toilet =
          findClosestFurniture(
            pet,
            furniture,
            (f) =>
              f.type === 'toilet_modern' &&
              !f.isBroken &&
              !f.isDirty &&
              !(utilitiesCut && isBlockedByUtilityCut(f.type))
          ) ??
          findClosestFurniture(
            pet,
            furniture,
            (f) =>
              isToiletFurniture(f.type) &&
              !f.isBroken &&
              !f.isDirty &&
              !(utilitiesCut && isBlockedByUtilityCut(f.type))
          );
        if (toilet) {
          pet.targetFurnitureId = toilet.id;
          pet.path = findPath(pet, getApproachPoint(toilet, houseTier), houseTier);
          pet.state = 'WALKING_TO_OBJECT';
          setBubble(pet, 'Opa, apertou! Indo pro banheiro!', 'thought', 3.0);
          return;
        }
      }

      // Priority 3: Energy < 30% (or < 38% for 'sonolento' trait; prefers real beds > mat)
      const sleepThreshold = (pet.creatorTraits ?? []).includes('sonolento') ? 38 : 30;
      if (
        pet.energy < sleepThreshold ||
        (pet.mentalEnergy < 12 && furniture.some((f) => isBedFurniture(f.type) && !f.isBroken))
      ) {
        const sleepSpot =
          findClosestFurniture(pet, furniture, (f) => f.type === 'bed_luxury' && !f.isBroken) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'bed_comfy' && !f.isBroken) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'bed_box' && !f.isBroken) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'bed' && !f.isBroken) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'mat' && !f.isBroken);
        if (sleepSpot) {
          pet.targetFurnitureId = sleepSpot.id;
          pet.sleepMode = 'nap';
          pet.sleepTargetEnergy = Math.min(100, pet.energy + 38);
          pet.path = findPath(pet, getApproachPoint(sleepSpot, houseTier), houseTier);
          pet.state = 'WALKING_TO_OBJECT';
          setBubble(
            pet,
            pet.mentalEnergy < 12 ? 'Sem energia pra nada... indo descansar.' : 'Que soninho... indo deitar.',
            'thought',
            4.6
          );
          return;
        } else if (pet.energy < 16) {
          pet.state = 'SLEEPING';
          pet.targetFurnitureId = null;
          pet.sleepMode = 'nap';
          pet.sleepTargetEnergy = 48;
          pet.path = [];
          pet.sleepEndTime = nowMs + 30 * 1000;
          setBubble(pet, 'Queria uma cama macia... Zzz', 'thought', 4.6);
          return;
        }
      }

      // Priority 3.2: Hygiene < 40% -> seek working bath fixture inside Banheiro
      if ((pet.hygiene ?? 100) < 40) {
        const isUsableBath = (f: PlacedFurniture) =>
          !f.isBroken && !f.isDirty && !(utilitiesCut && isBlockedByUtilityCut(f.type));
        const bestBath =
          findClosestFurniture(pet, furniture, (f) => f.type === 'ofuro' && isUsableBath(f)) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'bathtub_hydro' && isUsableBath(f)) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'bathtub' && isUsableBath(f)) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'shower_electric' && isUsableBath(f)) ??
          findClosestFurniture(pet, furniture, (f) => f.type === 'shower_basic' && isUsableBath(f));
        if (bestBath) {
          pet.targetFurnitureId = bestBath.id;
          pet.path = findPath(pet, getApproachPoint(bestBath, houseTier), houseTier);
          pet.state = 'WALKING_TO_OBJECT';
          setBubble(pet, 'Hora de tomar banho no banheiro!', 'thought', 2.8);
          return;
        }
      }

      // Priority 3.5: Proactive affectionate walk-up when Social < 32% or Mental < 40%
      if (
        ((pet.socialNeed ?? 78) < 32 || pet.mentalEnergy < 40) &&
        pet.affectionSeekCooldown <= 0 &&
        pet.affinity >= 26 &&
        pet.hunger >= 35 &&
        pet.energy >= 30
      ) {
        startPetAffectionWalk(
          pet,
          (pet.socialNeed ?? 78) < 32 ? 'low_social' : 'low_mental'
        );
        return;
      }

      // Priority 4: Autonomous Hardworking Habit (quick side-gig if Trabalhador >= 45 & low coins)
      if (
        pet.traits.trabalhador >= 45 &&
        pet.affinity >= 26 &&
        coins < 25 &&
        pet.hunger > 35 &&
        pet.energy > 42 &&
        pet.workCooldown <= 0
      ) {
        pet.activeWorkReward = getScaledWorkReward(18, pet.careerXp ?? 0);
        pet.activeWorkLabel = 'Entregador Autônomo';
        pet.activeWorkXp = 12;
        pet.stateTimer = 60;
        pet.workStartTime = nowMs;
        pet.workDurationMs = 60 * 1000;
        pet.workEndTime = nowMs + 60 * 1000;
        pet.workCount += 1;
        pet.energy = Math.max(15, pet.energy - 12);
        pet.path = findPath(pet, { x: WORK_GATE.approachX, y: WORK_GATE.approachY }, houseTier);
        pet.state = 'WALKING_TO_OBJECT';
        pushPetMemory(pet, 'Fui trabalhar sozinho porque as moedas estavam acabando!');
        setBubble(pet, 'Moedas acabando! Indo fazer um bico rápido!', 'speech', 3.2);
        return;
      }

      // Novelty attraction for a newly placed cozy bed or bathroom fixture
      const novelBath = findClosestFurniture(
        pet,
        furniture,
        (f) =>
          isBathFixtureFurniture(f.type) &&
          !f.isBroken &&
          !f.isDirty &&
          !(utilitiesCut && isBlockedByUtilityCut(f.type)) &&
          (f.noveltyBoost ?? 0) > 0.55
      );
      if (novelBath && (pet.hygiene ?? 100) < 92) {
        pet.targetFurnitureId = novelBath.id;
        pet.path = findPath(pet, getApproachPoint(novelBath, houseTier), houseTier);
        pet.state = 'WALKING_TO_OBJECT';
        setBubble(pet, 'Novo item no banheiro! Vou testar!', 'speech', 2.8);
        return;
      }

      const novelBed = findClosestFurniture(
        pet,
        furniture,
        (f) => isBedFurniture(f.type) && !f.isBroken && (f.noveltyBoost ?? 0) > 0.55
      );
      if (novelBed && pet.energy < 94) {
        pet.targetFurnitureId = novelBed.id;
        pet.sleepMode = 'nap';
        pet.sleepTargetEnergy = Math.min(100, pet.energy + 38);
        pet.path = findPath(pet, getApproachPoint(novelBed, houseTier), houseTier);
        pet.state = 'WALKING_TO_OBJECT';
        setBubble(pet, 'Cama nova! Deixa eu testar!', 'speech', 2.8);
        return;
      }

      // Priority 5: Organic Personality + Novelty + Natural Saturation Free Will + Rain Awareness
      const isRaining = weather === 'rainy';
      const candidates: Array<{
        key: LeisureActivityKey;
        score: number;
        item?: PlacedFurniture;
        plot?: GardenPlot;
        thought: string;
        isNovel: boolean;
      }> = [];

      const ripeSunflower = gardenPlots.find((p) => p.stage === 3 && p.seed === 'sunflower');
      if (ripeSunflower && !isRaining && pet.boredom > 18) {
        candidates.push({
          key: 'garden',
          plot: ripeSunflower,
          score:
            18 + pet.traits.carinhoso * 0.55 + pet.traits.artistico * 0.4 + pet.boredom * 0.25,
          thought: 'Olha que girassol lindo!',
          isNovel: false,
        });
      }

      const diary = findClosestFurniture(pet, furniture, (f) => f.type === 'diary');
      if (
        diary &&
        pet.mentalEnergy > 10 &&
        pet.diaryCooldown <= 0 &&
        !isDiaryApiBusy &&
        (pet.pendingDiaryEntry || pet.boredom > 36 || (diary.noveltyBoost ?? 0) > 0.45)
      ) {
        const novelty = diary.noveltyBoost ?? 0;
        candidates.push({
          key: 'diary',
          item: diary,
          score:
            16 +
            (pet.pendingDiaryEntry ? 36 : 0) +
            (isRaining ? 12 : 0) +
            pet.traits.filosofo * 0.75 +
            pet.traits.carinhoso * 0.4 +
            pet.boredom * 0.2 +
            novelty * 135,
          thought: novelty > 0.45 ? 'Diário novo! Vou estrear!' : 'Vou anotar meus pensamentos...',
          isNovel: novelty > 0.45,
        });
      }

      const ball = findClosestFurniture(pet, furniture, (f) => f.type === 'ball' && !f.isBroken);
      if (
        ball &&
        !isRaining &&
        pet.ballCooldown <= 0 &&
        (pet.health < 84 || pet.boredom > 32 || (ball.noveltyBoost ?? 0) > 0.45)
      ) {
        const novelty = ball.noveltyBoost ?? 0;
        candidates.push({
          key: 'ball',
          item: ball,
          score:
            20 +
            (100 - pet.health) * 0.9 +
            (100 - pet.traits.preguicoso) * 0.35 +
            pet.traits.trabalhador * 0.25 +
            pet.boredom * 0.35 +
            novelty * 145,
          thought: novelty > 0.45 ? 'Bola nova! Bora chutar!' : 'Vou bater uma bolinha!',
          isNovel: novelty > 0.45,
        });
      }

      const computer = findClosestFurniture(
        pet,
        furniture,
        (f) => isComputerFurniture(f.type) && !f.isBroken && !utilitiesCut
      );
      if (
        computer &&
        pet.computerCooldown <= 0 &&
        !isDiscoveryApiBusy &&
        (pet.boredom > 24 || pet.traits.nerd >= 65 || (computer.noveltyBoost ?? 0) > 0.45)
      ) {
        const novelty = computer.noveltyBoost ?? 0;
        const gamerBonus = pet.traits.nerd >= 65 ? (pet.traits.nerd - 60) * 1.45 : 0;
        candidates.push({
          key: 'computer',
          item: computer,
          score:
            22 +
            (isRaining ? 18 : 0) +
            pet.traits.nerd * 1.15 +
            pet.traits.curioso * 0.55 +
            pet.traits.preguicoso * 0.35 +
            pet.boredom * 0.3 +
            gamerBonus +
            novelty * 145,
          thought: novelty > 0.45 ? 'PC novo!! Quero testar tudo!' : 'Vou dar uma olhada no PC!',
          isNovel: novelty > 0.45,
        });
      }

      const tv = findClosestFurniture(
        pet,
        furniture,
        (f) => isTvFurniture(f.type) && !f.isBroken && !utilitiesCut
      );
      if (
        tv &&
        pet.computerCooldown <= 0 &&
        (pet.boredom > 22 || pet.mentalEnergy < 65 || (tv.noveltyBoost ?? 0) > 0.45)
      ) {
        const novelty = tv.noveltyBoost ?? 0;
        candidates.push({
          key: 'computer',
          item: tv,
          score:
            18 +
            (isRaining ? 16 : 0) +
            pet.traits.preguicoso * 0.65 +
            pet.boredom * 0.35 +
            novelty * 135,
          thought: novelty > 0.45 ? 'TV nova!! Vou assistir!' : 'Vou ver um programa na TV!',
          isNovel: novelty > 0.45,
        });
      }

      const easel = findClosestFurniture(pet, furniture, (f) => f.type === 'easel' && !f.isBroken);
      if (
        easel &&
        canAutonomousPaint &&
        pet.energy > 20 &&
        pet.mentalEnergy > 10 &&
        pet.paintCooldown <= 0 &&
        !isPaintingApiBusy &&
        (pet.boredom > 28 || pet.inspiration > 50 || (easel.noveltyBoost ?? 0) > 0.45)
      ) {
        const novelty = easel.noveltyBoost ?? 0;
        candidates.push({
          key: 'easel',
          item: easel,
          score:
            20 +
            (isRaining ? 18 : 0) +
            pet.traits.artistico * 1.1 +
            pet.inspiration * 0.4 +
            pet.boredom * 0.35 +
            novelty * 145,
          thought: novelty > 0.45 ? 'Cavalete novo! Vou pintar já!' : 'Deu vontade de desenhar!',
          isNovel: novelty > 0.45,
        });
      }

      const instrument = findClosestFurniture(
        pet,
        furniture,
        (f) => isInstrumentFurniture(f.type) && !f.isBroken
      );
      if (
        instrument &&
        (pet.musicCooldown ?? 0) <= 0 &&
        pet.energy > 15 &&
        (pet.boredom > 24 || pet.mentalEnergy < 72 || (instrument.noveltyBoost ?? 0) > 0.45)
      ) {
        const novelty = instrument.noveltyBoost ?? 0;
        candidates.push({
          key: 'music',
          item: instrument,
          score:
            20 +
            (isRaining ? 14 : 0) +
            pet.traits.artistico * 0.8 +
            (pet.skills?.musica ?? 0) * 0.12 +
            pet.boredom * 0.35 +
            novelty * 145,
          thought: novelty > 0.45 ? 'Instrumento novo!! Quero tocar!' : 'Vou tirar um som sozinho!',
          isNovel: novelty > 0.45,
        });
      }

      const hasUrgentNovelty = candidates.some((c) => c.isNovel);
      const readyToDecide =
        candidates.length > 0 &&
        (hasUrgentNovelty || pet.path.length === 0 || pet.boredom > 46);

      const creatorTraitsList = pet.creatorTraits ?? [];
      if (readyToDecide) {
        const weighted = candidates.map((cand) => {
          const sat = pet.satiationMap?.[cand.key] ?? 0;
          const isConsecutive = pet.lastUsedActivityType === cand.key;
          const consecPenalty = isConsecutive
            ? Math.min(0.62, (pet.consecutiveUseCount || 1) * 0.22)
            : 0;
          let totalPenalty = Math.min(0.88, sat * 0.65 + consecPenalty);

          // Exception: high Gamer/Nerd pets can stay hooked on the PC naturally
          if (cand.key === 'computer' && pet.traits.nerd >= 65) {
            totalPenalty *= 0.22;
          }

          let traitBias = 0;
          if (cand.key === 'ball' && creatorTraitsList.includes('ativo')) traitBias += 22;
          if (cand.key === 'easel' && creatorTraitsList.includes('criativo')) traitBias += 22;
          if (cand.key === 'music' && (creatorTraitsList.includes('criativo') || creatorTraitsList.includes('descolado'))) traitBias += 18;
          if (cand.key === 'computer' && (creatorTraitsList.includes('intelectual') || creatorTraitsList.includes('curioso') || creatorTraitsList.includes('zoeiro'))) traitBias += 20;
          if (cand.key === 'diary' && (creatorTraitsList.includes('triste') || creatorTraitsList.includes('intelectual') || creatorTraitsList.includes('criativo'))) traitBias += 18;

          const adjusted = Math.max(1.5, (cand.score + traitBias) * Math.max(0.12, 1 - totalPenalty));
          return {
            cand,
            weight: Math.pow(adjusted, 1.3),
          };
        });

        const totalWeight = weighted.reduce((acc, w) => acc + w.weight, 0);
        let roll = Math.random() * totalWeight;
        let chosen = weighted[0].cand;
        for (const entry of weighted) {
          roll -= entry.weight;
          if (roll <= 0) {
            chosen = entry.cand;
            break;
          }
        }

        if (chosen.plot) {
          recordActivityUse(pet, 'garden');
          pet.targetPlotId = chosen.plot.id;
          pet.path = findPath(pet, { x: chosen.plot.x, y: chosen.plot.y + 38 }, houseTier);
          pet.state = 'WALKING_TO_OBJECT';
          setBubble(pet, chosen.thought, 'thought', 2.6);
          return;
        }
        if (chosen.item) {
          pet.targetFurnitureId = chosen.item.id;
          pet.path = findPath(pet, getApproachPoint(chosen.item, houseTier), houseTier);
          pet.state = 'WALKING_TO_OBJECT';
          setBubble(pet, chosen.thought, chosen.isNovel ? 'speech' : 'thought', 2.8);
          return;
        }
      }

      const windowSpots = getIndoorWindowSpotsForTier(houseTier);
      // If raining and pet is outside in the yard, head back inside cozy house!
      if (isRaining && getZoneNameAt(pet.x, pet.y, houseTier) === 'Quintal' && pet.path.length === 0) {
        const indoorTarget =
          Math.random() < 0.45
            ? windowSpots[Math.floor(Math.random() * windowSpots.length)]
            : getRandomIndoorWalkablePoint(houseTier);
        pet.path = findPath(pet, indoorTarget, houseTier);
        setBubble(pet, 'Chuva lá fora! Melhor ficar dentro de casa.', 'thought', 3.0);
        return;
      }

      // Default Wander
      if (pet.path.length > 0) {
        const reached = followPath(pet, dt, 98);
        if (reached) {
          pet.stateTimer = 1.6 + Math.random() * 2.4;
          if (!pet.bubbleText && Math.random() < 0.45) {
            if ((pet.hygiene ?? 100) < 25) {
              setBubble(pet, getLocalPetLine(pet, 'dirty'), 'speech', 4.8);
            } else if ((pet.embarrassedTimer ?? 0) > 0) {
              setBubble(pet, 'Ai... que vergonha daquele acidente...', 'thought', 4.6);
            } else if (pet.grumpyTimer > 0 || pet.affinity < 26) {
              setBubble(pet, getLocalPetLine(pet, 'grumpy_wander'), 'speech', 4.8);
            } else if (pet.mentalEnergy < 30) {
              setBubble(pet, 'Que tédio... queria brincar ou passear!', 'speech', 5.0);
            } else if (resolvedComfort.score >= 55 && Math.random() < 0.42) {
              const cozyLines = [
                '🛋️ Que casa aconchegante! Dá gosto de ficar por aqui!',
                resolvedComfort.score >= 80
                  ? '🏡 Nosso cantinho está super confortável, até cansa menos!'
                  : '✨ Adoro o aconchego desse ambiente!',
              ];
              if (resolvedComfort.wateredPlantsCount > 0) {
                cozyLines.push('🌸 As plantinhas regadas deixam a casa tão fresca e bonita!');
              }
              if (resolvedComfort.hasLamp) {
                cozyLines.push('💡 Essa iluminação deixa a casa tão acolhedora!');
              }
              if (resolvedComfort.cleanFloor) {
                cozyLines.push('🧹 Casa limpinha e arrumada... que paz gostosa!');
              }
              setBubble(
                pet,
                cozyLines[Math.floor(Math.random() * cozyLines.length)],
                'speech',
                4.8
              );
            } else if (isRaining) {
              const rainThought =
                WANDER_THOUGHTS_RAIN[Math.floor(Math.random() * WANDER_THOUGHTS_RAIN.length)];
              setBubble(pet, rainThought, 'thought', 4.8);
            } else {
              const zone = getZoneNameAt(pet.x, pet.y, houseTier);
              const acquired = getAcquiredPersonalityTraits({
                traits: pet.traits,
                skills: pet.skills,
                personalityCounters: pet.personalityCounters,
                workCount: pet.workCount,
                gender: pet.gender,
              }).filter((t) => t.acquired);
              const traitPool: string[] = [];
              for (const t of acquired.slice(0, 2)) {
                if (t.id === 'competitivo') {
                  traitPool.push('🏆 Tô pronto pra bater qualquer recorde hoje!');
                } else if (t.id === 'informado') {
                  traitPool.push('📰 Fiquei pensando nas últimas notícias e curiosidades...');
                } else if (t.id === 'sonhador') {
                  traitPool.push('🌙 Tive uma ideia tão poética agora pouco...');
                } else if (t.id === 'organizado') {
                  traitPool.push(
                    resolvedComfort.cleanFloor
                      ? '🧹 Adoro ver cada cantinho limpo e no lugar!'
                      : '🧹 Precisamos dar uma geral pra deixar tudo em ordem!'
                  );
                } else if (t.id === 'explorador') {
                  traitPool.push('🧭 Que vontade de explorar algo novo no quintal ou parque!');
                }
              }
              const ct = pet.creatorTraits ?? [];
              if (ct.includes('sortudo')) {
                traitPool.push('🍀 Tô com uma sensação boa de sorte hoje!');
              }
              if (ct.includes('sonolento')) {
                traitPool.push('🥱 Um cochilo na caminha ia cair tão bem...');
              }
              if (ct.includes('zoeiro')) {
                traitPool.push('😜 Tô bolando uma brincadeira boa pra mais tarde!');
              }
              if (ct.includes('ativo')) {
                traitPool.push('⚡ Cheio de energia! Bora correr ou ir pro parque!');
              }
              if (ct.includes('triste')) {
                traitPool.push('💭 Fico pensando em várias coisas olhando pela janela...');
              }
              const chainedThought = buildChainedSpontaneousThought(pet);
              const smartSpeech =
                petMemoryEngine && Math.random() < 0.42
                  ? composeLocalSmartSpeech(petMemoryEngine, {
                      category: resolveLocalSpeechCategory({
                        pet,
                        timeOfDay,
                        dirtyContext: messCount > 0,
                      }),
                      objectLabel: zone,
                      timeOfDay,
                      moodLabel: describePetMood(pet),
                    })
                  : null;
              if (smartSpeech) {
                setBubble(pet, smartSpeech, 'thought', 5.0);
              } else if (chainedThought && Math.random() < 0.34) {
                setBubble(pet, chainedThought, 'thought', 5.2);
              } else {
                const pool =
                  timeOfDay === 'night'
                    ? [...WANDER_THOUGHTS_NIGHT, `Adoro ficar aqui no ${zone}.`, ...traitPool]
                    : [...WANDER_THOUGHTS_DAY, `Dando uma voltinha por: ${zone}.`, ...traitPool];
                setBubble(
                  pet,
                  pool[Math.floor(Math.random() * pool.length)],
                  'thought',
                  4.8
                );
              }
            }
          }
        }
      } else {
        pet.vx = 0;
        pet.vy = 0;
        pet.stateTimer -= dt;
        if (pet.stateTimer <= 0) {
          const dest = isRaining
            ? Math.random() < 0.4
              ? windowSpots[Math.floor(Math.random() * windowSpots.length)]
              : getRandomIndoorWalkablePoint(houseTier)
            : getRandomWalkablePoint(houseTier);
          pet.path = findPath(pet, dest, houseTier);
          pet.stateTimer = 2.0 + Math.random() * 2.5;
        }
      }
    }
  }
}

function followPath(pet: PetState, dt: number, speed: number): boolean {
  if (pet.path.length === 0) {
    pet.vx = 0;
    pet.vy = 0;
    return true;
  }

  const target = pet.path[0];
  const dx = target.x - pet.x;
  const dy = target.y - pet.y;
  const dist = Math.hypot(dx, dy);

  if (dist < 6) {
    pet.x = target.x;
    pet.y = target.y;
    pet.path.shift();
    if (pet.path.length === 0) {
      pet.vx = 0;
      pet.vy = 0;
      return true;
    }
    return false;
  }

  const speedMult = hasHappinessBoost(pet, 'ritmo_corrida_leve') ? 1.18 : 1;
  const step = Math.min(dist, speed * speedMult * dt);
  const nx = dx / dist;
  const ny = dy / dist;

  pet.vx = nx * speed;
  pet.vy = ny * speed;
  pet.x += nx * step;
  pet.y += ny * step;
  pet.walkCycle += dt * (speed / 24);

  pet.lookX += (nx - pet.lookX) * Math.min(1, dt * 10);
  pet.lookY += (ny - pet.lookY) * Math.min(1, dt * 10);

  return false;
}

export interface PetConversationContext {
  weather: WeatherType;
  timeOfDay: TimeOfDay;
  messCount: number;
  dirtyDishes: number;
  brokenFurnitureNames: string[];
  houseComfort: HouseComfortSummary;
  utilitiesCut?: boolean;
  suppressMessAlert?: boolean;
}

function applySubtleTraitFlavor(
  baseLine: string,
  dominantId: string | undefined,
  pet: PetState,
  ctx: PetConversationContext
): string {
  const gm = getGenderMeta(pet.gender);
  if (!dominantId) return baseLine;

  switch (dominantId) {
    case 'competitivo':
      if (ctx.brokenFurnitureNames.length === 0 && pet.hunger >= 40 && pet.energy >= 35) {
        return `${baseLine} Bora encarar algum desafio ou jogo pra manter o placar em alta?`;
      }
      return `${baseLine} Já já eu recupero o ritmo e volto 100%!`;
    case 'informado':
      return `${baseLine} Aliás, gosto de ficar por dentro de tudo que rola por aqui.`;
    case 'sonhador':
      return `${baseLine} Minha cabeça vive cheia de ideias e histórias novas...`;
    case 'organizado':
      if (ctx.messCount > 0 || ctx.dirtyDishes >= 2 || ctx.brokenFurnitureNames.length > 0) {
        return `${baseLine} Deixar tudo arrumadinho vai me dar uma paz enorme.`;
      }
      return `${baseLine} Tudo em ordem por aqui deixa o clima tão leve!`;
    case 'afetuoso':
      return `${baseLine} Só de conversar com você já me sinto bem melhor!`;
    case 'dedicado':
      return `${baseLine} Tô sempre focad${gm.suffixAO} em fazer minha parte por aqui.`;
    case 'explorador':
      return `${baseLine} Sempre fico curios${gm.suffixAO} pra ver o que tem de novo lá fora.`;
    default:
      return baseLine;
  }
}

export function buildContextualConversationLine(
  pet: PetState,
  ctx: PetConversationContext
): { text: string; tag: string } {
  const gm = getGenderMeta(pet.gender);
  const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
  const acquired = getAcquiredPersonalityTraits({
    traits: pet.traits,
    skills: pet.skills,
    personalityCounters: pet.personalityCounters,
    workCount: pet.workCount,
    gender: pet.gender,
  }).filter((t) => t.acquired);
  const dominant = acquired[0];

  const weatherLabel =
    ctx.weather === 'rainy'
      ? 'chuvoso lá fora'
      : ctx.weather === 'cloudy'
        ? 'nublado e fresquinho'
        : 'ensolarado';
  const timeLabel =
    ctx.timeOfDay === 'night'
      ? 'essa noite calma'
      : ctx.timeOfDay === 'dusk'
        ? 'esse fim de tarde'
        : 'esse dia';

  // 1. Recent bathroom accident / embarrassment
  if ((pet.embarrassedTimer ?? 0) > 0) {
    const raw = `Ai, ${pa.name}... ainda tô super envergonhad${gm.suffixAO} daquele acidente de banheiro agora há pouco 😳. Se a gente limpar tudo e eu tomar um banho, prometo fingir que nunca aconteceu!`;
    return { text: raw, tag: 'embarrassed' };
  }

  // 2. Urgent bathroom need
  if ((pet.bathroomUrgency ?? 0) >= 65) {
    const urgencyPct = Math.round(pet.bathroomUrgency ?? 0);
    const raw =
      urgencyPct >= 82
        ? `${pa.name}, conversa rápida — tô super apertad${gm.suffixAO} pra ir ao banheiro agora! 🚽`
        : `Tô começando a ficar com vontade de usar o vaso sanitário... não esquece de mim, tá?`;
    return { text: raw, tag: 'bathroom' };
  }

  // 3. Hungry
  if (pet.hunger < 35) {
    const raw =
      pet.hunger < 18
        ? `Minha barriga tá roncando muito (${Math.round(pet.hunger)}% Fome)... tem alguma comidinha na geladeira ou no fogão? 🍽️`
        : `Ei! Tô sentindo uma fominha boa bater agora (${Math.round(pet.hunger)}% Fome). Que tal um lanchinho?`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: 'hungry',
    };
  }

  // 4. Low energy
  if (pet.energy < 30) {
    const raw = `Tô bocejando bastante aqui (${Math.round(pet.energy)}% Energia)... um cochilo rápido ou uma noite bem dormida cairia super bem 💤.`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: 'tired',
    };
  }

  // 5. Low hygiene
  if ((pet.hygiene ?? 100) < 30) {
    const raw = `Tô me sentindo meio sujinh${gm.suffixAO} (${Math.round(pet.hygiene ?? 0)}% Higiene)... um banho relaxante no banheiro ia renovar meu astral! 🛁`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: 'dirty',
    };
  }

  // 6. Utilities cut or broken appliance
  if (ctx.utilitiesCut) {
    return {
      text: `A luz e a água tão cortadas aqui em casa ⚡💧... dá uma olhada na conta no Correio pra gente religar tudo!`,
      tag: 'utilities_cut',
    };
  }

  if (ctx.brokenFurnitureNames.length > 0) {
    const firstBroken = ctx.brokenFurnitureNames[0];
    const extraCount = ctx.brokenFurnitureNames.length - 1;
    const listText =
      extraCount > 0 ? `${firstBroken} (e mais ${extraCount})` : firstBroken;
    const raw = `Ei, reparei que ${listText} quebrou! 🔧 Dá pra tentar consertar no minigame ou chamar o técnico quando puder.`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: `broken_${firstBroken}`,
    };
  }

  // 7. Messy floor or dirty dishes (gated by 10-min cooldown)
  if (!ctx.suppressMessAlert && (ctx.messCount > 0 || ctx.dirtyDishes >= 2)) {
    const parts: string[] = [];
    if (ctx.messCount > 0) {
      parts.push(
        ctx.messCount === 1 ? 'tem uma baguncinha no chão' : `tem ${ctx.messCount} sujeiras no chão`
      );
    }
    if (ctx.dirtyDishes >= 2) {
      parts.push(`a pia tá com ${ctx.dirtyDishes} pratos sujos`);
    }
    const raw = `Olhei em volta e vi que ${parts.join(' e ')} 🧽. Quando a gente limpa, a casa fica muito mais gostosa!`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: `mess_${ctx.messCount}_${ctx.dirtyDishes}`,
    };
  }

  // 8. Low social need or low fun / boredom
  if ((pet.socialNeed ?? 78) < 36) {
    const socialVal = Math.round(pet.socialNeed ?? 0);
    const raw = `Tô sentindo falta de conversar (${socialVal}% Social)... bora bater um papo, sair ou ir ao parque conhecer pessoas? 💬🌳`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: 'lonely_social',
    };
  }

  if (pet.mentalEnergy < 32) {
    const raw = `Tô com um pouquinho de tédio (${Math.round(pet.mentalEnergy)}% Diversão)... bora jogar algo, ver TV ou passear no parque?`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: 'bored',
    };
  }

  // 9. Clean, cozy house OR weather/time of day
  if (ctx.houseComfort.score >= 62 && ctx.houseComfort.cleanFloor && Math.random() < 0.55) {
    const raw = `A casa tá tão limpinha e aconchegante (${ctx.houseComfort.score}/100 · ${ctx.houseComfort.label}) nesse tempo ${weatherLabel} 🏡.`;
    return {
      text: applySubtleTraitFlavor(raw, dominant?.id, pet, ctx),
      tag: `cozy_${ctx.weather}_${ctx.timeOfDay}`,
    };
  }

  const ambientRaw =
    ctx.weather === 'rainy'
      ? `Tô curtindo ouvir a chuva lá fora durante ${timeLabel} 🌧️. O que você quer fazer agora?`
      : ctx.timeOfDay === 'night'
        ? `Que tranquilidade gostosa nessa noite ${weatherLabel} 🌙. Tô feliz de bater papo com você!`
        : `Adorando ${timeLabel} com tempo ${weatherLabel} por aqui! Sobre o que você quer conversar?`;

  return {
    text: applySubtleTraitFlavor(ambientRaw, dominant?.id, pet, ctx),
    tag: `ambient_${ctx.weather}_${ctx.timeOfDay}`,
  };
}

export type PetApproachMode = 'tok_tok_idle' | 'approach_no_knock';
export type PetApproachReason =
  | 'idle_tok_tok'
  | 'idle_unanswered_phone'
  | 'lack_of_affection'
  | 'ignored_phone'
  | 'overspending_fourth_wall'
  | 'dirty_bath_fourth_wall'
  | 'reactive_speech'
  | 'diary_caught';
export type PetApproachTone = 'funny' | 'serious' | 'grumpy';

export interface PetScreenApproachLineOptions {
  mode: PetApproachMode;
  reason: PetApproachReason;
  adultMode: boolean;
  callerName?: string;
  lastLineId?: string | null;
  recentLineIds?: string[];
  lastTone?: PetApproachTone | null;
  timeOfDay?: TimeOfDay;
  weather?: WeatherType;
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
  hygiene?: number;
  dirtyMinutes?: number;
  customText?: string;
  customTone?: PetApproachTone;
  customLineId?: string;
}

export interface PetScreenApproachLineResult {
  id: string;
  text: string;
  tone: PetApproachTone;
  usedAdultSpice: boolean;
}

interface ApproachCandidate {
  id: string;
  tone: PetApproachTone;
  text: string;
  adult?: boolean;
}

export function buildScreenApproachEventLine(
  pet: PetState,
  opts: PetScreenApproachLineOptions
): PetScreenApproachLineResult {
  const gm = getGenderMeta(pet.gender);
  const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
  const acquired = getAcquiredPersonalityTraits({
    traits: pet.traits,
    skills: pet.skills,
    personalityCounters: pet.personalityCounters,
    workCount: pet.workCount,
    gender: pet.gender,
  }).filter((t) => t.acquired);
  const dominantTrait = acquired[0]?.id;
  const caller = opts.callerName?.trim() || 'o telefone';

  if (opts.reason === 'reactive_speech' && opts.customText?.trim()) {
    const derivedTone: PetApproachTone =
      opts.customTone ??
      (pet.grumpyTimer > 0 || pet.affinity < 28
        ? 'grumpy'
        : pet.initialTemperament === 'intelectual' || (pet.embarrassedTimer ?? 0) > 0
          ? 'serious'
          : 'funny');
    return {
      id: opts.customLineId ?? `reactive_${Date.now()}`,
      text: opts.customText.trim(),
      tone: derivedTone,
      usedAdultSpice: false,
    };
  }

  const pool: ApproachCandidate[] = [];

  if (opts.reason === 'idle_tok_tok') {
    pool.push(
      {
        id: 'tok_funny_frozen',
        tone: 'funny',
        text: `Tok-tok! Ei, você congelou aí do outro lado da tela? Me faz um carinho logo!`,
      },
      {
        id: 'tok_funny_glass',
        tone: 'funny',
        text: `Tok-tok! Tô batendo aqui no vidro faz horas... promete que não virou estátua? Faz um cafuné!`,
      },
      {
        id: 'tok_funny_pixels',
        tone: 'funny',
        text: `Tok-tok! Se você não mexer o mouse, eu vou achar que tô falando com a parede! Vem dar atenção!`,
      },
      {
        id: 'tok_serious_miss',
        tone: 'serious',
        text: `Tok-tok... já faz uns minutos que você parou tudo aí fora. Tava aqui esperando um carinho seu.`,
      },
      {
        id: 'tok_serious_check',
        tone: 'serious',
        text: `Tok-tok! Ei, tá tudo bem aí? Fiquei quietinh${gm.suffixAO} te esperando sem você mexer em nada... me dá um oi!`,
      },
      {
        id: 'tok_grumpy_ignored',
        tone: 'grumpy',
        text: `Tok-tok!! Vai me deixar mofando aqui dentro enquanto você olha pro nada? Quero carinho!`,
      },
      {
        id: 'tok_grumpy_poke',
        tone: 'grumpy',
        text: `Tok-tok! Ei! Eu ainda moro aqui, viu? Dá um jeito de me fazer um carinho antes que eu emburre de vez!`,
      }
    );

    if (opts.timeOfDay === 'night') {
      pool.push({
        id: 'tok_funny_night',
        tone: 'funny',
        text: `Tok-tok! Tá tarde já e você nem deu boa noite nem um carinho... dormiu no teclado foi?`,
      });
    } else if (opts.weather === 'rainy') {
      pool.push({
        id: 'tok_serious_rain',
        tone: 'serious',
        text: `Tok-tok... chovendo lá fora e eu sem ninguém pra conversar aqui dentro. Me faz um carinho?`,
      });
    }

    if (dominantTrait === 'competitivo') {
      pool.push({
        id: 'tok_trait_comp',
        tone: 'funny',
        text: `Tok-tok! Tá apostando quanto tempo aguenta sem mexer em nada? Perdeu — agora passa o carinho!`,
      });
    } else if (dominantTrait === 'informado') {
      pool.push({
        id: 'tok_trait_info',
        tone: 'serious',
        text: `Tok-tok! Pelos meus cálculos, já passaram três minutos sem nenhuma ação por aí. Hora de voltar e dar atenção!`,
      });
    } else if (dominantTrait === 'sonhador') {
      pool.push({
        id: 'tok_trait_dream',
        tone: 'funny',
        text: `Tok-tok! Será que se eu bater bem forte eu atravesso essa tela pra ganhar um abraço?`,
      });
    } else if (dominantTrait === 'organizado') {
      pool.push({
        id: 'tok_trait_org',
        tone: 'serious',
        text: `Tok-tok! Já revisei a casa toda esperando você voltar. Que tal um carinho pra colocar tudo em dia?`,
      });
    }

    if (opts.adultMode) {
      pool.push(
        {
          id: 'tok_18_grumpy_1',
          tone: 'grumpy',
          adult: true,
          text: `Tok-tok, porra! Você morreu na cadeira ou tá me ignorando de propósito? Faz um carinho aqui!`,
        },
        {
          id: 'tok_18_funny_1',
          tone: 'funny',
          adult: true,
          text: `Tok-tok! Ô ${pa.folgado}, largou o jogo aberto pra ir fazer café e me deixou plantad${gm.suffixAO}? Passa a mão aqui, ${pa.name}!`,
        },
        {
          id: 'tok_18_serious_1',
          tone: 'serious',
          adult: true,
          text: `Tok-tok! Três minutos parado olhando pro teto é sacanagem, né? Dá logo a porcaria de um carinho!`,
        }
      );
    }
  } else if (opts.reason === 'idle_unanswered_phone') {
    pool.push(
      {
        id: 'tok_phone_funny_1',
        tone: 'funny',
        text: `Tok-tok! Ei, o telefone tocou até cansar (${caller}) e você nem piscou! Aproveita e me faz um carinho!`,
      },
      {
        id: 'tok_phone_serious_1',
        tone: 'serious',
        text: `Tok-tok! Perdeu a ligação (${caller}) porque ficou longe... já que voltou, dá uma atenção aqui pra mim.`,
      },
      {
        id: 'tok_phone_grumpy_1',
        tone: 'grumpy',
        text: `Tok-tok!! Deixou o telefone tocando no vácuo (${caller}) e ainda me deixou sem carinho nenhum!`,
      }
    );

    if (opts.adultMode) {
      pool.push(
        {
          id: 'tok_phone_18_1',
          tone: 'grumpy',
          adult: true,
          text: `Tok-tok, cacete! O telefone berrou (${caller}), você não mexeu um dedo e eu que fico no tédio?! Faz carinho agora!`,
        },
        {
          id: 'tok_phone_18_2',
          tone: 'funny',
          adult: true,
          text: `Tok-tok! Sumiu que nem fumaça, perdeu ligação (${caller}) e me largou aqui... ${pa.folgado} demais, passa um carinho aí, ${pa.name}!`,
        }
      );
    }
  } else if (opts.reason === 'ignored_phone') {
    pool.push(
      {
        id: 'phone_funny_1',
        tone: 'funny',
        text: `Ei! Você deixou ${caller} no vácuo mesmo? Tudo bem, mas agora paga a fofoca com um carinho!`,
      },
      {
        id: 'phone_serious_1',
        tone: 'serious',
        text: `Não vai atender ${caller}, não? Achei que podia ser importante... já que tá livre, fica comigo um pouco.`,
      },
      {
        id: 'phone_grumpy_1',
        tone: 'grumpy',
        text: `Ignorou o telefone na cara dura (${caller})! Pelo menos não me ignora também, vai!`,
      }
    );

    if (dominantTrait === 'informado') {
      pool.push({
        id: 'phone_trait_info',
        tone: 'serious',
        text: `Poxa, podia ser uma novidade boa de ${caller}... mas já que desligou, bora conversar ou dar um carinho.`,
      });
    } else if (dominantTrait === 'competitivo') {
      pool.push({
        id: 'phone_trait_comp',
        tone: 'funny',
        text: `Desviou da ligação de ${caller} igual goleiro! Agora quero ver se acerta um carinho aqui!`,
      });
    }

    if (opts.adultMode) {
      pool.push(
        {
          id: 'phone_18_grumpy_1',
          tone: 'grumpy',
          adult: true,
          text: `Não vai atender essa merda de telefone, não, ${pa.name}?! Pelo menos me dá atenção então!`,
        },
        {
          id: 'phone_18_funny_1',
          tone: 'funny',
          adult: true,
          text: `Caralho, meteu o louco em ${caller} sem nem piscar! Já que tá de bobeira, faz um carinho aqui, ${pa.folgado}!`,
        }
      );
    }
  } else if (opts.reason === 'overspending_fourth_wall') {
    const item = opts.itemName?.trim() || 'isso aí';
    const amount = Math.round(opts.spentAmount ?? 0);
    const count = opts.purchaseCount ?? 1;
    const cat = opts.disagreedCategory;
    const isFoodPurchase =
      cat === 'food_excess' ||
      cat === 'food_repeat' ||
      cat === 'delivery_excess' ||
      cat === 'delivery_stuffed' ||
      cat === 'snack' ||
      cat === 'ingredient';

    if (cat === 'delivery_stuffed') {
      pool.push(
        {
          id: 'delivery_stuffed_funny_1',
          tone: 'funny',
          text: `Socorro, não cabe mais ${item} na minha barriga (${Math.round(pet.hunger)}%)! Quer me transformar numa bola de delivery?!`,
        },
        {
          id: 'delivery_stuffed_funny_2',
          tone: 'funny',
          text: `Para o entregador na porta! Já tô quase rolando pela sala de tanto ${item} por delivery!`,
        },
        {
          id: 'delivery_stuffed_funny_3',
          tone: 'funny',
          text: `Se descer mais um pedaço de ${item} agora, eu não levanto mais do tapete hoje!`,
        },
        {
          id: 'delivery_stuffed_serious_1',
          tone: 'serious',
          text: `Ei... já estou bem chei${gm.suffixAO} (${Math.round(pet.hunger)}%). Comer demais por delivery assim só gasta moedas à toa.`,
        },
        {
          id: 'delivery_stuffed_serious_2',
          tone: 'serious',
          text: `Sem mais pedidos por agora: minha barriga já deu o limite com esse delivery de ${item}.`,
        },
        {
          id: 'delivery_stuffed_grumpy_1',
          tone: 'grumpy',
          text: `Chega de me entupir de delivery!! Tô estufad${gm.suffixAO} até o pescoço e você ainda pedindo ${item}?!`,
        },
        {
          id: 'delivery_stuffed_grumpy_2',
          tone: 'grumpy',
          text: `Já chega! Nem cabe mais uma migalha de ${item} aqui dentro — cancela esse aplicativo!`,
        }
      );

      if (opts.adultMode) {
        pool.push({
          id: 'delivery_stuffed_18_funny',
          tone: 'funny',
          adult: true,
          text: `Porra, vai me explodir de tanto delivery, ${pa.hasCustomName ? pa.name : pa.chefe}?! Já tô igual um botijão de gás aqui!`,
        });
      }
    } else if (cat === 'delivery_excess') {
      pool.push(
        {
          id: 'delivery_excess_funny_1',
          tone: 'funny',
          text: `Outro delivery (${count} seguidos)?! Daqui a pouco o motoboy já tem cópia da chave e divide o aluguel com a gente!`,
        },
        {
          id: 'delivery_excess_funny_2',
          tone: 'funny',
          text: `${item} por aplicativo de novo?! Sai caro e mata menos fome que comida da loja — o entregador já virou nosso vizinho!`,
        },
        {
          id: 'delivery_excess_funny_3',
          tone: 'funny',
          text: `Desse jeito a geladeira vai pedir demissão! Já foram ${count} pedidos de delivery e a carteira tá chorando!`,
        },
        {
          id: 'delivery_excess_serious_1',
          tone: 'serious',
          text: `Olha o orçamento: pedir delivery com tanta frequência (${count}x) sai bem mais caro e sustenta menos do que ir ao Mercadinho.`,
        },
        {
          id: 'delivery_excess_serious_2',
          tone: 'serious',
          text: `Que tal dar uma pausa no delivery? O Fogão e o Mercadinho rendem bem mais fome por muito menos moedas.`,
        },
        {
          id: 'delivery_excess_grumpy_1',
          tone: 'grumpy',
          text: `Mais ${item} de delivery?! Tá pagando taxa de entrega pra passar meia fome enquanto tem cozinha em casa!`,
        },
        {
          id: 'delivery_excess_grumpy_2',
          tone: 'grumpy',
          text: `Chega desse aplicativo hoje! Esse tanto de delivery tá levando nossas moedas embora num instante!`,
        }
      );

      if (opts.adultMode) {
        pool.push({
          id: 'delivery_excess_18_grumpy',
          tone: 'grumpy',
          adult: true,
          text: `Caralho, virou sócio do aplicativo de delivery agora?! Caro pra dedéu e não enche nem metade da barriga!`,
        });
      }
    } else if (cat === 'food_repeat') {
      pool.push(
        {
          id: 'food_repeat_funny_1',
          tone: 'funny',
          text: `Vai começar ${item} de novo?! Só isso agora? Até a geladeira já enjoou de ver ${item}!`,
        },
        {
          id: 'food_repeat_funny_2',
          tone: 'funny',
          text: `Mais ${item}?! Daqui a pouco a gente vira sócio da fábrica de ${item}! Que tal variar um pouco?`,
        },
        {
          id: 'food_repeat_funny_3',
          tone: 'funny',
          text: `De novo ${item}?! Sério que o cardápio hoje é só repetir isso até cansar?!`,
        },
        {
          id: 'food_repeat_serious_1',
          tone: 'serious',
          text: `Ei... ${count >= 3 ? `${count} vezes seguidas` : 'outra vez'} comprando ${item}? Vamos variar um pouco o menu da casa!`,
        },
        {
          id: 'food_repeat_serious_2',
          tone: 'serious',
          text: `Olha, gosto de ${item}, mas repetir a mesma coisa toda hora enjoa qualquer um, né?`,
        },
        {
          id: 'food_repeat_grumpy_1',
          tone: 'grumpy',
          text: `Outra vez ${item}?! Só existe isso no mercado agora, foi?! Muda o disco aí!`,
        },
        {
          id: 'food_repeat_grumpy_2',
          tone: 'grumpy',
          text: `Se continuar comprando só ${item} desse jeito eu vou abrir greve de prato! Variedade mandou lembranças!`,
        }
      );

      if (opts.adultMode) {
        pool.push(
          {
            id: 'food_repeat_18_funny',
            tone: 'funny',
            adult: true,
            text: `Porra, ${item} de novo?! Travou o dedo no mesmo botão do mercado, foi?!`,
          },
          {
            id: 'food_repeat_18_grumpy',
            tone: 'grumpy',
            adult: true,
            text: `Caralho, só tem ${item} nesse mercado?! Enjoa dessa merda repetida aí, pô!`,
          }
        );
      }
    } else if (cat === 'food_excess') {
      pool.push(
        {
          id: 'food_excess_funny_1',
          tone: 'funny',
          text: `Vai alimentar um estádio de futebol?! Olha o tamanho desse estoque de comida (${count} compras seguidas)!`,
        },
        {
          id: 'food_excess_funny_2',
          tone: 'funny',
          text: `Tá abrindo estoque pra três invernos ou montando um mercadinho aqui em casa?! Calma com tanta comida!`,
        },
        {
          id: 'food_excess_funny_3',
          tone: 'funny',
          text: `Desse jeito vamos precisar de uma segunda geladeira só pra caber ${item} e esse tanto de mantimento!`,
        },
        {
          id: 'food_excess_serious_1',
          tone: 'serious',
          text: `Ei, segura esse carrinho! Comprar comida é ótimo, mas fazer rancho pro mês inteiro de uma vez pesa no bolso.`,
        },
        {
          id: 'food_excess_serious_2',
          tone: 'serious',
          text: `Calma aí na cozinha: já temos bastante coisa guardada (${count} itens comprados agora). Dá pra dar uma freada!`,
        },
        {
          id: 'food_excess_grumpy_1',
          tone: 'grumpy',
          text: `Pra quem é essa feira toda?! Nem cabe tanta boca assim nessa casa pra comer esse monte de ${item}!`,
        },
        {
          id: 'food_excess_grumpy_2',
          tone: 'grumpy',
          text: `Tá abastecendo o bairro inteiro?! Dá um tempo no mercado antes que a despensa exploda!`,
        }
      );

      if (opts.adultMode) {
        pool.push(
          {
            id: 'food_excess_18_funny',
            tone: 'funny',
            adult: true,
            text: `Porra, vai abrir um restaurante aqui dentro?! Olha o tamanho desse rancho que você tá comprando!`,
          },
          {
            id: 'food_excess_18_grumpy',
            tone: 'grumpy',
            adult: true,
            text: `Caralho, segura esse carrinho! Tá comprando comida pra um batalhão inteiro, porra?!`,
          }
        );
      }
    } else if (isFoodPurchase) {
      pool.push(
        {
          id: 'food_snack_funny_1',
          tone: 'funny',
          text:
            pet.hunger >= 85
              ? `Ô ${pa.hasCustomName ? pa.name : pa.chefe}, minha barriga já tá quase estourando (${Math.round(pet.hunger)}%) e você ainda me trazendo ${item}?!`
              : `Opa, ${pa.name}! Mais ${item} pro estoque — só cuidado pra não transformar a cozinha num supermercado!`,
        },
        {
          id: 'food_snack_funny_2',
          tone: 'funny',
          text: `Olha o freio de mão do mercado! Já tá caprichando bem na geladeira com ${item}, hein!`,
        },
        {
          id: 'food_snack_serious_1',
          tone: 'serious',
          text:
            pet.hunger >= 85
              ? `Valeu pelo mimo (${item}), mas tô bem chei${gm.suffixAO} agora. Guarda um pouco das moedas também!`
              : `Legal reabastecer com ${item}, só lembra de equilibrar os gastos da casa!`,
        },
        {
          id: 'food_snack_grumpy_1',
          tone: 'grumpy',
          text:
            pet.hunger >= 85
              ? `Eu já tô sem espaço na barriga e você comprando ${item}?! Quer me transformar numa bolinha?!`
              : `Mais ${item}? Tudo bem comprar comida, mas não precisa rapar a prateleira inteira!`,
        }
      );
    } else {
      pool.push(
        {
          id: 'spend_funny_1',
          tone: 'funny',
          text: `Ei, quem tá clicando em comprar aí fora?! ${amount > 0 ? `${amount} moedas em ${item}` : `Comprando ${item}`}?! Tá achando que moeda cresce no quintal ou você ganhou na loteria?`,
        },
        {
          id: 'spend_funny_2',
          tone: 'funny',
          text: `Para tudo e olha pra cá! Você tá clicando nessa loja como se o saldo fosse infinito! Precisava mesmo de ${item}?`,
        },
        {
          id: 'spend_funny_3',
          tone: 'funny',
          text: `Segura esse mouse aí! Soltou moeda em ${item} no piscar de olhos — vai ter promoção de boleto depois, hein!`,
        },
        {
          id: 'spend_serious_1',
          tone: 'serious',
          text: `Falando sério com quem tá no controle: ${amount > 0 ? `soltar ${amount} moedas em ${item}` : `esse ritmo de compras (${item})`} parece exagero. Vamos segurar um pouco?`,
        },
        {
          id: 'spend_serious_2',
          tone: 'serious',
          text: `Sem rodeios: eu tô vendo cada moeda indo embora aí pela tela. ${item} era mesmo prioridade agora?`,
        },
        {
          id: 'spend_serious_3',
          tone: 'serious',
          text: `Conversa rápida de orçamento: gastando com ${item} assim, a reserva da casa cai rápido. Melhor dar uma segurada.`,
        },
        {
          id: 'spend_grumpy_1',
          tone: 'grumpy',
          text: `Ei!! Que mania é essa de torrar nossas moedas em ${item}?! Depois falta dinheiro pra comida e conta de luz e você vem chorar pra mim!`,
        },
        {
          id: 'spend_grumpy_2',
          tone: 'grumpy',
          text: `Tô olhando direto pro seu mouse clicando em comprar! ${item}?! Sério que você gastou pra isso?!`,
        },
        {
          id: 'spend_grumpy_3',
          tone: 'grumpy',
          text: `Para de torrar nossas economias com ${item}! Quem vai suar trabalhando na cidade depois sou eu!`,
        }
      );

      if (count >= 2) {
        pool.push(
          {
            id: 'spend_seq_funny',
            tone: 'funny',
            text: `Já é a ${count}ª compra seguida!! Alguém tira o mouse da sua mão antes que você zere a nossa conta inteira!`,
          },
          {
            id: 'spend_seq_grumpy',
            tone: 'grumpy',
            text: `${count} compras uma atrás da outra?! Você perdeu a noção das moedas aí do outro lado da tela, foi?!`,
          }
        );
      }

      if (cat === 'accessory' || cat === 'decor' || cat === 'luxury') {
        pool.push({
          id: 'spend_lux_funny',
          tone: 'funny',
          text: `Pagar ${amount > 0 ? `${amount} moedas` : 'caro'} em ${item}?! Você tá querendo ostentar na tela enquanto eu fico só olhando?!`,
        });
      } else if (cat === 'espresso') {
        pool.push({
          id: 'spend_espresso_funny',
          tone: 'funny',
          text: `350 moedas num café expresso?! Com esse preço aí do outro lado da tela tinha que vir com uma cafeteria inteira junto!`,
        });
      }

      if (pet.hunger < 45) {
        pool.push({
          id: 'spend_hungry_serious',
          tone: 'serious',
          text: `Olha minhas barras ali em cima: eu com ${Math.round(pet.hunger)}% de fome e você gastando em ${item}?! Prioridades, né!`,
        });
      }

      if (dominantTrait === 'competitivo') {
        pool.push({
          id: 'spend_trait_comp',
          tone: 'funny',
          text: `Se o campeonato fosse zerar a carteira em tempo recorde, você já tava no pódio! Precisava mesmo de ${item}?`,
        });
      } else if (dominantTrait === 'informado') {
        pool.push({
          id: 'spend_trait_info',
          tone: 'serious',
          text: `Análise rápida pra quem tá no comando: ${count >= 2 ? `${count} compras em sequência` : `${item} por ${amount} moedas`} pesa no orçamento da casa.`,
        });
      } else if (dominantTrait === 'sonhador') {
        pool.push({
          id: 'spend_trait_dream',
          tone: 'funny',
          text: `Eu tava aqui sonhando com uma reserva tranquila... aí você vai lá e compra ${item} sem nem me consultar!`,
        });
      } else if (dominantTrait === 'organizado') {
        pool.push({
          id: 'spend_trait_org',
          tone: 'serious',
          text: `Minha planilha mental acabou de apitar alerta vermelho com esse gasto em ${item}. Segura o dedo no clique!`,
        });
      }

      if (opts.adultMode) {
        pool.push(
          {
            id: 'spend_18_grumpy_1',
            tone: 'grumpy',
            adult: true,
            text: `Que porra é essa, tá cagando moeda agora?! Gastar com ${item} desse jeito é pedir pra quebrar, caralho!`,
          },
          {
            id: 'spend_18_funny_1',
            tone: 'funny',
            adult: true,
            text: `Ô mão aberta do caralho! Solta esse mouse antes que você torre até o reboco da parede comprando ${item}!`,
          },
          {
            id: 'spend_18_serious_1',
            tone: 'serious',
            adult: true,
            text: `Na moral, quem tá aí atrás da tela perdeu a noção — torrando moeda em ${item} como se dinheiro fosse capim!`,
          }
        );
      }
    }
  } else if (opts.reason === 'dirty_bath_fourth_wall') {
    const hyg = Math.max(0, Math.round(opts.hygiene ?? pet.hygiene ?? 0));

    pool.push(
      {
        id: 'dirty_funny_1',
        tone: 'funny',
        text: `Ei, quem tá segurando o mouse aí?! Minha higiene tá em ${hyg}%! Só porque o cheiro não atravessa a tela você tá fingindo que eu tô cheiros${gm.suffixAO}?!`,
      },
      {
        id: 'dirty_funny_2',
        tone: 'funny',
        text: `Alô, jogador?! Tô tão suj${gm.suffixAO} (${hyg}%) que até as moscas estão pedindo senha aqui dentro! Me manda pro banho logo!`,
      },
      {
        id: 'dirty_funny_3',
        tone: 'funny',
        text: `Que injustiça essa tela: eu sofrendo com ${hyg}% de higiene e você aí fora de boa sem sentir o cheiro! Clica no banho, vai!`,
      },
      {
        id: 'dirty_serious_1',
        tone: 'serious',
        text: `Olha direto pra mim: tô suj${gm.suffixAO} (${hyg}% de higiene) faz bastante tempo. Quem tá no controle precisa me mandar pro banho agora.`,
      },
      {
        id: 'dirty_serious_2',
        tone: 'serious',
        text: `Sem brincadeira, tô bem desconfortável aqui dentro sem banho (${hyg}%). Dá um clique no chuveiro ou na banheira pra mim.`,
      },
      {
        id: 'dirty_grumpy_1',
        tone: 'grumpy',
        text: `Que descaso é esse comigo?! Tô imund${gm.suffixAO} (${hyg}%) faz tempo e quem manda no jogo nem se mexe pra me dar banho!`,
      },
      {
        id: 'dirty_grumpy_2',
        tone: 'grumpy',
        text: `Se eu pudesse sair desse monitor, ia te dar um abraço só pra você sentir como eu tô podre! Banho AGORA!`,
      }
    );

    if (dominantTrait === 'competitivo') {
      pool.push({
        id: 'dirty_trait_comp',
        tone: 'funny',
        text: `Nesse ritmo vou levar o troféu de pet mais fedido do bairro! Clica no banho aí e bora virar esse jogo!`,
      });
    } else if (dominantTrait === 'informado') {
      pool.push({
        id: 'dirty_trait_info',
        tone: 'serious',
        text: `Aviso direto pra quem tá no controle: higiene em ${hyg}% derruba minha saúde e humor rapidinho. Hora do banho!`,
      });
    } else if (dominantTrait === 'sonhador') {
      pool.push({
        id: 'dirty_trait_dream',
        tone: 'funny',
        text: `Tô aqui sonhando com uma espuma quentinha... realiza esse sonho com um clique no banho aí do outro lado!`,
      });
    } else if (dominantTrait === 'organizado') {
      pool.push({
        id: 'dirty_trait_org',
        tone: 'serious',
        text: `Não adianta arrumar a casa toda se eu tô com ${hyg}% de higiene! Me manda pro banho pra colocar tudo em ordem.`,
      });
    }

    if (opts.adultMode) {
      pool.push(
        {
          id: 'dirty_18_grumpy_1',
          tone: 'grumpy',
          adult: true,
          text: `Tô fedendo a carniça aqui dentro (${hyg}%) e você coçando o saco aí fora?! Clica na porra do banho logo!`,
        },
        {
          id: 'dirty_18_funny_1',
          tone: 'funny',
          adult: true,
          text: `Porra, tá achando que eu sou gambá?! Só porque não fede no seu quarto você me deixa podre aqui?! Banho, cacete!`,
        },
        {
          id: 'dirty_18_serious_1',
          tone: 'serious',
          adult: true,
          text: `Papinho reto pra quem tá no controle: tô imund${gm.suffixAO} faz tempo e isso já tá virando sacanagem. Me manda pro banho.`,
        }
      );
    }
  } else if (opts.reason === 'diary_caught') {
    pool.push(
      {
        id: 'diary_caught_grumpy_1',
        tone: 'grumpy',
        text: `Não acredito que você fez isso!! Mexer no meu diário escondido?! Isso é completamente privado!`,
      },
      {
        id: 'diary_caught_grumpy_2',
        tone: 'grumpy',
        text: `Ei!! Eu vi tudinho! Não acredito que você teve coragem de fazer isso com o meu diário!`,
      },
      {
        id: 'diary_caught_grumpy_3',
        tone: 'grumpy',
        text: `Sério mesmo?! Não acredito que você fez isso comigo... eu confiava em você, e o meu diário era só meu!`,
      },
      {
        id: 'diary_caught_grumpy_4',
        tone: 'grumpy',
        text: `Hmph! Peguei você no flagra! Não acredito que você foi bisbilhotar o que eu escrevo escondido!`,
      },
      {
        id: 'diary_caught_grumpy_5',
        tone: 'grumpy',
        text: `Que traição de confiança... Não acredito que você fez isso! Fiquei muito chatead${gm.suffixAO} e emburrad${gm.suffixAO}!`,
      }
    );

    if (opts.adultMode) {
      pool.push(
        {
          id: 'diary_caught_18_1',
          tone: 'grumpy',
          adult: true,
          text: `Porra, não acredito que você fez isso!! Mexer no diário dos outros escondido é sacanagem demais!`,
        },
        {
          id: 'diary_caught_18_2',
          tone: 'grumpy',
          adult: true,
          text: `Caralho, te peguei no flagra lendo meu diário?! Não acredito que você fez uma merda dessas!`,
        }
      );
    }
  } else {
    // 'lack_of_affection' — ~5 min without direct pet interaction, no glass knock
    pool.push(
      {
        id: 'aff_funny_1',
        tone: 'funny',
        text: `Tô achando que minha cabeça virou decoração... cinco minutos mexendo em tudo menos em mim! Cadê o carinho?`,
      },
      {
        id: 'aff_funny_2',
        tone: 'funny',
        text: `Ei ${pa.name}, meu estoque de cafuné zerou faz tempo! Tá cobrando imposto pra falar comigo agora?`,
      },
      {
        id: 'aff_funny_3',
        tone: 'funny',
        text: `Você clica na casa inteira e me deixa no vácuo faz minutos! Vou começar a cobrar pedágio de abraço!`,
      },
      {
        id: 'aff_serious_1',
        tone: 'serious',
        text: `Ei, ${pa.name}... já faz uns cinco minutos que você não interage diretamente comigo. Senti falta da sua atenção.`,
      },
      {
        id: 'aff_serious_2',
        tone: 'serious',
        text: `Sério mesmo: cuidar da casa é legal, mas eu também preciso de um carinho de vez em quando, viu?`,
      },
      {
        id: 'aff_serious_3',
        tone: 'serious',
        text: `Sem rodeios: tô meio carente aqui. Um elogio ou um carinho rápido já muda meu dia.`,
      },
      {
        id: 'aff_grumpy_1',
        tone: 'grumpy',
        text: `Hmph... cinco minutos sem um carinho nem um elogio direto pra mim. Tá querendo que eu fique emburrad${gm.suffixAO}?!`,
      },
      {
        id: 'aff_grumpy_2',
        tone: 'grumpy',
        text: `Ei! Eu não sou móvel da sala pra ficar só de enfeite, não! Cadê meu carinho?!`,
      },
      {
        id: 'aff_grumpy_3',
        tone: 'grumpy',
        text: `Tá bem ${pa.ocupado} aí, né ${pa.name}? Porque passar aqui pra falar comigo que é bom, nada até agora!`,
      }
    );

    if (dominantTrait === 'competitivo') {
      pool.push({
        id: 'aff_trait_comp',
        tone: 'funny',
        text: `Se atenção fosse campeonato, você tava na lanterna hoje! Bora virar esse placar com um carinho!`,
      });
    } else if (dominantTrait === 'informado') {
      pool.push({
        id: 'aff_trait_info',
        tone: 'serious',
        text: `Fato curioso: pets que recebem interação direta rendem muito mais — e eu tô em déficit faz cinco minutos!`,
      });
    } else if (dominantTrait === 'sonhador') {
      pool.push({
        id: 'aff_trait_dream',
        tone: 'funny',
        text: `Tava aqui imaginando um cafuné caprichado... vai realizar meu sonho ou vai me deixar só na vontade?`,
      });
    } else if (dominantTrait === 'organizado') {
      pool.push({
        id: 'aff_trait_org',
        tone: 'serious',
        text: `Tudo arrumadinho na casa, menos a nossa cota de carinho de hoje. Vamos resolver isso?`,
      });
    }

    if (opts.adultMode) {
      pool.push(
        {
          id: 'aff_18_grumpy_1',
          tone: 'grumpy',
          adult: true,
          text: `Que saco, ${pa.name}! Tô aqui me sentindo um zero à esquerda sem um carinho seu! Passa a mão aqui logo!`,
        },
        {
          id: 'aff_18_grumpy_2',
          tone: 'grumpy',
          adult: true,
          text: `Porra, você lembra de todo móvel nessa casa menos de mim?! Me dá um carinho ou um elogio, cacete!`,
        },
        {
          id: 'aff_18_funny_1',
          tone: 'funny',
          adult: true,
          text: `Ô ${pa.folgado}, tá me devendo carinho faz tempo e ainda finge que não é contigo? Desembucha esse cafuné!`,
        },
        {
          id: 'aff_18_serious_1',
          tone: 'serious',
          adult: true,
          text: `Papinho reto: tô put${gm.suffixAO} de ficar sem atenção nenhuma por tanto tempo. Faz um carinho aqui.`,
        }
      );
    }
  }

  const normalPool = pool.filter((item) => !item.adult);
  const adultPool = pool.filter((item) => item.adult);

  // When +18 mode is ON, occasionally (randomly, not every single line) pick an aggressive/spicy variation
  const useAdultThisTime =
    opts.adultMode && adultPool.length > 0 && Math.random() < 0.38;

  const candidatePool = useAdultThisTime ? adultPool : normalPool;

  // Weight tones based on temperament, dominant traits, and mood while always allowing variety across funny, serious, and grumpy
  const toneWeights: Record<PetApproachTone, number> = {
    funny: 1.0,
    serious: 1.0,
    grumpy: 1.0,
  };
  if (pet.initialTemperament === 'rabugento' || pet.grumpyTimer > 0 || pet.affinity < 32) {
    toneWeights.grumpy += 0.9;
  } else if (pet.initialTemperament === 'intelectual') {
    toneWeights.serious += 0.85;
  } else if (pet.initialTemperament === 'descolado') {
    toneWeights.funny += 0.85;
  } else if (pet.initialTemperament === 'fofinho') {
    toneWeights.funny += 0.55;
    toneWeights.serious += 0.45;
  }

  if (dominantTrait === 'informado' || dominantTrait === 'organizado') {
    toneWeights.serious += 0.45;
  } else if (dominantTrait === 'competitivo' || dominantTrait === 'sonhador') {
    toneWeights.funny += 0.45;
  }

  const recentSet = new Set<string>(opts.recentLineIds ?? []);
  if (opts.lastLineId) recentSet.add(opts.lastLineId);

  let filtered = candidatePool.filter((c) => !recentSet.has(c.id));
  if (filtered.length === 0 && opts.lastLineId) {
    filtered = candidatePool.filter((c) => c.id !== opts.lastLineId);
  }
  if (filtered.length === 0) filtered = candidatePool;

  // Prefer not repeating the exact same tone back-to-back when alternatives exist
  if (opts.lastTone) {
    const diffTone = filtered.filter((c) => c.tone !== opts.lastTone);
    if (diffTone.length > 0) {
      filtered = diffTone;
    }
  }

  const totalWeight = filtered.reduce((acc, item) => acc + (toneWeights[item.tone] ?? 1), 0);
  let roll = Math.random() * totalWeight;
  let picked = filtered[0];
  for (const item of filtered) {
    roll -= toneWeights[item.tone] ?? 1;
    if (roll <= 0) {
      picked = item;
      break;
    }
  }

  return {
    id: picked.id,
    text: picked.text,
    tone: picked.tone,
    usedAdultSpice: Boolean(picked.adult),
  };
}

export function getPetSocialReadinessContext(pet: PetState): PetSocialReadinessContext {
  return {
    energy: pet.energy,
    mentalEnergy: pet.mentalEnergy,
    grumpyTimer: pet.grumpyTimer ?? 0,
    boosts: pet.unlockedHappinessRewards ?? [],
  };
}

export function applyResidentSocialOutcomeToPet(
  pet: PetState,
  params: {
    residentName: string;
    tone: CityResidentSocialTone;
    petMentalDelta: number;
    petAffinityDelta: number;
    petHappinessDelta?: number;
    milestoneTitle?: string;
    curtirADoisAccepted?: boolean;
    adultMode?: boolean;
  }
): void {
  pet.secondsWithoutAttention = 0;

  if (params.petMentalDelta !== 0) {
    pet.mentalEnergy = Math.max(
      0,
      Math.min(100, pet.mentalEnergy + params.petMentalDelta)
    );
  }

  const socialGain = params.curtirADoisAccepted
    ? 22
    : params.tone === 'hostile'
      ? params.petAffinityDelta < 0
        ? 0
        : 4
      : 14;
  if (socialGain > 0) {
    pet.socialNeed = Math.min(100, (pet.socialNeed ?? 78) + socialGain);
  }

  if (params.petAffinityDelta > 0) {
    addAffinityWithBonus(pet, params.petAffinityDelta);
  } else if (params.petAffinityDelta < 0) {
    pet.affinity = Math.max(0, Math.min(100, pet.affinity + params.petAffinityDelta));
  }

  if (typeof params.petHappinessDelta === 'number' && params.petHappinessDelta > 0) {
    pet.happinessPoints = Math.min(
      HAPPINESS_MAX_POINTS,
      (pet.happinessPoints ?? 0) + params.petHappinessDelta
    );
    pet.lifetimeHappinessPoints =
      (pet.lifetimeHappinessPoints ?? 0) + params.petHappinessDelta;
    pet.unlockedHappinessRewards = getActiveHappinessRewards(
      pet.happinessPoints,
      pet.boostProgressionOrder
    );
  }

  if (params.tone === 'hostile') {
    if (params.petAffinityDelta < 0 || params.adultMode) {
      const grumpyPenalty = hasHappinessBoost(pet, 'casca_grossa_drama') ? 1.3 : 2.6;
      pet.grumpyTimer = Math.max(pet.grumpyTimer ?? 0, grumpyPenalty);
    }
  } else {
    pet.happyEyesTimer = Math.max(pet.happyEyesTimer, params.curtirADoisAccepted ? 3.5 : 2.0);
    if (params.tone === 'romantic' || params.tone === 'compliment') {
      addTraitWithBonus(pet, 'carinhoso', 0.45);
    } else if (params.tone === 'talk') {
      addTraitWithBonus(pet, 'curioso', 0.35);
    }
  }

  if (params.curtirADoisAccepted) {
    pet.energy = Math.max(0, pet.energy - 6);
    pushPetMemory(
      pet,
      `Tive um momento especial "Curtir a Dois" com ${params.residentName}!`
    );
  } else if (params.milestoneTitle) {
    pushPetMemory(
      pet,
      `Alcancei o marco "${params.milestoneTitle}" com ${params.residentName}!`
    );
  }
}



