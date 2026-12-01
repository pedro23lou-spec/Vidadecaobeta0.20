import React from 'react';
import { HelpCircle, Play } from 'lucide-react';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface MinigameTutorialCardProps {
  emoji: string;
  title: string;
  howToPlay: string;
  howToWin: string;
  buttonLabel?: string;
  onStart: () => void;
}

export const MinigameTutorialCard: React.FC<MinigameTutorialCardProps> = ({
  emoji,
  title,
  howToPlay,
  howToWin,
  buttonLabel = 'Entendi, Começar!',
  onStart,
}) => {
  const { guard } = useMenuOpenGuard(true, 750, title);

  return (
    <div className="bg-white border-2 border-[#DFD5C5] rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-sm text-left">
      <div className="flex items-center gap-2.5">
        <span className="w-10 h-10 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-xl shrink-0">
          {emoji}
        </span>
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
            <HelpCircle className="w-3 h-3" />
            Mini-Tutorial Rápido
          </span>
          <h3 className="font-display font-bold text-sm sm:text-base text-[#2B2520] leading-tight">
            {title}
          </h3>
        </div>
      </div>

      <div className="space-y-2 text-xs text-[#4A4036] bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-3 leading-relaxed">
        <p>
          <strong className="text-[#2B2520]">Como jogar:</strong> {howToPlay}
        </p>
        <p>
          <strong className="text-emerald-800">Como vencer:</strong> {howToWin}
        </p>
      </div>

      <button
        type="button"
        onClick={guard(onStart)}
        className="w-full py-2.5 px-4 rounded-xl bg-[#2B2520] text-[#FAF7F2] font-display font-bold text-sm hover:bg-[#3E352D] active:scale-[0.99] transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
      >
        <Play className="w-4 h-4 fill-current" />
        <span>{buttonLabel}</span>
      </button>
    </div>
  );
};
