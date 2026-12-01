import type { CareerHubId, QuickGigId } from '../types/game';

export const QUICK_GIG_CHARGES_STORAGE_KEY = 'cantinho_quick_gig_charges_v1';
export const MAX_QUICK_GIG_CHARGES = 3;
export const QUICK_GIG_RECHARGE_MS = 5 * 60 * 1000; // 1 charge every 5 real minutes

export interface QuickGigChargeState {
  charges: number;
  maxCharges: number;
  lastRechargeAt: number;
  nextRechargeMs: number;
}

interface StoredQuickGigCharges {
  charges: number;
  lastRechargeAt: number;
}

export const QUICK_GIG_HOURLY_CAP_STORAGE_KEY = 'cantinho_quick_gig_hourly_cap_v1';
export const QUICK_GIG_HOURLY_CAP_COINS = 180;
export const QUICK_GIG_HOURLY_WINDOW_MS = 60 * 60 * 1000; // 1 real hour

export interface QuickGigHourlyCapState {
  coinsEarned: number;
  capCoins: number;
  remainingCoins: number;
  windowStartAt: number;
  resetInMs: number;
}

interface StoredQuickGigHourlyCap {
  coinsEarned: number;
  windowStartAt: number;
}

export interface QuickGigDefinition {
  id: QuickGigId;
  careerTrack: CareerHubId;
  emoji: string;
  title: string;
  subtitle: string;
  baseMinCoins: number;
  baseMaxCoins: number;
  baseXp: number;
  bonusLabel: string;
  energyCost: number;
  requiresComputer: boolean;
}

export const QUICK_GIG_ITEMS: QuickGigDefinition[] = [
  {
    id: 'mercado_gig',
    careerTrack: 'mercado',
    emoji: '🛒',
    title: 'Expediente no Mercadinho',
    subtitle: 'Nv.1 Reposição de prateleiras · Nv.2–3 Caixa & pedidos · Nv.4–5 Troco expresso VIP.',
    baseMinCoins: 16,
    baseMaxCoins: 26,
    baseXp: 4,
    bonusLabel: '+10 XP Culinária · +2 Trabalhador · -5% Higiene',
    energyCost: 10,
    requiresComputer: false,
  },
  {
    id: 'musica_gig',
    careerTrack: 'loja_instrumentos',
    emoji: '🎸',
    title: 'Prática na Loja de Música',
    subtitle: 'Nv.1 Afinação de cordas · Nv.2–3 Melodia rítmica · Nv.4–5 Arranjos p/ clientes VIP.',
    baseMinCoins: 17,
    baseMaxCoins: 28,
    baseXp: 4,
    bonusLabel: '+10 XP Música · +2 Artístico · -4% Diversão',
    energyCost: 10,
    requiresComputer: false,
  },
  {
    id: 'prefeitura_gig',
    careerTrack: 'prefeitura',
    emoji: '🏛️',
    title: 'Balcão da Prefeitura',
    subtitle: 'Nv.1 Carimbo & protocolo · Nv.2–3 Auditoria de selos · Nv.4–5 Despacho de crises.',
    baseMinCoins: 17,
    baseMaxCoins: 28,
    baseXp: 4,
    bonusLabel: '+2 Trabalhador · +1 Carinhoso · -4% Higiene',
    energyCost: 10,
    requiresComputer: false,
  },
  {
    id: 'lab_ciencia_gig',
    careerTrack: 'laboratorio_ciencia',
    emoji: '🔬',
    title: 'Bancada de Ciência',
    subtitle: 'Nv.1 Pipetagem de amostras · Nv.2–3 Síntese térmica · Nv.4–5 Fórmula molecular.',
    baseMinCoins: 18,
    baseMaxCoins: 30,
    baseXp: 5,
    bonusLabel: '+10 XP Lógica · +2 Curioso · -5% Higiene',
    energyCost: 10,
    requiresComputer: false,
  },
  {
    id: 'lab_tech_gig',
    careerTrack: 'laboratorio_tech',
    emoji: '💻',
    title: 'Operação Tech & Código',
    subtitle: 'Nv.1 Suporte a servidores · Nv.2–3 Debug no terminal · Nv.4–5 Defesa DDoS & Rede.',
    baseMinCoins: 18,
    baseMaxCoins: 30,
    baseXp: 5,
    bonusLabel: '+12 XP Lógica · +3 Nerd · -3% Higiene',
    energyCost: 10,
    requiresComputer: false,
  },
];

