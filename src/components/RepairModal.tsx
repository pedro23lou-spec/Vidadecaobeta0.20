import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  Flame,
  Hammer,
  RotateCw,
  ShieldAlert,
  Thermometer,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import type { PlacedFurniture } from '../types/game';
import {
  getInstantRepairCost,
  getRepairMinigameCategory,
  REPAIR_TRY_XP_REWARD,
  REPAIR_XP_REWARD,
  type RepairMinigameCategory,
} from '../services/lifeSystems';
import { FURNITURE_CATALOG, getNextApplianceUpgrade } from '../world/mapData';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface RepairModalProps {
  isOpen: boolean;
  furniture: PlacedFurniture | null;
  coins: number;
  petName: string;
  hasToolkit?: boolean;
  hasRepairBoost?: boolean;
  initialMode?: 'choice' | 'minigame';
  onClose: () => void;
  onCallTechnician: (furnitureId: string) => void;
  onChooseMinigameWalk?: (furnitureId: string) => void;
  onRepairMinigameSuccess: (furnitureId: string, xpGained: number) => void;
  onRepairMinigameFail: (furnitureId: string, xpGained: number) => void;
}

type ModalPhase = 'choice' | 'tutorial' | 'playing' | 'won' | 'lost';

// ============================================================================
// PLUMBING PUZZLE (3x3 Pipe Rotation)
// Directions: 0 = Top, 1 = Right, 2 = Bottom, 3 = Left
// ============================================================================
type PipeShape = 'straight' | 'corner' | 'tee';
type PipeRotation = 0 | 90 | 180 | 270;

interface PipeTile {
  shape: PipeShape;
  rotation: PipeRotation;
  onSolutionPath: boolean;
}

const OPPOSITE_DIR: Record<number, number> = { 0: 2, 1: 3, 2: 0, 3: 1 };
const DIR_OFFSET: Record<number, [number, number]> = {
  0: [-1, 0],
  1: [0, 1],
  2: [1, 0],
  3: [0, -1],
};

function getPipePorts(shape: PipeShape, rotation: PipeRotation): number[] {
  const base =
    shape === 'straight'
      ? [0, 2]
      : shape === 'corner'
        ? [1, 2]
        : [1, 2, 3]; // 'tee'
  const steps = (rotation / 90) % 4;
  return base.map((d) => (d + steps) % 4);
}

function computeWaterFlow(tiles: PipeTile[]): {
  wetIndices: Set<number>;
  sealed: boolean;
} {
  const wetIndices = new Set<number>();
  if (tiles.length !== 9) return { wetIndices, sealed: false };

  // Inlet enters (0,0) from Left (dir 3)
  const startPorts = getPipePorts(tiles[0].shape, tiles[0].rotation);
  if (!startPorts.includes(3)) {
    return { wetIndices, sealed: false };
  }

  const queue: number[] = [0];
  wetIndices.add(0);

  while (queue.length > 0) {
    const idx = queue.shift()!;
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    const ports = getPipePorts(tiles[idx].shape, tiles[idx].rotation);

    for (const dir of ports) {
      const [dr, dc] = DIR_OFFSET[dir];
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= 3 || nc < 0 || nc >= 3) continue;
      const nIdx = nr * 3 + nc;
      if (wetIndices.has(nIdx)) continue;
      const neighborPorts = getPipePorts(tiles[nIdx].shape, tiles[nIdx].rotation);
      if (neighborPorts.includes(OPPOSITE_DIR[dir])) {
        wetIndices.add(nIdx);
        queue.push(nIdx);
      }
    }
  }

  // Sealed when bottom-right tile (index 8) is wet AND opens to Right outlet (dir 1)
  const sealed =
    wetIndices.has(8) && getPipePorts(tiles[8].shape, tiles[8].rotation).includes(1);

  return { wetIndices, sealed };
}

