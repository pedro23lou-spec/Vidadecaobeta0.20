import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Gamepad2, X } from 'lucide-react';
import type { PetAppearance } from '../types/game';
import { drawPetCharacter } from '../world/canvasRenderer';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface FlappyPetModalProps {
  isOpen: boolean;
  petName: string;
  appearance: PetAppearance;
  onClose: () => void;
  onComplete: (result: { score: number; coinsEarned: number }) => void;
}

interface PipeObstacle {
  x: number;
  gapY: number;
  passed: boolean;
}

export const FlappyPetModal: React.FC<FlappyPetModalProps> = ({
  isOpen,
  petName,
  appearance,
  onClose,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'gameover'>('ready');
  const [score, setScore] = useState(0);

  const simRef = useRef({
    phase: 'ready' as 'ready' | 'playing' | 'gameover',
    petY: 130,
    vy: 0,
    score: 0,
    pipes: [] as PipeObstacle[],
    spawnTimer: 0,
  });

  const resetRound = useCallback(() => {
    simRef.current = {
      phase: 'playing',
      petY: 128,
      vy: -210,
      score: 0,
      pipes: [{ x: 460, gapY: 125, passed: false }],
      spawnTimer: 1.45,
    };
    setScore(0);
    setPhase('playing');
    soundFx.playArcadeFlap();
  }, []);

  const flap = useCallback(() => {
    const sim = simRef.current;
    if (sim.phase === 'ready') {
      resetRound();
      return;
    }
    if (sim.phase === 'playing') {
      sim.vy = -225;
      soundFx.playArcadeFlap();
    }
  }, [resetRound]);

  useEffect(() => {
    if (!isOpen) return;
    simRef.current = {
      phase: 'ready',
      petY: 130,
      vy: 0,
      score: 0,
      pipes: [],
      spawnTimer: 0,
    };
    setScore(0);
    setPhase('ready');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        flap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flap, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    let animId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const timeSec = now / 1000;
      const sim = simRef.current;

      if (sim.phase === 'playing') {
        sim.vy += 620 * dt;
        sim.petY += sim.vy * dt;

        sim.spawnTimer -= dt;
        if (sim.spawnTimer <= 0) {
          sim.spawnTimer = 1.55;
          sim.pipes.push({
            x: 540,
            gapY: 66 + Math.random() * 124,
            passed: false,
          });
        }

        const gapHalf = 46;
        const petX = 115;
        for (const p of sim.pipes) {
          p.x -= 155 * dt;
          if (!p.passed && p.x + 22 < petX) {
            p.passed = true;
            sim.score += 1;
            setScore(sim.score);
            soundFx.playArcadePoint();
          }

          const inPipeX = petX + 14 > p.x && petX - 14 < p.x + 42;
          const hitPipeY = sim.petY - 14 < p.gapY - gapHalf || sim.petY + 14 > p.gapY + gapHalf;
          if (inPipeX && hitPipeY) {
            sim.phase = 'gameover';
            setPhase('gameover');
            soundFx.playRimBounce();
          }
        }

        sim.pipes = sim.pipes.filter((p) => p.x > -60);

        if (sim.petY < 16 || sim.petY > 244) {
          sim.phase = 'gameover';
          setPhase('gameover');
          soundFx.playRimBounce();
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Retro night-arcade sky
          const bg = ctx.createLinearGradient(0, 0, 0, h);
          bg.addColorStop(0, '#1E1B4B');
          bg.addColorStop(1, '#312E81');
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          // Pixel stars
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          for (let i = 0; i < 16; i++) {
            const sx = ((i * 97 - timeSec * 18) % w + w) % w;
            const sy = 18 + ((i * 53) % 170);
            ctx.fillRect(sx, sy, 2.5, 2.5);
          }

          // Pipes
          const gapHalf = 46;
          for (const p of sim.pipes) {
            ctx.fillStyle = '#22C55E';
            ctx.strokeStyle = '#14532D';
            ctx.lineWidth = 2;
            ctx.fillRect(p.x, 0, 42, Math.max(0, p.gapY - gapHalf));
            ctx.strokeRect(p.x, 0, 42, Math.max(0, p.gapY - gapHalf));

            const bottomTop = p.gapY + gapHalf;
            ctx.fillRect(p.x, bottomTop, 42, Math.max(0, h - bottomTop));
            ctx.strokeRect(p.x, bottomTop, 42, Math.max(0, h - bottomTop));
          }

          // Ground strip
          ctx.fillStyle = '#15803D';
          ctx.fillRect(0, h - 14, w, 14);

          const drawY = sim.phase === 'ready' ? 128 + Math.sin(timeSec * 4) * 6 : sim.petY;
          drawPetCharacter({
            ctx,
            x: 115,
            y: drawY,
            appearance,
            timeSec,
            scale: 0.92,
            isHappyEyes: sim.phase !== 'gameover',
          });

          // Score display
          ctx.fillStyle = '#FACC15';
          ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${sim.score}`, w / 2, 32);
        }
      }

      animId = window.requestAnimationFrame(loop);
    };

    animId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(animId);
  }, [appearance, isOpen]);

  const { guard } = useMenuOpenGuard(isOpen, 750, phase === 'gameover' ? 'gameover' : 'active');

  if (!isOpen) return null;

  const coinsEarned = Math.min(20, score * 3);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Mini Fliperama Flappy Pet"
    >
      <div className="w-full max-w-xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-indigo-700 shrink-0" />
              <span className="truncate">Flappy Pet com {petName}</span>
            </h2>
            <p className="text-xs text-[#6C6054]">
              Toque ou aperte Espaço para voar! Pontos: <strong>{score}</strong> (até +20 moedas)
            </p>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar fliperama"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#1E1B4B] flex flex-col items-center gap-3">
          <canvas
            ref={canvasRef}
            width={520}
            height={260}
            onPointerDown={flap}
            className="w-full rounded-2xl border-2 border-indigo-400/50 cursor-pointer touch-none select-none"
          />

          {phase === 'ready' && (
            <div className="w-full">
              <MinigameTutorialCard
                emoji="🕹️"
                title="Flappy Pet no Fliperama"
                howToPlay="Toque na tela ou aperte Espaço / Seta para Cima para fazer o pet bater as asas e controlar a altura."
                howToWin="Desvie dos canos para marcar pontos — cada ponto rende moedas (até +20🪙), +10% Diversão e +3 Afinidade!"
                onStart={resetRound}
              />
            </div>
          )}

          {phase === 'playing' && (
            <button
              type="button"
              onPointerDown={flap}
              className="px-6 py-2 rounded-xl bg-indigo-500 text-white text-xs font-bold hover:bg-indigo-400 cursor-pointer select-none"
            >
              Pular / Voar (Espaço)
            </button>
          )}

          {phase === 'gameover' && (
            <div className="w-full bg-[#FAF7F2] border border-[#DFD5C5] rounded-2xl p-4 text-center space-y-3">
              <p className="font-display font-bold text-base text-[#2B2520]">
                Fim da partida! Pontuação: {score}
              </p>
              <p className="text-xs text-[#5C5044]">
                Recompensa: <strong>+3 Afinidade</strong> · <strong>+10% Diversão</strong> ·{' '}
                <strong>+{coinsEarned} moedas</strong>
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={guard(resetRound)}
                  className="px-4 py-2 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E2D8C8] cursor-pointer"
                >
                  Tentar Pontuar Mais
                </button>
                <button
                  type="button"
                  onClick={guard(() => onComplete({ score, coinsEarned }))}
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                >
                  Resgatar Recompensa
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
