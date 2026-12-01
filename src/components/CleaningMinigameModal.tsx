import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import type { MessSpot, PlacedFurniture } from '../types/game';
import { FURNITURE_CATALOG } from '../world/mapData';
import { soundFx } from '../world/soundFx';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface CleaningMinigameModalProps {
  isOpen: boolean;
  mess: MessSpot | null;
  dirtyFurniture?: PlacedFurniture | null;
  petName: string;
  onClose: () => void;
  onSpotCleaned?: (messId: string) => void;
  onCompleteCleaning: (messId: string) => void;
  onCompleteFurnitureCleaning?: (furnitureId: string) => void;
}

const GRID_POINTS = [
  { x: 26, y: 34 },
  { x: 52, y: 28 },
  { x: 74, y: 40 },
  { x: 34, y: 62 },
  { x: 56, y: 58 },
  { x: 72, y: 68 },
];

export const CleaningMinigameModal: React.FC<CleaningMinigameModalProps> = ({
  isOpen,
  mess,
  dirtyFurniture = null,
  petName,
  onClose,
  onSpotCleaned,
  onCompleteCleaning,
  onCompleteFurnitureCleaning,
}) => {
  const [cleanedMask, setCleanedMask] = useState<boolean[]>(() =>
    GRID_POINTS.map(() => false)
  );
  const [spongePos, setSpongePos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [completed, setCompleted] = useState(false);
  const isPointerDownRef = useRef(false);
  const lastSoundAtRef = useRef(0);
  const padRef = useRef<HTMLDivElement>(null);

  const activeMode: 'mess' | 'furniture' | null = mess
    ? 'mess'
    : dirtyFurniture
      ? 'furniture'
      : null;
  const activeKey = mess ? `mess:${mess.id}` : dirtyFurniture ? `furn:${dirtyFurniture.id}` : null;

  useEffect(() => {
    if (isOpen && activeKey) {
      setCleanedMask(GRID_POINTS.map(() => false));
      setSpongePos({ x: 50, y: 50 });
      setCompleted(false);
      isPointerDownRef.current = false;
    }
  }, [isOpen, activeKey]);

  const cleanedCount = cleanedMask.filter(Boolean).length;
  const pct = Math.round((cleanedCount / GRID_POINTS.length) * 100);

  useEffect(() => {
    if (isOpen && activeMode && !completed && cleanedCount === GRID_POINTS.length) {
      setCompleted(true);
      if (activeMode === 'mess' && mess) {
        onSpotCleaned?.(mess.id);
      }
      soundFx.playWishComplete();
      const timer = window.setTimeout(() => {
        if (activeMode === 'mess' && mess) {
          onCompleteCleaning(mess.id);
        } else if (activeMode === 'furniture' && dirtyFurniture) {
          onCompleteFurnitureCleaning?.(dirtyFurniture.id);
        }
      }, 480);
      return () => window.clearTimeout(timer);
    }
  }, [
    activeMode,
    cleanedCount,
    completed,
    dirtyFurniture,
    isOpen,
    mess,
    onCompleteCleaning,
    onCompleteFurnitureCleaning,
    onSpotCleaned,
  ]);

  const { guard, isGuarded } = useMenuOpenGuard(
    isOpen && Boolean(activeMode),
    750,
    activeKey
  );

  if (!isOpen || !activeMode) return null;

  const furnitureName = dirtyFurniture
    ? FURNITURE_CATALOG[dirtyFurniture.type].name
    : '';

  const handleCloseAction = () => {
    if (completed) {
      if (activeMode === 'mess' && mess) {
        onCompleteCleaning(mess.id);
      } else if (activeMode === 'furniture' && dirtyFurniture) {
        onCompleteFurnitureCleaning?.(dirtyFurniture.id);
      }
    } else {
      onClose();
    }
  };

  const scrubAtClientPos = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el || completed) return;
    const rect = el.getBoundingClientRect();
    const xPct = Math.max(8, Math.min(92, ((clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(10, Math.min(90, ((clientY - rect.top) / rect.height) * 100));
    setSpongePos({ x: xPct, y: yPct });

    let newlyCleaned = false;
    setCleanedMask((prev) => {
      const next = [...prev];
      GRID_POINTS.forEach((pt, idx) => {
        if (!next[idx] && Math.hypot(xPct - pt.x, yPct - pt.y) <= 18) {
          next[idx] = true;
          newlyCleaned = true;
        }
      });
      return newlyCleaned ? next : prev;
    });

    const now = Date.now();
    if (newlyCleaned && now - lastSoundAtRef.current > 140) {
      lastSoundAtRef.current = now;
      soundFx.playCleanScrub();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/68 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={activeMode === 'furniture' ? `Limpar ${furnitureName}` : 'Limpar Sujeira'}
      onClick={(e) => {
        if (e.target === e.currentTarget) guard(handleCloseAction)();
      }}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
              {activeMode === 'furniture'
                ? `🧽 Limpar ${furnitureName}`
                : '🧽 Esfregar & Limpar Sujeira'}
            </h2>
            <p className="text-xs text-[#6C6054]">
              {activeMode === 'furniture'
                ? `Passe a esponja para remover as manchas (${cleanedCount}/${GRID_POINTS.length} áreas)`
                : `Passe a esponja pelas manchas no chão (${pct}%)`}
            </p>
          </div>
          <button
            type="button"
            onClick={guard(handleCloseAction)}
            aria-label="Fechar limpeza"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="h-2.5 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-all duration-150"
              style={{ width: `${Math.max(5, pct)}%` }}
            />
          </div>

          <div
            ref={padRef}
            onPointerDown={(e) => {
              if (isGuarded()) return;
              soundFx.unlock();
              isPointerDownRef.current = true;
              scrubAtClientPos(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (isPointerDownRef.current) {
                scrubAtClientPos(e.clientX, e.clientY);
              }
            }}
            onPointerUp={() => {
              isPointerDownRef.current = false;
            }}
            onPointerLeave={() => {
              isPointerDownRef.current = false;
            }}
            className={`relative h-56 w-full rounded-2xl border-2 overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing shadow-inner ${
              activeMode === 'furniture'
                ? 'border-sky-200 bg-sky-50'
                : 'border-[#D6CBB8] bg-[#E8D7BD]'
            }`}
          >
            {/* Floor planks or bathroom ceramic tiles texture */}
            <div
              className="absolute inset-0 opacity-25 pointer-events-none"
              style={{
                backgroundImage:
                  activeMode === 'furniture'
                    ? 'linear-gradient(to right, #94A3B8 1px, transparent 1px), linear-gradient(to bottom, #94A3B8 1px, transparent 1px)'
                    : 'repeating-linear-gradient(0deg, #9C6B43 0px, #9C6B43 1px, transparent 1px, transparent 28px)',
                backgroundSize: activeMode === 'furniture' ? '28px 28px' : undefined,
              }}
            />

            {GRID_POINTS.map((pt, idx) => {
              const clean = cleanedMask[idx];
              return (
                <div
                  key={idx}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 pointer-events-none ${
                    clean ? 'scale-50 opacity-0' : 'scale-100 opacity-95'
                  }`}
                  style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
                >
                  <div
                    className={`w-14 h-10 rounded-full blur-[1px] ${
                      activeMode === 'furniture'
                        ? 'bg-amber-800/55 border-2 border-amber-900/35'
                        : mess?.kind === 'crumbs'
                          ? 'bg-amber-900/55 border-2 border-amber-800/40'
                          : 'bg-stone-700/60 border-2 border-stone-800/35'
                    }`}
                  />
                </div>
              );
            })}

            {/* Sponge */}
            <div
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-75"
              style={{ left: `${spongePos.x}%`, top: `${spongePos.y}%` }}
            >
              <div className="w-12 h-8 rounded-xl bg-yellow-300 border-2 border-amber-600 shadow-lg flex items-center justify-center text-lg">
                🧽
              </div>
            </div>

            {completed && (
              <div className="absolute inset-0 bg-emerald-50/88 flex flex-col items-center justify-center gap-2 text-emerald-900">
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                <p className="font-display font-bold text-sm flex items-center gap-1">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  {activeMode === 'furniture'
                    ? `${furnitureName} limpinho!`
                    : 'Chão limpinho!'}
                </p>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#6C6054] text-center">
            {activeMode === 'furniture' ? (
              <>
                Arraste ou toque sobre todas as manchas para liberar o uso normal. Limpar reduz a
                Higiene de <strong>{petName}</strong> (-12%).
              </>
            ) : (
              <>
                Arraste ou toque sobre todas as manchas. Limpar reduz a Higiene de{' '}
                <strong>{petName}</strong> (-18%).
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
};

