import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Camera,
  ChevronDown,
  ChevronRight,
  Clock,
  CloudRain,
  Coins,
  Crosshair,
  Download,
  Frame,
  Hammer,
  Pause,
  Pencil,
  Play,
  FastForward,
  RotateCcw,
  RotateCw,
  Settings,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PlayerGender, TimeOfDay, WeatherType } from '../types/game';
import type { SoundVolumeLevel } from '../world/soundFx';
import { PLAYER_GENDER_OPTIONS } from '../services/petPersonality';
import { GeminiApiKeyPanel } from './GeminiApiKeyPanel';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';
import { computeEarlyAbandonPayout, formatShiftRemaining } from './WorkGateModal';
import { TUTORIAL_TOPICS, type TutorialTopicId } from '../services/tutorials';

export type SimTimeScale = 0 | 1 | 2;

export interface TopHudQueueItem {
  id: string;
  label: string;
  emoji: string;
  phase: 'walking' | 'acting';
  isAutonomous?: boolean;
}

interface TopHudProps {
  petName: string;
  onChangePetName: (newName: string) => void;
  playerName?: string;
  playerGender?: PlayerGender;
  onChangePlayerProfile?: (playerName: string, playerGender: PlayerGender) => void;
  coins: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  clockText: string;
  timeScale: SimTimeScale;
  onChangeTimeScale: (scale: SimTimeScale) => void;
  cameraFollowsPet: boolean;
  onCenterOnPet: () => void;
  galleryTotalCount: number;
  hasUnreadGallery: boolean;
  onOpenGallery: () => void;
  onResetNewPet: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  volumeLevel: SoundVolumeLevel;
  onChangeVolumeLevel: (level: SoundVolumeLevel) => void;
  rainSoundEnabled?: boolean;
  onToggleRainSound?: () => void;
  onExportSave: () => void;
  onImportSave: (jsonText: string) => { ok: boolean; message: string };
  adultMode?: boolean;
  onToggleAdultMode?: () => void;
  actionQueue?: TopHudQueueItem[];
  onCancelQueuedAction?: (id: string) => void;
  showActionQueue?: boolean;
  cameraZoom?: number;
  minCameraZoom?: number;
  maxCameraZoom?: number;
  cameraRotationDeg?: 0 | 90 | 180 | 270;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onRotateLeft?: () => void;
  onRotateRight?: () => void;
  buildMode?: boolean;
  onToggleBuildMode?: () => void;
  isWorking?: boolean;
  activeWorkLabel?: string | null;
  workStartTime?: number;
  workDurationMs?: number;
  workEndTime?: number;
  activeWorkReward?: number;
  activeWorkXp?: number;
  onAbandonWorkEarly?: () => void;
  cafeteriaOpen?: boolean;
  aiOfflineMode?: boolean;
  onToggleAiOfflineMode?: () => void;
  dismissedTutorials?: TutorialTopicId[];
  onResetTutorials?: () => void;
}

