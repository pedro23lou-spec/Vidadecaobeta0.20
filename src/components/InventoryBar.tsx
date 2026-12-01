import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  Backpack,
  BatteryCharging,
  Brain,
  CircleDot,
  Droplets,
  HeartPulse,
  Lock,
  MessageCircle,
  Move,
  RotateCw,
  Star,
  Toilet,
  User,
  Users,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import type { OwnedFurnitureInventory } from '../services/booksAndAchievements';
import type {
  FurnitureType,
  PetAppearance,
  PetState,
  PlacedFurniture,
  SeedType,
} from '../types/game';
import {
  FURNITURE_CATALOG,
  getFurnitureSellPrice,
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
  isNaturalYardDecor,
  isPhoneFurniture,
  isStoveFurniture,
  isToiletFurniture,
  isTvFurniture,
  isYardOnlyFurniture,
  SEED_CATALOG,
} from '../world/mapData';
import {
  getInstantRepairCost,
  hasHappinessBoost,
  isBlockedByUtilityCut,
} from '../services/lifeSystems';
import { PetPortrait } from './PetPortrait';
import type { PetMoodEmotion } from '../world/canvasRenderer';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface InventoryBarProps {
  coins: number;
  petName: string;
  petAppearance: PetAppearance;
  petState: PetState['state'];
  petAffinity: number;
  petGrumpyTimer?: number;
  petEmbarrassedTimer?: number;
  hunger: number;
  energy: number;
  hygiene: number;
  mentalEnergy: number;
  health: number;
  socialBattery: number;
  socialBatteryMax: number;
  chatOpen: boolean;
  wishesOpen: boolean;
  canRedeemWish: boolean;
  profileOpen: boolean;
  hasUnreadGallery: boolean;
  hasUnreadDiary?: boolean;
  inventoryTotalCount?: number;
  placingType: FurnitureType | null;
  movingFurnitureId: string | null;
  movingFurnitureType: FurnitureType | null;
  canConfirmEdit: boolean;
  activeSeedToPlant: SeedType | null;
  onConfirmPlacement: () => void;
  onCancelPlacementOrSeed: () => void;
  selectedFurniture: PlacedFurniture | null;
  onStartMoveFurniture: (id: string) => void;
  onRotateFurniture?: (id: string) => void;
  editingRotation?: 0 | 90 | 180 | 270;
  onRotateEditing?: () => void;
  fridgeTotalCount: number;
  utilitiesCut: boolean;
  hasToolkit?: boolean;
  unlockedHappinessRewards?: string[];
  hasUnpaidBill?: boolean;
  billDueSoon?: boolean;
  unreadMailCount?: number;
  onOpenInventory: () => void;
  onOpenFridge: (id: string) => void;
  onOpenCooking: (id: string) => void;
  onCallTechnician: (id: string) => void;
  onOpenRepairMinigame: (id: string) => void;
  onOpenMailbox?: () => void;
  onOpenDiary: (id: string) => void;
  onOpenBookshelf?: (id: string) => void;
  onOpenCollabPaint: () => void;
  onEncourageSoloPaint: () => void;
  onSuggestPcResearch: (id: string) => void;
  onStartPcTechProject?: (id: string) => void;
  onUseMiniLab?: (id: string) => void;
  onWatchTv: (id: string) => void;
  tvCooldownEndTime?: number;
  onOpenPenaltyGame: () => void;
  onOpenFishingGame: (id: string) => void;
  onOpenBasketballGame: (id: string) => void;
  onOpenFlappyGame: (id: string) => void;
  onOpenSimonGame: (id: string) => void;
  onPlayInstrumentSolo?: (id: string) => void;
  onOpenInstrumentRhythm?: (id: string) => void;
  onSendToBath: (id: string) => void;
  onUseToilet?: (id: string) => void;
  bathroomUrgency?: number;
  onSleepOnBed?: (id: string, mode: 'nap' | 'deep') => void;
  onWakeUpPet?: () => void;
  indoorPotCooldownSec?: number;
  onWaterIndoorPot?: (id: string) => void;
  phoneRinging?: boolean;
  onAnswerPhone?: () => void;
  onOpenPhoneHub?: () => void;
  dirtyDishes: number;
  onWashHands: (id: string) => void;
  onWashDishes: (id: string) => void;
  onSellFurniture: (id: string) => void;
  onClearSelection: () => void;
  onToggleChat: () => void;
  onGoToCityGate?: () => void;
  onToggleWishes: () => void;
  onOpenProfile: () => void;
  socialOpen?: boolean;
  socialMetCount?: number;
  hasActiveSocialOuting?: boolean;
  onOpenSocial?: () => void;
  cameraFollowsPet: boolean;
  onCenterOnPet: () => void;
  hudBubble?: { text: string; kind: 'speech' | 'thought'; visible: boolean } | null;
  buildMode?: boolean;
  onToggleBuildMode?: () => void;
  ownedFurniture?: OwnedFurnitureInventory;
  onPlaceFurnitureFromInventory?: (type: FurnitureType) => void;
  onStoreFurniture?: (id: string) => void;
  onOpenFurnitureInventory?: () => void;
  isAwayFromHome?: boolean;
  isAtHome?: boolean;
  indoorTrashCount?: number;
  trashIndoorFull?: boolean;
  trashActiveSeconds?: number;
  onTakeOutTrash?: (id: string) => void;
}

