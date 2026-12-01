import React, { useEffect, useRef } from 'react';
import { Award, CheckCircle2, Lock, X } from 'lucide-react';
import type { AchievementUnlockMap } from '../types/game';
import { ACHIEVEMENT_CATALOG } from '../services/booksAndAchievements';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface AchievementsModalProps {
  isOpen: boolean;
  onClose: () => void;
  achievements: AchievementUnlockMap;
}

function formatDateTime(ts: number): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ts));
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({
  isOpen,
  onClose,
  achievements,
}) => {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const { isGuarded } = useMenuOpenGuard(isOpen, 750);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGuarded()) {
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isGuarded, isOpen]);

  if (!isOpen) return null;

  const unlockedCount = ACHIEVEMENT_CATALOG.filter((a) => Boolean(achievements[a.id])).length;

  const handleBackdropClose = () => {
    if (isGuarded()) return;
    onCloseRef.current();
  };

  const handleCloseButton = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isGuarded()) return;
    onCloseRef.current();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Conquistas"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleBackdropClose();
      }}
    >
      <div className="w-full max-w-2xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg text-[#2B2520] truncate">
                Conquistas da Casa
              </h2>
              <p className="text-xs text-[#6C6054] tabular-nums">
                {unlockedCount}/{ACHIEVEMENT_CATALOG.length} desbloqueadas com ações e objetos reais
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseButton}
            aria-label="Fechar conquistas"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ACHIEVEMENT_CATALOG.map((ach) => {
              const unlockedAt = achievements[ach.id];
              const isUnlocked = Boolean(unlockedAt);
              return (
                <div
                  key={ach.id}
                  className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-2.5 ${
                    isUnlocked
                      ? 'bg-emerald-50/75 border-emerald-300'
                      : 'bg-white border-[#E5DDD0]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-2xl leading-none shrink-0" aria-hidden="true">
                        {ach.emoji}
                      </span>
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#7A6E61]">
                          {ach.categoryLabel}
                        </span>
                        <h3 className="font-display font-bold text-sm text-[#2B2520] leading-tight">
                          {ach.title}
                        </h3>
                      </div>
                    </div>

                    {isUnlocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-[10px] font-bold shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        Desbloq.
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-200 text-stone-700 text-[10px] font-bold shrink-0">
                        <Lock className="w-3 h-3" />
                        Bloqueada
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#4A4036] leading-snug">{ach.description}</p>

                  <div className="pt-2 border-t border-[#E5DDD0]/70 flex items-center justify-between gap-2 text-[11px] text-[#6C6054] tabular-nums">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {ach.rewardCoins > 0 && (
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg font-bold ${
                            isUnlocked
                              ? 'bg-amber-200/80 text-amber-950'
                              : 'bg-amber-100 text-amber-900 border border-amber-300/70'
                          }`}
                        >
                          +{ach.rewardCoins} 🪙
                        </span>
                      )}
                      <span className="font-semibold text-[#5C5044]">
                        +{ach.rewardHappiness} Felicidade
                      </span>
                    </div>
                    {unlockedAt ? (
                      <span className="shrink-0">{formatDateTime(unlockedAt)}</span>
                    ) : (
                      <span className="shrink-0">Recompensa ao concluir</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