function formatShiftCompactPill(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) {
    return `${h}h ${m.toString().padStart(2, '0')}m`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

const TIME_META: Record<TimeOfDay, { label: string; emoji: string }> = {
  day: { label: 'Dia', emoji: '☀️' },
  dusk: { label: 'Tarde', emoji: '🌅' },
  night: { label: 'Noite', emoji: '🌙' },
};

function getCoherentWeatherMeta(
  weather: WeatherType,
  timeOfDay: TimeOfDay
): { label: string; emoji: string } {
  if (weather === 'rainy') return { label: 'Chuva', emoji: '🌧️' };
  if (weather === 'cloudy') return { label: 'Nublado', emoji: '☁️' };
  if (timeOfDay === 'night') return { label: 'Céu Limpo', emoji: '✨' };
  if (timeOfDay === 'dusk') return { label: 'Sol', emoji: '🌤️' };
  return { label: 'Sol', emoji: '☀️' };
}

export const TopHud: React.FC<TopHudProps> = ({
  petName,
  onChangePetName,
  playerName = '',
  playerGender = 'homem',
  onChangePlayerProfile,
  coins,
  timeOfDay,
  weather,
  clockText,
  timeScale,
  onChangeTimeScale,
  cameraFollowsPet,
  onCenterOnPet,
  galleryTotalCount,
  hasUnreadGallery,
  onOpenGallery,
  onResetNewPet,
  isMuted,
  onToggleMute,
  volumeLevel,
  onChangeVolumeLevel,
  rainSoundEnabled = true,
  onToggleRainSound,
  onExportSave,
  onImportSave,
  adultMode = false,
  onToggleAdultMode,
  actionQueue = [],
  onCancelQueuedAction,
  showActionQueue = true,
  cameraZoom = 1,
  minCameraZoom = 0.5,
  maxCameraZoom = 1.75,
  cameraRotationDeg = 0,
  onZoomIn,
  onZoomOut,
  onRotateLeft,
  onRotateRight,
  buildMode = false,
  onToggleBuildMode,
  isWorking = false,
  activeWorkLabel,
  workStartTime,
  workDurationMs,
  workEndTime,
  activeWorkReward = 0,
  activeWorkXp = 0,
  onAbandonWorkEarly,
  cafeteriaOpen = false,
  aiOfflineMode = false,
  onToggleAiOfflineMode,
  dismissedTutorials = [],
  onResetTutorials,
}) => {
  const [clockMenuOpen, setClockMenuOpen] = useState(false);
  const [shiftMenuOpen, setShiftMenuOpen] = useState(false);
  const [confirmAbandonShift, setConfirmAbandonShift] = useState(false);
  const [shiftNowMs, setShiftNowMs] = useState(() => Date.now());
  const [cameraMenuOpen, setCameraMenuOpen] = useState(false);
  const [gearMenuOpen, setGearMenuOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'general' | 'tutorials'>('general');
  const [expandedTutorialId, setExpandedTutorialId] = useState<TutorialTopicId | null>('diary');
  const [tutorialResetFeedback, setTutorialResetFeedback] = useState<string | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [draftName, setDraftName] = useState(petName);
  const [draftPlayerName, setDraftPlayerName] = useState(playerName);
  const [draftPlayerGender, setDraftPlayerGender] = useState<PlayerGender>(playerGender);
  const [saveFeedback, setSaveFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const clockWrapRef = useRef<HTMLDivElement>(null);
  const shiftWrapRef = useRef<HTMLDivElement>(null);
  const gearWrapRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { isGuarded: isClockMenuGuarded } = useMenuOpenGuard(clockMenuOpen, 750);
  const { isGuarded: isShiftMenuGuarded } = useMenuOpenGuard(shiftMenuOpen, 750);
  const { isGuarded: isShiftAbandonConfirmGuarded } = useMenuOpenGuard(
    shiftMenuOpen && confirmAbandonShift,
    750
  );
  const { isGuarded: isCameraMenuGuarded } = useMenuOpenGuard(cameraMenuOpen, 750);
  const { isGuarded: isGearMenuGuarded } = useMenuOpenGuard(gearMenuOpen, 750);
  const { isGuarded: isSettingsGuarded } = useMenuOpenGuard(settingsModalOpen, 750);
  const { isGuarded: isConfirmResetGuarded } = useMenuOpenGuard(confirmResetOpen, 750);

  useEffect(() => {
    setDraftName(petName);
  }, [petName]);

  useEffect(() => {
    setDraftPlayerName(playerName);
    setDraftPlayerGender(playerGender);
  }, [playerName, playerGender]);

  useEffect(() => {
    if (!isWorking) {
      setShiftMenuOpen(false);
      setConfirmAbandonShift(false);
      return;
    }
    setShiftNowMs(Date.now());
    const id = window.setInterval(() => setShiftNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [isWorking]);

  useEffect(() => {
    if (!shiftMenuOpen) {
      setConfirmAbandonShift(false);
    }
  }, [shiftMenuOpen]);

  useEffect(() => {
    if (!clockMenuOpen && !gearMenuOpen && !shiftMenuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (clockMenuOpen && clockWrapRef.current && !clockWrapRef.current.contains(target)) {
        setClockMenuOpen(false);
      }
      if (shiftMenuOpen && shiftWrapRef.current && !shiftWrapRef.current.contains(target)) {
        setShiftMenuOpen(false);
        setConfirmAbandonShift(false);
      }
      if (gearMenuOpen && gearWrapRef.current && !gearWrapRef.current.contains(target)) {
        setGearMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    return () => document.removeEventListener('pointerdown', handleOutside);
  }, [clockMenuOpen, gearMenuOpen, shiftMenuOpen]);

  const { label: timeLabel, emoji: timeEmoji } = TIME_META[timeOfDay];
  const { label: weatherLabel, emoji: weatherEmoji } = getCoherentWeatherMeta(
    weather,
    timeOfDay
  );

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draftName.trim().slice(0, 24);
    if (cleaned.length > 0) {
      onChangePetName(cleaned);
    } else {
      setDraftName(petName);
    }
  };

  const handleSavePlayerProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangePlayerProfile) return;
    const cleaned = draftPlayerName.trim().slice(0, 24);
    if (cleaned.length > 0) {
      onChangePlayerProfile(cleaned, draftPlayerGender);
    } else {
      setDraftPlayerName(playerName);
    }
  };

  return (
    <>
      <header className="pointer-events-none fixed top-0 inset-x-0 z-25 pt-[max(0.5rem,env(safe-area-inset-top))] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] sm:px-4 sm:pt-[max(0.75rem,env(safe-area-inset-top))] flex items-start justify-between gap-1.5 sm:gap-3">
        {/* Left: Retractable Clock + Balance, Active Shift Indicator & Sims-style Action Queue */}
        <div className="flex flex-col items-start gap-1.5 sm:gap-2 min-w-0 flex-1">
          <div className="flex items-center flex-wrap gap-1.5">
            <div ref={clockWrapRef} className="pointer-events-auto relative">
              <button
                type="button"
                onClick={() => {
                  setClockMenuOpen((prev) => !prev);
                  setShiftMenuOpen(false);
                  setGearMenuOpen(false);
                  setCameraMenuOpen(false);
                }}
                aria-expanded={clockMenuOpen}
                aria-label="Relógio, saldo e velocidade do tempo"
                title={`Horário (${timeLabel}) · Clique para pausar ou mudar velocidade`}
                className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-2xl border backdrop-blur-md shadow-[0_6px_20px_rgba(32,24,16,0.14)] text-[11px] sm:text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  timeScale === 0
                    ? 'bg-amber-50/95 border-amber-400 text-[#2B2520]'
                    : 'bg-[#FAF7F2]/92 border-[#DFD5C5] text-[#2B2520] hover:bg-[#FAF7F2]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true">{timeEmoji}</span>
                  <span className="tabular-nums font-bold tracking-tight">{clockText}</span>
                  {timeScale === 0 && (
                    <span className="text-[10.5px] font-bold text-amber-800">⏸</span>
                  )}
                  {timeScale === 2 && (
                    <span className="text-[10.5px] font-bold text-emerald-700">2x</span>
                  )}
                </span>

                <span aria-hidden="true" className="text-[#C7B9A5]">
                  ·
                </span>

                <span className="inline-flex items-center gap-1 text-amber-800 font-bold tabular-nums">
                  <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{coins}</span>
                </span>

                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#7A6E61] transition-transform duration-150 ${
                    clockMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Floating Speed Popover */}
              {clockMenuOpen && (
                <div
                  role="group"
                  aria-label="Controles de tempo"
                  className="absolute left-0 top-full mt-2 bg-[#FAF7F2]/96 backdrop-blur-md border border-[#DFD5C5] rounded-2xl shadow-xl p-1.5 flex items-center gap-1 z-30"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isClockMenuGuarded()) return;
                      onChangeTimeScale(0);
                      setClockMenuOpen(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      timeScale === 0
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-[#5C5044] hover:bg-[#EFE8DC] hover:text-[#2B2520]'
                    }`}
                  >
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isClockMenuGuarded()) return;
                      onChangeTimeScale(1);
                      setClockMenuOpen(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      timeScale === 1
                        ? 'bg-[#2B2520] text-[#FAF7F2] shadow-xs'
                        : 'text-[#5C5044] hover:bg-[#EFE8DC] hover:text-[#2B2520]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>1x</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isClockMenuGuarded()) return;
                      onChangeTimeScale(2);
                      setClockMenuOpen(false);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      timeScale === 2
                        ? 'bg-emerald-700 text-white shadow-xs'
                        : 'text-[#5C5044] hover:bg-[#EFE8DC] hover:text-[#2B2520]'
                    }`}
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>2x</span>
                  </button>
                </div>
              )}
            </div>

            <div
              aria-label={`Clima atual: ${weatherLabel}`}
              title={`Clima atual: ${weatherLabel}`}
              className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1.5 rounded-2xl border border-[#DFD5C5] bg-[#FAF7F2]/92 backdrop-blur-md shadow-[0_6px_20px_rgba(32,24,16,0.14)] text-xs font-semibold text-[#2B2520] whitespace-nowrap"
            >
              <span aria-hidden="true">{weatherEmoji}</span>
              <span>{weatherLabel}</span>
            </div>

            {cafeteriaOpen && (
              <span
                title="Cafeteria aberta na janela especial das 18h"
                className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-2xl bg-amber-900/90 border border-amber-700/70 text-[#FEF3C7] text-[11px] font-semibold shadow-sm whitespace-nowrap"
              >
                <span aria-hidden="true">☕</span>
                <span>Cafeteria aberta</span>
              </span>
            )}

            {isWorking && (() => {
              const remainingMs = Math.max(0, (workEndTime ?? shiftNowMs) - shiftNowMs);
              const shiftPayout = computeEarlyAbandonPayout({
                nowMs: shiftNowMs,
                workStartTime,
                workDurationMs,
                workEndTime,
                activeWorkReward,
                activeWorkXp,
              });
              const progressPct = Math.min(
                100,
                Math.max(0, Math.round(shiftPayout.proporcaoTrabalhada * 100))
              );

              return (
                <div ref={shiftWrapRef} className="pointer-events-auto relative">
                  <button
                    type="button"
                    onClick={() => {
                      setShiftMenuOpen((prev) => !prev);
                      setClockMenuOpen(false);
                      setGearMenuOpen(false);
                      setCameraMenuOpen(false);
                    }}
                    aria-expanded={shiftMenuOpen}
                    aria-label="Turno de trabalho em andamento"
                    title="Turno ativo · Clique para ver tempo restante, ganho parcial ou abandonar"
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl border backdrop-blur-md shadow-[0_6px_20px_rgba(32,24,16,0.14)] text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      shiftMenuOpen
                        ? 'bg-amber-600 border-amber-700 text-white'
                        : 'bg-amber-50/96 border-amber-400 text-amber-950 hover:bg-amber-100'
                    }`}
                  >
                    <Briefcase className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums">{formatShiftCompactPill(remainingMs)}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-150 ${
                        shiftMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {shiftMenuOpen && (
                    <div
                      role="dialog"
                      aria-label="Menu do turno ativo"
                      className="absolute left-0 top-full mt-2 w-72 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto bg-[#FAF7F2]/98 backdrop-blur-md border border-[#DFD5C5] rounded-2xl shadow-xl p-3.5 space-y-3 z-30 text-xs text-[#2B2520]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#2B2520]">
                            <Briefcase className="w-4 h-4 text-amber-700 shrink-0" />
                            <span className="truncate">
                              {activeWorkLabel || 'Turno em Andamento'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6C6054] mt-0.5">
                            {petName} está cumprindo expediente na cidade
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (isShiftMenuGuarded()) return;
                            setShiftMenuOpen(false);
                          }}
                          aria-label="Fechar menu do turno"
                          className="p-1 rounded-lg text-[#6C6054] hover:bg-[#EFE8DC] cursor-pointer shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1.5 bg-white border border-[#E5DDD0] rounded-xl p-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#6C6054]">
                            <Clock className="w-3.5 h-3.5 text-amber-700" />
                            Tempo restante
                          </span>
                          <span className="font-bold tabular-nums text-amber-950">
                            {formatShiftRemaining(remainingMs)}
                          </span>
                        </div>

                        <div className="h-1.5 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-600 rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(3, progressPct)}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="text-[11px] text-[#6C6054]">
                            Acumulado até agora
                          </span>
                          <span className="font-bold tabular-nums text-emerald-800">
                            +{shiftPayout.accumulatedCoins}🪙
                            <span className="text-[10.5px] font-normal text-[#7A6E61]">
                              {' '}
                              / +{activeWorkReward}🪙
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#6C6054]">
                            Ao abandonar (50%)
                          </span>
                          <span className="font-bold tabular-nums text-amber-800">
                            +{shiftPayout.coins}🪙
                            {shiftPayout.xp > 0 ? ` · +${shiftPayout.xp} XP` : ''}
                          </span>
                        </div>
                      </div>

                      {!confirmAbandonShift ? (
                        <button
                          type="button"
                          onClick={() => {
                            if (isShiftMenuGuarded()) return;
                            setConfirmAbandonShift(true);
                          }}
                          className="w-full py-2 px-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800 font-bold hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          Abandonar
                        </button>
                      ) : (
                        <div className="bg-rose-50 border border-rose-200 rounded-xl p-2.5 space-y-2 text-center">
                          <p className="text-[11px] font-semibold text-rose-950 leading-snug">
                            Confirmar abandono? Você receberá 50% proporcional ao tempo trabalhado (+
                            {shiftPayout.coins}🪙
                            {shiftPayout.xp > 0 ? ` e +${shiftPayout.xp} XP` : ''}).
                          </p>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (isShiftAbandonConfirmGuarded()) return;
                                setConfirmAbandonShift(false);
                              }}
                              className="py-1.5 px-2 rounded-lg bg-white border border-[#DFD5C5] text-[#2B2520] font-semibold hover:bg-[#EFE8DC] cursor-pointer"
                            >
                              Continuar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (isShiftAbandonConfirmGuarded()) return;
                                setConfirmAbandonShift(false);
                                setShiftMenuOpen(false);
                                onAbandonWorkEarly?.();
                              }}
                              className="py-1.5 px-2 rounded-lg bg-rose-700 text-white font-bold hover:bg-rose-800 cursor-pointer"
                            >
                              Confirmar Abandonar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {showActionQueue && actionQueue.length > 0 && (
            <div
              role="region"
              aria-label="Fila de ações do pet"
              className="pointer-events-auto flex items-center flex-wrap gap-1.5"
            >
              {actionQueue.slice(0, 8).map((item, idx) => {
                const isActive = idx === 0;
                const isWalking = isActive && item.phase === 'walking';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onCancelQueuedAction?.(item.id)}
                    title={
                      isActive
                        ? `${isWalking ? 'Indo até' : 'Em andamento'}: ${item.label} (toque para cancelar)`
                        : `Na fila (#${idx + 1}): ${item.label} (toque para cancelar)`
                    }
                    aria-label={
                      isActive
                        ? `Cancelar ação em andamento: ${item.label}`
                        : `Cancelar ação na fila: ${item.label}`
                    }
                    className={`group relative flex items-center justify-center rounded-xl backdrop-blur-md transition-all cursor-pointer active:scale-95 ${
                      isActive
                        ? isWalking
                          ? 'w-10 h-10 bg-amber-50/95 border-2 border-amber-500 ring-2 ring-amber-400/30 shadow-[0_6px_16px_rgba(32,24,16,0.18)]'
                          : 'w-10 h-10 bg-emerald-50/95 border-2 border-emerald-500 ring-2 ring-emerald-400/30 shadow-[0_6px_16px_rgba(32,24,16,0.18)]'
                        : 'w-9 h-9 bg-[#FAF7F2]/92 border border-[#DFD5C5] hover:bg-rose-50 hover:border-rose-300 shadow-[0_4px_12px_rgba(32,24,16,0.12)]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={isActive ? 'text-lg leading-none' : 'text-base leading-none'}
                    >
                      {item.emoji}
                    </span>

                    {isActive && (
                      <span
                        aria-hidden="true"
                        className={`absolute -bottom-1 left-1/2 -translate-x-1/2 px-1 rounded-full text-[8px] font-bold leading-tight text-white shadow-xs ${
                          isWalking ? 'bg-amber-600' : 'bg-emerald-600'
                        }`}
                      >
                        {isWalking ? '🚶' : '▶'}
                      </span>
                    )}

                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-[#2B2520]/80 group-hover:bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center shadow-xs transition-colors"
                    >
                      ×
                    </span>
                  </button>
                );
              })}
              {actionQueue.length > 8 && (
                <span className="px-1.5 py-0.5 rounded-lg bg-[#FAF7F2]/90 border border-[#DFD5C5] text-[10px] font-bold text-[#6C6054] tabular-nums">
                  +{actionQueue.length - 8}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: Discreet Retractable Camera Controls + Minimalist Settings Gear Button */}
        <div className="pointer-events-auto flex items-start gap-1.5 shrink-0">
          {onZoomIn && onZoomOut && onRotateLeft && onRotateRight && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setCameraMenuOpen((prev) => !prev);
                  setGearMenuOpen(false);
                  setClockMenuOpen(false);
                  setShiftMenuOpen(false);
                }}
                aria-expanded={cameraMenuOpen}
                aria-label="Controles de câmera 2D"
                title={`Câmera: Zoom e Girar (${cameraRotationDeg}°)`}
                className={`relative flex items-center justify-center w-9 h-9 rounded-2xl backdrop-blur-md border shadow-[0_6px_20px_rgba(32,24,16,0.14)] transition-colors cursor-pointer ${
                  cameraMenuOpen
                    ? 'bg-[#2B2520] border-[#2B2520] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2]/92 border-[#DFD5C5] text-[#2B2520] hover:bg-[#FAF7F2]'
                }`}
              >
                <Camera className="w-4 h-4" />
                {cameraRotationDeg !== 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-1 -right-1 px-1 rounded-full text-[8.5px] font-bold leading-tight tabular-nums border ${
                      cameraMenuOpen
                        ? 'bg-[#FAF7F2] text-[#2B2520] border-[#2B2520]'
                        : 'bg-[#2B2520] text-[#FAF7F2] border-[#FAF7F2]'
                    }`}
                  >
                    {cameraRotationDeg}°
                  </span>
                )}
              </button>

              {cameraMenuOpen && (
                <div
                  role="group"
                  aria-label="Controles de câmera 2D"
                  className="absolute right-0 top-full mt-2 bg-[#FAF7F2]/96 backdrop-blur-md border border-[#DFD5C5] rounded-2xl shadow-xl p-1 flex items-center gap-1 z-30"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!isCameraMenuGuarded()) onZoomIn();
                    }}
                    disabled={cameraZoom >= maxCameraZoom - 0.01}
                    aria-label="Aproximar visualização (Zoom +)"
                    title="Zoom + (Aproximar)"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#2B2520] hover:bg-[#EFE8DC] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isCameraMenuGuarded()) onZoomOut();
                    }}
                    disabled={cameraZoom <= minCameraZoom + 0.01}
                    aria-label="Afastar visualização (Zoom -)"
                    title="Zoom - (Afastar)"
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#2B2520] hover:bg-[#EFE8DC] active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isCameraMenuGuarded()) onRotateLeft();
                    }}
                    aria-label="Girar mapa 90° para a esquerda"
                    title={`Girar 90° para a esquerda (atual: ${cameraRotationDeg}°)`}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#2B2520] hover:bg-[#EFE8DC] active:scale-95 transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isCameraMenuGuarded()) onRotateRight();
                    }}
                    aria-label="Girar mapa 90° para a direita"
                    title={`Girar 90° para a direita (atual: ${cameraRotationDeg}°)`}
                    className="w-8 h-8 rounded-xl flex items-center justify-center text-[#2B2520] hover:bg-[#EFE8DC] active:scale-95 transition-all cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {onToggleBuildMode && (
            <button
              type="button"
              onClick={() => {
                setClockMenuOpen(false);
                setShiftMenuOpen(false);
                setCameraMenuOpen(false);
                setGearMenuOpen(false);
                onToggleBuildMode();
              }}
              aria-pressed={buildMode}
              aria-label={buildMode ? 'Sair de Reformas & Construção' : 'Abrir Reformas & Construção'}
              title={
                buildMode
                  ? 'Reformas & Construção ativo · Clique para voltar ao jogo'
                  : 'Reformas & Construção · Acessar móveis, pisos, instrumentos e organizar a casa'
              }
              className={`relative flex items-center justify-center w-9 h-9 rounded-2xl backdrop-blur-md border shadow-[0_6px_20px_rgba(32,24,16,0.14)] transition-colors cursor-pointer ${
                buildMode
                  ? 'bg-amber-600 border-amber-700 text-white ring-2 ring-amber-400/40'
                  : 'bg-[#FAF7F2]/92 border-[#DFD5C5] text-[#2B2520] hover:bg-[#FAF7F2]'
              }`}
            >
              <Hammer className="w-4 h-4" />
            </button>
          )}

          <div ref={gearWrapRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setGearMenuOpen((prev) => !prev);
                setClockMenuOpen(false);
                setShiftMenuOpen(false);
                setCameraMenuOpen(false);
              }}
              aria-expanded={gearMenuOpen}
              aria-label="Menu de configurações"
              title="Menu, Som e Novo Pet"
              className="relative flex items-center justify-center w-9 h-9 rounded-2xl bg-[#FAF7F2]/92 backdrop-blur-md border border-[#DFD5C5] text-[#2B2520] hover:bg-[#FAF7F2] shadow-[0_6px_20px_rgba(32,24,16,0.14)] transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              {hasUnreadGallery && (
                <span
                  className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-500 border border-white"
                  aria-hidden="true"
                />
              )}
            </button>

          {gearMenuOpen && (
            <div
              role="menu"
              aria-label="Menu do jogo"
              className="absolute right-0 top-full mt-2 w-52 max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto bg-[#FAF7F2]/98 backdrop-blur-md border border-[#DFD5C5] rounded-2xl shadow-xl p-1.5 flex flex-col gap-0.5 z-30"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (isGearMenuGuarded()) return;
                  onToggleMute();
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#2B2520] hover:bg-[#EFE8DC] transition-colors cursor-pointer text-left"
              >
                <span className="inline-flex items-center gap-2">
                  {isMuted ? (
                    <VolumeX className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                  <span>Som</span>
                </span>
                <span className="text-[11px] text-[#6C6054]">
                  {isMuted ? 'Silenciado' : 'Ligado'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (isGearMenuGuarded()) return;
                  setGearMenuOpen(false);
                  setSettingsTab('general');
                  setTutorialResetFeedback(null);
                  setSettingsModalOpen(true);
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-[#2B2520] hover:bg-[#EFE8DC] transition-colors cursor-pointer text-left"
              >
                <span className="inline-flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#5C5044] shrink-0" />
                  <span>Configurações</span>
                </span>
                {hasUnreadGallery && (
                  <span className="text-[10.5px] font-bold text-amber-700">Nova arte</span>
                )}
              </button>

              <div className="my-1 border-t border-[#E5DDD0]" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  if (isGearMenuGuarded()) return;
                  setGearMenuOpen(false);
                  setConfirmResetOpen(true);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer text-left"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>Novo Pet</span>
              </button>
            </div>
          )}
          </div>
        </div>
      </header>

      {/* Configurações Modal */}
      {settingsModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Configurações"
          onClick={() => {
            if (!isSettingsGuarded()) setSettingsModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-5 pt-3.5 sm:pt-4 pb-2.5 border-b border-[#E5DDD0] bg-[#F5EFE6] space-y-2.5 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display font-bold text-base text-[#2B2520]">Configurações</h2>
                <button
                  type="button"
                  onClick={() => {
                    if (isSettingsGuarded()) return;
                    setSettingsModalOpen(false);
                  }}
                  aria-label="Fechar configurações"
                  className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5" role="tablist" aria-label="Abas de configurações">
                <button
                  type="button"
                  role="tab"
                  aria-selected={settingsTab === 'general'}
                  onClick={() => setSettingsTab('general')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    settingsTab === 'general'
                      ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                      : 'bg-white text-[#4A4036] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                  <span>Geral</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={settingsTab === 'tutorials'}
                  onClick={() => {
                    setTutorialResetFeedback(null);
                    setSettingsTab('tutorials');
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    settingsTab === 'tutorials'
                      ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                      : 'bg-white text-[#4A4036] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>Tutoriais</span>
                </button>
              </div>
            </div>

            {settingsTab === 'tutorials' ? (
              <div className="p-4 sm:p-5 space-y-3 text-xs flex-1 min-h-0 overflow-y-auto">
                <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-[#2B2520] text-[13px]">
                        Guias Rápidos e Avisos de Tutorial
                      </h3>
                      <p className="text-[11px] text-[#6C6054] mt-0.5 leading-snug">
                        Consulte como funciona cada sistema do jogo a qualquer momento ou reative os pop-ups marcados como &quot;Não exibir mais&quot;.
                      </p>
                    </div>
                    <span className="px-2 py-1 rounded-lg bg-[#F5EFE6] border border-[#E5DDD0] text-[10.5px] font-bold text-[#5C5044] shrink-0">
                      {dismissedTutorials.length > 0
                        ? `${dismissedTutorials.length}/${TUTORIAL_TOPICS.length} ocultos`
                        : 'Todos ativos'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#EFE8DC]">
                    <span className="text-[11px] text-[#6C6054]">
                      {dismissedTutorials.length > 0
                        ? 'Quer rever os pop-ups ao abrir os sistemas?'
                        : 'Todos os avisos automáticos estão habilitados.'}
                    </span>
                    <button
                      type="button"
                      disabled={dismissedTutorials.length === 0}
                      onClick={() => {
                        onResetTutorials?.();
                        setTutorialResetFeedback(
                          'Avisos reativados! Os tutoriais voltarão a aparecer no primeiro acesso.'
                        );
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold border transition-colors ${
                        dismissedTutorials.length > 0
                          ? 'bg-amber-600 text-white border-amber-700 hover:bg-amber-700 cursor-pointer'
                          : 'bg-[#F5EFE6] text-[#9A8E80] border-[#E5DDD0] cursor-not-allowed'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Reativar Avisos</span>
                    </button>
                  </div>

                  {tutorialResetFeedback && (
                    <p
                      role="status"
                      className="rounded-xl px-3 py-2 text-[11px] font-semibold bg-emerald-50 border border-emerald-200 text-emerald-900"
                    >
                      {tutorialResetFeedback}
                    </p>
                  )}
                </div>

                <div className="space-y-2.5">
                  {TUTORIAL_TOPICS.map((topic) => {
                    const isExpanded = expandedTutorialId === topic.id;
                    const isMutedTopic = dismissedTutorials.includes(topic.id);
                    return (
                      <div
                        key={topic.id}
                        className="rounded-2xl bg-white border border-[#DFD5C5] overflow-hidden"
                      >
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedTutorialId((prev) => (prev === topic.id ? null : topic.id))
                          }
                          className="w-full px-3.5 py-3 flex items-center justify-between gap-2.5 text-left hover:bg-[#FAF7F2] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-8 h-8 rounded-xl border ${topic.accentBorder} ${topic.accentBg} flex items-center justify-center text-base shrink-0`}
                              aria-hidden="true"
                            >
                              {topic.emoji}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-bold text-[#2B2520] text-[13px]">
                                  {topic.title}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border ${
                                    isMutedTopic
                                      ? 'bg-[#F5EFE6] border-[#DFD5C5] text-[#6C6054]'
                                      : `${topic.accentBg} ${topic.accentBorder} ${topic.accentText}`
                                  }`}
                                >
                                  {isMutedTopic ? 'Pop-up oculto' : 'Pop-up ativo'}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#6C6054] line-clamp-1 mt-0.5">
                                {topic.popupSummary}
                              </p>
                            </div>
                          </div>
                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-[#6C6054] shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[#6C6054] shrink-0" />
                          )}
                        </button>

                        {isExpanded && (
                          <div className="px-3.5 pb-3.5 pt-2 border-t border-[#EFE8DC] bg-[#FAF7F2]/70 space-y-2.5">
                            {topic.guideSections.map((sec) => (
                              <div
                                key={sec.heading}
                                className="rounded-xl bg-white border border-[#E5DDD0] px-3 py-2.5 space-y-1"
                              >
                                <h4 className="font-bold text-[#2B2520] text-[11.5px]">
                                  {sec.heading}
                                </h4>
                                <p className="text-[11px] text-[#4A4036] leading-relaxed">
                                  {sec.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
            <div className="p-4 sm:p-5 space-y-4 text-xs flex-1 min-h-0 overflow-y-auto">
              {/* Pet Name */}
              <form onSubmit={handleSaveName} className="space-y-1.5">
                <label className="block font-bold text-[#2B2520]" htmlFor="settings-pet-name">
                  Nome do Pet
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="settings-pet-name"
                    type="text"
                    value={draftName}
                    maxLength={24}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="flex-1 min-w-0 bg-white border border-[#DFD5C5] rounded-xl px-3 py-2 text-base text-[#2B2520] focus:outline-none focus:border-amber-600"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] font-semibold hover:bg-[#3E352E] cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Salvar</span>
                  </button>
                </div>
              </form>

              {/* Player Identity: Name & Eu sou (Homem / Mulher) */}
              {onChangePlayerProfile && (
                <form onSubmit={handleSavePlayerProfile} className="space-y-2 pt-2 border-t border-[#E5DDD0]">
                  <label className="block font-bold text-[#2B2520]" htmlFor="settings-player-name">
                    Seu Nome & Tratamento
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="settings-player-name"
                      type="text"
                      value={draftPlayerName}
                      maxLength={24}
                      placeholder="Digite seu nome..."
                      onChange={(e) => setDraftPlayerName(e.target.value)}
                      className="flex-1 min-w-0 bg-white border border-[#DFD5C5] rounded-xl px-3 py-2 text-base text-[#2B2520] focus:outline-none focus:border-amber-600"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] font-semibold hover:bg-[#3E352E] cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Salvar</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#5C5044]">Eu sou:</span>
                    <div className="grid grid-cols-2 gap-1.5 w-44" role="radiogroup" aria-label="Eu sou">
                      {PLAYER_GENDER_OPTIONS.map((opt) => {
                        const active = draftPlayerGender === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => {
                              setDraftPlayerGender(opt.value);
                              const cleaned = draftPlayerName.trim().slice(0, 24);
                              if (cleaned.length > 0) {
                                onChangePlayerProfile(cleaned, opt.value);
                              } else {
                                onChangePlayerProfile(playerName, opt.value);
                              }
                            }}
                            className={`px-2.5 py-1.5 rounded-xl font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                                : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </form>
              )}

              {/* Volume Control: Mudo / Baixo / Médio / Alto */}
              <div className="space-y-2 pt-2 border-t border-[#E5DDD0]">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#2B2520] inline-flex items-center gap-1.5">
                    {volumeLevel === 'mute' ? (
                      <VolumeX className="w-3.5 h-3.5 text-rose-600" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                    )}
                    <span>Volume do Som</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#6C6054]">
                    {volumeLevel === 'mute'
                      ? 'Mudo'
                      : volumeLevel === 'low'
                        ? 'Baixo'
                        : volumeLevel === 'medium'
                          ? 'Médio'
                          : 'Alto'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Volume do som">
                  {(
                    [
                      { id: 'mute', label: 'Mudo' },
                      { id: 'low', label: 'Baixo' },
                      { id: 'medium', label: 'Médio' },
                      { id: 'high', label: 'Alto' },
                    ] as const
                  ).map((opt) => {
                    const active = volumeLevel === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChangeVolumeLevel(opt.id)}
                        className={`px-2 py-2 rounded-xl font-semibold border transition-colors cursor-pointer ${
                          active
                            ? opt.id === 'mute'
                              ? 'bg-rose-600 text-white border-rose-700'
                              : 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                            : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Soft Rain Ambient Sound Control */}
              {onToggleRainSound && (
                <div className="pt-2 border-t border-[#E5DDD0] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#2B2520] inline-flex items-center gap-1.5">
                      <CloudRain className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      <span>Som de Chuva Suave</span>
                    </p>
                    <p className="text-[11px] text-[#6C6054] leading-snug">
                      {!rainSoundEnabled
                        ? 'Desativado: o som ambiente de chuva não tocará durante tempestades.'
                        : volumeLevel === 'mute'
                          ? 'Habilitado, mas silenciado porque o volume está no Mudo.'
                          : weather === 'rainy'
                            ? 'Tocando suavemente agora com o clima chuvoso.'
                            : 'Habilitado: toca em tom calmo e discreto sempre que chover.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rainSoundEnabled}
                    onClick={onToggleRainSound}
                    className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer shrink-0 ${
                      rainSoundEnabled
                        ? 'bg-sky-700 text-white border-sky-800'
                        : 'bg-white text-[#4A4036] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {rainSoundEnabled ? 'Ativado' : 'Desativado'}
                  </button>
                </div>
              )}

              {/* Weather, Camera & Gallery */}
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E5DDD0]">
                <div
                  aria-label={`Clima atual: ${weatherLabel}`}
                  title={`Clima atual: ${weatherLabel} (muda naturalmente)`}
                  className="flex flex-col items-center justify-center gap-0.5 px-2 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] text-[#2B2520] font-semibold text-center"
                >
                  <span className="text-[11px] text-[#6C6054]">Clima</span>
                  <span>
                    {weatherEmoji} {weatherLabel}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onCenterOnPet();
                    setSettingsModalOpen(false);
                  }}
                  className="flex flex-col items-center justify-center gap-0.5 px-2 py-2.5 rounded-xl bg-white border border-[#DFD5C5] hover:bg-[#EFE8DC] text-[#2B2520] font-semibold cursor-pointer text-center"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  <span>{cameraFollowsPet ? 'Seguindo' : 'Focar Pet'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSettingsModalOpen(false);
                    onOpenGallery();
                  }}
                  className="flex flex-col items-center justify-center gap-0.5 px-2 py-2.5 rounded-xl bg-white border border-[#DFD5C5] hover:bg-[#EFE8DC] text-[#2B2520] font-semibold cursor-pointer text-center"
                >
                  <Frame className="w-3.5 h-3.5" />
                  <span>Galeria ({galleryTotalCount})</span>
                </button>
              </div>

              {onToggleAdultMode && (
                <div className="pt-2 border-t border-[#E5DDD0] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold text-[#2B2520]">Modo +18 Sem Filtro / Super Sincero</p>
                    <p className="text-[11px] text-[#6C6054] leading-snug">
                      Quando ativado, o pet libera respostas sem filtro e xingamentos pesados se for negligenciado.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={adultMode}
                    onClick={onToggleAdultMode}
                    className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer shrink-0 ${
                      adultMode
                        ? 'bg-rose-600 text-white border-rose-700'
                        : 'bg-white text-[#4A4036] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {adultMode ? 'Ativado (+18)' : 'Desativado'}
                  </button>
                </div>
              )}

              {/* Gemini API Key & Offline Mode Section */}
              <div className="pt-2 border-t border-[#E5DDD0] space-y-2">
                {onToggleAiOfflineMode && (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-[#2B2520]">Modo Sem IA (Local Limitado)</p>
                      <p className="text-[11px] text-[#6C6054] leading-snug">
                        {aiOfflineMode
                          ? 'Ativado: o pet usa apenas falas e diário locais. Desative ou salve uma chave abaixo para usar a IA Gemini.'
                          : 'Desativado: o jogo usa sua chave Gemini quando disponível.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={aiOfflineMode}
                      onClick={onToggleAiOfflineMode}
                      className={`px-3 py-1.5 rounded-xl font-bold border transition-colors cursor-pointer shrink-0 ${
                        aiOfflineMode
                          ? 'bg-amber-600 text-white border-amber-700'
                          : 'bg-white text-[#4A4036] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                      }`}
                    >
                      {aiOfflineMode ? 'Sem IA' : 'Usar IA'}
                    </button>
                  </div>
                )}
                <GeminiApiKeyPanel defaultExpanded />
              </div>

              {/* Backup / Save Point Section */}
              <div className="space-y-2 pt-3 border-t border-[#E5DDD0]">
                <div>
                  <h3 className="font-bold text-[#2B2520]">Backup / Save Point</h3>
                  <p className="text-[11px] text-[#6C6054] mt-0.5 leading-relaxed">
                    Salve todo o progresso (pet, casa, móveis, inventário, habilidades, moedas e desejos) em um arquivo .json para restaurar em qualquer versão.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onExportSave();
                      setSaveFeedback({
                        ok: true,
                        text: 'Backup .json exportado com sucesso!',
                      });
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>💾 Exportar Save (.json)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSaveFeedback(null);
                      fileInputRef.current?.click();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] font-semibold hover:bg-[#EFE8DC] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 shrink-0" />
                    <span>📂 Importar Save (.json)</span>
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      const text = typeof reader.result === 'string' ? reader.result : '';
                      const result = onImportSave(text);
                      setSaveFeedback({ ok: result.ok, text: result.message });
                      if (result.ok) {
                        window.setTimeout(() => {
                          setSettingsModalOpen(false);
                          setSaveFeedback(null);
                        }, 900);
                      }
                    };
                    reader.onerror = () => {
                      setSaveFeedback({
                        ok: false,
                        text: 'Não foi possível ler o arquivo selecionado.',
                      });
                    };
                    reader.readAsText(file);
                  }}
                />

                {saveFeedback && (
                  <p
                    role="status"
                    className={`rounded-xl px-3 py-2 text-[11px] font-semibold border ${
                      saveFeedback.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    {saveFeedback.text}
                  </p>
                )}
              </div>
            </div>
            )}
          </div>
        </div>
      )}

      {/* Permanent Reset Confirmation Modal for "Novo Pet" */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="reset-pet-title"
          aria-describedby="reset-pet-desc"
          onClick={() => {
            if (isConfirmResetGuarded()) return;
            setConfirmResetOpen(false);
          }}
        >
          <div
            className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-rose-200 bg-rose-50 flex items-center gap-2.5 shrink-0">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
              <h2 id="reset-pet-title" className="font-display font-bold text-base text-rose-950">
                Criar Novo Pet?
              </h2>
            </div>

            <div className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
              <p id="reset-pet-desc" className="text-xs sm:text-sm text-[#3D352E] leading-relaxed">
                Atenção: ao iniciar um novo jogo,{' '}
                <strong className="text-rose-800">
                  o pet atual ({petName}), sua casa e todo o progresso serão excluídos permanentemente
                </strong>{' '}
                antes de reiniciar. Essa ação não pode ser desfeita.
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (isConfirmResetGuarded()) return;
                    setConfirmResetOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-[#DFD5C5] bg-white text-[#2B2520] text-xs font-semibold hover:bg-[#EFE8DC] transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (isConfirmResetGuarded()) return;
                    setConfirmResetOpen(false);
                    onResetNewPet();
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
                >
                  Excluir Tudo e Criar Novo Pet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
