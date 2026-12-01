import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import type { PetAppearance } from '../types/game';
import { drawPetCharacter } from '../world/canvasRenderer';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface BasketballMinigameModalProps {
  isOpen: boolean;
  petName: string;
  appearance: PetAppearance;
  onClose: () => void;
  onComplete: (result: { baskets: number; totalShots: number }) => void;
}

const TOTAL_SHOTS = 5;

export const BasketballMinigameModal: React.FC<BasketballMinigameModalProps> = ({
  isOpen,
  petName,
  appearance,
  onClose,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [shotsUsed, setShotsUsed] = useState(0);
  const [baskets, setBaskets] = useState(0);
  const [statusLabel, setStatusLabel] = useState('Acerte o medidor na faixa verde e arremesse!');
  const [phase, setPhase] = useState<'aiming' | 'flying' | 'summary'>('aiming');
  const [tutorialDone, setTutorialDone] = useState(false);

  const simRef = useRef({
    shotsUsed: 0,
    baskets: 0,
    meter: 0.5,
    meterDir: 1,
    phase: 'aiming' as 'aiming' | 'flying' | 'summary',
    ballX: 112,
    ballY: 162,
    ballStartX: 112,
    ballStartY: 162,
    ballTargetX: 416,
    ballTargetY: 102,
    flightT: 0,
    willScore: false,
    netSwish: 0,
  });

  useEffect(() => {
    if (!isOpen) return;
    simRef.current = {
      shotsUsed: 0,
      baskets: 0,
      meter: 0.2,
      meterDir: 1,
      phase: 'aiming',
      ballX: 112,
      ballY: 162,
      ballStartX: 112,
      ballStartY: 162,
      ballTargetX: 416,
      ballTargetY: 102,
      flightT: 0,
      willScore: false,
      netSwish: 0,
    };
    setShotsUsed(0);
    setBaskets(0);
    setPhase('aiming');
    setTutorialDone(false);
    setStatusLabel('Acerte o medidor na faixa verde e arremesse!');
  }, [isOpen]);

  const shootBall = useCallback(() => {
    if (!tutorialDone) return;
    const sim = simRef.current;
    if (sim.phase !== 'aiming') return;
    const accuracy = Math.abs(sim.meter - 0.5);
    const scored = accuracy <= 0.16;
    sim.willScore = scored;
    sim.flightT = 0;
    sim.ballStartX = 112;
    sim.ballStartY = 160;
    sim.ballTargetX = scored ? 416 : sim.meter < 0.5 ? 388 : 444;
    sim.ballTargetY = scored ? 104 : 98;
    sim.phase = 'flying';
    setPhase('flying');
    soundFx.playKick();
  }, [tutorialDone]);

  useEffect(() => {
    if (!isOpen || !tutorialDone) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && simRef.current.phase === 'aiming') {
        e.preventDefault();
        shootBall();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, shootBall, tutorialDone]);

  useEffect(() => {
    if (!isOpen || !tutorialDone) return;
    let animId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const timeSec = now / 1000;
      const sim = simRef.current;

      if (sim.netSwish > 0) sim.netSwish = Math.max(0, sim.netSwish - dt * 2.5);

      if (sim.phase === 'aiming') {
        const speed = 1.15 + sim.shotsUsed * 0.14;
        sim.meter += sim.meterDir * speed * dt;
        if (sim.meter >= 1) {
          sim.meter = 1;
          sim.meterDir = -1;
        } else if (sim.meter <= 0) {
          sim.meter = 0;
          sim.meterDir = 1;
        }
      } else if (sim.phase === 'flying') {
        sim.flightT = Math.min(1, sim.flightT + dt * 1.45);
        const t = sim.flightT;
        sim.ballX = sim.ballStartX + (sim.ballTargetX - sim.ballStartX) * t;
        const linearY = sim.ballStartY + (sim.ballTargetY - sim.ballStartY) * t;
        sim.ballY = linearY - Math.sin(t * Math.PI) * 96;

        if (sim.flightT >= 1) {
          sim.shotsUsed += 1;
          setShotsUsed(sim.shotsUsed);
          if (sim.willScore) {
            sim.baskets += 1;
            sim.netSwish = 1;
            setBaskets(sim.baskets);
            soundFx.playBasketballSwish();
            setStatusLabel('CESTA!! Chuá perfeito! 🏀');
          } else {
            soundFx.playRimBounce();
            setStatusLabel('Quase! Bateu no aro!');
          }

          if (sim.shotsUsed >= TOTAL_SHOTS) {
            sim.phase = 'summary';
            setPhase('summary');
          } else {
            sim.phase = 'aiming';
            setPhase('aiming');
            sim.ballX = 112;
            sim.ballY = 162;
          }
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Yard background
          const sky = ctx.createLinearGradient(0, 0, 0, 170);
          sky.addColorStop(0, '#DBEAFE');
          sky.addColorStop(1, '#FEF9C3');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, 175);

          ctx.fillStyle = '#84CC16';
          ctx.fillRect(0, 175, w, h - 175);
          ctx.fillStyle = '#D97706';
          ctx.fillRect(40, 185, w - 80, 50);

          // Basketball pole & backboard
          ctx.fillStyle = '#334155';
          ctx.fillRect(442, 70, 10, 128);
          ctx.fillStyle = '#F8FAFC';
          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(426, 52, 24, 58, 4);
          ctx.fill();
          ctx.stroke();

          // Net
          const swishOffset = Math.sin(timeSec * 22) * sim.netSwish * 5;
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(400, 102);
          ctx.lineTo(408 + swishOffset, 126);
          ctx.lineTo(426 + swishOffset, 126);
          ctx.lineTo(432, 102);
          ctx.stroke();

          // Rim
          ctx.strokeStyle = '#EA580C';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(398, 102);
          ctx.lineTo(432, 102);
          ctx.stroke();

          // Pet shooter
          drawPetCharacter({
            ctx,
            x: 92,
            y: 172,
            appearance,
            timeSec,
            scale: 1.2,
            isHappyEyes: sim.netSwish > 0 || sim.phase === 'summary',
          });

          // Basketball
          const bx = sim.phase === 'aiming' ? 114 : sim.ballX;
          const by = sim.phase === 'aiming' ? 162 : sim.ballY;
          ctx.fillStyle = '#EA580C';
          ctx.strokeStyle = '#7C2D12';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(bx - 9, by);
          ctx.lineTo(bx + 9, by);
          ctx.stroke();

          // Power/Aim meter while aiming
          if (sim.phase === 'aiming') {
            const barX = 110;
            const barY = 222;
            const barW = 300;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
            ctx.beginPath();
            ctx.roundRect(barX, barY, barW, 18, 9);
            ctx.fill();

            // Green sweet spot
            ctx.fillStyle = '#22C55E';
            ctx.beginPath();
            ctx.roundRect(barX + barW * 0.34, barY + 2, barW * 0.32, 14, 7);
            ctx.fill();

            // Needle
            const nx = barX + sim.meter * barW;
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.roundRect(nx - 4, barY - 3, 8, 24, 4);
            ctx.fill();
          }
        }
      }

      animId = window.requestAnimationFrame(loop);
    };

    animId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(animId);
  }, [appearance, isOpen, tutorialDone]);

  const { guard, isGuarded } = useMenuOpenGuard(
    isOpen,
    750,
    `${tutorialDone}:${phase === 'summary'}`
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Basquete no Quintal"
    >
      <div className="w-full max-w-xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
              🏀 Basquete com {petName} ({shotsUsed}/{TOTAL_SHOTS})
            </h2>
            <p className="text-xs text-[#6C6054]">
              Cestas convertidas: <strong className="text-amber-700">{baskets}</strong> · {statusLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar basquete"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#EFE8DC] flex flex-col items-center gap-3">
          {!tutorialDone ? (
            <div className="w-full">
              <MinigameTutorialCard
                emoji="🏀"
                title="Basquete no Quintal"
                howToPlay="A barra de força vai oscilar de um lado para o outro. Clique na tela (ou aperte Espaço) quando o marcador amarelo estiver na área verde."
                howToWin="Converta o máximo de cestas em 5 arremessos para ganhar +3 Afinidade e +5% Saúde!"
                onStart={() => {
                  soundFx.unlock();
                  soundFx.playPlace();
                  setTutorialDone(true);
                }}
              />
            </div>
          ) : (
            <>
              <canvas
                ref={canvasRef}
                width={520}
                height={252}
                onPointerDown={() => {
                  if (!isGuarded()) shootBall();
                }}
                className="w-full rounded-2xl border border-[#DFD5C5] bg-white cursor-pointer touch-none"
              />

              {phase === 'aiming' && (
                <button
                  type="button"
                  onClick={guard(shootBall)}
                  className="px-6 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-bold hover:bg-orange-700 transition-colors cursor-pointer shadow-sm"
                >
                  🏀 Arremessar! (ou Espaço)
                </button>
              )}

              {phase === 'flying' && (
                <p className="text-xs font-semibold text-[#5C5044] py-2">Bola no ar...</p>
              )}
            </>
          )}

          {phase === 'summary' && (
            <div className="w-full bg-white border border-[#DFD5C5] rounded-2xl p-4 text-center space-y-3">
              <div className="inline-flex items-center gap-2 text-amber-700 font-display font-bold text-base">
                <Trophy className="w-5 h-5" />
                <span>
                  Fim dos 5 arremessos! {baskets} {baskets === 1 ? 'cesta' : 'cestas'}!
                </span>
              </div>
              <p className="text-xs text-[#5C5044]">
                Recompensa garantida: <strong>+3 Afinidade</strong> e <strong>+5% Saúde</strong>!
              </p>
              <button
                type="button"
                onClick={guard(() => onComplete({ baskets, totalShots: TOTAL_SHOTS }))}
                className="px-5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
              >
                Finalizar Partida
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
