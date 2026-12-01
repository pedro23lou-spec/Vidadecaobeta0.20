import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Music, Sparkles, Trophy, X } from 'lucide-react';
import type { InstrumentFamily } from '../types/game';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface RhythmMinigameModalProps {
  isOpen: boolean;
  family: InstrumentFamily;
  instrumentName: string;
  petName: string;
  musicLevel: number;
  onClose: () => void;
  onComplete: (result: {
    family: InstrumentFamily;
    hits: number;
    misses: number;
    totalNotes: number;
    score: number;
    maxCombo: number;
  }) => void;
}

interface RhythmNote {
  id: number;
  lane: 0 | 1 | 2 | 3;
  spawnAtMs: number;
  yPct: number;
  resolved: boolean;
  hitResult?: 'perfect' | 'good' | 'miss';
}

const LANE_KEYS = ['A', 'S', 'D', 'F'] as const;
const LANE_CODES = ['KeyA', 'KeyS', 'KeyD', 'KeyF'] as const;
const LANE_COLORS = [
  'from-rose-500 to-rose-600 border-rose-700',
  'from-amber-500 to-amber-600 border-amber-700',
  'from-emerald-500 to-emerald-600 border-emerald-700',
  'from-sky-500 to-sky-600 border-sky-700',
] as const;

const TOTAL_NOTES = 24;
const HIT_LINE_Y = 82; // %
const FALL_DURATION_SEC = 1.65;

function getFamilyLabels(family: InstrumentFamily) {
  if (family === 'drums') {
    return {
      emoji: '🥁',
      laneLabels: ['Bumbo', 'Caixa', 'Tom', 'Prato'],
    };
  }
  if (family === 'keyboard') {
    return {
      emoji: '🎹',
      laneLabels: ['Dó', 'Ré', 'Mi', 'Sol'],
    };
  }
  return {
    emoji: '🎸',
    laneLabels: ['Corda 1', 'Corda 2', 'Corda 3', 'Corda 4'],
  };
}

function buildNoteChart(family: InstrumentFamily): RhythmNote[] {
  const intervalMs = family === 'drums' ? 680 : family === 'keyboard' ? 740 : 720;
  const notes: RhythmNote[] = [];
  let prevLane = 0;
  for (let i = 0; i < TOTAL_NOTES; i++) {
    let lane = (Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3);
    if (i > 0 && Math.random() < 0.4) {
      lane = ((prevLane + 1) % 4) as 0 | 1 | 2 | 3;
    }
    prevLane = lane;
    notes.push({
      id: i,
      lane,
      spawnAtMs: 500 + i * intervalMs,
      yPct: -12,
      resolved: false,
    });
  }
  return notes;
}

