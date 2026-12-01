import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Fish, Refrigerator, Sparkles, X } from 'lucide-react';
import type { FishRarity, FishSpecies, PetAppearance } from '../types/game';
import { drawPetCharacter } from '../world/canvasRenderer';
import { getRarityBadgeStyle } from '../services/skillsAndCrafting';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface FishingMinigameModalProps {
  isOpen: boolean;
  petName: string;
  appearance: PetAppearance;
  pescaLevel: number;
  hasProRod: boolean;
  energy: number;
  hasLuckyBoost?: boolean;
  hasEnergySaverBoost?: boolean;
  activeFish: FishSpecies | null;
  onClose: () => void;
  onSnapPenalty: () => void;
  onRecast: () => FishSpecies | null;
  onStoreInFridge: (fish: FishSpecies) => void;
  onSellFish: (fish: FishSpecies) => void;
}

type FishingPhase = 'ready' | 'waiting' | 'reeling' | 'snapped' | 'caught';

function getRarityDifficulty(rarity: FishRarity) {
  switch (rarity) {
    case 'legendary':
      return {
        zoneSpeed: 64,
        fishPullAmp: 36,
        fishPullFreq: 6.4,
        leapInterval: 0.95,
        progressRate: 25,
        drainRate: 21,
        label: 'Agitado & Lendário!',
      };
    case 'epic':
      return {
        zoneSpeed: 48,
        fishPullAmp: 29,
        fishPullFreq: 5.0,
        leapInterval: 1.3,
        progressRate: 27,
        drainRate: 18,
        label: 'Forte & Combativo!',
      };
    case 'rare':
      return {
        zoneSpeed: 34,
        fishPullAmp: 23,
        fishPullFreq: 4.1,
        leapInterval: 1.9,
        progressRate: 29,
        drainRate: 16,
        label: 'Ágil!',
      };
    case 'uncommon':
      return {
        zoneSpeed: 24,
        fishPullAmp: 19,
        fishPullFreq: 3.4,
        leapInterval: 2.6,
        progressRate: 31,
        drainRate: 14,
        label: 'Moderado',
      };
    default:
      return {
        zoneSpeed: 16,
        fishPullAmp: 14,
        fishPullFreq: 2.8,
        leapInterval: 3.6,
        progressRate: 34,
        drainRate: 12,
        label: 'Calmo',
      };
  }
}

