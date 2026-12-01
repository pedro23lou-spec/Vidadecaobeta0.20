import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  Gift,
  Mail,
  MailOpen,
  Sparkles,
  Tag,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  FurnitureType,
  HouseBillState,
  IngredientId,
  MailboxLetter,
  MailboxState,
  SeedType,
} from '../types/game';
import {
  BILL_CYCLE_MS,
  FOOD_CATALOG,
  formatRemainingDuration,
  isBillDueSoon,
} from '../services/lifeSystems';
import { INGREDIENT_CATALOG } from '../services/skillsAndCrafting';
import { FURNITURE_CATALOG, SEED_CATALOG } from '../world/mapData';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface MailboxModalProps {
  isOpen: boolean;
  billState: HouseBillState;
  mailboxState: MailboxState;
  coins: number;
  onClose: () => void;
  onPayBill: () => void;
  onReadLetter: (letterId: string) => void;
  onClaimLetterReward: (letterId: string) => void;
  onClearReadLetters: () => void;
}

const CATEGORY_META: Record<
  MailboxLetter['category'],
  { label: string; badgeClass: string; Icon: React.FC<{ className?: string }> }
> = {
  neighborhood: {
    label: 'Bairro',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
    Icon: Mail,
  },
  invitation: {
    label: 'Convite',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    Icon: Sparkles,
  },
  gift: {
    label: 'Mimo',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    Icon: Gift,
  },
  coupon: {
    label: 'Cupom',
    badgeClass: 'bg-violet-100 text-violet-900 border-violet-200',
    Icon: Tag,
  },
};

function formatRewardLabels(reward?: MailboxLetter['reward']): string[] {
  if (!reward) return [];
  const tags: string[] = [];
  if (reward.foodId && (reward.foodQty ?? 1) > 0) {
    const food = FOOD_CATALOG[reward.foodId];
    tags.push(`+${reward.foodQty ?? 1}x ${food?.emoji ?? '🍽️'} ${food?.name ?? 'Lanche'}`);
  }
  if (reward.ingredientId && (reward.ingredientQty ?? 1) > 0) {
    const ing = INGREDIENT_CATALOG[reward.ingredientId as IngredientId];
    tags.push(`+${reward.ingredientQty ?? 1}x ${ing?.emoji ?? '🧺'} ${ing?.name ?? 'Ingrediente'}`);
  }
  if (reward.furnitureType && (reward.furnitureQty ?? 1) > 0) {
    const furn = FURNITURE_CATALOG[reward.furnitureType as FurnitureType];
    tags.push(`+${reward.furnitureQty ?? 1}x 🎁 ${furn?.shortName ?? furn?.name ?? 'Item'}`);
  }
  if (reward.seeds) {
    for (const [seedKey, qty] of Object.entries(reward.seeds) as Array<[SeedType, number]>) {
      if (qty > 0) {
        const seedInfo = SEED_CATALOG[seedKey];
        tags.push(`+${qty}x 🌱 ${seedInfo?.name ?? seedKey}`);
      }
    }
  }
  if (reward.happinessPoints && reward.happinessPoints > 0) {
    tags.push(`+${reward.happinessPoints} Felicidade`);
  }
  if (reward.affinity && reward.affinity > 0) tags.push(`+${reward.affinity} Afinidade`);
  return tags;
}

