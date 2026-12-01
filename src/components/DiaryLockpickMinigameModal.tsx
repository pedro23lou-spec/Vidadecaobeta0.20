import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, Lock, Paperclip, ShieldAlert, Unlock, X } from 'lucide-react';
import {
  DIARY_LOCKPICK_FAIL_CHANCE,
  rollDiaryLockpickBreakthrough,
} from '../services/lifeSystems';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface DiaryLockpickMinigameModalProps {
  isOpen: boolean;
  petName: string;
  awayReason?: 'working' | 'away';
  onClose: () => void;
  onAttemptSuccess: () => void;
  onAttemptFailed: (reason: 'minigame_fail' | 'post_roll') => void;
}

type ModalPhase = 'tutorial' | 'playing' | 'testing' | 'won' | 'failed_minigame' | 'failed_jam';

interface PinSpec {
  targetCenter: number;
  targetWidth: number;
  speed: number;
}

const PIN_COUNT = 5;
const MAX_CLIPS = 2;
const TIME_LIMIT_SEC = 22;

const PIN_DIFFICULTY: Array<{ width: number; speed: number }> = [
  { width: 18, speed: 94 },
  { width: 15, speed: 112 },
  { width: 12.5, speed: 130 },
  { width: 10.5, speed: 148 },
  { width: 8.5, speed: 168 },
];

function createLockpickPins(): PinSpec[] {
  return PIN_DIFFICULTY.map((cfg) => ({
    targetCenter: 18 + Math.random() * 64,
    targetWidth: cfg.width,
    speed: cfg.speed,
  }));
}

