import React from 'react';
import { Film, Newspaper, Trophy, Tv, X } from 'lucide-react';
import type { PlacedFurniture, TvChannelId } from '../types/game';
import { FURNITURE_CATALOG } from '../world/mapData';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface TvChannelModalProps {
  isOpen: boolean;
  tv: PlacedFurniture | null;
  petName: string;
  utilitiesCut: boolean;
  onClose: () => void;
  onSelectChannel: (tvId: string, channel: TvChannelId) => void;
}

const TV_CHANNELS: Array<{
  id: TvChannelId;
  title: string;
  emoji: string;
  effects: string;
  traitLabel: string;
  accent: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'football',
    title: 'Assistir Futebol',
    emoji: '⚽',
    effects: '+Diversão e emoção do jogo',
    traitLabel: 'Traço Competitivo / Torcedor',
    accent: 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100/80 text-emerald-950',
    Icon: Trophy,
  },
  {
    id: 'news',
    title: 'Assistir Jornal',
    emoji: '📰',
    effects: '+Diversão e +XP de Lógica',
    traitLabel: 'Traço Informado / Curioso',
    accent: 'bg-sky-50 border-sky-300 hover:bg-sky-100/80 text-sky-950',
    Icon: Newspaper,
  },
  {
    id: 'movies',
    title: 'Assistir Filmes',
    emoji: '🎬',
    effects: '+Diversão e +Inspiração',
    traitLabel: 'Traço Criativo / Sonhador',
    accent: 'bg-purple-50 border-purple-300 hover:bg-purple-100/80 text-purple-950',
    Icon: Film,
  },
];

export const TvChannelModal: React.FC<TvChannelModalProps> = ({
  isOpen,
  tv,
  petName,
  utilitiesCut,
  onClose,
  onSelectChannel,
}) => {
  const { guard } = useMenuOpenGuard(isOpen && Boolean(tv), undefined, tv?.id ?? null);

  if (!isOpen || !tv) return null;

  const tvName = FURNITURE_CATALOG[tv.type].name;
  const blocked = Boolean(tv.isBroken || utilitiesCut);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Canais da ${tvName}`}
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onClose();
      })}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0">
              <Tv className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                {tvName}
              </h2>
              <p className="text-xs text-[#6C6054] truncate">
                Escolha o canal para {petName} assistir agora
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar seleção de canais"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {blocked && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-900">
              {tv.isBroken
                ? '⚡ Esta TV quebrou! Conserte antes de ligar os canais.'
                : '🔌 Luz cortada! Pague a conta no Correio para assistir TV.'}
            </div>
          )}

          {TV_CHANNELS.map((ch) => (
            <button
              key={ch.id}
              type="button"
              disabled={blocked}
              onClick={guard(() => {
                onSelectChannel(tv.id, ch.id);
                onClose();
              })}
              className={`w-full text-left rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${ch.accent}`}
            >
              <div className="min-w-0 space-y-0.5">
                <p className="font-display font-bold text-sm flex items-center gap-1.5">
                  <span aria-hidden="true">{ch.emoji}</span>
                  <span>{ch.title}</span>
                </p>
                <p className="text-xs opacity-90">{ch.effects}</p>
                <p className="text-[11px] font-semibold opacity-75">{ch.traitLabel}</p>
              </div>
              <ch.Icon className="w-5 h-5 shrink-0 opacity-80" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
