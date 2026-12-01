import React, { useEffect, useMemo, useState } from 'react';
import { Home, Phone, PhoneCall, PhoneOff, X } from 'lucide-react';
import type { CityResident } from '../types/game';
import {
  getRelationshipTierLabel,
  getResidentParkStatus,
  getResidentStatusLabel,
  type OutgoingPhoneCallResult,
} from '../services/cityResidents';
import { ResidentPortrait } from './ParkResidentModal';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

export interface ActivePhoneCall {
  id: string;
  caller: string;
  emoji: string;
  message: string;
  rewardCoins: number;
  rewardAffinity: number;
}

export interface AnsweredPhoneCallCard {
  call: ActivePhoneCall;
  petReply: string;
  affinityGain: number;
}

interface PhoneCallModalProps {
  isOpen: boolean;
  mode?: 'incoming' | 'hub';
  call: ActivePhoneCall | null;
  answeredCard?: AnsweredPhoneCallCard | null;
  petName: string;
  residents?: CityResident[];
  activeHomeVisitorId?: string | null;
  onAnswer: () => void;
  onIgnore: () => void;
  onCloseAnswered?: () => void;
  onCloseHub?: () => void;
  onCallChat?: (residentId: string) => OutgoingPhoneCallResult;
  onCallInviteVisit?: (residentId: string) => OutgoingPhoneCallResult;
}

