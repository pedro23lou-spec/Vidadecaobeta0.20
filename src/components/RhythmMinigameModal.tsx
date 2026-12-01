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

interface FamilyTheme {
  emoji: string;
  modeTag: string;
  howToPlay: string;
  laneLabels: readonly [string, string, string, string];
  noteTokens: readonly [string, string, string, string];
  noteClasses: readonly [string, string, string, string];
  padClasses: readonly [string, string, string, string];
  accentText: string;
  stageClass: string;
}

const LANE_KEYS = ['A', 'S', 'D', 'F'] as const;
const LANE_CODES = ['KeyA', 'KeyS', 'KeyD', 'KeyF'] as const;

const TOTAL_NOTES = 24;
const HIT_LINE_Y = 82; // %
const FALL_DURATION_SEC = 1.65;

const FAMILY_THEMES: Record<InstrumentFamily, FamilyTheme> = {
  guitar: {
    emoji: '🎸',
    modeTag: 'Braço & Cordas',
    howToPlay:
      'Palhetas descem pelas 4 cordas do braço! Aperte A, S, D, F ou toque nas cordas na base quando a nota passar pela ponte dourada.',
    laneLabels: ['E · Corda 1', 'A · Corda 2', 'D · Corda 3', 'G · Corda 4'],
    noteTokens: ['E', 'A', 'D', 'G'],
    noteClasses: [
      'from-amber-500 to-orange-600 border-amber-200/80 shadow-amber-900/50',
      'from-rose-500 to-red-700 border-rose-200/80 shadow-rose-950/50',
      'from-emerald-500 to-teal-700 border-emerald-200/80 shadow-emerald-950/50',
      'from-sky-500 to-blue-700 border-sky-200/80 shadow-sky-950/50',
    ],
    padClasses: [
      'from-[#4B2818] to-[#2C160C] border-amber-500/70 text-amber-100',
      'from-[#4B2818] to-[#2C160C] border-rose-500/70 text-rose-100',
      'from-[#4B2818] to-[#2C160C] border-emerald-500/70 text-emerald-100',
      'from-[#4B2818] to-[#2C160C] border-sky-500/70 text-sky-100',
    ],
    accentText: 'text-amber-700',
    stageClass: 'bg-gradient-to-b from-[#331B11] via-[#24120A] to-[#140A05] border-[#6A3C24]',
  },
  keyboard: {
    emoji: '🎹',
    modeTag: 'Teclas & Melodia',
    howToPlay:
      'Barras melódicas descem pela pauta do estúdio! Aperte A, S, D, F ou toque nas teclas do piano quando a nota cruzar a linha luminosa.',
    laneLabels: ['Dó', 'Ré', 'Mi', 'Sol'],
    noteTokens: ['Dó', 'Ré', 'Mi', 'Sol'],
    noteClasses: [
      'from-cyan-400 to-sky-600 border-cyan-100/80 shadow-cyan-950/50',
      'from-indigo-400 to-blue-600 border-indigo-100/80 shadow-indigo-950/50',
      'from-violet-400 to-purple-600 border-violet-100/80 shadow-violet-950/50',
      'from-fuchsia-400 to-pink-600 border-fuchsia-100/80 shadow-fuchsia-950/50',
    ],
    padClasses: [
      'from-white to-[#EAE6DD] border-[#B8B0A0] text-[#172554]',
      'from-white to-[#EAE6DD] border-[#B8B0A0] text-[#1E1B4B]',
      'from-white to-[#EAE6DD] border-[#B8B0A0] text-[#3B0764]',
      'from-white to-[#EAE6DD] border-[#B8B0A0] text-[#500724]',
    ],
    accentText: 'text-indigo-700',
    stageClass: 'bg-gradient-to-b from-[#0D1529] via-[#131D3B] to-[#1A163E] border-[#3B4B85]',
  },
  drums: {
    emoji: '🥁',
    modeTag: 'Batida & Pratos',
    howToPlay:
      'Batidas de bumbo, caixa, tom e prato descem em groove rápido! Aperte A, S, D, F ou bata nos pads redondos quando o disco entrar no alvo.',
    laneLabels: ['Bumbo', 'Caixa', 'Tom', 'Prato'],
    noteTokens: ['●', '◎', '◉', '✦'],
    noteClasses: [
      'from-red-500 to-rose-700 border-red-200/85 shadow-red-950/60',
      'from-slate-200 to-stone-400 border-white text-stone-900 shadow-stone-950/50',
      'from-blue-500 to-indigo-700 border-sky-200/85 shadow-blue-950/60',
      'from-amber-300 via-yellow-400 to-amber-600 border-yellow-100 text-amber-950 shadow-amber-950/60',
    ],
    padClasses: [
      'from-[#2A1718] to-[#180D0E] border-red-500/80 text-red-100',
      'from-[#26262A] to-[#161619] border-stone-300/80 text-stone-100',
      'from-[#172033] to-[#0D1320] border-sky-400/80 text-sky-100',
      'from-[#302411] to-[#1C1408] border-amber-400/85 text-amber-100',
    ],
    accentText: 'text-rose-700',
    stageClass: 'bg-gradient-to-b from-[#1A181B] via-[#1E1C21] to-[#111013] border-[#4E3E35]',
  },
};

