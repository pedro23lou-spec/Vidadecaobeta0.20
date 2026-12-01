import React, { useState, useRef, useEffect } from 'react';
import { Briefcase, Heart, MessageCircle, Send, Star, User, X } from 'lucide-react';
import type {
  AccessoryStyle,
  ChatMessage,
  HappinessRewardId,
  InitialTemperament,
  PetGender,
  PetSkills,
  PetTraits,
  TraitKey,
} from '../types/game';
import {
  formatBatteryTimer,
  formatHoursMinutes,
  getFullRechargeMs,
} from '../services/socialBattery';
import {
  getEvolutionLabel,
  getGenderLabel,
  getTemperamentLabel,
} from '../services/petPersonality';
import {
  getCareerLevelInfo,
  getHappinessHourlyDecay,
  getPetBoostTrack,
} from '../services/lifeSystems';
import { getSkillProgress, SKILL_META } from '../services/skillsAndCrafting';
import { ACCESSORY_LABELS } from '../world/mapData';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface ChatDrawerProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  petName: string;
  gender: PetGender;
  initialTemperament: InitialTemperament;
  mood: string;
  affinity: number;
  traits: PetTraits;
  skills: PetSkills;
  careerXp: number;
  happinessPoints: number;
  unlockedHappinessRewards: HappinessRewardId[];
  boostProgressionOrder?: HappinessRewardId[];
  onRedeemHappinessReward: (id: HappinessRewardId) => void;
  socialBattery: number;
  socialBatteryMax: number;
  socialBatteryNextRechargeMs: number;
  messages: ChatMessage[];
  isSending: boolean;
  errorMessage?: string | null;
  onDismissError?: () => void;
  onSendMessage: (text: string) => void;
  bottomBarCollapsed: boolean;
  hasBottomBanner?: boolean;
  equippedAccessory: AccessoryStyle;
  unlockedAccessories: AccessoryStyle[];
  onSelectAccessory: (acc: AccessoryStyle) => void;
  hideFloatingLauncher?: boolean;
  chatResistance?: number;
  diaryApologyStatus?: 'none' | 'eligible' | 'blocked_repeat';
  diaryApologyBlockedUntil?: number;
  isGrumpy?: boolean;
}

const TRAIT_META: Array<{ key: TraitKey; label: string }> = [
  { key: 'curioso', label: 'Curioso' },
  { key: 'nerd', label: 'Nerd' },
  { key: 'filosofo', label: 'Filósofo' },
  { key: 'artistico', label: 'Artístico' },
  { key: 'carinhoso', label: 'Carinhoso' },
  { key: 'trabalhador', label: 'Trabalhador' },
  { key: 'preguicoso', label: 'Preguiçoso' },
];

function getAffinityLabel(affinity: number): string {
  if (affinity >= 80) return 'Melhor Amigo';
  if (affinity >= 60) return 'Confiança Alta';
  if (affinity >= 40) return 'Amigável';
  return 'Emburrado';
}

