import React, { useEffect, useState } from 'react';
import { BookOpen, CheckSquare, Square, X } from 'lucide-react';
import type { TutorialTopic } from '../services/tutorials';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface TutorialPopupModalProps {
  topic: TutorialTopic | null;
  onContinue: (dontShowAgain: boolean) => void;
}

export const TutorialPopupModal: React.FC<TutorialPopupModalProps> = ({
  topic,
  onContinue,
}) => {
  const isOpen = Boolean(topic);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const { guard, isGuarded } = useMenuOpenGuard(isOpen, 350, topic?.id ?? null);

  useEffect(() => {
    setDontShowAgain(false);
  }, [topic?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isGuarded()) {
        onContinue(dontShowAgain);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dontShowAgain, isGuarded, isOpen, onContinue]);

  if (!topic) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-popup-title"
      onClick={() => {
        if (!isGuarded()) {
          onContinue(dontShowAgain);
        }
      }}
    >
      <div
        className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] ${topic.accentBg} flex items-center justify-between gap-2 shrink-0`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-9 h-9 rounded-2xl bg-white/90 border border-[#DFD5C5] flex items-center justify-center text-lg shadow-xs shrink-0"
              aria-hidden="true"
            >
              {topic.emoji}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6C6054]">
                  <BookOpen className="w-3 h-3 shrink-0" />
                  <span>Tutorial</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${topic.accentBorder} bg-white/80 ${topic.accentText}`}
                >
                  {topic.badge}
                </span>
              </div>
              <h2
                id="tutorial-popup-title"
                className="font-display font-bold text-base text-[#2B2520] leading-tight truncate"
              >
                {topic.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={guard(() => onContinue(dontShowAgain))}
            aria-label="Fechar tutorial"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-white/70 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5 text-xs text-[#3D352E] flex-1 min-h-0 overflow-y-auto">
          <p className="text-[13px] font-medium text-[#2B2520] leading-relaxed">
            {topic.popupSummary}
          </p>

          <ul className="space-y-2">
            {topic.popupBullets.map((bullet, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-2xl bg-white border border-[#E5DDD0] px-3 py-2 leading-snug"
              >
                <span
                  className="mt-0.5 w-4 h-4 rounded-full bg-[#F5EFE6] border border-[#DFD5C5] text-[10px] font-bold text-[#5C5044] flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  {idx + 1}
                </span>
                <span className="text-[12px] text-[#3D352E]">{bullet}</span>
              </li>
            ))}
          </ul>

          <p className="text-[11px] text-[#6C6054] leading-snug">
            Você pode consultar este e outros guias a qualquer momento em{' '}
            <strong className="text-[#2B2520]">Configurações → Tutoriais</strong>.
          </p>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[#E5DDD0] bg-[#F5EFE6] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            role="checkbox"
            aria-checked={dontShowAgain}
            onClick={() => setDontShowAgain((prev) => !prev)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#4A4036] hover:text-[#2B2520] py-1 cursor-pointer select-none"
          >
            {dontShowAgain ? (
              <CheckSquare className="w-4 h-4 text-amber-700 shrink-0" />
            ) : (
              <Square className="w-4 h-4 text-[#8C7E6E] shrink-0" />
            )}
            <span>Não exibir mais</span>
          </button>

          <button
            type="button"
            onClick={guard(() => onContinue(dontShowAgain))}
            className="px-4 py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3E352E] transition-colors cursor-pointer shrink-0 shadow-xs"
          >
            Continuar
          </button>
        </div>
      </div>
    </div>
  );
};
