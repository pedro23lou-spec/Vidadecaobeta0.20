import React, { useState } from 'react';
import { CheckCircle2, Sparkles, Star, X } from 'lucide-react';
import type { DailyWish, HappinessRewardId } from '../types/game';
import { getHappinessHourlyDecay, getPetBoostTrack } from '../services/lifeSystems';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface WishesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  wishes: DailyWish[];
  happinessPoints: number;
  unlockedRewards: HappinessRewardId[];
  boostProgressionOrder?: HappinessRewardId[];
}

export const WishesPanel: React.FC<WishesPanelProps> = ({
  isOpen,
  onClose,
  wishes,
  happinessPoints,
  unlockedRewards,
  boostProgressionOrder,
}) => {
  const [showBoosts, setShowBoosts] = useState(false);
  const { guard } = useMenuOpenGuard(isOpen, 750);

  if (!isOpen) return null;

  const displayPoints = Math.floor(Math.max(0, happinessPoints));
  const boostTrack = getPetBoostTrack(boostProgressionOrder, displayPoints, unlockedRewards);
  const nextSlot = boostTrack.find((slot) => !slot.isActive);
  const maxGoal = boostTrack[boostTrack.length - 1]?.cost ?? 18700;
  const barGoal = nextSlot ? nextSlot.cost : maxGoal;
  const barPct = Math.min(100, Math.round((displayPoints / Math.max(1, barGoal)) * 100));
  const activeCount = boostTrack.filter((slot) => slot.isActive).length;
  const hourlyDecay = getHappinessHourlyDecay(displayPoints);
  const revealedSlots = boostTrack.filter((slot) => slot.isRevealed);
  const hiddenCount = Math.max(0, boostTrack.length - revealedSlots.length);

  return (
    <div
      className="fixed bottom-[calc(124px+env(safe-area-inset-bottom))] lg:bottom-[calc(84px+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 w-[min(376px,calc(100vw-env(safe-area-inset-left)-env(safe-area-inset-right)-1rem))] max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-156px)] lg:max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-116px)] flex flex-col overflow-hidden bg-[#FAF7F2]/98 backdrop-blur-md border border-[#DFD5C5] rounded-2xl shadow-2xl"
      role="dialog"
      aria-label="Desejos do Dia e Felicidade Duradoura"
    >
      <div className="px-3.5 pt-3 pb-2 border-b border-[#EFE8DC] bg-[#F5EFE6]/70 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Star className="w-4 h-4 text-amber-500 fill-amber-400 shrink-0" />
          <h3 className="font-display font-bold text-xs text-[#2B2520] truncate">
            Desejos do Dia &amp; Felicidade
          </h3>
        </div>
        <button
          type="button"
          onClick={guard(onClose)}
          aria-label="Fechar desejos"
          className="p-1 rounded-lg text-[#6C6054] hover:text-[#2B2520] hover:bg-[#EFE8DC] cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-2.5">

      {/* Barra de Felicidade Duradoura */}
      <div className="bg-white border border-[#E5DDD0] rounded-xl p-2.5 space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold gap-2">
          <span className="text-[#5C5044] truncate">
            Barra de Felicidade (-{hourlyDecay.toFixed(1).replace('.', ',')} pts/h)
          </span>
          <span className="tabular-nums text-amber-800 font-bold shrink-0">
            {displayPoints.toLocaleString('pt-BR')}
            {nextSlot ? ` / ${nextSlot.cost.toLocaleString('pt-BR')} pts` : ' pts'}
          </span>
        </div>
        <div className="h-2 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
          <div
            className="h-full bg-amber-500 rounded-full transition-all duration-300"
            style={{ width: `${Math.max(4, barPct)}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span className="text-[10.5px] text-[#7A6E61] truncate">
            {nextSlot
              ? `${activeCount}/${boostTrack.length} ativos · Próx: ${nextSlot.reward.emoji} ${nextSlot.reward.name}`
              : `${boostTrack.length}/${boostTrack.length} boosts ativos! Mantenha ≥ ${maxGoal.toLocaleString('pt-BR')} pts`}
          </span>
          <button
            type="button"
            onClick={guard(() => setShowBoosts((prev) => !prev))}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer shrink-0 ${
              activeCount > 0
                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                : 'bg-[#EFE8DC] text-[#2B2520] hover:bg-[#E4DAC8]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>Boosts ({activeCount}/{boostTrack.length})</span>
          </button>
        </div>
      </div>

      {showBoosts && (
        <div className="space-y-1.5 max-h-56 overflow-y-auto bg-amber-50/75 border border-amber-200 rounded-xl p-2">
          {revealedSlots.map((slot) => {
            const reward = slot.reward;
            return (
              <div
                key={reward.id}
                className={`rounded-lg px-2.5 py-1.5 border flex items-start justify-between gap-2 ${
                  slot.isActive
                    ? 'bg-emerald-50 border-emerald-300'
                    : slot.isNext
                      ? 'bg-white border-amber-300'
                      : 'bg-white border-[#E5DDD0]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1 flex-wrap">
                    <p className="text-[11px] font-bold text-[#2B2520]">
                      <span className="text-[#8A7C6E] mr-1 tabular-nums">#{slot.milestoneIndex}</span>
                      {reward.emoji} {reward.name}
                    </p>
                    {slot.isPetAffinityMatch && (
                      <span className="px-1 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold">
                        Afinidade
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#6C6054] leading-snug mt-0.5">
                    {reward.shortEffect}
                  </p>
                </div>
                {slot.isActive ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-800 shrink-0 pt-0.5">
                    <CheckCircle2 className="w-3 h-3" />
                    Ativo
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-amber-800 tabular-nums shrink-0 pt-0.5">
                    {slot.cost.toLocaleString('pt-BR')} pts
                  </span>
                )}
              </div>
            );
          })}
          {hiddenCount > 0 && (
            <p className="text-[10px] text-amber-900/90 text-center py-0.5">
              +{hiddenCount} boosts aleatórios serão revelados conforme você avança!
            </p>
          )}
        </div>
      )}

      {/* 2 to 3 Dynamic Contextual Wishes */}
      <div className="space-y-1.5">
        {wishes.map((wish) => {
          const coinsGain = wish.rewardCoins ?? 0;
          const xpGain = wish.rewardXp ?? 15;
          const affGain = wish.rewardAffinity ?? 2;
          return (
            <div
              key={wish.id}
              className="bg-white border border-[#E5DDD0] rounded-xl px-2.5 py-2 space-y-1"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11.5px] font-bold text-[#2B2520] leading-tight">
                    {wish.title}
                  </p>
                  <p className="text-[10.5px] text-[#6C6054] mt-0.5 leading-snug">
                    {wish.description}
                  </p>
                </div>
                <span className="text-[10.5px] font-bold text-amber-800 tabular-nums shrink-0">
                  +{wish.points} pts
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[10px] font-bold">
                {coinsGain > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 tabular-nums">
                    +{coinsGain} 🪙
                  </span>
                )}
                <span className="px-1.5 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-800 tabular-nums">
                  +{xpGain} XP
                </span>
                <span className="px-1.5 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 tabular-nums">
                  +{affGain} Afinidade
                </span>
              </div>
            </div>
          );
        })}
        <p className="text-[10px] text-[#7A6E61] text-center pt-0.5">
          Os desejos se renovam em ciclos equilibrados conforme o momento do pet e da casa.
        </p>
      </div>
      </div>
    </div>
  );
};