export const DiaryLockpickMinigameModal: React.FC<DiaryLockpickMinigameModalProps> = ({
  isOpen,
  petName,
  awayReason = 'working',
  onClose,
  onAttemptSuccess,
  onAttemptFailed,
}) => {
  const [phase, setPhase] = useState<ModalPhase>('tutorial');
  const [pins, setPins] = useState<PinSpec[]>(() => createLockpickPins());
  const [currentPinIdx, setCurrentPinIdx] = useState(0);
  const [clipsLeft, setClipsLeft] = useState(MAX_CLIPS);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT_SEC);
  const [needlePos, setNeedlePos] = useState(12);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [failReason, setFailReason] = useState<'clips' | 'timeout'>('clips');

  const needleRef = useRef(12);
  const dirRef = useRef(1);
  const resolvedRef = useRef(false);
  const testingTimeoutRef = useRef<number | null>(null);

  const { guard, isGuarded, arm } = useMenuOpenGuard(
    isOpen,
    750,
    `${phase}:${currentPinIdx === 0 ? 'start' : 'progress'}`
  );

  const clearTestingTimeout = () => {
    if (testingTimeoutRef.current !== null) {
      window.clearTimeout(testingTimeoutRef.current);
      testingTimeoutRef.current = null;
    }
  };

  const resetMinigame = useCallback(() => {
    clearTestingTimeout();
    resolvedRef.current = false;
    setPins(createLockpickPins());
    setCurrentPinIdx(0);
    setClipsLeft(MAX_CLIPS);
    setTimeLeft(TIME_LIMIT_SEC);
    setNeedlePos(12);
    needleRef.current = 12;
    dirRef.current = 1;
    setFeedback(null);
    setFailReason('clips');
  }, []);

  useEffect(() => {
    if (isOpen) {
      resetMinigame();
      setPhase('tutorial');
    } else {
      clearTestingTimeout();
    }
    return () => clearTestingTimeout();
  }, [isOpen, resetMinigame]);

  const activePin = pins[Math.min(currentPinIdx, pins.length - 1)];

  // Needle animation loop during playing
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const speed = activePin?.speed ?? 110;
      let next = needleRef.current + dirRef.current * speed * dt;
      if (next >= 96) {
        next = 96;
        dirRef.current = -1;
      } else if (next <= 4) {
        next = 4;
        dirRef.current = 1;
      }
      needleRef.current = next;
      setNeedlePos(next);
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [activePin?.speed, isOpen, phase]);

  // Countdown timer during playing
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, Number((prev - 0.1).toFixed(1)));
        if (next <= 0 && !resolvedRef.current) {
          resolvedRef.current = true;
          soundFx.playRepairFail();
          setFailReason('timeout');
          setPhase('failed_minigame');
          onAttemptFailed('minigame_fail');
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [isOpen, onAttemptFailed, phase]);

  const handleTryPin = useCallback(() => {
    if (phase !== 'playing' || resolvedRef.current || !activePin) return;
    const half = activePin.targetWidth / 2;
    const minGreen = activePin.targetCenter - half;
    const maxGreen = activePin.targetCenter + half;
    const pos = needleRef.current;

    if (pos >= minGreen && pos <= maxGreen) {
      soundFx.playCookHit(currentPinIdx);
      const nextIdx = currentPinIdx + 1;
      if (nextIdx >= PIN_COUNT) {
        resolvedRef.current = true;
        setCurrentPinIdx(PIN_COUNT);
        setFeedback('🔄 Todos os 5 pinos alinhados! Girando o cilindro com o clips...');
        setPhase('testing');
        testingTimeoutRef.current = window.setTimeout(() => {
          const opened = rollDiaryLockpickBreakthrough(DIARY_LOCKPICK_FAIL_CHANCE);
          if (opened) {
            soundFx.playRepairSuccess();
            arm();
            setPhase('won');
          } else {
            soundFx.playRepairFail();
            arm();
            setPhase('failed_jam');
            onAttemptFailed('post_roll');
          }
        }, 720);
      } else {
        setCurrentPinIdx(nextIdx);
        setFeedback(`🔓 Pino ${nextIdx}/${PIN_COUNT} encaixado!`);
        // Randomize starting sweep direction on next pin for extra challenge
        dirRef.current = Math.random() < 0.5 ? 1 : -1;
      }
    } else {
      const nextClips = clipsLeft - 1;
      setClipsLeft(nextClips);
      soundFx.playCookMiss();
      if (nextClips <= 0) {
        resolvedRef.current = true;
        soundFx.playRepairFail();
        setFailReason('clips');
        arm();
        setPhase('failed_minigame');
        onAttemptFailed('minigame_fail');
      } else {
        setFeedback('⚠️ O clips entortou! Último clips restante — mire com precisão!');
      }
    }
  }, [activePin, arm, clipsLeft, currentPinIdx, onAttemptFailed, phase]);

  // Keyboard support (Space / Enter during playing)
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'Enter') {
        e.preventDefault();
        handleTryPin();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTryPin, isOpen, phase]);

  if (!isOpen) return null;

  const isLockedInAttempt = phase === 'playing' || phase === 'testing';
  const failChancePct = Math.round(DIARY_LOCKPICK_FAIL_CHANCE * 100);
  const greenLeft = activePin ? Math.max(4, activePin.targetCenter - activePin.targetWidth / 2) : 40;
  const greenWidth = activePin ? activePin.targetWidth : 12;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/74 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Destrancar Cadeado do Diário com Clips"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLockedInAttempt && !isGuarded()) {
          if (phase === 'won') {
            onAttemptSuccess();
          } else {
            onClose();
          }
        }
      }}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-y-auto">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5ECE8] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                phase === 'won'
                  ? 'bg-emerald-100 text-emerald-700'
                  : phase === 'failed_jam' || phase === 'failed_minigame'
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-amber-100 text-amber-800'
              }`}
            >
              {phase === 'won' ? (
                <Unlock className="w-5 h-5" />
              ) : (
                <Paperclip className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                Cadeado do Diário
              </h2>
              <p className="text-xs text-[#6C6054] truncate">
                {phase === 'won'
                  ? 'Destrancado com o clips!'
                  : phase === 'failed_jam' || phase === 'failed_minigame'
                    ? 'A tentativa falhou · 30 min de espera'
                    : 'Desafio difícil com clips'}
              </p>
            </div>
          </div>

          {!isLockedInAttempt && (
            <button
              type="button"
              onClick={guard(phase === 'won' ? onAttemptSuccess : onClose)}
              aria-label="Fechar minigame do cadeado"
              className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5">
          {phase === 'tutorial' && (
            <MinigameTutorialCard
              emoji="📎"
              title="Destrancar Cadeado com Clips (Difícil)"
              howToPlay={`Trave os ${PIN_COUNT} pinos do cadeado em sequência parando o ponteiro dentro da faixa verde (que fica mais estreita e rápida a cada pino). Você tem ${MAX_CLIPS} clips e ${TIME_LIMIT_SEC} segundos.`}
              howToWin={`Mesmo alinhando todos os pinos, há cerca de ${failChancePct}% de chance do cadeado emperrar e não abrir. Se quebrar os clips, acabar o tempo ou o cadeado não abrir, entra em cooldown de 30 minutos!`}
              buttonLabel="Tentar com Clips"
              onStart={() => {
                soundFx.unlock();
                soundFx.playPlace();
                resetMinigame();
                setPhase('playing');
              }}
            />
          )}

          {(phase === 'playing' || phase === 'testing') && (
            <div className="space-y-4">
              {/* Top Stats */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="bg-white border border-[#E5DDD0] rounded-xl py-2 px-2">
                  <p className="text-[10px] font-bold uppercase text-[#7A6E61]">Pinos</p>
                  <p className="font-display font-bold text-sm text-[#2B2520] tabular-nums">
                    {Math.min(currentPinIdx, PIN_COUNT)}/{PIN_COUNT}
                  </p>
                </div>
                <div className="bg-white border border-[#E5DDD0] rounded-xl py-2 px-2">
                  <p className="text-[10px] font-bold uppercase text-[#7A6E61]">Clips</p>
                  <p className="font-display font-bold text-sm text-amber-800 tabular-nums">
                    {'📎'.repeat(Math.max(0, clipsLeft))}
                    {clipsLeft <= 0 ? '0' : ''}
                  </p>
                </div>
                <div
                  className={`border rounded-xl py-2 px-2 ${
                    timeLeft <= 6
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : 'bg-white border-[#E5DDD0] text-[#2B2520]'
                  }`}
                >
                  <p className="text-[10px] font-bold uppercase text-[#7A6E61]">Tempo</p>
                  <p className="font-display font-bold text-sm tabular-nums inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {timeLeft.toFixed(1)}s
                  </p>
                </div>
              </div>

              {/* Padlock Pins Visual */}
              <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-semibold text-amber-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5" />
                    Tambor do Cadeado
                  </span>
                  <span>
                    {phase === 'testing'
                      ? 'Testando giro...'
                      : `Pino ${currentPinIdx + 1} de ${PIN_COUNT}`}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {pins.map((_, idx) => {
                    const unlocked = idx < currentPinIdx;
                    const active = idx === currentPinIdx && phase === 'playing';
                    return (
                      <div
                        key={idx}
                        className={`h-14 rounded-xl border-2 flex flex-col items-center justify-end p-1.5 transition-all ${
                          unlocked
                            ? 'bg-emerald-950/90 border-emerald-400'
                            : active
                              ? 'bg-amber-950/80 border-amber-400 ring-2 ring-amber-400/35'
                              : 'bg-slate-800 border-slate-600'
                        }`}
                      >
                        <div
                          className={`w-3.5 rounded-full transition-all duration-200 ${
                            unlocked
                              ? 'h-8 bg-emerald-400 mb-2'
                              : active
                                ? 'h-6 bg-amber-300'
                                : 'h-4 bg-slate-500'
                          }`}
                        />
                        <span className="text-[9px] font-bold text-slate-300 mt-1">
                          P{idx + 1}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Precision Bar */}
                <div className="space-y-1.5 pt-1">
                  <div className="relative h-10 w-full rounded-xl bg-slate-800 border-2 border-slate-600 overflow-hidden">
                    <div
                      className="absolute inset-y-0 bg-emerald-500/90 border-x-2 border-white flex items-center justify-center"
                      style={{
                        left: `${greenLeft}%`,
                        width: `${greenWidth}%`,
                      }}
                    >
                      <span className="text-[9px] font-extrabold text-white uppercase tracking-tight">
                        Ok
                      </span>
                    </div>
                    <div
                      className="absolute top-0 bottom-0 w-2 -ml-1 bg-amber-300 border border-[#1B1612] rounded-full shadow-sm"
                      style={{ left: `${needlePos}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 text-center">
                    {phase === 'testing'
                      ? 'Girando o miolo com cuidado...'
                      : 'Toque em "Travar Pino" ou pressione Espaço na faixa verde!'}
                  </p>
                </div>
              </div>

              {feedback && (
                <p className="text-center text-xs font-bold text-[#2B2520]">{feedback}</p>
              )}

              <button
                type="button"
                disabled={phase !== 'playing'}
                onClick={handleTryPin}
                className="w-full py-3 px-4 rounded-2xl bg-[#7C2D49] hover:bg-[#64223A] disabled:opacity-55 text-white font-display font-bold text-sm shadow-sm active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Paperclip className="w-4 h-4" />
                <span>
                  {phase === 'testing'
                    ? 'Girando o cadeado...'
                    : `Travar Pino ${currentPinIdx + 1}/${PIN_COUNT}`}
                </span>
              </button>
            </div>
          )}

          {phase === 'won' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
              <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto" />
              <h3 className="font-display font-bold text-lg text-emerald-950">
                🔓 Cadeado aberto com o clips!
              </h3>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Clic! Você conseguiu destrancar o cadeado do diário enquanto{' '}
                <strong>{petName}</strong>{' '}
                {awayReason === 'working' ? 'está fora trabalhando' : 'está fora de casa'}.
              </p>
              <button
                type="button"
                onClick={guard(onAttemptSuccess)}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
              >
                📖 Ler Diário Agora
              </button>
            </div>
          )}

          {phase === 'failed_jam' && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-center space-y-3">
              <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
              <h3 className="font-display font-bold text-base text-rose-950">
                🔒 O cadeado não abriu!
              </h3>
              <p className="text-xs text-rose-900 leading-relaxed">
                Você completou todos os pinos, mas o clips escorregou na trava final e{' '}
                <strong>o cadeado continuou trancado</strong>. O diário segue bloqueado enquanto{' '}
                <strong>{petName}</strong>{' '}
                {awayReason === 'working' ? 'estiver trabalhando' : 'estiver fora de casa'}.
              </p>
              <div className="rounded-xl bg-white/90 border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-800">
                ⏳ Cooldown de 30 minutos ativado para tentar com clips novamente.
              </div>
              <button
                type="button"
                onClick={guard(onClose)}
                className="px-5 py-2.5 rounded-xl bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer"
              >
                Voltar
              </button>
            </div>
          )}

          {phase === 'failed_minigame' && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
              <h3 className="font-display font-bold text-base text-rose-950">
                {failReason === 'timeout'
                  ? '⏱️ O tempo acabou e o cadeado não abriu!'
                  : '📎 O clips quebrou dentro do cadeado!'}
              </h3>
              <p className="text-xs text-rose-900 leading-relaxed">
                Não foi possível destrancar o diário dessa vez. Ele continua fechado até{' '}
                <strong>{petName}</strong> voltar para casa.
              </p>
              <div className="rounded-xl bg-white/90 border border-rose-200 px-3 py-2 text-[11px] font-bold text-rose-800">
                ⏳ Cooldown de 30 minutos ativado para nova tentativa com clips.
              </div>
              <button
                type="button"
                onClick={guard(onClose)}
                className="px-5 py-2.5 rounded-xl bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 cursor-pointer"
              >
                Voltar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
