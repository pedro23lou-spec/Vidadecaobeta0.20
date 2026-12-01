import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Flame, Lock, Sparkles, Wrench, X } from 'lucide-react';
import type {
  FridgeInventory,
  PantryInventory,
  PlacedFurniture,
  RecipeId,
} from '../types/game';
import {
  countFishPortions,
  hasRecipeIngredients,
  INGREDIENT_CATALOG,
  RECIPE_CATALOG,
  RECIPE_ITEMS,
} from '../services/skillsAndCrafting';
import { getInstantRepairCost, isBlockedByUtilityCut } from '../services/lifeSystems';
import {
  FURNITURE_CATALOG,
  getApplianceTierBonus,
} from '../world/mapData';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface CookingMinigameModalProps {
  isOpen: boolean;
  stove: PlacedFurniture | null;
  petName: string;
  energy: number;
  coins: number;
  hasToolkit?: boolean;
  hasRepairBoost?: boolean;
  utilitiesCut: boolean;
  cookingLevel: number;
  knownRecipes: RecipeId[];
  pantry: PantryInventory;
  fridgeInventory: FridgeInventory;
  activeCookingSession: {
    recipeId: RecipeId;
    stoveId: string;
  } | null;
  onClose: () => void;
  onRequestStartCook: (recipeId: RecipeId, stoveId: string) => void;
  onFinishCookingGame: (payload: {
    recipeId: RecipeId;
    stoveId: string;
    hits: number;
    totalStages: number;
  }) => void;
  onCallTechnician: (furnitureId: string) => void;
  onOpenRepairMinigame: (furnitureId: string) => void;
}

const TOTAL_STAGES = 3;

