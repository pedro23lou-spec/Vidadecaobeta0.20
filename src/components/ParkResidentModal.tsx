import React, { useEffect, useState, useRef } from 'react';
import {
  ArrowLeft,
  Briefcase,
  CalendarHeart,
  Clock,
  Coins,
  Flame,
  Hand,
  Heart,
  Home,
  IceCream,
  Lock,
  MessageCircleHeart,
  Smile,
  Sparkles,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  CityHouseholdInfo,
  CityResident,
  CityResidentSocialActionId,
  CityResidentSocialTone,
  HouseTier,
  IceCreamMenuItem,
  ParkOutingMode,
  ResidentLocationStatus,
  WorkGig,
} from '../types/game';
import { CITY_HOUSES } from '../world/cityData';
import {
  canInviteCohabitation,
  canInviteResidentForOuting,
  canWorkWithIceCreamVendor,
  formatIceCreamGigCooldown,
  getCohabitationStatus,
  getComplementaryBonds,
  getFriendshipStage,
  getHostilityStage,
  getHouseholdBondLabel,
  getRelationshipTierLabel,
  getResidentAgeDisplay,
  getResidentPersonality,
  getResidentStatusLabel,
  getRomanceStage,
  HOUSEHOLD_BOND_META,
  ICE_CREAM_CART_META,
  ICE_CREAM_MENU,
  ICE_CREAM_WORK_GIGS,
  isResidentAgeRevealed,
  isSocialActionUnlockedForRelationship,
  readIceCreamGigCooldown,
  RESIDENT_SOCIAL_ACTIONS,
  WEEKDAY_NAMES_PT,
} from '../services/cityResidents';
import { getDiscountedMarketPrice, getScaledWorkReward } from '../services/lifeSystems';
import { computeEarlyAbandonPayout, formatShiftRemaining } from './WorkGateModal';
import { drawPetResident } from '../world/canvasRenderer';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface ResidentPortraitProps {
  resident: CityResident;
  isVendorOnDuty: boolean;
  size?: number;
}

export const ResidentPortrait: React.FC<ResidentPortraitProps> = ({
  resident,
  isVendorOnDuty,
  size = 64,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!resident.hasMet) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const px = Math.round(size * dpr);
    if (canvas.width !== px || canvas.height !== px) {
      canvas.width = px;
      canvas.height = px;
    }
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);
    const portraitScale = (size / 60) * 0.89;
    drawPetResident({
      ctx,
      x: size / 2,
      y: size * 0.59,
      appearance: resident.appearance,
      isVendorOnDuty,
      timeSec: 0.4,
      scale: portraitScale,
      lookX: 0,
      lookY: 0.35,
    });
    ctx.restore();
  }, [resident, isVendorOnDuty, size]);

  if (!resident.hasMet) {
    const circleSize = Math.round(size * 0.82);
    return (
      <div
        style={{ width: circleSize, height: circleSize, fontSize: Math.round(circleSize * 0.48) }}
        className="rounded-full bg-[#1C1917] border-2 border-[#3A3530] text-[#FAF7F2] font-display font-bold flex items-center justify-center shadow-inner select-none"
        aria-hidden="true"
      >
        ?
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="block pointer-events-none"
      aria-hidden="true"
    />
  );
};

export interface ParkResidentModalProps {
  isOpen: boolean;
  mode: 'resident' | 'cart_closed';
  resident: CityResident | null;
  status: ResidentLocationStatus | null;
  initialShowMenu?: boolean;
  petName: string;
  coins: number;
  hasMarketDiscountBoost?: boolean;
  energy?: number;
  careerXp?: number;
  isWorking: boolean;
  workStartTime?: number;
  workDurationMs?: number;
  workEndTime?: number;
  activeWorkReward?: number;
  activeWorkXp?: number;
  activeWorkLabel?: string | null;
  houseTier: HouseTier;
  adultMode: boolean;
  isOnOutingWithThisResident?: boolean;
  isVisitingPlayerHome?: boolean;
  onDismissHomeVisitor?: () => void;
  interactionContext?: 'park' | 'city_map' | 'neighbor_house' | 'player_home';
  presentation?: 'full' | 'compact';
  onOpenFullInSocial?: (residentId: string) => void;
  allResidents?: CityResident[];
  households?: Record<string, CityHouseholdInfo>;
  onClose: () => void;
  onGreet: (residentId: string) => {
    ok: boolean;
    playerLine?: string;
    speechLine: string;
    axisDeltas?: { friendship: number; romance: number; hostility: number };
    firstContact: boolean;
    inCooldown?: boolean;
    insistedPenalized?: boolean;
    message?: string;
  };
  onSocialAction: (
    residentId: string,
    actionId: CityResidentSocialActionId
  ) => {
    ok: boolean;
    message: string;
    playerLine?: string;
    speechLine: string;
    axisDeltas?: { friendship: number; romance: number; hostility: number };
    tone: CityResidentSocialTone;
    inCooldown?: boolean;
    insistedPenalized?: boolean;
  };
  onInviteOuting: (
    residentId: string,
    mode: ParkOutingMode
  ) => {
    ok: boolean;
    message: string;
  };
  onInviteCohabitation?: (residentId: string) => {
    ok: boolean;
    message: string;
    speechLine?: string;
  };
  onBuyIceCream: (
    residentId: string,
    item: IceCreamMenuItem
  ) => {
    ok: boolean;
    message: string;
    speechLine?: string;
  };
  onStartIceCreamQuickGig?: (residentId: string) => {
    ok: boolean;
    message?: string;
  };
  onSelectIceCreamWorkGig?: (
    residentId: string,
    gig: WorkGig
  ) => {
    ok: boolean;
    message?: string;
  };
  onAbandonWorkEarly?: () => void;
}

const TONE_TABS: Array<{
  id: CityResidentSocialTone;
  label: string;
  emoji: string;
  activeCls: string;
}> = [
  {
    id: 'talk',
    label: 'Conversar',
    emoji: '💬',
    activeCls: 'bg-emerald-700 text-white',
  },
  {
    id: 'compliment',
    label: 'Elogiar',
    emoji: '🌟',
    activeCls: 'bg-sky-700 text-white',
  },
  {
    id: 'funny',
    label: 'Piada',
    emoji: '😂',
    activeCls: 'bg-amber-600 text-white',
  },
  {
    id: 'romantic',
    label: 'Paquera',
    emoji: '💘',
    activeCls: 'bg-pink-600 text-white',
  },
  {
    id: 'hostile',
    label: 'Rude',
    emoji: '💢',
    activeCls: 'bg-rose-700 text-white',
  },
];

const BOND_TONE_CLASSES = {
  sky: 'bg-sky-50 border-sky-200 text-sky-900',
  emerald: 'bg-emerald-50 border-emerald-200 text-emerald-900',
  amber: 'bg-amber-50 border-amber-200 text-amber-900',
  rose: 'bg-rose-50 border-rose-200 text-rose-900',
} as const;

