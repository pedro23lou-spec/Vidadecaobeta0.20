import React from 'react';
import { Bath, Droplets, Sparkles, Toilet, Wrench, X } from 'lucide-react';
import type { PlacedFurniture } from '../types/game';
import { FURNITURE_CATALOG, isToiletFurniture } from '../world/mapData';
import { getBathVariationStats, type BathMode } from '../services/lifeSystems';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface BathroomFixtureModalProps {
  isOpen: boolean;
  furniture: PlacedFurniture | null;
  petName: string;
  utilitiesCut?: boolean;
  onClose: () => void;
  onChooseBath: (furnitureId: string, bathMode: BathMode) => void;
  onChooseClean: (furnitureId: string) => void;
}

export const BathroomFixtureModal: React.FC<BathroomFixtureModalProps> = ({
  isOpen,
  furniture,
  petName,
  utilitiesCut = false,
  onClose,
  onChooseBath,
  onChooseClean,
}) => {
  const { guard } = useMenuOpenGuard(
    isOpen && Boolean(furniture),
    750,
    furniture ? `${furniture.id}:${furniture.isDirty ? 'dirty' : 'clean'}` : null
  );

  if (!isOpen || !furniture) return null;

  const info = FURNITURE_CATALOG[furniture.type];
  const isDirty = Boolean(furniture.isDirty);
  const isToilet = isToiletFurniture(furniture.type);
  const isShower =
    furniture.type === 'shower_basic' || furniture.type === 'shower_electric';

  const quickStats = isShower ? getBathVariationStats(furniture.type, 'quick') : null;
  const relaxStats = isShower ? getBathVariationStats(furniture.type, 'relax') : null;
  const tubStats = !isShower && !isToilet ? getBathVariationStats(furniture.type, 'tub') : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={info.name}
      onClick={(e) => {
        if (e.target === e.currentTarget) guard(onClose)();
      }}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-y-auto">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 text-white shadow-xs ${
                isDirty ? 'bg-amber-600' : 'bg-sky-600'
              }`}
            >
              {isDirty ? (
                <Wrench className="w-4.5 h-4.5" />
              ) : isToilet ? (
                <Toilet className="w-5 h-5" />
              ) : isShower ? (
                <Droplets className="w-5 h-5" />
              ) : (
                <Bath className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                {info.name}
              </h2>
              <p className="text-xs text-[#6C6054] truncate">
                {isDirty
                  ? 'Precisa de limpeza antes de usar'
                  : isShower
                    ? `Escolha o tipo de banho para ${petName}`
                    : `Banho completo e relaxante para ${petName}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Voltar"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          {isDirty ? (
            <>
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1.5">
                <p className="font-display font-bold text-sm text-amber-950">
                  🧽 Móvel sujo!
                </p>
                <p className="text-xs text-amber-900 leading-relaxed">
                  <strong>{info.name}</strong> acumulou sujeira com o uso e precisa de uma boa
                  esfregada para ficar limpinho novamente.
                </p>
              </div>

              <button
                type="button"
                onClick={guard(() => {
                  onClose();
                  onChooseClean(furniture.id);
                })}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-display font-bold text-sm shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
              >
                <span aria-hidden="true">🧽</span>
                <span>Limpar</span>
              </button>

              <button
                type="button"
                onClick={guard(onClose)}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#EFE8DC] hover:bg-[#E2D8C8] text-[#2B2520] font-semibold text-xs transition-colors cursor-pointer"
              >
                Voltar
              </button>
            </>
          ) : utilitiesCut ? (
            <>
              <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 text-xs text-rose-900 leading-relaxed">
                🔌 <strong>Luz/Água cortada!</strong> Pague a conta no Correio para liberar o uso
                deste aparelho.
              </div>
              <button
                type="button"
                onClick={guard(onClose)}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#EFE8DC] hover:bg-[#E2D8C8] text-[#2B2520] font-semibold text-xs transition-colors cursor-pointer"
              >
                Voltar
              </button>
            </>
          ) : isShower && quickStats && relaxStats ? (
            <>
              <button
                type="button"
                onClick={guard(() => {
                  onClose();
                  onChooseBath(furniture.id, 'quick');
                })}
                className="w-full text-left bg-white hover:bg-sky-50/70 border border-[#DFD5C5] hover:border-sky-400 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="space-y-0.5">
                  <p className="font-display font-bold text-sm text-[#2B2520]">
                    ⚡ Ducha rápida
                  </p>
                  <p className="text-xs text-[#6C6054]">
                    Banho prático e breve · +{quickStats.hygieneGain}% Higiene
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold shrink-0">
                  Ir
                </span>
              </button>

              <button
                type="button"
                onClick={guard(() => {
                  onClose();
                  onChooseBath(furniture.id, 'relax');
                })}
                className="w-full text-left bg-white hover:bg-teal-50/70 border-2 border-teal-500/45 hover:border-teal-600 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="space-y-0.5">
                  <p className="font-display font-bold text-sm text-[#2B2520] inline-flex items-center gap-1.5">
                    <span>✨ Banho relaxante</span>
                  </p>
                  <p className="text-xs text-[#6C6054]">
                    +{relaxStats.hygieneGain}% Higiene · +{relaxStats.funGain}% Diversão · +
                    {relaxStats.happinessGain} Felicidade
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-teal-600 text-white text-xs font-bold shrink-0">
                  Ir
                </span>
              </button>

              <button
                type="button"
                onClick={guard(onClose)}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#EFE8DC] hover:bg-[#E2D8C8] text-[#2B2520] font-semibold text-xs transition-colors cursor-pointer"
              >
                Voltar
              </button>
            </>
          ) : tubStats ? (
            <>
              <button
                type="button"
                onClick={guard(() => {
                  onClose();
                  onChooseBath(furniture.id, 'tub');
                })}
                className="w-full text-left bg-white hover:bg-sky-50/70 border-2 border-sky-500/45 hover:border-sky-600 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
              >
                <div className="space-y-1">
                  <p className="font-display font-bold text-sm text-[#2B2520] inline-flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{tubStats.label}</span>
                  </p>
                  <p className="text-xs text-[#6C6054] leading-relaxed">
                    100% Higiene · +{tubStats.funGain}% Diversão · +{tubStats.happinessGain}{' '}
                    Felicidade · +{tubStats.energyGain}% Energia · +{tubStats.affinityGain}{' '}
                    Afinidade
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-sky-600 text-white text-xs font-bold shrink-0">
                  Tomar Banho
                </span>
              </button>

              <button
                type="button"
                onClick={guard(onClose)}
                className="w-full py-2.5 px-4 rounded-2xl bg-[#EFE8DC] hover:bg-[#E2D8C8] text-[#2B2520] font-semibold text-xs transition-colors cursor-pointer"
              >
                Voltar
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={guard(onClose)}
              className="w-full py-2.5 px-4 rounded-2xl bg-[#EFE8DC] hover:bg-[#E2D8C8] text-[#2B2520] font-semibold text-xs transition-colors cursor-pointer"
            >
              Voltar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