const KEYBOARD_TOP_BAR_COLORS = [
  'bg-cyan-500',
  'bg-indigo-500',
  'bg-violet-500',
  'bg-fuchsia-500',
] as const;

const DRUM_RING_BORDER_COLORS = [
  'border-red-400/80 bg-red-500/15',
  'border-stone-200/80 bg-stone-200/15',
  'border-sky-400/80 bg-sky-500/15',
  'border-amber-300/85 bg-amber-400/20',
] as const;

const GUITAR_STRING_WIDTHS = ['w-[3px]', 'w-[2.5px]', 'w-[2px]', 'w-[1.5px]'] as const;

function buildNoteChart(family: InstrumentFamily): RhythmNote[] {
  const intervalMs = family === 'drums' ? 640 : family === 'keyboard' ? 740 : 700;
  const notes: RhythmNote[] = [];

  if (family === 'drums') {
    // Groove percussivo: alternância Bumbo (0) + Caixa (1) com viradas de Tom (2) e Prato (3)
    const groovePattern: Array<0 | 1 | 2 | 3> = [0, 1, 0, 2, 0, 1, 2, 3];
    for (let i = 0; i < TOTAL_NOTES; i++) {
      let lane = groovePattern[i % groovePattern.length];
      if (i > 4 && i % 4 === 2 && Math.random() < 0.35) {
        lane = Math.random() < 0.5 ? 0 : 2;
      }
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

  if (family === 'keyboard') {
    // Frases melódicas & arpejos suaves
    const motifs: Array<Array<0 | 1 | 2 | 3>> = [
      [0, 1, 2, 3],
      [3, 2, 1, 0],
      [0, 2, 1, 3],
      [1, 2, 3, 2],
    ];
    let motif = motifs[0];
    for (let i = 0; i < TOTAL_NOTES; i++) {
      if (i % 4 === 0) {
        motif = motifs[Math.floor(Math.random() * motifs.length)];
      }
      const lane = motif[i % 4];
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

  // Guitar: batidas de acorde & dedilhados entre cordas vizinhas
  let prevLane: 0 | 1 | 2 | 3 = 0;
  for (let i = 0; i < TOTAL_NOTES; i++) {
    let lane: 0 | 1 | 2 | 3;
    if (i % 4 === 0) {
      lane = Math.random() < 0.55 ? 0 : 1;
    } else if (Math.random() < 0.6) {
      const step = Math.random() < 0.65 ? 1 : -1;
      lane = Math.max(0, Math.min(3, prevLane + step)) as 0 | 1 | 2 | 3;
    } else {
      lane = (Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3);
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
  const [hitPulse, setHitPulse] = useState<{
    lane: number;
    kind: 'perfect' | 'good' | 'miss';
  } | null>(null);

  const notesRef = useRef<RhythmNote[]>([]);
  const startMsRef = useRef(0);
  const statsRef = useRef({ hits: 0, misses: 0, combo: 0, maxCombo: 0, score: 0 });
  const reportedRef = useRef(false);
  const flashTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const theme = FAMILY_THEMES[family];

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
    setHitPulse(null);
    reportedRef.current = false;
  }, [isOpen, family, instrumentName]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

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
    setFlashLane(null);
    setHitPulse(null);
    setPhase('playing');
  }, [family]);

  const triggerLane = useCallback(
    (laneIndex: 0 | 1 | 2 | 3) => {
      if (phase !== 'playing') return;
      setFlashLane(laneIndex);
      if (flashTimerRef.current !== null) window.clearTimeout(flashTimerRef.current);
      flashTimerRef.current = window.setTimeout(() => {
        setFlashLane((prev) => (prev === laneIndex ? null : prev));
      }, 135);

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
        setHitPulse({ lane: laneIndex, kind: isPerfect ? 'perfect' : 'good' });
      } else {
        soundFx.playInstrumentNote(family, musicLevel, laneIndex, false);
        statsRef.current.combo = 0;
        statsRef.current.misses += 1;
        setCombo(0);
        setMisses(statsRef.current.misses);
        setLastFeedback('💨 Errou o tempo!');
        setHitPulse({ lane: laneIndex, kind: 'miss' });
      }

      if (pulseTimerRef.current !== null) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => {
        setHitPulse(null);
      }, 220);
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
              <span className="px-2 py-0.5 rounded-md bg-[#E8DFD1] text-[#4E4237] text-[10px] font-bold">
                {theme.emoji} {theme.modeTag}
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
              emoji={theme.emoji}
              title={`Jogar Junto com ${petName}`}
              howToPlay={theme.howToPlay}
              howToWin="Acerte o ritmo para ganhar alto XP de Música (+18 a +48 XP), bônus extra de Diversão e fazer o som do instrumento evoluir a cada nível!"
              onStart={startSession}
            />
          )}

          {phase === 'playing' && (
            <>
              {/* Scoreboard */}
              <div className="flex items-center justify-between text-xs font-bold text-[#2B2520] bg-white border border-[#E5DDD0] rounded-2xl px-3.5 py-2 tabular-nums">
                <span>
                  Acertos: {hits}/{TOTAL_NOTES}
                </span>
                <span className={theme.accentText}>Combo: {combo}x</span>
                <span className="text-amber-700">{score} pts</span>
              </div>

              {/* Instrument-Specific Falling Notes Track */}
              <div
                className={`relative h-[285px] sm:h-[305px] w-full rounded-2xl border-2 overflow-hidden select-none shadow-inner ${theme.stageClass}`}
              >
                {/* GUITAR STAGE DECOR: Fretboard wires & pearl fret inlays */}
                {family === 'guitar' && (
                  <>
                    {[18, 36, 54, 70].map((topPct) => (
                      <div
                        key={topPct}
                        style={{ top: `${topPct}%` }}
                        className="absolute inset-x-0 h-[2px] bg-gradient-to-r from-amber-200/20 via-amber-100/45 to-amber-200/20 pointer-events-none"
                      />
                    ))}
                    <div
                      style={{ top: '27%' }}
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-100/30 pointer-events-none"
                    />
                    <div
                      style={{ top: '45%' }}
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 flex gap-8 pointer-events-none"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-100/30" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-100/30" />
                    </div>
                    <div
                      style={{ top: '62%' }}
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-amber-100/30 pointer-events-none"
                    />
                  </>
                )}

                {/* KEYBOARD STAGE DECOR: Musical 5-line staff & studio sheen */}
                {family === 'keyboard' && (
                  <div className="absolute inset-x-0 top-[14%] space-y-3 pointer-events-none opacity-25">
                    {[0, 1, 2, 3, 4].map((lineIdx) => (
                      <div key={lineIdx} className="h-[1px] w-full bg-cyan-200" />
                    ))}
                  </div>
                )}

                {/* DRUMS STAGE DECOR: Stage radial spotlights */}
                {family === 'drums' && (
                  <div
                    className="absolute inset-0 pointer-events-none opacity-35"
                    style={{
                      backgroundImage:
                        'radial-gradient(circle at 20% 10%, rgba(251,191,36,0.22), transparent 45%), radial-gradient(circle at 80% 10%, rgba(244,63,94,0.22), transparent 45%)',
                    }}
                  />
                )}

                {/* 4 Lane Columns */}
                <div className="absolute inset-0 grid grid-cols-4">
                  {[0, 1, 2, 3].map((idx) => {
                    const isFlashing = flashLane === idx;
                    return (
                      <div
                        key={idx}
                        className={`relative border-r last:border-r-0 transition-colors duration-100 ${
                          family === 'guitar'
                            ? 'border-amber-200/10'
                            : family === 'keyboard'
                              ? 'border-indigo-300/15'
                              : 'border-white/10'
                        } ${
                          isFlashing
                            ? family === 'keyboard'
                              ? 'bg-cyan-300/18'
                              : family === 'drums'
                                ? 'bg-amber-400/14'
                                : 'bg-amber-200/14'
                            : ''
                        }`}
                      >
                        {/* Guitar vertical string running down center of each lane */}
                        {family === 'guitar' && (
                          <div
                            className={`absolute inset-y-0 left-1/2 -translate-x-1/2 transition-all duration-75 ${
                              GUITAR_STRING_WIDTHS[idx]
                            } ${
                              isFlashing
                                ? 'bg-amber-200 shadow-[0_0_10px_rgba(253,230,138,0.95)] scale-x-150'
                                : 'bg-gradient-to-b from-amber-100/55 via-amber-200/75 to-amber-100/55'
                            }`}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Target Hit Zone (Distinct per family) */}
                {family === 'guitar' && (
                  <>
                    <div
                      className="absolute inset-x-0 h-3.5 bg-amber-500/20 border-y border-amber-300/75"
                      style={{ top: `${HIT_LINE_Y - 1.8}%` }}
                    />
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        style={{ left: `${idx * 25 + 12.5}%`, top: `${HIT_LINE_Y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-5 rounded-full border-2 transition-transform ${
                          flashLane === idx
                            ? 'border-amber-200 bg-amber-300/40 scale-115'
                            : 'border-amber-300/70 bg-black/35'
                        }`}
                      />
                    ))}
                  </>
                )}

                {family === 'keyboard' && (
                  <div
                    className="absolute inset-x-0 h-4 bg-cyan-400/15 border-y-2 border-cyan-300/80 shadow-[0_0_14px_rgba(34,211,238,0.35)]"
                    style={{ top: `${HIT_LINE_Y - 2}%` }}
                  />
                )}

                {family === 'drums' && (
                  <>
                    <div
                      className="absolute inset-x-0 h-[2px] bg-white/20"
                      style={{ top: `${HIT_LINE_Y}%` }}
                    />
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        style={{ left: `${idx * 25 + 12.5}%`, top: `${HIT_LINE_Y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full border-2 transition-all duration-100 ${
                          DRUM_RING_BORDER_COLORS[idx]
                        } ${flashLane === idx ? 'scale-115 brightness-125' : ''}`}
                      />
                    ))}
                  </>
                )}

                {/* Hit Feedback Pulse Ring */}
                {hitPulse && (
                  <div
                    style={{ left: `${hitPulse.lane * 25 + 12.5}%`, top: `${HIT_LINE_Y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full pointer-events-none animate-ping ${
                      hitPulse.kind === 'perfect'
                        ? 'border-2 border-amber-300 bg-amber-300/20'
                        : hitPulse.kind === 'good'
                          ? 'border-2 border-emerald-300 bg-emerald-300/15'
                          : 'border-2 border-rose-400 bg-rose-400/15'
                    }`}
                  />
                )}

                {/* Falling Notes (Distinct shapes per instrument) */}
                {notesState.map((note) => {
                  if (note.resolved && note.hitResult !== 'miss') return null;
                  if (note.yPct < -10 || note.yPct > 100) return null;

                  if (family === 'drums') {
                    return (
                      <div
                        key={note.id}
                        style={{
                          left: `${note.lane * 25 + 12.5}%`,
                          top: `${note.yPct}%`,
                        }}
                        className={`absolute w-10 h-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-b border-2 shadow-lg flex items-center justify-center ${
                          note.hitResult === 'miss'
                            ? 'opacity-30 from-stone-600 to-stone-700 border-stone-500 text-stone-200'
                            : theme.noteClasses[note.lane]
                        }`}
                      >
                        <span className="w-6 h-6 rounded-full border border-current/35 flex items-center justify-center text-[11px] font-black">
                          {LANE_KEYS[note.lane]}
                        </span>
                      </div>
                    );
                  }

                  if (family === 'guitar') {
                    return (
                      <div
                        key={note.id}
                        style={{
                          left: `${note.lane * 25 + 12.5}%`,
                          top: `${note.yPct}%`,
                        }}
                        className={`absolute w-11 h-7 -translate-x-1/2 -translate-y-1/2 rounded-t-lg rounded-b-[18px] bg-gradient-to-b border shadow-md flex items-center justify-center text-[11px] font-black text-white ${
                          note.hitResult === 'miss'
                            ? 'opacity-30 from-stone-500 to-stone-600 border-stone-700'
                            : theme.noteClasses[note.lane]
                        }`}
                      >
                        <span>{LANE_KEYS[note.lane]}</span>
                      </div>
                    );
                  }

                  // Keyboard glossy piano-roll bar
                  return (
                    <div
                      key={note.id}
                      style={{
                        left: `${note.lane * 25 + 3}%`,
                        width: '19%',
                        top: `${note.yPct}%`,
                      }}
                      className={`absolute h-7 -translate-y-1/2 rounded-lg bg-gradient-to-b border border-t-2 border-t-white/75 shadow-md flex items-center justify-center gap-1 text-[11px] font-extrabold text-white ${
                        note.hitResult === 'miss'
                          ? 'opacity-30 from-stone-500 to-stone-600 border-stone-700'
                          : theme.noteClasses[note.lane]
                      }`}
                    >
                      <span>{LANE_KEYS[note.lane]}</span>
                      <span className="text-[9px] opacity-85 hidden sm:inline">
                        {theme.noteTokens[note.lane]}
                      </span>
                    </div>
                  );
                })}

                {/* Live hit feedback banner */}
                {lastFeedback && (
                  <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-xl bg-black/70 text-white text-xs font-bold pointer-events-none">
                    {lastFeedback}
                  </div>
                )}
              </div>

              {/* Instrument-Specific 4 Tap Pads */}
              {family === 'keyboard' ? (
                <div className="relative rounded-2xl bg-[#141724] p-1.5 border border-[#2C3352] shadow-inner">
                  <div className="grid grid-cols-4 gap-1.5">
                    {([0, 1, 2, 3] as const).map((laneIdx) => (
                      <button
                        key={laneIdx}
                        type="button"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          triggerLane(laneIdx);
                        }}
                        className={`relative pt-4 pb-2.5 rounded-xl bg-gradient-to-b border-b-4 font-display font-bold text-xs flex flex-col items-center gap-0.5 active:translate-y-0.5 transition-all cursor-pointer select-none ${
                          theme.padClasses[laneIdx]
                        } ${flashLane === laneIdx ? 'brightness-95 translate-y-0.5 ring-2 ring-cyan-400' : ''}`}
                      >
                        <span
                          className={`absolute top-0 inset-x-1.5 h-1.5 rounded-b-sm ${KEYBOARD_TOP_BAR_COLORS[laneIdx]}`}
                        />
                        <span className="text-sm leading-none font-black">{LANE_KEYS[laneIdx]}</span>
                        <span className="text-[10px] font-bold opacity-80">
                          {theme.laneLabels[laneIdx]}
                        </span>
                      </button>
                    ))}
                  </div>
                  {/* Decorative piano black keys between white keys */}
                  <div className="pointer-events-none absolute top-1.5 inset-x-1.5 h-6 grid grid-cols-4">
                    <div className="relative">
                      <span className="absolute -right-2 top-0 w-3.5 h-6 rounded-b-md bg-[#11131C] border border-black shadow-md" />
                    </div>
                    <div className="relative">
                      <span className="absolute -right-2 top-0 w-3.5 h-6 rounded-b-md bg-[#11131C] border border-black shadow-md" />
                    </div>
                    <div className="relative">
                      <span className="absolute -right-2 top-0 w-3.5 h-6 rounded-b-md bg-[#11131C] border border-black shadow-md" />
                    </div>
                    <div />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-4 gap-2">
                  {([0, 1, 2, 3] as const).map((laneIdx) => (
                    <button
                      key={laneIdx}
                      type="button"
                      onPointerDown={(e) => {
                        e.preventDefault();
                        triggerLane(laneIdx);
                      }}
                      className={`py-2.5 px-1 rounded-2xl bg-gradient-to-b border-2 font-display font-bold text-xs flex flex-col items-center gap-1 active:scale-95 transition-transform cursor-pointer select-none ${
                        theme.padClasses[laneIdx]
                      } ${flashLane === laneIdx ? 'brightness-125 scale-95' : ''}`}
                    >
                      {family === 'drums' ? (
                        <span className="w-8 h-8 rounded-full border-2 border-current/70 bg-white/10 flex items-center justify-center text-xs font-black leading-none">
                          {LANE_KEYS[laneIdx]}
                        </span>
                      ) : (
                        <span className="text-sm leading-none font-black">
                          {LANE_KEYS[laneIdx]}
                        </span>
                      )}
                      <span className="text-[10px] opacity-90 truncate max-w-full">
                        {theme.laneLabels[laneIdx]}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {phase === 'finished' && (
            <div className="bg-white border border-[#DFD5C5] rounded-2xl p-5 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center mx-auto">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg text-[#2B2520]">
                  Show com {petName} Concluído! {theme.emoji}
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
