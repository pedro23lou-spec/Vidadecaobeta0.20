import React, { useEffect } from 'react';
import { Brush, Palette, Sparkles, X } from 'lucide-react';
import { SOCIAL_BATTERY_MAX, formatBatteryTimer } from '../services/socialBattery';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface EaselModalProps {
  isOpen: boolean;
  petName: string;
  isWorking: boolean;
  socialBattery: number;
  socialBatteryNextRechargeMs: number;
  onClose: () => void;
  onChooseCollabPaint: () => void;
  onChooseSoloPaint: () => void;
}

export const EaselModal: React.FC<EaselModalProps> = ({
  isOpen,
  petName,
  isWorking,
  socialBattery,
  socialBatteryNextRechargeMs,
  onClose,
  onChooseCollabPaint,
  onChooseSoloPaint,
}) => {
  const { guard } = useMenuOpenGuard(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const hasBattery = socialBattery >= 1;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cavalete de Pintura"
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onClose();
      })}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-y-auto flex flex-col">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="font-display font-bold text-lg text-[#2B2520] flex items-center gap-2">
              <Palette className="w-5 h-5 text-amber-700" />
              <span>Cavalete de Pintura</span>
            </h2>
            <p className="text-xs text-[#6C6054]">
              Escolha como {petName} vai criar a próxima obra de arte
            </p>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar cavalete"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          {isWorking && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs font-semibold text-amber-950">
              💼 {petName} está no trabalho agora. Aguarde voltar para usar o cavalete!
            </div>
          )}

          {/* Option 1: Collaborative Drawing (1 ⚡) */}
          <div className="bg-white border border-amber-200 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm text-[#2B2520]">
                    🎨 Desenhar Juntos (1 ⚡)
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold tabular-nums ${
                      hasBattery
                        ? 'bg-[#FAF7F2] border-[#DFD5C5] text-[#2B2520]'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    ⚡ {socialBattery}/{SOCIAL_BATTERY_MAX}
                  </span>
                </div>
                <p className="text-xs text-[#6C6054] mt-1 leading-relaxed">
                  Você faz um esboço e {petName} completa a obra com +4 Afinidade e +12 XP Criatividade. Verificamos antes se {petName} aceita o convite (Livre-Arbítrio 50%).
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#F0E9DE] gap-2">
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  !hasBattery ? 'text-rose-700' : 'text-[#6C6054]'
                }`}
              >
                {!hasBattery
                  ? `Sem ⚡ · +1 em ${formatBatteryTimer(socialBatteryNextRechargeMs)}`
                  : 'Requer 1 ⚡ de Energia Social'}
              </span>
              <button
                type="button"
                disabled={isWorking || !hasBattery}
                onClick={guard(onChooseCollabPaint)}
                className="px-4 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                🎨 Desenhar Juntos (1 ⚡)
              </button>
            </div>
          </div>

          {/* Option 2: Encourage Solo Procedural Painting (Free) */}
          <div className="bg-white border border-emerald-200 rounded-2xl p-4 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <Brush className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-display font-bold text-sm text-[#2B2520]">
                  🖌️ Incentivar a Pintar Sozinho (Sem custo ⚡)
                </h3>
                <p className="text-xs text-[#6C6054] mt-1 leading-relaxed">
                  {petName} vai até o cavalete e pinta uma tela procedural localmente, ganhando +15 XP de Criatividade. Quando estiver acordado, disposto e com energia, também pode decidir pintar sozinho a cada 10 min sem gastar API!
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[#F0E9DE] gap-2">
              <span className="text-[11px] font-semibold text-emerald-800">
                Gratuito · 0 ⚡ · Autonomia 10 min (sem API)
              </span>
              <button
                type="button"
                disabled={isWorking}
                onClick={guard(onChooseSoloPaint)}
                className="px-4 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                🖌️ Incentivar a Pintar Sozinho
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
