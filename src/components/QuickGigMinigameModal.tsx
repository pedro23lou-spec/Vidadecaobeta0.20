import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Briefcase,
  Coins,
  FlaskConical,
  IceCream,
  Landmark,
  Music,
  ShoppingCart,
  Sparkles,
  Terminal,
  Timer,
  X,
} from 'lucide-react';
import type { AnyQuickGigId, PetAppearance } from '../types/game';
import {
  getCareerStreakBonusPct,
  getMinigameLevelXpMultiplier,
  getScaledMinigameCoins,
  getScaledMinigameXp,
  getTrackPayMultiplier,
} from '../services/careers';
import { drawPetCharacter } from '../world/canvasRenderer';
import { soundFx } from '../world/soundFx';
import { MinigameTutorialCard } from './MinigameTutorialCard';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface QuickGigMinigameModalProps {
  isOpen: boolean;
  gigId: AnyQuickGigId;
  petName: string;
  appearance: PetAppearance;
  careerLevel: 1 | 2 | 3 | 4 | 5;
  streakDays?: number;
  hourlyRemainingCoins?: number;
  onClose: () => void;
  onComplete: (result: {
    gigId: AnyQuickGigId;
    scoreCount: number;
    coinsEarned: number;
    xpEarned: number;
  }) => void;
}

interface StampParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

const CANVAS_W = 460;
const CANVAS_H = 260;

function getRoundDuration(gigId: AnyQuickGigId): number {
  return gigId === 'ice_cream_shop' ? 15 : 18;
}

export function getQuickGigRoundMaxCoins(
  gigId: AnyQuickGigId,
  careerLevel: 1 | 2 | 3 | 4 | 5 = 1,
  streakDays: number = 0
): number {
  if (gigId === 'ice_cream_shop') return 35;
  const baseMax =
    gigId === 'lab_ciencia_gig' || gigId === 'lab_tech_gig'
      ? 30
      : gigId === 'musica_gig' || gigId === 'prefeitura_gig'
        ? 28
        : 26;
  return getScaledMinigameCoins(baseMax, careerLevel, streakDays);
}

export function computeQuickGigCoins(
  gigId: AnyQuickGigId,
  careerLevel: 1 | 2 | 3 | 4 | 5,
  scoreCount: number,
  streakDays: number = 0
): number {
  if (gigId === 'ice_cream_shop') {
    const levelBonus = Math.min(3, careerLevel - 1);
    const perf = Math.min(12, scoreCount * 2);
    return Math.min(35, Math.max(20, 20 + levelBonus + perf));
  }
  const baseMin =
    gigId === 'lab_ciencia_gig' || gigId === 'lab_tech_gig'
      ? 18
      : gigId === 'musica_gig' || gigId === 'prefeitura_gig'
        ? 17
        : 16;
  const baseMax =
    gigId === 'lab_ciencia_gig' || gigId === 'lab_tech_gig'
      ? 30
      : gigId === 'musica_gig' || gigId === 'prefeitura_gig'
        ? 28
        : 26;
  const baseCoins = Math.min(baseMax, baseMin + Math.max(0, scoreCount));
  return getScaledMinigameCoins(baseCoins, careerLevel, streakDays);
}

export function computeQuickGigXp(
  gigId: AnyQuickGigId,
  careerLevel: 1 | 2 | 3 | 4 | 5,
  scoreCount: number,
  streakDays: number = 0
): number {
  if (gigId === 'ice_cream_shop') return 12;
  const baseStart =
    gigId === 'lab_ciencia_gig' || gigId === 'lab_tech_gig' ? 5 : 4;
  const perfBonus = scoreCount >= 6 ? 2 : scoreCount >= 3 ? 1 : 0;
  const baseXp = Math.min(6, baseStart + perfBonus);
  return getScaledMinigameXp(baseXp, careerLevel, streakDays);
}

// ---------------------------------------------------------------------------
// SORVETERIA (PRESERVED PARK GIG)
// ---------------------------------------------------------------------------
const ICE_CREAM_FLAVORS: Array<{
  idx: 0 | 1 | 2 | 3;
  keyNum: '1' | '2' | '3' | '4';
  name: string;
  emoji: string;
  color: string;
  border: string;
  tubX: number;
}> = [
  { idx: 0, keyNum: '1', name: 'Morango', emoji: '🍓', color: '#F472B6', border: '#DB2777', tubX: 112 },
  { idx: 1, keyNum: '2', name: 'Chocolate', emoji: '🍫', color: '#78350F', border: '#451A03', tubX: 194 },
  { idx: 2, keyNum: '3', name: 'Baunilha', emoji: '🍦', color: '#FEF3C7', border: '#D97706', tubX: 276 },
  { idx: 3, keyNum: '4', name: 'Menta', emoji: '🌿', color: '#34D399', border: '#059669', tubX: 358 },
];
const ICE_TUB_Y = 208;
const ICE_TUB_R = 28;

function createIceCreamOrder(): [0 | 1 | 2 | 3, 0 | 1 | 2 | 3, 0 | 1 | 2 | 3] {
  const pick = () => Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3;
  return [pick(), pick(), pick()];
}

// ---------------------------------------------------------------------------
// 1. LOJA DE MÚSICA (musica_gig) - Level 1 Tuner -> 2-3 Rhythm -> 4-5 VIP
// ---------------------------------------------------------------------------
const MUSIC_STRINGS = [
  { label: 'Corda 1 · Mi (E)', short: 'Mi', freq: 329.63 },
  { label: 'Corda 2 · Lá (A)', short: 'Lá', freq: 440.0 },
  { label: 'Corda 3 · Ré (D)', short: 'Ré', freq: 587.33 },
  { label: 'Corda 4 · Sol (G)', short: 'Sol', freq: 783.99 },
];

const MUSIC_LANES = [
  { idx: 0, key: '1', name: 'Dó', color: '#EC4899' },
  { idx: 1, key: '2', name: 'Ré', color: '#F59E0B' },
  { idx: 2, key: '3', name: 'Mi', color: '#10B981' },
  { idx: 3, key: '4', name: 'Sol', color: '#6366F1' },
];

const MUSIC_VIP_PARTS = [
  { idx: 0, key: '1', emoji: '🎸', label: 'Cordas' },
  { idx: 1, key: '2', emoji: '🎹', label: 'Teclas' },
  { idx: 2, key: '3', emoji: '🥁', label: 'Prato' },
  { idx: 3, key: '4', emoji: '🎶', label: 'Acorde' },
];

const MUSIC_GENRES = ['Bossa Nova', 'Rock Clássico', 'Jazz Suave', 'Sinfonia Pop'];

interface FallingNote {
  id: number;
  lane: 0 | 1 | 2 | 3;
  y: number;
  hit: boolean;
}

interface MusicVipOrder {
  genre: string;
  sequence: number[];
  step: number;
  patience: number;
  maxPatience: number;
}

function createMusicVipOrder(level: 1 | 2 | 3 | 4 | 5): MusicVipOrder {
  const len = level >= 5 ? 5 : 4;
  const sequence = Array.from({ length: len }, () => Math.floor(Math.random() * 4));
  const maxPatience = level >= 5 ? 4.4 : 5.0;
  return {
    genre: MUSIC_GENRES[Math.floor(Math.random() * MUSIC_GENRES.length)],
    sequence,
    step: 0,
    patience: maxPatience,
    maxPatience,
  };
}

// ---------------------------------------------------------------------------
// 2. MERCADINHO (mercado_gig) - L1 Shelves -> L2-3 Scanner -> L4-5 Cashier Change
// ---------------------------------------------------------------------------
const MERCADO_CATEGORIES = [
  { idx: 0, key: '1', emoji: '🍎', label: 'Hortifruti', items: ['🍎 Maçã', '🍌 Banana', '🥕 Cenoura'], color: '#DCFCE7', border: '#16A34A' },
  { idx: 1, key: '2', emoji: '🥛', label: 'Laticínio', items: ['🥛 Leite', '🧀 Queijo', '🧈 Manteiga'], color: '#DBEAFE', border: '#2563EB' },
  { idx: 2, key: '3', emoji: '🥖', label: 'Padaria', items: ['🥖 Pão', '🥐 Croissant', '🍰 Bolo'], color: '#FEF3C7', border: '#D97706' },
  { idx: 3, key: '4', emoji: '🧴', label: 'Limpeza', items: ['🧴 Sabão', '🧽 Esponja', '🧻 Papel'], color: '#F3E8FF', border: '#9333EA' },
];

interface MercadoItem {
  categoryIdx: number;
  display: string;
}

interface MercadoChangeOrder {
  total: number;
  paid: number;
  correctChange: number;
  options: number[];
}

function createMercadoShelfItem(): MercadoItem {
  const catIdx = Math.floor(Math.random() * 4);
  const cat = MERCADO_CATEGORIES[catIdx];
  return {
    categoryIdx: catIdx,
    display: cat.items[Math.floor(Math.random() * cat.items.length)],
  };
}

function createMercadoBasket(level: 1 | 2 | 3 | 4 | 5): number[] {
  const len = level >= 3 ? 5 : 4;
  return Array.from({ length: len }, () => Math.floor(Math.random() * 4));
}

function createMercadoChangeOrder(level: 1 | 2 | 3 | 4 | 5): MercadoChangeOrder {
  const billPool = level >= 5 ? [20, 50, 100] : [20, 50];
  const paid = billPool[Math.floor(Math.random() * billPool.length)];
  const minTotal = paid >= 100 ? 41 : paid >= 50 ? 17 : 6;
  const total = minTotal + Math.floor(Math.random() * (paid - minTotal - 2));
  const correctChange = paid - total;
  const opts = new Set<number>([correctChange]);
  const offsets = level >= 5 ? [-10, -2, -1, 1, 2, 10] : [-3, -2, -1, 1, 2, 3];
  while (opts.size < 4) {
    const delta = offsets[Math.floor(Math.random() * offsets.length)];
    const candidate = Math.max(1, correctChange + delta);
    if (candidate !== correctChange) opts.add(candidate);
  }
  const options = Array.from(opts).sort(() => Math.random() - 0.5);
  return { total, paid, correctChange, options };
}

// ---------------------------------------------------------------------------
// 3. PREFEITURA (prefeitura_gig) - L1 Stamp -> L2-3 Audit -> L4-5 Crisis Desk
// ---------------------------------------------------------------------------
const PREFEITURA_FOLDERS = [
  { idx: 0, key: '1', emoji: '🏗️', label: 'Obras', color: '#FEF3C7', border: '#D97706' },
  { idx: 1, key: '2', emoji: '🌳', label: 'Parques', color: '#DCFCE7', border: '#16A34A' },
  { idx: 2, key: '3', emoji: '📚', label: 'Cultura', color: '#DBEAFE', border: '#2563EB' },
  { idx: 3, key: '4', emoji: '💰', label: 'Tributos', color: '#F3E8FF', border: '#9333EA' },
];

const PREFEITURA_STAMP_DOCS = [
  { folderIdx: 0, title: 'Alvará de Calçada' },
  { folderIdx: 0, title: 'Reparo de Iluminação' },
  { folderIdx: 1, title: 'Poda no Parque Municipal' },
  { folderIdx: 1, title: 'Limpeza do Lago Central' },
  { folderIdx: 2, title: 'Edital da Biblioteca' },
  { folderIdx: 2, title: 'Festival da Praça' },
  { folderIdx: 3, title: 'Guia de IPTU Bairro' },
  { folderIdx: 3, title: 'Prestação de Contas' },
];

interface PrefeituraAuditDoc {
  title: string;
  hasSignature: boolean;
  validDate: boolean;
  hasSeal: boolean;
  isUrgent: boolean;
  expectedAction: 0 | 1 | 2; // 0 = Aprovar, 1 = Devolver, 2 = Prioridade
}

const PREFEITURA_CRISES = [
  { deptIdx: 0, text: 'Buraco aberto na Av. Central!' },
  { deptIdx: 0, text: 'Poste sem luz na Rua das Flores!' },
  { deptIdx: 1, text: 'Árvore caída na trilha do Parque!' },
  { deptIdx: 1, text: 'Canteiros secos na Praça Sul!' },
  { deptIdx: 2, text: 'Falta acervo infantil na Biblioteca!' },
  { deptIdx: 2, text: 'Palco comunitário precisa de som!' },
  { deptIdx: 3, text: 'Liberar verba de emergência hoje!' },
  { deptIdx: 3, text: 'Fechamento de balanço mensal!' },
];

function createPrefeituraAuditDoc(level: 1 | 2 | 3 | 4 | 5): PrefeituraAuditDoc {
  const titles = [
    'Licença Comercial #402',
    'Reforma de Praça #118',
    'Alvará de Evento #209',
    'Contrato de Obra #514',
  ];
  const roll = Math.random();
  let hasSignature = true;
  let validDate = true;
  let hasSeal = true;
  let isUrgent = false;
  let expectedAction: 0 | 1 | 2 = 0;

  if (roll < 0.36) {
    // Missing one item -> Devolver
    expectedAction = 1;
    const fault = Math.floor(Math.random() * 3);
    if (fault === 0) hasSignature = false;
    else if (fault === 1) validDate = false;
    else hasSeal = false;
    isUrgent = level >= 3 && Math.random() < 0.55; // deceptive urgent stamp on invalid doc!
  } else if (roll < 0.68) {
    isUrgent = true;
    expectedAction = 2;
  } else {
    expectedAction = 0;
  }

  return {
    title: titles[Math.floor(Math.random() * titles.length)],
    hasSignature,
    validDate,
    hasSeal,
    isUrgent,
    expectedAction,
  };
}

// ---------------------------------------------------------------------------
// 4. CIÊNCIA (lab_ciencia_gig) - L1 Pipette -> L2-3 Thermal -> L4-5 Molecules
// ---------------------------------------------------------------------------
const SCIENCE_REAGENTS = [
  { idx: 0, key: '1', emoji: '🧪', label: 'Azul', color: '#38BDF8', border: '#0284C7' },
  { idx: 1, key: '2', emoji: '⚗️', label: 'Verde', color: '#34D399', border: '#059669' },
  { idx: 2, key: '3', emoji: '🧬', label: 'Âmbar', color: '#FBBF24', border: '#D97706' },
  { idx: 3, key: '4', emoji: '🔮', label: 'Violeta', color: '#A78BFA', border: '#7C3AED' },
];