const PLUMBING_PRESETS: PipeTile[][] = [
  // Preset A: (0,0)->(1,0)->(1,1)->(2,1)->(2,2)
  [
    { shape: 'corner', rotation: 90, onSolutionPath: true },
    { shape: 'corner', rotation: 0, onSolutionPath: false },
    { shape: 'straight', rotation: 0, onSolutionPath: false },
    { shape: 'corner', rotation: 270, onSolutionPath: true },
    { shape: 'corner', rotation: 90, onSolutionPath: true },
    { shape: 'tee', rotation: 180, onSolutionPath: false },
    { shape: 'straight', rotation: 90, onSolutionPath: false },
    { shape: 'corner', rotation: 270, onSolutionPath: true },
    { shape: 'straight', rotation: 90, onSolutionPath: true },
  ],
  // Preset B: (0,0)->(0,1)->(1,1)->(1,2)->(2,2)
  [
    { shape: 'straight', rotation: 90, onSolutionPath: true },
    { shape: 'corner', rotation: 90, onSolutionPath: true },
    { shape: 'corner', rotation: 180, onSolutionPath: false },
    { shape: 'tee', rotation: 0, onSolutionPath: false },
    { shape: 'corner', rotation: 270, onSolutionPath: true },
    { shape: 'corner', rotation: 90, onSolutionPath: true },
    { shape: 'corner', rotation: 0, onSolutionPath: false },
    { shape: 'straight', rotation: 90, onSolutionPath: false },
    { shape: 'corner', rotation: 270, onSolutionPath: true },
  ],
  // Preset C: (0,0)->(1,0)->(2,0)->(2,1)->(2,2)
  [
    { shape: 'corner', rotation: 90, onSolutionPath: true },
    { shape: 'straight', rotation: 0, onSolutionPath: false },
    { shape: 'corner', rotation: 90, onSolutionPath: false },
    { shape: 'straight', rotation: 0, onSolutionPath: true },
    { shape: 'tee', rotation: 90, onSolutionPath: false },
    { shape: 'corner', rotation: 180, onSolutionPath: false },
    { shape: 'corner', rotation: 270, onSolutionPath: true },
    { shape: 'straight', rotation: 90, onSolutionPath: true },
    { shape: 'straight', rotation: 90, onSolutionPath: true },
  ],
];

function createScrambledPlumbingBoard(): PipeTile[] {
  const preset = PLUMBING_PRESETS[Math.floor(Math.random() * PLUMBING_PRESETS.length)];
  const rotations: PipeRotation[] = [90, 180, 270];
  const board: PipeTile[] = preset.map((tile) => {
    const offset = rotations[Math.floor(Math.random() * rotations.length)];
    return {
      ...tile,
      rotation: ((tile.rotation + offset) % 360) as PipeRotation,
    };
  });
  // Guarantee not already solved at start
  if (computeWaterFlow(board).sealed) {
    board[0] = {
      ...board[0],
      rotation: ((board[0].rotation + 90) % 360) as PipeRotation,
    };
  }
  return board;
}

// ============================================================================
// ELECTRONICS PUZZLE (Wire Pairing)
// ============================================================================
interface WireColorDef {
  id: 'red' | 'blue' | 'yellow' | 'green';
  label: string;
  hex: string;
  bgClass: string;
  borderClass: string;
}

const WIRE_COLORS: WireColorDef[] = [
  {
    id: 'red',
    label: 'Vermelho',
    hex: '#EF4444',
    bgClass: 'bg-rose-500',
    borderClass: 'border-rose-700',
  },
  {
    id: 'blue',
    label: 'Azul',
    hex: '#3B82F6',
    bgClass: 'bg-sky-500',
    borderClass: 'border-sky-700',
  },
  {
    id: 'yellow',
    label: 'Amarelo',
    hex: '#EAB308',
    bgClass: 'bg-amber-400',
    borderClass: 'border-amber-600',
  },
  {
    id: 'green',
    label: 'Verde',
    hex: '#10B981',
    bgClass: 'bg-emerald-500',
    borderClass: 'border-emerald-700',
  },
];

function createShuffledWireRightOrder(): WireColorDef['id'][] {
  const ids: WireColorDef['id'][] = ['red', 'blue', 'yellow', 'green'];
  const copy = [...ids];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.every((id, idx) => id === ids[idx])) {
    [copy[0], copy[1]] = [copy[1], copy[0]];
  }
  return copy;
}