export const MailboxModal: React.FC<MailboxModalProps> = ({
  isOpen,
  billState,
  mailboxState,
  coins,
  onClose,
  onPayBill,
  onReadLetter,
  onClaimLetterReward,
  onClearReadLetters,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [expandedLetterId, setExpandedLetterId] = useState<string | null>(null);
  const { guard } = useMenuOpenGuard(isOpen);

  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const firstUnread = mailboxState.letters.find((l) => !l.read || !l.claimed);
    if (firstUnread) {
      setExpandedLetterId(firstUnread.id);
    } else if (mailboxState.letters.length > 0 && !expandedLetterId) {
      setExpandedLetterId(mailboxState.letters[0].id);
    }
  }, [isOpen, mailboxState.letters]);

  if (!isOpen) return null;

  const bill = billState.currentBill;
  const hasUnpaid = Boolean(bill && !bill.paid);
  const dueSoon = hasUnpaid && isBillDueSoon(bill, nowMs);
  const overdueMs = bill ? bill.dueAt - nowMs : 0;
  const nextCycleMs = Math.max(0, billState.cycleStartAt + BILL_CYCLE_MS - nowMs);
  const unreadOrUnclaimedCount = mailboxState.letters.filter((l) => !l.read || !l.claimed).length;
  const hasArchivedCandidates = mailboxState.letters.some((l) => l.read && l.claimed);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Correio, Contas e Cartinhas"
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onClose();
      })}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Mail className="w-5 h-5 text-amber-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg text-[#2B2520] truncate">
                Correio do Cantinho
              </h2>
              <p className="text-xs text-[#6C6054]">
                Contas da casa (ciclo 48h · prazo 24h) &amp; Cartinhas do bairro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar correio"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-5 overflow-y-auto flex-1 min-h-0">
          {/* Section 1: Contas da Casa */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C6054]">
                Contas de Luz &amp; Água
              </h3>
              {dueSoon && (
                <span className="px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-900 text-[10.5px] font-bold">
                  ⏰ Vence em breve
                </span>
              )}
            </div>

            <div
              className={`rounded-2xl p-3.5 border flex items-start gap-3 ${
                billState.powerWaterCut
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : dueSoon
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {billState.powerWaterCut || dueSoon ? (
                <AlertTriangle
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    billState.powerWaterCut ? 'text-rose-600' : 'text-amber-600'
                  }`}
                />
              ) : (
                <Zap className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed">
                <p className="font-bold">
                  {billState.powerWaterCut
                    ? 'Luz e Água Cortadas Temporariamente!'
                    : dueSoon
                      ? 'Aviso: sua fatura vence em menos de 6h!'
                      : 'Luz e Água Funcionando Normalmente'}
                </p>
                <p className="mt-0.5 opacity-90">
                  {billState.powerWaterCut
                    ? 'PC, Fliperama e banhos quentes/relaxantes estão bloqueados até quitar a conta abaixo.'
                    : dueSoon
                      ? 'Pague dentro do prazo leve abaixo para evitar o corte temporário de energia e água.'
                      : 'Todas as instalações elétricas e hidráulicas estão ativas.'}
                </p>
              </div>
            </div>

            {hasUnpaid && bill ? (
              <div className="bg-white border border-amber-300 rounded-2xl p-4 space-y-3 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-display font-bold text-base text-[#2B2520]">
                      Fatura de Luz &amp; Água
                    </h4>
                    <p className="text-xs text-[#6C6054] mt-0.5">{bill.breakdown}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 text-sm font-bold tabular-nums shrink-0">
                    <Coins className="w-3.5 h-3.5" />
                    {bill.amount}
                  </span>
                </div>

                <div className="text-xs text-[#5C5044] bg-[#F5EFE6] rounded-xl px-3 py-2">
                  {overdueMs > 0 ? (
                    <span>
                      Prazo restante antes do corte:{' '}
                      <strong className="text-amber-800 tabular-nums">
                        {formatRemainingDuration(overdueMs)}
                      </strong>
                    </span>
                  ) : (
                    <span className="text-rose-700 font-bold">
                      Conta vencida! Pague agora para religar luz e água.
                    </span>
                  )}
                </div>

                {bill.hasPaymentMinigame && (
                  <div className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    🧾 Evento de conferência ativo: ao pagar, abrirá um minigame rápido com bônus de humor e organização!
                  </div>
                )}

                <button
                  type="button"
                  disabled={coins < bill.amount}
                  onClick={guard(onPayBill)}
                  className="w-full py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {coins < bill.amount
                    ? `Moedas insuficientes (${coins}/${bill.amount})`
                    : bill.hasPaymentMinigame
                      ? `Conferir & Pagar Conta (${bill.amount} moedas)`
                      : `Pagar Conta (${bill.amount} moedas)`}
                </button>
              </div>
            ) : (
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-3.5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-[#5C5044] leading-relaxed">
                  <p className="font-bold text-[#2B2520]">Nenhuma conta em aberto!</p>
                  <p className="mt-0.5">
                    Próxima fatura proporcional ao tamanho da casa e eletros em{' '}
                    <strong className="tabular-nums text-[#2B2520]">
                      {formatRemainingDuration(nextCycleMs)}
                    </strong>
                    .
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Section 2: Cartinhas & Mimos */}
          <section className="pt-3 border-t border-[#E5DDD0] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#6C6054]">
                  Cartinhas &amp; Mimos
                </h3>
                {unreadOrUnclaimedCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold tabular-nums">
                    {unreadOrUnclaimedCount} {unreadOrUnclaimedCount === 1 ? 'nova' : 'novas'}
                  </span>
                )}
              </div>
              {hasArchivedCandidates && (
                <button
                  type="button"
                  onClick={guard(onClearReadLetters)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6C6054] hover:text-rose-700 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Limpar lidas</span>
                </button>
              )}
            </div>

            {mailboxState.letters.length === 0 ? (
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 text-center text-xs text-[#6C6054]">
                Sua caixa de cartas está vazia por enquanto. Novas cartinhas e mimos do bairro chegam periodicamente!
              </div>
            ) : (
              <div className="space-y-2.5">
                {mailboxState.letters.map((letter) => {
                  const meta = CATEGORY_META[letter.category];
                  const CatIcon = meta.Icon;
                  const isExpanded = expandedLetterId === letter.id;
                  const rewardTags = formatRewardLabels(letter.reward);
                  const hasUnclaimed = Boolean(letter.reward && !letter.claimed);

                  return (
                    <div
                      key={letter.id}
                      className={`rounded-2xl border transition-colors ${
                        !letter.read || hasUnclaimed
                          ? 'bg-white border-amber-300 shadow-xs'
                          : 'bg-white/75 border-[#E5DDD0]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={guard(() => {
                          setExpandedLetterId(isExpanded ? null : letter.id);
                          if (!letter.read) {
                            onReadLetter(letter.id);
                          }
                        })}
                        className="w-full px-3.5 py-3 flex items-start justify-between gap-2 text-left cursor-pointer"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold border ${meta.badgeClass}`}
                            >
                              <CatIcon className="w-2.5 h-2.5" />
                              {meta.label}
                            </span>
                            <span className="text-[11px] font-semibold text-[#6C6054] truncate">
                              {letter.sender}
                            </span>
                            {!letter.read && (
                              <span className="px-1.5 py-0.5 rounded-md bg-amber-500 text-white text-[9.5px] font-bold">
                                Nova
                              </span>
                            )}
                          </div>
                          <p className="text-xs sm:text-sm font-bold text-[#2B2520] leading-snug">
                            {letter.title}
                          </p>
                        </div>

                        <span className="shrink-0 mt-1 text-[#7A6E61]">
                          {letter.read ? (
                            <MailOpen className="w-4 h-4" />
                          ) : (
                            <Mail className="w-4 h-4 text-amber-600" />
                          )}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className="px-3.5 pb-3.5 pt-1 border-t border-[#EFE8DC] space-y-2.5 text-xs">
                          <p className="text-[#3D352E] leading-relaxed">{letter.body}</p>
                          {letter.inviteHint && (
                            <p className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-2.5 py-1.5">
                              💡 {letter.inviteHint}
                            </p>
                          )}

                          {rewardTags.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {rewardTags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold tabular-nums"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>

                              {hasUnclaimed ? (
                                <button
                                  type="button"
                                  onClick={guard(() => onClaimLetterReward(letter.id))}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors cursor-pointer shrink-0"
                                >
                                  <Gift className="w-3.5 h-3.5" />
                                  <span>Resgatar Mimo</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Resgatado
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