const ATOM_DEFS = [
  { idx: 0, key: '1', symbol: 'H', name: 'Hidrogênio', color: '#38BDF8' },
  { idx: 1, key: '2', symbol: 'C', name: 'Carbono', color: '#475569' },
  { idx: 2, key: '3', symbol: 'O', name: 'Oxigênio', color: '#F43F5E' },
  { idx: 3, key: '4', symbol: 'N', name: 'Nitrogênio', color: '#8B5CF6' },
];

const MOLECULE_TARGETS: Array<{
  formula: string;
  name: string;
  counts: [number, number, number, number];
  minLevel: number;
}> = [
  { formula: 'H₂O', name: 'Água Pura', counts: [2, 0, 1, 0], minLevel: 4 },
  { formula: 'CO₂', name: 'Dióxido de Carbono', counts: [0, 1, 2, 0], minLevel: 4 },
  { formula: 'NH₃', name: 'Amônia Sintética', counts: [3, 0, 0, 1], minLevel: 4 },
  { formula: 'CH₄', name: 'Metano Base', counts: [4, 1, 0, 0], minLevel: 4 },
  { formula: 'NO₂', name: 'Dióxido Nitroso', counts: [0, 0, 2, 1], minLevel: 4 },
  { formula: 'C₂H₆', name: 'Etano Puro', counts: [6, 2, 0, 0], minLevel: 4 },
  { formula: 'CH₂O', name: 'Composto Bio-A', counts: [2, 1, 1, 0], minLevel: 5 },
  { formula: 'C₂H₂O', name: 'Catalisador X', counts: [2, 2, 1, 0], minLevel: 5 },
  { formula: 'CH₃NO', name: 'Formamida Lab', counts: [3, 1, 1, 1], minLevel: 5 },
];

interface ScienceSynthesisTask {
  reagents: number[];
  step: number;
  phase: 'reagents' | 'thermal';
  tempNeedle: number;
  tempDir: number;
}

function createScienceSynthesis(level: 1 | 2 | 3 | 4 | 5): ScienceSynthesisTask {
  const len = level >= 3 ? 4 : 3;
  return {
    reagents: Array.from({ length: len }, () => Math.floor(Math.random() * 3)),
    step: 0,
    phase: 'reagents',
    tempNeedle: -0.9,
    tempDir: 1,
  };
}

function createMoleculeChallenge(level: 1 | 2 | 3 | 4 | 5) {
  const pool = MOLECULE_TARGETS.filter((m) => m.minLevel <= level);
  const pick = pool[Math.floor(Math.random() * pool.length)] ?? MOLECULE_TARGETS[0];
  return {
    target: pick,
    current: [0, 0, 0, 0] as [number, number, number, number],
  };
}

// ---------------------------------------------------------------------------
// 5. ÁREA TECH (lab_tech_gig) - L1 Server Helpdesk -> L2-3 Debug -> L4-5 DDoS
// ---------------------------------------------------------------------------
const TECH_SERVER_ALERTS = ['🔥 Superaquecido', '🔌 Desconectado', '🐛 Travado'];

const TECH_CODE_SNIPPETS: Array<{
  title: string;
  keys: Array<'A' | 'S' | 'D' | 'F'>;
  display: string;
  minLevel: number;
}> = [
  { title: 'Corrigir Loop UI', keys: ['A', 'S', 'D', 'F', 'A'], display: 'if (pet.ready) sync()', minLevel: 2 },
  { title: 'Patch de Rede', keys: ['S', 'D', 'F', 'A', 'D'], display: 'await auth.verify()', minLevel: 2 },
  { title: 'Limpar Cache', keys: ['D', 'A', 'F', 'S', 'F'], display: 'cache.purge(stale)', minLevel: 2 },
  { title: 'Hotfix Produção', keys: ['F', 'D', 'S', 'A', 'F', 'S'], display: 'deploy.rollbackSafe()', minLevel: 3 },
  { title: 'Criptografia API', keys: ['A', 'F', 'S', 'D', 'A', 'F'], display: 'token.sign(sha256)', minLevel: 3 },
  { title: 'Cluster Failover', keys: ['D', 'F', 'A', 'S', 'D', 'A'], display: 'node.failover(primary)', minLevel: 3 },
];

interface TechPacket {
  label: string;
  targetIdx: 0 | 1 | 2 | 3; // 0=Auth, 1=API, 2=DB, 3=Firewall Block (DDoS)
  isAttack: boolean;
  progress: number;
}

function createTechPacket(level: 1 | 2 | 3 | 4 | 5 = 4): TechPacket {
  const roll = Math.random();
  const attackChance = level >= 5 ? 0.38 : 0.3;
  if (roll < attackChance) {
    return {
      label: '⚠️ Ataque DDoS!',
      targetIdx: 3,
      isAttack: true,
      progress: 0,
    };
  }
  const routes: Array<{ label: string; idx: 0 | 1 | 2 }> = [
    { label: '🔑 Login / Auth', idx: 0 },
    { label: '⚡ Req. / API', idx: 1 },
    { label: '🗄️ Query / DB', idx: 2 },
  ];
  const r = routes[Math.floor(Math.random() * routes.length)];
  return {
    label: r.label,
    targetIdx: r.idx,
    isAttack: false,
    progress: 0,
  };
}

function pickTechSnippet(level: 1 | 2 | 3 | 4 | 5, prevDisplay?: string) {
  const pool = TECH_CODE_SNIPPETS.filter(
    (s) => s.minLevel <= level && s.display !== prevDisplay
  );
  const list = pool.length > 0 ? pool : TECH_CODE_SNIPPETS;
  return list[Math.floor(Math.random() * list.length)];
}

function getGigMeta(
  gigId: AnyQuickGigId,
  petName: string,
  careerLevel: 1 | 2 | 3 | 4 | 5
) {
  if (gigId === 'ice_cream_shop') {
    return {
      title: '🍦 Bico na Sorveteria',
      subtitle: `Monte casquinhas na ordem do pedido com ${petName}!`,
      tutorialTitle: 'Bico na Sorveteria',
      tierLabel: 'Sorveteria do Parque',
      howToPlay:
        'Cada cliente pede uma casquinha com 3 sabores na ordem exibida no topo. Toque nos potes (ou aperte 1, 2, 3, 4) na sequência correta!',
      howToWin:
        'Sirva o máximo de pedidos em 15s para faturar 20–35 moedas, +12 XP Profissional, +10 XP Culinária e +4 Amizade!',
      unitLabel: 'Pedidos',
      emoji: '🍦',
      xpSummary: '+12 XP Prof. · +10 XP Culinária · +4 Amizade',
      Icon: IceCream,
    };
  }
  if (gigId === 'musica_gig') {
    const tierLabel =
      careerLevel === 1
        ? 'Nv.1 · Afinação de Cordas'
        : careerLevel <= 3
          ? `Nv.${careerLevel} · Sequência Rítmica`
          : `Nv.${careerLevel} · Regência VIP`;
    const howToPlay =
      careerLevel === 1
        ? 'O ponteiro do afinador oscila sobre a corda. Clique em "Afinar Corda" (ou aperte Espaço) exatamente quando entrar na faixa verde!'
        : careerLevel <= 3
          ? 'Notas musicais descem pelas 4 pistas (Dó, Ré, Mi, Sol). Toque nos botões ou aperte 1, 2, 3, 4 quando chegarem na linha dourada!'
          : 'Clientes exigentes pedem arranjos personalizados! Toque nos instrumentos (1, 2, 3, 4) na ordem exata antes da paciência acabar!';
    return {
      title: '🎸 Prática na Loja de Música',
      subtitle: `${tierLabel} · Evolui com seu cargo com ${petName}`,
      tutorialTitle: 'Loja de Música',
      tierLabel,
      howToPlay,
      howToWin: 'Acumule acertos em 18s para multiplicar moedas (escala salarial + ofensiva) e ganhar XP da Carreira Musical!',
      unitLabel: careerLevel === 1 ? 'Cordas' : careerLevel <= 3 ? 'Notas' : 'Arranjos',
      emoji: '🎸',
      xpSummary: '+10 XP Música · +2 Artístico',
      Icon: Music,
    };
  }
  if (gigId === 'mercado_gig') {
    const tierLabel =
      careerLevel === 1
        ? 'Nv.1 · Reposição de Prateleiras'
        : careerLevel <= 3
          ? `Nv.${careerLevel} · Caixa & Cesta`
          : `Nv.${careerLevel} · Troco Expresso VIP`;
    const howToPlay =
      careerLevel === 1
        ? 'Produtos chegam na esteira! Toque na prateleira certa (1: Hortifruti, 2: Laticínio, 3: Padaria, 4: Limpeza) para repor rápido.'
        : careerLevel <= 3
          ? 'Passe os itens da cesta do cliente na ordem da lista tocando nos produtos (ou teclas 1, 2, 3, 4)!'
          : 'Calcule o troco exato! Veja o total da compra e a nota entregue pelo cliente e clique no valor certo de troco (teclas 1–4).';
    return {
      title: '🛒 Expediente no Mercadinho',
      subtitle: `${tierLabel} · Evolui com seu cargo com ${petName}`,
      tutorialTitle: 'Mercadinho do Bairro',
      tierLabel,
      howToPlay,
      howToWin: 'Atenda o máximo em 18s para ganhar moedas escaladas pelo cargo + ofensiva e XP de Comércio!',
      unitLabel: careerLevel === 1 ? 'Itens' : careerLevel <= 3 ? 'Cestas' : 'Vendas',
      emoji: '🛒',
      xpSummary: '+10 XP Culinária · +2 Trabalhador',
      Icon: ShoppingCart,
    };
  }
  if (gigId === 'prefeitura_gig') {
    const tierLabel =
      careerLevel === 1
        ? 'Nv.1 · Protocolo & Carimbo'
        : careerLevel <= 3
          ? `Nv.${careerLevel} · Auditoria de Selos`
          : `Nv.${careerLevel} · Despacho de Crises`;
    const howToPlay =
      careerLevel === 1
        ? 'Carimbe e arquive cada documento municipal na pasta correspondente (1: Obras, 2: Parques, 3: Cultura, 4: Tributos).'
        : careerLevel <= 3
          ? 'Confira Assinatura, Data e Selo! Se faltar algo (✗), clique Devolver (2). Se tudo ✓ e Urgente (⚡), Prioridade (3). Senão, Aprovar (1)!'
          : 'Despache pedidos urgentes do bairro para a secretaria correta (1: Obras, 2: Verde, 3: Educação, 4: Finanças)!';
    return {
      title: '🏛️ Balcão da Prefeitura',
      subtitle: `${tierLabel} · Evolui com seu cargo com ${petName}`,
      tutorialTitle: 'Prefeitura Municipal',
      tierLabel,
      howToPlay,
      howToWin: 'Resolva processos em 18s para ganhar moedas escaladas por nível + ofensiva e XP Administrativo!',
      unitLabel: careerLevel <= 3 ? 'Processos' : 'Despachos',
      emoji: '🏛️',
      xpSummary: '+2 Trabalhador · +1 Carinhoso',
      Icon: Landmark,
    };
  }
  if (gigId === 'lab_ciencia_gig') {
    const tierLabel =
      careerLevel === 1
        ? 'Nv.1 · Pipetagem de Amostras'
        : careerLevel <= 3
          ? `Nv.${careerLevel} · Síntese & Temperatura`
          : `Nv.${careerLevel} · Fórmula Molecular`;
    const howToPlay =
      careerLevel === 1
        ? 'O microscópio indica a amostra alvo! Pipete o reagente da mesma cor (1: Azul, 2: Verde, 3: Âmbar, 4: Violeta).'
        : careerLevel <= 3
          ? 'Adicione os reagentes na ordem (1, 2, 3) e depois clique "Estabilizar" (Espaço ou 4) quando o medidor térmico passar pela zona verde-água!'
          : 'Monte a fórmula molecular exata clicando nas válvulas de átomos (1: H, 2: C, 3: O, 4: N) sem estourar a quantidade!';
    return {
      title: '🔬 Bancada de Ciência',
      subtitle: `${tierLabel} · Evolui com seu cargo com ${petName}`,
      tutorialTitle: 'Laboratório Científico',
      tierLabel,
      howToPlay,
      howToWin: 'Conclua experimentos em 18s para ganhar moedas escaladas por nível + ofensiva e XP Científico!',
      unitLabel: careerLevel === 1 ? 'Amostras' : careerLevel <= 3 ? 'Sínteses' : 'Fórmulas',
      emoji: '🔬',
      xpSummary: '+10 XP Lógica · +2 Curioso',
      Icon: FlaskConical,
    };
  }
  if (gigId === 'lab_tech_gig') {
    const tierLabel =
      careerLevel === 1
        ? 'Nv.1 · Suporte a Servidores'
        : careerLevel <= 3
          ? `Nv.${careerLevel} · Debug no Terminal`
          : `Nv.${careerLevel} · Defesa DDoS & Rede`;
    const howToPlay =
      careerLevel === 1
        ? 'Reinicie os servidores com alerta! Toque no rack com erro (ou aperte 1, 2, 3, 4) para restaurar o sistema.'
        : careerLevel <= 3
          ? 'Digite ou toque na sequência de teclas de hotfix (A, S, D, F) na ordem exata para enviar commits limpos!'
          : 'Roteie tráfego legítimo para Auth (1), API (2) ou DB (3) e clique "🛡️ Bloquear (4)" sempre que surgir um ataque DDoS!';
    return {
      title: '💻 Operação Tech & Código',
      subtitle: `${tierLabel} · Evolui com seu cargo com ${petName}`,
      tutorialTitle: 'Área Tech & Software',
      tierLabel,
      howToPlay,
      howToWin: 'Mantenha o sistema online em 18s para ganhar moedas escaladas por nível + ofensiva e XP Tech!',
      unitLabel: careerLevel === 1 ? 'Chamados' : careerLevel <= 3 ? 'Commits' : 'Pacotes',
      emoji: '💻',
      xpSummary: '+12 XP Lógica · +3 Nerd',
      Icon: Terminal,
    };
  }
  return {
    title: '💼 Bico da Carreira',
    subtitle: `Trabalhe com ${petName}!`,
    tutorialTitle: 'Bico da Carreira',
    tierLabel: `Nível ${careerLevel}`,
    howToPlay: 'Siga as instruções na tela.',
    howToWin: 'Complete tarefas antes do tempo acabar.',
    unitLabel: 'Pontos',
    emoji: '💼',
    xpSummary: '+XP Carreira',
    Icon: Briefcase,
  };
}

