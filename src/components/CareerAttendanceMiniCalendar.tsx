import React from 'react';
import { CalendarDays, Flame } from 'lucide-react';
import type { ActiveCareerContract, CareerTrackState } from '../types/game';
import {
  CAREER_STREAK_BONUS_PER_DAY_PCT,
  CAREER_TRACK_DEFINITIONS,
  DAILY_MINIGAMES_FOR_ATTENDANCE,
  getCareerAttendanceStreak,
  getCareerStreakBonusPct,
  getDailyCareerMinigameCount,
  getSevenDayCalendarSummary,
  getTrackXpProgressSummary,
  MAX_CAREER_STREAK_BONUS_PCT,
  type CareerDayCalendarStatus,
} from '../services/careers';

export const CALENDAR_STATUS_META: Record<
  CareerDayCalendarStatus,
  { badge: string; label: string; className: string }
> = {
  hired: {
    badge: '🎉',
    label: 'Contratação',
    className: 'bg-sky-100 border-sky-300 text-sky-950',
  },
  present: {
    badge: '✅',
    label: 'Presente',
    className: 'bg-emerald-100 border-emerald-300 text-emerald-950',
  },
  absent: {
    badge: '❌',
    label: 'Falta',
    className: 'bg-rose-100 border-rose-300 text-rose-950',
  },
  working_today: {
    badge: '💼',
    label: 'Em Turno',
    className: 'bg-amber-100 border-amber-300 text-amber-950',
  },
  pending_today: {
    badge: '⏳',
    label: '00h–23h59',
    className: 'bg-white border-dashed border-[#CBBBA4] text-[#5C5044]',
  },
  before_hire: {
    badge: '·',
    label: '—',
    className: 'bg-[#F5EFE6]/60 border-[#E5DDD0] text-[#9B8E80]',
  },
};

interface CareerAttendanceMiniCalendarProps {
  contract: ActiveCareerContract;
  trackState: CareerTrackState;
  isCurrentlyWorkingOnTrack?: boolean;
  nowMs?: number;
  showCareerHeader?: boolean;
  className?: string;
}

