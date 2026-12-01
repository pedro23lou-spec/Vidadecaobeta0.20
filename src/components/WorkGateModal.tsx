import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Briefcase,
  Clock,
  Coins,
  Lock,
  LogOut,
  Sparkles,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  CareerHubId,
  CareerProgressState,
  CityResident,
  CityWorkplaceVenueId,
  LaboratorioPathId,
  PetSkills,
  PetTraits,
  QuickGigId,
  WorkGig,
} from '../types/game';
import {
  CAREER_TRACK_DEFINITIONS,
  DAILY_MINIGAMES_FOR_ATTENDANCE,
  evaluateCareerTrack,
  getCareerAttendanceStreak,
  getCareerStreakBonusPct,
  getDailyCareerMinigameCount,
  getEstablishmentForTrack,
  getQuickGigIdForTrack,
  getScaledCareerShiftReward,
  getScaledCareerShiftXp,
  getScaledMinigameCoins,
  getScaledMinigameXp,
  getShiftDurationXpBonusPct,
  getTrackPayMultiplier,
  getTrackXpProgressSummary,
  isEstablishmentOpenForApplications,
  previewVoluntaryResignation,
} from '../services/careers';
import {
  getResidentParkStatus,
  getResidentsForVenue,
  isResidentOnWorkSchedule,
  WEEKDAY_SHORT_PT,
} from '../services/cityResidents';
import {
  formatQuickGigCapReset,
  formatQuickGigChargeTimer,
  QUICK_GIG_ITEMS,
  type QuickGigChargeState,
  type QuickGigHourlyCapState,
} from '../services/quickGigCharges';
import { WORK_CONTEXT_META, type CityWorkContext } from '../world/cityData';
import { CareerAttendanceMiniCalendar } from './CareerAttendanceMiniCalendar';
import { ResidentPortrait } from './ParkResidentModal';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface WorkGateModalProps {
  isOpen: boolean;
  onClose: () => void;
  inCity?: boolean;
  workContext?: CityWorkContext;
  onChangeWorkContext?: (context: CityWorkContext) => void;
  petName: string;
  hunger: number;
  energy: number;
  affinity: number;
  isAlreadyWorking: boolean;
  workStartTime?: number;
  workDurationMs?: number;
  workEndTime?: number;
  activeWorkReward?: number;
  activeWorkXp?: number;
  activeWorkLabel?: string | null;
  workCount: number;
  careerXp: number;
  traits: PetTraits;
  coins: number;
  hasFoodInFridge: boolean;
  hasComputer: boolean;
  quickGigCharges: QuickGigChargeState;
  quickGigHourlyCap: QuickGigHourlyCapState;
  onSelectGig: (gig: WorkGig) => void;
  onStartQuickGig: (gigId: QuickGigId) => void;
  onAbandonWorkEarly: () => void;
  careerProgress?: CareerProgressState;
  skills?: PetSkills;
  hasBookshelf?: boolean;
  completedBooksCount?: number;
  hasMiniLab?: boolean;
  onSelectLaboratorioPath?: (path: LaboratorioPathId) => void;
  onPromoteCareerTrack?: (trackId: CareerHubId) => void;
  onApplyForCareerTrack?: (trackId: CareerHubId) => void;
  onResignCareer?: () => { ok: boolean; message?: string } | void;
  onOpenShopForRequirement?: (
    venue: 'loja_moveis' | 'loja_instrumentos',
    tab?: 'furniture' | 'books' | 'instruments' | 'estudo_bancadas' | 'root'
  ) => void;
  residents?: CityResident[];
}

