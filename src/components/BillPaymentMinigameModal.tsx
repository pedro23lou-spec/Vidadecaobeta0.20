import React, { useEffect, useState } from 'react';
import { CheckCircle2, Coins, Receipt, Stamp, X } from 'lucide-react';
import type { HouseBill } from '../types/game';
import { soundFx } from '../world/soundFx';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface BillPaymentMinigameModalProps {
  isOpen: boolean;
  bill: HouseBill | null;
  petName: string;
  coins: number;
  onClose: () => void;
  onCompletePayment: () => void;
}

const AUDIT_CHECKS = [
  { id: 'energy', emoji: '⚡', label: 'Leitura do relógio de Luz conferida' },
  { id: 'water', emoji: '💧', label: 'Hidrômetro de Água sem vazamentos' },
  { id: 'house', emoji: '🏡', label: 'Taxa de manutenção residencial OK' },
];

export const BillPaymentMinigameModal: React.FC<BillPaymentMinigameModalProps> = ({
  isOpen,
  bill,
  petName,
  coins,
  onClose,
  onCompletePayment,
}) => {
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [stamped, setStamped] = useState(false);

  useEffect(() => {
    if (!isOpen || !bill) return;
    setCheckedIds([]);
    setStamped(false);
  }, [isOpen, bill?.id]);

  const { guard } = useMenuOpenGuard(isOpen && Boolean(bill), 750, bill?.id ?? null);

  if (!isOpen || !bill) return null;

  const allChecked = checkedIds.length === AUDIT_CHECKS.length;
  const canAfford = coins >= bill.amount;

  const handleToggleCheck = (id: string) => {
    if (stamped) return;
    soundFx.unlock();
    soundFx.playPlace();
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((k) => k !== id) : [...prev, id]));
  };

  const handleStampPay = () => {
    if (!allChecked || !canAfford || stamped) return;
    soundFx.unlock();
    soundFx.playWishComplete();
    setStamped(true);
    window.setTimeout(() => {
      onCompletePayment();
    }, 620);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/72 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Conferência e Pagamento da Conta"
      onClick={(e) => {
        if (e.target === e.currentTarget && !stamped) guard(onClose)();
      }}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Receipt className="w-5 h-5 text-amber-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                Conferir &amp; Quitar Fatura
              </h2>
              <p className="text-xs text-[#6C6054] truncate">
                Confira os 3 itens e carimbe PAGO para ganhar bônus de organização
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar conferência da conta"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          <div className="bg-white border border-amber-300 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                Fatura Residencial (Ciclo 48h)
              </p>
              <p className="text-xs text-[#6C6054] mt-0.5 truncate">{bill.breakdown}</p>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 text-sm font-bold tabular-nums shrink-0">
              <Coins className="w-4 h-4" />
              {bill.amount}
            </span>
          </div>

          <div className="space-y-2">
            {AUDIT_CHECKS.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={stamped}
                  onClick={guard(() => handleToggleCheck(item.id))}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    checked
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : 'bg-white border-[#E5DDD0] hover:border-amber-300 text-[#2B2520]'
                  }`}
                >
                  <span className="text-xs font-semibold flex items-center gap-2">
                    <span>{item.emoji}</span>
                    <span>{item.label}</span>
                  </span>
                  <span
                    className={`w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-[#FAF7F2] border-[#CFC4B2] text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl bg-amber-50/75 border border-amber-200 px-3.5 py-2.5 text-[11px] text-amber-950">
            ✨ Ao carimbar a fatura, {petName} ganha <strong>+8% Diversão</strong>,{' '}
            <strong>+5 Felicidade</strong> e ponto de Organização!
          </div>

          {stamped ? (
            <div className="w-full py-3 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm">
              <CheckCircle2 className="w-4 h-4" />
              <span>CARIMBADO: CONTA PAGA! ✅</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={!allChecked || !canAfford}
              onClick={guard(handleStampPay)}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Stamp className="w-4 h-4" />
              <span>
                {!canAfford
                  ? `Moedas insuficientes (${coins}/${bill.amount})`
                  : allChecked
                    ? `Carimbar PAGO (-${bill.amount}🪙)`
                    : `Confira os ${AUDIT_CHECKS.length - checkedIds.length} itens acima`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