function clampCharges(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return MAX_QUICK_GIG_CHARGES;
  return Math.max(0, Math.min(MAX_QUICK_GIG_CHARGES, Math.floor(val)));
}

function writeStoredCharges(data: StoredQuickGigCharges): void {
  try {
    localStorage.setItem(QUICK_GIG_CHARGES_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function writeStoredHourlyCap(data: StoredQuickGigHourlyCap): void {
  try {
    localStorage.setItem(QUICK_GIG_HOURLY_CAP_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatQuickGigChargeTimer(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const m = Math.floor(totalSec / 60)
    .toString()
    .padStart(2, '0');
  const s = (totalSec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

export function formatQuickGigCapReset(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 1) {
    return `${mins}min ${secs.toString().padStart(2, '0')}s`;
  }
  return `${secs}s`;
}

export function readQuickGigCharges(now = Date.now()): QuickGigChargeState {
  let stored: StoredQuickGigCharges = {
    charges: MAX_QUICK_GIG_CHARGES,
    lastRechargeAt: now,
  };
  let needsSave = false;

  try {
    const raw = localStorage.getItem(QUICK_GIG_CHARGES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredQuickGigCharges>;
      const charges = clampCharges(parsed.charges);
      const lastRechargeAt =
        typeof parsed.lastRechargeAt === 'number' &&
        Number.isFinite(parsed.lastRechargeAt) &&
        parsed.lastRechargeAt > 0
          ? Math.min(now, parsed.lastRechargeAt)
          : now;
      stored = { charges, lastRechargeAt };
    } else {
      needsSave = true;
    }
  } catch {
    needsSave = true;
  }

  if (stored.charges < MAX_QUICK_GIG_CHARGES) {
    const elapsed = Math.max(0, now - stored.lastRechargeAt);
    const gained = Math.floor(elapsed / QUICK_GIG_RECHARGE_MS);
    if (gained > 0) {
      const nextCharges = Math.min(MAX_QUICK_GIG_CHARGES, stored.charges + gained);
      const nextLastRechargeAt =
        nextCharges >= MAX_QUICK_GIG_CHARGES
          ? now
          : stored.lastRechargeAt + gained * QUICK_GIG_RECHARGE_MS;
      stored = {
        charges: nextCharges,
        lastRechargeAt: nextLastRechargeAt,
      };
      needsSave = true;
    }
  } else if (stored.lastRechargeAt !== now) {
    stored.lastRechargeAt = now;
  }

  if (needsSave) {
    writeStoredCharges(stored);
  }

  const nextRechargeMs =
    stored.charges >= MAX_QUICK_GIG_CHARGES
      ? 0
      : Math.max(0, QUICK_GIG_RECHARGE_MS - (now - stored.lastRechargeAt));

  return {
    charges: stored.charges,
    maxCharges: MAX_QUICK_GIG_CHARGES,
    lastRechargeAt: stored.lastRechargeAt,
    nextRechargeMs,
  };
}

export function consumeQuickGigCharge(
  now = Date.now()
): { ok: boolean } & QuickGigChargeState {
  const current = readQuickGigCharges(now);
  if (current.charges < 1) {
    return { ok: false, ...current };
  }

  const nextCharges = Math.max(0, current.charges - 1);
  const nextLastRechargeAt =
    current.charges >= MAX_QUICK_GIG_CHARGES ? now : current.lastRechargeAt;

  writeStoredCharges({
    charges: nextCharges,
    lastRechargeAt: nextLastRechargeAt,
  });

  const nextRechargeMs =
    nextCharges >= MAX_QUICK_GIG_CHARGES
      ? 0
      : Math.max(0, QUICK_GIG_RECHARGE_MS - (now - nextLastRechargeAt));

  return {
    ok: true,
    charges: nextCharges,
    maxCharges: MAX_QUICK_GIG_CHARGES,
    lastRechargeAt: nextLastRechargeAt,
    nextRechargeMs,
  };
}

export function resetQuickGigCharges(now = Date.now()): QuickGigChargeState {
  const stored: StoredQuickGigCharges = {
    charges: MAX_QUICK_GIG_CHARGES,
    lastRechargeAt: now,
  };
  writeStoredCharges(stored);
  return {
    charges: MAX_QUICK_GIG_CHARGES,
    maxCharges: MAX_QUICK_GIG_CHARGES,
    lastRechargeAt: now,
    nextRechargeMs: 0,
  };
}

export function readQuickGigHourlyCap(now = Date.now()): QuickGigHourlyCapState {
  let stored: StoredQuickGigHourlyCap = {
    coinsEarned: 0,
    windowStartAt: now,
  };
  let needsSave = false;

  try {
    const raw = localStorage.getItem(QUICK_GIG_HOURLY_CAP_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredQuickGigHourlyCap>;
      const coinsEarned =
        typeof parsed.coinsEarned === 'number' &&
        Number.isFinite(parsed.coinsEarned) &&
        parsed.coinsEarned >= 0
          ? Math.min(QUICK_GIG_HOURLY_CAP_COINS, Math.floor(parsed.coinsEarned))
          : 0;
      const windowStartAt =
        typeof parsed.windowStartAt === 'number' &&
        Number.isFinite(parsed.windowStartAt) &&
        parsed.windowStartAt > 0
          ? Math.min(now, parsed.windowStartAt)
          : now;
      stored = { coinsEarned, windowStartAt };
    } else {
      needsSave = true;
    }
  } catch {
    needsSave = true;
  }

  if (stored.coinsEarned > 0 && now - stored.windowStartAt >= QUICK_GIG_HOURLY_WINDOW_MS) {
    stored = { coinsEarned: 0, windowStartAt: now };
    needsSave = true;
  } else if (stored.coinsEarned === 0 && stored.windowStartAt !== now) {
    stored.windowStartAt = now;
  }

  if (needsSave) {
    writeStoredHourlyCap(stored);
  }

  const remainingCoins = Math.max(0, QUICK_GIG_HOURLY_CAP_COINS - stored.coinsEarned);
  const resetInMs =
    stored.coinsEarned > 0
      ? Math.max(0, stored.windowStartAt + QUICK_GIG_HOURLY_WINDOW_MS - now)
      : 0;

  return {
    coinsEarned: stored.coinsEarned,
    capCoins: QUICK_GIG_HOURLY_CAP_COINS,
    remainingCoins,
    windowStartAt: stored.windowStartAt,
    resetInMs,
  };
}

export function recordQuickGigHourlyCoins(
  rawCoins: number,
  now = Date.now()
): { grantedCoins: number; capped: boolean } & QuickGigHourlyCapState {
  const current = readQuickGigHourlyCap(now);
  const safeRaw = Math.max(0, Math.floor(rawCoins));
  const grantedCoins = Math.min(safeRaw, current.remainingCoins);
  const nextWindowStartAt = current.coinsEarned === 0 ? now : current.windowStartAt;
  const nextEarned = Math.min(
    QUICK_GIG_HOURLY_CAP_COINS,
    current.coinsEarned + grantedCoins
  );

  writeStoredHourlyCap({
    coinsEarned: nextEarned,
    windowStartAt: nextWindowStartAt,
  });

  const remainingCoins = Math.max(0, QUICK_GIG_HOURLY_CAP_COINS - nextEarned);
  const resetInMs =
    nextEarned > 0
      ? Math.max(0, nextWindowStartAt + QUICK_GIG_HOURLY_WINDOW_MS - now)
      : 0;

  return {
    grantedCoins,
    capped: grantedCoins < safeRaw,
    coinsEarned: nextEarned,
    capCoins: QUICK_GIG_HOURLY_CAP_COINS,
    remainingCoins,
    windowStartAt: nextWindowStartAt,
    resetInMs,
  };
}

export function resetQuickGigHourlyCap(now = Date.now()): QuickGigHourlyCapState {
  writeStoredHourlyCap({ coinsEarned: 0, windowStartAt: now });
  return {
    coinsEarned: 0,
    capCoins: QUICK_GIG_HOURLY_CAP_COINS,
    remainingCoins: QUICK_GIG_HOURLY_CAP_COINS,
    windowStartAt: now,
    resetInMs: 0,
  };
}