export function formatShiftRemaining(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`;
  }
  return `${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`;
}

export function computeEarlyAbandonPayout(params: {
  nowMs: number;
  workStartTime?: number;
  workDurationMs?: number;
  workEndTime?: number;
  activeWorkReward?: number;
  activeWorkXp?: number;
}): {
  elapsedMs: number;
  proporcaoTrabalhada: number;
  accumulatedCoins: number;
  accumulatedXp: number;
  coins: number;
  xp: number;
  underMinimumTime: boolean;
} {
  const fullReward = Math.max(0, params.activeWorkReward ?? 0);
  const fullXp = Math.max(0, params.activeWorkXp ?? 0);
  const durationMs = Math.max(
    1,
    params.workDurationMs ??
      (params.workEndTime && params.workStartTime
        ? params.workEndTime - params.workStartTime
        : 2 * 3600 * 1000)
  );
  const startTime =
    params.workStartTime ??
    (params.workEndTime ? params.workEndTime - durationMs : params.nowMs);
  const elapsedMs = Math.max(0, params.nowMs - startTime);

  const proporcaoTrabalhada = Math.min(1, elapsedMs / durationMs);
  const accumulatedCoins = Math.floor(fullReward * proporcaoTrabalhada);
  const accumulatedXp = Math.floor(fullXp * proporcaoTrabalhada);
  const coins = Math.floor(fullReward * proporcaoTrabalhada * 0.5);
  const xp = Math.floor(fullXp * proporcaoTrabalhada * 0.5);
  return {
    elapsedMs,
    proporcaoTrabalhada,
    accumulatedCoins,
    accumulatedXp,
    coins,
    xp,
    underMinimumTime: false,
  };
}

type WorkTab = 'all' | 'shifts' | 'quick';

export const WorkGateModal: React.FC<WorkGateModalProps> = ({
  isOpen,
  onClose,
  inCity = false,
  workContext = 'all',
  onChangeWorkContext,
  petName,
  hunger,
  energy,
  affinity,
  isAlreadyWorking,
  workStartTime,
  workDurationMs,
  workEndTime,
  activeWorkReward,
  activeWorkXp,
  activeWorkLabel,
  workCount,
  traits,
  coins,
  hasFoodInFridge,
  hasComputer,
  quickGigCharges,
  quickGigHourlyCap,
  onSelectGig,
  onStartQuickGig,
  onAbandonWorkEarly,
  careerProgress,
  skills,
  hasBookshelf = false,
  completedBooksCount = 0,
  hasMiniLab = false,
  onSelectLaboratorioPath,
  onPromoteCareerTrack,
  onApplyForCareerTrack,
  onResignCareer,
  onOpenShopForRequirement,
  residents = [],
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [activeTab, setActiveTab] = useState<WorkTab>('all');
  const { guard } = useMenuOpenGuard(isOpen, 750, workContext);
  const { guard: guardAbandonConfirm } = useMenuOpenGuard(isOpen && confirmAbandon, 750);
  const { guard: guardResignConfirm } = useMenuOpenGuard(isOpen && confirmResign, 750);
  const { guard: guardStaffConfirm } = useMenuOpenGuard(isOpen && showStaffModal, 750);

  useEffect(() => {
    if (!isOpen) {
      setConfirmAbandon(false);
      setConfirmResign(false);
      setShowStaffModal(false);
      return;
    }
    setActiveTab('all');
    setConfirmResign(false);
    setShowStaffModal(false);
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen, workContext]);

  const syntheticBookProgress = React.useMemo(() => {
    const out: Record<string, { owned: boolean; chaptersRead: number; nextReadAt: number; completedAt?: number }> = {};
    for (let i = 0; i < completedBooksCount; i += 1) {
      out[`book_done_${i}`] = { owned: true, chaptersRead: 5, nextReadAt: 0, completedAt: 1 };
    }
    return out;
  }, [completedBooksCount]);

  if (!isOpen) return null;

  const isGrumpy = affinity < 40;
  const isSurvivalNeed = hunger < 30 && (coins < 25 || !hasFoodInFridge);
  const isLowNeeds = hunger < 30 || energy < 30;

  const noCharges = quickGigCharges.charges <= 0;
  const quickGigLowEnergy = energy < 10;
  const capReached = quickGigHourlyCap.remainingCoins <= 0;

  const earlyPayout = computeEarlyAbandonPayout({
    nowMs,
    workStartTime,
    workDurationMs,
    workEndTime,
    activeWorkReward,
    activeWorkXp,
  });

  const habitText =
    traits.trabalhador >= 45
      ? `${petName} criou rotina de trabalho e já faz bicos quando faltam moedas!`
      : traits.preguicoso >= 45
        ? `${petName} está com perfil Preguiçoso (${Math.round(traits.preguicoso)}/100) — mas turnos e bicos são sempre aceitos.`
        : `Cada carreira possui XP e nível independentes. Você só pode manter 1 emprego ativo por vez; o dia da contratação é livre de faltas.`;

  const showShiftsSection = activeTab === 'all' || activeTab === 'shifts';
  const showQuickSection = activeTab === 'all' || activeTab === 'quick';
  const contextMeta = workContext !== 'all' ? WORK_CONTEXT_META[workContext] : null;
  const selectedTrackId: CareerHubId | null =
    workContext === 'mercado'
      ? 'mercado'
      : workContext === 'loja_instrumentos'
        ? 'loja_instrumentos'
        : workContext === 'prefeitura'
          ? 'prefeitura'
          : workContext === 'laboratorio'
            ? careerProgress?.laboratorioPath === 'tech'
              ? 'laboratorio_tech'
              : 'laboratorio_ciencia'
            : null;
  const selectedTrackDef = selectedTrackId ? CAREER_TRACK_DEFINITIONS[selectedTrackId] : null;
  const selectedTrackEval =
    selectedTrackId && careerProgress
      ? evaluateCareerTrack(selectedTrackId, {
          careerProgress,
          bookProgress: syntheticBookProgress,
          skills: skills ?? { culinaria: 0, mecanica: 0, jardinagem: 0, pesca: 0, criatividade: 0, musica: 0 },
          hasComputer,
          hasMiniLab,
          hasBookshelf,
          totalWorkShifts: workCount,
        })
      : null;

  const activeContract = careerProgress?.activeEmployment ?? null;
  const activeContractDef = activeContract ? CAREER_TRACK_DEFINITIONS[activeContract.trackId] : null;
  const activeContractTrack = activeContract && careerProgress ? careerProgress.tracks[activeContract.trackId] : null;
  const activeContractProgress =
    activeContract && activeContractTrack
      ? getTrackXpProgressSummary(activeContract.trackId, activeContractTrack)
      : null;
  const resignPreview = careerProgress ? previewVoluntaryResignation(careerProgress) : null;

  const selectedEstablishmentId = selectedTrackId ? getEstablishmentForTrack(selectedTrackId) : null;
  const isSelectedEstablishmentOpen = Boolean(
    careerProgress &&
      selectedEstablishmentId &&
      isEstablishmentOpenForApplications(careerProgress, selectedEstablishmentId, nowMs)
  );
  const isEmployedInSelectedTrack = Boolean(
    activeContract && selectedTrackId && activeContract.trackId === selectedTrackId
  );
  const isEmployedInAnotherTrack = Boolean(
    activeContract && selectedTrackId && activeContract.trackId !== selectedTrackId
  );

  const selectedTrackProgress =
    selectedTrackId && careerProgress
      ? getTrackXpProgressSummary(selectedTrackId, careerProgress.tracks[selectedTrackId])
      : null;

  const activeStreakDays = activeContract ? getCareerAttendanceStreak(activeContract, nowMs) : 0;
  const activeStreakBonusPct = getCareerStreakBonusPct(activeStreakDays);

  const shiftsForDisplay: WorkGig[] = selectedTrackDef
    ? selectedTrackDef.shifts
    : activeContractDef
      ? activeContractDef.shifts
      : [];

  const shiftPayLevel: 1 | 2 | 3 | 4 | 5 = selectedTrackEval
    ? selectedTrackEval.currentLevel
    : activeContractTrack
      ? activeContractTrack.level
      : 1;

  const shiftStreakDays: number =
    activeContract && (!selectedTrackDef || isEmployedInSelectedTrack) ? activeStreakDays : 0;

  const orderedQuickGigs = selectedTrackId
    ? QUICK_GIG_ITEMS.filter((q) => q.careerTrack === selectedTrackId)
    : QUICK_GIG_ITEMS;

  const contractedQuickGigId: QuickGigId | null = activeContract
    ? getQuickGigIdForTrack(activeContract.trackId)
    : null;
  const dailyMinigameCount = getDailyCareerMinigameCount(activeContract, nowMs);

  const selectedVenueId: CityWorkplaceVenueId | null =
    workContext === 'mercado'
      ? 'mercado'
      : workContext === 'loja_instrumentos'
        ? 'loja_instrumentos'
        : workContext === 'prefeitura'
          ? 'prefeitura'
          : workContext === 'laboratorio'
            ? 'laboratorio'
            : null;
  const venueCoworkers = selectedVenueId ? getResidentsForVenue(residents, selectedVenueId) : [];

  const renderAttendanceCalendarAndResign = (contractTrackId: CareerHubId) => {
    if (!activeContract || activeContract.trackId !== contractTrackId || !careerProgress) {
      return null;
    }
    return (
      <div className="space-y-2.5">
        <CareerAttendanceMiniCalendar
          contract={activeContract}
          trackState={careerProgress.tracks[contractTrackId]}
          isCurrentlyWorkingOnTrack={Boolean(isAlreadyWorking && activeWorkLabel)}
          nowMs={nowMs}
        />

        {onResignCareer && resignPreview && (
          <div className="bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-3">
            {!confirmResign ? (
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[10.5px] text-[#6C6054]">
                  Demissão voluntária encerra o contrato com perda de 50% do XP desta carreira.
                </span>
                <button
                  type="button"
                  disabled={isAlreadyWorking}
                  onClick={guard(() => setConfirmResign(true))}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors shrink-0 ${
                    isAlreadyWorking
                      ? 'bg-[#EFE8DC] text-[#8C7E70] cursor-not-allowed'
                      : 'bg-rose-50 border border-rose-300 text-rose-800 hover:bg-rose-100 cursor-pointer'
                  }`}
                >
                  <LogOut className="w-3 h-3" />
                  <span>{isAlreadyWorking ? 'Em turno...' : 'Pedir Demissão (-50% XP)'}</span>
                </button>
              </div>
            ) : (
              <div className="bg-white border border-rose-300 rounded-xl p-2.5 space-y-2">
                <p className="text-[11px] text-[#2B2520] leading-snug">
                  <strong>Confirmar pedido de demissão?</strong> Você perderá 50% do XP acumulado em{' '}
                  <strong>{CAREER_TRACK_DEFINITIONS[resignPreview.trackId].trackLabel}</strong>:{' '}
                  <span className="tabular-nums font-bold text-rose-700">
                    {resignPreview.previousXp} XP (Nv.{resignPreview.previousLevel}) →{' '}
                    {resignPreview.newXp} XP (Nv.{resignPreview.newLevel})
                  </span>
                  .
                </p>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={guardResignConfirm(() => setConfirmResign(false))}
                    className="px-3 py-1 rounded-lg bg-[#EFE8DC] text-[#2B2520] text-[11px] font-semibold hover:bg-[#E5DDD0] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={guardResignConfirm(() => {
                      setConfirmResign(false);
                      onResignCareer();
                    })}
                    className="px-3 py-1 rounded-lg bg-rose-700 text-white text-[11px] font-bold hover:bg-rose-800 cursor-pointer"
                  >
                    Confirmar Demissão
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[45] flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Portão de Trabalho"
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onClose();
      })}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-[#E5DDD0] bg-[#F5EFE6] space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={guard(onClose)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3D352E] active:scale-95 transition-all cursor-pointer shadow-xs whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{inCity && selectedVenueId ? 'Voltar' : inCity ? 'Voltar à Cidade' : 'Voltar'}</span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              {selectedVenueId && (
                <button
                  type="button"
                  onClick={guard(() => setShowStaffModal(true))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl bg-white border border-[#D4C8B6] text-[#2B2520] text-xs font-bold hover:bg-[#EFE8DC] active:scale-95 transition-all cursor-pointer shadow-xs whitespace-nowrap"
                >
                  <Users className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>Funcionários</span>
                </button>
              )}
              <button
                type="button"
                onClick={guard(onClose)}
                aria-label="Fechar"
                className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <Briefcase className="w-5 h-5 text-amber-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] leading-tight">
                {contextMeta ? `${contextMeta.emoji} ${contextMeta.title}` : 'Carreira · Portão da Cidade'}
              </h2>
              <p className="text-xs text-[#6C6054] tabular-nums">
                Turnos: {workCount} · Trabalhador {Math.round(traits.trabalhador)} · Preguiçoso{' '}
                {Math.round(traits.preguicoso)}
              </p>
            </div>
          </div>
        </div>

        {/* Modality Filter Bar */}
        <div className="px-4 sm:px-5 pt-2.5 pb-2 bg-[#FAF7F2] border-b border-[#EFE8DC] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={guard(() => setActiveTab('all'))}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-[#2B2520] text-[#FAF7F2]'
                : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
            }`}
          >
            Todas as Vagas
          </button>
          <button
            type="button"
            onClick={guard(() => setActiveTab('shifts'))}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'shifts'
                ? 'bg-[#2B2520] text-[#FAF7F2]'
                : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
            }`}
          >
            💼 Turnos (2h, 4h, 6h)
          </button>
          <button
            type="button"
            onClick={guard(() => setActiveTab('quick'))}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'quick'
                ? 'bg-amber-600 text-white'
                : 'bg-amber-100/80 text-amber-900 hover:bg-amber-200/80'
            }`}
          >
            ⚡ Bicos Rápidos ({quickGigCharges.charges}/{quickGigCharges.maxCharges})
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
          {contextMeta && (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-amber-950">
                    {contextMeta.emoji} Local: {contextMeta.title}
                  </p>
                  <p className="text-[11px] text-amber-900 mt-0.5">{contextMeta.subtitle}</p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-white border border-amber-300 text-amber-950 text-[10.5px] font-bold shrink-0">
                  {contextMeta.traitsLabel}
                </span>
              </div>

              {workContext === 'laboratorio' && onSelectLaboratorioPath && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={guard(() => onSelectLaboratorioPath('ciencia'))}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      careerProgress?.laboratorioPath !== 'tech'
                        ? 'bg-teal-700 text-white border-teal-800'
                        : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#F5EFE6]'
                    }`}
                  >
                    🔬 Ciência / Pesquisa
                  </button>
                  <button
                    type="button"
                    onClick={guard(() => onSelectLaboratorioPath('tech'))}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                      careerProgress?.laboratorioPath === 'tech'
                        ? 'bg-violet-700 text-white border-violet-800'
                        : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#F5EFE6]'
                    }`}
                  >
                    💻 Área Tech &amp; Apps
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Specific Establishment Track Card */}
          {selectedTrackDef && selectedTrackEval && selectedTrackProgress && (
            <div className="bg-white border border-[#DFD5C5] rounded-2xl p-3.5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold mb-1 ${
                      isEmployedInSelectedTrack
                        ? 'bg-sky-100 text-sky-900'
                        : isSelectedEstablishmentOpen
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-rose-100 text-rose-900'
                    }`}
                  >
                    {isEmployedInSelectedTrack
                      ? '💼 Seu Emprego Atual'
                      : isSelectedEstablishmentOpen
                        ? '🟢 Vaga Aberta Hoje'
                        : '🔴 Sem Vagas no Momento'}
                  </span>
                  <h3 className="font-display font-bold text-sm text-[#2B2520]">
                    {selectedTrackDef.emoji} {selectedTrackDef.trackLabel} — Nível{' '}
                    {selectedTrackEval.currentLevel}: {selectedTrackEval.currentRoleTitle}
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold tabular-nums text-[11px] shrink-0">
                  Pag. {Math.round(selectedTrackProgress.payMultiplier * 100)}%
                </span>
              </div>

              {/* Independent XP Progress Bar */}
              <div className="space-y-1">
                <div className="h-2 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full transition-all duration-300"
                    style={{ width: `${Math.max(4, selectedTrackProgress.pct)}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#6C6054] tabular-nums">
                  <span>
                    {selectedTrackProgress.nextXp !== null
                      ? `XP desta carreira: ${selectedTrackProgress.xp} / ${selectedTrackProgress.nextXp}`
                      : `XP máximo atingido (${selectedTrackProgress.xp} XP)`}
                  </span>
                  <span>{selectedTrackEval.shiftsCompleted} turno(s)</span>
                </div>
              </div>

              {/* Contract Action Area */}
              {!activeContract && (
                <div className="rounded-xl p-3 border bg-[#FAF7F2] border-[#E5DDD0] space-y-2">
                  {isSelectedEstablishmentOpen ? (
                    <>
                      <p className="text-[11px] text-[#4A4036] leading-snug">
                        Há vaga disponível hoje em <strong>{selectedTrackDef.venueTitle}</strong>! Candidate-se para assinar contrato único (o dia da contratação é livre de faltas).
                      </p>
                      {onApplyForCareerTrack && (
                        <button
                          type="button"
                          onClick={guard(() => onApplyForCareerTrack(selectedTrackDef.id))}
                          className="w-full py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>Candidatar-se / Pedir Vaga ({selectedTrackDef.trackLabel})</span>
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="text-[11px] font-semibold text-rose-900 leading-snug">
                      🔴 {selectedTrackDef.venueTitle} está sem vagas disponíveis hoje. A disponibilidade muda diariamente — visite outros estabelecimentos da cidade ou volte amanhã!
                    </p>
                  )}
                </div>
              )}

              {isEmployedInAnotherTrack && activeContractDef && (
                <div className="rounded-xl p-3 border bg-amber-50/80 border-amber-300">
                  <p className="text-[11px] text-amber-950 leading-snug">
                    🔒 <strong>Contrato Único Ativo:</strong> você já trabalha em{' '}
                    <strong>
                      {activeContractDef.emoji} {activeContractDef.venueTitle} ({activeContractDef.trackLabel})
                    </strong>
                    . Peça demissão do emprego atual antes de se candidatar aqui.
                  </p>
                </div>
              )}

              {isEmployedInSelectedTrack && renderAttendanceCalendarAndResign(selectedTrackDef.id)}

              {/* Promotion Requirements for this independent career */}
              {selectedTrackEval.nextLevel && selectedTrackEval.nextRoleTitle ? (
                <div className="bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#2B2520]">
                      Requisitos para Nível {selectedTrackEval.nextLevel} ({selectedTrackEval.nextRoleTitle}):
                    </span>
                    {selectedTrackEval.canPromote && onPromoteCareerTrack && (
                      <button
                        type="button"
                        onClick={guard(() => onPromoteCareerTrack(selectedTrackDef.id))}
                        className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white text-[11px] font-bold hover:bg-emerald-800 cursor-pointer shrink-0"
                      >
                        ⭐ Promover p/ Nível {selectedTrackEval.nextLevel}
                      </button>
                    )}
                  </div>
                  <ul className="space-y-1">
                    {selectedTrackEval.requirementsForNext.map((chk) => (
                      <li
                        key={chk.id}
                        className={`flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded-lg ${
                          chk.met ? 'bg-emerald-50 text-emerald-950' : 'bg-white text-[#5C5044]'
                        }`}
                      >
                        <span>
                          {chk.met ? '✅' : '⬜'} {chk.label}
                        </span>
                        <strong className="tabular-nums shrink-0">{chk.currentText}</strong>
                      </li>
                    ))}
                  </ul>
                  {selectedTrackEval.currentLevel < 3 ? (
                    <p className="text-[10.5px] text-[#6C6054] leading-snug">
                      Nos Níveis 1 e 2 a promoção depende apenas do XP acumulado. Requisitos da área passam a valer a partir do Nível 3.
                    </p>
                  ) : (
                    onOpenShopForRequirement &&
                    !selectedTrackEval.canPromote &&
                    selectedTrackDef.id !== 'mercado' && (
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={guard(() => {
                            if (selectedTrackDef.id === 'loja_instrumentos') {
                              onOpenShopForRequirement('loja_instrumentos', 'instruments');
                            } else if (selectedTrackDef.id === 'prefeitura') {
                              onOpenShopForRequirement('loja_moveis', 'books');
                            } else if (
                              selectedTrackDef.id === 'laboratorio_ciencia' ||
                              selectedTrackDef.id === 'laboratorio_tech'
                            ) {
                              onOpenShopForRequirement('loja_moveis', 'estudo_bancadas');
                            }
                          })}
                          className="text-[11px] font-bold text-amber-800 hover:underline cursor-pointer"
                        >
                          🛒 Ver itens necessários na loja →
                        </button>
                      </div>
                    )
                  )}
                </div>
              ) : (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900">
                  🏆 Cargo máximo desta carreira alcançado!
                </div>
              )}
            </div>
          )}

          {/* General City Overview: Active Contract + Rolling 7-Day Attendance + Daily Vacancies */}
          {workContext === 'all' && careerProgress && (
            <div className="space-y-3">
              {activeContract && activeContractDef && activeContractProgress ? (
                <div className="bg-white border border-[#DFD5C5] rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[10px] font-bold mb-1">
                        💼 Contrato Único Ativo
                      </span>
                      <h3 className="font-display font-bold text-sm text-[#2B2520]">
                        {activeContractDef.emoji} {activeContractDef.venueTitle} ·{' '}
                        {activeContractDef.trackLabel}
                      </h3>
                      <p className="text-[11px] text-[#5C5044] font-semibold">
                        Nível {activeContractProgress.level} ·{' '}
                        {activeContractDef.levelTitles[activeContractProgress.level - 1]}
                      </p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold tabular-nums text-[11px] shrink-0">
                      Pag. {Math.round(activeContractProgress.payMultiplier * 100)}%
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="h-2 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-600 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(4, activeContractProgress.pct)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#6C6054] tabular-nums">
                      {activeContractProgress.nextXp !== null
                        ? `XP desta carreira: ${activeContractProgress.xp} / ${activeContractProgress.nextXp}`
                        : `Cargo máximo atingido (${activeContractProgress.xp} XP)!`}
                    </p>
                  </div>

                  {renderAttendanceCalendarAndResign(activeContract.trackId)}
                </div>
              ) : (
                <div className="bg-white border border-[#DFD5C5] rounded-2xl p-3.5 space-y-1.5">
                  <h3 className="font-display font-bold text-sm text-[#2B2520]">
                    📋 Sem Emprego Ativo
                  </h3>
                  <p className="text-[11px] text-[#5C5044] leading-relaxed">
                    {petName} não possui contrato ativo no momento. Visite os estabelecimentos da cidade (<strong>Mercadinho</strong>, <strong>Loja de Instrumentos</strong>, <strong>Prefeitura</strong> ou <strong>Laboratório &amp; Tech</strong>) para descobrir vagas abertas e se candidatar!
                  </p>
                </div>
              )}
            </div>
          )}

          <p className="text-xs text-[#4A4036] bg-[#F3ECE1] border border-[#E5DDD0] rounded-xl px-3.5 py-2 leading-relaxed">
            {habitText}
          </p>

          {/* SECTION 1: LONG WORK SHIFTS */}
          {showShiftsSection && (
            <section className="bg-white/80 border border-[#DFD5C5] rounded-2xl p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-sm text-[#2B2520] flex items-center gap-1.5">
                    <Briefcase className="w-4 h-4 text-amber-700 shrink-0" />
                    {selectedTrackDef
                      ? `Turnos em ${selectedTrackDef.venueTitle}`
                      : activeContractDef
                        ? `Turnos em ${activeContractDef.venueTitle} (${activeContractDef.trackLabel})`
                        : 'Turnos Fixos da Carreira'}
                  </h3>
                  <p className="text-[11px] text-[#6C6054] mt-0.5">
                    Conclua qualquer turno para registrar presença no dia · Abandonar antes paga 50% proporcional.
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                  2h · 4h · 6h
                </span>
              </div>

              {isGrumpy && isSurvivalNeed && (
                <div className="flex items-start gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    <strong>Trabalho por necessidade:</strong> {petName} está emburrado (Afinidade{' '}
                    {Math.round(affinity)}/100), mas está com fome ({Math.round(hunger)}%) e faltam
                    recursos — vai cumprir o turno para conseguir comida!
                  </span>
                </div>
              )}

              {isLowNeeds && !isSurvivalNeed && (
                <div className="flex items-start gap-2 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                  <span>
                    <strong>Cuidado!</strong> {petName} está com Fome ({Math.round(hunger)}%) ou
                    Energia ({Math.round(energy)}%) abaixo de 30%. Mandar em turno longo agora reduzirá
                    a Afinidade!
                  </span>
                </div>
              )}

              {isAlreadyWorking ? (
                <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-3">
                  <div className="text-center space-y-1">
                    <p className="font-display font-bold text-sm text-amber-950">
                      {petName} está trabalhando na cidade!
                    </p>
                    <p className="text-xs text-amber-800">
                      {activeWorkLabel || 'Turno em andamento'} · Recompensa total:{' '}
                      <strong className="tabular-nums">+{activeWorkReward ?? 0} moedas</strong>
                    </p>
                    {workEndTime && (
                      <p className="text-sm font-bold text-amber-900 tabular-nums pt-0.5">
                        ⏳ Restam {formatShiftRemaining(Math.max(0, workEndTime - nowMs))}
                      </p>
                    )}
                  </div>

                  {!confirmAbandon ? (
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
                          onClick={guardAbandonConfirm(() => setConfirmAbandon(false))}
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
                  )}
                </div>
              ) : shiftsForDisplay.length === 0 ? (
                <div className="rounded-xl bg-[#FAF7F2] border border-dashed border-[#DFD5C5] p-3.5 text-center text-xs text-[#5C5044]">
                  {petName} ainda não possui emprego ativo. Visite um estabelecimento na cidade para verificar vagas disponíveis, se candidatar e desbloquear os turnos e bicos!
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedTrackDef && !isEmployedInSelectedTrack && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] font-semibold text-amber-950">
                      {!activeContract
                        ? '📝 Candidate-se à vaga deste local acima para liberar os turnos e bicos.'
                        : `🔒 Contrato único ativo em ${activeContractDef?.venueTitle}. Peça demissão lá antes de trabalhar aqui.`}
                    </div>
                  )}
                  {shiftsForDisplay.map((gig) => {
                    const scaledCoins = getScaledCareerShiftReward(
                      gig.rewardCoins,
                      shiftPayLevel,
                      shiftStreakDays
                    );
                    const scaledXp = getScaledCareerShiftXp(
                      gig.xpReward,
                      gig.shiftHours,
                      shiftStreakDays
                    );
                    const durationXpBonusPct = getShiftDurationXpBonusPct(gig.shiftHours);
                    const isLocalFeatured = contextMeta?.recommendedShiftId === gig.id;
                    const reqLevel = gig.requiredLevel ?? 1;
                    const lockedByLevel = shiftPayLevel < reqLevel;
                    const lockedByContract = Boolean(selectedTrackDef && !isEmployedInSelectedTrack);
                    const disabled = lockedByContract || lockedByLevel;
                    return (
                      <div
                        key={gig.id}
                        className={`border rounded-xl p-3.5 flex items-center justify-between gap-3 ${
                          disabled
                            ? 'bg-[#F3ECE1]/80 border-[#DFD5C5] opacity-85'
                            : isLocalFeatured
                              ? 'bg-amber-50/70 border-amber-300'
                              : 'bg-[#FAF7F2] border-[#E5DDD0]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h4 className="font-display font-bold text-sm text-[#2B2520]">
                              {gig.title}
                            </h4>
                            {isLocalFeatured && !disabled && (
                              <span className="px-1.5 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold">
                                Vaga do Local
                              </span>
                            )}
                            {durationXpBonusPct > 0 && (
                              <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-bold tabular-nums">
                                +{durationXpBonusPct}% XP ({gig.shiftHours}h)
                              </span>
                            )}
                            {shiftStreakDays > 0 && activeStreakBonusPct > 0 && (
                              <span className="px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-900 border border-orange-200 text-[10px] font-bold tabular-nums">
                                🔥 +{activeStreakBonusPct}% Ofensiva
                              </span>
                            )}
                            {lockedByLevel && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-stone-200 text-stone-800 text-[10px] font-bold">
                                <Lock className="w-2.5 h-2.5" />
                                Requer Nível {reqLevel}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6C6054] tabular-nums">
                            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                              <Coins className="w-3.5 h-3.5" />+{scaledCoins} moedas
                            </span>
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                              <Sparkles className="w-3.5 h-3.5" />+{scaledXp} XP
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
                          disabled={disabled}
                          onClick={guard(() => onSelectGig(gig))}
                          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                            disabled
                              ? 'bg-[#E5DDD0] text-[#7A6D5F] cursor-not-allowed'
                              : 'bg-[#2B2520] text-[#FAF7F2] hover:bg-[#3E352D] cursor-pointer'
                          }`}
                        >
                          {lockedByContract
                            ? '🔒 Sem Vaga'
                            : lockedByLevel
                              ? `🔒 Nv. ${reqLevel}`
                              : 'Enviar'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: QUICK GIGS (MINIGAMES ON THE SPOT) */}
          {showQuickSection && (
            <section className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-300 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-amber-600 shrink-0" />
                  <h3 className="font-display font-bold text-sm text-[#2B2520]">
                    Bicos Rápidos (Minigames na hora)
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold tabular-nums">
                    Cargas: {quickGigCharges.charges}/{quickGigCharges.maxCharges}
                  </span>
                  {quickGigCharges.charges < quickGigCharges.maxCharges && (
                    <span className="text-[11px] font-semibold text-amber-900 tabular-nums">
                      +1 em {formatQuickGigChargeTimer(quickGigCharges.nextRechargeMs)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6C6054]">
                <span>
                  1 carga a cada 5 min · <strong>-10% Energia</strong> · 3 minigames no dia = ponto diário ({Math.min(DAILY_MINIGAMES_FOR_ATTENDANCE, dailyMinigameCount)}/{DAILY_MINIGAMES_FOR_ATTENDANCE} hoje).
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md border font-semibold tabular-nums ${
                    capReached
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-white/80 border-amber-200 text-amber-900'
                  }`}
                >
                  {capReached
                    ? `Teto 180🪙/h atingido · reseta em ${formatQuickGigCapReset(
                        quickGigHourlyCap.resetInMs
                      )}`
                    : quickGigHourlyCap.coinsEarned > 0
                      ? `Restam ${quickGigHourlyCap.remainingCoins}/${quickGigHourlyCap.capCoins}🪙 na hora · reseta em ${formatQuickGigCapReset(
                          quickGigHourlyCap.resetInMs
                        )}`
                      : `Limite/hora: ${quickGigHourlyCap.remainingCoins}/${quickGigHourlyCap.capCoins}🪙`}
                </span>
              </div>

              {selectedTrackDef && !isEmployedInSelectedTrack && (
                <div className="rounded-xl bg-white/90 border border-amber-300 px-3 py-2 text-[11px] font-semibold text-amber-950">
                  {!activeContract
                    ? '📝 Candidate-se à vaga deste local acima para liberar os bicos rápidos.'
                    : `🔒 Bicos rápidos liberados apenas no emprego contratado (${activeContractDef?.venueTitle} · ${activeContractDef?.trackLabel}).`}
                </div>
              )}

              {!selectedTrackDef && !activeContract && (
                <div className="rounded-xl bg-white/90 border border-amber-300 px-3 py-2 text-[11px] font-semibold text-amber-950">
                  📝 Contrate-se em um estabelecimento da cidade para desbloquear turnos e bicos rápidos!
                </div>
              )}

              {capReached && (
                <p className="text-[11px] text-amber-900 bg-white/75 border border-amber-200 rounded-xl px-3 py-1.5">
                  Você já ganhou {quickGigHourlyCap.capCoins} moedas em Bicos nesta hora. Ainda
                  pode jogar partidas rápidas para ganhar XP, avançar na carreira e bater ponto até o limite resetar!
                </p>
              )}

              <div className="space-y-2">
                {orderedQuickGigs.map((item) => {
                  const lockedByPc = item.requiresComputer && !hasComputer;
                  const lockedByContract = selectedTrackDef
                    ? !isEmployedInSelectedTrack
                    : !activeContract || contractedQuickGigId !== item.id;
                  const disabled =
                    lockedByContract ||
                    isAlreadyWorking ||
                    noCharges ||
                    quickGigLowEnergy ||
                    lockedByPc;
                  const isLocalGig = selectedTrackId === item.careerTrack;
                  const itemLevel: 1 | 2 | 3 | 4 | 5 = careerProgress
                    ? careerProgress.tracks[item.careerTrack].level
                    : shiftPayLevel;
                  const itemStreak =
                    activeContract?.trackId === item.careerTrack ? activeStreakDays : 0;
                  const itemStreakPct = getCareerStreakBonusPct(itemStreak);
                  const scaledMinCoins = getScaledMinigameCoins(
                    item.baseMinCoins,
                    itemLevel,
                    itemStreak
                  );
                  const scaledMaxCoins = getScaledMinigameCoins(
                    item.baseMaxCoins,
                    itemLevel,
                    itemStreak
                  );
                  const scaledMinXp = getScaledMinigameXp(item.baseXp, itemLevel, itemStreak);
                  const scaledMaxXp = getScaledMinigameXp(6, itemLevel, itemStreak);
                  const payPct = Math.round(getTrackPayMultiplier(itemLevel) * 100);

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl p-3 border flex items-center justify-between gap-3 ${
                        lockedByContract || lockedByPc
                          ? 'bg-[#F3ECE1]/80 border-[#DFD5C5] opacity-85'
                          : isLocalGig
                            ? 'bg-white border-amber-500 ring-1 ring-amber-300'
                            : 'bg-white border-amber-200'
                      }`}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm leading-none" aria-hidden="true">
                            {item.emoji}
                          </span>
                          <h4 className="font-display font-bold text-xs sm:text-sm text-[#2B2520]">
                            {item.title}
                          </h4>
                          {isLocalGig && !lockedByContract && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold">
                              Bico do Local
                            </span>
                          )}
                          <span className="px-1.5 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[10px] font-bold tabular-nums">
                            Nv.{itemLevel} ({payPct}%)
                          </span>
                          {itemStreak > 0 && itemStreakPct > 0 && (
                            <span className="px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-900 text-[10px] font-bold tabular-nums">
                              🔥 +{itemStreakPct}%
                            </span>
                          )}
                          {lockedByPc && (
                            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-stone-200 text-stone-800 text-[10px] font-bold">
                              <Lock className="w-2.5 h-2.5" />
                              Requer PC (130🪙)
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#5C5044] leading-snug">
                          {item.subtitle}
                        </p>
                        <p className="text-[11px] tabular-nums">
                          <span className="font-bold text-amber-800">
                            {capReached
                              ? '+0🪙 (teto/h)'
                              : `+${scaledMinCoins}–${scaledMaxCoins}🪙`}
                          </span>
                          {' · '}
                          <span className="font-bold text-emerald-700">
                            {scaledMinXp === scaledMaxXp
                              ? `+${scaledMinXp} XP Carreira`
                              : `+${scaledMinXp}–${scaledMaxXp} XP Carreira`}
                          </span>
                          {' · '}
                          <span className="font-medium text-[#6C6054]">{item.bonusLabel}</span>
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={guard(() => onStartQuickGig(item.id))}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors shrink-0 tabular-nums whitespace-nowrap ${
                          disabled
                            ? 'bg-[#E5DDD0] text-[#7A6D5F] cursor-not-allowed'
                            : 'bg-amber-600 text-white hover:bg-amber-700 cursor-pointer shadow-xs'
                        }`}
                      >
                        {lockedByContract
                          ? '🔒 Sem Contrato'
                          : lockedByPc
                            ? '🔒 Sem PC'
                            : isAlreadyWorking
                              ? 'Em turno'
                              : noCharges
                                ? '0/3 cargas'
                                : quickGigLowEnergy
                                  ? 'Sem energia'
                                  : 'Começar'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Funcionários & Escala Overlay inside WorkGateModal */}
      {showStaffModal && selectedVenueId && contextMeta && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/60 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Funcionários · ${contextMeta.title}`}
          onClick={guardStaffConfirm((e) => {
            if (e.target === e.currentTarget) setShowStaffModal(false);
          })}
        >
          <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base text-[#2B2520] truncate">
                    Funcionários &amp; Escala · {contextMeta.title}
                  </h3>
                  <p className="text-[11px] text-[#6C6054] truncate">
                    Conhecidos revelam nome, função e escala; desconhecidos ficam ocultos
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={guardStaffConfirm(() => setShowStaffModal(false))}
                aria-label="Fechar funcionários"
                className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5">
              {venueCoworkers.length === 0 ? (
                <p className="text-xs text-[#6C6054] text-center py-4">
                  Nenhum funcionário escalado neste local no momento.
                </p>
              ) : (
                (() => {
                  const nowDate = new Date(nowMs);
                  return venueCoworkers.map((res) => {
                    const onShift = isResidentOnWorkSchedule(res, nowDate);
                    const st = getResidentParkStatus(res, nowDate);
                    const isDayOff = nowDate.getDay() === res.dayOffWeekday;
                    return (
                      <div
                        key={res.id}
                        className="rounded-2xl bg-white border border-[#E5DDD0] p-3 flex items-center gap-3"
                      >
                        <div className="w-11 h-11 rounded-xl bg-[#FAF7F2] border border-[#DFD5C5] flex items-center justify-center shrink-0">
                          <ResidentPortrait resident={res} isVendorOnDuty={false} size={42} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-xs sm:text-sm text-[#2B2520] truncate">
                            {res.hasMet ? res.name : '?????'}
                          </div>
                          <p className="text-[11px] text-[#6C6054] mt-0.5 truncate">
                            {res.hasMet
                              ? `${res.workSchedule?.occupationLabel ?? res.futureJobMeta.occupationLabel} · ${res.workSchedule?.scheduleSummary ?? 'Turno regular'} · Folga ${WEEKDAY_SHORT_PT[res.dayOffWeekday]}`
                              : 'Você ainda não conheceu este morador.'}
                          </p>
                          <p
                            className={`text-[10.5px] font-semibold mt-0.5 ${
                              onShift
                                ? 'text-emerald-700'
                                : isDayOff
                                  ? 'text-amber-700'
                                  : 'text-[#7A6E61]'
                            }`}
                          >
                            {!res.hasMet
                              ? onShift
                                ? '💼 Em atendimento no local (???)'
                                : '🔒 Escala oculta (???)'
                              : onShift
                                ? '💼 Em turno agora'
                                : isDayOff
                                  ? '🏖️ Folga hoje'
                                  : st === 'strolling_park'
                                    ? '🌳 Passeando no Parque'
                                    : '🏠 Fora do turno'}
                          </p>
                        </div>
                      </div>
                    );
                  });
                })()
              )}
            </div>

            <div className="px-4 py-3 border-t border-[#E5DDD0] bg-[#F5EFE6] shrink-0">
              <button
                type="button"
                onClick={guardStaffConfirm(() => setShowStaffModal(false))}
                className="w-full py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3D352E] cursor-pointer"
              >
                Voltar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