export const ChatDrawer: React.FC<ChatDrawerProps> = ({
  isOpen,
  onToggleOpen,
  petName,
  gender,
  initialTemperament,
  mood,
  affinity,
  traits,
  skills,
  careerXp,
  happinessPoints,
  unlockedHappinessRewards,
  boostProgressionOrder,
  onRedeemHappinessReward,
  socialBattery,
  socialBatteryMax,
  socialBatteryNextRechargeMs,
  messages,
  isSending,
  errorMessage,
  onDismissError,
  onSendMessage,
  bottomBarCollapsed,
  hasBottomBanner = false,
  equippedAccessory,
  unlockedAccessories,
  onSelectAccessory,
  hideFloatingLauncher = false,
  chatResistance = 0,
  diaryApologyStatus = 'none',
  diaryApologyBlockedUntil,
  isGrumpy = false,
}) => {
  const [inputText, setInputText] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [showCalmedFlash, setShowCalmedFlash] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const prevResistanceRef = useRef(chatResistance);
  const prevApologyStatusRef = useRef(diaryApologyStatus);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { guard, isGuarded } = useMenuOpenGuard(isOpen);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      setShowProfile(false);
      setShowCalmedFlash(false);
    }
  }, [isOpen, messages.length, isSending]);

  useEffect(() => {
    const droppedToCalm =
      (prevResistanceRef.current > 0 && chatResistance <= 0) ||
      (prevApologyStatusRef.current === 'eligible' &&
        diaryApologyStatus === 'none' &&
        chatResistance <= 0);
    prevResistanceRef.current = chatResistance;
    prevApologyStatusRef.current = diaryApologyStatus;
    if (droppedToCalm && isOpen) {
      setShowCalmedFlash(true);
      const t = window.setTimeout(() => setShowCalmedFlash(false), 5000);
      return () => window.clearTimeout(t);
    }
  }, [chatResistance, diaryApologyStatus, isOpen]);

  useEffect(() => {
    if (!isOpen || !diaryApologyBlockedUntil || diaryApologyBlockedUntil <= Date.now()) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [isOpen, diaryApologyBlockedUntil]);

  const isBatteryDepleted = socialBattery <= 0;
  const isBatteryRecharging = socialBattery < socialBatteryMax;
  const nextPointTimer = formatBatteryTimer(socialBatteryNextRechargeMs);
  const fullRechargeText = formatHoursMinutes(
    getFullRechargeMs(socialBattery, socialBatteryNextRechargeMs, socialBatteryMax)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuarded()) return;
    const trimmed = inputText.trim();
    if (!trimmed || isSending || isBatteryDepleted) return;
    onSendMessage(trimmed);
    setInputText('');
  };

  if (!isOpen) {
    if (hideFloatingLauncher) return null;
    return (
      <div
        className={`pointer-events-none fixed right-[max(0.75rem,env(safe-area-inset-right))] z-25 transition-all duration-200 ${
          bottomBarCollapsed
            ? 'bottom-[max(0.65rem,env(safe-area-inset-bottom))]'
            : hasBottomBanner
              ? 'bottom-[calc(11.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(10rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(5.75rem+env(safe-area-inset-bottom))] sm:bottom-[calc(5rem+env(safe-area-inset-bottom))]'
        }`}
      >
        <button
          type="button"
          onClick={onToggleOpen}
          className={`pointer-events-auto flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border shadow-lg transition-colors cursor-pointer text-xs font-semibold whitespace-nowrap ${
            isBatteryDepleted
              ? 'bg-[#2B2520] text-[#FAF7F2] border-rose-400/70 hover:bg-[#3E362F]'
              : 'bg-[#2B2520] text-[#FAF7F2] border-[#433A32] hover:bg-[#3E362F]'
          }`}
        >
          <MessageCircle className="w-4 h-4 text-amber-300 shrink-0" />
          <span>Conversar</span>
          <span className="text-[#9E9284]" aria-hidden="true">
            ·
          </span>
          <span
            className={`tabular-nums ${
              isBatteryDepleted ? 'text-rose-300' : 'text-amber-200'
            }`}
          >
            ⚡ {socialBattery}/{socialBatteryMax}
            {isBatteryRecharging && (
              <span className="ml-1 text-[11px] text-[#D8CEC1] font-medium">
                (+1 em {nextPointTimer})
              </span>
            )}
          </span>
        </button>
      </div>
    );
  }

  const affinityRounded = Math.round(affinity);

  return (
    <aside
      aria-label={`Chat com ${petName}`}
      className="fixed bottom-[max(0.625rem,env(safe-area-inset-bottom))] right-[max(0.625rem,env(safe-area-inset-right))] left-[max(0.625rem,env(safe-area-inset-left))] sm:left-auto sm:w-[min(420px,calc(100vw-1.5rem))] h-[min(74dvh,calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1.25rem))] sm:max-h-[580px] z-35 bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="px-3.5 py-3 border-b border-[#E5DDD0] flex items-center justify-between gap-2 bg-[#F5EFE6]">
        <div className="min-w-0 flex-1">
          <h2 className="font-display font-bold text-sm sm:text-base text-[#2B2520] truncate">
            Conversar com {petName}
          </h2>
          <p className="text-[11px] text-[#6C6054] truncate">Humor: {mood}</p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div
            className={`px-2 py-1 rounded-xl border text-[10px] sm:text-[11px] font-semibold tabular-nums whitespace-nowrap inline-flex items-center gap-1 ${
              isBatteryDepleted
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : 'bg-white border-[#DFD5C5] text-[#2B2520]'
            }`}
            title={
              isBatteryRecharging
                ? `Bateria Social: recarrega +1 ⚡ em ${nextPointTimer}`
                : 'Bateria Social cheia (10/10)'
            }
          >
            <span aria-hidden="true">⚡</span>
            <span>
              {socialBattery}/{socialBatteryMax}
            </span>
            {isBatteryRecharging && (
              <span className={isBatteryDepleted ? 'text-rose-700' : 'text-[#6C6054]'}>
                (+1 em {nextPointTimer})
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={guard(() => setShowProfile((p) => !p))}
            title="Ver perfil e personalidade"
            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer inline-flex items-center gap-1 border ${
              showProfile
                ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                : 'bg-white text-[#5C5044] border-[#DFD5C5] hover:bg-[#EFE8DC]'
            }`}
          >
            <User className="w-3 h-3" />
            <span>Perfil</span>
          </button>
          <button
            type="button"
            onClick={guard(onToggleOpen)}
            aria-label="Fechar chat"
            className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Discreet Apaziguando Bar (shown only when calming/upset/apology is relevant) */}
      {(() => {
        const clampedRes = Math.max(0, Math.min(100, chatResistance));
        const pacifyPct = Math.round(
          showCalmedFlash && clampedRes === 0
            ? 100
            : isGrumpy && clampedRes === 0 && diaryApologyStatus === 'none'
              ? 65
              : 100 - clampedRes
        );
        const blockedRemainingMin =
          diaryApologyStatus === 'blocked_repeat' && diaryApologyBlockedUntil
            ? Math.max(1, Math.ceil((diaryApologyBlockedUntil - nowMs) / 60000))
            : null;
        const shouldShowPacifyBar =
          clampedRes > 0 ||
          affinityRounded <= 0 ||
          diaryApologyStatus !== 'none' ||
          isGrumpy ||
          showCalmedFlash;
        if (!shouldShowPacifyBar) return null;

        const isBlocked = diaryApologyStatus === 'blocked_repeat';
        const barFillCls = isBlocked
          ? 'bg-rose-500'
          : pacifyPct >= 75
            ? 'bg-emerald-500'
            : pacifyPct >= 35
              ? 'bg-amber-500'
              : 'bg-rose-500';
        const labelText = isBlocked
          ? `⏳ Desculpa bloqueada${blockedRemainingMin ? ` · ${blockedRemainingMin}m` : ''}`
          : pacifyPct >= 100
            ? '🕊️ Apaziguando · Em paz!'
            : diaryApologyStatus === 'eligible'
              ? '🕊️ Apaziguando · Pedido de desculpa'
              : '🕊️ Apaziguando';

        return (
          <div
            className={`px-3.5 py-1.5 border-b shrink-0 space-y-1 ${
              isBlocked
                ? 'bg-rose-50/80 border-rose-200'
                : pacifyPct >= 100
                  ? 'bg-emerald-50/75 border-emerald-200'
                  : 'bg-[#FBF7EF] border-[#EAE1D3]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[10.5px]">
              <span
                className={`font-semibold truncate ${
                  isBlocked
                    ? 'text-rose-800'
                    : pacifyPct >= 100
                      ? 'text-emerald-800'
                      : 'text-[#5C5044]'
                }`}
              >
                {labelText}
              </span>
              <span className="tabular-nums font-bold text-[#2B2520] shrink-0">
                {pacifyPct}%
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${barFillCls}`}
                style={{ width: `${Math.max(4, Math.min(100, pacifyPct))}%` }}
              />
            </div>
          </div>
        );
      })()}

      {/* Mini Pet Profile Card: Affinity + Evolution Stage + Gender/Temperament + Traits + Skills */}
      {showProfile && (
        <div className="px-4 py-3 bg-[#F9F5EE] border-b border-[#E5DDD0] space-y-2.5 shrink-0 max-h-[260px] overflow-y-auto">
          <div>
            <div className="flex items-center justify-between text-xs font-semibold mb-1 gap-2">
              <span className="inline-flex items-center gap-1 text-[#2B2520] truncate">
                <Heart className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span className="truncate">
                  {getEvolutionLabel(affinityRounded, initialTemperament, gender)} ·{' '}
                  {getAffinityLabel(affinityRounded)}
                </span>
              </span>
              <span className="tabular-nums text-[#2B2520] shrink-0">
                {affinityRounded}/100
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
              <div
                className="h-full bg-rose-500 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(4, Math.min(100, affinityRounded))}%` }}
              />
            </div>
          </div>

          <p className="text-[11px] text-[#6C6054] flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="font-semibold text-[#2B2520]">{getGenderLabel(gender)}</span>
            <span aria-hidden="true">·</span>
            <span>{getTemperamentLabel(initialTemperament)}</span>
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5C5044]">
            {TRAIT_META.map((t, idx) => (
              <React.Fragment key={t.key}>
                <span className="whitespace-nowrap">
                  {t.label}{' '}
                  <strong className="tabular-nums text-[#2B2520]">
                    {Math.round(traits[t.key])}
                  </strong>
                </span>
                {idx < TRAIT_META.length - 1 && (
                  <span aria-hidden="true" className="text-[#C8BCB0]">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          <div className="pt-1.5 border-t border-[#E5DDD0] flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#5C5044] mr-0.5">Acessório:</span>
            {(['none', ...unlockedAccessories.filter((a) => a !== 'none')] as AccessoryStyle[]).map(
              (acc) => {
                const active = equippedAccessory === acc;
                return (
                  <button
                    key={acc}
                    type="button"
                    onClick={guard(() => onSelectAccessory(acc))}
                    className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                        : 'bg-white text-[#5C5044] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {acc === 'none' ? 'Nenhum' : ACCESSORY_LABELS[acc]}
                  </button>
                );
              }
            )}
          </div>

          {(() => {
            const career = getCareerLevelInfo(careerXp);
            return (
              <div className="pt-1.5 border-t border-[#E5DDD0] space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="inline-flex items-center gap-1 font-semibold text-[#2B2520]">
                    <Briefcase className="w-3 h-3 text-amber-700" />
                    Carreira: Nível {career.level} · {career.title}
                  </span>
                  <span className="tabular-nums text-[#6C6054]">
                    {careerXp}
                    {career.nextXp ? `/${career.nextXp} XP` : ' XP (Máx)'}
                  </span>
                </div>
                {(() => {
                  const track = getPetBoostTrack(
                    boostProgressionOrder,
                    happinessPoints,
                    unlockedHappinessRewards
                  );
                  const revealed = track.filter((s) => s.isRevealed);
                  const activeBoostCount = track.filter((s) => s.isActive).length;
                  const hourlyDecay = getHappinessHourlyDecay(happinessPoints);
                  return (
                    <>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#2B2520]">
                          <Star className="w-3 h-3 text-amber-500 fill-amber-400" />
                          Felicidade (-{hourlyDecay.toFixed(1).replace('.', ',')} pts/h)
                        </span>
                        <span className="tabular-nums font-bold text-amber-800">
                          {activeBoostCount}/{track.length} · {Math.floor(happinessPoints)} pts
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {revealed.map((slot) => {
                          const r = slot.reward;
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={guard(() => onRedeemHappinessReward(r.id))}
                              title={r.description}
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border cursor-pointer transition-colors ${
                                slot.isActive
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                  : 'bg-white text-[#7A6E61] border-[#DFD5C5] opacity-80 hover:opacity-100'
                              }`}
                            >
                              {r.emoji} {r.name}{' '}
                              {slot.isActive ? 'Ativo ✓' : `(≥ ${slot.cost.toLocaleString('pt-BR')})`}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}

                {/* 5 Global Pet Skills (Levels 1..5) */}
                <div className="pt-1.5 border-t border-[#E5DDD0] space-y-1.5">
                  <p className="text-[11px] font-bold text-[#2B2520]">
                    Habilidades do Pet (Nv. 1–5)
                  </p>
                  <div className="grid grid-cols-1 gap-1.5">
                    {SKILL_META.map((meta) => {
                      const info = getSkillProgress(skills[meta.key]);
                      return (
                        <div key={meta.key} className="space-y-0.5" title={meta.description}>
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="font-semibold text-[#2B2520]">
                              {meta.emoji} {meta.label}{' '}
                              <span className="text-[#6C6054] font-normal">
                                · Nv.{info.level} ({info.title})
                              </span>
                            </span>
                            <span className="tabular-nums text-[#5C5044] font-semibold">
                              {info.isMax
                                ? 'Mestre'
                                : `${info.currentLevelXp}/${info.requiredForNext} XP`}
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${meta.barColor}`}
                              style={{ width: `${info.progressPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
            <p className="text-sm font-semibold text-[#2B2520]">
              Diga oi para {petName}!
            </p>
            <p className="text-xs text-[#6C6054] leading-relaxed">
              {gender === 'feminino' ? 'Ela' : 'Ele'} lembra das pinturas, das pesquisas na
              internet, de como você cuida {gender === 'feminino' ? 'dela' : 'dele'} e até do que
              acontece no diário.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#2B2520] text-[#FAF7F2]'
                    : 'bg-white border border-[#E5DDD0] text-[#2B2520]'
                }`}
              >
                {msg.text.replace(/\[\[.*?\]\]/gs, '').trim()}
              </div>
              {msg.sender === 'pet' &&
                ((typeof msg.affinityDelta === 'number' && msg.affinityDelta !== 0) ||
                  msg.toneNote) && (
                  <div className="mt-1 px-1 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                    {typeof msg.affinityDelta === 'number' && msg.affinityDelta !== 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md tabular-nums ${
                          msg.affinityDelta > 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {msg.affinityDelta > 0
                          ? `+${msg.affinityDelta >= 1 ? Math.round(msg.affinityDelta) : msg.affinityDelta.toFixed(1)} Afinidade`
                          : `${Math.round(msg.affinityDelta)} Afinidade`}
                      </span>
                    )}
                    {msg.toneNote && (
                      <span className="text-[#7A6E61] font-medium">{msg.toneNote}</span>
                    )}
                  </div>
                )}
            </div>
          ))
        )}

        {isSending && (
          <div className="flex justify-start">
            <div className="bg-white border border-[#E5DDD0] text-[#7A6E61] rounded-2xl px-3.5 py-2 text-xs italic">
              {petName} está pensando...
            </div>
          </div>
        )}

        {errorMessage && !isSending && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl px-3.5 py-2.5 text-xs flex items-start justify-between gap-2"
          >
            <span className="leading-relaxed">{errorMessage}</span>
            {onDismissError && (
              <button
                type="button"
                onClick={guard(onDismissError)}
                className="text-rose-700 font-semibold hover:underline cursor-pointer shrink-0"
              >
                Fechar
              </button>
            )}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Bar OR Rest Card when Social Battery is 0/10 */}
      {isBatteryDepleted ? (
        <div
          role="status"
          className="p-3.5 border-t border-[#E5DDD0] bg-[#F5EFE6] shrink-0"
        >
          <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-[#2B2520] space-y-1.5 shadow-xs">
            <p className="font-display font-bold text-sm text-amber-950">
              {petName} precisa descansar a mente 💤
            </p>
            <p className="text-xs text-[#4B3F33] leading-relaxed">
              Sua energia de conversa acabou. Volte daqui a{' '}
              <strong className="tabular-nums text-amber-950">{fullRechargeText}</strong> para
              recarregar tudo (ou aguarde{' '}
              <strong className="tabular-nums text-amber-950">{nextPointTimer}</strong> para
              ganhar +1 ⚡) e continuar subindo a afinidade.
            </p>
            <p className="text-[11px] font-medium text-amber-900/90 pt-0.5">
              Enquanto espera, você pode alimentar, trabalhar ou cuidar da horta!
            </p>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="p-3 border-t border-[#E5DDD0] bg-[#FAF7F2] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Fale com ${petName}... (1 ⚡)`}
            maxLength={300}
            className="flex-1 min-w-0 bg-white border border-[#DFD5C5] rounded-xl px-3 py-2 text-base text-[#2B2520] placeholder:text-[#9A8E80] focus:outline-none focus:border-amber-600"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            aria-label="Enviar mensagem"
            className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer inline-flex items-center gap-1.5 shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </form>
      )}
    </aside>
  );
};