export const QuickGigMinigameModal: React.FC<QuickGigMinigameModalProps> = ({
  isOpen,
  gigId,
  petName,
  appearance,
  careerLevel,
  streakDays = 0,
  hourlyRemainingCoins,
  onClose,
  onComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const durationSec = getRoundDuration(gigId);
  const [phase, setPhase] = useState<'tutorial' | 'playing' | 'done'>('tutorial');
  const [timeLeft, setTimeLeft] = useState(durationSec);
  const [scoreCount, setScoreCount] = useState(0);
  const [capPromptOpen, setCapPromptOpen] = useState(false);
  const [capPromptDismissed, setCapPromptDismissed] = useState(false);
  const capPromptDismissedRef = useRef(false);
  const completedOnceRef = useRef(false);

  // React mirrors for interactive buttons below canvas
  const [iceOrder, setIceOrder] = useState<[0 | 1 | 2 | 3, 0 | 1 | 2 | 3, 0 | 1 | 2 | 3]>(() =>
    createIceCreamOrder()
  );
  const [iceStep, setIceStep] = useState(0);

  const [tunerStringIdx, setTunerStringIdx] = useState(0);
  const [musicVip, setMusicVip] = useState<MusicVipOrder>(() => createMusicVipOrder(careerLevel));

  const [mercadoItem, setMercadoItem] = useState<MercadoItem>(() => createMercadoShelfItem());
  const [mercadoBasket, setMercadoBasket] = useState<number[]>(() => createMercadoBasket(careerLevel));
  const [mercadoBasketStep, setMercadoBasketStep] = useState(0);
  const [mercadoChange, setMercadoChange] = useState<MercadoChangeOrder>(() =>
    createMercadoChangeOrder(careerLevel)
  );

  const [prefStampDoc, setPrefStampDoc] = useState(() => PREFEITURA_STAMP_DOCS[0]);
  const [prefAuditDoc, setPrefAuditDoc] = useState<PrefeituraAuditDoc>(() =>
    createPrefeituraAuditDoc(careerLevel)
  );
  const [prefCrisis, setPrefCrisis] = useState(() => PREFEITURA_CRISES[0]);

  const [sciSampleTarget, setSciSampleTarget] = useState(0);
  const [sciSynthesis, setSciSynthesis] = useState<ScienceSynthesisTask>(() =>
    createScienceSynthesis(careerLevel)
  );
  const [sciMolecule, setSciMolecule] = useState(() => createMoleculeChallenge(careerLevel));

  const [techAlertRack, setTechAlertRack] = useState(0);
  const [techSnippet, setTechSnippet] = useState(() => pickTechSnippet(careerLevel));
  const [techCodeStep, setTechCodeStep] = useState(0);
  const [techPacket, setTechPacket] = useState<TechPacket>(() => createTechPacket(careerLevel));

  const getTaskMaxTime = (id: AnyQuickGigId, lvl: 1 | 2 | 3 | 4 | 5): number => {
    if (id === 'mercado_gig') {
      if (lvl === 1) return 3.6;
      if (lvl <= 3) return 0;
      return lvl >= 5 ? 4.6 : 5.8;
    }
    if (id === 'prefeitura_gig') {
      if (lvl === 1) return 3.8;
      if (lvl <= 3) return lvl === 3 ? 4.2 : 5.2;
      return lvl >= 5 ? 3.4 : 4.4;
    }
    if (id === 'lab_ciencia_gig') {
      if (lvl === 1) return 3.6;
      if (lvl <= 3) return 0;
      return lvl >= 5 ? 5.0 : 6.2;
    }
    if (id === 'lab_tech_gig') {
      if (lvl === 1) return 3.5;
      if (lvl <= 3) return lvl === 3 ? 4.4 : 5.2;
      return 0;
    }
    return 0;
  };

  const stateRef = useRef({
    phase: 'tutorial' as 'tutorial' | 'playing' | 'done',
    paused: false,
    gigId,
    careerLevel,
    timeLeft: durationSec,
    scoreCount: 0,
    taskTimer: 0,
    taskMaxTime: 0,
    particles: [] as StampParticle[],

    // Ice cream
    iceOrder: createIceCreamOrder() as [0 | 1 | 2 | 3, 0 | 1 | 2 | 3, 0 | 1 | 2 | 3],
    iceStep: 0,
    iceConeShake: 0,

    // Music
    tunerNeedle: -0.85,
    tunerDir: 1,
    tunerStringIdx: 0,
    musicNotes: [] as FallingNote[],
    musicSpawnTimer: 0.2,
    musicNextNoteId: 1,
    musicVip: createMusicVipOrder(careerLevel),

    // Mercado
    mercadoItem: createMercadoShelfItem(),
    mercadoBasket: createMercadoBasket(careerLevel),
    mercadoBasketStep: 0,
    mercadoChange: createMercadoChangeOrder(careerLevel),

    // Prefeitura
    prefStampDoc: PREFEITURA_STAMP_DOCS[0],
    prefAuditDoc: createPrefeituraAuditDoc(careerLevel),
    prefCrisis: PREFEITURA_CRISES[0],

    // Ciencia
    sciSampleTarget: 0,
    sciSynthesis: createScienceSynthesis(careerLevel),
    sciMolecule: createMoleculeChallenge(careerLevel),

    // Tech
    techAlertRack: 0,
    techAlertKind: TECH_SERVER_ALERTS[0],
    techSnippet: pickTechSnippet(careerLevel),
    techCodeStep: 0,
    techPacket: createTechPacket(careerLevel),
  });

  const resetRoundState = useCallback(
    (nextPhase: 'tutorial' | 'playing') => {
      const dur = getRoundDuration(gigId);
      const initTaskMax = getTaskMaxTime(gigId, careerLevel);
      const initIce = createIceCreamOrder();
      const initVip = createMusicVipOrder(careerLevel);
      const initMercItem = createMercadoShelfItem();
      const initBasket = createMercadoBasket(careerLevel);
      const initChange = createMercadoChangeOrder(careerLevel);
      const initPrefStamp =
        PREFEITURA_STAMP_DOCS[Math.floor(Math.random() * PREFEITURA_STAMP_DOCS.length)];
      const initPrefAudit = createPrefeituraAuditDoc(careerLevel);
      const initPrefCrisis =
        PREFEITURA_CRISES[Math.floor(Math.random() * PREFEITURA_CRISES.length)];
      const initSciTarget = Math.floor(Math.random() * 4);
      const initSciSyn = createScienceSynthesis(careerLevel);
      const initMol = createMoleculeChallenge(careerLevel);
      const initRack = Math.floor(Math.random() * 4);
      const initSnip = pickTechSnippet(careerLevel);
      const initPacket = createTechPacket(careerLevel);

      capPromptDismissedRef.current = false;
      completedOnceRef.current = false;
      stateRef.current = {
        phase: nextPhase,
        paused: false,
        gigId,
        careerLevel,
        timeLeft: dur,
        scoreCount: 0,
        taskTimer: initTaskMax,
        taskMaxTime: initTaskMax,
        particles: [],
        iceOrder: initIce,
        iceStep: 0,
        iceConeShake: 0,
        tunerNeedle: -0.85,
        tunerDir: 1,
        tunerStringIdx: 0,
        musicNotes: [],
        musicSpawnTimer: 0.15,
        musicNextNoteId: 1,
        musicVip: initVip,
        mercadoItem: initMercItem,
        mercadoBasket: initBasket,
        mercadoBasketStep: 0,
        mercadoChange: initChange,
        prefStampDoc: initPrefStamp,
        prefAuditDoc: initPrefAudit,
        prefCrisis: initPrefCrisis,
        sciSampleTarget: initSciTarget,
        sciSynthesis: initSciSyn,
        sciMolecule: initMol,
        techAlertRack: initRack,
        techAlertKind: TECH_SERVER_ALERTS[Math.floor(Math.random() * TECH_SERVER_ALERTS.length)],
        techSnippet: initSnip,
        techCodeStep: 0,
        techPacket: initPacket,
      };

      setPhase(nextPhase);
      setTimeLeft(dur);
      setScoreCount(0);
      setCapPromptOpen(false);
      setCapPromptDismissed(false);

      setIceOrder(initIce);
      setIceStep(0);
      setTunerStringIdx(0);
      setMusicVip(initVip);
      setMercadoItem(initMercItem);
      setMercadoBasket(initBasket);
      setMercadoBasketStep(0);
      setMercadoChange(initChange);
      setPrefStampDoc(initPrefStamp);
      setPrefAuditDoc(initPrefAudit);
      setPrefCrisis(initPrefCrisis);
      setSciSampleTarget(initSciTarget);
      setSciSynthesis(initSciSyn);
      setSciMolecule(initMol);
      setTechAlertRack(initRack);
      setTechSnippet(initSnip);
      setTechCodeStep(0);
      setTechPacket(initPacket);
    },
    [careerLevel, gigId]
  );

  useEffect(() => {
    if (!isOpen) return;
    resetRoundState('tutorial');
  }, [isOpen, resetRoundState]);

  const startRound = useCallback(() => {
    soundFx.unlock();
    soundFx.playPlace();
    resetRoundState('playing');
  }, [resetRoundState]);

  const pushParticle = (text: string, color: string, x = CANVAS_W / 2, y = 96) => {
    stateRef.current.particles.push({
      x,
      y,
      vx: 0,
      vy: -32,
      text,
      color,
      life: 0.85,
    });
  };

  // --- Ice cream handler ---
  const handlePickIceFlavor = useCallback((flavorIdx: 0 | 1 | 2 | 3) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused || st.gigId !== 'ice_cream_shop') return;
    const expected = st.iceOrder[st.iceStep];
    const flavor = ICE_CREAM_FLAVORS[flavorIdx];
    if (flavorIdx === expected) {
      const nextStep = st.iceStep + 1;
      if (nextStep >= st.iceOrder.length) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playCoin();
        pushParticle('🍦 Pedido servido!', '#DB2777', CANVAS_W / 2, 78);
        const nextOrder = createIceCreamOrder();
        st.iceOrder = nextOrder;
        st.iceStep = 0;
        setIceOrder(nextOrder);
        setIceStep(0);
      } else {
        st.iceStep = nextStep;
        setIceStep(nextStep);
        soundFx.playPlace();
        pushParticle(`${flavor.emoji} ✓`, '#059669', 235, 122 - nextStep * 14);
      }
    } else {
      soundFx.playCookMiss();
      st.iceConeShake = 0.28;
      pushParticle(`Ops! Próximo: ${ICE_CREAM_FLAVORS[expected].emoji}`, '#DC2626', 235, 112);
    }
  }, []);

  // --- 1. Musica handlers ---
  const handleMusicTune = useCallback(() => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused || st.gigId !== 'musica_gig' || st.careerLevel !== 1) return;
    const inSweetSpot = Math.abs(st.tunerNeedle) <= 0.20;
    if (inSweetSpot) {
      const str = MUSIC_STRINGS[st.tunerStringIdx];
      soundFx.playSimonNote(str.freq, false);
      st.scoreCount += 1;
      const nextStr = (st.tunerStringIdx + 1) % MUSIC_STRINGS.length;
      if (nextStr === 0) {
        st.scoreCount += 1;
        soundFx.playCoin();
        pushParticle('🎸 Violão afinado! (+1 bônus)', '#059669', CANVAS_W / 2, 72);
      } else {
        pushParticle(`🎵 ${str.short} afinada!`, '#10B981', CANVAS_W / 2, 86);
      }
      setScoreCount(st.scoreCount);
      st.tunerStringIdx = nextStr;
      setTunerStringIdx(nextStr);
    } else {
      soundFx.playSimonNote(140, true);
      pushParticle(st.tunerNeedle < 0 ? 'Muito grave!' : 'Muito agudo!', '#DC2626', CANVAS_W / 2, 92);
    }
  }, []);

  const handleMusicLane = useCallback((laneIdx: 0 | 1 | 2 | 3) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused || st.gigId !== 'musica_gig') return;

    if (st.careerLevel >= 4) {
      const expected = st.musicVip.sequence[st.musicVip.step];
      if (laneIdx === expected) {
        soundFx.playInstrumentNote('keyboard', 6, laneIdx, true);
        const nextStep = st.musicVip.step + 1;
        if (nextStep >= st.musicVip.sequence.length) {
          st.scoreCount += 1;
          setScoreCount(st.scoreCount);
          soundFx.playCoin();
          pushParticle('🎶 Cliente VIP encantado!', '#7C3AED', CANVAS_W / 2, 74);
          const nextVip = createMusicVipOrder(st.careerLevel);
          st.musicVip = nextVip;
          setMusicVip(nextVip);
        } else {
          st.musicVip = { ...st.musicVip, step: nextStep };
          setMusicVip(st.musicVip);
        }
      } else {
        soundFx.playInstrumentNote('guitar', 1, laneIdx, false);
        const penalty = st.careerLevel >= 5 ? 1.5 : 1.3;
        st.musicVip = { ...st.musicVip, patience: Math.max(0.2, st.musicVip.patience - penalty) };
        setMusicVip(st.musicVip);
        pushParticle('Nota errada!', '#DC2626', CANVAS_W / 2, 92);
      }
      return;
    }

    if (st.careerLevel >= 2) {
      const hitY = 205;
      const hitWindow = st.careerLevel === 3 ? 26 : 28;
      let bestNote: FallingNote | null = null;
      let bestDist = Infinity;
      for (const n of st.musicNotes) {
        if (n.hit || n.lane !== laneIdx) continue;
        const d = Math.abs(n.y - hitY);
        if (d <= hitWindow && d < bestDist) {
          bestDist = d;
          bestNote = n;
        }
      }
      if (bestNote) {
        bestNote.hit = true;
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playInstrumentNote('guitar', st.careerLevel, laneIdx, true);
        pushParticle(`♪ ${MUSIC_LANES[laneIdx].name}!`, MUSIC_LANES[laneIdx].color, 95 + laneIdx * 90, 178);
      } else {
        soundFx.playInstrumentNote('guitar', 1, laneIdx, false);
        pushParticle('Fora do tempo', '#DC2626', 95 + laneIdx * 90, 185);
      }
    }
  }, []);

  // --- 2. Mercado handler ---
  const handleMercadoAction = useCallback((choiceIdx: 0 | 1 | 2 | 3) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused || st.gigId !== 'mercado_gig') return;

    if (st.careerLevel === 1) {
      if (choiceIdx === st.mercadoItem.categoryIdx) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playCoin();
        pushParticle('✓ Reposto!', '#15803D', CANVAS_W / 2, 86);
      } else {
        soundFx.playCookMiss();
        pushParticle('Prateleira errada!', '#DC2626', CANVAS_W / 2, 96);
      }
      const next = createMercadoShelfItem();
      st.mercadoItem = next;
      st.taskTimer = st.taskMaxTime;
      setMercadoItem(next);
      return;
    }

    if (st.careerLevel <= 3) {
      const expected = st.mercadoBasket[st.mercadoBasketStep];
      if (choiceIdx === expected) {
        const nextStep = st.mercadoBasketStep + 1;
        if (nextStep >= st.mercadoBasket.length) {
          st.scoreCount += 1;
          setScoreCount(st.scoreCount);
          soundFx.playCoin();
          pushParticle('🛒 Compra passada!', '#15803D', CANVAS_W / 2, 76);
          const nextBasket = createMercadoBasket(st.careerLevel);
          st.mercadoBasket = nextBasket;
          st.mercadoBasketStep = 0;
          setMercadoBasket(nextBasket);
          setMercadoBasketStep(0);
        } else {
          st.mercadoBasketStep = nextStep;
          setMercadoBasketStep(nextStep);
          soundFx.playPlace();
          pushParticle(`${MERCADO_CATEGORIES[choiceIdx].emoji} Bip!`, '#059669', CANVAS_W / 2, 112);
        }
      } else {
        soundFx.playCookMiss();
        st.mercadoBasketStep = 0;
        setMercadoBasketStep(0);
        pushParticle('Ordem errada! Cesta reiniciada', '#DC2626', CANVAS_W / 2, 110);
      }
      return;
    }

    // Level 4-5: Exact Change
    const pickedVal = st.mercadoChange.options[choiceIdx];
    if (pickedVal === st.mercadoChange.correctChange) {
      st.scoreCount += 1;
      setScoreCount(st.scoreCount);
      soundFx.playCoin();
      pushParticle(`🪙 Troco ${pickedVal}🪙 exato!`, '#15803D', CANVAS_W / 2, 82);
    } else {
      soundFx.playCookMiss();
      pushParticle('Troco errado! Próximo cliente', '#DC2626', CANVAS_W / 2, 95);
    }
    const nextCh = createMercadoChangeOrder(st.careerLevel);
    st.mercadoChange = nextCh;
    st.taskTimer = st.taskMaxTime;
    setMercadoChange(nextCh);
  }, []);

  // --- 3. Prefeitura handler ---
  const handlePrefeituraAction = useCallback((choiceIdx: 0 | 1 | 2 | 3) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused || st.gigId !== 'prefeitura_gig') return;

    if (st.careerLevel === 1) {
      if (choiceIdx === st.prefStampDoc.folderIdx) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playCoin();
        pushParticle('📌 Carimbado!', '#0284C7', CANVAS_W / 2, 84);
      } else {
        soundFx.playCookMiss();
        pushParticle('Pasta errada!', '#DC2626', CANVAS_W / 2, 96);
      }
      const next =
        PREFEITURA_STAMP_DOCS[Math.floor(Math.random() * PREFEITURA_STAMP_DOCS.length)];
      st.prefStampDoc = next;
      st.taskTimer = st.taskMaxTime;
      setPrefStampDoc(next);
      return;
    }

    if (st.careerLevel <= 3) {
      if (choiceIdx > 2) return;
      if (choiceIdx === st.prefAuditDoc.expectedAction) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playCoin();
        pushParticle('🏛️ Processo despachado!', '#0284C7', CANVAS_W / 2, 76);
      } else {
        soundFx.playCookMiss();
        const hint =
          st.prefAuditDoc.expectedAction === 1
            ? 'Faltava item! Era Devolver!'
            : st.prefAuditDoc.expectedAction === 2
              ? 'Era Urgente válido!'
              : 'Estava válido! Era Aprovar!';
        pushParticle(hint, '#DC2626', CANVAS_W / 2, 94);
      }
      const nextAudit = createPrefeituraAuditDoc(st.careerLevel);
      st.prefAuditDoc = nextAudit;
      st.taskTimer = st.taskMaxTime;
      setPrefAuditDoc(nextAudit);
      return;
    }

    // Level 4-5: Crisis Desk
    if (choiceIdx === st.prefCrisis.deptIdx) {
      st.scoreCount += 1;
      setScoreCount(st.scoreCount);
      soundFx.playCoin();
      pushParticle('🚨 Crise atendida!', '#0284C7', CANVAS_W / 2, 82);
    } else {
      soundFx.playCookMiss();
      pushParticle('Secretaria errada!', '#DC2626', CANVAS_W / 2, 96);
    }
    const nextC = PREFEITURA_CRISES[Math.floor(Math.random() * PREFEITURA_CRISES.length)];
    st.prefCrisis = nextC;
    st.taskTimer = st.taskMaxTime;
    setPrefCrisis(nextC);
  }, []);

  // --- 4. Ciencia handler ---
  const handleScienceAction = useCallback((choiceIdx: 0 | 1 | 2 | 3) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused || st.gigId !== 'lab_ciencia_gig') return;

    if (st.careerLevel === 1) {
      if (choiceIdx === st.sciSampleTarget) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playWater();
        pushParticle('🧪 Amostra pura!', '#0D9488', CANVAS_W / 2, 82);
      } else {
        soundFx.playCookMiss();
        pushParticle('Contaminou! Nova amostra', '#DC2626', CANVAS_W / 2, 96);
      }
      const nextT = Math.floor(Math.random() * 4);
      st.sciSampleTarget = nextT;
      st.taskTimer = st.taskMaxTime;
      setSciSampleTarget(nextT);
      return;
    }

    if (st.careerLevel <= 3) {
      const syn = st.sciSynthesis;
      if (syn.phase === 'reagents') {
        if (choiceIdx > 2) return;
        const expected = syn.reagents[syn.step];
        if (choiceIdx === expected) {
          soundFx.playPlace();
          const nextStep = syn.step + 1;
          if (nextStep >= syn.reagents.length) {
            st.sciSynthesis = { ...syn, step: nextStep, phase: 'thermal' };
            pushParticle('🌡️ Agora estabilize!', '#0D9488', CANVAS_W / 2, 86);
          } else {
            st.sciSynthesis = { ...syn, step: nextStep };
          }
          setSciSynthesis(st.sciSynthesis);
        } else {
          soundFx.playCookMiss();
          st.sciSynthesis = { ...syn, step: 0 };
          setSciSynthesis(st.sciSynthesis);
          pushParticle('Reagente errado! Ordem reiniciada', '#DC2626', CANVAS_W / 2, 96);
        }
      } else {
        // Thermal stabilization (choiceIdx 3 or Space)
        if (choiceIdx !== 3) return;
        const safeHalf = st.careerLevel === 3 ? 0.20 : 0.24;
        if (Math.abs(syn.tempNeedle) <= safeHalf) {
          st.scoreCount += 1;
          setScoreCount(st.scoreCount);
          soundFx.playCoin();
          pushParticle('⚗️ Síntese concluída!', '#059669', CANVAS_W / 2, 76);
          const nextSyn = createScienceSynthesis(st.careerLevel);
          st.sciSynthesis = nextSyn;
          setSciSynthesis(nextSyn);
        } else {
          soundFx.playCookMiss();
          pushParticle('Fora da zona segura!', '#DC2626', CANVAS_W / 2, 92);
        }
      }
      return;
    }

    // Level 4-5: Molecule Builder
    const mol = st.sciMolecule;
    const nextCount = mol.current[choiceIdx] + 1;
    if (nextCount > mol.target.counts[choiceIdx]) {
      soundFx.playCookMiss();
      st.sciMolecule = { ...mol, current: [0, 0, 0, 0] };
      setSciMolecule(st.sciMolecule);
      pushParticle('Excesso! Béquer reiniciado', '#DC2626', CANVAS_W / 2, 92);
      return;
    }
    const updatedCounts = [...mol.current] as [number, number, number, number];
    updatedCounts[choiceIdx] = nextCount;
    const done = updatedCounts.every((v, idx) => v === mol.target.counts[idx]);
    if (done) {
      st.scoreCount += 1;
      setScoreCount(st.scoreCount);
      soundFx.playCoin();
      pushParticle(`🧬 ${mol.target.formula} sintetizada!`, '#059669', CANVAS_W / 2, 76);
      const nextMol = createMoleculeChallenge(st.careerLevel);
      st.sciMolecule = nextMol;
      st.taskTimer = st.taskMaxTime;
      setSciMolecule(nextMol);
    } else {
      soundFx.playPlace();
      st.sciMolecule = { ...mol, current: updatedCounts };
      setSciMolecule(st.sciMolecule);
    }
  }, []);

  // --- 5. Tech handlers ---
  const handleTechRackOrPacket = useCallback((choiceIdx: 0 | 1 | 2 | 3) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused || st.gigId !== 'lab_tech_gig') return;

    if (st.careerLevel === 1) {
      if (choiceIdx === st.techAlertRack) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playCoin();
        pushParticle(`⚡ SRV-${choiceIdx + 1} OK!`, '#10B981', CANVAS_W / 2, 82);
      } else {
        soundFx.playCookMiss();
        pushParticle('Rack errado! Novo alerta', '#F87171', CANVAS_W / 2, 96);
      }
      const nextR = Math.floor(Math.random() * 4);
      st.techAlertRack = nextR;
      st.techAlertKind = TECH_SERVER_ALERTS[Math.floor(Math.random() * TECH_SERVER_ALERTS.length)];
      st.taskTimer = st.taskMaxTime;
      setTechAlertRack(nextR);
      return;
    }

    if (st.careerLevel >= 4) {
      if (choiceIdx === st.techPacket.targetIdx) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playCoin();
        pushParticle(
          st.techPacket.isAttack ? '🛡️ DDoS bloqueado!' : '⚡ Pacote roteado!',
          '#38BDF8',
          CANVAS_W / 2,
          76
        );
      } else {
        soundFx.playCookMiss();
        pushParticle(
          st.techPacket.isAttack ? 'DDoS passou!' : 'Rota errada!',
          '#F87171',
          CANVAS_W / 2,
          96
        );
      }
      const nextP = createTechPacket(st.careerLevel);
      st.techPacket = nextP;
      setTechPacket(nextP);
    }
  }, []);

  const handleTechCodeKey = useCallback((key: 'A' | 'S' | 'D' | 'F') => {
    const st = stateRef.current;
    if (
      st.phase !== 'playing' ||
      st.paused ||
      st.gigId !== 'lab_tech_gig' ||
      st.careerLevel < 2 ||
      st.careerLevel > 3
    ) {
      return;
    }
    const expected = st.techSnippet.keys[st.techCodeStep];
    if (key === expected) {
      const nextStep = st.techCodeStep + 1;
      if (nextStep >= st.techSnippet.keys.length) {
        st.scoreCount += 1;
        setScoreCount(st.scoreCount);
        soundFx.playCoin();
        pushParticle('💻 Commit aprovado!', '#10B981', CANVAS_W / 2, 76);
        const nextSnip = pickTechSnippet(st.careerLevel, st.techSnippet.display);
        st.techSnippet = nextSnip;
        st.techCodeStep = 0;
        st.taskTimer = st.taskMaxTime;
        setTechSnippet(nextSnip);
        setTechCodeStep(0);
      } else {
        st.techCodeStep = nextStep;
        setTechCodeStep(nextStep);
        soundFx.playPlace();
      }
    } else {
      soundFx.playCookMiss();
      st.techCodeStep = 0;
      setTechCodeStep(0);
      pushParticle(`Erro! Esperado: ${expected}`, '#F87171', CANVAS_W / 2, 108);
    }
  }, []);

  // Keyboard listener
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (st.phase !== 'playing' || st.paused) return;
      const keyNum = e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4' ? Number(e.key) - 1 : -1;

      if (st.gigId === 'ice_cream_shop') {
        if (keyNum >= 0 && keyNum <= 3) {
          e.preventDefault();
          handlePickIceFlavor(keyNum as 0 | 1 | 2 | 3);
        }
      } else if (st.gigId === 'musica_gig') {
        if (st.careerLevel === 1 && (e.code === 'Space' || e.key === 'Enter' || keyNum >= 0)) {
          e.preventDefault();
          handleMusicTune();
        } else if (st.careerLevel >= 2 && keyNum >= 0 && keyNum <= 3) {
          e.preventDefault();
          handleMusicLane(keyNum as 0 | 1 | 2 | 3);
        }
      } else if (st.gigId === 'mercado_gig') {
        if (keyNum >= 0 && keyNum <= 3) {
          e.preventDefault();
          handleMercadoAction(keyNum as 0 | 1 | 2 | 3);
        }
      } else if (st.gigId === 'prefeitura_gig') {
        if (keyNum >= 0 && keyNum <= 3) {
          e.preventDefault();
          handlePrefeituraAction(keyNum as 0 | 1 | 2 | 3);
        }
      } else if (st.gigId === 'lab_ciencia_gig') {
        if (st.careerLevel >= 2 && st.careerLevel <= 3 && st.sciSynthesis.phase === 'thermal' && e.code === 'Space') {
          e.preventDefault();
          handleScienceAction(3);
        } else if (keyNum >= 0 && keyNum <= 3) {
          e.preventDefault();
          handleScienceAction(keyNum as 0 | 1 | 2 | 3);
        }
      } else if (st.gigId === 'lab_tech_gig') {
        if (st.careerLevel >= 2 && st.careerLevel <= 3) {
          const up = e.key.toUpperCase();
          if (up === 'A' || up === 'S' || up === 'D' || up === 'F') {
            e.preventDefault();
            handleTechCodeKey(up);
          }
        } else if (keyNum >= 0 && keyNum <= 3) {
          e.preventDefault();
          handleTechRackOrPacket(keyNum as 0 | 1 | 2 | 3);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleMercadoAction,
    handleMusicLane,
    handleMusicTune,
    handlePickIceFlavor,
    handlePrefeituraAction,
    handleScienceAction,
    handleTechCodeKey,
    handleTechRackOrPacket,
    isOpen,
  ]);

  // Cap check
  useEffect(() => {
    if (!isOpen || phase !== 'playing' || capPromptDismissedRef.current || scoreCount <= 0) {
      return;
    }
    const roundCap = getQuickGigRoundMaxCoins(gigId, careerLevel, streakDays);
    const estCoins = computeQuickGigCoins(gigId, careerLevel, scoreCount, streakDays);
    const hitRoundCap = estCoins >= roundCap;
    const hitHourlyCap =
      typeof hourlyRemainingCoins === 'number' && estCoins >= Math.max(0, hourlyRemainingCoins);
    if (hitRoundCap || hitHourlyCap) {
      stateRef.current.paused = true;
      setCapPromptOpen(true);
    }
  }, [careerLevel, gigId, hourlyRemainingCoins, isOpen, phase, scoreCount, streakDays]);

  // Main animation loop
  useEffect(() => {
    if (!isOpen) return;
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;

      if (st.phase === 'playing' && !st.paused) {
        st.timeLeft = Math.max(0, st.timeLeft - dt);
        setTimeLeft(st.timeLeft);

        // Music Lv.1 tuner sweep
        if (st.gigId === 'musica_gig' && st.careerLevel === 1) {
          st.tunerNeedle += st.tunerDir * dt * 2.35;
          if (st.tunerNeedle >= 1) {
            st.tunerNeedle = 1;
            st.tunerDir = -1;
          } else if (st.tunerNeedle <= -1) {
            st.tunerNeedle = -1;
            st.tunerDir = 1;
          }
        }

        // Music Lv.2-3 falling rhythm notes
        if (st.gigId === 'musica_gig' && st.careerLevel >= 2 && st.careerLevel <= 3) {
          st.musicSpawnTimer -= dt;
          if (st.musicSpawnTimer <= 0) {
            const lane = Math.floor(Math.random() * 4) as 0 | 1 | 2 | 3;
            st.musicNotes.push({ id: st.musicNextNoteId++, lane, y: 24, hit: false });
            if (st.careerLevel === 3 && Math.random() < 0.32) {
              const lane2 = ((lane + 2) % 4) as 0 | 1 | 2 | 3;
              st.musicNotes.push({ id: st.musicNextNoteId++, lane: lane2, y: 24, hit: false });
            }
            st.musicSpawnTimer = st.careerLevel === 3 ? 0.54 : 0.66;
          }
          const speed = st.careerLevel === 3 ? 165 : 135;
          for (const n of st.musicNotes) {
            n.y += speed * dt;
            if (!n.hit && n.y > 234) {
              n.hit = true;
              pushParticle('Perdeu!', '#F87171', 95 + n.lane * 90, 212);
            }
          }
          st.musicNotes = st.musicNotes.filter((n) => !n.hit && n.y <= 236);
        }

        // Music Lv.4-5 VIP patience
        if (st.gigId === 'musica_gig' && st.careerLevel >= 4) {
          st.musicVip.patience -= dt;
          if (st.musicVip.patience <= 0) {
            soundFx.playCookMiss();
            pushParticle('Cliente impaciente!', '#DC2626', CANVAS_W / 2, 84);
            const nextVip = createMusicVipOrder(st.careerLevel);
            st.musicVip = nextVip;
            setMusicVip(nextVip);
          }
        }

        // Science Lv.2-3 thermal needle sweep
        if (
          st.gigId === 'lab_ciencia_gig' &&
          st.careerLevel >= 2 &&
          st.careerLevel <= 3 &&
          st.sciSynthesis.phase === 'thermal'
        ) {
          const speed = st.careerLevel === 3 ? 2.65 : 2.15;
          st.sciSynthesis.tempNeedle += st.sciSynthesis.tempDir * dt * speed;
          if (st.sciSynthesis.tempNeedle >= 1) {
            st.sciSynthesis.tempNeedle = 1;
            st.sciSynthesis.tempDir = -1;
          } else if (st.sciSynthesis.tempNeedle <= -1) {
            st.sciSynthesis.tempNeedle = -1;
            st.sciSynthesis.tempDir = 1;
          }
        }

        // Tech Lv.4-5 packet travel
        if (st.gigId === 'lab_tech_gig' && st.careerLevel >= 4) {
          const packetSpeed = st.careerLevel >= 5 ? 0.58 : 0.44;
          st.techPacket.progress += dt * packetSpeed;
          if (st.techPacket.progress >= 1) {
            soundFx.playCookMiss();
            pushParticle('Pacote expirou!', '#F87171', CANVAS_W / 2, 90);
            const nextP = createTechPacket(st.careerLevel);
            st.techPacket = nextP;
            setTechPacket(nextP);
          }
        }

        // Per-task countdown timers for timed tiers
        if (st.taskMaxTime > 0) {
          st.taskTimer -= dt;
          if (st.taskTimer <= 0) {
            st.taskTimer = st.taskMaxTime;
            soundFx.playCookMiss();
            if (st.gigId === 'mercado_gig') {
              if (st.careerLevel === 1) {
                pushParticle('Passou da esteira!', '#DC2626', CANVAS_W / 2, 86);
                const next = createMercadoShelfItem();
                st.mercadoItem = next;
                setMercadoItem(next);
              } else if (st.careerLevel >= 4) {
                pushParticle('Cliente desistiu!', '#DC2626', CANVAS_W / 2, 82);
                const nextCh = createMercadoChangeOrder(st.careerLevel);
                st.mercadoChange = nextCh;
                setMercadoChange(nextCh);
              }
            } else if (st.gigId === 'prefeitura_gig') {
              pushParticle('Prazo vencido!', '#DC2626', CANVAS_W / 2, 84);
              if (st.careerLevel === 1) {
                const next =
                  PREFEITURA_STAMP_DOCS[Math.floor(Math.random() * PREFEITURA_STAMP_DOCS.length)];
                st.prefStampDoc = next;
                setPrefStampDoc(next);
              } else if (st.careerLevel <= 3) {
                const nextAudit = createPrefeituraAuditDoc(st.careerLevel);
                st.prefAuditDoc = nextAudit;
                setPrefAuditDoc(nextAudit);
              } else {
                const nextC = PREFEITURA_CRISES[Math.floor(Math.random() * PREFEITURA_CRISES.length)];
                st.prefCrisis = nextC;
                setPrefCrisis(nextC);
              }
            } else if (st.gigId === 'lab_ciencia_gig') {
              if (st.careerLevel === 1) {
                pushParticle('Amostra evaporou!', '#DC2626', CANVAS_W / 2, 84);
                const nextT = Math.floor(Math.random() * 4);
                st.sciSampleTarget = nextT;
                setSciSampleTarget(nextT);
              } else if (st.careerLevel >= 4) {
                pushParticle('Reação instável!', '#DC2626', CANVAS_W / 2, 82);
                const nextMol = createMoleculeChallenge(st.careerLevel);
                st.sciMolecule = nextMol;
                setSciMolecule(nextMol);
              }
            } else if (st.gigId === 'lab_tech_gig') {
              if (st.careerLevel === 1) {
                pushParticle('Servidor caiu!', '#F87171', CANVAS_W / 2, 84);
                const nextR = Math.floor(Math.random() * 4);
                st.techAlertRack = nextR;
                st.techAlertKind =
                  TECH_SERVER_ALERTS[Math.floor(Math.random() * TECH_SERVER_ALERTS.length)];
                setTechAlertRack(nextR);
              } else if (st.careerLevel <= 3) {
                pushParticle('Build expirou!', '#F87171', CANVAS_W / 2, 84);
                const nextSnip = pickTechSnippet(st.careerLevel, st.techSnippet.display);
                st.techSnippet = nextSnip;
                st.techCodeStep = 0;
                setTechSnippet(nextSnip);
                setTechCodeStep(0);
              }
            }
          }
        }

        if (st.timeLeft <= 0) {
          st.phase = 'done';
          setPhase('done');
          soundFx.playCoin();
        }
      }

      if (st.iceConeShake > 0) st.iceConeShake = Math.max(0, st.iceConeShake - dt);
      st.particles = st.particles
        .map((pt) => ({
          ...pt,
          x: pt.x + pt.vx * dt,
          y: pt.y + pt.vy * dt,
          life: pt.life - dt,
        }))
        .filter((pt) => pt.life > 0);

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        if (canvas.width !== CANVAS_W * dpr || canvas.height !== CANVAS_H * dpr) {
          canvas.width = CANVAS_W * dpr;
          canvas.height = CANVAS_H * dpr;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          if (st.gigId === 'ice_cream_shop') {
            const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
            bg.addColorStop(0, '#FDF2F8');
            bg.addColorStop(0.62, '#FCE7F3');
            bg.addColorStop(0.62, '#F5EFE6');
            bg.addColorStop(1, '#E7D8C5');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
            for (let i = 0; i < 12; i++) {
              ctx.fillStyle = i % 2 === 0 ? '#F472B6' : '#FFFDF9';
              ctx.fillRect(i * (CANVAS_W / 12), 0, CANVAS_W / 12 + 1, 22);
            }
            ctx.fillStyle = '#FFFDF9';
            ctx.strokeStyle = '#F9A8D4';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(98, 30, CANVAS_W - 196, 44, 12);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#831843';
            ctx.font = 'bold 11px system-ui, sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText('PEDIDO:', 112, 52);
            st.iceOrder.forEach((flvIdx, idx) => {
              const flv = ICE_CREAM_FLAVORS[flvIdx];
              const cx = 196 + idx * 54;
              const cy = 52;
              const done = idx < st.iceStep;
              const active = idx === st.iceStep && st.phase === 'playing';
              ctx.fillStyle = done ? '#D1FAE5' : flv.color;
              ctx.strokeStyle = active ? '#2B2520' : done ? '#059669' : flv.border;
              ctx.lineWidth = active ? 3 : 1.8;
              ctx.beginPath();
              ctx.arc(cx, cy, 15, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = flvIdx === 1 && !done ? '#FFFFFF' : '#2B2520';
              ctx.font = 'bold 13px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(done ? '✓' : flv.emoji, cx, cy + 1);
            });
            const coneShakeX = st.iceConeShake > 0 ? Math.sin(now * 0.08) * 6 : 0;
            const coneX = CANVAS_W / 2 + coneShakeX;
            const coneY = 148;
            ctx.fillStyle = '#D97706';
            ctx.strokeStyle = '#92400E';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(coneX - 18, coneY - 12);
            ctx.lineTo(coneX + 18, coneY - 12);
            ctx.lineTo(coneX, coneY + 26);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            for (let sIdx = 0; sIdx < st.iceStep; sIdx++) {
              const flv = ICE_CREAM_FLAVORS[st.iceOrder[sIdx]];
              ctx.fillStyle = flv.color;
              ctx.strokeStyle = flv.border;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(coneX, coneY - 18 - sIdx * 17, 15, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            ctx.strokeStyle = '#D6C3A5';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 162);
            ctx.lineTo(CANVAS_W, 162);
            ctx.stroke();
            const nextFlvIdx = st.iceOrder[st.iceStep];
            for (const flv of ICE_CREAM_FLAVORS) {
              const isTarget = st.phase === 'playing' && flv.idx === nextFlvIdx;
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = isTarget ? '#2B2520' : flv.border;
              ctx.lineWidth = isTarget ? 3 : 2;
              ctx.beginPath();
              ctx.roundRect(flv.tubX - ICE_TUB_R, ICE_TUB_Y - ICE_TUB_R, ICE_TUB_R * 2, ICE_TUB_R * 2, 14);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = flv.color;
              ctx.beginPath();
              ctx.arc(flv.tubX, ICE_TUB_Y - 5, 16, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = flv.border;
              ctx.lineWidth = 1.5;
              ctx.stroke();
              ctx.fillStyle = '#2B2520';
              ctx.font = 'bold 10px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`${flv.keyNum}. ${flv.name}`, flv.tubX, ICE_TUB_Y + 18);
            }
          } else if (st.gigId === 'musica_gig') {
            const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
            bg.addColorStop(0, '#2E1065');
            bg.addColorStop(1, '#1E1B4B');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

            if (st.careerLevel === 1) {
              // String tuner
              const str = MUSIC_STRINGS[st.tunerStringIdx];
              ctx.fillStyle = '#F5F3FF';
              ctx.font = 'bold 14px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`🎸 Afinando: ${str.label}`, CANVAS_W / 2, 34);

              // Guitar neck + vibrating string
              ctx.fillStyle = '#78350F';
              ctx.beginPath();
              ctx.roundRect(96, 56, CANVAS_W - 192, 46, 12);
              ctx.fill();
              for (let s = 0; s < 4; s++) {
                const sy = 67 + s * 8;
                const active = s === st.tunerStringIdx;
                ctx.strokeStyle = active ? '#FDE047' : '#A8A29E';
                ctx.lineWidth = active ? 2.5 : 1.2;
                ctx.beginPath();
                ctx.moveTo(106, sy + (active ? Math.sin(now * 0.04) * 2 : 0));
                ctx.lineTo(CANVAS_W - 106, sy + (active ? Math.cos(now * 0.04) * 2 : 0));
                ctx.stroke();
              }

              // Tuner meter bar
              const barX = 76;
              const barY = 148;
              const barW = CANVAS_W - 152;
              ctx.fillStyle = '#0F172A';
              ctx.beginPath();
              ctx.roundRect(barX, barY, barW, 30, 10);
              ctx.fill();
              // Green sweet spot in center
              const sweetW = barW * 0.20;
              ctx.fillStyle = '#10B981';
              ctx.fillRect(CANVAS_W / 2 - sweetW / 2, barY + 3, sweetW, 24);
              // Needle
              const nx = CANVAS_W / 2 + st.tunerNeedle * (barW / 2 - 10);
              ctx.fillStyle = '#FDE047';
              ctx.beginPath();
              ctx.roundRect(nx - 4, barY - 6, 8, 42, 4);
              ctx.fill();

              ctx.fillStyle = '#DDD6FE';
              ctx.font = '12px system-ui, sans-serif';
              ctx.fillText('Aperte Espaço ou clique em Afinar na faixa verde!', CANVAS_W / 2, 212);
            } else if (st.careerLevel <= 3) {
              // Falling rhythm lanes
              for (let i = 0; i < 4; i++) {
                const lx = 95 + i * 90;
                ctx.strokeStyle = 'rgba(255,255,255,0.14)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(lx, 18);
                ctx.lineTo(lx, 218);
                ctx.stroke();

                ctx.fillStyle = MUSIC_LANES[i].color;
                ctx.globalAlpha = 0.25;
                ctx.beginPath();
                ctx.arc(lx, 205, 19, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                ctx.strokeStyle = MUSIC_LANES[i].color;
                ctx.lineWidth = 2.5;
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 11px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(MUSIC_LANES[i].key, lx, 205);
              }
              // Hit line
              ctx.strokeStyle = '#FDE047';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(58, 205);
              ctx.lineTo(CANVAS_W - 40, 205);
              ctx.stroke();

              for (const n of st.musicNotes) {
                const lx = 95 + n.lane * 90;
                ctx.fillStyle = MUSIC_LANES[n.lane].color;
                ctx.beginPath();
                ctx.arc(lx, n.y, 14, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 12px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('♪', lx, n.y + 1);
              }
            } else {
              // Level 4-5 VIP Customers
              const vip = st.musicVip;
              ctx.fillStyle = '#312E81';
              ctx.beginPath();
              ctx.roundRect(74, 24, CANVAS_W - 108, 178, 16);
              ctx.fill();
              ctx.strokeStyle = '#A78BFA';
              ctx.lineWidth = 2;
              ctx.stroke();

              ctx.fillStyle = '#FDE68A';
              ctx.font = 'bold 13px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`⭐ Cliente VIP · ${vip.genre}`, (74 + CANVAS_W - 34) / 2, 50);

              // Patience bar
              const pct = Math.max(0, Math.min(1, vip.patience / vip.maxPatience));
              ctx.fillStyle = '#1E1B4B';
              ctx.fillRect(108, 66, CANVAS_W - 176, 10);
              ctx.fillStyle = pct > 0.35 ? '#10B981' : '#EF4444';
              ctx.fillRect(108, 66, (CANVAS_W - 176) * pct, 10);

              const spacing = 64;
              const startX = (74 + CANVAS_W - 34) / 2 - ((vip.sequence.length - 1) * spacing) / 2;
              vip.sequence.forEach((pIdx, i) => {
                const part = MUSIC_VIP_PARTS[pIdx];
                const done = i < vip.step;
                const active = i === vip.step;
                const px = startX + i * spacing;
                ctx.fillStyle = done ? '#059669' : active ? '#F59E0B' : '#1E1B4B';
                ctx.strokeStyle = active ? '#FDE047' : '#818CF8';
                ctx.lineWidth = active ? 3 : 1.5;
                ctx.beginPath();
                ctx.roundRect(px - 23, 98, 46, 54, 12);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 19px system-ui, sans-serif';
                ctx.fillText(done ? '✓' : part.emoji, px, 120);
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.fillText(`${part.key}`, px, 141);
              });

              ctx.fillStyle = '#DDD6FE';
              ctx.font = '11px system-ui, sans-serif';
              ctx.fillText('Monte o arranjo na ordem pedida!', (74 + CANVAS_W - 34) / 2, 180);
            }
          } else if (st.gigId === 'mercado_gig') {
            const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
            bg.addColorStop(0, '#ECFDF5');
            bg.addColorStop(1, '#D1FAE5');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

            if (st.careerLevel === 1) {
              // Conveyor belt shelf sort
              ctx.fillStyle = '#334155';
              ctx.fillRect(88, 72, CANVAS_W - 120, 44);
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = '#16A34A';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.roundRect(148, 44, 180, 96, 16);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#14532D';
              ctx.font = 'bold 20px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(st.mercadoItem.display, 238, 86);
              ctx.fillStyle = '#4B5563';
              ctx.font = 'bold 11px system-ui, sans-serif';
              ctx.fillText('Envie para a prateleira correta (1–4)', 238, 120);

              MERCADO_CATEGORIES.forEach((cat, i) => {
                const bx = 94 + i * 86;
                ctx.fillStyle = cat.color;
                ctx.strokeStyle = cat.border;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(bx, 168, 76, 58, 12);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#1F2937';
                ctx.font = 'bold 18px system-ui, sans-serif';
                ctx.fillText(cat.emoji, bx + 38, 190);
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.fillText(`${cat.key}. ${cat.label}`, bx + 38, 212);
              });
            } else if (st.careerLevel <= 3) {
              // Basket scanner
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = '#15803D';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(84, 34, CANVAS_W - 116, 148, 16);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#14532D';
              ctx.font = 'bold 13px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('🧾 Lista da Cesta do Cliente (passe na ordem):', (84 + CANVAS_W - 32) / 2, 62);
              const spacing = 72;
              const startX =
                (84 + CANVAS_W - 32) / 2 - ((st.mercadoBasket.length - 1) * spacing) / 2;
              st.mercadoBasket.forEach((catIdx, i) => {
                const cat = MERCADO_CATEGORIES[catIdx];
                const done = i < st.mercadoBasketStep;
                const active = i === st.mercadoBasketStep;
                const bx = startX + i * spacing;
                ctx.fillStyle = done ? '#BBF7D0' : active ? '#FEF3C7' : '#F8FAFC';
                ctx.strokeStyle = active ? '#D97706' : done ? '#16A34A' : '#CBD5E1';
                ctx.lineWidth = active ? 3 : 1.5;
                ctx.beginPath();
                ctx.roundRect(bx - 26, 86, 52, 62, 12);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#1F2937';
                ctx.font = 'bold 22px system-ui, sans-serif';
                ctx.fillText(done ? '✓' : cat.emoji, bx, 110);
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.fillText(`${cat.key}. ${cat.label}`, bx, 134);
              });
            } else {
              // Level 4-5 Exact change
              const ch = st.mercadoChange;
              ctx.fillStyle = '#064E3B';
              ctx.beginPath();
              ctx.roundRect(92, 30, CANVAS_W - 124, 176, 16);
              ctx.fill();
              ctx.fillStyle = '#A7F3D0';
              ctx.font = 'bold 12px monospace';
              ctx.textAlign = 'center';
              ctx.fillText('CAIXA EXPRESSO · CALCULE O TROCO', (92 + CANVAS_W - 32) / 2, 58);

              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 22px monospace';
              ctx.fillText(`Total: ${ch.total}🪙   |   Pagou: ${ch.paid}🪙`, (92 + CANVAS_W - 32) / 2, 108);

              ctx.fillStyle = '#FDE68A';
              ctx.font = 'bold 15px system-ui, sans-serif';
              ctx.fillText('Quanto devolver de troco?', (92 + CANVAS_W - 32) / 2, 152);
            }
          } else if (st.gigId === 'prefeitura_gig') {
            const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
            bg.addColorStop(0, '#EFF6FF');
            bg.addColorStop(1, '#DBEAFE');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

            if (st.careerLevel === 1) {
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = '#0284C7';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.roundRect(102, 34, CANVAS_W - 140, 96, 14);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#0C4A6E';
              ctx.font = 'bold 12px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('📄 PROTOCOLO RECEBIDO', (102 + CANVAS_W - 38) / 2, 60);
              ctx.fillStyle = '#1E293B';
              ctx.font = 'bold 17px system-ui, sans-serif';
              ctx.fillText(st.prefStampDoc.title, (102 + CANVAS_W - 38) / 2, 92);

              PREFEITURA_FOLDERS.forEach((f, i) => {
                const bx = 94 + i * 86;
                ctx.fillStyle = f.color;
                ctx.strokeStyle = f.border;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(bx, 156, 76, 60, 12);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#1E293B';
                ctx.font = 'bold 18px system-ui, sans-serif';
                ctx.fillText(f.emoji, bx + 38, 178);
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.fillText(`${f.key}. ${f.label}`, bx + 38, 202);
              });
            } else if (st.careerLevel <= 3) {
              const doc = st.prefAuditDoc;
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = doc.isUrgent ? '#DC2626' : '#0284C7';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.roundRect(96, 28, CANVAS_W - 128, 178, 16);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#0F172A';
              ctx.font = 'bold 15px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(
                `${doc.isUrgent ? '⚡ URGENTE · ' : '📋 '}${doc.title}`,
                (96 + CANVAS_W - 32) / 2,
                56
              );

              const checks = [
                { label: 'Assinatura', ok: doc.hasSignature },
                { label: 'Data Válida', ok: doc.validDate },
                { label: 'Selo Oficial', ok: doc.hasSeal },
              ];
              checks.forEach((c, idx) => {
                const cy = 92 + idx * 32;
                ctx.fillStyle = c.ok ? '#ECFDF5' : '#FEF2F2';
                ctx.beginPath();
                ctx.roundRect(128, cy, CANVAS_W - 192, 24, 8);
                ctx.fill();
                ctx.fillStyle = c.ok ? '#065F46' : '#991B1B';
                ctx.font = 'bold 12px system-ui, sans-serif';
                ctx.fillText(`${c.ok ? '✓' : '✗'} ${c.label}`, (96 + CANVAS_W - 32) / 2, cy + 12);
              });
            } else {
              ctx.fillStyle = '#1E3A8A';
              ctx.beginPath();
              ctx.roundRect(94, 34, CANVAS_W - 126, 172, 16);
              ctx.fill();
              ctx.fillStyle = '#FDE047';
              ctx.font = 'bold 12px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('🚨 CHAMADO MUNICIPAL DO BAIRRO', (94 + CANVAS_W - 32) / 2, 64);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 16px system-ui, sans-serif';
              ctx.fillText(st.prefCrisis.text, (94 + CANVAS_W - 32) / 2, 116);
              ctx.fillStyle = '#BFDBFE';
              ctx.font = '12px system-ui, sans-serif';
              ctx.fillText('Despache para a secretaria certa (1–4)!', (94 + CANVAS_W - 32) / 2, 162);
            }
          } else if (st.gigId === 'lab_ciencia_gig') {
            const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
            bg.addColorStop(0, '#F0FDFA');
            bg.addColorStop(1, '#CCFBF1');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

            if (st.careerLevel === 1) {
              const target = SCIENCE_REAGENTS[st.sciSampleTarget];
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = target.border;
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.roundRect(128, 32, CANVAS_W - 180, 94, 16);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#134E4A';
              ctx.font = 'bold 12px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText('🔬 AMOSTRA ALVO DO MICROSCÓPIO', (128 + CANVAS_W - 52) / 2, 56);
              ctx.fillStyle = target.color;
              ctx.beginPath();
              ctx.arc((128 + CANVAS_W - 52) / 2 - 48, 92, 16, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#115E59';
              ctx.font = 'bold 18px system-ui, sans-serif';
              ctx.fillText(`${target.emoji} ${target.label}`, (128 + CANVAS_W - 52) / 2 + 20, 94);

              SCIENCE_REAGENTS.forEach((rg, i) => {
                const bx = 94 + i * 86;
                ctx.fillStyle = '#FFFFFF';
                ctx.strokeStyle = rg.border;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(bx, 154, 76, 58, 12);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = rg.color;
                ctx.beginPath();
                ctx.arc(bx + 38, 175, 13, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#1F2937';
                ctx.font = 'bold 10px system-ui, sans-serif';
                ctx.fillText(`${rg.key}. ${rg.label}`, bx + 38, 200);
              });
            } else if (st.careerLevel <= 3) {
              const syn = st.sciSynthesis;
              ctx.fillStyle = '#FFFFFF';
              ctx.strokeStyle = '#0D9488';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(92, 26, CANVAS_W - 124, 180, 16);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#134E4A';
              ctx.font = 'bold 13px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(
                syn.phase === 'reagents'
                  ? '1️⃣ Adicione os reagentes na ordem:'
                  : '2️⃣ Estabilize o Bico de Bunsen (Espaço / 4)!',
                (92 + CANVAS_W - 32) / 2,
                52
              );
              const spacing = 64;
              const startX = (92 + CANVAS_W - 32) / 2 - ((syn.reagents.length - 1) * spacing) / 2;
              syn.reagents.forEach((rIdx, i) => {
                const rg = SCIENCE_REAGENTS[rIdx];
                const done = i < syn.step;
                const active = syn.phase === 'reagents' && i === syn.step;
                const rx = startX + i * spacing;
                ctx.fillStyle = done ? '#CCFBF1' : rg.color;
                ctx.strokeStyle = active ? '#0F172A' : rg.border;
                ctx.lineWidth = active ? 3 : 1.5;
                ctx.beginPath();
                ctx.arc(rx, 96, 18, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#0F172A';
                ctx.font = 'bold 13px system-ui, sans-serif';
                ctx.fillText(done ? '✓' : rg.key, rx, 97);
              });

              // Thermal gauge
              const gx = 122;
              const gy = 148;
              const gw = CANVAS_W - 184;
              ctx.fillStyle = '#E2E8F0';
              ctx.beginPath();
              ctx.roundRect(gx, gy, gw, 24, 8);
              ctx.fill();
              const safeW = gw * (st.careerLevel === 3 ? 0.20 : 0.24);
              ctx.fillStyle = '#14B8A6';
              ctx.fillRect((92 + CANVAS_W - 32) / 2 - safeW / 2, gy + 2, safeW, 20);
              const nx = (92 + CANVAS_W - 32) / 2 + syn.tempNeedle * (gw / 2 - 8);
              ctx.fillStyle = '#0F172A';
              ctx.fillRect(nx - 3, gy - 4, 6, 32);
            } else {
              // Molecule builder
              const mol = st.sciMolecule;
              ctx.fillStyle = '#0F172A';
              ctx.beginPath();
              ctx.roundRect(92, 26, CANVAS_W - 124, 180, 16);
              ctx.fill();
              ctx.fillStyle = '#5EEAD4';
              ctx.font = 'bold 12px system-ui, sans-serif';
              ctx.textAlign = 'center';
              ctx.fillText(`🧬 SINTETIZAR: ${mol.target.name}`, (92 + CANVAS_W - 32) / 2, 52);
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 26px monospace';
              ctx.fillText(mol.target.formula, (92 + CANVAS_W - 32) / 2, 88);

              ATOM_DEFS.forEach((a, idx) => {
                const ax = 128 + idx * 72;
                const cur = mol.current[idx];
                const req = mol.target.counts[idx];
                const matched = cur === req;
                ctx.fillStyle = matched ? '#065F46' : '#1E293B';
                ctx.strokeStyle = req > 0 ? a.color : '#334155';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(ax - 26, 120, 52, 64, 10);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 16px monospace';
                ctx.fillText(a.symbol, ax, 142);
                ctx.font = 'bold 12px monospace';
                ctx.fillStyle = matched ? '#6EE7B7' : '#CBD5E1';
                ctx.fillText(`${cur}/${req}`, ax, 168);
              });
            }
          } else {
            // lab_tech_gig
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

            if (st.careerLevel === 1) {
              ctx.fillStyle = '#38BDF8';
              ctx.font = 'bold 13px monospace';
              ctx.textAlign = 'center';
              ctx.fillText('🖥️ RACK DE SERVIDORES · CORRIJA O ALERTA (1–4)', CANVAS_W / 2, 30);

              for (let i = 0; i < 4; i++) {
                const rx = 92 + i * 88;
                const isAlert = i === st.techAlertRack;
                ctx.fillStyle = isAlert ? '#7F1D1D' : '#1E293B';
                ctx.strokeStyle = isAlert ? '#F87171' : '#10B981';
                ctx.lineWidth = isAlert ? 3 : 1.5;
                ctx.beginPath();
                ctx.roundRect(rx, 66, 74, 122, 10);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 12px monospace';
                ctx.fillText(`SRV-${i + 1}`, rx + 37, 94);
                ctx.font = 'bold 20px system-ui, sans-serif';
                ctx.fillText(isAlert ? '⚠️' : '✅', rx + 37, 132);
                ctx.font = 'bold 10px monospace';
                ctx.fillStyle = isAlert ? '#FCA5A5' : '#6EE7B7';
                ctx.fillText(isAlert ? 'ALERTA' : 'ONLINE', rx + 37, 166);
              }
            } else if (st.careerLevel <= 3) {
              ctx.fillStyle = '#1E293B';
              ctx.fillRect(16, 14, CANVAS_W - 32, 34);
              ctx.fillStyle = '#38BDF8';
              ctx.font = 'bold 13px monospace';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'middle';
              ctx.fillText(`> ${st.techSnippet.title}`, 28, 31);

              ctx.fillStyle = '#E2E8F0';
              ctx.font = 'bold 17px monospace';
              ctx.textAlign = 'center';
              ctx.fillText(st.techSnippet.display, CANVAS_W / 2, 86);

              const spacing = 58;
              const startX = CANVAS_W / 2 - ((st.techSnippet.keys.length - 1) * spacing) / 2;
              st.techSnippet.keys.forEach((k, idx) => {
                const boxX = startX + idx * spacing;
                const boxY = 148;
                const done = idx < st.techCodeStep;
                const active = idx === st.techCodeStep;
                ctx.fillStyle = done ? '#059669' : active ? '#F59E0B' : '#334155';
                ctx.strokeStyle = active ? '#FDE68A' : '#475569';
                ctx.lineWidth = active ? 3 : 1.5;
                ctx.beginPath();
                ctx.roundRect(boxX - 22, boxY - 22, 44, 44, 10);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = 'bold 18px monospace';
                ctx.fillText(done ? '✓' : k, boxX, boxY + 1);
              });
            } else {
              // Level 4-5 DDoS & Architecture Routing
              const pk = st.techPacket;
              ctx.fillStyle = '#818CF8';
              ctx.font = 'bold 12px monospace';
              ctx.textAlign = 'center';
              ctx.fillText('🛡️ ARQUITETURA & FIREWALL · ROTEIE OU BLOQUEIE (1–4)', CANVAS_W / 2, 28);

              // Progress bar / packet approaching
              ctx.fillStyle = '#1E293B';
              ctx.beginPath();
              ctx.roundRect(96, 56, CANVAS_W - 128, 128, 14);
              ctx.fill();

              const px = 128 + pk.progress * (CANVAS_W - 210);
              ctx.fillStyle = pk.isAttack ? '#DC2626' : '#059669';
              ctx.strokeStyle = pk.isAttack ? '#FCA5A5' : '#6EE7B7';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.roundRect(px - 44, 86, 136, 44, 12);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 12px monospace';
              ctx.fillText(pk.label, px + 24, 108);

              // Timer decay line
              ctx.fillStyle = '#334155';
              ctx.fillRect(118, 156, CANVAS_W - 172, 8);
              ctx.fillStyle = pk.isAttack ? '#EF4444' : '#38BDF8';
              ctx.fillRect(118, 156, (CANVAS_W - 172) * Math.max(0, 1 - pk.progress), 8);
            }
          }

          // Task countdown bar on top edge for timed minigame tiers
          if (st.taskMaxTime > 0 && st.phase === 'playing') {
            const pct = Math.max(0, Math.min(1, st.taskTimer / st.taskMaxTime));
            ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
            ctx.fillRect(16, 8, CANVAS_W - 32, 5);
            ctx.fillStyle = pct > 0.35 ? '#F59E0B' : '#EF4444';
            ctx.fillRect(16, 8, (CANVAS_W - 32) * pct, 5);
          }

          // Pet helper corner
          ctx.save();
          drawPetCharacter({
            ctx,
            x: 42,
            y: 224,
            appearance,
            timeSec: now / 1000,
            scale: 0.7,
            isHappyEyes: st.phase === 'done',
            isLookingAtScreen: true,
          });
          ctx.restore();

          // Particles
          for (const pt of st.particles) {
            ctx.save();
            ctx.globalAlpha = Math.min(1, pt.life * 1.6);
            ctx.fillStyle = pt.color;
            ctx.font = 'bold 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(pt.text, pt.x, pt.y);
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, [appearance, isOpen]);

  const { guard } = useMenuOpenGuard(
    isOpen,
    750,
    phase === 'done' ? `${gigId}:done` : gigId
  );
  const { guard: guardCapChoice } = useMenuOpenGuard(
    isOpen && capPromptOpen,
    750,
    `${gigId}:cap:${scoreCount}`
  );

  const finalizeRound = useCallback(() => {
    if (completedOnceRef.current) return;
    completedOnceRef.current = true;
    const st = stateRef.current;
    const est = computeQuickGigCoins(st.gigId, st.careerLevel, st.scoreCount, streakDays);
    const coinsEarned =
      typeof hourlyRemainingCoins === 'number'
        ? Math.min(est, Math.max(0, hourlyRemainingCoins))
        : est;
    const xpEarned = computeQuickGigXp(st.gigId, st.careerLevel, st.scoreCount, streakDays);
    onComplete({
      gigId: st.gigId,
      scoreCount: st.scoreCount,
      coinsEarned,
      xpEarned,
    });
  }, [hourlyRemainingCoins, onComplete, streakDays]);

  const handleRequestClose = useCallback(() => {
    if (stateRef.current.phase === 'done') {
      finalizeRound();
    } else {
      onClose();
    }
  }, [finalizeRound, onClose]);

  if (!isOpen) return null;

  const meta = getGigMeta(gigId, petName, careerLevel);
  const HeaderIcon = meta.Icon;
  const roundMaxCoins = getQuickGigRoundMaxCoins(gigId, careerLevel, streakDays);
  const estimatedCoins = computeQuickGigCoins(gigId, careerLevel, scoreCount, streakDays);
  const finalCoins =
    typeof hourlyRemainingCoins === 'number'
      ? Math.min(estimatedCoins, Math.max(0, hourlyRemainingCoins))
      : estimatedCoins;
  const finalXp = computeQuickGigXp(gigId, careerLevel, scoreCount, streakDays);
  const cappedByHourlyLimit = finalCoins < estimatedCoins;
  const hitAnyCoinCap =
    scoreCount > 0 &&
    (estimatedCoins >= roundMaxCoins ||
      (typeof hourlyRemainingCoins === 'number' &&
        estimatedCoins >= Math.max(0, hourlyRemainingCoins)));

  const payPct = Math.round(getTrackPayMultiplier(careerLevel) * 100);
  const xpLevelPct = Math.round(getMinigameLevelXpMultiplier(careerLevel) * 100);
  const streakPct = getCareerStreakBonusPct(streakDays);

  const handleFinishEarlyNow = () => {
    stateRef.current.paused = false;
    stateRef.current.phase = 'done';
    setCapPromptOpen(false);
    setPhase('done');
    soundFx.playCoin();
  };

  const handleContinueUntilEnd = () => {
    capPromptDismissedRef.current = true;
    setCapPromptDismissed(true);
    setCapPromptOpen(false);
    stateRef.current.paused = false;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = stateRef.current;
    if (st.phase !== 'playing' || st.paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

    if (st.gigId === 'ice_cream_shop') {
      for (const flv of ICE_CREAM_FLAVORS) {
        if (
          Math.abs(x - flv.tubX) <= ICE_TUB_R + 6 &&
          Math.abs(y - ICE_TUB_Y) <= ICE_TUB_R + 6
        ) {
          handlePickIceFlavor(flv.idx);
          break;
        }
      }
    } else if (st.gigId === 'musica_gig') {
      if (st.careerLevel === 1) {
        handleMusicTune();
      } else if (st.careerLevel <= 3) {
        for (let i = 0; i < 4; i++) {
          const lx = 95 + i * 90;
          if (Math.abs(x - lx) <= 38) {
            handleMusicLane(i as 0 | 1 | 2 | 3);
            break;
          }
        }
      }
    } else if (st.gigId === 'mercado_gig' && st.careerLevel === 1 && y >= 150) {
      for (let i = 0; i < 4; i++) {
        const bx = 94 + i * 86;
        if (x >= bx && x <= bx + 76) {
          handleMercadoAction(i as 0 | 1 | 2 | 3);
          break;
        }
      }
    } else if (st.gigId === 'prefeitura_gig' && st.careerLevel === 1 && y >= 140) {
      for (let i = 0; i < 4; i++) {
        const bx = 94 + i * 86;
        if (x >= bx && x <= bx + 76) {
          handlePrefeituraAction(i as 0 | 1 | 2 | 3);
          break;
        }
      }
    } else if (st.gigId === 'lab_ciencia_gig' && st.careerLevel === 1 && y >= 140) {
      for (let i = 0; i < 4; i++) {
        const bx = 94 + i * 86;
        if (x >= bx && x <= bx + 76) {
          handleScienceAction(i as 0 | 1 | 2 | 3);
          break;
        }
      }
    } else if (st.gigId === 'lab_tech_gig' && st.careerLevel === 1 && y >= 56 && y <= 194) {
      for (let i = 0; i < 4; i++) {
        const rx = 92 + i * 88;
        if (x >= rx && x <= rx + 74) {
          handleTechRackOrPacket(i as 0 | 1 | 2 | 3);
          break;
        }
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
      onClick={(e) => {
        if (e.target === e.currentTarget && phase !== 'playing') guard(handleRequestClose)();
      }}
    >
      <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <HeaderIcon className="w-5 h-5 text-amber-700 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                {meta.title}
              </h2>
              <p className="text-xs text-[#6C6054] truncate">{meta.subtitle}</p>
            </div>
          </div>
          {phase !== 'playing' && (
            <button
              type="button"
              onClick={guard(handleRequestClose)}
              aria-label="Fechar minigame"
              className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-3 flex-1 min-h-0 overflow-y-auto">
          {gigId !== 'ice_cream_shop' && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C5044] px-1 tabular-nums">
              <span className="font-semibold text-[#2B2520]">{meta.tierLabel}</span>
              <span>
                Moedas {payPct}% · XP {xpLevelPct}%
                {streakPct > 0 ? ` · 🔥 +${streakPct}% Ofensiva` : ''}
              </span>
            </div>
          )}

          {phase === 'tutorial' ? (
            <MinigameTutorialCard
              emoji={meta.emoji}
              title={meta.tutorialTitle}
              howToPlay={meta.howToPlay}
              howToWin={meta.howToWin}
              onStart={startRound}
            />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="bg-white border border-[#E5DDD0] rounded-xl px-3 py-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 text-[#6C6054]">
                    <Timer className="w-3.5 h-3.5 text-amber-700" />
                    Tempo
                  </span>
                  <span className="font-bold text-[#2B2520] tabular-nums">
                    {timeLeft.toFixed(1)}s
                  </span>
                </div>
                <div className="bg-white border border-[#E5DDD0] rounded-xl px-3 py-2 flex items-center justify-between">
                  <span className="text-[#6C6054]">{meta.unitLabel}</span>
                  <span className="font-bold text-emerald-700 tabular-nums">{scoreCount}</span>
                </div>
                <div className="bg-white border border-[#E5DDD0] rounded-xl px-3 py-2 flex items-center justify-between">
                  <span className="text-[#6C6054]">Prêmio</span>
                  <span className="font-bold text-amber-700 tabular-nums">
                    +{finalCoins}🪙
                  </span>
                </div>
              </div>

              <div className="h-2 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-600 transition-all duration-75"
                  style={{
                    width: `${Math.max(0, Math.min(100, (timeLeft / durationSec) * 100))}%`,
                  }}
                />
              </div>

              <div className="relative">
                <canvas
                  ref={canvasRef}
                  onPointerDown={handleCanvasPointerDown}
                  className="w-full h-auto rounded-2xl border border-[#DFD5C5] touch-none cursor-pointer block"
                />
                {phase === 'playing' && capPromptOpen && (
                  <div className="absolute inset-0 z-10 rounded-2xl bg-[#1B1612]/78 backdrop-blur-xs flex items-center justify-center p-3">
                    <div className="w-full max-w-sm bg-[#FAF7F2] border-2 border-amber-400 rounded-2xl p-4 space-y-3 shadow-2xl text-center">
                      <div className="space-y-1">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                          🪙 Teto de Moedas Atingido
                        </p>
                        <p className="font-display font-bold text-sm text-[#2B2520]">
                          {cappedByHourlyLimit
                            ? `Você atingiu o teto de 180🪙/h (+${finalCoins}🪙 nesta rodada)`
                            : `Você atingiu o máximo de +${finalCoins}🪙 neste bico!`}
                        </p>
                        <p className="text-xs text-[#6C6054]">
                          Quer encerrar o trabalho na hora ou continuar jogando até o fim do tempo (para somar acertos/XP)?
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={guardCapChoice(handleFinishEarlyNow)}
                          className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors cursor-pointer"
                        >
                          ✅ Encerrar Agora
                        </button>
                        <button
                          type="button"
                          onClick={guardCapChoice(handleContinueUntilEnd)}
                          className="px-3 py-2 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E2D8C8] transition-colors cursor-pointer"
                        >
                          ⏱️ Continuar até o Fim
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* INTERACTIVE CONTROLS PER MINIGAME & CAREER LEVEL */}
              {phase === 'playing' && gigId === 'ice_cream_shop' && (
                <div className="grid grid-cols-4 gap-2">
                  {ICE_CREAM_FLAVORS.map((flv) => {
                    const isTarget = iceOrder[iceStep] === flv.idx;
                    return (
                      <button
                        key={flv.idx}
                        type="button"
                        onClick={() => handlePickIceFlavor(flv.idx)}
                        className={`py-2.5 px-1.5 rounded-xl font-bold text-[11px] border transition-all cursor-pointer active:scale-95 min-h-[42px] ${
                          isTarget
                            ? 'bg-pink-600 text-white border-pink-700 shadow-sm'
                            : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-pink-50'
                        }`}
                      >
                        {flv.emoji} {flv.keyNum}. {flv.name}
                      </button>
                    );
                  })}
                </div>
              )}

              {phase === 'playing' && gigId === 'musica_gig' && careerLevel === 1 && (
                <button
                  type="button"
                  onClick={handleMusicTune}
                  className="w-full py-3 px-4 rounded-xl bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs sm:text-sm cursor-pointer active:scale-95 transition-all min-h-[44px]"
                >
                  🎸 Afinar {MUSIC_STRINGS[tunerStringIdx].short} (Espaço ou Clique)
                </button>
              )}

              {phase === 'playing' && gigId === 'musica_gig' && careerLevel >= 2 && careerLevel <= 3 && (
                <div className="grid grid-cols-4 gap-2">
                  {MUSIC_LANES.map((lane) => (
                    <button
                      key={lane.idx}
                      type="button"
                      onClick={() => handleMusicLane(lane.idx as 0 | 1 | 2 | 3)}
                      className="py-2.5 px-2 rounded-xl bg-indigo-950 text-white border border-indigo-500 font-bold text-xs hover:bg-indigo-900 active:scale-95 cursor-pointer min-h-[44px]"
                    >
                      {lane.key}. {lane.name}
                    </button>
                  ))}
                </div>
              )}

              {phase === 'playing' && gigId === 'musica_gig' && careerLevel >= 4 && (
                <div className="grid grid-cols-4 gap-2">
                  {MUSIC_VIP_PARTS.map((part) => (
                    <button
                      key={part.idx}
                      type="button"
                      onClick={() => handleMusicLane(part.idx as 0 | 1 | 2 | 3)}
                      className="py-2.5 px-1.5 rounded-xl font-bold text-[11px] border transition-all cursor-pointer active:scale-95 min-h-[44px] bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-purple-50"
                    >
                      {part.emoji} {part.key}. {part.label}
                    </button>
                  ))}
                </div>
              )}

              {phase === 'playing' && gigId === 'mercado_gig' && careerLevel <= 3 && (
                <div className="grid grid-cols-4 gap-2">
                  {MERCADO_CATEGORIES.map((cat) => (
                    <button
                      key={cat.idx}
                      type="button"
                      onClick={() => handleMercadoAction(cat.idx as 0 | 1 | 2 | 3)}
                      className="py-2.5 px-1.5 rounded-xl font-bold text-[11px] border transition-all cursor-pointer active:scale-95 min-h-[44px] bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-emerald-50"
                    >
                      {cat.emoji} {cat.key}. {cat.label}
                    </button>
                  ))}
                </div>
              )}

              {phase === 'playing' && gigId === 'mercado_gig' && careerLevel >= 4 && (
                <div className="grid grid-cols-4 gap-2">
                  {mercadoChange.options.map((opt, idx) => (
                    <button
                      key={`${opt}-${idx}`}
                      type="button"
                      onClick={() => handleMercadoAction(idx as 0 | 1 | 2 | 3)}
                      className="py-2.5 px-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs tabular-nums active:scale-95 cursor-pointer min-h-[44px]"
                    >
                      {idx + 1}. +{opt}🪙
                    </button>
                  ))}
                </div>
              )}

              {phase === 'playing' &&
                gigId === 'prefeitura_gig' &&
                (careerLevel === 1 || careerLevel >= 4) && (
                  <div className="grid grid-cols-4 gap-2">
                    {PREFEITURA_FOLDERS.map((f) => (
                      <button
                        key={f.idx}
                        type="button"
                        onClick={() => handlePrefeituraAction(f.idx as 0 | 1 | 2 | 3)}
                        className="py-2.5 px-1.5 rounded-xl bg-white hover:bg-sky-50 text-[#2B2520] border border-[#DFD5C5] font-bold text-[11px] active:scale-95 cursor-pointer min-h-[44px]"
                      >
                        {f.emoji} {f.key}. {f.label}
                      </button>
                    ))}
                  </div>
                )}

              {phase === 'playing' &&
                gigId === 'prefeitura_gig' &&
                careerLevel >= 2 &&
                careerLevel <= 3 && (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handlePrefeituraAction(0)}
                      className="py-2.5 px-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs active:scale-95 cursor-pointer min-h-[44px]"
                    >
                      1. ✅ Aprovar
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrefeituraAction(1)}
                      className="py-2.5 px-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white font-bold text-xs active:scale-95 cursor-pointer min-h-[44px]"
                    >
                      2. ↩️ Devolver
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrefeituraAction(2)}
                      className="py-2.5 px-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs active:scale-95 cursor-pointer min-h-[44px]"
                    >
                      3. ⚡ Prioridade
                    </button>
                  </div>
                )}

              {phase === 'playing' && gigId === 'lab_ciencia_gig' && careerLevel === 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {SCIENCE_REAGENTS.map((rg) => (
                    <button
                      key={rg.idx}
                      type="button"
                      onClick={() => handleScienceAction(rg.idx as 0 | 1 | 2 | 3)}
                      className="py-2.5 px-1.5 rounded-xl font-bold text-[11px] border active:scale-95 cursor-pointer min-h-[44px] bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-teal-50"
                    >
                      {rg.emoji} {rg.key}. {rg.label}
                    </button>
                  ))}
                </div>
              )}

              {phase === 'playing' &&
                gigId === 'lab_ciencia_gig' &&
                careerLevel >= 2 &&
                careerLevel <= 3 && (
                  <div className="grid grid-cols-4 gap-2">
                    {SCIENCE_REAGENTS.slice(0, 3).map((rg) => (
                      <button
                        key={rg.idx}
                        type="button"
                        disabled={sciSynthesis.phase !== 'reagents'}
                        onClick={() => handleScienceAction(rg.idx as 0 | 1 | 2 | 3)}
                        className={`py-2.5 px-1.5 rounded-xl font-bold text-[11px] border active:scale-95 min-h-[44px] ${
                          sciSynthesis.phase === 'reagents'
                            ? 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-teal-50 cursor-pointer'
                            : 'bg-[#EFE8DC] text-[#8A7D70] border-[#E5DDD0] cursor-not-allowed'
                        }`}
                      >
                        {rg.emoji} {rg.key}. {rg.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={sciSynthesis.phase !== 'thermal'}
                      onClick={() => handleScienceAction(3)}
                      className={`py-2.5 px-1.5 rounded-xl font-bold text-[11px] border active:scale-95 min-h-[44px] ${
                        sciSynthesis.phase === 'thermal'
                          ? 'bg-teal-700 text-white border-teal-900 hover:bg-teal-800 cursor-pointer'
                          : 'bg-[#EFE8DC] text-[#8A7D70] border-[#E5DDD0] cursor-not-allowed'
                      }`}
                    >
                      🌡️ 4. Estabilizar
                    </button>
                  </div>
                )}

              {phase === 'playing' && gigId === 'lab_ciencia_gig' && careerLevel >= 4 && (
                <div className="grid grid-cols-4 gap-2">
                  {ATOM_DEFS.map((atom) => {
                    const cur = sciMolecule.current[atom.idx];
                    return (
                      <button
                        key={atom.idx}
                        type="button"
                        onClick={() => handleScienceAction(atom.idx as 0 | 1 | 2 | 3)}
                        className="py-2.5 px-1.5 rounded-xl font-bold text-xs border active:scale-95 cursor-pointer min-h-[44px] bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-teal-50"
                      >
                        {atom.key}. [{atom.symbol}] ({cur})
                      </button>
                    );
                  })}
                </div>
              )}

              {phase === 'playing' && gigId === 'lab_tech_gig' && careerLevel === 1 && (
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleTechRackOrPacket(idx as 0 | 1 | 2 | 3)}
                      className="py-2.5 px-2 rounded-xl font-mono font-bold text-xs border active:scale-95 cursor-pointer min-h-[44px] bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700"
                    >
                      {idx + 1}. SRV-{idx + 1}
                    </button>
                  ))}
                </div>
              )}

              {phase === 'playing' &&
                gigId === 'lab_tech_gig' &&
                careerLevel >= 2 &&
                careerLevel <= 3 && (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-4 gap-2">
                      {(['A', 'S', 'D', 'F'] as const).map((k) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => handleTechCodeKey(k)}
                          className="py-2.5 rounded-xl font-mono font-bold text-sm border transition-all cursor-pointer active:scale-95 min-h-[44px] bg-slate-800 text-slate-100 border-slate-700 hover:bg-slate-700"
                        >
                          {k}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {phase === 'playing' && gigId === 'lab_tech_gig' && careerLevel >= 4 && (
                <div className="grid grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => handleTechRackOrPacket(0)}
                    className="py-2.5 px-1.5 rounded-xl font-mono font-bold text-xs border active:scale-95 cursor-pointer min-h-[44px] bg-slate-800 text-slate-100 border-slate-700 hover:bg-indigo-700"
                  >
                    1. Auth
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTechRackOrPacket(1)}
                    className="py-2.5 px-1.5 rounded-xl font-mono font-bold text-xs border active:scale-95 cursor-pointer min-h-[44px] bg-slate-800 text-slate-100 border-slate-700 hover:bg-indigo-700"
                  >
                    2. API
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTechRackOrPacket(2)}
                    className="py-2.5 px-1.5 rounded-xl font-mono font-bold text-xs border active:scale-95 cursor-pointer min-h-[44px] bg-slate-800 text-slate-100 border-slate-700 hover:bg-indigo-700"
                  >
                    3. DB
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTechRackOrPacket(3)}
                    className="py-2.5 px-1.5 rounded-xl font-mono font-bold text-xs border active:scale-95 cursor-pointer min-h-[44px] bg-rose-700 text-white border-rose-800 hover:bg-rose-800"
                  >
                    4. 🛡️ Bloq.
                  </button>
                </div>
              )}

              {phase === 'playing' && !capPromptOpen && capPromptDismissed && hitAnyCoinCap && (
                <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px]">
                  <span className="text-amber-900 font-semibold">
                    Teto de moedas atingido (+{finalCoins}🪙)
                  </span>
                  <button
                    type="button"
                    onClick={handleFinishEarlyNow}
                    className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold hover:bg-emerald-800 cursor-pointer shrink-0"
                  >
                    Encerrar Agora
                  </button>
                </div>
              )}

              {phase === 'done' && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-display font-bold text-sm text-emerald-950">
                        Minigame concluído com sucesso!
                      </p>
                      <p className="text-xs text-emerald-800 tabular-nums">
                        {scoreCount} {meta.unitLabel.toLowerCase()} · Carreira Nv. {careerLevel}
                        {streakPct > 0 ? ` · 🔥 +${streakPct}% Ofensiva` : ''}
                      </p>
                      {cappedByHourlyLimit && (
                        <p className="text-[11px] font-semibold text-amber-800 mt-0.5">
                          Teto de 180🪙/h atingido — XP e presença diária mantidos!
                        </p>
                      )}
                    </div>
                    <div className="text-right tabular-nums text-xs font-bold space-y-0.5 shrink-0">
                      <div className="inline-flex items-center gap-1 text-amber-700">
                        <Coins className="w-3.5 h-3.5" />+{finalCoins} moedas
                      </div>
                      <div className="flex items-center justify-end gap-1 text-emerald-700">
                        <Sparkles className="w-3.5 h-3.5" />+{finalXp} XP Carreira
                      </div>
                      <div className="text-[10.5px] font-semibold text-[#5C5044]">
                        {meta.xpSummary}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={guard(finalizeRound)}
                    className="w-full py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 transition-colors cursor-pointer"
                  >
                    Receber +{finalCoins} moedas e +{finalXp} XP
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
