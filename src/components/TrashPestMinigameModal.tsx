import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { soundFx } from '../world/soundFx';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

export type TrashPestKind = 'cockroaches' | 'rats';

interface TrashPestMinigameModalProps {
  isOpen: boolean;
  pestKind: TrashPestKind;
  petName: string;
  onClose: () => void;
  onCompleteSuccess: (pestKind: TrashPestKind) => void;
}

interface PestEntity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  scared: boolean;
  scale: number;
  wigglePhase: number;
}

const TOTAL_PESTS = 8;
const ROUND_SECONDS = 18;

function createPests(): PestEntity[] {
  return Array.from({ length: TOTAL_PESTS }, (_, idx) => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 72 + Math.random() * 58;
    return {
      id: idx + 1,
      x: 16 + Math.random() * 68,
      y: 20 + Math.random() * 60,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      scared: false,
      scale: 0.92 + Math.random() * 0.24,
      wigglePhase: Math.random() * Math.PI * 2,
    };
  });
}

export const TrashPestMinigameModal: React.FC<TrashPestMinigameModalProps> = ({
  isOpen,
  pestKind,
  petName,
  onClose,
  onCompleteSuccess,
}) => {
  const [pests, setPests] = useState<PestEntity[]>(() => createPests());
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [status, setStatus] = useState<'playing' | 'won' | 'failed'>('playing');
  const [swooshes, setSwooshes] = useState<Array<{ id: number; x: number; y: number }>>([]);
  const completedRef = useRef(false);

  const { guard } = useMenuOpenGuard(isOpen, 650, pestKind);

  useEffect(() => {
    if (!isOpen) return;
    completedRef.current = false;
    setPests(createPests());
    setTimeLeft(ROUND_SECONDS);
    setStatus('playing');
    setSwooshes([]);
  }, [isOpen, pestKind]);

  useEffect(() => {
    if (!isOpen || status !== 'playing') return;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      setPests((prev) =>
        prev.map((p) => {
          if (p.scared) return p;
          let nx = p.x + p.vx * dt * 0.48;
          let ny = p.y + p.vy * dt * 0.48;
          let nvx = p.vx;
          let nvy = p.vy;

          if (nx < 8) {
            nx = 8;
            nvx = Math.abs(nvx);
          } else if (nx > 92) {
            nx = 92;
            nvx = -Math.abs(nvx);
          }
          if (ny < 14) {
            ny = 14;
            nvy = Math.abs(nvy);
          } else if (ny > 86) {
            ny = 86;
            nvy = -Math.abs(nvy);
          }

          if (Math.random() < 0.028) {
            const turn = (Math.random() - 0.5) * 1.1;
            const cos = Math.cos(turn);
            const sin = Math.sin(turn);
            const rx = nvx * cos - nvy * sin;
            const ry = nvx * sin + nvy * cos;
            nvx = rx;
            nvy = ry;
          }

          return {
            ...p,
            x: nx,
            y: ny,
            vx: nvx,
            vy: nvy,
            wigglePhase: p.wigglePhase + dt * 16,
          };
        })
      );

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, status]);

  useEffect(() => {
    if (!isOpen || status !== 'playing') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setStatus('failed');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, status]);

  if (!isOpen) return null;

  const clearedCount = pests.filter((p) => p.scared).length;
  const isRats = pestKind === 'rats';
  const pestEmoji = isRats ? '🐀' : '🪳';
  const pestTitle = isRats ? 'Ratos na Lixeira Externa!' : 'Baratas na Lixeira Externa!';
  const pestSubtitle = isRats
    ? 'Eita! Os ratinhos apareceram na calçada. Toque neles rápido para espantar antes de fechar o saco!'
    : 'Credo! Saíram baratas perto da lixeira da frente. Espante todas antes de concluir o descarte!';

  const handleShooPest = (pestId: number, x: number, y: number) => {
    if (status !== 'playing') return;
    soundFx.playPlace();
    const swooshId = Date.now() + Math.random();
    setSwooshes((prev) => [...prev.slice(-6), { id: swooshId, x, y }]);
    window.setTimeout(() => {
      setSwooshes((prev) => prev.filter((s) => s.id !== swooshId));
    }, 450);

    setPests((prev) => {
      const next = prev.map((p) => (p.id === pestId ? { ...p, scared: true } : p));
      const allDone = next.every((p) => p.scared);
      if (allDone && !completedRef.current) {
        completedRef.current = true;
        setStatus('won');
        soundFx.playCheer();
        window.setTimeout(() => {
          onCompleteSuccess(pestKind);
        }, 700);
      }
      return next;
    });
  };

  const handleRetry = () => {
    completedRef.current = false;
    setPests(createPests());
    setTimeLeft(ROUND_SECONDS);
    setStatus('playing');
    setSwooshes([]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={pestTitle}
      onClick={guard((e) => {
        if (e.target === e.currentTarget && status !== 'won') onClose();
      })}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center text-xl shrink-0">
              {pestEmoji}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base text-[#2B2520] truncate">
                {pestTitle}
              </h2>
              <p className="text-[11px] text-[#6C6054] truncate">
                Ajude {petName} a espantar as pragas da lixeira!
              </p>
            </div>
          </div>
          {status !== 'won' && (
            <button
              type="button"
              onClick={guard(onClose)}
              aria-label="Fechar"
              className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          <p className="text-xs text-[#4C4239] leading-snug">{pestSubtitle}</p>

          <div className="flex items-center justify-between gap-2 text-xs font-bold tabular-nums">
            <span className="px-3 py-1 rounded-xl bg-emerald-100 text-emerald-900">
              🧹 Espantados: {clearedCount}/{TOTAL_PESTS}
            </span>
            <span
              className={`px-3 py-1 rounded-xl ${
                timeLeft <= 5
                  ? 'bg-rose-100 text-rose-800 animate-pulse'
                  : 'bg-[#EFE8DC] text-[#2B2520]'
              }`}
            >
              ⏱️ {timeLeft}s
            </span>
          </div>

          <div className="relative h-64 rounded-2xl border-2 border-[#D4C7B2] bg-gradient-to-b from-[#DDE5D0] via-[#E8DEC8] to-[#D8CDB8] overflow-hidden select-none shadow-inner">
            {/* Sidewalk paving lines */}
            <div
              className="absolute inset-0 opacity-30 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(90,75,55,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(90,75,55,0.18) 1px, transparent 1px)',
                backgroundSize: '42px 42px',
              }}
            />

            {/* Outdoor trash bin graphic corner */}
            <div className="absolute top-2.5 right-3 pointer-events-none flex items-center gap-1 px-2 py-1 rounded-xl bg-[#2B2520]/80 text-[#FAF7F2] text-[10px] font-bold">
              <span>🗑️</span>
              <span>Lixeira da Frente</span>
            </div>

            {pests.map((pest) => {
              if (pest.scared) return null;
              const angleDeg = Math.atan2(pest.vy, pest.vx) * (180 / Math.PI) + 90;
              const wiggle = Math.sin(pest.wigglePhase) * 9;
              return (
                <button
                  key={pest.id}
                  type="button"
                  onPointerDown={() => handleShooPest(pest.id, pest.x, pest.y)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={isRats ? 'Espantar rato' : 'Espantar barata'}
                  style={{
                    left: `${pest.x}%`,
                    top: `${pest.y}%`,
                    transform: `translate(-50%, -50%) scale(${pest.scale}) rotate(${angleDeg + wiggle}deg)`,
                  }}
                  className="absolute w-12 h-12 rounded-full flex items-center justify-center text-2xl sm:text-[28px] cursor-pointer active:scale-90 hover:scale-110 transition-transform drop-shadow-md touch-none"
                >
                  {pestEmoji}
                </button>
              );
            })}

            {swooshes.map((sw) => (
              <div
                key={sw.id}
                style={{ left: `${sw.x}%`, top: `${sw.y}%` }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 text-amber-500 animate-ping"
              >
                <Sparkles className="w-6 h-6" />
              </div>
            ))}

            {status === 'won' && (
              <div className="absolute inset-0 bg-emerald-950/75 flex flex-col items-center justify-center text-white p-4 text-center space-y-1">
                <span className="text-3xl">✨🧹</span>
                <p className="font-display font-bold text-base">Tudo Limpinho!</p>
                <p className="text-xs text-emerald-100">
                  Lixo descartado e calçada protegida!
                </p>
              </div>
            )}

            {status === 'failed' && (
              <div className="absolute inset-0 bg-[#1B1612]/80 flex flex-col items-center justify-center text-white p-4 text-center space-y-3">
                <span className="text-3xl">{pestEmoji}</span>
                <div>
                  <p className="font-display font-bold text-base">Quase lá!</p>
                  <p className="text-xs text-stone-200">
                    Ainda restaram {TOTAL_PESTS - clearedCount} pragas perto da lixeira.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-[#2B2520] font-bold text-xs cursor-pointer"
                >
                  🧹 Tentar Novamente
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