export const RhythmMinigameModal: React.FC<RhythmMinigameModalProps> = ({
  isOpen,
  family,
  instrumentName,
  petName,
  musicLevel,
  onClose,
  onComplete,
}) => {
  const [phase, setPhase] = useState<'tutorial' | 'playing' | 'finished'>('tutorial');
  const [notesState, setNotesState] = useState<RhythmNote[]>([]);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<string | null>(null);
  const [flashLane, setFlashLane] = useState<number | null>(null);

  const notesRef = useRef<RhythmNote[]>([]);
  const startMsRef = useRef(0);
  const statsRef = useRef({ hits: 0, misses: 0, combo: 0, maxCombo: 0, score: 0 });
  const reportedRef = useRef(false);

  const labels = getFamilyLabels(family);

  useEffect(() => {
    if (!isOpen) return;
    setPhase('tutorial');
    setNotesState([]);
    setHits(0);
    setMisses(0);
    setCombo(0);
    setMaxCombo(0);
    setScore(0);
    setLastFeedback(null);
    setFlashLane(null);
    reportedRef.current = false;
  }, [isOpen, family, instrumentName]);

  const startSession = useCallback(() => {
    soundFx.unlock();
    const chart = buildNoteChart(family);
    notesRef.current = chart;
    statsRef.current = { hits: 0, misses: 0, combo: 0, maxCombo: 0, score: 0 };
    startMsRef.current = performance.now();
    reportedRef.current = false;
    setNotesState(chart);
    setHits(0);
    setMisses(0);
    setCombo(0);
    setMaxCombo(0);
    setScore(0);
    setLastFeedback(null);
    setPhase('playing');
  }, [family]);

  const triggerLane = useCallback(
    (laneIndex: 0 | 1 | 2 | 3) => {
      if (phase !== 'playing') return;
      setFlashLane(laneIndex);
      window.setTimeout(() => {
        setFlashLane((prev) => (prev === laneIndex ? null : prev));
      }, 120);

      // Find closest unresolved note in this lane near HIT_LINE_Y
      let bestNote: RhythmNote | null = null;
      let bestDist = Infinity;
      for (const note of notesRef.current) {
        if (note.resolved || note.lane !== laneIndex) continue;
        if (note.yPct < 55 || note.yPct > 98) continue;
        const dist = Math.abs(note.yPct - HIT_LINE_Y);
        if (dist < bestDist) {
          bestDist = dist;
          bestNote = note;
        }
      }

      if (bestNote && bestDist <= 14) {
        bestNote.resolved = true;
        const isPerfect = bestDist <= 6.5;
        bestNote.hitResult = isPerfect ? 'perfect' : 'good';
        soundFx.playInstrumentNote(family, musicLevel, laneIndex, true);

        const nextCombo = statsRef.current.combo + 1;
        statsRef.current.hits += 1;
        statsRef.current.combo = nextCombo;
        statsRef.current.maxCombo = Math.max(statsRef.current.maxCombo, nextCombo);
        statsRef.current.score += isPerfect ? 100 + nextCombo * 5 : 65 + nextCombo * 3;

        setHits(statsRef.current.hits);
        setCombo(nextCombo);
        setMaxCombo(statsRef.current.maxCombo);
        setScore(statsRef.current.score);
        setLastFeedback(isPerfect ? '✨ Perfeito!' : '🎵 Bom!');
      } else {
        soundFx.playInstrumentNote(family, musicLevel, laneIndex, false);
        statsRef.current.combo = 0;
        statsRef.current.misses += 1;
        setCombo(0);
        setMisses(statsRef.current.misses);
        setLastFeedback('💨 Errou o tempo!');
      }
    },
    [family, musicLevel, phase]
  );

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const idx = LANE_CODES.indexOf(e.code as (typeof LANE_CODES)[number]);
      if (idx >= 0) {
        e.preventDefault();
        triggerLane(idx as 0 | 1 | 2 | 3);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, phase, triggerLane]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsedMs = now - startMsRef.current;
      let anyPending = false;

      for (const note of notesRef.current) {
        if (note.resolved) continue;
        const sinceSpawnSec = (elapsedMs - note.spawnAtMs) / 1000;
        if (sinceSpawnSec < 0) {
          note.yPct = -12;
          anyPending = true;
          continue;
        }
        const progress = sinceSpawnSec / FALL_DURATION_SEC;
        note.yPct = -8 + progress * (HIT_LINE_Y + 8);
        if (note.yPct > 97) {
          note.resolved = true;
          note.hitResult = 'miss';
          statsRef.current.misses += 1;
          statsRef.current.combo = 0;
          setMisses(statsRef.current.misses);
          setCombo(0);
        } else {
          anyPending = true;
        }
      }

      setNotesState([...notesRef.current]);

      if (!anyPending && !reportedRef.current) {
        reportedRef.current = true;
        setPhase('finished');
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, phase]);

  const { guard } = useMenuOpenGuard(
    isOpen,
    750,
    phase === 'finished' ? 'finished' : `${family}:${instrumentName}`
  );

  if (!isOpen) return null;

  const accuracyPct =
    hits + misses > 0 ? Math.round((hits / Math.max(1, TOTAL_NOTES)) * 100) : 0;
  const xpPreview = Math.max(18, Math.min(48, 16 + hits + Math.floor(maxCombo * 0.5)));
  const funPreview = Math.max(15, Math.min(28, 14 + Math.floor(hits * 0.5)));
  const audioStageLabel =
    musicLevel >= 6
      ? 'Nv. 6+ · Melodias & Harmonia Rica'
      : musicLevel >= 3
        ? 'Nv. 3–5 · Acordes Limpos'
        : 'Nv. 1–2 · Notas Iniciantes';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/72 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Jogar Junto: ${instrumentName}`}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] flex items-center gap-2 flex-wrap">
              <Music className="w-4 h-4 text-violet-700 shrink-0" />
              <span className="truncate">{instrumentName}</span>
              <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-900 text-[10px] font-bold tabular-nums">
                Música Nv. {musicLevel}
              </span>
            </h2>
            <p className="text-[11px] text-[#6C6054] truncate">
              {audioStageLabel} · Alto ganho de XP de Música &amp; Diversão
            </p>
          </div>
          {phase !== 'playing' && (
            <button
              type="button"
              onClick={guard(onClose)}
              aria-label="Fechar minigame rítmico"
              className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-3.5">
          {phase === 'tutorial' && (
            <MinigameTutorialCard
              emoji={labels.emoji}
              title={`Jogar Junto com ${petName}`}
              howToPlay="Notas vão descer pelas 4 colunas rítmicas! Aperte A, S, D, F no teclado ou toque nos botões coloridos na base quando a nota cruzar a linha dourada."
              howToWin="Acerte o ritmo para ganhar alto XP de Música (+18 a +48 XP), bônus extra de Diversão e fazer o som do instrumento evoluir a cada nível!"
              onStart={startSession}
            />
          )}

          {phase === 'playing' && (
            <>
              {/* Scoreboard */}
              <div className="flex items-center justify-between text-xs font-bold text-[#2B2520] bg-white border border-[#E5DDD0] rounded-2xl px-3.5 py-2 tabular-nums">
                <span>Acertos: {hits}/{TOTAL_NOTES}</span>
                <span className="text-violet-700">Combo: {combo}x</span>
                <span className="text-amber-700">{score} pts</span>
              </div>

              {/* Falling Notes Track */}
              <div className="relative h-[300px] w-full rounded-2xl bg-[#181523] border-2 border-[#352F4B] overflow-hidden select-none">
                {/* 4 Column Dividers */}
                <div className="absolute inset-0 grid grid-cols-4">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className={`border-r last:border-r-0 border-white/10 transition-colors ${
                        flashLane === idx ? 'bg-white/12' : ''
                      }`}
                    />
                  ))}
                </div>

                {/* Target Hit Line */}
                <div
                  className="absolute inset-x-0 h-3 bg-amber-400/25 border-y border-amber-300/80"
                  style={{ top: `${HIT_LINE_Y - 1.5}%` }}
                />

                {/* Notes */}
                {notesState.map((note) => {
                  if (note.resolved && note.hitResult !== 'miss') return null;
                  if (note.yPct < -10 || note.yPct > 100) return null;
                  return (
                    <div
                      key={note.id}
                      style={{
                        left: `${note.lane * 25 + 4}%`,
                        width: '17%',
                        top: `${note.yPct}%`,
                      }}
                      className={`absolute h-6 -translate-y-1/2 rounded-xl bg-gradient-to-b border shadow-md flex items-center justify-center text-[11px] font-extrabold text-white ${
                        note.hitResult === 'miss'
                          ? 'opacity-30 from-stone-500 to-stone-600 border-stone-700'
                          : LANE_COLORS[note.lane]
                      }`}
                    >
                      {LANE_KEYS[note.lane]}
                    </div>
                  );
                })}

                {/* Live hit feedback banner */}
                {lastFeedback && (
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-black/65 text-white text-xs font-bold pointer-events-none">
                    {lastFeedback}
                  </div>
                )}
              </div>

              {/* 4 Tap Pads */}
              <div className="grid grid-cols-4 gap-2">
                {([0, 1, 2, 3] as const).map((laneIdx) => (
                  <button
                    key={laneIdx}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      triggerLane(laneIdx);
                    }}
                    className={`py-3 rounded-2xl bg-gradient-to-b border text-white font-display font-bold text-xs flex flex-col items-center gap-0.5 active:scale-95 transition-transform cursor-pointer select-none ${LANE_COLORS[laneIdx]} ${
                      flashLane === laneIdx ? 'brightness-125 scale-95' : ''
                    }`}
                  >
                    <span className="text-sm leading-none">{LANE_KEYS[laneIdx]}</span>
                    <span className="text-[10px] opacity-90">{labels.laneLabels[laneIdx]}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {phase === 'finished' && (
            <div className="bg-white border border-[#DFD5C5] rounded-2xl p-5 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mx-auto">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-[#2B2520]">
                  Show com {petName} Concluído! {labels.emoji}
                </h3>
                <p className="text-xs text-[#6C6054] mt-1 tabular-nums">
                  {hits}/{TOTAL_NOTES} acertos ({accuracyPct}%) · Combo máx. {maxCombo}x · {score} pts
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>+{xpPreview} XP Música · +{funPreview}% Diversão · +4 Afinidade</span>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={guard(() =>
                    onComplete({
                      family,
                      hits,
                      misses,
                      totalNotes: TOTAL_NOTES,
                      score,
                      maxCombo,
                    })
                  )}
                  className="w-full py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-sm font-bold cursor-pointer"
                >
                  Resgatar XP &amp; Concluir
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
