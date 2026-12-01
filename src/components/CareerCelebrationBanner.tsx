import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Award, Briefcase, Sparkles, Star } from 'lucide-react';
import type { CareerCelebrationBannerData, CareerDismissalNotice } from '../types/game';

interface CareerCelebrationBannerProps {
  banner: CareerCelebrationBannerData | null;
  petName: string;
  onClose: () => void;
}

export const CareerCelebrationBanner: React.FC<CareerCelebrationBannerProps> = ({
  banner,
  petName,
  onClose,
}) => {
  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          key={`${banner.kind}-${banner.trackId}-${banner.level}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[80] flex items-center justify-center safe-modal-backdrop bg-[#081226]/72 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={
            banner.kind === 'hired'
              ? `Contratação: ${banner.roleTitle}`
              : `Promoção: ${banner.roleTitle}`
          }
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.74, y: -28, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.9, y: 16, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 330, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md safe-modal-panel rounded-3xl overflow-y-auto border-[3px] border-amber-300 shadow-[0_24px_60px_rgba(8,22,56,0.75)] bg-gradient-to-b from-[#0E3A7E] via-[#134B9E] to-[#0B2A5B] text-white"
          >
            {/* Diagonal metallic shimmer sweep inspired by The Sims 3 Java popups */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-sims-shimmer"
            />

            {/* Top glossy gold-rimmed Sims-style header bar */}
            <div className="relative px-5 pt-4 pb-3 border-b border-amber-300/45 bg-gradient-to-r from-[#0A2B61] via-[#1B5EC9] to-[#0A2B61] flex flex-col items-center text-center">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="inline-block w-3 h-3 rounded-[2px] bg-gradient-to-br from-emerald-300 to-emerald-500 border border-emerald-100 animate-sims-diamond" />
                <span className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-200 drop-shadow-xs">
                  {banner.kind === 'hired' ? 'Novo Emprego Conquistado!' : 'Promoção na Carreira!'}
                </span>
                <span className="inline-block w-3 h-3 rounded-[2px] bg-gradient-to-br from-emerald-300 to-emerald-500 border border-emerald-100 animate-sims-diamond" />
              </div>

              <h2 className="font-display font-bold text-xl sm:text-2xl text-white drop-shadow-xs tracking-tight">
                {banner.kind === 'hired' ? 'CONTRATADO!' : 'PROMOVIDO!'}
              </h2>
            </div>

            {/* Centerpiece emblem + role card */}
            <div className="relative px-5 py-5 space-y-4 text-center">
              <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
                {/* Outer radiant ring */}
                <motion.div
                  initial={{ scale: 0.7, rotate: -15 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 18, delay: 0.08 }}
                  className="w-22 h-22 rounded-2xl rotate-45 bg-gradient-to-br from-amber-200 via-amber-400 to-amber-600 p-[3px] shadow-[0_0_26px_rgba(251,191,36,0.55)]"
                >
                  <div className="w-full h-full rounded-[13px] bg-gradient-to-br from-[#103E87] to-[#07204A] flex items-center justify-center">
                    <span className="-rotate-45 text-4xl leading-none select-none" aria-hidden="true">
                      {banner.emoji}
                    </span>
                  </div>
                </motion.div>

                <motion.span
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.18 }}
                  className="absolute -top-1 -right-1 text-amber-200"
                  aria-hidden="true"
                >
                  <Sparkles className="w-5 h-5 fill-amber-300 text-amber-200" />
                </motion.span>
                <motion.span
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.25 }}
                  className="absolute -bottom-1 -left-1 text-emerald-300"
                  aria-hidden="true"
                >
                  <Star className="w-4 h-4 fill-emerald-300 text-emerald-200" />
                </motion.span>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
                  {banner.venueTitle} · {banner.trackLabel}
                </p>

                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-300/20 border border-amber-300/60 text-amber-100 text-xs font-extrabold">
                  {banner.kind === 'hired' ? (
                    <Briefcase className="w-3.5 h-3.5 text-amber-200" />
                  ) : (
                    <Award className="w-3.5 h-3.5 text-amber-200" />
                  )}
                  <span>
                    Nível {banner.level} · {banner.roleTitle}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-sky-50/95 leading-relaxed pt-1 px-1">
                  {banner.message}
                </p>
              </div>

              <div className="rounded-2xl bg-[#071E44]/85 border border-sky-300/30 px-3.5 py-2.5 flex items-center justify-between text-xs">
                <span className="text-sky-200 font-semibold">Salário do Cargo</span>
                <span className="font-extrabold text-amber-300 tabular-nums">
                  {Math.round(banner.payMultiplier * 100)}% do pagamento base
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 hover:from-emerald-300 hover:to-emerald-500 border border-emerald-200 text-[#052414] font-display font-extrabold text-sm shadow-lg cursor-pointer transition-all active:scale-[0.98]"
              >
                ✨ Continuar ({petName})
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface CareerDismissalModalProps {
  notice: CareerDismissalNotice | null;
  petName: string;
  onClose: () => void;
}

export const CareerDismissalModal: React.FC<CareerDismissalModalProps> = ({
  notice,
  petName,
  onClose,
}) => {
  if (!notice) return null;
  return (
    <div
      className="fixed inset-0 z-[79] flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/72 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Aviso de Demissão por Faltas"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border-2 border-rose-400 rounded-3xl shadow-2xl overflow-y-auto"
      >
        <div className="px-5 py-4 bg-gradient-to-r from-rose-700 via-red-700 to-rose-700 text-white text-center">
          <p className="text-[10.5px] font-bold uppercase tracking-widest opacity-90">
            ⚠️ Contrato Encerrado por Faltas
          </p>
          <h2 className="font-display font-bold text-xl mt-0.5">
            {notice.emoji} Demissão em {notice.trackLabel}
          </h2>
        </div>

        <div className="p-5 space-y-3.5 text-center">
          <p className="text-xs sm:text-sm text-[#2B2520] leading-relaxed">
            <strong>{petName}</strong> acumulou <strong>{notice.absencesCount} faltas</strong> dentro da janela móvel de 7 dias corridos e foi demitido(a) por ausência.
          </p>

          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-950 space-y-1">
            <p className="font-bold">
              Penalidade aplicada nesta carreira:
            </p>
            <p className="tabular-nums">
              Nível {notice.previousLevel} → <strong>Nível {notice.newLevel}</strong> · XP do nível atual zerado ({notice.newXp} XP total)
            </p>
          </div>

          <p className="text-[11px] text-[#6C6054]">
            Você pode se candidatar novamente a qualquer estabelecimento da cidade que esteja com Vaga Aberta!
          </p>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold cursor-pointer transition-colors"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
};