export const CookingMinigameModal: React.FC<CookingMinigameModalProps> = ({
  isOpen,
  stove,
  petName,
  energy,
  coins,
  hasToolkit = false,
  hasRepairBoost = false,
  utilitiesCut,
  cookingLevel,
  knownRecipes,
  pantry,
  fridgeInventory,
  activeCookingSession,
  onClose,
  onRequestStartCook,
  onFinishCookingGame,
  onCallTechnician,
  onOpenRepairMinigame,
}) => {
  const [stageIndex, setStageIndex] = useState(0);
  const [stageResults, setStageResults] = useState<Array<boolean | null>>([null, null, null]);
  const [needlePos, setNeedlePos] = useState(12);
  const [stageFeedback, setStageFeedback] = useState<string | null>(null);
  const [tutorialDone, setTutorialDone] = useState(false);
  const needleRef = useRef(12);
  const dirRef = useRef(1);
  const stageLockedRef = useRef(false);
  const { isGuarded } = useMenuOpenGuard(
    isOpen && Boolean(stove),
    750,
    `${stove?.id ?? ''}:${activeCookingSession?.recipeId ?? ''}:${tutorialDone ? 'p' : 't'}`
  );

  const stoveBonus = stove ? getApplianceTierBonus(stove.type).cookingZoneBonus : 0;
  const hasBonusZone = stoveBonus > 0;
  // Green zone radius (half-width out of 100): base 9.5 -> wider with Culinária level & stove tier
  const zoneHalfWidth = Math.min(
    28,
    9.5 + (cookingLevel - 1) * 2.5 + stoveBonus
  );
  // Target zone center shifts slightly per stage
  const zoneCenters = [50, 62, 38];
  const currentZoneCenter = zoneCenters[stageIndex] ?? 50;
  const zoneMin = Math.max(8, currentZoneCenter - zoneHalfWidth);
  const zoneMax = Math.min(92, currentZoneCenter + zoneHalfWidth);

  useEffect(() => {
    if (!activeCookingSession) {
      setStageIndex(0);
      setStageResults([null, null, null]);
      setStageFeedback(null);
      setTutorialDone(false);
      needleRef.current = 12;
      dirRef.current = 1;
      stageLockedRef.current = false;
    } else {
      setStageIndex(0);
      setStageResults([null, null, null]);
      setStageFeedback(null);
      setTutorialDone(false);
      needleRef.current = 10;
      dirRef.current = 1;
      stageLockedRef.current = false;
    }
  }, [activeCookingSession]);

  useEffect(() => {
    if (!isOpen || !activeCookingSession || !tutorialDone) return;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!stageLockedRef.current) {
        // Speed escalates gently across the 3 stages
        const speed = 78 + stageIndex * 20;
        let next = needleRef.current + dirRef.current * speed * dt;
        if (next >= 96) {
          next = 96;
          dirRef.current = -1;
        } else if (next <= 4) {
          next = 4;
          dirRef.current = 1;
        }
        needleRef.current = next;
        setNeedlePos(next);
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeCookingSession, isOpen, stageIndex, tutorialDone]);

  const handleTapHeat = useCallback(() => {
    if (!activeCookingSession || !tutorialDone || stageLockedRef.current) return;
    stageLockedRef.current = true;

    const currentPos = needleRef.current;
    const hit = currentPos >= zoneMin && currentPos <= zoneMax;
    const nextResults = [...stageResults];
    nextResults[stageIndex] = hit;
    setStageResults(nextResults);

    if (hit) {
      soundFx.playCookHit(stageIndex);
      setStageFeedback('🔥 No Ponto!');
    } else {
      soundFx.playCookMiss();
      setStageFeedback('💨 Passou do ponto!');
    }

    window.setTimeout(() => {
      if (stageIndex + 1 >= TOTAL_STAGES) {
        const totalHits = nextResults.filter((v) => v === true).length;
        onFinishCookingGame({
          recipeId: activeCookingSession.recipeId,
          stoveId: activeCookingSession.stoveId,
          hits: totalHits,
          totalStages: TOTAL_STAGES,
        });
      } else {
        setStageIndex((idx) => idx + 1);
        setStageFeedback(null);
        needleRef.current = stageIndex % 2 === 0 ? 88 : 12;
        dirRef.current = stageIndex % 2 === 0 ? -1 : 1;
        stageLockedRef.current = false;
      }
    }, 520);
  }, [activeCookingSession, onFinishCookingGame, stageIndex, stageResults, tutorialDone, zoneMax, zoneMin]);

  useEffect(() => {
    if (!isOpen || !activeCookingSession || !tutorialDone) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleTapHeat();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCookingSession, handleTapHeat, isOpen, tutorialDone]);

  if (!isOpen || !stove) return null;

  const stoveName = FURNITURE_CATALOG[stove.type].name;
  const fishCount = countFishPortions(fridgeInventory);
  const blockedByCut = utilitiesCut && isBlockedByUtilityCut(stove.type);
  const activeRecipe = activeCookingSession ? RECIPE_CATALOG[activeCookingSession.recipeId] : null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/68 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Fogão & Receitas"
      onClick={(e) => {
        if (e.target === e.currentTarget && !activeCookingSession && !isGuarded()) onClose();
      }}
    >
      <div className="w-full max-w-2xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                hasBonusZone ? 'bg-slate-800 text-sky-300' : 'bg-orange-100 text-orange-700'
              }`}
            >
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="font-display font-bold text-lg text-[#2B2520] truncate">
                  {stoveName}
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-orange-100 text-orange-900 text-[10px] font-bold tabular-nums">
                  Culinária Nv. {cookingLevel}
                </span>
                {hasBonusZone && (
                  <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[10px] font-bold">
                    <Sparkles className="w-2.5 h-2.5" />
                    Zona No Ponto +Ampla
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6C6054] truncate">
                {activeRecipe
                  ? `Preparando: ${activeRecipe.emoji} ${activeRecipe.name}`
                  : `Escolha uma receita para ${petName} cozinhar (Livre-Arbítrio 50%)`}
              </p>
            </div>
          </div>

          {!activeCookingSession && (
            <button
              type="button"
              onClick={() => {
                if (!isGuarded()) onClose();
              }}
              aria-label="Fechar fogão"
              className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Minigame View */}
        {activeCookingSession && activeRecipe ? (
          <div className="p-6 space-y-5 bg-[#FAF7F2]">
            {!tutorialDone ? (
              <MinigameTutorialCard
                emoji={activeRecipe.emoji}
                title={`Cozinhando: ${activeRecipe.name}`}
                howToPlay='A agulha branca vai correr pela barra de calor em 3 etapas. Clique no botão (ou aperte Espaço) exatamente quando ela passar pela área verde "No Ponto!".'
                howToWin="Acerte pelo menos 1 etapa para cozinhar (3/3 = Prato Excelente +12 XP!). Se errar todas as 3, a comida queima e quebra o fogão."
                onStart={() => {
                  if (isGuarded()) return;
                  soundFx.unlock();
                  soundFx.playPlace();
                  setTutorialDone(true);
                }}
              />
            ) : (
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-5 space-y-4 text-center">
              <div className="flex items-center justify-between text-xs font-semibold text-[#5C5044]">
                <span>Etapa {stageIndex + 1} de {TOTAL_STAGES}</span>
                <div className="flex items-center gap-1.5">
                  {stageResults.map((res, idx) => (
                    <span
                      key={idx}
                      className={`w-6 h-6 rounded-lg inline-flex items-center justify-center text-xs font-bold border ${
                        res === true
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : res === false
                            ? 'bg-rose-600 text-white border-rose-700'
                            : idx === stageIndex
                              ? 'bg-amber-100 text-amber-900 border-amber-400'
                              : 'bg-stone-100 text-stone-400 border-stone-200'
                      }`}
                    >
                      {res === true ? '✓' : res === false ? '✕' : idx + 1}
                    </span>
                  ))}
                </div>
              </div>

              <div className="py-2">
                <p className="text-3xl mb-1" aria-hidden="true">
                  {activeRecipe.emoji}
                </p>
                <p className="font-display font-bold text-base text-[#2B2520]">
                  Acerte a zona verde <span className="text-emerald-700">"No Ponto!"</span>
                </p>
                <p className="text-xs text-[#6C6054] mt-0.5">
                  Acertar 3/3 = Prato Excelente (+12 XP) · Errar todas = Queima e quebra o fogão!
                </p>
              </div>

              {/* Heat Bar */}
              <div className="relative h-10 w-full rounded-2xl bg-gradient-to-r from-sky-500 via-amber-400 to-rose-600 border-2 border-[#2B2520] overflow-hidden shadow-inner">
                {/* Green "No Ponto!" Zone */}
                <div
                  className="absolute inset-y-0 bg-emerald-500/85 border-x-2 border-white flex items-center justify-center"
                  style={{
                    left: `${zoneMin}%`,
                    width: `${zoneMax - zoneMin}%`,
                  }}
                >
                  <span className="text-[10px] font-extrabold text-white uppercase tracking-wider drop-shadow-xs whitespace-nowrap">
                    No Ponto!
                  </span>
                </div>

                {/* Moving Temperature Needle */}
                <div
                  className="absolute top-0 bottom-0 w-2 -ml-1 bg-[#FAF7F2] border-2 border-[#1B1612] rounded-full shadow-md"
                  style={{ left: `${needlePos}%` }}
                />
              </div>

              {stageFeedback ? (
                <p className="text-sm font-display font-bold text-[#2B2520] py-2">
                  {stageFeedback}
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleTapHeat}
                  className="w-full py-3 rounded-2xl bg-orange-600 text-white font-display font-bold text-sm hover:bg-orange-700 active:scale-[0.98] transition-all cursor-pointer shadow-md"
                >
                  🔥 Controlar Ponto do Fogo (ou Barra de Espaço)
                </button>
              )}
              </div>
            )}
          </div>
        ) : (
          /* Recipe Picker View */
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {stove.isBroken && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="font-display font-bold text-sm text-rose-900">
                    ⚡ O fogão queimou e está quebrado!
                  </p>
                  <p className="text-xs text-rose-800 mt-0.5">
                    Conserte antes de preparar novas receitas.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    disabled={coins < getInstantRepairCost(hasToolkit, hasRepairBoost)}
                    onClick={() => {
                      if (!isGuarded()) onCallTechnician(stove.id);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-rose-700 text-white text-xs font-semibold hover:bg-rose-800 disabled:opacity-45 cursor-pointer"
                  >
                    {hasToolkit ? '🛠️' : '👷'} Consertar na Hora ({getInstantRepairCost(hasToolkit, hasRepairBoost)}🪙)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (isGuarded()) return;
                      onClose();
                      onOpenRepairMinigame(stove.id);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    Minigame (+XP)
                  </button>
                </div>
              </div>
            )}

            {blockedByCut && (
              <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3.5 text-xs text-amber-950 font-semibold">
                🔌 Luz cortada! Pague a conta no Correio para usar {stoveName}.
              </div>
            )}

            {/* Pantry & Fish Stock Summary */}
            <div className="bg-[#F3ECE1] border border-[#E5DDD0] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-[#4A4036]">
                <span className="font-bold text-[#2B2520]">Despensa:</span>
                <span>
                  {INGREDIENT_CATALOG.eggs_bread.emoji} Ovos & Pão:{' '}
                  <strong className="tabular-nums">x{pantry.eggs_bread}</strong>
                </span>
                <span>·</span>
                <span>
                  {INGREDIENT_CATALOG.garden_veggie.emoji} Legumes:{' '}
                  <strong className="tabular-nums">x{pantry.garden_veggie}</strong>
                </span>
                <span>·</span>
                <span>
                  🐟 Peixes (Geladeira): <strong className="tabular-nums">x{fishCount}</strong>
                </span>
                <span>·</span>
                <span>
                  {INGREDIENT_CATALOG.seasoning_noodles.emoji} Macarrão:{' '}
                  <strong className="tabular-nums">x{pantry.seasoning_noodles}</strong>
                </span>
                <span>·</span>
                <span>
                  {INGREDIENT_CATALOG.gourmet_kit.emoji} Kit Gourmet:{' '}
                  <strong className="tabular-nums">x{pantry.gourmet_kit}</strong>
                </span>
              </div>

              <span className="text-[11px] font-medium text-[#6C6054] shrink-0">
                📖 Livros e ingredientes no Mercadinho (Cidade)
              </span>
            </div>

            <div className="space-y-2.5">
              {RECIPE_ITEMS.map((recipe) => {
                const isKnown = knownRecipes.includes(recipe.id);
                const levelMet = cookingLevel >= recipe.requiredCookingLevel;
                const hasIng = hasRecipeIngredients(recipe, pantry, fridgeInventory);
                const hasEnergy = energy >= recipe.energyCost;
                const canCook =
                  !stove.isBroken &&
                  !blockedByCut &&
                  isKnown &&
                  levelMet &&
                  hasIng &&
                  hasEnergy;

                let lockReason = '';
                if (!isKnown) lockReason = `Compre "${recipe.bookTitle}" no Mercadinho`;
                else if (!levelMet) lockReason = `Requer Culinária Nv. ${recipe.requiredCookingLevel}`;
                else if (!hasIng) lockReason = 'Faltam ingredientes na despensa';
                else if (!hasEnergy) lockReason = `Precisa de ${recipe.energyCost}% Energia`;

                return (
                  <div
                    key={recipe.id}
                    className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      canCook
                        ? 'bg-white border-[#E5DDD0]'
                        : 'bg-[#F7F3EC] border-[#E5DDD0] opacity-85'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                        {recipe.emoji}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="font-display font-bold text-sm text-[#2B2520]">
                            {recipe.name}
                          </h3>
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                              levelMet
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-stone-200 text-stone-700'
                            }`}
                          >
                            Culinária Nv. {recipe.requiredCookingLevel}
                          </span>
                          {!isKnown && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold">
                              <BookOpen className="w-2.5 h-2.5" />
                              Falta Livro ({recipe.bookPrice}🪙)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#2B2520] font-medium mt-0.5">
                          {recipe.rewardSummary}{' '}
                          <span className="text-[#6C6054] font-normal">
                            (-{recipe.energyCost}% Energia)
                          </span>
                        </p>
                        <p className="text-[11px] text-[#6C6054] mt-0.5">
                          Ingredientes: <strong>{recipe.ingredientsSummary}</strong>
                        </p>
                        {lockReason && (
                          <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700 mt-1">
                            <Lock className="w-3 h-3" />
                            {lockReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canCook}
                      onClick={() => {
                        if (!isGuarded()) onRequestStartCook(recipe.id, stove.id);
                      }}
                      className="px-4 py-2 rounded-xl bg-orange-600 text-white text-xs font-bold hover:bg-orange-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      🍳 Cozinhar
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
