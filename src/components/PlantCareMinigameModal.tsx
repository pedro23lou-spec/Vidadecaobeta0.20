import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Droplets, Leaf, Sparkles, X } from 'lucide-react';
import { soundFx } from '../world/soundFx';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface PlantCareMinigameModalProps {
  isOpen: boolean;
  petName: string;
  targetLabel: string;
  onClose: () => void;
  onCompleteCare: () => void;
}

interface PlantIssue {
  id: number;
  xPct: number;
  yPct: number;
  emoji: string;
  label: string;
  cleared: boolean;
}

const ISSUE_PRESETS: Array<Omit<PlantIssue, 'cleared'>> = [
  { id: 1, xPct: 28, yPct: 36, emoji: '🐛', label: 'Pulgão' },
  { id: 2, xPct: 68, yPct: 30, emoji: '🍂', label: 'Folha seca' },
  { id: 3, xPct: 50, yPct: 56, emoji: '🐛', label: 'Lagarta' },
];

export const PlantCareMinigameModal: React.FC<PlantCareMinigameModalProps> = ({
  isOpen,
  petName,
  targetLabel,
  onClose,
  onCompleteCare,
}) => {
  const [issues, setIssues] = useState<PlantIssue[]>(() =>
    ISSUE_PRESETS.map((p) => ({ ...p, cleared: false }))
  );
  const [gaugePos, setGaugePos] = useState(18);
  const [waterPerfect, setWaterPerfect] = useState(false);
  const [waterMissMsg, setWaterMissMsg] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);

  const gaugeRef = useRef(18);
  const dirRef = useRef(1);

  useEffect(() => {
    if (!isOpen) return;
    setIssues(ISSUE_PRESETS.map((p) => ({ ...p, cleared: false })));
    gaugeRef.current = 18;
    dirRef.current = 1;
    setGaugePos(18);
    setWaterPerfect(false);
    setWaterMissMsg(null);
    setCompleted(false);
  }, [isOpen, targetLabel]);

  const allIssuesCleared = issues.every((i) => i.cleared);

  useEffect(() => {
    if (!isOpen || !allIssuesCleared || waterPerfect || completed) return;
    let rafId = 0;
    let lastTs = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      let next = gaugeRef.current + dirRef.current * 86 * dt;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      gaugeRef.current = next;
      setGaugePos(next);
      rafId = window.requestAnimationFrame(step);
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [allIssuesCleared, completed, isOpen, waterPerfect]);

  useEffect(() => {
    if (!isOpen || !allIssuesCleared || !waterPerfect || completed) return;
    setCompleted(true);
    soundFx.playWishComplete();
    const timer = window.setTimeout(() => {
      onCompleteCare();
    }, 680);
    return () => window.clearTimeout(timer);
  }, [allIssuesCleared, completed, isOpen, onCompleteCare, waterPerfect]);

  const { guard } = useMenuOpenGuard(isOpen, 750, targetLabel);
  const { guard: guardWater } = useMenuOpenGuard(isOpen && allIssuesCleared, 750, targetLabel);

  if (!isOpen) return null;

  const clearedCount = issues.filter((i) => i.cleared).length;

  const handleClearIssue = (id: number) => {
    if (completed) return;
    soundFx.unlock();
    soundFx.playCleanScrub();
    setIssues((prev) => prev.map((item) => (item.id === id ? { ...item, cleared: true } : item)));
  };

  const handleMeasureWater = () => {
    if (!allIssuesCleared || waterPerfect || completed) return;
    soundFx.unlock();
    const val = gaugeRef.current;
    if (val >= 42 && val <= 74) {
      soundFx.playWater();
      setWaterMissMsg(null);
      setWaterPerfect(true);
    } else {
      soundFx.playCookMiss();
      setWaterMissMsg(
        val < 42 ? 'Pouca água ainda! Mire na faixa verde.' : 'Água demais! Mire na faixa verde.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/68 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cuidado Especial da Planta"
      onClick={(e) => {
        if (e.target === e.currentTarget && !completed) guard(onClose)();
      }}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
              🌿 Cuidado Especial · {targetLabel}
            </h2>
            <p className="text-xs text-[#6C6054]">
              {!allIssuesCleared
                ? `1/2 · Tire pragas e folhas secas (${clearedCount}/${issues.length})`
                : waterPerfect
                  ? 'Planta revigorada!'
                  : '2/2 · Acerte o ponto ideal de água para +XP de Jardinagem'}
            </p>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar cuidado da planta"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Interactive plant canopy */}
          <div className="relative h-52 rounded-2xl bg-gradient-to-b from-emerald-50 to-lime-100/70 border border-emerald-200 overflow-hidden select-none">
            <div className="absolute inset-x-0 bottom-0 h-14 bg-amber-900/20 border-t border-amber-900/20" />
            <div className="absolute left-1/2 bottom-10 -translate-x-1/2 flex flex-col items-center pointer-events-none">
              <div className="text-6xl leading-none drop-shadow-sm">🪴</div>
            </div>

            {issues.map((issue) =>
              issue.cleared ? (
                <div
                  key={issue.id}
                  style={{ left: `${issue.xPct}%`, top: `${issue.yPct}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none text-emerald-700 animate-bounce"
                >
                  <Sparkles className="w-5 h-5" />
                </div>
              ) : (
                <button
                  key={issue.id}
                  type="button"
                  onClick={guard(() => handleClearIssue(issue.id))}
                  style={{ left: `${issue.xPct}%`, top: `${issue.yPct}%` }}
                  aria-label={`Remover ${issue.label}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-2xl bg-white/95 border-2 border-amber-400 shadow-md hover:scale-110 active:scale-95 transition-transform flex flex-col items-center justify-center cursor-pointer"
                >
                  <span className="text-xl leading-none">{issue.emoji}</span>
                  <span className="text-[9px] font-bold text-amber-900 leading-none mt-0.5">
                    Tirar
                  </span>
                </button>
              )
            )}

            {completed && (
              <div className="absolute inset-0 bg-emerald-600/20 backdrop-blur-[1px] flex items-center justify-center">
                <div className="bg-white/95 border border-emerald-300 rounded-2xl px-4 py-2.5 shadow-lg flex items-center gap-2 text-emerald-800 text-xs font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{petName} cuidou da planta com perfeição! (+XP Extra)</span>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Hydration Sweet Spot */}
          <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-[#2B2520]">
              <span className="inline-flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-sky-600" />
                Medidor de Umidade Ideal
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700">
                <Leaf className="w-3.5 h-3.5" />
                {allIssuesCleared ? (waterPerfect ? 'Ponto Perfeito!' : 'Alvo: faixa verde') : 'Limpe as pragas primeiro'}
              </span>
            </div>

            <div className="relative h-5 rounded-full bg-[#EFE8DC] border border-[#DFD5C5] overflow-hidden">
              {/* Green sweet spot 42%..74% */}
              <div
                className="absolute inset-y-0 bg-emerald-400/55 border-x-2 border-emerald-600"
                style={{ left: '42%', width: '32%' }}
              />
              {/* Moving needle */}
              <div
                className="absolute top-0 bottom-0 w-2 -ml-1 rounded-full bg-[#2B2520] shadow-sm transition-none"
                style={{ left: `${gaugePos}%` }}
              />
            </div>

            {waterMissMsg && (
              <p className="text-xs font-semibold text-rose-700">{waterMissMsg}</p>
            )}

            <button
              type="button"
              disabled={!allIssuesCleared || waterPerfect || completed}
              onClick={guardWater(handleMeasureWater)}
              className="w-full min-h-[42px] py-2.5 px-4 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
            >
              {waterPerfect
                ? '✅ Hidratação Perfeita!'
                : allIssuesCleared
                  ? '💧 Parar Regador no Ponto Ideal!'
                  : `Remova os ${issues.length - clearedCount} itens na planta acima`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