export const CareerAttendanceMiniCalendar: React.FC<CareerAttendanceMiniCalendarProps> = ({
  contract,
  trackState,
  isCurrentlyWorkingOnTrack = false,
  nowMs = Date.now(),
  showCareerHeader = false,
  className = '',
}) => {
  const calendar = getSevenDayCalendarSummary(contract, isCurrentlyWorkingOnTrack, nowMs);
  const streakDays = getCareerAttendanceStreak(contract, nowMs);
  const streakBonusPct = getCareerStreakBonusPct(streakDays);
  const dailyMinigameCount = getDailyCareerMinigameCount(contract, nowMs);
  const def = CAREER_TRACK_DEFINITIONS[contract.trackId];
  const progress = getTrackXpProgressSummary(contract.trackId, trackState);

  return (
    <div className={`bg-[#FAF7F2] border border-[#E5DDD0] rounded-xl p-3 space-y-2.5 ${className}`}>
      {showCareerHeader && (
        <div className="pb-2 border-b border-[#E5DDD0] space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2B2520] truncate">
                {def.emoji} {def.venueTitle} · {def.trackLabel}
              </p>
              <p className="text-[11px] font-semibold text-[#5C5044]">
                Nível {progress.level}: {def.levelTitles[progress.level - 1]}
              </p>
            </div>
            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold tabular-nums text-[10.5px] shrink-0">
              Salário {Math.round(progress.payMultiplier * 100)}%
            </span>
          </div>
          <div className="space-y-1">
            <div className="h-1.5 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-600 rounded-full transition-all duration-300"
                style={{ width: `${Math.max(4, progress.pct)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10.5px] text-[#6C6054] tabular-nums">
              <span>
                {progress.nextXp !== null
                  ? `XP: ${progress.xp} / ${progress.nextXp}`
                  : `XP máximo (${progress.xp} XP)`}
              </span>
              <span>{trackState.shiftsCompleted} turno(s)</span>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#2B2520]">
          <CalendarDays className="w-3.5 h-3.5 text-sky-700 shrink-0" />
          <span>Frequência (00:00–23:59 · 7 dias)</span>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums border ${
              streakDays > 0
                ? 'bg-orange-100 text-orange-950 border-orange-300'
                : 'bg-white text-[#6C6054] border-[#DFD5C5]'
            }`}
          >
            <Flame className="w-3 h-3 text-orange-600 shrink-0" />
            Ofensiva: {streakDays} {streakDays === 1 ? 'dia' : 'dias'}
            {streakBonusPct > 0 ? ` (+${streakBonusPct}%)` : ''}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-white border border-[#DFD5C5] text-[#5C5044] text-[10.5px] font-bold tabular-nums">
            Minigames: {Math.min(DAILY_MINIGAMES_FOR_ATTENDANCE, dailyMinigameCount)}/{DAILY_MINIGAMES_FOR_ATTENDANCE} hoje
          </span>
          <span
            className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums ${
              calendar.activeAbsencesCount >= 2
                ? 'bg-rose-100 text-rose-900 border border-rose-300'
                : 'bg-white border border-[#DFD5C5] text-[#5C5044]'
            }`}
          >
            Faltas (7d): {calendar.activeAbsencesCount}/3
          </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {calendar.days.map((d) => {
          const meta = CALENDAR_STATUS_META[d.status];
          return (
            <div
              key={d.dayKey}
              title={`${d.shortLabel}: ${meta.label}`}
              className={`rounded-lg border px-1 py-1.5 text-center flex flex-col items-center gap-0.5 ${
                meta.className
              } ${d.isToday ? 'ring-1 ring-amber-500' : ''}`}
            >
              <span className="text-[9px] font-bold leading-none truncate w-full">
                {d.shortLabel}
              </span>
              <span className="text-xs leading-none" aria-hidden="true">
                {meta.badge}
              </span>
              <span className="text-[8.5px] font-semibold leading-tight truncate w-full">
                {meta.label}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-1">
        <p className="text-[10.5px] text-[#6C6054] leading-snug">
          {calendar.isHiredToday
            ? `🎉 Hoje é seu dia de Contratação: ponto isento e zero faltas hoje! (${Math.min(DAILY_MINIGAMES_FOR_ATTENDANCE, dailyMinigameCount)}/${DAILY_MINIGAMES_FOR_ATTENDANCE} minigames hoje)`
            : calendar.todayAttended
              ? '✅ Ponto registrado hoje (turno ou 3 minigames)! Você está protegido contra falta no ciclo atual (00:00–23:59).'
              : `⏳ Complete 1 turno longo OU 3 minigames hoje até 23:59 (${Math.min(DAILY_MINIGAMES_FOR_ATTENDANCE, dailyMinigameCount)}/${DAILY_MINIGAMES_FOR_ATTENDANCE} hoje) para registrar presença. Ao somar 3 faltas em 7 dias corridos, ocorre demissão.`}
        </p>
        <p className="text-[10.5px] font-semibold text-orange-900 leading-snug">
          {streakDays > 0
            ? `🔥 Bônus de Ofensiva ativo: +${streakBonusPct}% em moedas e XP (${CAREER_STREAK_BONUS_PER_DAY_PCT}% por dia seguido, máx. +${MAX_CAREER_STREAK_BONUS_PCT}%). Faltar zera a ofensiva!`
            : `🔥 Trabalhe em dias seguidos (00:00–23:59) para ganhar +${CAREER_STREAK_BONUS_PER_DAY_PCT}% por dia em moedas e XP (máx. +${MAX_CAREER_STREAK_BONUS_PCT}%).`}
        </p>
      </div>
    </div>
  );
};