export const ParkResidentModal: React.FC<ParkResidentModalProps> = ({
  isOpen,
  mode,
  resident,
  status,
  initialShowMenu = false,
  petName,
  coins,
  hasMarketDiscountBoost = false,
  energy = 100,
  careerXp = 0,
  isWorking,
  workStartTime,
  workDurationMs,
  workEndTime,
  activeWorkReward,
  activeWorkXp,
  activeWorkLabel,
  houseTier,
  adultMode,
  isOnOutingWithThisResident = false,
  isVisitingPlayerHome = false,
  onDismissHomeVisitor,
  interactionContext = 'park',
  presentation = 'full',
  onOpenFullInSocial,
  allResidents = [],
  households,
  onClose,
  onGreet,
  onSocialAction,
  onInviteOuting,
  onInviteCohabitation,
  onBuyIceCream,
  onStartIceCreamQuickGig,
  onSelectIceCreamWorkGig,
  onAbandonWorkEarly,
}) => {
  const [activeView, setActiveView] = useState<'profile' | 'menu' | 'work'>(
    initialShowMenu ? 'menu' : 'profile'
  );
  const [showFullSheet, setShowFullSheet] = useState<boolean>(presentation === 'full');
  const [hasInteractedInSession, setHasInteractedInSession] = useState<boolean>(false);
  const [dialogueExchange, setDialogueExchange] = useState<{
    playerLine: string;
    residentLine: string;
    deltas: Array<{ label: string; tone: 'up' | 'down' | 'warn' }>;
    seq: number;
  } | null>(null);
  const [socialTone, setSocialTone] = useState<CityResidentSocialTone>('talk');
  const [justPacifiedInSession, setJustPacifiedInSession] = useState<boolean>(false);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<{
    text: string;
    tone: 'ok' | 'warn';
  } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [sessionAgeRevealed, setSessionAgeRevealed] = useState<boolean>(() =>
    resident ? isResidentAgeRevealed(resident) : false
  );
  const sessionIdRef = useRef<string>('');
  const prevMetInSessionRef = useRef<boolean>(Boolean(resident?.hasMet));

  const { guard } = useMenuOpenGuard(
    isOpen,
    750,
    `${mode}:${presentation}:${resident?.id ?? ''}:${initialShowMenu ? 'menu' : 'profile'}`
  );
  const { guard: guardAbandonConfirm } = useMenuOpenGuard(
    isOpen && confirmAbandon,
    750
  );

  useEffect(() => {
    if (!isOpen) {
      sessionIdRef.current = '';
      setShowFullSheet(presentation === 'full');
      setHasInteractedInSession(false);
      setJustPacifiedInSession(false);
      setDialogueExchange(null);
      setSpeechBubble(null);
      setFeedbackBanner(null);
      setConfirmAbandon(false);
      return;
    }
    setNowMs(Date.now());
    setActiveView(
      initialShowMenu && status === 'at_cart' ? 'menu' : 'profile'
    );
    setShowFullSheet(presentation === 'full');
    setHasInteractedInSession(false);
    setJustPacifiedInSession(false);
    setDialogueExchange(null);
    setSocialTone('talk');
    setSpeechBubble(null);
    setFeedbackBanner(null);
    setConfirmAbandon(false);
  }, [isOpen, resident?.id, initialShowMenu, status, presentation]);

  useEffect(() => {
    if (!isOpen || !resident) return;
    if (sessionIdRef.current !== resident.id) {
      sessionIdRef.current = resident.id;
      prevMetInSessionRef.current = Boolean(resident.hasMet);
      setSessionAgeRevealed(isResidentAgeRevealed(resident));
      return;
    }
    if (!prevMetInSessionRef.current && resident.hasMet) {
      prevMetInSessionRef.current = true;
      setSessionAgeRevealed(isResidentAgeRevealed(resident));
    }
  }, [isOpen, resident]);

  useEffect(() => {
    if (!isOpen) return;
    if (resident?.role !== 'sorveteiro' && !isWorking) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, resident?.role, isWorking]);

  if (!isOpen || !resident) return null;

  const effectiveStatus: ResidentLocationStatus = status ?? 'at_home';
  const isCohabiting = Boolean(
    resident.cohabitation?.cohabiting || resident.futureHomeHouseId === 'house-1'
  );
  const isVendorAtCart = effectiveStatus === 'at_cart' && resident.role === 'sorveteiro';
  const isPresentInPark =
    effectiveStatus === 'at_cart' ||
    effectiveStatus === 'strolling_park' ||
    isOnOutingWithThisResident;
  const canInteractInPerson =
    isPresentInPark ||
    (interactionContext === 'neighbor_house' && effectiveStatus === 'at_home') ||
    (interactionContext === 'player_home' && (isCohabiting || isVisitingPlayerHome));
  const dayOffLabel = WEEKDAY_NAMES_PT[resident.dayOffWeekday];
  const currentWeekday = new Date().getDay();
  const isDayOffToday = currentWeekday === resident.dayOffWeekday;

  if (mode === 'cart_closed') {
    const knownVendor = resident.hasMet;
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#1B1612]/65 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-label="Carrinho de Sorvetes Fechado"
        onClick={guard((e) => {
          if (e.target === e.currentTarget) onClose();
        })}
      >
        <div className="w-full max-w-md bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden">
          <div className="px-5 py-4 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-pink-100 border border-pink-200 flex items-center justify-center text-xl">
                🍦
              </div>
              <div>
                <h2 className="font-display font-bold text-base text-[#2B2520]">
                  {ICE_CREAM_CART_META.title}
                </h2>
                <p className="text-[11px] text-[#6C6054]">
                  Atendimento fechado no momento
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={guard(onClose)}
              aria-label="Fechar"
              className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/70 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5 space-y-4 text-xs text-[#4C4239]">
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
              <div className="font-bold text-amber-950 text-sm">
                {!knownVendor
                  ? '⏰ Carrinho fechado no momento'
                  : isDayOffToday
                    ? `🏖️ Folga semanal de ${resident.name} hoje!`
                    : '⏰ Carrinho fora do horário de atendimento'}
              </div>
              <p className="leading-relaxed text-amber-900">
                {!knownVendor
                  ? 'Este carrinho atende das 09:00 às 18:00 (exceto na folga semanal). Encontre quem atende aqui pessoalmente no parque para conhecê-lo(a)!'
                  : isDayOffToday
                    ? `${resident.name} (sorveteiro deste bairro) tira folga toda ${dayOffLabel}. Volte em outro dia entre 09:00 e 18:00!`
                    : `${resident.name} atende neste carrinho diariamente das 09:00 às 18:00, exceto às ${dayOffLabel}s.`}
              </p>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-[#E5DDD0]">
              <div className="w-14 h-14 rounded-2xl bg-[#F5EFE6] border border-[#E5DDD0] flex items-center justify-center shrink-0">
                <ResidentPortrait resident={resident} isVendorOnDuty={false} size={52} />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-[#2B2520] text-sm truncate">
                  {knownVendor ? resident.name : '?????'}
                </div>
                <div className="text-[11px] text-[#6C6054]">
                  {knownVendor
                    ? `Sorveteiro do Parque · Folga: ${dayOffLabel}`
                    : 'Você ainda não conheceu este pet.'}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                  {!knownVendor
                    ? '🔒 Espécie, cargo e rotina ocultos (???)'
                    : effectiveStatus === 'strolling_park'
                      ? '🌳 Está passeando pelo parque agora!'
                      : '🏠 Aproveitando o descanso fora do expediente.'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={guard(onClose)}
              className="w-full py-2.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] font-bold text-xs hover:bg-[#3D352E] cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isMet = resident.hasMet;
  const isVendorRole = resident.role === 'sorveteiro';
  const vendorWorkCheck = canWorkWithIceCreamVendor(resident);
  const iceCreamCooldown = readIceCreamGigCooldown(nowMs);
  const earlyPayout = computeEarlyAbandonPayout({
    nowMs,
    workStartTime,
    workDurationMs,
    workEndTime,
    activeWorkReward,
    activeWorkXp,
  });

  const friendshipStage = getFriendshipStage(resident);
  const romanceStage = getRomanceStage(resident);
  const hostilityStage = getHostilityStage(resident);
  const complementaryBonds = getComplementaryBonds(resident);
  const personality = getResidentPersonality(resident);
  const baseAgeInfo = getResidentAgeDisplay(resident);
  const ageDecade = Math.floor(baseAgeInfo.age / 10) * 10;
  const stableAgeInfo = !resident.hasMet
    ? baseAgeInfo
    : sessionAgeRevealed
      ? {
          age: baseAgeInfo.age,
          revealed: true,
          approx: false,
          shortLabel: `${baseAgeInfo.age} anos`,
          detailLabel: `${baseAgeInfo.age} anos`,
        }
      : {
          age: baseAgeInfo.age,
          revealed: false,
          approx: true,
          shortLabel: `~${ageDecade}+ anos`,
          detailLabel: `Faixa dos ${ageDecade} anos (aproxime o vínculo para saber a idade exata)`,
        };
  const cohabStatus = getCohabitationStatus(resident, houseTier);
  const cohabInviteCheck = canInviteCohabitation(resident, houseTier, allResidents);
  const outingCheck = canInviteResidentForOuting(
    resident,
    effectiveStatus,
    'outing',
    isWorking
  );
  const dateCheck = canInviteResidentForOuting(
    resident,
    effectiveStatus,
    'date',
    isWorking
  );

  const buildExchangeDeltaPills = (axisDeltas?: {
    friendship: number;
    romance: number;
    hostility: number;
  }) => {
    const pills: Array<{ label: string; tone: 'up' | 'down' | 'warn' }> = [];
    if (!axisDeltas) return pills;
    if (axisDeltas.friendship !== 0) {
      pills.push({
        label: `${axisDeltas.friendship > 0 ? '+' : ''}${axisDeltas.friendship} Amizade`,
        tone: axisDeltas.friendship > 0 ? 'up' : 'down',
      });
    }
    if (axisDeltas.romance !== 0) {
      pills.push({
        label: `${axisDeltas.romance > 0 ? '+' : ''}${axisDeltas.romance} Romance`,
        tone: axisDeltas.romance > 0 ? 'up' : 'down',
      });
    }
    if (axisDeltas.hostility !== 0) {
      pills.push({
        label: `${axisDeltas.hostility > 0 ? '+' : ''}${axisDeltas.hostility} Atrito`,
        tone: axisDeltas.hostility < 0 ? 'up' : 'warn',
      });
    }
    return pills;
  };

  const handleGreetClick = () => {
    const res = onGreet(resident.id);
    setHasInteractedInSession(true);
    setSpeechBubble(res.speechLine);
    setDialogueExchange((prev) => ({
      playerLine: res.playerLine ?? `Oi, ${resident.hasMet ? resident.name : 'tudo bem?'}`,
      residentLine: res.speechLine,
      deltas: buildExchangeDeltaPills(res.axisDeltas),
      seq: (prev?.seq ?? 0) + 1,
    }));
    if (res.inCooldown) {
      setFeedbackBanner({
        text: res.insistedPenalized
          ? res.message ?? `${resident.name} se irritou com a insistência durante a pausa.`
          : `${resident.name} acenou de leve, mas preferiu não estender a conversa agora.`,
        tone: 'warn',
      });
      return;
    }
    setFeedbackBanner({
      text: res.firstContact
        ? `✨ Primeiro contato! Identidade e ações desbloqueadas.`
        : `👋 Vocês cumprimentaram ${resident.name}!`,
      tone: 'ok',
    });
  };

  const handleSocialClick = (actionId: CityResidentSocialActionId) => {
    const res = onSocialAction(resident.id, actionId);
    setHasInteractedInSession(true);
    if (actionId === 'talk_apologize' || (res.axisDeltas && res.axisDeltas.hostility < 0)) {
      setJustPacifiedInSession(true);
    }
    setSpeechBubble(res.speechLine);
    setDialogueExchange((prev) => ({
      playerLine: res.playerLine ?? `Você & ${petName} puxaram conversa...`,
      residentLine: res.speechLine,
      deltas: buildExchangeDeltaPills(res.axisDeltas),
      seq: (prev?.seq ?? 0) + 1,
    }));
    setFeedbackBanner({
      text: res.message,
      tone: res.ok && res.tone !== 'hostile' ? 'ok' : 'warn',
    });
  };

  const handleInviteClick = (inviteMode: ParkOutingMode) => {
    const res = onInviteOuting(resident.id, inviteMode);
    if (!res.ok) {
      setFeedbackBanner({
        text: res.message,
        tone: 'warn',
      });
    }
  };

  const handleInviteCohabitationClick = () => {
    if (!onInviteCohabitation) {
      setFeedbackBanner({
        text: cohabInviteCheck.reason ?? 'Convite disponível na cidade ou em casa.',
        tone: 'warn',
      });
      return;
    }
    const res = onInviteCohabitation(resident.id);
    if (res.speechLine) setSpeechBubble(res.speechLine);
    setFeedbackBanner({
      text: res.message,
      tone: res.ok ? 'ok' : 'warn',
    });
  };

  const handleBuyClick = (item: IceCreamMenuItem) => {
    const res = onBuyIceCream(resident.id, item);
    if (res.speechLine) setSpeechBubble(res.speechLine);
    setFeedbackBanner({
      text: res.message,
      tone: res.ok ? 'ok' : 'warn',
    });
  };

  const handleStartIceGigClick = () => {
    if (!onStartIceCreamQuickGig) return;
    const res = onStartIceCreamQuickGig(resident.id);
    if (!res.ok && res.message) {
      setFeedbackBanner({ text: res.message, tone: 'warn' });
    }
  };

  const handleSelectIceShiftClick = (gig: WorkGig) => {
    if (!onSelectIceCreamWorkGig) return;
    const res = onSelectIceCreamWorkGig(resident.id, gig);
    if (!res.ok && res.message) {
      setFeedbackBanner({ text: res.message, tone: 'warn' });
    }
  };

  const actionsForTone = RESIDENT_SOCIAL_ACTIONS.filter(
    (a) => a.tone === socialTone && isSocialActionUnlockedForRelationship(resident, a)
  );
  const showTabsBar = isVendorAtCart || (isVendorRole && isMet);

  if (presentation === 'compact' && activeView === 'profile' && !showFullSheet) {
    const dominantRel = (() => {
      if (!isMet) {
        return {
          label: 'Afinidade · ???',
          valueText: '???/100',
          pct: 0,
          barCls: 'bg-slate-400',
          trackCls: 'bg-[#E5DDD0]',
          textCls: 'text-[#6C6054]',
        };
      }
      if (
        resident.relationship.hostility >= 45 &&
        resident.relationship.hostility > resident.relationship.friendship &&
        resident.relationship.hostility > resident.relationship.romance
      ) {
        return {
          label: `💢 Atrito · ${hostilityStage.label}`,
          valueText: `${resident.relationship.hostility}/100`,
          pct: resident.relationship.hostility,
          barCls: 'bg-rose-600',
          trackCls: 'bg-rose-100',
          textCls: 'text-rose-900',
        };
      }
      if (
        resident.relationship.romance >= 20 &&
        resident.relationship.romance >= resident.relationship.friendship
      ) {
        return {
          label: `💘 Romance · ${romanceStage.label}`,
          valueText: `${resident.relationship.romance}/100`,
          pct: resident.relationship.romance,
          barCls: 'bg-pink-500',
          trackCls: 'bg-pink-100',
          textCls: 'text-pink-900',
        };
      }
      return {
        label: `💛 Afinidade · ${friendshipStage.label}`,
        valueText: `${resident.relationship.friendship}/100`,
        pct: resident.relationship.friendship,
        barCls: 'bg-emerald-600',
        trackCls: 'bg-emerald-100',
        textCls: 'text-emerald-900',
      };
    })();

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1B1612]/55 backdrop-blur-xs safe-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label={isMet ? `Conversa com ${resident.name}` : 'Pet desconhecido'}
        onClick={guard((e) => {
          if (e.target === e.currentTarget) onClose();
        })}
      >
        <div className="w-full max-w-xl max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1rem)] bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
          {/* Top Bar: Clickable Avatar (opens Ficha) + Clean Name + Dominant Affinity Bar */}
          <div className="px-3.5 sm:px-4 py-3 bg-[#F5EFE6] border-b border-[#E5DDD0] space-y-2.5 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={guard(() => setShowFullSheet(true))}
                title="Clique na foto para abrir a ficha completa"
                aria-label={`Abrir ficha de ${isMet ? resident.name : 'morador'}`}
                className="relative w-14 h-14 rounded-2xl bg-white border-2 border-emerald-400/70 hover:border-emerald-600 hover:scale-[1.03] transition-all flex items-center justify-center shrink-0 shadow-xs cursor-pointer group"
              >
                <ResidentPortrait
                  resident={resident}
                  isVendorOnDuty={isVendorAtCart}
                  size={50}
                />
                <span className="absolute -bottom-1.5 px-1.5 py-0.2 rounded-full bg-[#2B2520] text-[#FAF7F2] text-[8.5px] font-bold tracking-wide shadow-xs group-hover:bg-emerald-700 transition-colors">
                  Ficha
                </span>
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                    {isMet ? resident.name : '?????'}
                  </h2>
                  {dialogueExchange && dialogueExchange.deltas.length > 0 && (
                    <div
                      key={dialogueExchange.seq}
                      className="flex items-center gap-1 flex-wrap justify-end shrink-0"
                    >
                      {dialogueExchange.deltas.map((d, idx) => (
                        <span
                          key={idx}
                          className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold tabular-nums animate-bounce ${
                            d.tone === 'up'
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : d.tone === 'warn'
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}
                          style={{ animationIterationCount: 1, animationDuration: '0.45s' }}
                        >
                          {d.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Clear Top Affinity Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className={`font-bold truncate ${dominantRel.textCls}`}>
                      {dominantRel.label}
                    </span>
                    <span className="font-bold text-[#2B2520] tabular-nums shrink-0">
                      {dominantRel.valueText}
                    </span>
                  </div>
                  <div className={`h-2 w-full rounded-full overflow-hidden ${dominantRel.trackCls}`}>
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${dominantRel.barCls}`}
                      style={{ width: `${Math.max(0, Math.min(100, dominantRel.pct))}%` }}
                    />
                  </div>
                  {isMet && (
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#6C6054]">
                      <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5">
                        <span className="tabular-nums">
                          💛 Amizade <strong className="text-[#2B2520]">{resident.relationship.friendship}</strong>
                        </span>
                        <span className="tabular-nums">
                          💘 Romance <strong className="text-[#2B2520]">{resident.relationship.romance}</strong>
                        </span>
                        <span className="tabular-nums">
                          💢 Atrito <strong className="text-[#2B2520]">{resident.relationship.hostility}</strong>
                        </span>
                      </div>
                      {adultMode && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9px] font-bold shrink-0">
                          +18
                        </span>
                      )}
                    </div>
                  )}
                  {isMet && (resident.relationship.hostility > 0 || justPacifiedInSession) && (() => {
                    const calmPct = Math.max(0, Math.min(100, 100 - resident.relationship.hostility));
                    return (
                      <div className="pt-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2 text-[10px]">
                          <span className="font-semibold text-amber-900 truncate">
                            {calmPct >= 100 ? '🕊️ Apaziguando · Clima em paz!' : '🕊️ Apaziguando clima'}
                          </span>
                          <span className="font-bold tabular-nums text-[#2B2520] shrink-0">
                            {calmPct}%
                          </span>
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#E5DDD0] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              calmPct >= 75
                                ? 'bg-emerald-500'
                                : calmPct >= 40
                                  ? 'bg-amber-500'
                                  : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.max(4, calmPct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>

          {/* Scrollable Body: Visible Dialogue Exchange + Actions Side-by-Side on Wide/Foldable or Stacked on Narrow */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
              {/* Dialogue Exchange Area */}
              <div className="sm:col-span-5 space-y-2">
                <div className="p-3 rounded-2xl bg-white border border-[#DFD5C5] shadow-xs space-y-2.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#8C7E6E]">
                    💬 Troca de Falas
                  </div>
                  {dialogueExchange ? (
                    <div className="space-y-2">
                      <div className="p-2.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs leading-snug">
                        <div className="text-[10px] font-bold text-amber-300 mb-0.5">
                          Você & {petName}
                        </div>
                        “{dialogueExchange.playerLine}”
                      </div>
                      <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-[#2B2520] text-xs leading-snug">
                        <div className="text-[10px] font-bold text-emerald-800 mb-0.5">
                          {isMet ? resident.name : 'Pet Misterioso'}
                        </div>
                        “{dialogueExchange.residentLine}”
                      </div>
                    </div>
                  ) : speechBubble ? (
                    <div className="p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-[#2B2520] text-xs leading-snug">
                      <div className="text-[10px] font-bold text-emerald-800 mb-0.5">
                        {isMet ? resident.name : 'Pet Misterioso'}
                      </div>
                      “{speechBubble}”
                    </div>
                  ) : (
                    <p className="text-xs text-[#6C6054] leading-relaxed">
                      {!isMet
                        ? `Cumprimente para descobrir quem é e puxar assunto junto com ${petName}.`
                        : `Escolha uma abordagem para conversar com ${resident.name} e acompanhar a reação imediata aqui.`}
                    </p>
                  )}

                  {feedbackBanner && (
                    <div
                      className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-bold border ${
                        feedbackBanner.tone === 'ok'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-300 text-amber-900'
                      }`}
                    >
                      {feedbackBanner.text}
                    </div>
                  )}
                </div>
              </div>

              {/* Conversation Actions Area */}
              <div className="sm:col-span-7 space-y-2.5 min-w-0">
                {!canInteractInPerson ? (
                  <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950">
                    {!isMet
                      ? 'Encontre este pet no Parque ou visitando sua casa para cumprimentar pessoalmente.'
                      : `${resident.name} não está ao seu lado agora.`}
                  </div>
                ) : !isMet ? (
                  <button
                    type="button"
                    onClick={guard(handleGreetClick)}
                    className="w-full py-3 px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Hand className="w-4 h-4" />
                    👋 Cumprimentar
                  </button>
                ) : (
                  <div className="space-y-2">
                    {(!hasInteractedInSession || isVendorAtCart) && (
                      <div className="flex flex-wrap gap-1.5">
                        {!hasInteractedInSession && (
                          <button
                            type="button"
                            onClick={guard(handleGreetClick)}
                            className="flex-1 min-w-[120px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer text-center"
                          >
                            👋 Cumprimentar
                          </button>
                        )}
                        {isVendorAtCart && (
                          <button
                            type="button"
                            onClick={guard(() => setActiveView('menu'))}
                            className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <IceCream className="w-3.5 h-3.5" />
                            🍦 Sorvetes
                          </button>
                        )}
                      </div>
                    )}

                    {/* 5 Progressive Social Category Tabs */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                      {TONE_TABS.map((tab) => {
                        const active = socialTone === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={guard(() => setSocialTone(tab.id))}
                            className={`px-1.5 py-1.5 rounded-xl text-[10px] sm:text-[10.5px] font-bold transition-colors cursor-pointer truncate ${
                              active
                                ? tab.activeCls
                                : 'bg-[#EFE8DC] text-[#4C4239] hover:bg-[#E5DDD0]'
                            }`}
                          >
                            {tab.emoji} {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Unlocked sub-options for selected category */}
                    <div className="grid grid-cols-1 gap-1.5">
                      {actionsForTone.length === 0 ? (
                        <div className="px-3 py-2.5 rounded-xl bg-white border border-[#E5DDD0] text-[11px] text-[#6C6054]">
                          O clima atual entre vocês não favorece essa abordagem agora.
                        </div>
                      ) : (
                        actionsForTone.map((act) => {
                          const isCurtir = act.id === 'romantic_curtir_a_dois';
                          return (
                            <button
                              key={act.id}
                              type="button"
                              onClick={guard(() => handleSocialClick(act.id))}
                              className={`w-full px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                isCurtir
                                  ? 'bg-gradient-to-r from-rose-50 to-pink-100 border-pink-300 hover:from-rose-100 hover:to-pink-200 text-pink-950 shadow-xs'
                                  : socialTone === 'hostile'
                                    ? 'bg-rose-50/70 border-rose-200 hover:bg-rose-100 text-rose-950'
                                    : socialTone === 'romantic'
                                      ? 'bg-pink-50/70 border-pink-200 hover:bg-pink-100 text-pink-950'
                                      : socialTone === 'funny'
                                        ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-100 text-amber-950'
                                        : socialTone === 'compliment'
                                          ? 'bg-sky-50/70 border-sky-200 hover:bg-sky-100 text-sky-950'
                                          : 'bg-white border-[#DFD5C5] hover:bg-[#EFE8DC] text-[#2B2520]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold flex items-center gap-1.5">
                                  <span>
                                    {act.emoji} {act.label}
                                  </span>
                                </div>
                                <div className="text-[10px] opacity-85 truncate">
                                  {act.description}
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pinned Footer with Clear "Tchau" Action */}
          <div className="px-3.5 sm:px-4 py-2.5 bg-[#F5EFE6] border-t border-[#E5DDD0] flex flex-wrap items-center gap-2 shrink-0">
            {isVisitingPlayerHome && onDismissHomeVisitor && (
              <button
                type="button"
                onClick={guard(() => {
                  onDismissHomeVisitor();
                  onClose();
                })}
                className="flex-1 min-w-[130px] py-2 px-3 rounded-xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-950 text-xs font-bold cursor-pointer"
              >
                🏡 Encerrar Visita
              </button>
            )}
            <button
              type="button"
              onClick={guard(onClose)}
              className="flex-1 min-w-[120px] py-2.5 px-4 rounded-xl bg-[#2B2520] hover:bg-[#3D352E] text-[#FAF7F2] text-xs sm:text-sm font-bold cursor-pointer shadow-xs"
            >
              👋 Tchau
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#1B1612]/65 backdrop-blur-xs safe-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={isMet ? `Ficha de ${resident.name}` : 'Ficha de pet desconhecido'}
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onClose();
      })}
    >
      <div className="w-full max-w-xl max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1rem)] bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-16 h-16 rounded-2xl bg-white border border-[#DFD5C5] flex items-center justify-center shrink-0 shadow-xs">
              <ResidentPortrait
                resident={resident}
                isVendorOnDuty={isVendorAtCart}
                size={60}
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display font-bold text-lg text-[#2B2520] truncate">
                  {isMet ? resident.name : '?????'}
                </h2>
                <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-[#E9E0D1] text-[#4C4239]">
                  {isMet
                    ? `🐾 ${resident.appearance.speciesLabel} · ${resident.gender === 'feminino' ? 'Vizinha' : 'Vizinho'}`
                    : '🐾 Espécie: ???'}
                </span>
                <span
                  title={stableAgeInfo.detailLabel}
                  className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-amber-50 text-amber-900 border border-amber-200 tabular-nums"
                >
                  🎂 {isMet ? stableAgeInfo.shortLabel : 'Idade: ???'}
                </span>
                {isMet && (
                  <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-[#EFE8DC] text-[#4C4239] border border-[#DFD5C5]">
                    {personality.emoji} {personality.label}
                  </span>
                )}
                {isMet && isVendorRole && (
                  <span className="px-2 py-0.5 rounded-lg text-[10.5px] font-bold bg-pink-100 text-pink-800 border border-pink-200">
                    🍦 Sorveteiro
                  </span>
                )}
              </div>
              <p className="text-xs text-[#5C5044] mt-0.5 truncate">
                {!isMet
                  ? '📍 Cargo e rotina: ???'
                  : isOnOutingWithThisResident
                    ? '🌟 Em passeio / encontro no Parque com você!'
                    : getResidentStatusLabel(resident, effectiveStatus)}
              </p>
              <p className="text-[11px] text-[#7A6E61] mt-0.5">
                Folga: <strong>{isMet ? dayOffLabel : '???'}</strong> ·{' '}
                <span className="text-emerald-800 font-semibold">
                  {isMet ? getRelationshipTierLabel(resident) : 'Desconhecido'}
                </span>
                {isMet && !stableAgeInfo.revealed && (
                  <span className="text-[#8C7E6E]">
                    {' '}
                    · {stableAgeInfo.detailLabel}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {presentation === 'compact' && (
              <button
                type="button"
                onClick={guard(() => {
                  setActiveView('profile');
                  setShowFullSheet(false);
                })}
                className="px-2.5 py-1.5 rounded-xl bg-[#2B2520] hover:bg-[#3D352E] text-[#FAF7F2] text-[11px] font-bold cursor-pointer inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Conversa
              </button>
            )}
            <button
              type="button"
              onClick={guard(onClose)}
              aria-label="Tchau"
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-[#4C4239] hover:text-[#2B2520] bg-[#E5DDD0]/60 hover:bg-[#E5DDD0] cursor-pointer shrink-0"
            >
              👋 Tchau
            </button>
          </div>
        </div>

        {/* Sub-tabs for Ice Cream Cart & Sorveteria Work */}
        {showTabsBar && (
          <div className="px-5 pt-2.5 pb-2 bg-[#FAF7F2] border-b border-[#EFE8DC] flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={guard(() => setActiveView('profile'))}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                activeView === 'profile'
                  ? 'bg-[#2B2520] text-[#FAF7F2]'
                  : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              Ficha &amp; Social
            </button>
            {isVendorAtCart && (
              <button
                type="button"
                onClick={guard(() => setActiveView('menu'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  activeView === 'menu'
                    ? 'bg-pink-600 text-white shadow-xs'
                    : 'bg-pink-50 text-pink-900 border border-pink-200 hover:bg-pink-100'
                }`}
              >
                <IceCream className="w-3.5 h-3.5" />
                Cardápio
              </button>
            )}
            {isVendorRole && isMet && (
              <button
                type="button"
                onClick={guard(() => setActiveView('work'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                  activeView === 'work'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : vendorWorkCheck.unlocked
                      ? 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                      : 'bg-[#EFE8DC] text-[#6C6054] hover:bg-[#E5DDD0]'
                }`}
              >
                {vendorWorkCheck.unlocked ? (
                  <Briefcase className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                Trabalho Sorveteria
              </button>
            )}
            <div className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-amber-800 tabular-nums">
              <Coins className="w-3.5 h-3.5 text-amber-600" />
              {coins}
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {speechBubble && (
            <div className="p-3.5 rounded-2xl bg-white border-2 border-[#DFD5C5] shadow-xs text-xs text-[#2B2520] leading-relaxed">
              <span className="font-bold text-emerald-800">
                {isMet ? resident.name : 'Pet Misterioso'}:{' '}
              </span>
              “{speechBubble}”
            </div>
          )}

          {feedbackBanner && (
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                feedbackBanner.tone === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
              }`}
            >
              {feedbackBanner.text}
            </div>
          )}

          {activeView === 'profile' ? (
            <>
              {!isMet && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-xs text-amber-950 flex items-start gap-2.5">
                  <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="font-bold">Você ainda não conheceu este pet.</p>
                    <p className="text-[11px] text-amber-900 leading-snug">
                      Encontre-o(a) pessoalmente no parque ou na cidade e toque em “Cumprimentar” para revelar sua identidade, cargo, rotina e relacionamentos.
                    </p>
                  </div>
                </div>
              )}

              {/* 1. Eixos Principais de Relacionamento */}
              <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2B2520] flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-600" />
                    Relacionamento
                  </span>
                  <span className="text-[11px] font-semibold text-[#6C6054]">
                    {isMet
                      ? `${resident.greetCount} cumpr. · ${(resident.socialStats?.outingCount ?? 0) + (resident.socialStats?.dateCount ?? 0)} saídas`
                      : 'Ainda não apresentados'}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {/* Amizade */}
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-900 inline-flex items-center gap-1.5">
                        <Smile className="w-3.5 h-3.5 text-emerald-700" />
                        {isMet
                          ? `Amizade · ${friendshipStage.emoji} ${friendshipStage.label}`
                          : 'Amizade · ???'}
                      </span>
                      <span className="font-bold text-[#2B2520] tabular-nums">
                        {isMet ? `${resident.relationship.friendship}/100` : '???/100'}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-emerald-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: isMet ? `${resident.relationship.friendship}%` : '0%' }}
                      />
                    </div>
                  </div>

                  {/* Romance */}
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-pink-900 inline-flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-pink-600" />
                        {isMet
                          ? `Romance · ${romanceStage.emoji} ${romanceStage.label}`
                          : 'Romance · ???'}
                      </span>
                      <span className="font-bold text-[#2B2520] tabular-nums">
                        {isMet ? `${resident.relationship.romance}/100` : '???/100'}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-pink-100 overflow-hidden">
                      <div
                        className="h-full bg-pink-500 rounded-full transition-all duration-300"
                        style={{ width: isMet ? `${resident.relationship.romance}%` : '0%' }}
                      />
                    </div>
                    <div className="pt-0.5 flex items-center gap-1.5 text-[10.5px] text-[#5C5044]">
                      <Home className="w-3 h-3 text-amber-700 shrink-0" />
                      <span>
                        {isMet
                          ? cohabStatus.statusLabel
                          : 'Requisitos ocultos até conhecer este pet (???).'}
                      </span>
                    </div>
                  </div>

                  {/* Negativo / Hostilidade */}
                  <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-rose-900 inline-flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-rose-600" />
                        {isMet
                          ? `Negativo / Hostilidade · ${hostilityStage.emoji} ${hostilityStage.label}`
                          : 'Negativo / Hostilidade · ???'}
                      </span>
                      <span className="font-bold text-[#2B2520] tabular-nums">
                        {isMet ? `${resident.relationship.hostility}/100` : '???/100'}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-rose-100 overflow-hidden">
                      <div
                        className="h-full bg-rose-600 rounded-full transition-all duration-300"
                        style={{ width: isMet ? `${resident.relationship.hostility}%` : '0%' }}
                      />
                    </div>
                    {isMet && (resident.relationship.hostility > 0 || justPacifiedInSession) && (() => {
                      const calmPct = Math.max(0, Math.min(100, 100 - resident.relationship.hostility));
                      return (
                        <div className="pt-1 space-y-1">
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="font-semibold text-amber-900">
                              {calmPct >= 100 ? '🕊️ Apaziguando · Clima em paz!' : '🕊️ Apaziguando clima'}
                            </span>
                            <span className="font-bold tabular-nums text-[#2B2520]">
                              {calmPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[#E5DDD0] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                calmPct >= 75
                                  ? 'bg-emerald-500'
                                  : calmPct >= 40
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                              }`}
                              style={{ width: `${Math.max(4, calmPct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* 2. Vínculos Complementares Dinâmicos */}
                <div className="pt-1 border-t border-[#EFE8DC] space-y-2">
                  <div className="text-[11.5px] font-bold text-[#2B2520] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-700" />
                    Vínculos Complementares Dinâmicos
                  </div>
                  {!isMet ? (
                    <p className="text-[11px] text-[#7A6E61] leading-snug">
                      🔒 Vínculos ocultos até o primeiro contato pessoal (???).
                    </p>
                  ) : complementaryBonds.length === 0 ? (
                    <p className="text-[11px] text-[#7A6E61] leading-snug">
                      Nenhum vínculo complementar ativo ainda. Conversas de trabalho/bico, desabafos, passeios, brincadeiras competitivas ou rixas desbloqueiam rótulos especiais aqui.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {complementaryBonds.map((bond) => (
                        <div
                          key={bond.id}
                          className={`px-2.5 py-2 rounded-xl border text-[11px] ${BOND_TONE_CLASSES[bond.tone]}`}
                        >
                          <div className="font-bold">
                            {bond.emoji} {bond.label}
                          </div>
                          <div className="text-[10px] opacity-85 mt-0.5 leading-snug">
                            {bond.description}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* 2B. Residência, Vínculo Doméstico & Escala de Trabalho */}
              {(() => {
                const houseMeta = CITY_HOUSES.find(
                  (h) => h.id === resident.futureHomeHouseId
                );
                const housemates = allResidents.filter(
                  (r) =>
                    r.futureHomeHouseId === resident.futureHomeHouseId &&
                    r.id !== resident.id
                );
                const houseInfo = households?.[resident.futureHomeHouseId];
                const bondType =
                  houseInfo?.bondType ?? resident.householdBond?.bondType ?? null;
                const allMatesMet =
                  housemates.length > 0 && housemates.every((m) => m.hasMet);
                const bondMeta = bondType ? HOUSEHOLD_BOND_META[bondType] : null;
                const bondLabel =
                  bondType && housemates.length > 0
                    ? getHouseholdBondLabel(bondType, [resident, ...housemates])
                    : resident.householdBond?.bondLabel ?? null;

                return (
                  <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] space-y-2.5">
                    <div className="text-xs font-bold text-[#2B2520] flex items-center gap-1.5">
                      <Home className="w-4 h-4 text-amber-700" />
                      Residência &amp; Escala de Trabalho
                    </div>
                    {!isMet ? (
                      <div className="text-[11px] text-[#7A6E61] space-y-1">
                        <p>🏠 Residência e colegas de casa: ??? (oculto até conhecer)</p>
                        <p>💼 Local e escala de trabalho: ??? (oculto até conhecer)</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] space-y-1">
                          <div className="text-[11px] font-bold text-[#2B2520] flex items-center gap-1">
                            <Briefcase className="w-3.5 h-3.5 text-amber-700" />
                            <span>
                              {resident.workSchedule?.venueLabel ??
                                (isVendorRole ? 'Parque Municipal' : 'Bairro')}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#4C4239] font-semibold">
                            {resident.workSchedule?.occupationLabel ??
                              resident.futureJobMeta.occupationLabel}
                          </div>
                          <div className="text-[10.5px] text-[#6C6054]">
                            ⏰ {resident.workSchedule?.scheduleSummary ?? '09h–18h'} · Folga:{' '}
                            <strong>{dayOffLabel}</strong>
                          </div>
                        </div>

                        <div className="p-2.5 rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] space-y-1">
                          <div className="text-[11px] font-bold text-[#2B2520] flex items-center gap-1">
                            <Home className="w-3.5 h-3.5 text-emerald-700" />
                            <span>
                              {isCohabiting
                                ? `Nº 101 · Casa do ${petName}`
                                : houseMeta
                                  ? `${houseMeta.number} · ${houseMeta.sizeLabel}`
                                  : 'Residência do Bairro'}
                            </span>
                          </div>
                          {isCohabiting ? (
                            <p className="text-[10.5px] font-semibold text-emerald-800">
                              🏡 Morando junto com você e o {petName}!
                            </p>
                          ) : housemates.length === 0 ? (
                            <p className="text-[10.5px] text-[#6C6054]">
                              Mora sozinho(a) neste lote (capacidade para{' '}
                              {houseMeta?.maxCapacity ?? 1} pet).
                            </p>
                          ) : (
                            <div className="space-y-1">
                              <div className="text-[10.5px] text-[#4C4239]">
                                Divide casa com:{' '}
                                <strong>
                                  {housemates
                                    .map((m) => (m.hasMet ? m.name : '?????'))
                                    .join(', ')}
                                </strong>
                              </div>
                              {allMatesMet && bondMeta && bondLabel ? (
                                <div className="text-[10.5px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2 py-1">
                                  <span className="font-bold">
                                    {bondMeta.emoji} {bondLabel}
                                  </span>{' '}
                                  — {bondMeta.description}
                                </div>
                              ) : (
                                <div className="text-[10px] text-[#7A6E61]">
                                  🔒 Vínculo interno oculto até conhecer quem divide esta casa (???).
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* 3. Convites para Sair / Rolê e Encontro */}
              {isMet && (
                <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#2B2520] flex items-center gap-1.5">
                      <CalendarHeart className="w-4 h-4 text-pink-600" />
                      Convites para o Parque Municipal
                    </span>
                    {isOnOutingWithThisResident && (
                      <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 text-[10.5px] font-bold">
                        Em passeio agora
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={guard(() => handleInviteClick('outing'))}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border text-left transition-colors cursor-pointer ${
                        outingCheck.ok && !isOnOutingWithThisResident
                          ? 'bg-emerald-700 border-emerald-800 text-white hover:bg-emerald-800 shadow-xs'
                          : 'bg-[#FAF7F2] border-[#DFD5C5] text-[#6C6054] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span>🎉 Convidar para Sair / Rolê</span>
                        {!outingCheck.ok && <Lock className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                      <div className="text-[10px] font-normal opacity-90 mt-0.5">
                        {isOnOutingWithThisResident
                          ? 'Já está no parque com você'
                          : outingCheck.ok
                            ? 'Ir ao parque tomar sorvete, trilha ou bancos'
                            : 'Requer Colega (Amizade ≥ 25)'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={guard(() => handleInviteClick('date'))}
                      className={`px-3 py-2.5 rounded-xl text-xs font-bold border text-left transition-colors cursor-pointer ${
                        dateCheck.ok && !isOnOutingWithThisResident
                          ? 'bg-pink-600 border-pink-700 text-white hover:bg-pink-700 shadow-xs'
                          : 'bg-[#FAF7F2] border-[#DFD5C5] text-[#6C6054] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span>💘 Convidar para Encontro</span>
                        {!dateCheck.ok && <Lock className="w-3.5 h-3.5 shrink-0" />}
                      </div>
                      <div className="text-[10px] font-normal opacity-90 mt-0.5">
                        {isOnOutingWithThisResident
                          ? 'Já está no parque com você'
                          : dateCheck.ok
                            ? 'Encontro romântico no Parque Municipal'
                            : 'Requer Paquera (Romance ≥ 10)'}
                      </div>
                    </button>
                  </div>
                  {/* Morar Junto na Casa do Pitoco (Casa Nv. 3+ & Namorado(a)/Cônjuge) */}
                  <div className="pt-1 border-t border-[#EFE8DC]">
                    {isCohabiting ? (
                      <div className="w-full px-3 py-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-bold flex items-center justify-between gap-2">
                        <span>🏡 Morando juntos na Casa do {petName}</span>
                        <span className="text-[10.5px] font-semibold text-emerald-800">
                          Nº 101 · Casa Nv. {houseTier + 1}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={guard(handleInviteCohabitationClick)}
                        className={`w-full px-3 py-2.5 rounded-xl text-xs font-bold border text-left transition-colors cursor-pointer ${
                          cohabInviteCheck.ok
                            ? 'bg-amber-600 border-amber-700 text-white hover:bg-amber-700 shadow-xs'
                            : 'bg-[#FAF7F2] border-[#DFD5C5] text-[#6C6054] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span>🏡 Convidar para Morar Junto</span>
                          {!cohabInviteCheck.ok && <Lock className="w-3.5 h-3.5 shrink-0" />}
                        </div>
                        <div className="text-[10px] font-normal opacity-90 mt-0.5">
                          {cohabInviteCheck.ok
                            ? `Convidar ${resident.name} para viver na Casa do ${petName}!`
                            : cohabInviteCheck.reason}
                        </div>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 4. Ações Sociais Contextualizadas */}
              <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[#2B2520] flex items-center gap-1.5">
                    <MessageCircleHeart className="w-4 h-4 text-emerald-700" />
                    Interações Sociais
                  </span>
                  {adultMode && isMet && (
                    <span className="px-2 py-0.5 rounded-lg bg-rose-100 border border-rose-300 text-rose-800 text-[10px] font-bold">
                      Modo +18 integrado
                    </span>
                  )}
                </div>

                {/* Personalidade & Preferências */}
                {isMet && (
                  <div className="p-3 rounded-xl bg-[#FAF7F2] border border-[#EFE8DC] space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11.5px] font-bold text-[#2B2520]">
                        {personality.emoji} Personalidade: {personality.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5C5044] leading-snug">
                      {personality.bioHint}
                    </p>
                    <div className="flex flex-wrap gap-1 pt-0.5 text-[10px] font-semibold">
                      {personality.jokesPreference === 'loves' && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                          😂 Ama piadas
                        </span>
                      )}
                      {personality.jokesPreference === 'dislikes' && (
                        <span className="px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">
                          😐 Detesta piadas
                        </span>
                      )}
                      {personality.directFlirtPreference === 'loves' && (
                        <span className="px-1.5 py-0.5 rounded bg-pink-100 text-pink-900">
                          💘 Curte paquera direta
                        </span>
                      )}
                      {personality.directFlirtPreference === 'dislikes' && (
                        <span className="px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">
                          💔 Aversão a cantada pronta
                        </span>
                      )}
                      {personality.deepTalkPreference === 'loves' && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-900">
                          🫂 Gosta de papo profundo
                        </span>
                      )}
                      {personality.deepTalkPreference === 'dislikes' && (
                        <span className="px-1.5 py-0.5 rounded bg-stone-200 text-stone-700">
                          🫥 Evita desabafos
                        </span>
                      )}
                      {personality.gossipStance === 'loves' && (
                        <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-900">
                          🗣️ Ama fofoca sempre
                        </span>
                      )}
                      {personality.gossipStance === 'hates' && (
                        <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-900">
                          🚫 Detesta fofoca
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {!canInteractInPerson ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-950 flex items-start gap-2">
                    <Briefcase className="w-4 h-4 shrink-0 text-amber-700 mt-0.5" />
                    <span>
                      {!isMet
                        ? 'Você ainda não conheceu este pet. Ações sociais remotas ficam bloqueadas até encontrá-lo(a) pessoalmente no Parque Municipal ou em uma visita e clicar em “Cumprimentar”.'
                        : `${resident.name} não está perto de você agora (${
                            effectiveStatus === 'working'
                              ? 'em turno de trabalho'
                              : 'em casa — bata na porta da casa no Mapa ou convide para o Parque'
                          }).`}
                    </span>
                  </div>
                ) : !isMet ? (
                  <button
                    type="button"
                    onClick={guard(handleGreetClick)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 shadow-xs cursor-pointer"
                  >
                    <Hand className="w-4 h-4" />
                    👋 Cumprimentar (1º Contato)
                  </button>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={guard(handleGreetClick)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 shadow-xs cursor-pointer"
                      >
                        <Hand className="w-3.5 h-3.5" />
                        👋 Cumprimentar
                      </button>

                      {isVendorAtCart && (
                        <button
                          type="button"
                          onClick={guard(() => setActiveView('menu'))}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-pink-600 text-white text-xs font-bold hover:bg-pink-700 shadow-xs cursor-pointer"
                        >
                          <IceCream className="w-3.5 h-3.5" />
                          Ver Sorvetes
                        </button>
                      )}

                      {isVendorRole && (
                        <button
                          type="button"
                          onClick={guard(() => setActiveView('work'))}
                          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs cursor-pointer ${
                            vendorWorkCheck.unlocked
                              ? 'bg-amber-600 text-white hover:bg-amber-700'
                              : 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                          }`}
                        >
                          {vendorWorkCheck.unlocked ? (
                            <Briefcase className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          Trabalho na Sorveteria
                        </button>
                      )}
                    </div>

                    {/* Tone selector tabs (5 categorias) */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 pt-1">
                      {TONE_TABS.map((tab) => {
                        const active = socialTone === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={guard(() => setSocialTone(tab.id))}
                            className={`px-2 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer truncate ${
                              active
                                ? tab.activeCls
                                : 'bg-[#EFE8DC] text-[#4C4239] hover:bg-[#E5DDD0]'
                            }`}
                          >
                            {tab.emoji} {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    {/* Unlocked sub-options for selected category */}
                    <div className="grid grid-cols-1 gap-1.5">
                      {actionsForTone.length === 0 ? (
                        <div className="px-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-xs text-[#6C6054]">
                          O clima atual entre vocês não favorece essa abordagem agora.
                        </div>
                      ) : (
                        actionsForTone.map((act) => {
                          const isCurtir = act.id === 'romantic_curtir_a_dois';
                          return (
                            <button
                              key={act.id}
                              type="button"
                              onClick={guard(() => handleSocialClick(act.id))}
                              className={`w-full px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                isCurtir
                                  ? 'bg-gradient-to-r from-rose-50 to-pink-100 border-pink-300 hover:from-rose-100 hover:to-pink-200 text-pink-950 shadow-xs'
                                  : socialTone === 'hostile'
                                    ? 'bg-rose-50/70 border-rose-200 hover:bg-rose-100 text-rose-950'
                                    : socialTone === 'romantic'
                                      ? 'bg-pink-50/70 border-pink-200 hover:bg-pink-100 text-pink-950'
                                      : socialTone === 'funny'
                                        ? 'bg-amber-50/70 border-amber-200 hover:bg-amber-100 text-amber-950'
                                        : socialTone === 'compliment'
                                          ? 'bg-sky-50/70 border-sky-200 hover:bg-sky-100 text-sky-950'
                                          : 'bg-[#FAF7F2] border-[#DFD5C5] hover:bg-[#EFE8DC] text-[#2B2520]'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold flex items-center gap-1.5">
                                  <span>
                                    {act.emoji} {act.label}
                                  </span>
                                </div>
                                <div className="text-[10.5px] opacity-85 truncate">
                                  {act.description}
                                </div>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* 5. Histórico de Interações */}
              <div className="p-4 rounded-2xl bg-white border border-[#E5DDD0] space-y-2">
                <div className="text-xs font-bold text-[#2B2520]">
                  Histórico de Interações
                </div>
                {!isMet || resident.interactionHistory.length === 0 ? (
                  <p className="text-[11px] text-[#7A6E61]">
                    {!isMet
                      ? 'Você ainda não conheceu este pet. Toque em “Cumprimentar” quando encontrá-lo(a) no parque!'
                      : `Vocês ainda não conversaram com ${resident.name}. Toque em “Cumprimentar” quando encontrá-lo(a) no parque!`}
                  </p>
                ) : (
                  <ul className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {resident.interactionHistory.slice(0, 12).map((rec) => (
                      <li
                        key={rec.id}
                        className="text-[11px] text-[#4C4239] bg-[#FAF7F2] border border-[#EFE8DC] rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{rec.summary}</span>
                        <span className="text-[10px] text-[#8C7E70] shrink-0 tabular-nums">
                          {new Intl.DateTimeFormat('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          }).format(new Date(rec.timestamp))}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          ) : activeView === 'work' && isVendorRole && isMet ? (
            /* Phase 1B.2: Ice Cream Shop Work & Quick Gig */
            <div className="space-y-3.5">
              {!vendorWorkCheck.unlocked ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
                    <Lock className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>Trabalho &amp; Bicos na Sorveteria bloqueados</span>
                  </div>
                  <p className="text-xs text-amber-900 leading-relaxed">
                    Alcance o nível <strong>Amigo</strong> (Amizade ≥ {vendorWorkCheck.requiredFriendship}/100) com{' '}
                    <strong>{resident.name}</strong> para desbloquear o{' '}
                    <strong>Bico Rápido na Sorveteria</strong> e os{' '}
                    <strong>Turnos de Trabalho (2h, 4h e 6h)</strong>.
                  </p>
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-bold text-amber-950 tabular-nums">
                      <span>Amizade atual</span>
                      <span>
                        {vendorWorkCheck.friendship}/{vendorWorkCheck.requiredFriendship}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-amber-200 overflow-hidden">
                      <div
                        className="h-full bg-amber-600 rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (vendorWorkCheck.friendship /
                                vendorWorkCheck.requiredFriendship) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Quick Gig: Bico Rápido na Sorveteria */}
                  <section className="p-4 rounded-2xl bg-gradient-to-br from-pink-50 to-amber-50 border border-pink-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-pink-600 shrink-0" />
                        <h3 className="font-display font-bold text-sm text-[#2B2520]">
                          🍦 Bico Rápido na Sorveteria
                        </h3>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold tabular-nums ${
                          iceCreamCooldown.remainingMs > 0
                            ? 'bg-amber-100 text-amber-900 border border-amber-300'
                            : 'bg-emerald-700 text-white'
                        }`}
                      >
                        {iceCreamCooldown.remainingMs > 0
                          ? `⏳ Cooldown: ${formatIceCreamGigCooldown(
                              iceCreamCooldown.remainingMs
                            )}`
                          : '✓ Disponível agora'}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#5C5044] leading-snug">
                      Minigame interativo montando pedidos de casquinha com{' '}
                      <strong>{resident.name}</strong>! Cooldown de 30 minutos reais entre bicos.
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                      <div>
                        <span className="font-bold text-amber-800">+20–35🪙</span>
                        {' · '}
                        <span className="font-semibold text-emerald-700">
                          +12 XP Prof. · +10 XP Culinária · +4 Amizade
                        </span>
                        {' · '}
                        <span className="text-[#6C6054]">-8% Energia</span>
                      </div>

                      <button
                        type="button"
                        disabled={
                          isWorking ||
                          energy < 10 ||
                          iceCreamCooldown.remainingMs > 0
                        }
                        onClick={guard(handleStartIceGigClick)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors shrink-0 ${
                          isWorking ||
                          energy < 10 ||
                          iceCreamCooldown.remainingMs > 0
                            ? 'bg-[#E5DDD0] text-[#7A6D5F] cursor-not-allowed'
                            : 'bg-pink-600 text-white hover:bg-pink-700 cursor-pointer shadow-xs'
                        }`}
                      >
                        {isWorking
                          ? '🔒 Em turno'
                          : iceCreamCooldown.remainingMs > 0
                            ? `⏳ ${formatIceCreamGigCooldown(
                                iceCreamCooldown.remainingMs
                              )}`
                            : energy < 10
                              ? 'Sem energia'
                              : '🍦 Começar Bico'}
                      </button>
                    </div>
                  </section>

                  {/* Work Shifts: 2h, 4h, 6h */}
                  <section className="p-4 rounded-2xl bg-white border border-[#DFD5C5] space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display font-bold text-sm text-[#2B2520] flex items-center gap-1.5">
                          <Briefcase className="w-4 h-4 text-amber-700 shrink-0" />
                          Turnos na Sorveteria (2h, 4h e 6h)
                        </h3>
                        <p className="text-[11px] text-[#6C6054] mt-0.5">
                          Expediente ativo com pet oculto no mapa, bloqueio de compras e 50% proporcional ao abandonar.
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                        2h · 4h · 6h
                      </span>
                    </div>

                    {isWorking ? (
                      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-3">
                        <div className="text-center space-y-1">
                          <p className="font-display font-bold text-sm text-amber-950">
                            {petName} está em turno ativo!
                          </p>
                          <p className="text-xs text-amber-800">
                            {activeWorkLabel || 'Turno em andamento'} · Recompensa total:{' '}
                            <strong className="tabular-nums">
                              +{activeWorkReward ?? 0} moedas
                            </strong>
                          </p>
                          {workEndTime && (
                            <p className="text-sm font-bold text-amber-900 tabular-nums pt-0.5">
                              ⏳ Restam{' '}
                              {formatShiftRemaining(Math.max(0, workEndTime - nowMs))}
                            </p>
                          )}
                        </div>

                        {onAbandonWorkEarly &&
                          (!confirmAbandon ? (
                            <button
                              type="button"
                              onClick={guard(() => setConfirmAbandon(true))}
                              className="w-full py-2.5 px-3 rounded-xl bg-white border border-amber-400 text-amber-950 text-xs font-bold hover:bg-amber-100 transition-colors cursor-pointer"
                            >
                              🏠 Pedir para Voltar Mais Cedo
                            </button>
                          ) : (
                            <div className="bg-white border border-rose-200 rounded-xl p-3 space-y-2.5 text-center">
                              <p className="text-xs font-semibold text-[#2B2520]">
                                Acumulado até agora: +{earlyPayout.accumulatedCoins} moedas · Ao abandonar (50%):{' '}
                                <strong>
                                  +{earlyPayout.coins} moedas e +{earlyPayout.xp} XP
                                </strong>
                                .
                              </p>
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  type="button"
                                  onClick={guardAbandonConfirm(() =>
                                    setConfirmAbandon(false)
                                  )}
                                  className="px-3.5 py-1.5 rounded-lg bg-[#EFE8DC] text-[#2B2520] text-xs font-semibold hover:bg-[#E4DAC8] cursor-pointer"
                                >
                                  Continuar Turno
                                </button>
                                <button
                                  type="button"
                                  onClick={guardAbandonConfirm(onAbandonWorkEarly)}
                                  className="px-3.5 py-1.5 rounded-lg bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer"
                                >
                                  Abandonar Turno
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {ICE_CREAM_WORK_GIGS.map((gig) => {
                          const scaledCoins = getScaledWorkReward(
                            gig.rewardCoins,
                            careerXp
                          );
                          return (
                            <div
                              key={gig.id}
                              className="border border-[#E5DDD0] bg-[#FAF7F2] rounded-xl p-3.5 flex items-center justify-between gap-3"
                            >
                              <div className="space-y-1">
                                <h4 className="font-display font-bold text-sm text-[#2B2520]">
                                  {gig.title}
                                </h4>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6C6054] tabular-nums">
                                  <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                                    <Coins className="w-3.5 h-3.5" />+{scaledCoins} moedas
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                    <Sparkles className="w-3.5 h-3.5" />+{gig.xpReward} XP
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    {gig.shiftHours}h reais
                                  </span>
                                  <span>-{gig.energyCost}% Energ.</span>
                                  <span>-{gig.mentalCost}% Diversão</span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={guard(() => handleSelectIceShiftClick(gig))}
                                className="px-4 py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-semibold hover:bg-[#3E352D] transition-colors cursor-pointer shrink-0"
                              >
                                Enviar
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </>
              )}
            </div>
          ) : (
            /* Ice Cream Cart Menu */
            <div className="space-y-3">
              {!isMet && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold flex items-center justify-between gap-2">
                  <span>
                    👋 Você ainda não conheceu este pet! Cumprimente-o(a) na aba “Ficha &amp; Social”.
                  </span>
                  <button
                    type="button"
                    onClick={guard(() => setActiveView('profile'))}
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-bold hover:bg-emerald-800 cursor-pointer shrink-0"
                  >
                    Ir para Ficha
                  </button>
                </div>
              )}

              {isMet && (
                <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200 flex items-center justify-between gap-2.5">
                  <div className="min-w-0 text-xs">
                    <div className="font-bold text-[#2B2520]">
                      💼 Trabalho &amp; Bicos na Sorveteria
                    </div>
                    <div className="text-[11px] text-[#6C6054]">
                      {vendorWorkCheck.unlocked
                        ? 'Liberado! Faça bico rápido (cooldown 30m) ou turnos de 2h, 4h e 6h.'
                        : `Libera no nível Amigo (Amizade ${vendorWorkCheck.friendship}/${vendorWorkCheck.requiredFriendship}).`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={guard(() => setActiveView('work'))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 cursor-pointer ${
                      vendorWorkCheck.unlocked
                        ? 'bg-amber-600 text-white hover:bg-amber-700'
                        : 'bg-white border border-amber-300 text-amber-900 hover:bg-amber-100'
                    }`}
                  >
                    {vendorWorkCheck.unlocked ? 'Ver Trabalho' : '🔒 Ver Meta'}
                  </button>
                </div>
              )}

              {isWorking && (
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0 text-amber-700" />
                  <span>
                    {petName} está em turno no trabalho. Você pode consultar o cardápio, mas compras estão bloqueadas durante o expediente!
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5">
                {ICE_CREAM_MENU.map((item) => {
                  const finalPrice = getDiscountedMarketPrice(item.price, hasMarketDiscountBoost);
                  const canAfford = coins >= finalPrice;
                  const disabled = isWorking || !canAfford;
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-white border border-[#E5DDD0] flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-lg">{item.emoji}</span>
                          <span className="font-bold text-sm text-[#2B2520]">
                            {item.name}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6C6054] mt-0.5 leading-snug">
                          {item.description}
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10.5px] font-semibold text-emerald-800">
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200">
                            +{item.hungerGain}🍖
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-sky-800">
                            +{item.mentalGain}🎉
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800">
                            +{item.happinessGain}✨ Felicidade
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={disabled}
                        aria-disabled={disabled}
                        title={
                          isWorking
                            ? 'Não é possível concluir compras durante o expediente/turno'
                            : !canAfford
                              ? 'Moedas insuficientes'
                              : `Comprar ${item.name}`
                        }
                        onClick={guard(() => handleBuyClick(item))}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                          isWorking
                            ? 'bg-amber-100 text-amber-900 border border-amber-300 opacity-75 cursor-not-allowed'
                            : !canAfford
                              ? 'bg-[#EFE8DC] text-[#9A8E82] cursor-not-allowed'
                              : 'bg-pink-600 text-white hover:bg-pink-700 shadow-xs'
                        }`}
                      >
                        {isWorking ? (
                          '🔒 Turno'
                        ) : (
                          <span>
                            {hasMarketDiscountBoost && finalPrice < item.price && (
                              <span className="line-through opacity-75 mr-1">{item.price}</span>
                            )}
                            🪙 {finalPrice}
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