// ============================================================================
// COMPONENT
// ============================================================================
export const RepairModal: React.FC<RepairModalProps> = ({
  isOpen,
  furniture,
  coins,
  petName,
  hasToolkit = false,
  hasRepairBoost = false,
  initialMode = 'choice',
  onClose,
  onCallTechnician,
  onChooseMinigameWalk,
  onRepairMinigameSuccess,
  onRepairMinigameFail,
}) => {
  const category: RepairMinigameCategory = furniture
    ? getRepairMinigameCategory(furniture.type)
    : 'electronics';

  const [phase, setPhase] = useState<ModalPhase>('choice');
  const { isGuarded: isOpenGuarded, arm: armOpenGuard } = useMenuOpenGuard(
    isOpen,
    750,
    `${furniture?.id ?? ''}:${initialMode}:${phase}`
  );
  const clickGuardUntilRef = useRef(0);

  const isClickGuarded = () => isOpenGuarded() || Date.now() < clickGuardUntilRef.current;
  const armClickGuard = () => {
    armOpenGuard();
    clickGuardUntilRef.current = Date.now() + 850;
  };

  // Plumbing state
  const [pipeBoard, setPipeBoard] = useState<PipeTile[]>(() => createScrambledPlumbingBoard());
  const [waterLevel, setWaterLevel] = useState(0);

  // Thermal & Furniture state (4 screws + 2 gauge locks)
  const [screws, setScrews] = useState<number[]>([0, 0, 0, 0]);
  const [thermostatLocks, setThermostatLocks] = useState(0);
  const [thermostatFails, setThermostatFails] = useState(0);
  const [needlePos, setNeedlePos] = useState(14);
  const [thermalFeedback, setThermalFeedback] = useState<string | null>(null);
  const needleRef = useRef(14);
  const dirRef = useRef(1);

  // Electronics state (4 colored wire pairs)
  const [rightWireOrder, setRightWireOrder] = useState<WireColorDef['id'][]>(() =>
    createShuffledWireRightOrder()
  );
  const [selectedLeftWire, setSelectedLeftWire] = useState<WireColorDef['id'] | null>(null);
  const [matchedWires, setMatchedWires] = useState<WireColorDef['id'][]>([]);
  const [fuseLives, setFuseLives] = useState(hasToolkit ? 4 : 3);
  const [sparkNotice, setSparkNotice] = useState<string | null>(null);

  const maxGaugeFails = hasToolkit ? 4 : 3;
  const baseRepairXpReward = REPAIR_XP_REWARD + (hasToolkit ? 6 : 0);
  const repairXpReward = hasRepairBoost
    ? Math.round(baseRepairXpReward * 1.25)
    : baseRepairXpReward;
  const repairTryXpReward = hasRepairBoost
    ? Math.round(REPAIR_TRY_XP_REWARD * 1.25)
    : REPAIR_TRY_XP_REWARD;

  const resetMinigameState = useCallback(() => {
    setPipeBoard(createScrambledPlumbingBoard());
    setWaterLevel(0);

    setScrews([0, 0, 0, 0]);
    setThermostatLocks(0);
    setThermostatFails(0);
    setNeedlePos(14);
    needleRef.current = 14;
    dirRef.current = 1;
    setThermalFeedback(null);

    setRightWireOrder(createShuffledWireRightOrder());
    setSelectedLeftWire(null);
    setMatchedWires([]);
    setFuseLives(hasToolkit ? 4 : 3);
    setSparkNotice(null);
  }, [hasToolkit]);

  useEffect(() => {
    if (!isOpen || !furniture) return;
    armClickGuard();
    resetMinigameState();
    setPhase(initialMode === 'minigame' ? 'tutorial' : 'choice');
  }, [furniture?.id, initialMode, isOpen, resetMinigameState]);

  const finishSuccess = useCallback(() => {
    if (!furniture) return;
    soundFx.playRepairSuccess();
    armClickGuard();
    setPhase('won');
    onRepairMinigameSuccess(furniture.id, repairXpReward);
  }, [furniture, onRepairMinigameSuccess, repairXpReward]);

  const finishFailure = useCallback(() => {
    if (!furniture) return;
    soundFx.playRepairFail();
    armClickGuard();
    setPhase('lost');
    onRepairMinigameFail(furniture.id, repairTryXpReward);
  }, [furniture, onRepairMinigameFail, repairTryXpReward]);

  // Plumbing timer & flow
  const plumbingFlow = useMemo(() => computeWaterFlow(pipeBoard), [pipeBoard]);

  useEffect(() => {
    if (!isOpen || phase !== 'playing' || category !== 'plumbing') return;
    if (plumbingFlow.sealed) {
      const t = window.setTimeout(() => {
        finishSuccess();
      }, 420);
      return () => window.clearTimeout(t);
    }

    const drainSeconds = hasToolkit ? 30 : 24;
    const id = window.setInterval(() => {
      setWaterLevel((prev) => {
        const next = Math.min(100, prev + 100 / drainSeconds / 10);
        if (next >= 100) {
          window.clearInterval(id);
          finishFailure();
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(id);
  }, [category, finishFailure, finishSuccess, hasToolkit, isOpen, phase, plumbingFlow.sealed]);

  // Thermal & Furniture alignment needle animation (once all 4 screws are tightened to 2)
  const allScrewsTight = screws.every((s) => s >= 2);

  useEffect(() => {
    if (
      !isOpen ||
      phase !== 'playing' ||
      (category !== 'thermal' && category !== 'furniture') ||
      !allScrewsTight
    ) {
      return;
    }
    let rafId = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const baseSpeed = category === 'furniture' ? 76 : 82;
      const speed = (hasToolkit ? baseSpeed * 0.88 : baseSpeed) + thermostatLocks * 24;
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
  }, [allScrewsTight, category, hasToolkit, isOpen, phase, thermostatLocks]);

  if (!isOpen || !furniture) return null;

  const furnName = FURNITURE_CATALOG[furniture.type].name;
  const repairCost = getInstantRepairCost(hasToolkit, hasRepairBoost);
  const canAffordTech = coins >= repairCost;

  const categoryMeta =
    category === 'plumbing'
      ? {
          badge: '🚿 Encanamento',
          color: 'bg-sky-100 text-sky-900',
          icon: <Droplets className="w-5 h-5" />,
          tutorialEmoji: '🚿',
          tutorialTitle: `Vedação Hidráulica — ${furnName}`,
          howToPlay:
            'Toque nos quadrados para girar os canos (90°) e ligar a entrada azul (topo esquerdo) até a saída (canto inferior direito).',
          howToWin: `Conecte todo o caminho antes que o reservatório transborde (100%) para vedar o vazamento e ganhar +${repairXpReward} XP de Mecânica!`,
        }
      : category === 'thermal'
        ? {
            badge: '🔥 Termostato & Gás',
            color: 'bg-orange-100 text-orange-900',
            icon: <Thermometer className="w-5 h-5" />,
            tutorialEmoji: '🔩',
            tutorialTitle: `Ajuste de Termostato — ${furnName}`,
            howToPlay:
              '1) Dê 2 toques em cada parafuso solto para apertar a tampa. 2) Depois, trave a agulha na faixa verde do termostato 2 vezes.',
            howToWin: `Aperte os 4 parafusos e calibre o termostato sem gastar os ${maxGaugeFails} fusíveis para ganhar +${repairXpReward} XP de Mecânica!`,
          }
        : category === 'furniture'
          ? {
              badge: '🔨 Marcenaria',
              color: 'bg-amber-100 text-amber-900',
              icon: <Hammer className="w-5 h-5" />,
              tutorialEmoji: '🔨',
              tutorialTitle: `Reparo de Móvel — ${furnName}`,
              howToPlay:
                '1) Dê 2 toques em cada encaixe/parafuso solto para firmar a estrutura. 2) Depois, acerte a faixa verde do alinhamento 2 vezes.',
              howToWin: `Firme os 4 pontos e alinhe a estrutura sem passar de ${maxGaugeFails} erros para restaurar ${furnName} e ganhar +${repairXpReward} XP de Mecânica!`,
            }
          : {
              badge: '⚡ Eletrônica',
              color: 'bg-amber-100 text-amber-900',
              icon: <Zap className="w-5 h-5" />,
              tutorialEmoji: '⚡',
              tutorialTitle: `Circuito Elétrico — ${furnName}`,
              howToPlay:
                'Toque em um fio colorido na coluna da esquerda e depois toque no terminal da MESMA cor na coluna da direita.',
              howToWin: `Reconecte todos os 4 pares de fios sem errar ${hasToolkit ? 4 : 3} vezes (curto-circuito) para consertar e ganhar +${repairXpReward} XP de Mecânica!`,
            };

  const handleRotatePipe = (index: number) => {
    if (phase !== 'playing' || plumbingFlow.sealed) return;
    soundFx.playPlace();
    setPipeBoard((prev) =>
      prev.map((tile, idx) =>
        idx === index
          ? { ...tile, rotation: ((tile.rotation + 90) % 360) as PipeRotation }
          : tile
      )
    );
  };

  const handleTightenScrew = (index: number) => {
    if (phase !== 'playing' || screws[index] >= 2) return;
    soundFx.playPlace();
    setScrews((prev) => prev.map((v, idx) => (idx === index ? Math.min(2, v + 1) : v)));
  };

  const handleLockThermostat = () => {
    if (phase !== 'playing' || !allScrewsTight) return;
    const pos = needleRef.current;
    const inGreen = hasToolkit ? pos >= 30 && pos <= 70 : pos >= 34 && pos <= 66;
    if (inGreen) {
      const nextLocks = thermostatLocks + 1;
      setThermostatLocks(nextLocks);
      soundFx.playCookHit(nextLocks);
      setThermalFeedback(
        category === 'furniture' ? '✅ Encaixe alinhado!' : '✅ Pressão calibrada!'
      );
      if (nextLocks >= 2) {
        window.setTimeout(() => finishSuccess(), 380);
      }
    } else {
      const nextFails = thermostatFails + 1;
      setThermostatFails(nextFails);
      soundFx.playCookMiss();
      setThermalFeedback('⚠️ Fora da faixa verde!');
      if (nextFails >= maxGaugeFails) {
        window.setTimeout(() => finishFailure(), 320);
      }
    }
  };

  const handlePickRightWire = (rightId: WireColorDef['id']) => {
    if (phase !== 'playing' || !selectedLeftWire || matchedWires.includes(rightId)) return;
    if (selectedLeftWire === rightId) {
      const nextMatched = [...matchedWires, rightId];
      setMatchedWires(nextMatched);
      setSelectedLeftWire(null);
      setSparkNotice(null);
      soundFx.playCookHit(nextMatched.length - 1);
      if (nextMatched.length >= WIRE_COLORS.length) {
        window.setTimeout(() => finishSuccess(), 360);
      }
    } else {
      const nextLives = fuseLives - 1;
      setFuseLives(nextLives);
      setSelectedLeftWire(null);
      soundFx.playRepairFail();
      setSparkNotice('⚡ Curto-circuito! Cores diferentes!');
      if (nextLives <= 0) {
        window.setTimeout(() => finishFailure(), 350);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/72 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Consertar ${furnName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== 'playing' && !isClickGuarded()) onClose();
      }}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              {categoryMeta.icon}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                  {furnName}
                </h2>
                <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${categoryMeta.color}`}>
                  {categoryMeta.badge}
                </span>
              </div>
              <p className="text-xs text-[#6C6054] truncate">
                {phase === 'won'
                  ? 'Item restaurado com sucesso!'
                  : phase === 'lost'
                    ? 'O reparo escapou dessa vez!'
                    : 'Quebrado — escolha como consertar'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isClickGuarded()) onClose();
            }}
            aria-label="Fechar janela de conserto"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {phase === 'choice' && (
            <div className="space-y-4">
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-900 space-y-1">
                  <p className="font-display font-bold text-sm">
                    {category === 'plumbing'
                      ? '💧 Vazamento de água detectado!'
                      : category === 'furniture'
                        ? '🔨 Peça solta e estruturalmente danificada!'
                        : '⚡ Aparelho soltando faíscas!'}
                  </p>
                  <p className="leading-relaxed">
                    O desgaste chegou ao limite e {furnName} quebrou. Escolha uma das duas opções para{' '}
                    <strong>{petName}</strong> voltar a usar normalmente.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (isClickGuarded()) return;
                    if (onChooseMinigameWalk) {
                      onChooseMinigameWalk(furniture.id);
                      onClose();
                      return;
                    }
                    armClickGuard();
                    resetMinigameState();
                    setPhase('tutorial');
                  }}
                  className="w-full text-left bg-white hover:bg-emerald-50/50 border-2 border-emerald-600/35 hover:border-emerald-600 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                >
                  <div>
                    <p className="font-display font-bold text-sm text-[#2B2520]">
                      🔧 1. Fazer Minigame para Consertar
                    </p>
                    <p className="text-xs text-[#6C6054] mt-0.5">
                      Minigame de {categoryMeta.badge.replace(/^[^\s]+\s/, '')} · Grátis e rende +{repairXpReward} XP de Mecânica!
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold shrink-0">
                    <Wrench className="w-3.5 h-3.5" />
                    Minigame
                  </span>
                </button>

                <button
                  type="button"
                  disabled={!canAffordTech}
                  onClick={() => {
                    if (isClickGuarded()) return;
                    onCallTechnician(furniture.id);
                    onClose();
                  }}
                  className="w-full text-left bg-white hover:bg-rose-50/50 border border-[#E5DDD0] hover:border-rose-300 rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                >
                  <div>
                    <p className="font-display font-bold text-sm text-[#2B2520]">
                      {hasToolkit ? '🛠️' : '👷'} 2. Consertar na Hora ({repairCost} moedas)
                    </p>
                    <p className="text-xs text-[#6C6054] mt-0.5">
                      {hasToolkit
                        ? 'Com seu Kit de Reparo de Móveis: conserto imediato com desconto!'
                        : 'Reparo imediato e garantido com moedas, sem precisar jogar.'}
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-rose-700 text-white text-xs font-bold shrink-0 tabular-nums">
                    {canAffordTech ? `${repairCost}🪙` : 'Sem moedas'}
                  </span>
                </button>

                {(() => {
                  const nextType = getNextApplianceUpgrade(furniture.type);
                  if (!nextType) return null;
                  const nextInfo = FURNITURE_CATALOG[nextType];
                  return (
                    <div className="rounded-2xl bg-amber-50/75 border border-amber-200 px-3.5 py-2.5 text-[11px] text-amber-950">
                      💡 Modelo superior disponível na <strong>Loja de Móveis (Cidade)</strong>:{' '}
                      <strong>{nextInfo.name}</strong> ({nextInfo.price.toLocaleString('pt-BR')}🪙)
                    </div>
                  );
                })()}
              </div>
            </div>
          )}

          {phase === 'tutorial' && (
            <MinigameTutorialCard
              emoji={categoryMeta.tutorialEmoji}
              title={categoryMeta.tutorialTitle}
              howToPlay={categoryMeta.howToPlay}
              howToWin={categoryMeta.howToWin}
              onStart={() => {
                if (isClickGuarded()) return;
                armClickGuard();
                soundFx.unlock();
                soundFx.playPlace();
                resetMinigameState();
                setPhase('playing');
              }}
            />
          )}

          {/* MINIGAME 1: PLUMBING */}
          {phase === 'playing' && category === 'plumbing' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-3.5 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-sky-800 inline-flex items-center gap-1">
                    <Droplets className="w-3.5 h-3.5" />
                    Nível do Vazamento
                  </span>
                  <span className="tabular-nums font-bold text-[#2B2520]">
                    {Math.round(waterLevel)}%
                  </span>
                </div>
                <div className="h-2.5 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-100 ${
                      waterLevel > 75 ? 'bg-rose-600' : 'bg-sky-500'
                    }`}
                    style={{ width: `${Math.max(4, waterLevel)}%` }}
                  />
                </div>
                <p className="text-[11px] text-[#6C6054]">
                  Toque nos blocos para girar e ligar 💧 Entrada (esq.) → Saída (dir. embaixo).
                </p>
              </div>

              <div className="relative bg-slate-900 rounded-2xl p-4 border-2 border-slate-700 flex flex-col items-center gap-3">
                <div className="w-full flex items-center justify-between text-[11px] font-bold text-sky-300 px-1">
                  <span>💧 Entrada</span>
                  <span>
                    {plumbingFlow.sealed ? '✅ Vazamento Vedado!' : 'Gire os canos'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 w-full max-w-[264px]">
                  {pipeBoard.map((tile, idx) => {
                    const isWet = plumbingFlow.wetIndices.has(idx);
                    const ports = getPipePorts(tile.shape, tile.rotation);
                    const strokeColor = isWet ? '#38BDF8' : '#94A3B8';
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleRotatePipe(idx)}
                        aria-label={`Girar cano ${idx + 1}`}
                        className={`relative aspect-square rounded-xl border-2 transition-colors cursor-pointer active:scale-95 flex items-center justify-center ${
                          isWet
                            ? 'bg-sky-950/90 border-sky-400'
                            : 'bg-slate-800 border-slate-600 hover:border-slate-400'
                        }`}
                      >
                        <svg viewBox="0 0 100 100" className="w-full h-full">
                          {ports.includes(0) && (
                            <line
                              x1="50"
                              y1="50"
                              x2="50"
                              y2="0"
                              stroke={strokeColor}
                              strokeWidth="22"
                              strokeLinecap="round"
                            />
                          )}
                          {ports.includes(1) && (
                            <line
                              x1="50"
                              y1="50"
                              x2="100"
                              y2="50"
                              stroke={strokeColor}
                              strokeWidth="22"
                              strokeLinecap="round"
                            />
                          )}
                          {ports.includes(2) && (
                            <line
                              x1="50"
                              y1="50"
                              x2="50"
                              y2="100"
                              stroke={strokeColor}
                              strokeWidth="22"
                              strokeLinecap="round"
                            />
                          )}
                          {ports.includes(3) && (
                            <line
                              x1="50"
                              y1="50"
                              x2="0"
                              y2="50"
                              stroke={strokeColor}
                              strokeWidth="22"
                              strokeLinecap="round"
                            />
                          )}
                          <circle cx="50" cy="50" r="11" fill={strokeColor} />
                        </svg>
                        <RotateCw className="w-3 h-3 text-white/35 absolute bottom-1 right-1" />
                      </button>
                    );
                  })}
                </div>

                <div className="w-full flex justify-end text-[11px] font-bold text-emerald-300 px-1">
                  <span>Saída / Ralo 🚿</span>
                </div>
              </div>
            </div>
          )}

          {/* MINIGAME 2 & 4: THERMAL / FURNITURE CARPENTRY (Screws + Alignment Gauge) */}
          {phase === 'playing' && (category === 'thermal' || category === 'furniture') && (
            <div className="space-y-4">
              {/* Step 1: Screws */}
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#2B2520]">
                  <span>
                    {category === 'furniture'
                      ? '1. Firme os 4 parafusos e encaixes soltos'
                      : '1. Aperte os 4 parafusos soltos'}
                  </span>
                  <span className="tabular-nums text-emerald-700">
                    {screws.filter((s) => s >= 2).length}/4 firmes
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2.5">
                  {screws.map((tightness, idx) => {
                    const done = tightness >= 2;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={done}
                        onClick={() => handleTightenScrew(idx)}
                        className={`py-3 rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer active:scale-95 ${
                          done
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-800 cursor-default'
                            : tightness === 1
                              ? 'bg-amber-50 border-amber-400 text-amber-900 hover:bg-amber-100'
                              : 'bg-stone-100 border-stone-300 text-[#2B2520] hover:bg-stone-200'
                        }`}
                      >
                        <div
                          className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-bold text-xs transition-transform ${
                            done
                              ? 'border-emerald-600 bg-emerald-200 rotate-90'
                              : tightness === 1
                                ? 'border-amber-600 bg-amber-200 rotate-45'
                                : 'border-stone-500 bg-stone-200'
                          }`}
                        >
                          ＋
                        </div>
                        <span className="text-[10px] font-bold">
                          {done ? 'Firme!' : tightness === 1 ? 'Mais 1x' : 'Solto'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 2: Gauge Bar */}
              <div
                className={`rounded-2xl p-4 border space-y-3 transition-opacity ${
                  allScrewsTight
                    ? 'bg-white border-[#E5DDD0] opacity-100'
                    : 'bg-stone-100 border-stone-200 opacity-55'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#2B2520]">
                  <span className="inline-flex items-center gap-1">
                    {category === 'furniture' ? (
                      <Hammer className="w-3.5 h-3.5 text-amber-700" />
                    ) : (
                      <Flame className="w-3.5 h-3.5 text-orange-600" />
                    )}
                    {category === 'furniture'
                      ? `2. Alinhe a estrutura (${thermostatLocks}/2)`
                      : `2. Equilibre o termostato (${thermostatLocks}/2)`}
                  </span>
                  <span className="tabular-nums text-rose-700">
                    Erros: {thermostatFails}/{maxGaugeFails}
                  </span>
                </div>

                <div className="relative h-9 w-full rounded-xl bg-gradient-to-r from-sky-500 via-amber-400 to-rose-600 border-2 border-[#2B2520] overflow-hidden">
                  <div
                    className="absolute inset-y-0 bg-emerald-500/85 border-x-2 border-white flex items-center justify-center"
                    style={{
                      left: hasToolkit ? '30%' : '34%',
                      width: hasToolkit ? '40%' : '32%',
                    }}
                  >
                    <span className="text-[10px] font-extrabold text-white uppercase tracking-wider">
                      Faixa Verde
                    </span>
                  </div>
                  <div
                    className="absolute top-0 bottom-0 w-2 -ml-1 bg-[#FAF7F2] border-2 border-[#1B1612] rounded-full"
                    style={{ left: `${needlePos}%` }}
                  />
                </div>

                {thermalFeedback && (
                  <p className="text-center text-xs font-bold text-[#2B2520]">
                    {thermalFeedback}
                  </p>
                )}

                <button
                  type="button"
                  disabled={!allScrewsTight}
                  onClick={handleLockThermostat}
                  className="w-full py-2.5 rounded-xl bg-orange-600 text-white font-display font-bold text-xs sm:text-sm hover:bg-orange-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]"
                >
                  {allScrewsTight
                    ? category === 'furniture'
                      ? '🔨 Travar Encaixe na Faixa Verde'
                      : '⚖️ Travar Ponteiro na Faixa Verde'
                    : 'Firme todos os parafusos primeiro'}
                </button>
              </div>
            </div>
          )}

          {/* MINIGAME 3: ELECTRONICS (Wire Reconnection) */}
          {phase === 'playing' && category === 'electronics' && (
            <div className="space-y-4">
              <div className="bg-white border border-[#E5DDD0] rounded-2xl p-3.5 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#2B2520]">
                  Fios conectados:{' '}
                  <strong className="text-emerald-700 tabular-nums">
                    {matchedWires.length}/{WIRE_COLORS.length}
                  </strong>
                </span>
                <span className="font-bold text-rose-700 tabular-nums">
                  Fusíveis: {'⚡'.repeat(Math.max(0, fuseLives))}
                  {fuseLives <= 0 ? '0' : ''}
                </span>
              </div>

              {sparkNotice && (
                <div className="px-3 py-2 rounded-xl bg-rose-100 border border-rose-300 text-rose-900 text-xs font-bold text-center">
                  {sparkNotice}
                </div>
              )}

              <div className="relative bg-slate-900 border-2 border-slate-700 rounded-2xl p-4">
                <div className="grid grid-cols-[1fr_72px_1fr] items-center gap-2">
                  {/* Left Wire Terminals */}
                  <div className="space-y-2.5">
                    {WIRE_COLORS.map((wire) => {
                      const isMatched = matchedWires.includes(wire.id);
                      const isSelected = selectedLeftWire === wire.id;
                      return (
                        <button
                          key={wire.id}
                          type="button"
                          disabled={isMatched}
                          onClick={() => setSelectedLeftWire(wire.id)}
                          className={`w-full h-11 px-3 rounded-xl border-2 flex items-center justify-between text-xs font-bold text-white transition-all cursor-pointer ${
                            wire.bgClass
                          } ${
                            isSelected
                              ? 'ring-3 ring-white scale-[1.03] border-white'
                              : isMatched
                                ? 'opacity-65 border-white/60 cursor-default'
                                : `${wire.borderClass} hover:brightness-110`
                          }`}
                        >
                          <span>{wire.label}</span>
                          <span>{isMatched ? '✓' : '●'}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Center SVG Wires */}
                  <svg viewBox="0 0 72 216" className="w-full h-[206px]">
                    {WIRE_COLORS.map((wire, leftIdx) => {
                      if (!matchedWires.includes(wire.id)) return null;
                      const rightIdx = rightWireOrder.indexOf(wire.id);
                      const y1 = 22 + leftIdx * 54;
                      const y2 = 22 + rightIdx * 54;
                      return (
                        <path
                          key={wire.id}
                          d={`M 0 ${y1} C 34 ${y1}, 38 ${y2}, 72 ${y2}`}
                          fill="none"
                          stroke={wire.hex}
                          strokeWidth="6"
                          strokeLinecap="round"
                        />
                      );
                    })}
                  </svg>

                  {/* Right Sockets */}
                  <div className="space-y-2.5">
                    {rightWireOrder.map((colorId) => {
                      const wire = WIRE_COLORS.find((w) => w.id === colorId)!;
                      const isMatched = matchedWires.includes(colorId);
                      return (
                        <button
                          key={colorId}
                          type="button"
                          disabled={isMatched || !selectedLeftWire}
                          onClick={() => handlePickRightWire(colorId)}
                          className={`w-full h-11 px-3 rounded-xl border-2 flex items-center justify-between text-xs font-bold text-white transition-all cursor-pointer ${
                            wire.bgClass
                          } ${
                            isMatched
                              ? 'opacity-65 border-white/60 cursor-default'
                              : selectedLeftWire
                                ? `${wire.borderClass} hover:ring-2 hover:ring-white`
                                : `${wire.borderClass} opacity-80 cursor-not-allowed`
                          }`}
                        >
                          <span>{isMatched ? '✓' : '○'}</span>
                          <span>{wire.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="text-[11px] text-slate-300 text-center mt-3">
                  {selectedLeftWire
                    ? 'Agora toque no conector da mesma cor na direita!'
                    : 'Toque primeiro em um fio colorido da esquerda.'}
                </p>
              </div>
            </div>
          )}

          {/* WON */}
          {phase === 'won' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-3">
              <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto" />
              <h3 className="font-display font-bold text-lg text-emerald-950">
                🔧 Consertado com Sucesso!
              </h3>
              <p className="text-xs text-emerald-900 leading-relaxed">
                <strong>{furnName}</strong> voltou a funcionar perfeitamente e{' '}
                <strong>{petName}</strong> ganhou <strong>+{repairXpReward} XP de Mecânica</strong>!
              </p>
              <button
                type="button"
                onClick={() => {
                  if (!isClickGuarded()) onClose();
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
              >
                Voltar para Casa
              </button>
            </div>
          )}

          {/* LOST */}
          {phase === 'lost' && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 text-center space-y-3">
              <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
              <h3 className="font-display font-bold text-base text-rose-950">
                Quase lá! (+{repairTryXpReward} XP Mecânica)
              </h3>
              <p className="text-xs text-rose-900">
                O conserto falhou desta vez, mas você pode tentar o minigame novamente ou consertar na hora com moedas.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (isClickGuarded()) return;
                    armClickGuard();
                    resetMinigameState();
                    setPhase('playing');
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 cursor-pointer"
                >
                  🔄 Tentar Novamente
                </button>
                <button
                  type="button"
                  disabled={!canAffordTech}
                  onClick={() => {
                    if (isClickGuarded()) return;
                    onCallTechnician(furniture.id);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 disabled:opacity-45 cursor-pointer"
                >
                  {hasToolkit ? '🛠️' : '👷'} Consertar na Hora ({repairCost}🪙)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