export const FishingMinigameModal: React.FC<FishingMinigameModalProps> = ({
  isOpen,
  petName,
  appearance,
  pescaLevel,
  hasProRod,
  energy,
  hasLuckyBoost = false,
  hasEnergySaverBoost = false,
  activeFish,
  onClose,
  onSnapPenalty,
  onRecast,
  onStoreInFridge,
  onSellFish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [phase, setPhase] = useState<FishingPhase>('ready');
  const [currentFish, setCurrentFish] = useState<FishSpecies | null>(activeFish);
  const phaseRef = useRef<FishingPhase>('ready');
  const fishRef = useRef<FishSpecies | null>(activeFish);
  const holdingRef = useRef(false);
  const snapReportedRef = useRef(false);
  const [caughtUnlockElapsed, setCaughtUnlockElapsed] = useState(2000);

  // Sweet spot half-width scales up with Pesca level & Vara de Pesca Profissional
  const sweetHalfWidth = Math.min(28, 13 + (pescaLevel - 1) * 2.5 + (hasProRod ? 4.5 : 0));
  const sweetHalfWidthRef = useRef(sweetHalfWidth);
  sweetHalfWidthRef.current = sweetHalfWidth;

  const simRef = useRef({
    biteTimer: 0,
    tension: 50,
    zoneCenter: 50,
    zoneDir: 1,
    leapTimer: 1.5,
    progress: 0,
    bobberY: 138,
    fishX: 420,
  });

  const setPhaseBoth = useCallback((next: FishingPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const startCastWithFish = useCallback(
    (fish: FishSpecies | null) => {
      holdingRef.current = false;
      snapReportedRef.current = false;
      fishRef.current = fish;
      setCurrentFish(fish);
      simRef.current = {
        biteTimer: 1.0 + Math.random() * 1.1,
        tension: 50,
        zoneCenter: 50,
        zoneDir: Math.random() < 0.5 ? 1 : -1,
        leapTimer: 1.1,
        progress: 0,
        bobberY: 140,
        fishX: 430,
      };
      soundFx.playSplash();
      setPhaseBoth('waiting');
    },
    [setPhaseBoth]
  );

  useEffect(() => {
    if (!isOpen) return;
    holdingRef.current = false;
    snapReportedRef.current = false;
    fishRef.current = activeFish;
    setCurrentFish(activeFish);
    simRef.current = {
      biteTimer: 0,
      tension: 50,
      zoneCenter: 50,
      zoneDir: 1,
      leapTimer: 1.4,
      progress: 0,
      bobberY: 138,
      fishX: 420,
    };
    setPhaseBoth('ready');
  }, [activeFish, isOpen, setPhaseBoth]);

  useEffect(() => {
    if (!isOpen || phase !== 'caught') {
      setCaughtUnlockElapsed(2000);
      return;
    }
    setCaughtUnlockElapsed(0);
    const startAt = Date.now();
    const timerId = window.setInterval(() => {
      const elapsed = Math.min(2000, Date.now() - startAt);
      setCaughtUnlockElapsed(elapsed);
      if (elapsed >= 2000) {
        window.clearInterval(timerId);
      }
    }, 80);
    return () => window.clearInterval(timerId);
  }, [isOpen, phase]);

  const handleRecastAttempt = useCallback(() => {
    const rolled = onRecast();
    if (!rolled) return;
    startCastWithFish(rolled);
  }, [onRecast, startCastWithFish]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && phaseRef.current === 'reeling') {
        e.preventDefault();
        holdingRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        holdingRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isOpen, startCastWithFish]);

  useEffect(() => {
    if (!isOpen) return;
    let animId = 0;
    let last = performance.now();
    let tickAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const timeSec = now / 1000;
      const sim = simRef.current;
      const fish = fishRef.current;
      const diff = getRarityDifficulty(fish?.rarity ?? 'common');
      const halfW = sweetHalfWidthRef.current;
      const minCenter = Math.max(18, halfW + 4);
      const maxCenter = Math.min(82, 100 - halfW - 4);

      if (phaseRef.current === 'waiting') {
        sim.biteTimer -= dt;
        sim.bobberY = 140 + Math.sin(timeSec * 3.5) * 3;
        sim.fishX = Math.max(295, sim.fishX - dt * 55);
        if (sim.biteTimer <= 0) {
          soundFx.playSplash();
          sim.tension = 50;
          sim.zoneCenter = 50;
          sim.progress = 30;
          setPhaseBoth('reeling');
        }
      } else if (phaseRef.current === 'reeling') {
        const pullScale = hasProRod ? 0.88 : 1;
        const pullDelta = holdingRef.current ? 60 : -44;
        const fishPull = Math.sin(timeSec * diff.fishPullFreq) * diff.fishPullAmp * pullScale;
        sim.tension = Math.max(0, Math.min(100, sim.tension + (pullDelta + fishPull) * dt));

        // Fish rarity erratic leap behavior
        sim.leapTimer -= dt;
        if (sim.leapTimer <= 0) {
          sim.leapTimer = diff.leapInterval * (0.7 + Math.random() * 0.6);
          if (fish?.rarity === 'legendary') {
            sim.zoneCenter = minCenter + Math.random() * (maxCenter - minCenter);
            sim.zoneDir = Math.random() < 0.5 ? 1 : -1;
          } else if (fish?.rarity === 'epic' || fish?.rarity === 'rare') {
            sim.zoneDir = Math.random() < 0.65 ? -sim.zoneDir : sim.zoneDir;
          }
        }

        const effectiveZoneSpeed = diff.zoneSpeed * (hasProRod ? 0.85 : 1);
        sim.zoneCenter += sim.zoneDir * effectiveZoneSpeed * dt;
        if (sim.zoneCenter > maxCenter) {
          sim.zoneCenter = maxCenter;
          sim.zoneDir = -1;
        } else if (sim.zoneCenter < minCenter) {
          sim.zoneCenter = minCenter;
          sim.zoneDir = 1;
        }

        const inSweetSpot = Math.abs(sim.tension - sim.zoneCenter) <= halfW;
        if (inSweetSpot) {
          sim.progress = Math.min(100, sim.progress + diff.progressRate * dt);
          tickAccum += dt;
          if (tickAccum >= 0.24) {
            tickAccum = 0;
            soundFx.playReelTick();
          }
        } else {
          sim.progress = Math.max(0, sim.progress - diff.drainRate * dt);
        }

        sim.bobberY = 142 + Math.sin(timeSec * 15) * 4.5;
        sim.fishX = 320 - (sim.progress / 100) * 90;

        if (sim.tension >= 98 || sim.tension <= 2) {
          holdingRef.current = false;
          soundFx.playRimBounce();
          if (!snapReportedRef.current) {
            snapReportedRef.current = true;
            onSnapPenalty();
          }
          setPhaseBoth('snapped');
        } else if (sim.progress >= 100) {
          holdingRef.current = false;
          if (fish?.rarity === 'legendary' || fish?.rarity === 'epic') {
            soundFx.playSkillLevelUp();
          } else {
            soundFx.playCoin();
          }
          setPhaseBoth('caught');
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          ctx.clearRect(0, 0, w, h);

          // Sky & Lake backdrop
          const sky = ctx.createLinearGradient(0, 0, 0, 125);
          sky.addColorStop(0, '#BAE6FD');
          sky.addColorStop(1, '#E0F2FE');
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, w, 125);

          // Wooden pier
          ctx.fillStyle = '#92400E';
          ctx.fillRect(0, 118, 175, 22);
          ctx.fillStyle = '#78350F';
          ctx.fillRect(30, 140, 14, 120);
          ctx.fillRect(130, 140, 14, 120);

          // Grass bank edge
          ctx.fillStyle = '#65A30D';
          ctx.fillRect(0, 110, 90, 14);

          // Water
          const water = ctx.createLinearGradient(0, 125, 0, h);
          water.addColorStop(0, '#38BDF8');
          water.addColorStop(1, '#0369A1');
          ctx.fillStyle = water;
          ctx.fillRect(0, 125, w, h - 125);

          // Water ripples
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.6;
          for (let i = 0; i < 4; i++) {
            const ry = 148 + i * 24;
            const rx = 180 + ((i * 70 + timeSec * 18) % 260);
            ctx.beginPath();
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx + 42, ry);
            ctx.stroke();
          }

          // Pet on pier
          drawPetCharacter({
            ctx,
            x: 112,
            y: 96,
            appearance,
            timeSec,
            scale: 1.15,
            isHappyEyes: phaseRef.current === 'caught',
            isLookingAtScreen: phaseRef.current === 'caught',
          });

          // Fishing rod & line
          ctx.strokeStyle = hasProRod ? '#0F172A' : '#78350F';
          ctx.lineWidth = hasProRod ? 3.5 : 3.0;
          ctx.beginPath();
          ctx.moveTo(132, 96);
          ctx.lineTo(222, 56);
          ctx.stroke();

          const bobX = phaseRef.current === 'caught' ? 185 : 285;
          const bobY = phaseRef.current === 'caught' ? 92 : sim.bobberY;
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(222, 56);
          ctx.lineTo(bobX, bobY);
          ctx.stroke();

          // Bobber or caught fish
          if (phaseRef.current === 'caught') {
            ctx.fillStyle = fish?.color ?? '#F97316';
            ctx.beginPath();
            ctx.ellipse(bobX, bobY + 8, 15, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = fish?.accentColor ?? '#FED7AA';
            ctx.beginPath();
            ctx.moveTo(bobX + 13, bobY + 8);
            ctx.lineTo(bobX + 23, bobY + 1);
            ctx.lineTo(bobX + 23, bobY + 15);
            ctx.closePath();
            ctx.fill();
          } else {
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(bobX, bobY, 6, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(bobX, bobY, 6, 0, Math.PI);
            ctx.fill();

            // Swimming fish silhouette
            ctx.fillStyle =
              fish?.rarity === 'legendary'
                ? 'rgba(245, 158, 11, 0.72)'
                : fish?.rarity === 'epic'
                  ? 'rgba(168, 85, 247, 0.65)'
                  : 'rgba(12, 74, 110, 0.55)';
            ctx.beginPath();
            ctx.ellipse(sim.fishX, 178, 17, 8.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(sim.fishX + 16, 178);
            ctx.lineTo(sim.fishX + 26, 171);
            ctx.lineTo(sim.fishX + 26, 185);
            ctx.closePath();
            ctx.fill();
          }

          // Tension bar UI on Canvas while reeling
          if (phaseRef.current === 'reeling') {
            const barX = 48;
            const barY = 212;
            const barW = w - 96;
            const barH = 22;

            ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
            ctx.beginPath();
            ctx.roundRect(barX, barY, barW, barH, 10);
            ctx.fill();

            // Dynamic Sweet spot zone
            const zoneLeft = barX + ((sim.zoneCenter - halfW) / 100) * barW;
            const zoneWidth = ((halfW * 2) / 100) * barW;
            ctx.fillStyle = 'rgba(34, 197, 94, 0.72)';
            ctx.beginPath();
            ctx.roundRect(zoneLeft, barY + 2, zoneWidth, barH - 4, 7);
            ctx.fill();

            // Tension needle
            const needleX = barX + (sim.tension / 100) * barW;
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.roundRect(needleX - 4, barY - 3, 8, barH + 6, 4);
            ctx.fill();

            // Catch progress bar at top
            ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
            ctx.beginPath();
            ctx.roundRect(w - 178, 14, 162, 16, 8);
            ctx.fill();
            ctx.fillStyle = '#22C55E';
            ctx.beginPath();
            ctx.roundRect(w - 176, 16, Math.max(6, (sim.progress / 100) * 158), 12, 6);
            ctx.fill();
          }
        }
      }

      animId = window.requestAnimationFrame(loop);
    };

    animId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(animId);
  }, [appearance, hasProRod, isOpen, onSnapPenalty, setPhaseBoth]);

  const { guard } = useMenuOpenGuard(
    isOpen && Boolean(currentFish),
    750,
    `${currentFish?.id ?? ''}:${phase}`
  );

  if (!isOpen || !currentFish) return null;

  const isBonusRarity = currentFish.rarity === 'epic' || currentFish.rarity === 'legendary';
  const xpGain = isBonusRarity ? 37 : 12;
  const diffMeta = getRarityDifficulty(currentFish.rarity);
  const canClose = phase !== 'caught';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Pescaria no Lago"
    >
      <div className="w-full max-w-xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] flex items-center gap-2 flex-wrap">
              <Fish className="w-5 h-5 text-sky-700 shrink-0" />
              <span>Pescaria no Lago com {petName}</span>
              <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-900 text-[10px] font-bold tabular-nums">
                Pesca Nv. {pescaLevel}
              </span>
              {hasProRod && (
                <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-bold">
                  <Sparkles className="w-2.5 h-2.5" />
                  Vara Pro
                </span>
              )}
            </h2>
            <p className="text-xs text-[#6C6054]">
              Mantenha a agulha amarela na área verde! Quanto mais raro o peixe, mais forte ele puxa.
            </p>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={guard(onClose)}
              aria-label="Fechar pescaria"
              className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 bg-[#E6EFF5] flex flex-col items-center gap-3">
          <canvas
            ref={canvasRef}
            width={520}
            height={250}
            onPointerDown={() => {
              if (phase === 'reeling') holdingRef.current = true;
            }}
            onPointerUp={() => {
              holdingRef.current = false;
            }}
            onPointerLeave={() => {
              holdingRef.current = false;
            }}
            className="w-full rounded-2xl border border-[#C7D6E2] bg-white touch-none select-none"
          />

          {phase === 'ready' && (
            <div className="w-full">
              <MinigameTutorialCard
                emoji="🎣"
                title="Pescaria no Lago"
                howToPlay="Depois que o peixe morder a isca, segure o botão (ou Espaço) para subir a agulha amarela e solte para ela descer."
                howToWin="Mantenha a agulha amarela dentro da faixa verde até completar 100% da barra no topo para fisgar o peixe!"
                onStart={() => {
                  soundFx.unlock();
                  startCastWithFish(currentFish);
                }}
              />
            </div>
          )}

          {phase === 'waiting' && (
            <p className="text-xs font-semibold text-sky-900 py-2">
              Esperando algo morder a isca...
            </p>
          )}

          {phase === 'reeling' && (
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-[11px] font-bold text-sky-950">
                Fisgada detectada! Movimento: {diffMeta.label}
              </span>
              <button
                type="button"
                onPointerDown={() => {
                  holdingRef.current = true;
                }}
                onPointerUp={() => {
                  holdingRef.current = false;
                }}
                onPointerLeave={() => {
                  holdingRef.current = false;
                }}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 active:scale-95 transition-all cursor-pointer select-none shadow-sm"
              >
                Segure para Puxar o Molinete (ou Espaço)
              </button>
            </div>
          )}

          {phase === 'snapped' && (
            <div className="flex flex-col items-center gap-2 text-center">
              <p className="text-xs font-bold text-rose-700">
                A linha escapou! (+2 XP Pesca pelo esforço)
              </p>
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {energy >= 20 ? (
                  <button
                    type="button"
                    onClick={guard(handleRecastAttempt)}
                    className="px-4 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 cursor-pointer"
                  >
                    🎣 Lançar Novamente (-{hasEnergySaverBoost ? 11 : 15}% ⚡)
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-amber-800">
                    Energia baixa ({Math.round(energy)}%) — descanse antes de pescar de novo.
                  </span>
                )}
                <button
                  type="button"
                  onClick={guard(onClose)}
                  className="px-4 py-2 rounded-xl bg-[#2B2520] text-white text-xs font-semibold hover:bg-[#3D352E] cursor-pointer"
                >
                  Sair do Lago
                </button>
              </div>
            </div>
          )}

          {phase === 'caught' && (
            <div className="w-full bg-white border border-[#DFD5C5] rounded-2xl p-4 text-center space-y-3 shadow-sm">
              <div className="space-y-1">
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border uppercase tracking-wider ${getRarityBadgeStyle(
                      currentFish.rarity
                    )}`}
                  >
                    {currentFish.rarityLabel}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 text-[10px] font-bold tabular-nums">
                    +{xpGain} XP Pesca {isBonusRarity ? '(+25 Bônus!)' : ''} · +3 Afinidade
                  </span>
                </div>
                <p className="font-display font-bold text-base text-[#2B2520]">
                  🐟 {currentFish.name} Capturado!
                </p>
                <p className="text-xs text-[#6C6054]">{currentFish.description}</p>
              </div>

              {caughtUnlockElapsed < 2000 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#6C6054] tabular-nums">
                    Confirmando fisgada... ({Math.ceil((2000 - caughtUnlockElapsed) / 1000)}s)
                  </p>
                  <div className="h-1.5 w-48 mx-auto rounded-full bg-[#EFE8DC] overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-75"
                      style={{ width: `${Math.min(100, (caughtUnlockElapsed / 2000) * 100)}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={caughtUnlockElapsed < 2000}
                  onClick={() => onStoreInFridge(currentFish)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-700 text-white text-xs font-bold hover:bg-sky-800 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Refrigerator className="w-3.5 h-3.5" />
                  <span>Guardar na Geladeira (Peixe Cru · 2 Porções)</span>
                </button>
                <button
                  type="button"
                  disabled={caughtUnlockElapsed < 2000}
                  onClick={() => onSellFish(currentFish)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer tabular-nums"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>
                    Vender Agora (+
                    {hasLuckyBoost
                      ? Math.round(currentFish.sellPrice * 1.15)
                      : currentFish.sellPrice}{' '}
                    moedas{hasLuckyBoost ? ' 🍀' : ''})
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