export const InventoryBar: React.FC<InventoryBarProps> = ({
  coins,
  petName,
  petAppearance,
  petState,
  petAffinity,
  petGrumpyTimer = 0,
  petEmbarrassedTimer = 0,
  hunger,
  energy,
  hygiene,
  mentalEnergy,
  health,
  socialBattery,
  socialBatteryMax,
  chatOpen,
  wishesOpen,
  canRedeemWish,
  profileOpen,
  hasUnreadGallery,
  hasUnreadDiary = false,
  inventoryTotalCount = 0,
  placingType,
  movingFurnitureId,
  movingFurnitureType,
  canConfirmEdit,
  activeSeedToPlant,
  onConfirmPlacement,
  onCancelPlacementOrSeed,
  selectedFurniture,
  onStartMoveFurniture,
  onRotateFurniture,
  editingRotation = 0,
  onRotateEditing,
  fridgeTotalCount,
  utilitiesCut,
  hasToolkit = false,
  unlockedHappinessRewards = [],
  hasUnpaidBill: _hasUnpaidBill = false,
  billDueSoon: _billDueSoon = false,
  unreadMailCount: _unreadMailCount = 0,
  onOpenInventory,
  onOpenFridge,
  onOpenCooking,
  onCallTechnician,
  onOpenRepairMinigame,
  onOpenMailbox: _onOpenMailbox,
  onOpenDiary,
  onOpenBookshelf,
  onOpenCollabPaint,
  onEncourageSoloPaint,
  onSuggestPcResearch,
  onStartPcTechProject,
  onUseMiniLab,
  onWatchTv,
  tvCooldownEndTime = 0,
  onOpenPenaltyGame,
  onOpenFishingGame,
  onOpenBasketballGame,
  onOpenFlappyGame,
  onOpenSimonGame,
  onPlayInstrumentSolo,
  onOpenInstrumentRhythm,
  onSendToBath,
  onUseToilet,
  bathroomUrgency = 0,
  onSleepOnBed,
  onWakeUpPet,
  indoorPotCooldownSec = 0,
  onWaterIndoorPot,
  phoneRinging = false,
  onAnswerPhone,
  onOpenPhoneHub,
  dirtyDishes,
  onWashHands,
  onWashDishes,
  onSellFurniture,
  onClearSelection,
  onToggleChat,
  onToggleWishes,
  onOpenProfile,
  socialOpen = false,
  socialMetCount = 0,
  hasActiveSocialOuting = false,
  onOpenSocial,
  cameraFollowsPet,
  onCenterOnPet,
  hudBubble = null,
  buildMode = false,
  onToggleBuildMode,
  ownedFurniture = {},
  onPlaceFurnitureFromInventory,
  onStoreFurniture,
  onOpenFurnitureInventory,
  isAwayFromHome = false,
  isAtHome = false,
  indoorTrashCount = 1,
  trashIndoorFull = false,
  trashActiveSeconds = 0,
  onTakeOutTrash,
}) => {
  const hungerPct = Math.round(hunger);
  const energyPct = Math.round(energy);
  const hygienePct = Math.round(hygiene);
  const mentalPct = Math.round(mentalEnergy);
  const healthPct = Math.round(health);
  const bathroomPct = Math.round(Math.max(0, Math.min(100, 100 - bathroomUrgency)));

  const moodEmotion: PetMoodEmotion =
    petEmbarrassedTimer > 0
      ? 'envergonhado'
      : petAffinity <= 0
        ? 'ressentido'
        : petGrumpyTimer > 0 || petAffinity < 20 || hungerPct < 20
          ? 'bravo'
          : petAffinity < 40 || hygienePct < 25 || mentalPct < 30 || energyPct < 20
            ? 'emburrado'
            : petAffinity >= 75 &&
                hungerPct >= 50 &&
                energyPct >= 40 &&
                hygienePct >= 40 &&
                mentalPct >= 45
              ? 'feliz'
              : 'neutro';

  const isBuildActive = Boolean(placingType || movingFurnitureId || activeSeedToPlant);
  const isWorking = petState === 'WORKING';
  const isSleeping = petState === 'SLEEPING';

  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const selectedBarRef = useRef<HTMLDivElement>(null);
  const actionMenuCooldownUntilRef = useRef<number>(0);
  const sellConfirmCooldownUntilRef = useRef<number>(0);
  const prevSelectedIdRef = useRef<string | null>(null);
  const prevEditKeyRef = useRef<string | null>(null);
  const { isGuarded: isWakePillGuarded } = useMenuOpenGuard(
    Boolean(isSleeping && onWakeUpPet && !placingType && !movingFurnitureId),
    750
  );

  useEffect(() => {
    if (!selectedFurniture || !isTvFurniture(selectedFurniture.type)) return;
    if (tvCooldownEndTime <= Date.now()) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= tvCooldownEndTime) {
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [selectedFurniture, tvCooldownEndTime]);

  const OBJECT_MENU_COOLDOWN_MS = 750;
  const currentSelectedId = selectedFurniture?.id ?? null;
  if (currentSelectedId !== prevSelectedIdRef.current) {
    prevSelectedIdRef.current = currentSelectedId;
    if (currentSelectedId) {
      actionMenuCooldownUntilRef.current = Date.now() + OBJECT_MENU_COOLDOWN_MS;
    }
  }

  const currentEditKey = activeSeedToPlant
    ? `seed:${activeSeedToPlant}`
    : movingFurnitureId
      ? `move:${movingFurnitureId}`
      : placingType
        ? `place:${placingType}`
        : null;
  if (currentEditKey !== prevEditKeyRef.current) {
    prevEditKeyRef.current = currentEditKey;
    if (currentEditKey) {
      actionMenuCooldownUntilRef.current = Date.now() + OBJECT_MENU_COOLDOWN_MS;
    }
  }

  const guardMenuAction = (fn: () => void) => () => {
    if (Date.now() < actionMenuCooldownUntilRef.current) return;
    fn();
  };

  const guardSellConfirmAction = (fn: () => void) => () => {
    const now = Date.now();
    if (
      now < actionMenuCooldownUntilRef.current ||
      now < sellConfirmCooldownUntilRef.current
    ) {
      return;
    }
    fn();
  };

  useEffect(() => {
    setConfirmSellId(null);
  }, [selectedFurniture?.id]);

  useEffect(() => {
    if (!confirmSellId) return;
    const timeoutId = window.setTimeout(() => {
      setConfirmSellId(null);
    }, 5000);
    const handlePointerOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (target && selectedBarRef.current && !selectedBarRef.current.contains(target)) {
        setConfirmSellId(null);
      }
    };
    document.addEventListener('pointerdown', handlePointerOutside, true);
    return () => {
      window.clearTimeout(timeoutId);
      document.removeEventListener('pointerdown', handlePointerOutside, true);
    };
  }, [confirmSellId]);

  return (
    <div className="pointer-events-none fixed bottom-0 inset-x-0 z-20 pl-[max(0.45rem,env(safe-area-inset-left))] pr-[max(0.45rem,env(safe-area-inset-right))] pb-[calc(0.35rem+env(safe-area-inset-bottom))] sm:px-3 sm:pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex flex-col items-center gap-1.5">
      {/* Quick Wake-up Pill while Pet is Sleeping */}
      {isSleeping && onWakeUpPet && !placingType && !movingFurnitureId && (
        <div className="pointer-events-auto relative z-20 max-w-full flex flex-wrap items-center justify-center gap-2 bg-indigo-950/92 text-indigo-50 border border-indigo-400/50 px-3 py-1.5 rounded-2xl text-xs font-semibold shadow-lg">
          <span>💤 {petName} está dormindo ({energyPct}% Energia)</span>
          <button
            type="button"
            onClick={() => {
              if (!isWakePillGuarded()) onWakeUpPet();
            }}
            className="px-2.5 py-1 rounded-xl bg-amber-500 text-white hover:bg-amber-400 font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            ⏰ Acordar Agora
          </button>
        </div>
      )}

      {/* Contextual: Seed Planting Bar */}
      {activeSeedToPlant && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          className="pointer-events-auto relative z-20 max-w-[calc(100vw-16px)] flex items-center gap-2.5 bg-[#2B2520]/95 text-[#FAF7F2] px-3.5 py-2 rounded-xl text-xs font-medium shadow-md"
        >
          <span className="truncate">
            Plantando <strong>{SEED_CATALOG[activeSeedToPlant].name}</strong> — clique em um
            canteiro no quintal
          </span>
          <button
            type="button"
            onClick={guardMenuAction(onCancelPlacementOrSeed)}
            className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            Cancelar
          </button>
        </div>
      )}

      {/* Contextual: Sims 3 Grid Edit Confirmation Bar */}
      {(placingType || movingFurnitureId) &&
        !activeSeedToPlant &&
        (() => {
          const editType = placingType ?? movingFurnitureType;
          const editName = editType ? FURNITURE_CATALOG[editType].name : 'Móvel';
          const bathOnly = editType ? isBathFurniture(editType) : false;
          const yardOnly = editType ? isYardOnlyFurniture(editType) : false;
          const indoorOnly = editType ? isIndoorOnlyFurniture(editType) : false;
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              className="pointer-events-auto relative z-20 max-w-[calc(100vw-16px)] flex flex-wrap items-center justify-center gap-2 bg-[#2B2520]/95 text-[#FAF7F2] border border-white/10 px-3.5 py-2 rounded-2xl text-xs font-medium shadow-xl"
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold text-amber-200">{editName}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span className="text-white/85">
                  {bathOnly
                    ? 'Toque ou arraste na grade do Banheiro'
                    : yardOnly
                      ? 'Toque ou arraste na grade do Quintal'
                      : indoorOnly
                        ? 'Toque ou arraste na grade dentro de Casa'
                        : 'Toque ou arraste nos quadradinhos da grade'}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                {onRotateEditing && (
                  <button
                    type="button"
                    onClick={guardMenuAction(onRotateEditing)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-200 border border-amber-400/35 hover:bg-amber-500/30 font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Girar ({editingRotation}°)
                  </button>
                )}
                <button
                  type="button"
                  onClick={guardMenuAction(onConfirmPlacement)}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    canConfirmEdit
                      ? 'bg-emerald-600 text-white hover:bg-emerald-500 shadow-xs'
                      : 'bg-rose-900/70 text-rose-200 border border-rose-500/40 hover:bg-rose-900'
                  }`}
                >
                  ✅ Confirmar Posição
                </button>
                <button
                  type="button"
                  onClick={guardMenuAction(onCancelPlacementOrSeed)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  ❌ Cancelar
                </button>
              </div>
            </div>
          );
        })()}

      {/* Build Mode Quick Inventory Bar */}
      {buildMode &&
        !placingType &&
        !movingFurnitureId &&
        !activeSeedToPlant &&
        (() => {
          const buildInventoryEntries = (
            Object.entries(ownedFurniture) as Array<[FurnitureType, number]>
          )
            .filter(([type, qty]) => Boolean(FURNITURE_CATALOG[type]) && (qty ?? 0) > 0)
            .sort((a, b) =>
              FURNITURE_CATALOG[a[0]].shortName.localeCompare(
                FURNITURE_CATALOG[b[0]].shortName,
                'pt-BR'
              )
            );
          return (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              className="pointer-events-auto relative z-20 w-max max-w-full max-h-[38dvh] overflow-y-auto flex flex-col gap-2 bg-[#2B2520]/96 backdrop-blur-md border border-amber-400/40 text-[#FAF7F2] px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-2xl text-xs shadow-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/25 text-amber-200 font-bold text-[11px]">
                    🔨 Reformas &amp; Construção
                  </span>
                  {!selectedFurniture && (
                    <span className="text-[11px] text-white/80">
                      Toque em um móvel ou acesse móveis, pisos e instrumentos
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => (onOpenFurnitureInventory ?? onOpenInventory)()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-600 text-white hover:bg-amber-500 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    Reformas, Pisos &amp; Itens
                  </button>
                  {onToggleBuildMode && (
                    <button
                      type="button"
                      onClick={onToggleBuildMode}
                      className="px-2.5 py-1 rounded-xl bg-white/15 text-white hover:bg-white/25 font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Concluir
                    </button>
                  )}
                </div>
              </div>

              {buildInventoryEntries.length > 0 ? (
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-[min(640px,calc(100vw-48px))] pb-0.5">
                  {buildInventoryEntries.map(([type, qty]) => {
                    const info = FURNITURE_CATALOG[type];
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => onPlaceFurnitureFromInventory?.(type)}
                        title={`Posicionar ${info.name} na casa`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/10 hover:bg-amber-500/30 border border-white/15 hover:border-amber-300/50 text-[#FAF7F2] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>{info.shortName}</span>
                        <span className="px-1.5 py-0.2 rounded-md bg-amber-500/30 text-amber-200 text-[10px] font-bold tabular-nums">
                          x{qty}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-white/65">
                  Nenhum móvel guardado no inventário no momento. Clique em um móvel para usar &ldquo;Guardar&rdquo;.
                </p>
              )}
            </div>
          );
        })()}

      {/* Contextual: Selected Furniture Quick Actions */}
      {!placingType &&
        !movingFurnitureId &&
        !activeSeedToPlant &&
        selectedFurniture &&
        (() => {
          const sellValue = getFurnitureSellPrice(selectedFurniture.type, unlockedHappinessRewards);
          const hasRepairBoost = hasHappinessBoost(unlockedHappinessRewards, 'olho_clinico_reforma');
          const instantRepairCost = getInstantRepairCost(hasToolkit, hasRepairBoost);
          const isBroken = Boolean(selectedFurniture.isBroken);
          const powerCutBlocked =
            utilitiesCut && isBlockedByUtilityCut(selectedFurniture.type);

          if (buildMode) {
            return (
              <div
                ref={selectedBarRef}
                onPointerDown={(e) => e.stopPropagation()}
                onPointerUp={(e) => e.stopPropagation()}
                className="pointer-events-auto relative z-20 max-w-full max-h-[42dvh] overflow-y-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 bg-[#FAF7F2]/98 backdrop-blur-md border-2 border-amber-400/70 text-[#2B2520] px-3 sm:px-4 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-[13px] font-medium shadow-xl"
              >
                <span className="font-bold text-[#2B2520]">
                  {FURNITURE_CATALOG[selectedFurniture.type].name}
                </span>

                <button
                  type="button"
                  onClick={guardMenuAction(() => onStartMoveFurniture(selectedFurniture.id))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFE8DC] text-[#2B2520] hover:bg-[#E2D8C8] transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  <Move className="w-3.5 h-3.5" />
                  Mover/Reposicionar
                </button>

                {onRotateFurniture && (
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onRotateFurniture(selectedFurniture.id))}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFE8DC] text-[#2B2520] hover:bg-[#E2D8C8] transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Girar
                  </button>
                )}

                {isIndoorTrashFurniture(selectedFurniture.type) && indoorTrashCount <= 1 ? (
                  <span className="px-2.5 py-1 rounded-lg bg-[#EFE8DC] text-[#6C6054] text-[11px] font-semibold">
                    Essencial (mova/gire)
                  </span>
                ) : (
                  <>
                    {onStoreFurniture && (
                      <button
                        type="button"
                        onClick={guardMenuAction(() => onStoreFurniture(selectedFurniture.id))}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-100 text-sky-900 border border-sky-300 hover:bg-sky-200 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        Guardar
                      </button>
                    )}

                    {isNaturalYardDecor(selectedFurniture.type) ? (
                      confirmSellId === selectedFurniture.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={guardSellConfirmAction(() => {
                              setConfirmSellId(null);
                              onSellFurniture(selectedFurniture.id);
                            })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer whitespace-nowrap font-bold shadow-xs"
                          >
                            <span aria-hidden="true">🧹</span>
                            <span>
                              Confirmar limpeza: {FURNITURE_CATALOG[selectedFurniture.type].shortName}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={guardSellConfirmAction(() => setConfirmSellId(null))}
                            className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DFD5C5] text-[#5C5044] hover:bg-[#EFE8DC] transition-colors cursor-pointer font-semibold"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={guardMenuAction(() => {
                            sellConfirmCooldownUntilRef.current = Date.now() + OBJECT_MENU_COOLDOWN_MS;
                            setConfirmSellId(selectedFurniture.id);
                          })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-100 text-stone-800 border border-stone-300 hover:bg-stone-200 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                        >
                          <span aria-hidden="true">🧹</span>
                          <span>Remover / Limpar</span>
                        </button>
                      )
                    ) : confirmSellId === selectedFurniture.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={guardSellConfirmAction(() => {
                            setConfirmSellId(null);
                            onSellFurniture(selectedFurniture.id);
                          })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer whitespace-nowrap font-bold tabular-nums shadow-xs"
                        >
                          <span aria-hidden="true">💰</span>
                          <span>
                            Confirmar venda: {FURNITURE_CATALOG[selectedFurniture.type].shortName} (+
                            {sellValue}🪙)
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={guardSellConfirmAction(() => setConfirmSellId(null))}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-[#DFD5C5] text-[#5C5044] hover:bg-[#EFE8DC] transition-colors cursor-pointer font-semibold"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={guardMenuAction(() => {
                          sellConfirmCooldownUntilRef.current = Date.now() + OBJECT_MENU_COOLDOWN_MS;
                          setConfirmSellId(selectedFurniture.id);
                        })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 transition-colors cursor-pointer whitespace-nowrap font-semibold tabular-nums"
                      >
                        <span aria-hidden="true">💰</span>
                        <span>Vender (+{sellValue})</span>
                      </button>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={guardMenuAction(onClearSelection)}
                  className="px-3 py-1.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] hover:bg-[#3E362F] transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  Voltar
                </button>
              </div>
            );
          }

          const hasPlayAction = Boolean(
            isBroken ||
              isFridgeFurniture(selectedFurniture.type) ||
              selectedFurniture.type === 'diary' ||
              selectedFurniture.type === 'easel' ||
              isComputerFurniture(selectedFurniture.type) ||
              isMiniLabFurniture(selectedFurniture.type) ||
              isTvFurniture(selectedFurniture.type) ||
              (isBedFurniture(selectedFurniture.type) && onSleepOnBed) ||
              ((selectedFurniture.type === 'sofa' || selectedFurniture.type === 'armchair') &&
                !isSleeping &&
                onSleepOnBed) ||
              (isIndoorPotFurniture(selectedFurniture.type) && onWaterIndoorPot) ||
              isIndoorTrashFurniture(selectedFurniture.type) ||
              isPhoneFurniture(selectedFurniture.type) ||
              selectedFurniture.type === 'ball' ||
              selectedFurniture.type === 'fishing_rod' ||
              selectedFurniture.type === 'basketball_hoop' ||
              selectedFurniture.type === 'arcade_cabinet' ||
              isInstrumentFurniture(selectedFurniture.type) ||
              (isBookshelfFurniture(selectedFurniture.type) && onOpenBookshelf) ||
              isBathFixtureFurniture(selectedFurniture.type) ||
              (isToiletFurniture(selectedFurniture.type) && onUseToilet) ||
              isStoveFurniture(selectedFurniture.type) ||
              selectedFurniture.type === 'kitchen_sink'
          );

          return (
            <div
              ref={selectedBarRef}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              className="pointer-events-auto relative z-20 max-w-full max-h-[42dvh] overflow-y-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2.5 bg-[#FAF7F2]/98 backdrop-blur-md border border-[#DFD5C5] text-[#2B2520] px-3 sm:px-5 py-2 sm:py-3 rounded-2xl text-xs sm:text-[13px] font-medium shadow-xl"
            >
              <span className="font-bold text-sm sm:text-[14px]">
                {FURNITURE_CATALOG[selectedFurniture.type].name}
              </span>

              {isBroken && (
                <>
                  <span className="px-2.5 py-0.5 rounded-lg bg-rose-100 text-rose-800 font-bold text-xs">
                    Quebrado!
                  </span>
                  <button
                    type="button"
                    disabled={coins < instantRepairCost}
                    onClick={guardMenuAction(() => onCallTechnician(selectedFurniture.id))}
                    className="px-3.5 py-1.5 rounded-xl bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold tabular-nums"
                  >
                    {hasToolkit ? '🛠️' : '👷'} Consertar na Hora ({instantRepairCost}🪙)
                  </button>
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onOpenRepairMinigame(selectedFurniture.id))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    Minigame (+XP)
                  </button>
                </>
              )}

              {isFridgeFurniture(selectedFurniture.type) && !isBroken && (
                <>
                  <span aria-hidden="true" className="text-[#9E9080]">
                    ·
                  </span>
                  <span className="tabular-nums text-[#5C5044] font-semibold">
                    Estoque: {fridgeTotalCount} porções
                  </span>
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onOpenFridge(selectedFurniture.id))}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap font-bold shadow-xs"
                  >
                    🧊 Abrir Geladeira
                  </button>
                </>
              )}

              {selectedFurniture.type === 'diary' && (
                isWorking || isAwayFromHome ? (
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onOpenDiary(selectedFurniture.id))}
                    title={
                      isWorking
                        ? 'O diário está trancado com cadeado enquanto o pet trabalha — clique para ver opções'
                        : 'O diário está trancado com cadeado enquanto o pet está fora de casa — clique para ver opções'
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-100 border border-amber-300 text-amber-950 hover:bg-amber-200 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Diário Trancado (Cadeado)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onOpenDiary(selectedFurniture.id))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#7C2D49] text-white hover:bg-[#64223A] transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <span>Abrir Diário{hasUnreadDiary ? ' (Nova!)' : ''}</span>
                    {hasUnreadDiary && (
                      <span
                        className="inline-block w-2 h-2 rounded-full bg-amber-300"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              )}

              {selectedFurniture.type === 'easel' && !isBroken && (
                <>
                  <button
                    type="button"
                    onClick={guardMenuAction(onOpenCollabPaint)}
                    className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    🎨 Desenhar Juntos (1 ⚡)
                  </button>
                  <button
                    type="button"
                    onClick={guardMenuAction(onEncourageSoloPaint)}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    🖌️ Incentivar a Pintar Sozinho (Sem custo ⚡)
                  </button>
                </>
              )}

              {isComputerFurniture(selectedFurniture.type) && !isBroken && (
                <>
                  <button
                    type="button"
                    disabled={powerCutBlocked}
                    onClick={guardMenuAction(() => onSuggestPcResearch(selectedFurniture.id))}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-700 text-white hover:bg-sky-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    {powerCutBlocked
                      ? '🔌 Sem Luz/Água'
                      : '💻 Pesquisar no PC (1 ⚡)'}
                  </button>
                  {onStartPcTechProject && (
                    <button
                      type="button"
                      disabled={powerCutBlocked}
                      onClick={guardMenuAction(() => onStartPcTechProject(selectedFurniture.id))}
                      className="px-3.5 py-1.5 rounded-xl bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold"
                    >
                      {powerCutBlocked ? '🔌 Sem Energia' : '🚀 Desenvolver App / Tech'}
                    </button>
                  )}
                </>
              )}

              {isMiniLabFurniture(selectedFurniture.type) && !isBroken && onUseMiniLab && (
                <button
                  type="button"
                  disabled={powerCutBlocked}
                  onClick={guardMenuAction(() => onUseMiniLab(selectedFurniture.id))}
                  className="px-3.5 py-1.5 rounded-xl bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  {powerCutBlocked ? '🔌 Sem Energia' : '🔬 Pesquisa Científica'}
                </button>
              )}

              {isTvFurniture(selectedFurniture.type) && !isBroken && (() => {
                const tvCdMs = tvCooldownEndTime > nowMs ? tvCooldownEndTime - nowMs : 0;
                const tvCdSec = Math.ceil(tvCdMs / 1000);
                const tvCdMin = Math.floor(tvCdSec / 60);
                const tvCdRemSec = tvCdSec % 60;
                const tvCdLabel = `${tvCdMin}:${String(tvCdRemSec).padStart(2, '0')}`;
                return (
                  <button
                    type="button"
                    disabled={powerCutBlocked}
                    onClick={guardMenuAction(() => onWatchTv(selectedFurniture.id))}
                    className={`px-3.5 py-1.5 rounded-xl text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold tabular-nums ${
                      tvCdMs > 0
                        ? 'bg-slate-600 hover:bg-slate-700'
                        : 'bg-indigo-700 hover:bg-indigo-800'
                    }`}
                  >
                    {powerCutBlocked
                      ? '🔌 Sem Luz/Água'
                      : tvCdMs > 0
                        ? `⏳ TV em descanso (${tvCdLabel})`
                        : '📺 Assistir TV (3 Canais)'}
                  </button>
                );
              })()}

              {isBedFurniture(selectedFurniture.type) && !isBroken && onSleepOnBed && (
                <>
                  {isSleeping && onWakeUpPet ? (
                    <button
                      type="button"
                      onClick={guardMenuAction(onWakeUpPet)}
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                    >
                      ⏰ Acordar Agora
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={guardMenuAction(() => onSleepOnBed(selectedFurniture.id, 'nap'))}
                        className="px-3.5 py-1.5 rounded-xl bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                      >
                        💤 Cochilo Rápido (~30s)
                      </button>
                      <button
                        type="button"
                        onClick={guardMenuAction(() => onSleepOnBed(selectedFurniture.id, 'deep'))}
                        className="px-3.5 py-1.5 rounded-xl bg-indigo-700 text-white hover:bg-indigo-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                      >
                        🛌 Dormir Profundo (Recarga Total)
                      </button>
                    </>
                  )}
                </>
              )}

              {(selectedFurniture.type === 'sofa' || selectedFurniture.type === 'armchair') &&
                !isBroken &&
                !isSleeping &&
                onSleepOnBed && (
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onSleepOnBed(selectedFurniture.id, 'nap'))}
                    className="px-3.5 py-1.5 rounded-xl bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    🛋️ Descansar
                  </button>
                )}

              {isIndoorPotFurniture(selectedFurniture.type) && onWaterIndoorPot && (
                <button
                  type="button"
                  disabled={indoorPotCooldownSec > 0}
                  onClick={guardMenuAction(() => onWaterIndoorPot(selectedFurniture.id))}
                  className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold tabular-nums"
                >
                  {indoorPotCooldownSec > 0
                    ? `⏳ Já Regado (${indoorPotCooldownSec}s)`
                    : '💧 Regar Planta'}
                </button>
              )}

              {isPhoneFurniture(selectedFurniture.type) && (
                <>
                  <span className="px-2.5 py-0.5 rounded-lg bg-[#EFE8DC] text-[#5C5044] text-xs font-semibold">
                    {selectedFurniture.phoneTier === 'smartphone' ? 'Smartphone' : 'Clássico'}
                  </span>
                  {phoneRinging && onAnswerPhone && (
                    <button
                      type="button"
                      onClick={guardMenuAction(onAnswerPhone)}
                      className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap font-bold animate-pulse"
                    >
                      📞 Atender Ligação
                    </button>
                  )}
                  {!isBroken && onOpenPhoneHub && (
                    <button
                      type="button"
                      onClick={guardMenuAction(onOpenPhoneHub)}
                      className="px-3.5 py-1.5 rounded-xl bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap font-bold"
                    >
                      ☎️ Ligar / Convidar
                    </button>
                  )}
                </>
              )}

              {selectedFurniture.type === 'ball' && !isBroken && (
                <button
                  type="button"
                  onClick={guardMenuAction(onOpenPenaltyGame)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-lime-700 text-white hover:bg-lime-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  <CircleDot className="w-4 h-4" />
                  Jogar Pênaltis Juntos
                </button>
              )}

              {selectedFurniture.type === 'fishing_rod' && !isBroken && (
                <button
                  type="button"
                  onClick={guardMenuAction(() => onOpenFishingGame(selectedFurniture.id))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-700 text-white hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  <span aria-hidden="true">🎣</span>
                  Pescar no Lago
                </button>
              )}

              {selectedFurniture.type === 'basketball_hoop' && !isBroken && (
                <button
                  type="button"
                  onClick={guardMenuAction(() => onOpenBasketballGame(selectedFurniture.id))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-600 text-white hover:bg-orange-700 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  <span aria-hidden="true">🏀</span>
                  Jogar Basquete
                </button>
              )}

              {selectedFurniture.type === 'arcade_cabinet' && !isBroken && (
                <button
                  type="button"
                  disabled={powerCutBlocked}
                  onClick={guardMenuAction(() => onOpenFlappyGame(selectedFurniture.id))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  <span aria-hidden="true">{powerCutBlocked ? '🔌' : '🕹️'}</span>
                  {powerCutBlocked ? 'Sem Luz/Água' : 'Jogar Flappy Pet'}
                </button>
              )}

              {isInstrumentFurniture(selectedFurniture.type) && !isBroken && (
                <>
                  {onPlayInstrumentSolo && (
                    <button
                      type="button"
                      onClick={guardMenuAction(() => onPlayInstrumentSolo(selectedFurniture.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                    >
                      <span aria-hidden="true">🎵</span>
                      Tocar Sozinho
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={guardMenuAction(() =>
                      onOpenInstrumentRhythm
                        ? onOpenInstrumentRhythm(selectedFurniture.id)
                        : onOpenSimonGame(selectedFurniture.id)
                    )}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-violet-700 text-white hover:bg-violet-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <span aria-hidden="true">🎮</span>
                    Jogar Junto (Ritmo)
                  </button>
                </>
              )}

              {isBookshelfFurniture(selectedFurniture.type) && !isBroken && onOpenBookshelf && (
                <button
                  type="button"
                  onClick={guardMenuAction(() => onOpenBookshelf(selectedFurniture.id))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-700 text-white hover:bg-amber-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  <span aria-hidden="true">📚</span>
                  Estante &amp; Livros
                </button>
              )}

              {isBathFixtureFurniture(selectedFurniture.type) && !isBroken && (
                selectedFurniture.isDirty ? (
                  <>
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold text-xs">
                      Sujo!
                    </span>
                    <button
                      type="button"
                      onClick={guardMenuAction(() => onSendToBath(selectedFurniture.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                    >
                      <span aria-hidden="true">🧽</span>
                      Limpar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={powerCutBlocked}
                    onClick={guardMenuAction(() => onSendToBath(selectedFurniture.id))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <span aria-hidden="true">{powerCutBlocked ? '🔌' : '🛁'}</span>
                    {powerCutBlocked ? 'Sem Luz/Água' : 'Tomar Banho'}
                  </button>
                )
              )}

              {isToiletFurniture(selectedFurniture.type) && !isBroken && onUseToilet && (
                selectedFurniture.isDirty ? (
                  <>
                    <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold text-xs">
                      Sujo!
                    </span>
                    <button
                      type="button"
                      onClick={guardMenuAction(() => onUseToilet(selectedFurniture.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                    >
                      <span aria-hidden="true">🧽</span>
                      Limpar
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={powerCutBlocked}
                    onClick={guardMenuAction(() => onUseToilet(selectedFurniture.id))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-700 text-white hover:bg-sky-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <span aria-hidden="true">{powerCutBlocked ? '🔌' : '🚽'}</span>
                    {powerCutBlocked
                      ? 'Sem Água'
                      : bathroomPct <= 35
                        ? 'Usar Vaso (Urgente!)'
                        : 'Usar Vaso Sanitário'}
                  </button>
                )
              )}

              {isStoveFurniture(selectedFurniture.type) && !isBroken && (
                <button
                  type="button"
                  disabled={powerCutBlocked}
                  onClick={guardMenuAction(() => onOpenCooking(selectedFurniture.id))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap font-semibold"
                >
                  <span aria-hidden="true">{powerCutBlocked ? '🔌' : '🍳'}</span>
                  {powerCutBlocked ? 'Sem Luz/Água' : 'Cozinhar Receita'}
                </button>
              )}

              {selectedFurniture.type === 'kitchen_sink' && !isBroken && (
                <>
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onWashHands(selectedFurniture.id))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-600 text-white hover:bg-sky-700 transition-colors cursor-pointer whitespace-nowrap font-semibold"
                  >
                    <span aria-hidden="true">🧼</span>
                    Lavar as Mãos
                  </button>
                  {dirtyDishes > 0 && (
                    <button
                      type="button"
                      onClick={guardMenuAction(() => onWashDishes(selectedFurniture.id))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap font-semibold tabular-nums"
                    >
                      <span aria-hidden="true">🍽️</span>
                      Lavar a Louça ({dirtyDishes})
                    </button>
                  )}
                </>
              )}

              {isIndoorTrashFurniture(selectedFurniture.type) && (
                trashIndoorFull && onTakeOutTrash ? (
                  <button
                    type="button"
                    onClick={guardMenuAction(() => onTakeOutTrash(selectedFurniture.id))}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap font-bold shadow-xs"
                  >
                    <span aria-hidden="true">🗑️</span>
                    Levar Lixo p/ Fora
                  </button>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-[#EFE8DC] text-[#5C5044] text-xs font-semibold tabular-nums">
                    🗑️ Lixeira tranquila ({Math.floor(trashActiveSeconds / 60)}/30 min)
                  </span>
                )
              )}

              {!hasPlayAction && (
                <span className="text-[#7A6E61] text-xs">
                  Objeto decorativo (use o martelinho no topo para editar)
                </span>
              )}

              <button
                type="button"
                onClick={guardMenuAction(onClearSelection)}
                className="px-3.5 py-1.5 rounded-xl bg-[#EFE8DC] text-[#3D352E] hover:bg-[#E2D8C8] transition-colors cursor-pointer whitespace-nowrap font-semibold"
              >
                Voltar
              </button>
            </div>
          );
        })()}


      {/* Single HUD Speech Bubble (positioned right above the HUD dock, pushing selection bars upward) */}
      {hudBubble &&
        hudBubble.text.trim().length > 0 &&
        !/^[.…·\s\-_!?,;:]+$/.test(hudBubble.text.trim()) && (
        <div
          role="status"
          aria-live="polite"
          className={`pointer-events-none relative z-10 w-max min-w-[170px] max-w-[min(320px,88vw)] h-auto transition-all duration-300 ${
            hudBubble.visible
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-1'
          }`}
        >
          <div
            className={`relative h-auto rounded-2xl px-3.5 py-2 border shadow-[0_10px_24px_rgba(32,24,16,0.22)] text-center ${
              hudBubble.kind === 'thought'
                ? 'bg-[#FFFDF9]/98 border-[#D6CBB8]'
                : 'bg-[#FFFDF9] border-[#D6C3A5]'
            }`}
          >
            <p className="text-xs sm:text-[13px] font-semibold text-[#2B2520] h-auto whitespace-normal break-words leading-snug">
              {hudBubble.text}
            </p>
            <span
              aria-hidden="true"
              className={`absolute -bottom-[6px] left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 border-r border-b ${
                hudBubble.kind === 'thought'
                  ? 'bg-[#FFFDF9]/98 border-[#D6CBB8]'
                  : 'bg-[#FFFDF9] border-[#D6C3A5]'
              }`}
            />
          </div>
        </div>
      )}

      {/* Unified Compact Bottom Panel: [3 Needs] [Front Portrait] [3 Needs] | [4 Single-Row Actions] */}
      <nav
        aria-label="Painel principal do pet"
        className="pointer-events-auto relative z-20 w-full max-w-[820px] bg-[#FAF7F2]/95 backdrop-blur-md border border-[#DFD5C5] shadow-[0_8px_28px_rgba(32,24,16,0.18)] rounded-2xl px-1.5 py-1.5 sm:px-3 sm:py-1.5 flex flex-col lg:flex-row items-center justify-between gap-1.5 lg:gap-2.5"
      >
        {/* Left/Center Sims Cluster: 3 Needs + Front Portrait + 3 Needs */}
        <div className="w-full lg:w-auto flex items-center justify-between lg:justify-center gap-1 sm:gap-2 shrink-0">
          {/* Left 3 Needs */}
          <div className="flex-1 lg:w-[108px] flex flex-col gap-0.5 min-w-0">
            <CompactNeedBar
              label="Fome"
              value={hungerPct}
              Icon={Utensils}
              barColor={hungerPct < 35 ? 'bg-rose-500' : 'bg-emerald-600'}
              isWarning={hungerPct < 35}
            />
            <CompactNeedBar
              label="Energia"
              value={energyPct}
              Icon={BatteryCharging}
              barColor={energyPct < 30 ? 'bg-amber-500' : 'bg-sky-600'}
              isWarning={energyPct < 30}
            />
            <CompactNeedBar
              label="Higiene"
              value={hygienePct}
              Icon={Droplets}
              barColor={hygienePct < 25 ? 'bg-rose-500' : 'bg-cyan-600'}
              isWarning={hygienePct < 25}
            />
          </div>

          {/* Central Front-Facing Pet Portrait */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={onCenterOnPet}
              title={`Focar câmera em ${petName}`}
              aria-label={`Retrato de ${petName}. Clique para focar a câmera no pet`}
              className={`group relative flex flex-col items-center justify-center w-[44px] h-[44px] sm:w-[50px] sm:h-[50px] rounded-xl border transition-all cursor-pointer overflow-hidden active:scale-95 ${
                moodEmotion === 'envergonhado'
                  ? 'bg-pink-50 border-pink-400 shadow-inner'
                  : moodEmotion === 'ressentido'
                    ? 'bg-rose-100 border-rose-500 shadow-inner'
                    : moodEmotion === 'bravo'
                      ? 'bg-rose-50 border-rose-400 shadow-inner'
                      : moodEmotion === 'emburrado'
                        ? 'bg-amber-50 border-amber-400 shadow-inner'
                        : !cameraFollowsPet
                          ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-400/50 shadow-sm'
                          : 'bg-[#EBF3E4] border-[#C9D6BE] hover:border-emerald-600 shadow-inner'
              }`}
            >
              <PetPortrait
                appearance={petAppearance}
                size={44}
                scale={0.84}
                isSleeping={isSleeping}
                isGrumpy={
                  moodEmotion === 'bravo' ||
                  moodEmotion === 'emburrado' ||
                  moodEmotion === 'ressentido'
                }
                isHappyEyes={moodEmotion === 'feliz'}
                moodEmotion={moodEmotion}
              />
              <span className="absolute inset-x-0 bottom-0 bg-[#2B2520]/82 text-[#FAF7F2] text-[8px] font-semibold px-0.5 py-px truncate text-center leading-none">
                {isWorking
                  ? '💼 Fora'
                  : isSleeping
                    ? '💤 Zzz'
                    : moodEmotion === 'envergonhado'
                      ? '😳 Vergonha'
                      : moodEmotion === 'ressentido'
                        ? '😡 Hostil'
                        : moodEmotion === 'bravo'
                          ? '😠 Bravo'
                          : moodEmotion === 'emburrado'
                            ? '😒 Emburrado'
                            : petName}
              </span>
            </button>
          </div>

          {/* Right 3 Needs */}
          <div className="flex-1 lg:w-[108px] flex flex-col gap-0.5 min-w-0">
            <CompactNeedBar
              label="Diversão"
              value={mentalPct}
              Icon={Brain}
              barColor={mentalPct < 30 ? 'bg-rose-500' : 'bg-teal-600'}
              isWarning={mentalPct < 30}
            />
            <CompactNeedBar
              label="Saúde"
              value={healthPct}
              Icon={HeartPulse}
              barColor={healthPct < 40 ? 'bg-rose-500' : 'bg-lime-600'}
              isWarning={healthPct < 40}
            />
            <CompactNeedBar
              label="Banheiro"
              value={bathroomPct}
              Icon={Toilet}
              barColor={bathroomPct < 25 ? 'bg-rose-500' : 'bg-indigo-500'}
              isWarning={bathroomPct < 25}
            />
          </div>
        </div>

        {/* Hairline Divider on Desktop */}
        <div
          className="hidden lg:block w-px h-10 bg-[#DFD5C5] shrink-0"
          aria-hidden="true"
        />

        {/* Right: Single-Row Compact Action Strip (4 primary buttons on mobile & desktop) */}
        <div className="w-full lg:w-auto grid grid-cols-4 gap-1 sm:gap-1.5 shrink-0">
          <DockActionButton
            label="Desejos"
            Icon={Star}
            onClick={onToggleWishes}
            active={wishesOpen}
            alertDot={canRedeemWish}
            title="Desejos do Dia & Barra de Felicidade"
          />

          <DockActionButton
            label="Perfil"
            Icon={User}
            onClick={onOpenProfile}
            active={profileOpen}
            alertDot={hasUnreadGallery}
            title="Perfil, Habilidades, Traços e Galeria"
          />

          <DockActionButton
            label="Social"
            Icon={Users}
            onClick={() => onOpenSocial?.()}
            active={socialOpen}
            alertDot={hasActiveSocialOuting}
            badgeText={socialMetCount > 0 ? String(socialMetCount) : undefined}
            badgeTone="dark"
            title="Social: Moradores, Vínculos, Convites & Fichas"
          />

          <DockActionButton
            label="Conversar"
            Icon={MessageCircle}
            onClick={onToggleChat}
            active={chatOpen}
            tone={chatOpen ? 'default' : 'amber'}
            badgeText={`⚡${socialBattery}`}
            badgeTone={socialBattery <= 0 ? 'danger' : 'dark'}
            title={`Conversar com ${petName} (Bateria Social: ${socialBattery}/${socialBatteryMax})`}
          />
        </div>
      </nav>
    </div>
  );
};

interface CompactNeedBarProps {
  label: string;
  value: number;
  Icon: React.FC<{ className?: string }>;
  barColor: string;
  isWarning: boolean;
}

const CompactNeedBar: React.FC<CompactNeedBarProps> = ({
  label,
  value,
  Icon,
  barColor,
  isWarning,
}) => {
  return (
    <div className="flex flex-col gap-[1px] min-w-0" title={`${label}: ${value}%`}>
      <div className="flex items-center justify-between gap-1 text-[8.5px] sm:text-[9px] leading-none font-semibold">
        <span
          className={`inline-flex items-center gap-0.5 truncate ${
            isWarning ? 'text-rose-700' : 'text-[#5C5044]'
          }`}
        >
          <Icon className="w-2.5 h-2.5 shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        <span
          className={`tabular-nums shrink-0 ${
            isWarning ? 'text-rose-700 font-bold' : 'text-[#2B2520]'
          }`}
        >
          {value}%
        </span>
      </div>
      <div className="h-1 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${Math.max(4, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
};

interface DockActionButtonProps {
  label: string;
  Icon: React.FC<{ className?: string }>;
  onClick: () => void;
  title?: string;
  active?: boolean;
  tone?: 'default' | 'amber';
  danger?: boolean;
  alertHighlight?: boolean;
  alertDot?: boolean;
  badgeText?: string;
  badgeTone?: 'dark' | 'amber' | 'danger';
}

const DockActionButton: React.FC<DockActionButtonProps> = ({
  label,
  Icon,
  onClick,
  title,
  active = false,
  tone = 'default',
  danger = false,
  alertHighlight = false,
  alertDot = false,
  badgeText,
  badgeTone = 'dark',
}) => {
  let colorClasses =
    'bg-[#F3ECE1] text-[#2B2520] border-[#E4DAC8] hover:bg-[#E7DEC9]';

  if (danger) {
    colorClasses = 'bg-rose-600 text-white border-rose-700 hover:bg-rose-700';
  } else if (active) {
    colorClasses = 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520] shadow-xs';
  } else if (tone === 'amber') {
    colorClasses = 'bg-amber-600 text-white border-amber-700 hover:bg-amber-700 shadow-xs';
  } else if (alertHighlight) {
    colorClasses = 'bg-amber-100 text-amber-950 border-amber-400 hover:bg-amber-200';
  }

  return (
    <button
      type="button"
      onClick={onClick}
      title={title ?? label}
      className={`relative flex flex-col items-center justify-center gap-0.5 px-1 sm:px-2.5 py-1 min-h-[40px] sm:min-h-[42px] rounded-xl border transition-all cursor-pointer active:scale-95 ${colorClasses}`}
    >
      <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
      <span className="text-[9px] sm:text-[10px] font-semibold leading-none whitespace-nowrap truncate max-w-full">
        {label}
      </span>

      {badgeText && (
        <span
          className={`absolute -top-1 right-0.5 px-1 py-px rounded text-[8px] font-bold leading-tight tabular-nums border ${
            badgeTone === 'danger'
              ? 'bg-rose-600 text-white border-rose-700'
              : badgeTone === 'amber'
                ? 'bg-amber-500 text-white border-amber-600'
                : 'bg-[#2B2520] text-amber-200 border-[#4A4037]'
          }`}
        >
          {badgeText}
        </span>
      )}

      {alertDot && !badgeText && (
        <span
          className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-500 border border-white"
          aria-hidden="true"
        />
      )}
    </button>
  );
};
