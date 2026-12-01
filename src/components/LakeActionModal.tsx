import React from 'react';
import { Fish, Sparkles, Waves, X } from 'lucide-react';
import { getFishProbabilitiesForLevel, getRarityBadgeStyle } from '../services/skillsAndCrafting';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface LakeActionModalProps {
  isOpen: boolean;
  petName: string;
  energy: number;
  pescaLevel: number;
  hasFishingKit: boolean;
  hasProRod: boolean;
  lakeCooldownMs: number;
  onClose: () => void;
  onChooseSwim: () => void;
  onChooseFish: () => void;
}

function formatTimer(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export const LakeActionModal: React.FC<LakeActionModalProps> = ({
  isOpen,
  petName,
  energy,
  pescaLevel,
  hasFishingKit,
  hasProRod,
  lakeCooldownMs,
  onClose,
  onChooseSwim,
  onChooseFish,
}) => {
  const { guard } = useMenuOpenGuard(isOpen);

  if (!isOpen) return null;

  const swimCoolingDown = lakeCooldownMs > 0;
  const lowEnergyForFishing = energy < 20;
  const odds = getFishProbabilitiesForLevel(pescaLevel);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Lago do Quintal"
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onClose();
      })}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
              Lago do Quintal
            </h2>
            <p className="text-xs text-[#6C6054]">
              Escolha uma atividade para {petName} fazer no lago (Livre-Arbítrio 50%)
            </p>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar lago"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {/* Option 1: Swim */}
          <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <Waves className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm text-[#2B2520]">
                    🏊 Nadar no Lago
                  </h3>
                  <p className="text-xs text-[#6C6054] mt-0.5 leading-relaxed">
                    Refresca e diverte: +18% Diversão, +10% Saúde, +15 Felicidade e +2 Afinidade.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[#F0E9DE]">
              <span className="text-[11px] font-semibold text-[#6C6054] tabular-nums">
                {swimCoolingDown
                  ? `Em descanso · ${formatTimer(lakeCooldownMs)}`
                  : 'Disponível agora'}
              </span>
              <button
                type="button"
                disabled={swimCoolingDown}
                onClick={guard(onChooseSwim)}
                className="px-4 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {swimCoolingDown ? `Aguarde ${formatTimer(lakeCooldownMs)}` : 'Nadar Agora'}
              </button>
            </div>
          </div>

          {/* Option 2: Fish */}
          <div className="bg-white border border-sky-200 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Fish className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="font-display font-bold text-sm text-[#2B2520]">
                    🎣 Pescar no Lago
                  </h3>
                  <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[10px] font-bold tabular-nums">
                    Pesca Nv. {pescaLevel}
                  </span>
                  {hasProRod && (
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold">
                      <Sparkles className="w-2.5 h-2.5" />
                      Vara Pro
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#6C6054] mt-0.5 leading-relaxed">
                  Consome <strong>15% Energia</strong>. Guarde 2 porções na Geladeira ou venda por moedas!
                </p>

                {/* Live Fish Probability Table */}
                <div className="mt-2.5 grid grid-cols-5 gap-1">
                  {odds.map(({ fish, chancePct }) => (
                    <div
                      key={fish.id}
                      className="rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] px-1.5 py-1 text-center"
                      title={`${fish.name}: Venda ${fish.sellPrice} moedas`}
                    >
                      <span
                        className={`inline-block px-1 py-0.5 rounded text-[9px] font-bold border ${getRarityBadgeStyle(
                          fish.rarity
                        )}`}
                      >
                        {fish.rarityLabel}
                      </span>
                      <p className="text-[11px] font-bold text-[#2B2520] tabular-nums mt-0.5">
                        {chancePct}%
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#F0E9DE] gap-2 flex-wrap">
              {!hasFishingKit ? (
                <span className="text-[11px] font-semibold text-amber-800">
                  🔒 Compre o Kit de Pesca (Vara e Iscas — 95🪙) na Loja de Móveis &amp; Ferramentas (Cidade) para pescar!
                </span>
              ) : (
                <>
                  <span
                    className={`text-[11px] font-semibold tabular-nums ${
                      lowEnergyForFishing ? 'text-rose-700' : 'text-[#6C6054]'
                    }`}
                  >
                    {lowEnergyForFishing
                      ? `Energia baixa (${Math.round(energy)}% · mín. 20%)`
                      : `Energia atual: ${Math.round(energy)}% (-15%)`}
                  </span>
                  <button
                    type="button"
                    disabled={lowEnergyForFishing}
                    onClick={guard(onChooseFish)}
                    className="px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    {lowEnergyForFishing ? 'Sem Energia' : 'Pescar (-15% ⚡)'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