export const PhoneCallModal: React.FC<PhoneCallModalProps> = ({
  isOpen,
  mode = 'incoming',
  call,
  answeredCard = null,
  petName,
  residents = [],
  activeHomeVisitorId = null,
  onAnswer,
  onIgnore,
  onCloseAnswered,
  onCloseHub,
  onCallChat,
  onCallInviteVisit,
}) => {
  const [hubFeedback, setHubFeedback] = useState<OutgoingPhoneCallResult | null>(null);
  const [lastDialedId, setLastDialedId] = useState<string | null>(null);

  const activeId =
    mode === 'hub'
      ? 'phone-hub'
      : answeredCard
        ? `answered:${answeredCard.call.id}`
        : call?.id ?? null;

  const { guard } = useMenuOpenGuard(
    isOpen && Boolean(mode === 'hub' || call || answeredCard),
    650,
    activeId
  );

  useEffect(() => {
    if (!isOpen || mode !== 'hub') {
      setHubFeedback(null);
      setLastDialedId(null);
    }
  }, [isOpen, mode]);

  const contacts = useMemo(() => {
    return residents
      .filter(
        (r) =>
          r.hasMet &&
          !(r.futureHomeHouseId === 'house-1' && r.cohabitation?.cohabiting) &&
          (!r.isTouristVisitor || r.unlockedPhoneContact)
      )
      .slice()
      .sort((a, b) => b.relationship.friendship - a.relationship.friendship);
  }, [residents]);

  if (!isOpen) return null;

  if (mode === 'hub') {
    const nowDate = new Date();
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="Telefone da Casa — Ligar para Contatos"
        onClick={guard((e) => {
          if (e.target === e.currentTarget) (onCloseHub ?? onIgnore)();
        })}
      >
        <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-sky-700 text-white flex items-center justify-center shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base text-[#2B2520] truncate">
                  ☎️ Telefone da Casa
                </h2>
                <p className="text-[11px] text-[#6C6054] truncate">
                  Ligue para conhecidos, amigos ou turistas para bater papo ou convidar para casa.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={guard(() => (onCloseHub ?? onIgnore)())}
              aria-label="Fechar telefone"
              className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {hubFeedback && (
              <div
                className={`p-3.5 rounded-2xl border-2 text-xs space-y-1 ${
                  hubFeedback.answered && hubFeedback.accepted
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                    : hubFeedback.answered
                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                      : 'bg-stone-100 border-stone-300 text-stone-800'
                }`}
              >
                <div className="font-bold">
                  {hubFeedback.answered
                    ? hubFeedback.accepted
                      ? `📞 ${hubFeedback.resident?.name ?? 'Contato'} atendeu:`
                      : `📞 ${hubFeedback.resident?.name ?? 'Contato'} atendeu, mas:`
                    : `📵 ${hubFeedback.resident?.name ?? 'Contato'} não atendeu:`}
                </div>
                <p className="leading-snug">“{hubFeedback.speechLine}”</p>
                <p className="text-[11px] font-semibold opacity-90 pt-0.5">
                  {hubFeedback.statusText}
                </p>
              </div>
            )}

            {contacts.length === 0 ? (
              <div className="p-5 rounded-2xl bg-white border border-[#E5DDD0] text-center space-y-1.5">
                <p className="text-2xl">📖</p>
                <p className="font-bold text-sm text-[#2B2520]">Agenda ainda vazia</p>
                <p className="text-xs text-[#6C6054] leading-relaxed">
                  Vá ao Parque Municipal ou caminhe pela cidade para conhecer moradores e destravar novos contatos telefônicos!
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {contacts.map((res) => {
                  const status = getResidentParkStatus(res, nowDate);
                  const isVisitingNow = activeHomeVisitorId === res.id;
                  const isBusyHighlight = lastDialedId === res.id;
                  return (
                    <div
                      key={res.id}
                      className={`p-3 rounded-2xl bg-white border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isBusyHighlight ? 'border-sky-400 shadow-xs' : 'border-[#E5DDD0]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-[#FAF7F2] border border-[#DFD5C5] flex items-center justify-center shrink-0">
                          <ResidentPortrait
                            resident={res}
                            isVendorOnDuty={status === 'at_cart'}
                            size={46}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-[#2B2520] truncate">
                              {res.name}
                            </span>
                            {res.isTouristVisitor && (
                              <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-900 text-[9.5px] font-bold">
                                🧳 Turista
                              </span>
                            )}
                            <span className="px-1.5 py-0.5 rounded bg-[#EFE8DC] text-[#5C5044] text-[10px] font-semibold">
                              {getRelationshipTierLabel(res)}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6C6054] truncate">
                            {isVisitingNow
                              ? `🏡 Visitando sua casa agora!`
                              : getResidentStatusLabel(res, status)}
                          </p>
                          <div className="text-[10px] text-[#7A6E61] flex items-center gap-2 mt-0.5 tabular-nums">
                            <span>💛 Amizade {res.relationship.friendship}</span>
                            {res.relationship.romance > 0 && (
                              <span>💘 Romance {res.relationship.romance}</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={guard(() => {
                            if (!onCallChat) return;
                            setLastDialedId(res.id);
                            const result = onCallChat(res.id);
                            setHubFeedback(result);
                          })}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-bold cursor-pointer"
                        >
                          <PhoneCall className="w-3.5 h-3.5" />
                          Conversar
                        </button>
                        <button
                          type="button"
                          disabled={isVisitingNow}
                          onClick={guard(() => {
                            if (!onCallInviteVisit) return;
                            setLastDialedId(res.id);
                            const result = onCallInviteVisit(res.id);
                            setHubFeedback(result);
                          })}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed text-white text-[11px] font-bold cursor-pointer"
                        >
                          <Home className="w-3.5 h-3.5" />
                          {isVisitingNow ? 'Em Casa' : 'Convidar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!call && !answeredCard) return null;

  if (answeredCard) {
    const { call: answeredCall, petReply, affinityGain } = answeredCard;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label={`Ligação atendida de ${answeredCall.caller}`}
        onClick={guard((e) => {
          if (e.target === e.currentTarget) {
            (onCloseAnswered ?? onIgnore)();
          }
        })}
      >
        <div className="w-full max-w-sm safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-emerald-50 border-b border-emerald-200 flex items-center gap-3 shrink-0">
            <div className="w-11 h-11 rounded-2xl bg-emerald-600 text-white flex items-center justify-center text-xl shrink-0">
              {answeredCall.emoji}
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                Ligação em Andamento
              </p>
              <h2 className="font-display font-bold text-base text-[#2B2520] truncate">
                {answeredCall.caller}
              </h2>
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3 flex-1 min-h-0 overflow-y-auto">
            <div className="rounded-2xl bg-white border border-[#E5DDD0] p-3.5 space-y-1">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#7A6E61]">
                {answeredCall.emoji} {answeredCall.caller} disse:
              </p>
              <p className="text-xs sm:text-sm text-[#2B2520] leading-relaxed font-medium">
                &ldquo;{answeredCall.message}&rdquo;
              </p>
            </div>

            <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-3.5 space-y-1">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
                🐾 {petName} respondeu:
              </p>
              <p className="text-xs sm:text-sm text-[#2B2520] leading-relaxed font-semibold">
                &ldquo;{petReply}&rdquo;
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold tabular-nums">
              {answeredCall.rewardCoins > 0 && (
                <span className="px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900">
                  +{answeredCall.rewardCoins}🪙
                </span>
              )}
              <span className="px-2.5 py-1 rounded-xl bg-rose-100 text-rose-800">
                +{affinityGain} Afinidade
              </span>
              <span className="px-2.5 py-1 rounded-xl bg-sky-100 text-sky-800">
                +10% Diversão
              </span>
            </div>

            <button
              type="button"
              onClick={guard(() => (onCloseAnswered ?? onIgnore)())}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3E362F] cursor-pointer transition-colors"
            >
              <PhoneOff className="w-4 h-4 text-rose-300" />
              Desligar
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!call) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Ligação no Telefone Clássico"
    >
      <div className="w-full max-w-sm safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-rose-50 border-b border-rose-200 flex items-center gap-3 shrink-0">
          <div className="w-11 h-11 rounded-2xl bg-rose-600 text-white flex items-center justify-center text-xl animate-bounce shrink-0">
            ☎️
          </div>
          <div className="min-w-0">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700">
              Chamada no Telefone
            </p>
            <h2 className="font-display font-bold text-base text-[#2B2520] truncate">
              {call.emoji} {call.caller}
            </h2>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
          <p className="text-xs sm:text-sm text-[#3D352E] leading-relaxed bg-white border border-[#E5DDD0] rounded-2xl p-3.5">
            O telefone clássico da mesinha está tocando! Quer atender agora ou deixar tocar?
          </p>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={guard(onIgnore)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl border border-[#DFD5C5] bg-white text-[#4A4036] text-xs font-bold hover:bg-[#EFE8DC] cursor-pointer"
            >
              <PhoneOff className="w-4 h-4 text-rose-600" />
              Não Atender
            </button>
            <button
              type="button"
              onClick={guard(onAnswer)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-2xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer shadow-sm"
            >
              <PhoneCall className="w-4 h-4" />
              Atender
            </button>
          </div>

          <p className="text-[10.5px] text-[#7A6E61] text-center">
            {petName} está ouvindo o toque pela sala...
          </p>
        </div>
      </div>
    </div>
  );
};
