import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { soundFx } from '../world/soundFx';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface DishwashingMinigameModalProps {
  isOpen: boolean;
  petName: string;
  dirtyCount: number;
  onClose: () => void;
  onDishesCleared?: () => void;
  onCompleteDishwashing: () => void;
}

const PLATE_ITEMS = [
  { id: 1, label: 'Prato do Almoço' },
  { id: 2, label: 'Tigela de Sopa' },
  { id: 3, label: 'Caneca de Café' },
  { id: 4, label: 'Prato Fundo' },
  { id: 5, label: 'Panela Pequena' },
];

export const DishwashingMinigameModal: React.FC<DishwashingMinigameModalProps> = ({
  isOpen,
  petName,
  dirtyCount,
  onClose,
  onDishesCleared,
  onCompleteDishwashing,
}) => {
  // 0 = dirty, 1 = soapy foam, 2 = sparkling clean
  const [plateStage, setPlateStage] = useState<number[]>(() => PLATE_ITEMS.map(() => 0));
  const [completed, setCompleted] = useState(false);
  const completionHandledRef = useRef(false);

  useEffect(() => {
    if (!isOpen) return;
    setPlateStage(PLATE_ITEMS.map(() => 0));
    setCompleted(false);
    completionHandledRef.current = false;
  }, [isOpen]);

  const cleanCount = plateStage.filter((s) => s >= 2).length;
  const allClean = cleanCount === PLATE_ITEMS.length;

  useEffect(() => {
    if (!isOpen || !allClean || completed) return;
    setCompleted(true);
    onDishesCleared?.();
    soundFx.playWishComplete();
    const timer = window.setTimeout(() => {
      if (completionHandledRef.current) return;
      completionHandledRef.current = true;
      onCompleteDishwashing();
    }, 500);
    return () => window.clearTimeout(timer);
  }, [allClean, completed, isOpen, onCompleteDishwashing, onDishesCleared]);

  const { guard } = useMenuOpenGuard(isOpen, 750);

  if (!isOpen) return null;

  const handleCloseAction = () => {
    if (completed) {
      if (!completionHandledRef.current) {
        completionHandledRef.current = true;
        onCompleteDishwashing();
      }
    } else {
      onClose();
    }
  };

  const handleScrubPlate = (idx: number) => {
    if (completed) return;
    soundFx.unlock();
    setPlateStage((prev) => {
      if (prev[idx] >= 2) return prev;
      const next = [...prev];
      next[idx] = prev[idx] + 1;
      if (next[idx] === 1) {
        soundFx.playCleanScrub();
      } else {
        soundFx.playWater();
      }
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/68 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Minigame de Lavar Louça"
      onClick={(e) => {
        if (e.target === e.currentTarget) guard(handleCloseAction)();
      }}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
              🍽️ Hora da Pia · Lavar a Louça
            </h2>
            <p className="text-xs text-[#6C6054]">
              Toque 2x em cada item (ensaboar → enxaguar) · {cleanCount}/{PLATE_ITEMS.length} limpos
              {dirtyCount > 0 ? ` (${dirtyCount} na pia)` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={guard(handleCloseAction)}
            aria-label="Fechar lavagem de louça"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {PLATE_ITEMS.map((item, idx) => {
              const st = plateStage[idx] ?? 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={st >= 2 || completed}
                  onClick={guard(() => handleScrubPlate(idx))}
                  className={`min-h-[84px] rounded-2xl border p-3 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer select-none ${
                    st === 0
                      ? 'bg-amber-50 border-amber-300 hover:border-amber-500 active:scale-95'
                      : st === 1
                        ? 'bg-sky-50 border-sky-400 hover:border-sky-600 active:scale-95'
                        : 'bg-emerald-50 border-emerald-300 cursor-default'
                  }`}
                >
                  <span className="text-2xl leading-none">
                    {st === 0 ? '🍽️' : st === 1 ? '🫧' : '✨'}
                  </span>
                  <span className="text-[11px] font-bold text-[#2B2520] text-center leading-tight">
                    {item.label}
                  </span>
                  <span
                    className={`text-[10px] font-semibold ${
                      st === 0
                        ? 'text-amber-800'
                        : st === 1
                          ? 'text-sky-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {st === 0 ? 'Ensaboar' : st === 1 ? 'Enxaguar' : 'Brilhando!'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="h-2.5 w-full rounded-full bg-[#EFE8DC] overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-200"
              style={{ width: `${Math.max(4, Math.round((cleanCount / PLATE_ITEMS.length) * 100))}%` }}
            />
          </div>

          {completed ? (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Pia brilhando! {petName} ganhou bônus de capricho!</span>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#F5EFE6] px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-[#5C5044]">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Dica: limpar no capricho garante +4% Diversão extra ao concluir.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
