import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  DoorOpen,
  Home,
  Lock,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Sprout,
  Users,
  X,
} from 'lucide-react';
import {
  CITY_CROSSWALKS,
  CITY_HOUSES,
  CITY_LANDMARKS,
  CITY_ROAD_BANDS,
  CITY_SIDEWALK_EDGES,
  CITY_SIDEWALK_NODES,
  CITY_WORLD_HEIGHT,
  CITY_WORLD_WIDTH,
  findCitySidewalkPath,
  snapToSidewalkPoint,
  WORK_CONTEXT_META,
  type CityHouse,
  type CityLandmark,
  type CityWorkContext,
} from '../world/cityData';
import {
  drawPetCharacter,
  drawPetResident,
  getSceneLightingProfile,
} from '../world/canvasRenderer';
import type {
  AccessoryStyle,
  CafeteriaAttendantSlot,
  CareerProgressState,
  CityHouseholdInfo,
  CityResident,
  CityResidentSocialActionId,
  CityResidentSocialTone,
  CityWorkplaceEstablishmentId,
  CityWorkplaceVenueId,
  HouseTier,
  IceCreamMenuItem,
  ParkOutingMode,
  PetAppearance,
  TimeOfDay,
  Vec2,
  WeatherType,
  WorkGig,
} from '../types/game';
import {
  isCafeteriaEventOpen,
} from '../services/careers';
import {
  getComplementaryBonds,
  getHouseholdBondLabel,
  getRelationshipTierLabel,
  getResidentAgeDisplay,
  getResidentParkStatus,
  getResidentsForVenue,
  getResidentStatusLabel,
  HOUSEHOLD_BOND_META,
  isResidentOnWorkSchedule,
  isVendorOnCartSchedule,
  WEEKDAY_SHORT_PT,
} from '../services/cityResidents';
import type { ShopTab, StoreVenue } from './ShopModal';
import { ParkResidentModal, ResidentPortrait } from './ParkResidentModal';
import { StreetEncounterModal } from './StreetEncounterModal';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

export type CityPlaceId =
  | 'home'
  | 'mercado'
  | 'cafeteria'
  | 'loja_moveis'
  | 'parque'
  | 'loja_instrumentos'
  | 'prefeitura'
  | 'laboratorio'
  | 'bairro';

interface CityMapModalProps {
  isOpen: boolean;
  onClose: () => void;
  petName: string;
  petAppearance: PetAppearance;
  equippedAccessory?: AccessoryStyle;
  energy?: number;
  careerXp?: number;
  isWorking: boolean;
  workStartTime?: number;
  workDurationMs?: number;
  workEndTime?: number;
  activeWorkReward?: number;
  activeWorkXp?: number;
  activeWorkLabel?: string | null;
  hasGardeningKit: boolean;
  hasFishingKit: boolean;
  houseTier: HouseTier;
  adultMode: boolean;
  coins: number;
  hasMarketDiscountBoost?: boolean;
  residents: CityResident[];
  activeOutingResidentId?: string | null;
  onSyncResidentWindows?: () => void;
  onGreetResident: (residentId: string) => {
    ok: boolean;
    speechLine: string;
    firstContact: boolean;
    inCooldown?: boolean;
    insistedPenalized?: boolean;
    message?: string;
  };
  onSocialAction: (
    residentId: string,
    actionId: CityResidentSocialActionId
  ) => {
    ok: boolean;
    message: string;
    speechLine: string;
    tone: CityResidentSocialTone;
    inCooldown?: boolean;
    insistedPenalized?: boolean;
  };
  onInviteOuting: (
    residentId: string,
    mode: ParkOutingMode
  ) => {
    ok: boolean;
    message: string;
  };
  onBuyIceCream: (
    residentId: string,
    item: IceCreamMenuItem
  ) => {
    ok: boolean;
    message: string;
    speechLine?: string;
  };
  onStartIceCreamQuickGig?: (residentId: string) => {
    ok: boolean;
    message?: string;
  };
  onSelectIceCreamWorkGig?: (
    residentId: string,
    gig: WorkGig
  ) => {
    ok: boolean;
    message?: string;
  };
  onAbandonWorkEarly?: () => void;
  initialPetPos?: Vec2;
  onPetMapPosChange?: (pos: Vec2, placeId: CityPlaceId) => void;
  onGoHome: () => void;
  onEnterPark: () => void;
  onOpenShop: (venue: StoreVenue, tab: ShopTab) => void;
  onOpenWorkContext: (context: CityWorkContext) => void;
  onVisitNeighborHouse?: (houseId: string) => void;
  onInviteCohabitation?: (residentId: string) => {
    ok: boolean;
    message: string;
    speechLine?: string;
  };
  cafeteriaAttendants?: CafeteriaAttendantSlot[];
  households?: Record<string, CityHouseholdInfo>;
  onOpenResidentInSocial?: (residentId: string) => void;
  timeOfDay?: TimeOfDay;
  weather?: WeatherType;
  onNeighborReachedPark?: (residentId: string) => void;
  careerProgress?: CareerProgressState;
}

interface StreetWalkerState {
  residentId: string;
  x: number;
  y: number;
  lookX: number;
  lookY: number;
  walkCycle: number;
  phase: 'walking_out' | 'at_mercado' | 'returning' | 'paused_for_encounter';
  destination: 'mercado' | 'parque';
  homeHouse: CityHouse;
  waypoints: Vec2[];
  pauseUntilMs: number;
  busyBubble: string | null;
}

type WalkAction =
  | { kind: 'home'; label: string; doorX: number; doorY: number }
  | { kind: 'park'; label: string; doorX: number; doorY: number }
  | { kind: 'mercado'; label: string; doorX: number; doorY: number }
  | { kind: 'cafeteria'; label: string; doorX: number; doorY: number }
  | { kind: 'loja_moveis'; label: string; doorX: number; doorY: number }
  | { kind: 'loja_instrumentos'; label: string; doorX: number; doorY: number }
  | {
      kind: 'work';
      label: string;
      doorX: number;
      doorY: number;
      workContext: Exclude<CityWorkContext, 'all'>;
    }
  | { kind: 'house'; label: string; doorX: number; doorY: number; house: CityHouse }
  | { kind: 'stroll'; label: string; doorX: number; doorY: number };

const PLAYER_HOME = CITY_HOUSES[0];
const MAP_WALK_SPEED_PX_PER_SEC = 215;
const STREET_WALKER_SPEED_PX_PER_SEC = 92;
const MIN_CITY_ZOOM = 0.65;
const MAX_CITY_ZOOM = 1.85;
const CITY_ZOOM_STEP = 0.16;

const SIDEWALK_NODE_BY_ID = new Map(CITY_SIDEWALK_NODES.map((n) => [n.id, n]));

const CITY_TREES: Array<{ x: number; y: number; scale: number; variant?: number }> = [
  { x: 92, y: 88, scale: 1.0, variant: 0 },
  { x: 234, y: 170, scale: 0.72, variant: 1 },
  { x: 366, y: 172, scale: 0.74, variant: 2 },
  { x: 492, y: 92, scale: 0.92, variant: 0 },
  { x: 632, y: 92, scale: 0.92, variant: 1 },
  { x: 766, y: 170, scale: 0.72, variant: 2 },
  { x: 904, y: 170, scale: 0.74, variant: 0 },
  { x: 1054, y: 112, scale: 0.98, variant: 1 },
  { x: 92, y: 786, scale: 0.95, variant: 2 },
  { x: 232, y: 718, scale: 0.72, variant: 0 },
  { x: 366, y: 718, scale: 0.72, variant: 1 },
  { x: 492, y: 806, scale: 0.92, variant: 2 },
  { x: 632, y: 806, scale: 0.92, variant: 0 },
  { x: 766, y: 718, scale: 0.72, variant: 1 },
  { x: 904, y: 718, scale: 0.72, variant: 2 },
  { x: 1054, y: 780, scale: 0.96, variant: 0 },
  // Central block pocket plaza trees
  { x: 162, y: 356, scale: 0.78, variant: 1 },
  { x: 484, y: 356, scale: 0.76, variant: 0 },
  { x: 482, y: 528, scale: 0.82, variant: 2 },
  { x: 636, y: 356, scale: 0.78, variant: 0 },
  { x: 970, y: 356, scale: 0.78, variant: 1 },
  { x: 970, y: 526, scale: 0.82, variant: 2 },
  // Parque Municipal lush perimeter trees
  { x: 1146, y: 186, scale: 1.05, variant: 0 },
  { x: 1272, y: 158, scale: 1.15, variant: 1 },
  { x: 1384, y: 218, scale: 1.05, variant: 2 },
  { x: 1166, y: 318, scale: 0.95, variant: 1 },
  { x: 1372, y: 368, scale: 1.08, variant: 0 },
  { x: 1152, y: 576, scale: 0.96, variant: 2 },
  { x: 1386, y: 560, scale: 1.12, variant: 1 },
  { x: 1204, y: 710, scale: 1.06, variant: 0 },
  { x: 1344, y: 734, scale: 1.1, variant: 2 },
];

const CITY_LAMPS: Array<{ x: number; y: number }> = [
  { x: 96, y: 206 },
  { x: 234, y: 206 },
  { x: 366, y: 206 },
  { x: 500, y: 206 },
  { x: 626, y: 206 },
  { x: 766, y: 206 },
  { x: 904, y: 206 },
  { x: 1034, y: 206 },
  { x: 162, y: 318 },
  { x: 326, y: 318 },
  { x: 486, y: 318 },
  { x: 638, y: 318 },
  { x: 800, y: 318 },
  { x: 964, y: 318 },
  { x: 162, y: 566 },
  { x: 486, y: 566 },
  { x: 638, y: 566 },
  { x: 964, y: 566 },
  { x: 96, y: 678 },
  { x: 234, y: 678 },
  { x: 366, y: 678 },
  { x: 500, y: 678 },
  { x: 626, y: 678 },
  { x: 766, y: 678 },
  { x: 904, y: 678 },
  { x: 1084, y: 382 },
  { x: 1084, y: 506 },
];

const RAIN_DROPS = Array.from({ length: 120 }, (_, i) => ({
  x: (i * 193) % CITY_WORLD_WIDTH,
  y: (i * 137) % CITY_WORLD_HEIGHT,
  len: 14 + (i % 4) * 4,
  speed: 440 + (i % 5) * 45,
}));

const PUDDLE_SPOTS = [
  { x: 196, y: 264, rx: 24, ry: 8 },
  { x: 454, y: 258, rx: 20, ry: 7 },
  { x: 668, y: 268, rx: 25, ry: 8 },
  { x: 562, y: 392, rx: 22, ry: 9 },
  { x: 294, y: 622, rx: 26, ry: 8 },
  { x: 742, y: 620, rx: 23, ry: 8 },
  { x: 1044, y: 492, rx: 18, ry: 8 },
  { x: 1228, y: 458, rx: 24, ry: 10 },
];

const FIREFLY_SPOTS = [
  { x: 120, y: 120 },
  { x: 480, y: 110 },
  { x: 660, y: 486 },
  { x: 180, y: 486 },
  { x: 1180, y: 260 },
  { x: 1320, y: 340 },
  { x: 1240, y: 580 },
  { x: 1360, y: 660 },
  { x: 1160, y: 490 },
  { x: 1290, y: 220 },
];

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  variant: number,
  timeSec: number
) {
  const sway = Math.sin(timeSec * 1.4 + x * 0.02 + y * 0.01) * 1.6;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ground shadow
  ctx.fillStyle = 'rgba(20, 32, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(2, 18, 22, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = '#784421';
  ctx.strokeStyle = '#4A2810';
  ctx.lineWidth = 1.5;
  drawRoundedRectPath(ctx, -5, -4, 10, 22, 3);
  ctx.fill();
  ctx.stroke();

  const pal =
    variant === 1
      ? ['#15803D', '#22C55E', '#4ADE80']
      : variant === 2
        ? ['#0F766E', '#10B981', '#6EE7B7']
        : ['#166534', '#16A34A', '#4ADE80'];

  ctx.fillStyle = pal[0];
  ctx.beginPath();
  ctx.arc(sway * 0.4, -14, 21, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.arc(-9 + sway * 0.6, -18, 14, 0, Math.PI * 2);
  ctx.arc(10 + sway * 0.6, -17, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = pal[2];
  ctx.beginPath();
  ctx.arc(sway * 0.8 - 2, -24, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCityHouseOnCanvas(
  ctx: CanvasRenderingContext2D,
  house: CityHouse,
  opts: {
    isSelectedTarget: boolean;
    isHovered: boolean;
    litWindows: boolean;
    timeSec: number;
  }
) {
  const { isSelectedTarget, isHovered, litWindows, timeSec } = opts;
  const isSouthRow = house.y > 500;
  const w = house.sizeVariant === 'mansao' ? 104 : house.sizeVariant === 'sobrado' ? 90 : 80;
  const h = house.sizeVariant === 'sobrado' || house.sizeVariant === 'mansao' ? 62 : 52;
  const halfW = w / 2;
  const halfH = h / 2;

  ctx.save();
  ctx.translate(house.x, house.y);

  // Yard grass plot & hedge fence around house
  const yardW = w + 24;
  const yardH = h + 38;
  ctx.fillStyle = house.isPlayerHouse ? 'rgba(254, 243, 199, 0.34)' : 'rgba(255, 255, 255, 0.16)';
  drawRoundedRectPath(ctx, -yardW / 2, -halfH - 18, yardW, yardH, 14);
  ctx.fill();

  ctx.strokeStyle = house.isPlayerHouse ? '#D97706' : '#84A96C';
  ctx.lineWidth = house.isPlayerHouse ? 2.2 : 1.5;
  drawRoundedRectPath(ctx, -yardW / 2, -halfH - 18, yardW, yardH, 14);
  ctx.stroke();

  // Walkway apron from porch to sidewalk doorY
  const walkwayY1 = isSouthRow ? -halfH - 64 : halfH;
  const walkwayY2 = isSouthRow ? -halfH + 4 : halfH + 62;
  ctx.fillStyle = '#E7DEC8';
  ctx.fillRect(-10, Math.min(walkwayY1, walkwayY2), 20, Math.abs(walkwayY2 - walkwayY1));
  ctx.strokeStyle = '#C9BCA1';
  ctx.lineWidth = 1;
  ctx.strokeRect(-10, Math.min(walkwayY1, walkwayY2), 20, Math.abs(walkwayY2 - walkwayY1));

  // Hover or walking-target outline
  if (isSelectedTarget || isHovered) {
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 5);
    ctx.strokeStyle = house.isPlayerHouse
      ? `rgba(217, 119, 6, ${pulse})`
      : `rgba(16, 185, 129, ${pulse})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 4]);
    drawRoundedRectPath(ctx, -halfW - 10, -halfH - 22, w + 20, h + 36, 12);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Drop shadow
  ctx.fillStyle = 'rgba(20, 16, 12, 0.24)';
  drawRoundedRectPath(ctx, -halfW + 3, -halfH + 5, w, h, 8);
  ctx.fill();

  // Facade body
  ctx.fillStyle = house.facadeColor;
  ctx.strokeStyle = house.trimColor;
  ctx.lineWidth = 2.2;
  drawRoundedRectPath(ctx, -halfW, -halfH, w, h, 6);
  ctx.fill();
  ctx.stroke();

  // Pitched roof
  const roofTopY = -halfH - 18;
  ctx.fillStyle = house.roofColor;
  ctx.strokeStyle = house.trimColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-halfW - 7, -halfH + 4);
  ctx.lineTo(0, roofTopY);
  ctx.lineTo(halfW + 7, -halfH + 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chimney
  ctx.fillStyle = house.trimColor;
  ctx.fillRect(halfW - 22, roofTopY + 3, 10, 16);

  // Windows
  const winFill = litWindows ? '#FDE047' : '#BAE6FD';
  const drawWin = (wx: number, wy: number, ww = 16, wh = 16) => {
    if (litWindows) {
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.beginPath();
      ctx.arc(wx + ww / 2, wy + wh / 2, ww * 0.95, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = winFill;
    ctx.strokeStyle = house.trimColor;
    ctx.lineWidth = 1.4;
    drawRoundedRectPath(ctx, wx, wy, ww, wh, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();
  };

  if (house.sizeVariant === 'terrea') {
    drawWin(-halfW + 10, -4, 15, 16);
    drawWin(halfW - 25, -4, 15, 16);
  } else {
    drawWin(-halfW + 10, -halfH + 8, 15, 14);
    drawWin(-7.5, -halfH + 8, 15, 14);
    drawWin(halfW - 25, -halfH + 8, 15, 14);
    drawWin(-halfW + 10, 4, 15, 15);
    drawWin(halfW - 25, 4, 15, 15);
  }

  // Front door
  ctx.fillStyle = house.trimColor;
  drawRoundedRectPath(ctx, -9, halfH - 25, 18, 25, 3);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(5, halfH - 12, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // House number plaque (keep map clean without fantasy names or occupant counters)
  const badgeY = isSouthRow ? halfH + 14 : -halfH - 28;
  ctx.fillStyle = house.isPlayerHouse ? '#B45309' : '#2B2520';
  drawRoundedRectPath(ctx, -32, badgeY - 9, 64, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#FAF7F2';
  ctx.font = 'bold 10px "Quicksand", "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(
    house.isPlayerHouse ? `★ ${house.number}` : house.number,
    0,
    badgeY + 0.5
  );

  // Label only for the player's own house on the city map
  if (house.isPlayerHouse) {
    const labelText = 'Sua Casa';
    ctx.fillStyle = 'rgba(250, 247, 242, 0.94)';
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.2;
    const labelW = Math.max(72, labelText.length * 6.3 + 14);
    const labelY = isSouthRow ? halfH + 34 : halfH + 16;
    drawRoundedRectPath(ctx, -labelW / 2, labelY - 9, labelW, 18, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 9.8px "Quicksand", "Nunito", sans-serif';
    ctx.fillText(labelText, 0, labelY + 0.5);
  }

  ctx.restore();
}

function drawLandmarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  lm: CityLandmark,
  opts: {
    isSelectedTarget: boolean;
    isHovered: boolean;
    litWindows: boolean;
    cafeteriaOpen: boolean;
    vacancyBadge?: { text: string; bg: string; border: string; fg: string } | null;
    timeSec: number;
  }
) {
  const { isSelectedTarget, isHovered, litWindows, cafeteriaOpen, vacancyBadge, timeSec } = opts;

  if (lm.id === 'parque') {
    // Parque Municipal ground area & entrance arch at (doorX = 1090, doorY = 444)
    ctx.save();
    // Park lawn ground inside east zone (x: 1106..1424, y: 120..780)
    const parkGrad = ctx.createLinearGradient(1106, 120, 1424, 780);
    parkGrad.addColorStop(0, '#72C258');
    parkGrad.addColorStop(1, '#55A842');
    ctx.fillStyle = parkGrad;
    drawRoundedRectPath(ctx, 1108, 130, 312, 636, 28);
    ctx.fill();
    ctx.strokeStyle = '#3F8E32';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Curved park gravel trail leading from gate (1090, 444) into park
    ctx.strokeStyle = '#E5D3AF';
    ctx.lineWidth = 28;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(1094, 444);
    ctx.quadraticCurveTo(1180, 444, 1246, 384);
    ctx.quadraticCurveTo(1320, 320, 1344, 470);
    ctx.stroke();

    // Lake in park preview
    const lakeGrad = ctx.createRadialGradient(1258, 524, 10, 1272, 536, 78);
    lakeGrad.addColorStop(0, '#38BDF8');
    lakeGrad.addColorStop(1, '#0284C7');
    ctx.fillStyle = '#DFCCA8';
    ctx.beginPath();
    ctx.ellipse(1272, 536, 82, 54, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = lakeGrad;
    ctx.beginPath();
    ctx.ellipse(1272, 536, 72, 45, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Bridge over lake
    ctx.fillStyle = '#925410';
    drawRoundedRectPath(ctx, 1258, 488, 26, 94, 4);
    ctx.fill();

    // Park benches
    for (const b of [
      { bx: 1188, by: 364 },
      { bx: 1326, by: 294 },
    ]) {
      ctx.fillStyle = '#92400E';
      drawRoundedRectPath(ctx, b.bx - 16, b.by - 5, 32, 10, 2);
      ctx.fill();
    }

    // Entrance Stone/Timber Arch right next to sidewalk (1090, 444)
    if (isSelectedTarget || isHovered) {
      const pulse = 0.72 + 0.28 * Math.sin(timeSec * 5);
      ctx.strokeStyle = `rgba(5, 150, 105, ${pulse})`;
      ctx.lineWidth = 3.5;
      ctx.setLineDash([7, 5]);
      drawRoundedRectPath(ctx, 1094, 386, 82, 116, 16);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = '#78716C';
    drawRoundedRectPath(ctx, 1100, 404, 12, 26, 3);
    ctx.fill();
    drawRoundedRectPath(ctx, 1100, 458, 12, 26, 3);
    ctx.fill();
    ctx.fillStyle = '#047857';
    drawRoundedRectPath(ctx, 1096, 424, 24, 40, 8);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Title sign inside Parque Municipal
    ctx.fillStyle = '#047857';
    drawRoundedRectPath(ctx, 1182, 412, 146, 34, 12);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px "Quicksand", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌳 Parque Municipal', 1255, 429);

    ctx.fillStyle = 'rgba(250, 247, 242, 0.94)';
    drawRoundedRectPath(ctx, 1188, 452, 134, 20, 8);
    ctx.fill();
    ctx.fillStyle = '#065F46';
    ctx.font = 'bold 9.5px "Quicksand", "Nunito", sans-serif';
    ctx.fillText('Toque para entrar →', 1255, 462.5);

    ctx.restore();
    return;
  }

  // Standard architectural landmark buildings inside blocks
  const isSouthFacing = lm.doorY > lm.y;
  const w = 112;
  const h = 72;

  ctx.save();
  ctx.translate(lm.x, lm.y);

  // Brick promenade apron to doorY sidewalk
  const apronY = isSouthFacing ? h / 2 - 4 : lm.doorY - lm.y;
  const apronH = Math.abs(lm.doorY - lm.y) - h / 2 + 12;
  ctx.fillStyle = '#E6DEC8';
  ctx.fillRect(-20, apronY, 40, Math.max(12, apronH));

  if (isSelectedTarget || isHovered) {
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 5);
    ctx.strokeStyle = lm.accentColor;
    ctx.globalAlpha = pulse;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([7, 4]);
    drawRoundedRectPath(ctx, -w / 2 - 10, -h / 2 - 20, w + 20, h + 46, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }

  // Building shadow
  ctx.fillStyle = 'rgba(18, 14, 10, 0.25)';
  drawRoundedRectPath(ctx, -w / 2 + 4, -h / 2 + 6, w, h, 8);
  ctx.fill();

  // Building body
  ctx.fillStyle = lm.facadeColor;
  ctx.strokeStyle = lm.roofColor;
  ctx.lineWidth = 2.4;
  drawRoundedRectPath(ctx, -w / 2, -h / 2, w, h, 7);
  ctx.fill();
  ctx.stroke();

  // Roof / Awning / Pediment depending on landmark
  if (lm.id === 'prefeitura') {
    // Clock tower + pediment
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 2;
    ctx.fillRect(-18, -h / 2 - 20, 36, 20);
    ctx.strokeRect(-18, -h / 2 - 20, 36, 20);
    ctx.fillStyle = '#0284C7';
    ctx.beginPath();
    ctx.moveTo(-22, -h / 2 - 20);
    ctx.lineTo(0, -h / 2 - 34);
    ctx.lineTo(22, -h / 2 - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -h / 2 - 10, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -h / 2 - 10);
    ctx.lineTo(0, -h / 2 - 14);
    ctx.moveTo(0, -h / 2 - 10);
    ctx.lineTo(3.5, -h / 2 - 10);
    ctx.stroke();
    // Columns
    for (const cx of [-42, -24, 18, 36]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.fillRect(cx, -h / 2 + 6, 6, h - 10);
      ctx.strokeRect(cx, -h / 2 + 6, 6, h - 10);
    }
  } else if (lm.id === 'laboratorio') {
    // Dome & antenna
    ctx.strokeStyle = '#4C1D95';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(28, -h / 2);
    ctx.lineTo(28, -h / 2 - 20);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(28, -h / 2 - 22, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C4B5FD';
    ctx.beginPath();
    ctx.arc(0, -h / 2, 22, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = '#5B21B6';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#6D28D9';
    drawRoundedRectPath(ctx, -w / 2, -h / 2, w, 14, 4);
    ctx.fill();
  } else {
    // Striped storefront awning / pitched roof
    ctx.fillStyle = lm.roofColor;
    drawRoundedRectPath(ctx, -w / 2 - 3, -h / 2 - 12, w + 6, 18, 5);
    ctx.fill();
    if (lm.id === 'mercado' || lm.id === 'cafeteria') {
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle =
          i % 2 === 0 ? lm.accentColor : lm.id === 'cafeteria' ? '#FEF3C7' : '#FFFFFF';
        ctx.fillRect(-w / 2 + i * (w / 6), -h / 2 + 6, w / 6, 10);
      }
    }
  }

  // Shop windows (glow warmly or cyan at dusk/night)
  const windowColor =
    lm.id === 'laboratorio'
      ? litWindows
        ? '#22D3EE'
        : '#67E8F9'
      : litWindows
        ? '#FDE047'
        : '#BAE6FD';
  if (lm.id === 'laboratorio') {
    ctx.fillStyle = windowColor;
    ctx.strokeStyle = '#4C1D95';
    ctx.lineWidth = 1.6;
    drawRoundedRectPath(ctx, -40, -10, 80, 18, 4);
    ctx.fill();
    ctx.stroke();
  } else {
    for (const wx of [-44, 16]) {
      if (litWindows) {
        ctx.fillStyle = 'rgba(253, 224, 71, 0.24)';
        ctx.beginPath();
        ctx.arc(wx + 14, 4, 22, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = windowColor;
      ctx.strokeStyle = lm.roofColor;
      ctx.lineWidth = 1.5;
      drawRoundedRectPath(ctx, wx, -8, 28, 24, 3);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Entrance door
  ctx.fillStyle = lm.roofColor;
  drawRoundedRectPath(ctx, -11, h / 2 - 28, 22, 28, 3);
  ctx.fill();
  ctx.fillStyle = litWindows ? '#FEF08A' : '#E0F2FE';
  drawRoundedRectPath(ctx, -7, h / 2 - 24, 14, 16, 2);
  ctx.fill();

  // Cafeteria 18h badge
  if (lm.id === 'cafeteria' && cafeteriaOpen) {
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 1.4;
    drawRoundedRectPath(ctx, 20, -h / 2 - 22, 42, 16, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 9px "Quicksand", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('18h ☕', 41, -h / 2 - 13.5);
  }

  // Top marquee label
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = lm.accentColor;
  ctx.lineWidth = 1.8;
  drawRoundedRectPath(ctx, -46, -h / 2 - 22, 92, 18, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = lm.roofColor;
  ctx.font = 'bold 9.5px "Quicksand", "Nunito", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${lm.emoji} ${lm.shortTitle}`, 0, -h / 2 - 12.5);

  if (vacancyBadge) {
    ctx.fillStyle = vacancyBadge.bg;
    ctx.strokeStyle = vacancyBadge.border;
    ctx.lineWidth = 1.3;
    drawRoundedRectPath(ctx, -44, h / 2 + 4, 88, 15, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = vacancyBadge.fg;
    ctx.font = 'bold 8.5px "Quicksand", "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(vacancyBadge.text, 0, h / 2 + 11.8);
  }

  ctx.restore();
}

export const CityMapModal: React.FC<CityMapModalProps> = ({
  isOpen,
  onClose,
  petName,
  petAppearance,
  equippedAccessory,
  energy = 100,
  careerXp = 0,
  isWorking,
  workStartTime,
  workDurationMs,
  workEndTime,
  activeWorkReward = 0,
  activeWorkXp = 0,
  activeWorkLabel = null,
  hasGardeningKit,
  hasFishingKit,
  houseTier,
  adultMode,
  coins,
  hasMarketDiscountBoost = false,
  residents,
  activeOutingResidentId = null,
  onSyncResidentWindows,
  onGreetResident,
  onSocialAction,
  onInviteOuting,
  onBuyIceCream,
  onStartIceCreamQuickGig,
  onSelectIceCreamWorkGig,
  onAbandonWorkEarly,
  initialPetPos,
  onPetMapPosChange,
  onGoHome,
  onEnterPark,
  onOpenShop,
  onOpenWorkContext,
  onVisitNeighborHouse,
  onInviteCohabitation,
  cafeteriaAttendants = [],
  households,
  onOpenResidentInSocial,
  timeOfDay = 'day',
  weather = 'sunny',
  onNeighborReachedPark,
  careerProgress,
}) => {
  const [selectedHouse, setSelectedHouse] = useState<CityHouse | null>(null);
  const [doorKnockFeedback, setDoorKnockFeedback] = useState<string | null>(null);
  const [arrivalMenu, setArrivalMenu] = useState<WalkAction | null>(null);
  const [staffViewerVenue, setStaffViewerVenue] = useState<{
    title: string;
    venueId: CityWorkplaceVenueId;
    isCafeteria?: boolean;
  } | null>(null);
  const [contactsOpen, setContactsOpen] = useState(false);
  const [contactsFilter, setContactsFilter] = useState<'all' | 'met' | 'in_park'>('all');
  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(null);
  const [streetEncounterOpen, setStreetEncounterOpen] = useState(false);

  const [walkingTarget, setWalkingTarget] = useState<WalkAction | null>(null);
  const [cityZoom, setCityZoom] = useState(1);
  const [streetWalker, setStreetWalker] = useState<StreetWalkerState | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const petPosRef = useRef<Vec2>(
    snapToSidewalkPoint(initialPetPos ?? { x: PLAYER_HOME.doorX, y: PLAYER_HOME.doorY }, true)
  );
  const petLookRef = useRef<{ x: number; y: number }>({ x: 0, y: 1 });
  const petWalkCycleRef = useRef(0);
  const isWalkingRef = useRef(false);
  const waypointsRef = useRef<Vec2[]>([]);
  const pendingActionRef = useRef<WalkAction | null>(null);
  const hoveredTargetRef = useRef<{ kind: 'house' | 'landmark' | 'walker'; id: string } | null>(null);
  const streetWalkerRef = useRef<StreetWalkerState | null>(null);
  streetWalkerRef.current = streetWalker;
  const pausedFromPhaseRef = useRef<'walking_out' | 'at_mercado' | 'returning'>('walking_out');
  const busyBubbleTimerRef = useRef<number | null>(null);

  const camRef = useRef<{
    x: number;
    y: number;
    zoom: number;
    targetZoom: number;
    follow: boolean;
    dragging: boolean;
    dragMoved: boolean;
    lastClientX: number;
    lastClientY: number;
  }>({
    x: petPosRef.current.x,
    y: petPosRef.current.y,
    zoom: 1,
    targetZoom: 1,
    follow: true,
    dragging: false,
    dragMoved: false,
    lastClientX: 0,
    lastClientY: 0,
  });

  const { guard } = useMenuOpenGuard(isOpen);
  const { guard: guardHouseCard } = useMenuOpenGuard(
    isOpen && Boolean(selectedHouse),
    750,
    selectedHouse?.id ?? null
  );
  const { guard: guardArrivalMenu } = useMenuOpenGuard(
    isOpen && Boolean(arrivalMenu),
    750,
    arrivalMenu?.label ?? null
  );
  const { guard: guardStaffViewer } = useMenuOpenGuard(
    isOpen && Boolean(staffViewerVenue),
    750,
    staffViewerVenue?.venueId ?? null
  );
  const { guard: guardContacts } = useMenuOpenGuard(
    isOpen && contactsOpen,
    750
  );

  const avatarAppearance: PetAppearance = useMemo(
    () =>
      equippedAccessory
        ? { ...petAppearance, accessory: equippedAccessory }
        : petAppearance,
    [petAppearance, equippedAccessory]
  );

  const propsRef = useRef({
    petName,
    avatarAppearance,
    isWorking,
    residents,
    timeOfDay,
    weather,
    walkingTarget,
    careerProgress,
    onGoHome,
    onPetMapPosChange,
    onNeighborReachedPark,
  });
  propsRef.current = {
    petName,
    avatarAppearance,
    isWorking,
    residents,
    timeOfDay,
    weather,
    walkingTarget,
    careerProgress,
    onGoHome,
    onPetMapPosChange,
    onNeighborReachedPark,
  };

  const initialPetPosRef = useRef(initialPetPos);
  initialPetPosRef.current = initialPetPos;
  const activeOutingResidentIdRef = useRef(activeOutingResidentId);
  activeOutingResidentIdRef.current = activeOutingResidentId;

  const resolvePlaceIdForAction = (action: WalkAction): CityPlaceId => {
    if (action.kind === 'home') return 'home';
    if (action.kind === 'mercado') return 'mercado';
    if (action.kind === 'cafeteria') return 'cafeteria';
    if (action.kind === 'loja_moveis') return 'loja_moveis';
    if (action.kind === 'loja_instrumentos') return 'loja_instrumentos';
    if (action.kind === 'park') return 'parque';
    if (action.kind === 'work') {
      if (action.workContext === 'laboratorio') return 'laboratorio';
      if (action.workContext === 'loja_instrumentos') return 'loja_instrumentos';
      if (action.workContext === 'mercado') return 'mercado';
      return 'prefeitura';
    }
    return 'bairro';
  };

  // Initialize pet sidewalk position, camera, and passing neighbor on entering City scene
  useEffect(() => {
    if (!isOpen) {
      waypointsRef.current = [];
      pendingActionRef.current = null;
      isWalkingRef.current = false;
      if (busyBubbleTimerRef.current !== null) {
        window.clearTimeout(busyBubbleTimerRef.current);
        busyBubbleTimerRef.current = null;
      }
      setStreetEncounterOpen(false);
      setStreetWalker(null);
      setSelectedHouse(null);
      setDoorKnockFeedback(null);
      setArrivalMenu(null);
      setStaffViewerVenue(null);
      setContactsOpen(false);
      setSelectedResidentId(null);
      return;
    }

    const rawStart = initialPetPosRef.current ?? { x: PLAYER_HOME.doorX, y: PLAYER_HOME.doorY };
    const startPos = snapToSidewalkPoint(rawStart, true);
    petPosRef.current = startPos;
    camRef.current.x = startPos.x;
    camRef.current.y = startPos.y;
    camRef.current.follow = true;
    waypointsRef.current = [];
    pendingActionRef.current = null;
    isWalkingRef.current = false;
    setWalkingTarget(null);
    setSelectedHouse(null);
    setDoorKnockFeedback(null);
    setArrivalMenu(null);
    setStaffViewerVenue(null);
    setContactsOpen(false);
    setSelectedResidentId(null);
    setStreetEncounterOpen(false);
    onSyncResidentWindows?.();

    // 10% chance to see a neighbor strolling along the sidewalks to Mercado or Parque
    if (Math.random() < 0.1) {
      const nowDate = new Date();
      const eligible = residents.filter((r) => {
        if (r.isTouristVisitor) return false;
        if (r.futureHomeHouseId === 'house-1') return false;
        if (r.id === activeOutingResidentIdRef.current) return false;
        if (isResidentOnWorkSchedule(r, nowDate)) return false;
        if (getResidentParkStatus(r, nowDate) === 'at_cart') return false;
        return CITY_HOUSES.some((h) => h.id === r.futureHomeHouseId && !h.isPlayerHouse);
      });
      if (eligible.length > 0) {
        const chosen = eligible[Math.floor(Math.random() * eligible.length)];
        const homeHouse = CITY_HOUSES.find((h) => h.id === chosen.futureHomeHouseId);
        const destination: 'mercado' | 'parque' = Math.random() < 0.5 ? 'parque' : 'mercado';
        const targetLm = CITY_LANDMARKS.find((l) => l.id === destination);
        if (homeHouse && targetLm) {
          const origin = snapToSidewalkPoint({ x: homeHouse.doorX, y: homeHouse.doorY }, true);
          const initialWalker: StreetWalkerState = {
            residentId: chosen.id,
            x: origin.x,
            y: origin.y,
            lookX: 0,
            lookY: 1,
            walkCycle: 0,
            phase: 'walking_out',
            destination,
            homeHouse,
            waypoints: findCitySidewalkPath(origin, { x: targetLm.doorX, y: targetLm.doorY }),
            pauseUntilMs: 0,
            busyBubble: null,
          };
          streetWalkerRef.current = initialWalker;
          setStreetWalker(initialWalker);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, onSyncResidentWindows]);

  useEffect(() => {
    setDoorKnockFeedback(null);
    if (selectedHouse) {
      onSyncResidentWindows?.();
    }
  }, [selectedHouse, onSyncResidentWindows]);

  useEffect(() => {
    if (!isWorking) return;
    waypointsRef.current = [];
    pendingActionRef.current = null;
    isWalkingRef.current = false;
    setWalkingTarget(null);
  }, [isWorking]);

  const startWalkToAction = useCallback((action: WalkAction) => {
    setSelectedHouse(null);
    setArrivalMenu(null);

    if (propsRef.current.isWorking) {
      if (action.kind === 'home') {
        propsRef.current.onGoHome();
      } else if (action.kind === 'house') {
        setSelectedHouse(action.house);
      } else if (action.kind !== 'stroll') {
        setArrivalMenu(action);
      }
      return;
    }

    const cur = petPosRef.current;
    const targetPt = snapToSidewalkPoint({ x: action.doorX, y: action.doorY }, true);
    const dist = Math.hypot(targetPt.x - cur.x, targetPt.y - cur.y);

    if (dist <= 6) {
      petPosRef.current = targetPt;
      propsRef.current.onPetMapPosChange?.(targetPt, resolvePlaceIdForAction(action));
      if (action.kind === 'home') {
        propsRef.current.onGoHome();
      } else if (action.kind === 'house') {
        setSelectedHouse(action.house);
      } else if (action.kind !== 'stroll') {
        setArrivalMenu(action);
      }
      return;
    }

    waypointsRef.current = findCitySidewalkPath(cur, targetPt);
    pendingActionRef.current = { ...action, doorX: targetPt.x, doorY: targetPt.y };
    isWalkingRef.current = true;
    camRef.current.follow = true;
    setWalkingTarget(pendingActionRef.current);
  }, []);

  const handleHouseClick = useCallback(
    (house: CityHouse) => {
      if (house.isPlayerHouse) {
        startWalkToAction({
          kind: 'home',
          label: 'Sua Casa',
          doorX: house.doorX,
          doorY: house.doorY,
        });
        return;
      }
      startWalkToAction({
        kind: 'house',
        label: `Casa ${house.number}`,
        doorX: house.doorX,
        doorY: house.doorY,
        house,
      });
    },
    [startWalkToAction]
  );

  const handleLandmarkClick = useCallback(
    (landmark: CityLandmark) => {
      if (landmark.id === 'mercado') {
        startWalkToAction({
          kind: 'mercado',
          label: landmark.shortTitle,
          doorX: landmark.doorX,
          doorY: landmark.doorY,
        });
        return;
      }
      if (landmark.id === 'cafeteria') {
        startWalkToAction({
          kind: 'cafeteria',
          label: landmark.shortTitle,
          doorX: landmark.doorX,
          doorY: landmark.doorY,
        });
        return;
      }
      if (landmark.id === 'loja_moveis') {
        startWalkToAction({
          kind: 'loja_moveis',
          label: landmark.shortTitle,
          doorX: landmark.doorX,
          doorY: landmark.doorY,
        });
        return;
      }
      if (landmark.id === 'loja_instrumentos') {
        startWalkToAction({
          kind: 'loja_instrumentos',
          label: landmark.shortTitle,
          doorX: landmark.doorX,
          doorY: landmark.doorY,
        });
        return;
      }
      if (landmark.id === 'parque') {
        startWalkToAction({
          kind: 'park',
          label: landmark.shortTitle,
          doorX: landmark.doorX,
          doorY: landmark.doorY,
        });
        return;
      }
      if (landmark.workContext) {
        startWalkToAction({
          kind: 'work',
          label: landmark.shortTitle,
          doorX: landmark.doorX,
          doorY: landmark.doorY,
          workContext: landmark.workContext,
        });
      }
    },
    [startWalkToAction]
  );

  // Full 60fps City Scene canvas loop (sidewalk movement, passing neighbors, lighting & weather)
  useEffect(() => {
    if (!isOpen) return;
    let rafId = 0;
    let lastTs = performance.now();

    const triggerArrival = (action: WalkAction) => {
      pendingActionRef.current = null;
      isWalkingRef.current = false;
      setWalkingTarget(null);
      const arrivedPos = { x: action.doorX, y: action.doorY };
      petPosRef.current = arrivedPos;
      propsRef.current.onPetMapPosChange?.(arrivedPos, resolvePlaceIdForAction(action));

      if (action.kind === 'home') {
        propsRef.current.onGoHome();
      } else if (action.kind === 'house') {
        setSelectedHouse(action.house);
      } else if (action.kind !== 'stroll') {
        setArrivalMenu(action);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const timeSec = now / 1000;

      // 1. Advance pet along sidewalk/crosswalk path
      if (isWalkingRef.current) {
        const queue = waypointsRef.current;
        if (queue.length === 0) {
          const done = pendingActionRef.current;
          if (done) triggerArrival(done);
        } else {
          const cur = petPosRef.current;
          const next = queue[0];
          const dx = next.x - cur.x;
          const dy = next.y - cur.y;
          const dist = Math.hypot(dx, dy);
          const step = MAP_WALK_SPEED_PX_PER_SEC * dt;
          if (dist > 0.01) {
            petLookRef.current = { x: dx / dist, y: dy / dist };
          }
          petWalkCycleRef.current += dt * 9.5;
          if (dist <= step) {
            petPosRef.current = { x: next.x, y: next.y };
            queue.shift();
            if (queue.length === 0 && pendingActionRef.current) {
              triggerArrival(pendingActionRef.current);
            }
          } else {
            petPosRef.current = {
              x: cur.x + (dx / dist) * step,
              y: cur.y + (dy / dist) * step,
            };
          }
        }
      }

      // 2. Advance passing neighbor strictly along sidewalks/crosswalks
      const walker = streetWalkerRef.current;
      if (walker && walker.phase !== 'paused_for_encounter') {
        if (walker.phase === 'at_mercado') {
          if (Date.now() >= walker.pauseUntilMs) {
            const returnPath = findCitySidewalkPath(
              { x: walker.x, y: walker.y },
              { x: walker.homeHouse.doorX, y: walker.homeHouse.doorY }
            );
            const nextState: StreetWalkerState = {
              ...walker,
              phase: 'returning',
              waypoints: returnPath,
            };
            streetWalkerRef.current = nextState;
            setStreetWalker(nextState);
          }
        } else if (walker.waypoints.length === 0) {
          if (walker.phase === 'walking_out' && walker.destination === 'mercado') {
            const nextState: StreetWalkerState = {
              ...walker,
              phase: 'at_mercado',
              pauseUntilMs: Date.now() + 6000,
            };
            streetWalkerRef.current = nextState;
            setStreetWalker(nextState);
          } else if (walker.phase === 'walking_out' && walker.destination === 'parque') {
            const arrivedId = walker.residentId;
            streetWalkerRef.current = null;
            setStreetWalker(null);
            propsRef.current.onNeighborReachedPark?.(arrivedId);
          } else {
            streetWalkerRef.current = null;
            setStreetWalker(null);
          }
        } else {
          const nextPt = walker.waypoints[0];
          const dx = nextPt.x - walker.x;
          const dy = nextPt.y - walker.y;
          const dist = Math.hypot(dx, dy);
          const step = STREET_WALKER_SPEED_PX_PER_SEC * dt;
          if (dist > 0.01) {
            walker.lookX = dx / dist;
            walker.lookY = dy / dist;
          }
          walker.walkCycle += dt * 7.5;
          if (dist <= step) {
            walker.x = nextPt.x;
            walker.y = nextPt.y;
            walker.waypoints.shift();
          } else {
            walker.x += (dx / dist) * step;
            walker.y += (dy / dist) * step;
          }
        }
      }

      // 3. Render City Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const vw = canvas.clientWidth || canvas.getBoundingClientRect().width;
        const vh = canvas.clientHeight || canvas.getBoundingClientRect().height;
        const dpr = window.devicePixelRatio || 1;
        const targetW = Math.max(1, Math.round(vw * dpr));
        const targetH = Math.max(1, Math.round(vh * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          const cam = camRef.current;
          cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 10);

          const baseFitScale = Math.max(0.75, Math.min(vw / 1080, vh / 680));
          const effZoom = baseFitScale * cam.zoom;

          if (cam.follow) {
            cam.x += (petPosRef.current.x - cam.x) * Math.min(1, dt * 6);
            cam.y += (petPosRef.current.y - cam.y) * Math.min(1, dt * 6);
          }

          const halfVisW = vw / (2 * effZoom);
          const halfVisH = vh / (2 * effZoom);
          if (halfVisW * 2 >= CITY_WORLD_WIDTH) {
            cam.x = CITY_WORLD_WIDTH / 2;
          } else {
            cam.x = Math.max(halfVisW, Math.min(CITY_WORLD_WIDTH - halfVisW, cam.x));
          }
          if (halfVisH * 2 >= CITY_WORLD_HEIGHT) {
            cam.y = CITY_WORLD_HEIGHT / 2;
          } else {
            cam.y = Math.max(halfVisH, Math.min(CITY_WORLD_HEIGHT - halfVisH, cam.y));
          }

          const visLeft = cam.x - halfVisW;
          const visTop = cam.y - halfVisH;
          const visWidth = halfVisW * 2;
          const visHeight = halfVisH * 2;
          const extLeft = Math.min(-420, visLeft - 80);
          const extTop = Math.min(-420, visTop - 80);
          const extRight = Math.max(CITY_WORLD_WIDTH + 420, visLeft + visWidth + 80);
          const extBottom = Math.max(CITY_WORLD_HEIGHT + 420, visTop + visHeight + 80);
          const extW = extRight - extLeft;
          const extH = extBottom - extTop;

          const lighting = getSceneLightingProfile(
            propsRef.current.timeOfDay,
            propsRef.current.weather,
            new Date()
          );

          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.fillStyle = '#68B252';
          ctx.fillRect(0, 0, vw, vh);

          ctx.save();
          ctx.translate(vw / 2, vh / 2);
          ctx.scale(effZoom, effZoom);
          ctx.translate(-cam.x, -cam.y);

          // A. Extended Neighborhood Grass Ground (edge-to-edge full screen, zero empty gutters)
          const groundGrad = ctx.createLinearGradient(0, 0, 0, CITY_WORLD_HEIGHT);
          groundGrad.addColorStop(0, '#80C86B');
          groundGrad.addColorStop(0.5, '#76BE60');
          groundGrad.addColorStop(1, '#68B252');
          ctx.fillStyle = groundGrad;
          ctx.fillRect(extLeft, extTop, extW, extH);

          // Subtle outer grass meadow patches & east park lawn continuation
          ctx.fillStyle = '#75BD5F';
          drawRoundedRectPath(ctx, 1108, 130, Math.max(380, extRight - 1108 + 40), 636, 28);
          ctx.fill();
          for (const patch of [
            { x: -190, y: 120, rx: 140, ry: 72 },
            { x: -160, y: 440, rx: 120, ry: 90 },
            { x: -170, y: 770, rx: 135, ry: 78 },
            { x: 260, y: -120, rx: 170, ry: 68 },
            { x: 860, y: -130, rx: 190, ry: 72 },
            { x: 280, y: 1020, rx: 180, ry: 74 },
            { x: 880, y: 1030, rx: 185, ry: 76 },
            { x: 1580, y: 310, rx: 140, ry: 110 },
            { x: 1580, y: 650, rx: 150, ry: 105 },
          ]) {
            ctx.fillStyle = 'rgba(137, 206, 115, 0.55)';
            ctx.beginPath();
            ctx.ellipse(patch.x, patch.y, patch.rx, patch.ry, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Subtle neighborhood block turf & central plaza paving
          ctx.fillStyle = '#89CE73';
          drawRoundedRectPath(ctx, 146, 318, 360, 248, 22);
          ctx.fill();
          drawRoundedRectPath(ctx, 618, 318, 372, 248, 22);
          ctx.fill();

          // Cute cobblestone mini-plazas inside West & East blocks
          for (const plaza of [
            { cx: 184, cy: 486, rx: 40, ry: 28 },
            { cx: 662, cy: 494, rx: 42, ry: 28 },
          ]) {
            ctx.fillStyle = '#E6DEC8';
            ctx.beginPath();
            ctx.ellipse(plaza.cx, plaza.cy, plaza.rx, plaza.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#C9BCA0';
            ctx.lineWidth = 1.6;
            ctx.stroke();
            // Small fountain circle
            ctx.fillStyle = '#7DD3FC';
            ctx.beginPath();
            ctx.arc(plaza.cx, plaza.cy, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#0284C7';
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }

          // B0. Visual outer street sidewalk continuations (sidewalk-only walking stays inside central graph)
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          const outerSidewalkStubs: Array<[number, number, number, number]> = [
            // Rua das Flores West extension sidewalks
            [extLeft, 214, 46, 214],
            [extLeft, 310, 46, 310],
            // Rua do Comércio West extension sidewalks
            [extLeft, 574, 46, 574],
            [extLeft, 670, 46, 670],
            // Av. Central North extension sidewalks
            [514, extTop, 514, 56],
            [610, extTop, 610, 56],
            // Av. Central South extension sidewalks
            [514, 842, 514, extBottom],
            [610, 842, 610, extBottom],
          ];
          ctx.strokeStyle = '#C5BAA4';
          ctx.lineWidth = 34;
          for (const [x1, y1, x2, y2] of outerSidewalkStubs) {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }
          ctx.strokeStyle = '#ECE4D3';
          ctx.lineWidth = 28;
          for (const [x1, y1, x2, y2] of outerSidewalkStubs) {
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }

          // B. Concrete Sidewalks (all walkable non-crosswalk edges)
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          // Outer curb shadow/border
          ctx.strokeStyle = '#C5BAA4';
          ctx.lineWidth = 34;
          for (const edge of CITY_SIDEWALK_EDGES) {
            if (edge.isCrosswalk) continue;
            const a = SIDEWALK_NODE_BY_ID.get(edge.a);
            const b = SIDEWALK_NODE_BY_ID.get(edge.b);
            if (!a || !b) continue;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
          // Inner warm concrete sidewalk surface
          ctx.strokeStyle = '#ECE4D3';
          ctx.lineWidth = 28;
          for (const edge of CITY_SIDEWALK_EDGES) {
            if (edge.isCrosswalk) continue;
            const a = SIDEWALK_NODE_BY_ID.get(edge.a);
            const b = SIDEWALK_NODE_BY_ID.get(edge.b);
            if (!a || !b) continue;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
          // Subtle sidewalk paver seams
          ctx.strokeStyle = 'rgba(175, 162, 140, 0.45)';
          ctx.lineWidth = 1.2;
          for (const edge of CITY_SIDEWALK_EDGES) {
            if (edge.isCrosswalk) continue;
            const a = SIDEWALK_NODE_BY_ID.get(edge.a);
            const b = SIDEWALK_NODE_BY_ID.get(edge.b);
            if (!a || !b) continue;
            const segLen = Math.hypot(b.x - a.x, b.y - a.y);
            const steps = Math.floor(segLen / 28);
            const ux = (b.x - a.x) / (segLen || 1);
            const uy = (b.y - a.y) / (segLen || 1);
            for (let s = 1; s < steps; s++) {
              const px = a.x + ux * s * 28;
              const py = a.y + uy * s * 28;
              ctx.beginPath();
              ctx.moveTo(px - uy * 12, py + ux * 12);
              ctx.lineTo(px + uy * 12, py - ux * 12);
              ctx.stroke();
            }
          }

          // C. Asphalt Streets (CITY_ROAD_BANDS + outer street stubs extending off-screen)
          const extendedRoadStubs = [
            // Rua das Flores West stub
            { x: extLeft, y: 230, w: 72 - extLeft, h: 64 },
            // Rua do Comércio West stub
            { x: extLeft, y: 590, w: 72 - extLeft, h: 64 },
            // Av. Central North stub
            { x: 528, y: extTop, w: 68, h: 52 - extTop },
            // Av. Central South stub
            { x: 528, y: 850, w: 68, h: extBottom - 850 },
          ];
          for (const stub of extendedRoadStubs) {
            ctx.fillStyle = '#2E3440';
            ctx.fillRect(stub.x - 2, stub.y - 2, stub.w + 4, stub.h + 4);
          }
          for (const road of CITY_ROAD_BANDS) {
            ctx.fillStyle = '#2E3440';
            drawRoundedRectPath(ctx, road.x - 2, road.y - 2, road.w + 4, road.h + 4, 8);
            ctx.fill();
          }
          for (const stub of extendedRoadStubs) {
            ctx.fillStyle = '#434B59';
            ctx.fillRect(stub.x, stub.y, stub.w, stub.h);
          }
          for (const road of CITY_ROAD_BANDS) {
            ctx.fillStyle = '#434B59';
            drawRoundedRectPath(ctx, road.x, road.y, road.w, road.h, 6);
            ctx.fill();
          }

          // Dashed yellow lane dividers (extended smoothly into stubs)
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
          ctx.lineWidth = 2.6;
          ctx.setLineDash([14, 12]);
          ctx.beginPath();
          // Rua das Flores centerline + west stub
          ctx.moveTo(extLeft, 262);
          ctx.lineTo(1044, 262);
          // Rua do Comércio centerline + west stub
          ctx.moveTo(extLeft, 622);
          ctx.lineTo(1044, 622);
          // Rua Oeste centerline
          ctx.moveTo(92, 262);
          ctx.lineTo(92, 622);
          // Av. Central centerline + north/south stubs
          ctx.moveTo(562, extTop);
          ctx.lineTo(562, extBottom);
          // Alameda do Parque centerline
          ctx.moveTo(1044, 262);
          ctx.lineTo(1044, 622);
          ctx.stroke();
          ctx.setLineDash([]);

          // D. Crisp Zebra Crosswalks (CITY_CROSSWALKS)
          for (const cw of CITY_CROSSWALKS) {
            ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
            if (cw.orientation === 'v') {
              // Crossing horizontal street (north <-> south)
              const midX = cw.x1;
              const yMin = Math.min(cw.y1, cw.y2) + 18;
              const yMax = Math.max(cw.y1, cw.y2) - 18;
              const bandH = yMax - yMin;
              for (const sx of [-12, -4, 4, 12]) {
                drawRoundedRectPath(ctx, midX + sx - 2.5, yMin, 5, bandH, 1.5);
                ctx.fill();
              }
            } else {
              // Crossing vertical street (west <-> east)
              const midY = cw.y1;
              const xMin = Math.min(cw.x1, cw.x2) + 16;
              const xMax = Math.max(cw.x1, cw.x2) - 16;
              const bandW = xMax - xMin;
              for (const sy of [-12, -4, 4, 12]) {
                drawRoundedRectPath(ctx, xMin, midY + sy - 2.5, bandW, 5, 1.5);
                ctx.fill();
              }
            }
          }

          // Street name signs cleanly painted on asphalt
          ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
          ctx.font = 'bold 10px "Quicksand", "Nunito", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('RUA DAS FLORES', 300, 252);
          ctx.fillText('RUA DAS FLORES', 820, 252);
          ctx.fillText('RUA DO COMÉRCIO', 300, 612);
          ctx.fillText('RUA DO COMÉRCIO', 820, 612);

          // E. Rain Puddles along streets/sidewalks
          if (propsRef.current.weather === 'rainy') {
            for (const p of PUDDLE_SPOTS) {
              ctx.fillStyle = 'rgba(125, 211, 252, 0.34)';
              ctx.beginPath();
              ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
              ctx.fill();
              const rip = ((timeSec * 1.3 + p.x * 0.01) % 1) * p.rx * 0.75;
              ctx.strokeStyle = 'rgba(224, 242, 254, 0.45)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.ellipse(p.x, p.y, rip, rip * 0.36, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          }

          // F. Houses & Landmarks
          const litWindows = lighting.lampIntensity > 0.15;
          const cafeOpen = isCafeteriaEventOpen(Date.now());
          const hovered = hoveredTargetRef.current;

          const cp = propsRef.current.careerProgress;
          for (const lm of CITY_LANDMARKS) {
            const isHov = Boolean(hovered?.kind === 'landmark' && hovered.id === lm.id);
            let vacancyBadge: { text: string; bg: string; border: string; fg: string } | null = null;
            if (cp && lm.workContext) {
              const estId = lm.workContext as CityWorkplaceEstablishmentId;
              if (cp.activeEmployment?.establishmentId === estId) {
                vacancyBadge = {
                  text: '💼 Seu Emprego',
                  bg: '#E0F2FE',
                  border: '#0284C7',
                  fg: '#075985',
                };
              }
            }
            drawLandmarkOnCanvas(ctx, lm, {
              isSelectedTarget: false,
              isHovered: isHov,
              litWindows,
              cafeteriaOpen: cafeOpen,
              vacancyBadge,
              timeSec,
            });
          }

          for (const h of CITY_HOUSES) {
            const isHov = Boolean(hovered?.kind === 'house' && hovered.id === h.id);
            drawCityHouseOnCanvas(ctx, h, {
              isSelectedTarget: false,
              isHovered: isHov,
              litWindows,
              timeSec,
            });
          }

          // G. Trees (neighborhood + decorative outer meadow perimeter) & Streetlamps
          for (const t of CITY_TREES) {
            drawTree(ctx, t.x, t.y, t.scale, t.variant ?? 0, timeSec);
          }
          for (const ot of [
            { x: -75, y: 110, scale: 1.02, variant: 0 },
            { x: -115, y: 390, scale: 0.96, variant: 1 },
            { x: -85, y: 760, scale: 1.05, variant: 2 },
            { x: 180, y: -80, scale: 1.04, variant: 1 },
            { x: 430, y: -95, scale: 0.94, variant: 0 },
            { x: 740, y: -85, scale: 1.02, variant: 2 },
            { x: 1080, y: -75, scale: 1.06, variant: 1 },
            { x: 220, y: 970, scale: 1.04, variant: 2 },
            { x: 450, y: 985, scale: 0.95, variant: 1 },
            { x: 760, y: 975, scale: 1.06, variant: 0 },
            { x: 1120, y: 965, scale: 1.02, variant: 2 },
            { x: 1515, y: 190, scale: 1.08, variant: 0 },
            { x: 1545, y: 440, scale: 1.12, variant: 1 },
            { x: 1525, y: 700, scale: 1.05, variant: 2 },
          ]) {
            drawTree(ctx, ot.x, ot.y, ot.scale, ot.variant, timeSec);
          }
          for (const lamp of CITY_LAMPS) {
            ctx.fillStyle = '#334155';
            ctx.fillRect(lamp.x - 1.5, lamp.y - 16, 3, 18);
            ctx.fillStyle = litWindows ? '#FEF08A' : '#CBD5E1';
            ctx.beginPath();
            ctx.arc(lamp.x, lamp.y - 18, 4, 0, Math.PI * 2);
            ctx.fill();
          }

          // I. Passing Neighbor on sidewalks
          const activeWalker = streetWalkerRef.current;
          if (activeWalker) {
            const wRes = propsRef.current.residents.find((r) => r.id === activeWalker.residentId);
            if (wRes) {
              const movingNow =
                activeWalker.phase === 'walking_out' || activeWalker.phase === 'returning';
              drawPetResident({
                ctx,
                x: activeWalker.x,
                y: activeWalker.y,
                appearance: wRes.appearance,
                isVendorOnDuty: false,
                timeSec,
                walkCycle: activeWalker.walkCycle,
                isMoving: movingNow,
                scale: 0.72,
                isHighlighted: hovered?.kind === 'walker',
                highlightColor: '#059669',
                lookX: activeWalker.lookX,
                lookY: activeWalker.lookY,
              });

              const walkerLabel = `${wRes.hasMet ? wRes.name : 'Vizinho'} · ${
                activeWalker.phase === 'at_mercado'
                  ? '🛒'
                  : activeWalker.phase === 'returning'
                    ? '🏠'
                    : activeWalker.destination === 'parque'
                      ? '🌳'
                      : '🛒'
              }`;
              ctx.fillStyle = 'rgba(6, 95, 70, 0.94)';
              const wLabelW = Math.max(58, walkerLabel.length * 5.6 + 12);
              drawRoundedRectPath(
                ctx,
                activeWalker.x - wLabelW / 2,
                activeWalker.y + 15,
                wLabelW,
                16,
                7
              );
              ctx.fill();
              ctx.fillStyle = '#FFFFFF';
              ctx.font = 'bold 9.2px "Quicksand", "Nunito", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(walkerLabel, activeWalker.x, activeWalker.y + 23.5);

              if (activeWalker.busyBubble) {
                const bw = Math.max(120, activeWalker.busyBubble.length * 5.8 + 18);
                ctx.fillStyle = '#FFFFFF';
                ctx.strokeStyle = '#F59E0B';
                ctx.lineWidth = 2;
                drawRoundedRectPath(
                  ctx,
                  activeWalker.x - bw / 2,
                  activeWalker.y - 52,
                  bw,
                  22,
                  9
                );
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#2B2520';
                ctx.font = 'bold 9.8px "Quicksand", "Nunito", sans-serif';
                ctx.fillText(activeWalker.busyBubble, activeWalker.x, activeWalker.y - 40.5);
              }
            }
          }

          // J. Player Pet on sidewalk (hidden while on shift)
          if (!propsRef.current.isWorking) {
            drawPetCharacter({
              ctx,
              x: petPosRef.current.x,
              y: petPosRef.current.y,
              appearance: propsRef.current.avatarAppearance,
              timeSec,
              scale: 0.76,
              walkCycle: petWalkCycleRef.current,
              isMoving: isWalkingRef.current,
              isHappyEyes: isWalkingRef.current,
              lookX: petLookRef.current.x,
              lookY: petLookRef.current.y,
            });
            const tagW = Math.max(46, propsRef.current.petName.length * 6.2 + 14);
            ctx.fillStyle = 'rgba(43, 37, 32, 0.92)';
            drawRoundedRectPath(
              ctx,
              petPosRef.current.x - tagW / 2,
              petPosRef.current.y + 16,
              tagW,
              16,
              7
            );
            ctx.fill();
            ctx.fillStyle = '#FAF7F2';
            ctx.font = 'bold 9.5px "Quicksand", "Nunito", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(propsRef.current.petName, petPosRef.current.x, petPosRef.current.y + 24.5);
          }

          // K. Time-of-Day & Weather Atmosphere Overlay across entire extended viewport
          if (lighting.sunWashColor) {
            ctx.fillStyle = lighting.sunWashColor;
            ctx.fillRect(extLeft, extTop, extW, extH);
          }
          if (lighting.showDaytimeSunbeams && lighting.sunShaftAlpha > 0) {
            ctx.save();
            const beamGrad = ctx.createLinearGradient(0, extTop, 560, extBottom);
            beamGrad.addColorStop(0, `rgba(255, 250, 210, ${lighting.sunShaftAlpha.toFixed(2)})`);
            beamGrad.addColorStop(1, 'rgba(255, 250, 210, 0)');
            ctx.fillStyle = beamGrad;
            for (const bx of [-340, 80, 440, 820, 1140, 1500]) {
              ctx.beginPath();
              ctx.moveTo(bx, extTop);
              ctx.lineTo(bx + 150, extTop);
              ctx.lineTo(bx + 360, extBottom);
              ctx.lineTo(bx + 180, extBottom);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          }
          if (propsRef.current.weather === 'cloudy') {
            ctx.fillStyle = 'rgba(110, 128, 152, 0.14)';
            ctx.fillRect(extLeft, extTop, extW, extH);
            const cloudSpan = Math.max(extW, CITY_WORLD_WIDTH) + 320;
            for (let c = 0; c < 5; c++) {
              const cx = extLeft + ((timeSec * 18 + c * 390) % cloudSpan) - 160;
              const cy = 90 + (c % 3) * 260;
              ctx.fillStyle = 'rgba(22, 34, 48, 0.08)';
              ctx.beginPath();
              ctx.ellipse(cx, cy, 130, 52, 0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          if (lighting.ambientOverlayColor) {
            ctx.fillStyle = lighting.ambientOverlayColor;
            ctx.fillRect(extLeft, extTop, extW, extH);
          }

          // Lit streetlamp cones at dusk & night
          if (lighting.lampIntensity > 0) {
            ctx.save();
            ctx.globalCompositeOperation = 'screen';
            for (const lamp of CITY_LAMPS) {
              const r = 74;
              const grad = ctx.createRadialGradient(lamp.x, lamp.y - 14, 3, lamp.x, lamp.y - 6, r);
              grad.addColorStop(
                0,
                `rgba(255, 232, 158, ${(0.52 * lighting.lampIntensity).toFixed(2)})`
              );
              grad.addColorStop(
                0.45,
                `rgba(253, 212, 116, ${(0.22 * lighting.lampIntensity).toFixed(2)})`
              );
              grad.addColorStop(1, 'rgba(253, 212, 116, 0)');
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(lamp.x, lamp.y - 6, r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Night fireflies in Parque & residential gardens
          if (lighting.showNightFireflies) {
            for (let i = 0; i < FIREFLY_SPOTS.length; i++) {
              const base = FIREFLY_SPOTS[i];
              const fx = base.x + Math.sin(timeSec * 1.4 + i) * 22;
              const fy = base.y + Math.cos(timeSec * 1.8 + i * 2) * 16;
              const alpha = 0.4 + 0.55 * Math.abs(Math.sin(timeSec * 2.5 + i));
              ctx.fillStyle = `rgba(254, 240, 138, ${alpha.toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Rain streaks across extended viewport
          if (propsRef.current.weather === 'rainy') {
            ctx.strokeStyle = 'rgba(203, 230, 255, 0.52)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            const spanW = Math.max(CITY_WORLD_WIDTH, extW);
            const spanH = Math.max(CITY_WORLD_HEIGHT, extH);
            for (const drop of RAIN_DROPS) {
              const dy = extTop + (((drop.y + timeSec * drop.speed) % spanH + spanH) % spanH);
              const dx = extLeft + (((drop.x + timeSec * -95) % spanW + spanW) % spanW);
              ctx.moveTo(dx, dy);
              ctx.lineTo(dx - 5, dy + drop.len);
            }
            ctx.stroke();
          }

          ctx.restore();
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const clientToWorld = (clientX: number, clientY: number): Vec2 => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: CITY_WORLD_WIDTH / 2, y: CITY_WORLD_HEIGHT / 2 };
    const rect = canvas.getBoundingClientRect();
    const vw = rect.width || 1;
    const vh = rect.height || 1;
    const baseFitScale = Math.max(0.75, Math.min(vw / 1080, vh / 680));
    const effZoom = baseFitScale * camRef.current.zoom;
    return {
      x: camRef.current.x + (clientX - rect.left - vw / 2) / effZoom,
      y: camRef.current.y + (clientY - rect.top - vh / 2) / effZoom,
    };
  };

  const hitTestWorld = (
    world: Vec2
  ):
    | { kind: 'walker' }
    | { kind: 'house'; house: CityHouse }
    | { kind: 'landmark'; landmark: CityLandmark }
    | null => {
    const walker = streetWalkerRef.current;
    if (walker && Math.hypot(world.x - walker.x, world.y - walker.y) <= 34) {
      return { kind: 'walker' };
    }
    for (const lm of CITY_LANDMARKS) {
      if (lm.id === 'parque') {
        if (world.x >= 1086 && world.x <= 1424 && world.y >= 130 && world.y <= 766) {
          return { kind: 'landmark', landmark: lm };
        }
      } else if (Math.abs(world.x - lm.x) <= 64 && Math.abs(world.y - lm.y) <= 56) {
        return { kind: 'landmark', landmark: lm };
      }
    }
    for (const h of CITY_HOUSES) {
      const halfW = h.sizeVariant === 'mansao' ? 58 : 50;
      if (Math.abs(world.x - h.x) <= halfW && Math.abs(world.y - h.y) <= 48) {
        return { kind: 'house', house: h };
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    camRef.current.dragging = true;
    camRef.current.dragMoved = false;
    camRef.current.lastClientX = e.clientX;
    camRef.current.lastClientY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (camRef.current.dragging) {
      const dx = e.clientX - camRef.current.lastClientX;
      const dy = e.clientY - camRef.current.lastClientY;
      if (Math.hypot(dx, dy) > 5) {
        camRef.current.dragMoved = true;
        camRef.current.follow = false;
      }
      if (camRef.current.dragMoved && canvas) {
        const rect = canvas.getBoundingClientRect();
        const baseFitScale = Math.max(0.75, Math.min(rect.width / 1080, rect.height / 680));
        const effZoom = baseFitScale * camRef.current.zoom;
        camRef.current.x -= dx / effZoom;
        camRef.current.y -= dy / effZoom;
      }
      camRef.current.lastClientX = e.clientX;
      camRef.current.lastClientY = e.clientY;
      return;
    }

    const world = clientToWorld(e.clientX, e.clientY);
    const hit = hitTestWorld(world);
    hoveredTargetRef.current = !hit
      ? null
      : hit.kind === 'walker'
        ? { kind: 'walker', id: 'walker' }
        : hit.kind === 'house'
          ? { kind: 'house', id: hit.house.id }
          : { kind: 'landmark', id: hit.landmark.id };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDrag = camRef.current.dragMoved;
    camRef.current.dragging = false;
    if (wasDrag) return;

    const world = clientToWorld(e.clientX, e.clientY);
    const hit = hitTestWorld(world);

    if (hit?.kind === 'walker' && streetWalkerRef.current) {
      const sw = streetWalkerRef.current;
      if (sw.busyBubble) return;
      const busy = Math.random() < 0.5;
      if (busy) {
        const hurryLines = [
          'Estou com pressa agora!',
          'Corre que já já fecha!',
          'Depois a gente se fala, tô correndo!',
          'Opa, hoje tô numa correria danada!',
        ];
        const chosenLine = hurryLines[Math.floor(Math.random() * hurryLines.length)];
        setStreetWalker((prev) => (prev ? { ...prev, busyBubble: chosenLine } : null));
        if (busyBubbleTimerRef.current !== null) {
          window.clearTimeout(busyBubbleTimerRef.current);
        }
        busyBubbleTimerRef.current = window.setTimeout(() => {
          setStreetWalker((prev) => (prev ? { ...prev, busyBubble: null } : null));
        }, 2600);
      } else {
        if (sw.phase !== 'paused_for_encounter') {
          pausedFromPhaseRef.current = sw.phase;
        }
        setStreetWalker((prev) =>
          prev ? { ...prev, phase: 'paused_for_encounter', busyBubble: null } : null
        );
        setStreetEncounterOpen(true);
      }
      return;
    }

    if (hit?.kind === 'house') {
      guard(() => handleHouseClick(hit.house))();
      return;
    }

    if (hit?.kind === 'landmark') {
      guard(() => handleLandmarkClick(hit.landmark))();
      return;
    }

    // Free ground click -> walk strictly on sidewalks & zebra crosswalks!
    const sidewalkPt = snapToSidewalkPoint(world, false);
    guard(() =>
      startWalkToAction({
        kind: 'stroll',
        label: 'Calçada',
        doorX: sidewalkPt.x,
        doorY: sidewalkPt.y,
      })
    )();
  };

  const handleZoomIn = () => {
    const next = Number(
      Math.min(MAX_CITY_ZOOM, camRef.current.targetZoom + CITY_ZOOM_STEP).toFixed(2)
    );
    camRef.current.targetZoom = next;
    setCityZoom(next);
  };

  const handleZoomOut = () => {
    const next = Number(
      Math.max(MIN_CITY_ZOOM, camRef.current.targetZoom - CITY_ZOOM_STEP).toFixed(2)
    );
    camRef.current.targetZoom = next;
    setCityZoom(next);
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    const next = Number(
      Math.max(MIN_CITY_ZOOM, Math.min(MAX_CITY_ZOOM, camRef.current.targetZoom + delta)).toFixed(2)
    );
    camRef.current.targetZoom = next;
    setCityZoom(next);
  };

  const cafeteriaEventOpen = isCafeteriaEventOpen(Date.now());

  return (
    <div
      className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#68B252] select-none"
      role="main"
      aria-label="Cidade e Vizinhança"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          camRef.current.dragging = false;
        }}
        onPointerLeave={() => {
          hoveredTargetRef.current = null;
        }}
        onWheel={handleWheel}
        className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Minimal City Overlay: ONLY Voltar para Casa (top-left) and Zoom + / - (top-right) */}
      <div className="pointer-events-none fixed top-0 inset-x-0 z-20 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pt-[calc(0.6rem+env(safe-area-inset-top))] sm:px-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={guard(() => handleHouseClick(PLAYER_HOME))}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-2xl bg-[#2B2520]/95 text-[#FAF7F2] border border-white/15 text-xs font-bold shadow-lg hover:bg-[#3D352E] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
        >
          <Home className="w-4 h-4 shrink-0" />
          <span>Voltar para Casa</span>
        </button>

        <div className="pointer-events-auto inline-flex items-center gap-0.5 bg-[#FAF7F2]/95 backdrop-blur-md border border-[#DFD5C5] rounded-2xl p-1 shadow-lg">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={cityZoom <= MIN_CITY_ZOOM + 0.01}
            aria-label="Diminuir zoom"
            title="Diminuir zoom (-)"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5A4E43] hover:bg-[#EDE4D5] disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Minus className="w-4 h-4" strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={handleZoomIn}
            disabled={cityZoom >= MAX_CITY_ZOOM - 0.01}
            aria-label="Aumentar zoom"
            title="Aumentar zoom (+)"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#5A4E43] hover:bg-[#EDE4D5] disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Neighbor House Arrival Menu (shown ONLY after pet arrives at the selected house) */}
      {selectedHouse && (() => {
        const houseOccupants = residents.filter(
          (r) => r.futureHomeHouseId === selectedHouse.id
        );
        const nowDate = new Date();
        const atHomeNowCount = houseOccupants.filter(
          (r) => getResidentParkStatus(r, nowDate) === 'at_home'
        ).length;
        const houseInfo = households?.[selectedHouse.id];
        const bondType =
          houseInfo?.bondType ?? houseOccupants[0]?.householdBond?.bondType ?? null;
        const allOccupantsMet =
          houseOccupants.length >= 2 && houseOccupants.every((r) => r.hasMet);
        const bondMeta = bondType ? HOUSEHOLD_BOND_META[bondType] : null;
        const bondLabel =
          bondType && houseOccupants.length >= 2
            ? getHouseholdBondLabel(bondType, houseOccupants)
            : null;

        return (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/50 backdrop-blur-[1px]"
            onClick={guardHouseCard((e) => {
              if (e.target === e.currentTarget) setSelectedHouse(null);
            })}
          >
            <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl p-4 sm:p-5 space-y-3.5 flex flex-col overflow-hidden">
              <div className="flex items-start justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3">
                  <div
                    className="w-11 h-11 rounded-2xl border-2 flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: selectedHouse.facadeColor,
                      borderColor: selectedHouse.roofColor,
                    }}
                  >
                    {selectedHouse.ownerType === 'friend_slot' ? (
                      <Users className="w-5 h-5 text-[#2B2520]" />
                    ) : (
                      <Home className="w-5 h-5 text-[#2B2520]" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md bg-[#2B2520] text-[#FAF7F2] text-[10px] font-bold">
                        {selectedHouse.number}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#EFE8DC] text-[#5C5044] text-[10px] font-bold">
                        {selectedHouse.sizeLabel}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#2B2520] mt-1">
                      {selectedHouse.label}
                    </h3>
                    <p className="text-[11px] text-[#6C6054]">
                      {petName} chegou em frente à residência.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={guardHouseCard(() => setSelectedHouse(null))}
                  aria-label="Fechar cartão da casa"
                  className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto space-y-3 pr-0.5">
                <p className="text-xs text-[#5C5044] leading-relaxed">{selectedHouse.hint}</p>

                <div className="rounded-2xl bg-white border border-[#E5DDD0] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 font-bold text-[#2B2520]">
                    <Users className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span>
                      {atHomeNowCount === 0
                        ? '0 pessoas em casa no momento'
                        : atHomeNowCount === 1
                          ? '1 pessoa em casa no momento'
                          : `${atHomeNowCount} pessoas em casa no momento`}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#6C6054] tabular-nums shrink-0">
                    {houseOccupants.length}/{selectedHouse.maxCapacity}{' '}
                    {houseOccupants.length === 1 ? 'morador' : 'moradores'}
                  </span>
                </div>

                {houseOccupants.length >= 2 && (
                  <div
                    className={`rounded-2xl px-3 py-2 text-[11px] border ${
                      allOccupantsMet && bondMeta && bondLabel
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-white border-[#E5DDD0] text-[#6C6054]'
                    }`}
                  >
                    {allOccupantsMet && bondMeta && bondLabel ? (
                      <>
                        <span className="font-bold">
                          {bondMeta.emoji} Vínculo da Casa: {bondLabel}
                        </span>
                        <p className="text-[10.5px] opacity-90 mt-0.5">{bondMeta.description}</p>
                      </>
                    ) : (
                      <span>
                        🔒 Vínculo doméstico oculto até conhecer todos os moradores desta casa (???).
                      </span>
                    )}
                  </div>
                )}

                {houseOccupants.length > 0 ? (
                  <div className="space-y-2">
                    {houseOccupants.map((res) => {
                      const resStatus = getResidentParkStatus(res, nowDate);
                      const resOnCart = isVendorOnCartSchedule(res, nowDate);
                      return (
                        <div
                          key={res.id}
                          className="rounded-2xl bg-white border border-[#E5DDD0] p-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-[#FAF7F2] border border-[#DFD5C5] flex items-center justify-center shrink-0">
                              <ResidentPortrait
                                resident={res}
                                isVendorOnDuty={resOnCart}
                                size={42}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-bold text-[#2B2520] truncate">
                                  {res.hasMet ? res.name : '?????'}
                                </span>
                                {(() => {
                                  const ageInfo = getResidentAgeDisplay(res);
                                  return (
                                    <span
                                      title={ageInfo.detailLabel}
                                      className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-[9.5px] font-bold tabular-nums shrink-0"
                                    >
                                      🎂 {ageInfo.shortLabel}
                                    </span>
                                  );
                                })()}
                              </div>
                              <div
                                className={`text-[10.5px] font-semibold truncate ${
                                  res.hasMet ? 'text-emerald-800' : 'text-[#7A6E61]'
                                }`}
                              >
                                {res.hasMet ? getRelationshipTierLabel(res) : 'Desconhecido'}
                              </div>
                              <div className="text-[10px] text-[#6C6054] truncate">
                                {res.hasMet
                                  ? getResidentStatusLabel(res, resStatus)
                                  : 'Você ainda não conheceu este pet.'}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={guardHouseCard(() => {
                              setSelectedHouse(null);
                              setSelectedResidentId(res.id);
                            })}
                            className="px-2.5 py-1.5 rounded-xl bg-pink-600 text-white text-[11px] font-bold hover:bg-pink-700 cursor-pointer shrink-0"
                          >
                            {res.hasMet ? 'Ficha / Convidar' : 'Abrir Ficha'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : selectedHouse.ownerType === 'npc' ? (
                  <div className="rounded-2xl bg-white border border-[#E5DDD0] px-3 py-2.5 text-[11px] text-[#6C6054]">
                    🏡 Residência sem moradores atribuídos neste save (capacidade para{' '}
                    {selectedHouse.maxCapacity}{' '}
                    {selectedHouse.maxCapacity === 1 ? 'pet' : 'pets'}).
                  </div>
                ) : null}

                {selectedHouse.ownerType === 'friend_slot' && houseOccupants.length === 0 ? (
                  <div className="rounded-2xl bg-[#EFE8DC]/80 border border-[#DFD5C5] px-3.5 py-3 flex items-center gap-2.5 text-xs font-semibold text-[#5C5044]">
                    <Lock className="w-4 h-4 text-[#7A6E61] shrink-0" />
                    <span>🏗️ Lote reservado · Ainda não há moradores nesta residência.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={guardHouseCard(() => {
                        onSyncResidentWindows?.();
                        if (houseOccupants.length === 0) {
                          setDoorKnockFeedback(
                            '🚪 Toc-toc... Casa vazia, sem moradores atribuídos no momento.'
                          );
                          return;
                        }
                        const knownOccupants = houseOccupants.filter((r) => r.hasMet);
                        if (knownOccupants.length === 0) {
                          setDoorKnockFeedback(
                            '🔒 ????? · Você ainda não conheceu este pet. Cumprimente os moradores no Parque Municipal primeiro!'
                          );
                          return;
                        }
                        const checkNow = new Date();
                        const atHomeKnown = knownOccupants.filter(
                          (r) => getResidentParkStatus(r, checkNow) === 'at_home'
                        );
                        if (atHomeKnown.length === 0) {
                          const awaySummary = knownOccupants
                            .map(
                              (r) =>
                                `${r.name} (${getResidentStatusLabel(
                                  r,
                                  getResidentParkStatus(r, checkNow)
                                )})`
                            )
                            .join(' · ');
                          setDoorKnockFeedback(`🚪 Ninguém atendeu agora — ${awaySummary}.`);
                          return;
                        }
                        const houseId = selectedHouse.id;
                        setSelectedHouse(null);
                        setDoorKnockFeedback(null);
                        onVisitNeighborHouse?.(houseId);
                      })}
                      className="w-full py-2.5 px-4 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
                    >
                      <DoorOpen className="w-4 h-4 shrink-0" />
                      <span>🚪 Bater na Porta</span>
                    </button>

                    {doorKnockFeedback && (
                      <div className="rounded-2xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-950 leading-relaxed">
                        {doorKnockFeedback}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={guardHouseCard(() => setSelectedHouse(null))}
                className="w-full py-2.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3B332C] cursor-pointer shrink-0"
              >
                Voltar à Cidade
              </button>
            </div>
          </div>
        );
      })()}

      {/* Contextual Entrance Menu Overlay upon arrival at any City Location */}
      {arrivalMenu &&
        arrivalMenu.kind !== 'home' &&
        arrivalMenu.kind !== 'house' &&
        arrivalMenu.kind !== 'stroll' && (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/50 backdrop-blur-[1px]"
            onClick={guardArrivalMenu((e) => {
              if (e.target === e.currentTarget) setArrivalMenu(null);
            })}
          >
            <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl p-4 sm:p-5 space-y-4 overflow-y-auto">
              {arrivalMenu.kind === 'mercado' && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                        <ShoppingCart className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-[#2B2520]">
                          🛒 Mercadinho do Bairro
                        </h3>
                        <p className="text-xs text-[#6C6054]">
                          {petName} chegou em frente ao mercado. Escolha o que fazer agora:
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                      aria-label="Voltar à cidade"
                      className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {isWorking && (
                    <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] font-semibold text-amber-950">
                      💼 Turno em andamento: você pode consultar itens, estoques e preços, mas compras ficam bloqueadas até o fim do expediente.
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => {
                        setArrivalMenu(null);
                        onOpenShop('mercado', 'food');
                      })}
                      className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer text-left shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShoppingBag className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="font-display font-bold text-sm">
                            🛍️ Entrar no Mercadinho
                          </p>
                          <p className="text-[11px] text-emerald-100">
                            Comidas prontas, ingredientes, livros de receitas e sementes
                          </p>
                        </div>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() => {
                          setArrivalMenu(null);
                          onOpenShop('mercado', 'recipes');
                        })}
                        className="px-3 py-2 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-semibold hover:bg-[#F5EFE6] cursor-pointer"
                      >
                        📖 Ingredientes &amp; Receitas
                      </button>
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() => {
                          setArrivalMenu(null);
                          onOpenShop('mercado', 'seeds');
                        })}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-semibold hover:bg-[#F5EFE6] cursor-pointer"
                      >
                        <Sprout className="w-3.5 h-3.5 text-lime-700" />
                        Sementes {hasGardeningKit ? '' : '(Kit)'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => {
                        onOpenWorkContext('mercado');
                      })}
                      className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer text-left shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Briefcase className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="font-display font-bold text-sm">
                            💼 Carreira &amp; Trabalho
                          </p>
                          <p className="text-[11px] text-amber-100">
                            Vagas disponíveis, turnos e bicos do mercado
                          </p>
                        </div>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() =>
                          setStaffViewerVenue({
                            title: 'Mercadinho do Bairro',
                            venueId: 'mercado',
                          })
                        )}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-bold hover:bg-[#F5EFE6] cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>Funcionários</span>
                      </button>
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                        className="py-2.5 px-3 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E5DDD0] cursor-pointer"
                      >
                        ↩️ Voltar à Cidade
                      </button>
                    </div>
                  </div>
                </>
              )}

              {arrivalMenu.kind === 'loja_moveis' && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-[#2B2520]">
                          🛋️ Loja de Móveis &amp; Ferramentas
                        </h3>
                        <p className="text-xs text-[#6C6054]">
                          {petName} chegou em frente à loja. O que deseja ver primeiro?
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                      aria-label="Voltar à cidade"
                      className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {isWorking && (
                    <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] font-semibold text-amber-950">
                      💼 Turno em andamento: você pode consultar itens, estoques e preços, mas compras ficam bloqueadas até o fim do expediente.
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => {
                        setArrivalMenu(null);
                        onOpenShop('loja_moveis', 'root');
                      })}
                      className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-amber-600 text-white hover:bg-amber-700 transition-colors cursor-pointer text-left shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShoppingBag className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="font-display font-bold text-sm">
                            🛋️ Entrar na Loja de Móveis
                          </p>
                          <p className="text-[11px] text-amber-100">
                            Móveis, eletros, reformas, kits de quintal e acessórios
                          </p>
                        </div>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() => {
                          setArrivalMenu(null);
                          onOpenShop('loja_moveis', 'expansion');
                        })}
                        className="px-3 py-2 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-semibold hover:bg-[#F5EFE6] cursor-pointer"
                      >
                        📐 Ampliação &amp; Pisos
                      </button>
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() => {
                          setArrivalMenu(null);
                          onOpenShop('loja_moveis', 'tools_yard');
                        })}
                        className="px-3 py-2 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-semibold hover:bg-[#F5EFE6] cursor-pointer"
                      >
                        🌱 Kits &amp; Quintal
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                      className="w-full py-2.5 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E5DDD0] cursor-pointer"
                    >
                      ↩️ Voltar à Cidade
                    </button>
                  </div>
                </>
              )}

              {arrivalMenu.kind === 'park' && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 text-xl">
                        🌳
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-[#2B2520]">
                          🌳 Parque Municipal
                        </h3>
                        <p className="text-xs text-[#6C6054]">
                          {petName} chegou ao portão do parque! Lago, ponte, bancos e trilha verde estão abertos.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                      aria-label="Voltar à cidade"
                      className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => {
                        setArrivalMenu(null);
                        onEnterPark();
                      })}
                      className="w-full flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-emerald-700 text-white hover:bg-emerald-800 transition-colors cursor-pointer font-display font-bold text-sm shadow-xs"
                    >
                      🌳 Entrar no Parque
                    </button>
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                      className="w-full py-2.5 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E5DDD0] cursor-pointer"
                    >
                      ↩️ Voltar à Cidade
                    </button>
                  </div>
                </>
              )}

              {arrivalMenu.kind === 'cafeteria' && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0 text-xl">
                        ☕
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-[#2B2520]">
                          ☕ Cafeteria da Esquina
                        </h3>
                        <p className="text-xs text-[#6C6054]">
                          {cafeteriaEventOpen
                            ? 'A janela especial das 18:00 está aberta agora para drinks e lanches!'
                            : 'Cafés artesanais, docinhos e janela especial diária às 18:00.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                      aria-label="Voltar à cidade"
                      className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {cafeteriaEventOpen && (
                    <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-[11px] font-semibold text-amber-950">
                      ☕ Janela especial das 18h aberta no momento! Aproveite o balcão da cafeteria.
                    </div>
                  )}

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => {
                        setArrivalMenu(null);
                        onOpenShop('cafeteria', 'food');
                      })}
                      className="w-full flex items-center justify-center gap-2 p-3.5 rounded-2xl bg-amber-800 text-white hover:bg-amber-900 transition-colors cursor-pointer font-display font-bold text-sm shadow-xs"
                    >
                      ☕ Entrar na Cafeteria &amp; Cardápio
                    </button>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() =>
                          setStaffViewerVenue({
                            title: 'Cafeteria da Esquina',
                            venueId: 'cafeteria',
                            isCafeteria: true,
                          })
                        )}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-bold hover:bg-[#F5EFE6] cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                        <span>Funcionários</span>
                      </button>
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                        className="py-2.5 px-3 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E5DDD0] cursor-pointer"
                      >
                        ↩️ Voltar à Cidade
                      </button>
                    </div>
                  </div>
                </>
              )}

              {arrivalMenu.kind === 'loja_instrumentos' && (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-orange-100 text-orange-800 flex items-center justify-center shrink-0 text-xl">
                        🎸
                      </div>
                      <div>
                        <h3 className="font-display font-bold text-base text-[#2B2520]">
                          🎸 Loja de Instrumentos &amp; Música
                        </h3>
                        <p className="text-xs text-[#6C6054]">
                          {petName} chegou à loja musical. Compre instrumentos ou siga a carreira musical!
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                      aria-label="Voltar à cidade"
                      className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => {
                        setArrivalMenu(null);
                        onOpenShop('loja_instrumentos', 'instruments');
                      })}
                      className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-orange-600 text-white hover:bg-orange-700 transition-colors cursor-pointer text-left shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <ShoppingBag className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="font-display font-bold text-sm">
                            🎸 Entrar na Loja de Instrumentos
                          </p>
                          <p className="text-[11px] text-orange-100">
                            Instrumentos musicais, itens de prática e repertório
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={guardArrivalMenu(() => {
                        onOpenWorkContext('loja_instrumentos');
                      })}
                      className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-indigo-700 text-white hover:bg-indigo-800 transition-colors cursor-pointer text-left shadow-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <Briefcase className="w-5 h-5 shrink-0" />
                        <div>
                          <p className="font-display font-bold text-sm">
                            💼 Carreira Musical
                          </p>
                          <p className="text-[11px] text-indigo-100">
                            Vagas disponíveis, requisitos de nível, turnos e bicos
                          </p>
                        </div>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() =>
                          setStaffViewerVenue({
                            title: 'Loja de Instrumentos & Música',
                            venueId: 'loja_instrumentos',
                          })
                        )}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-bold hover:bg-[#F5EFE6] cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5 text-orange-700 shrink-0" />
                        <span>Funcionários</span>
                      </button>
                      <button
                        type="button"
                        onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                        className="py-2.5 px-3 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E5DDD0] cursor-pointer"
                      >
                        ↩️ Voltar à Cidade
                      </button>
                    </div>
                  </div>
                </>
              )}

              {arrivalMenu.kind === 'work' &&
                (() => {
                  const meta = WORK_CONTEXT_META[arrivalMenu.workContext];
                  const venueId: CityWorkplaceVenueId =
                    arrivalMenu.workContext === 'laboratorio'
                      ? 'laboratorio'
                      : arrivalMenu.workContext === 'prefeitura'
                        ? 'prefeitura'
                        : arrivalMenu.workContext === 'loja_instrumentos'
                          ? 'loja_instrumentos'
                          : 'mercado';
                  return (
                    <>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0 text-xl">
                            {meta.emoji}
                          </div>
                          <div>
                            <h3 className="font-display font-bold text-base text-[#2B2520]">
                              {meta.emoji} {meta.title}
                            </h3>
                            <p className="text-xs text-[#6C6054]">{meta.subtitle}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                          aria-label="Voltar à cidade"
                          className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        <button
                          type="button"
                          onClick={guardArrivalMenu(() => {
                            onOpenWorkContext(arrivalMenu.workContext);
                          })}
                          className="w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-indigo-700 text-white hover:bg-indigo-800 transition-colors cursor-pointer text-left shadow-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <Briefcase className="w-5 h-5 shrink-0" />
                            <div>
                              <p className="font-display font-bold text-sm">
                                💼 Carreira &amp; Trabalho
                              </p>
                              <p className="text-[11px] text-indigo-100">
                                Vagas disponíveis, requisitos, turnos e bicos do local
                              </p>
                            </div>
                          </div>
                        </button>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={guardArrivalMenu(() =>
                              setStaffViewerVenue({
                                title: meta.title,
                                venueId,
                              })
                            )}
                            className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] text-xs font-bold hover:bg-[#F5EFE6] cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                            <span>Funcionários</span>
                          </button>
                          <button
                            type="button"
                            onClick={guardArrivalMenu(() => setArrivalMenu(null))}
                            className="py-2.5 px-3 rounded-xl bg-[#EFE8DC] text-[#2B2520] text-xs font-bold hover:bg-[#E5DDD0] cursor-pointer"
                          >
                            ↩️ Voltar à Cidade
                          </button>
                        </div>
                      </div>
                    </>
                  );
                })()}
            </div>
          </div>
        )}

      {/* Staff Viewer Overlay */}
      {staffViewerVenue && (
        <div
          className="fixed inset-0 z-45 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/55 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Funcionários · ${staffViewerVenue.title}`}
          onClick={guardStaffViewer((e) => {
            if (e.target === e.currentTarget) setStaffViewerVenue(null);
          })}
        >
          <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base text-[#2B2520] truncate">
                    Funcionários &amp; Escala · {staffViewerVenue.title}
                  </h3>
                  <p className="text-[11px] text-[#6C6054] truncate">
                    Conhecidos revelam nome, função e escala; desconhecidos ficam ocultos
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={guardStaffViewer(() => setStaffViewerVenue(null))}
                aria-label="Fechar funcionários"
                className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5">
              {staffViewerVenue.isCafeteria ? (
                (cafeteriaAttendants.length > 0
                  ? cafeteriaAttendants
                  : [
                      {
                        slotIndex: 1 as const,
                        residentId: null,
                        residentName: null,
                        shiftLabel: 'Turno A · Abertura 18h',
                      },
                      {
                        slotIndex: 2 as const,
                        residentId: null,
                        residentName: null,
                        shiftLabel: 'Turno B · Barista Convidado',
                      },
                      {
                        slotIndex: 3 as const,
                        residentId: null,
                        residentName: null,
                        shiftLabel: 'Turno C · Rodízio Noturno',
                      },
                    ]
                ).map((slot) => {
                  const matched = slot.residentId
                    ? residents.find((r) => r.id === slot.residentId) ?? null
                    : null;
                  const nowDate = new Date();
                  const onDuty = matched
                    ? isResidentOnWorkSchedule(matched, nowDate)
                    : false;
                  const isDayOff = matched
                    ? nowDate.getDay() === matched.dayOffWeekday
                    : false;
                  const ageInfo = matched ? getResidentAgeDisplay(matched) : null;
                  return (
                    <div
                      key={slot.slotIndex}
                      className="rounded-2xl bg-white border border-[#E5DDD0] p-3 flex items-center gap-3"
                    >
                      {matched && (
                        <div className="w-11 h-11 rounded-xl bg-[#FAF7F2] border border-[#DFD5C5] flex items-center justify-center shrink-0">
                          <ResidentPortrait resident={matched} isVendorOnDuty={false} size={42} />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-[#2B2520] truncate">
                            Vaga #{slot.slotIndex} ·{' '}
                            {matched ? (matched.hasMet ? matched.name : '?????') : 'Aberta'}
                          </span>
                          {matched && ageInfo && (
                            <span className="px-1.5 py-0.5 rounded bg-[#EFE8DC] text-[#5C5044] text-[10px] font-semibold">
                              {matched.hasMet ? ageInfo.shortLabel : '?'}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#6C6054] mt-0.5 truncate">
                          {matched?.hasMet
                            ? `${slot.shiftLabel} · Folga ${WEEKDAY_SHORT_PT[matched.dayOffWeekday]}`
                            : matched
                              ? 'Você ainda não conheceu este pet.'
                              : slot.shiftLabel}
                        </p>
                        {matched && (
                          <p
                            className={`text-[10.5px] font-semibold mt-0.5 ${
                              onDuty
                                ? 'text-emerald-700'
                                : isDayOff
                                  ? 'text-amber-700'
                                  : 'text-[#7A6E61]'
                            }`}
                          >
                            {!matched.hasMet
                              ? onDuty
                                ? '☕ Em atendimento (???)'
                                : '🔒 Escala oculta (???)'
                              : onDuty
                                ? '☕ No balcão agora'
                                : isDayOff
                                  ? '🏖️ Folga hoje'
                                  : '🏠 Fora do turno'}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (() => {
                const staff = getResidentsForVenue(residents, staffViewerVenue.venueId);
                if (staff.length === 0) {
                  return (
                    <p className="text-xs text-[#6C6054] text-center py-4">
                      Nenhum funcionário escalado neste local no momento.
                    </p>
                  );
                }
                const nowDate = new Date();
                return staff.map((res) => {
                  const onShift = isResidentOnWorkSchedule(res, nowDate);
                  const isDayOff = nowDate.getDay() === res.dayOffWeekday;
                  const ageInfo = getResidentAgeDisplay(res);
                  return (
                    <div
                      key={res.id}
                      className="rounded-2xl bg-white border border-[#E5DDD0] p-3 flex items-center gap-3"
                    >
                      <div className="w-11 h-11 rounded-xl bg-[#FAF7F2] border border-[#DFD5C5] flex items-center justify-center shrink-0">
                        <ResidentPortrait resident={res} isVendorOnDuty={false} size={42} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-xs sm:text-sm text-[#2B2520] truncate">
                            {res.hasMet ? res.name : '?????'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-[#EFE8DC] text-[#5C5044] text-[10px] font-semibold">
                            {res.hasMet ? ageInfo.shortLabel : '?'}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6C6054] mt-0.5 truncate">
                          {res.hasMet
                            ? `${res.workSchedule?.occupationLabel ?? res.futureJobMeta.occupationLabel} · ${res.workSchedule?.scheduleSummary ?? 'Turno regular'} · Folga ${WEEKDAY_SHORT_PT[res.dayOffWeekday]}`
                            : 'Você ainda não conheceu este morador.'}
                        </p>
                        <p
                          className={`text-[10.5px] font-semibold mt-0.5 ${
                            onShift
                              ? 'text-emerald-700'
                              : isDayOff
                                ? 'text-amber-700'
                                : 'text-[#7A6E61]'
                          }`}
                        >
                          {!res.hasMet
                            ? onShift
                              ? '💼 Em atendimento (???)'
                              : '🔒 Escala oculta (???)'
                            : onShift
                              ? '💼 Em turno agora'
                              : isDayOff
                                ? '🏖️ Folga hoje'
                                : '🏠 Fora do turno'}
                        </p>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>

            <div className="px-4 py-3 border-t border-[#E5DDD0] bg-[#F5EFE6] shrink-0">
              <button
                type="button"
                onClick={guardStaffViewer(() => setStaffViewerVenue(null))}
                className="w-full py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3D352E] cursor-pointer"
              >
                Voltar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* City Residents & Contacts Directory Overlay */}
      {contactsOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/50 backdrop-blur-[1px]"
          onClick={guardContacts((e) => {
            if (e.target === e.currentTarget) setContactsOpen(false);
          })}
        >
          <div className="w-full max-w-lg safe-modal-panel bg-[#FAF7F2] border-2 border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#F5EFE6] border-b border-[#E5DDD0] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-pink-600" />
                <div>
                  <h3 className="font-display font-bold text-base text-[#2B2520]">
                    Vizinhos &amp; Contatos (
                    {residents.filter((r) => !r.isTouristVisitor || r.hasMet).length})
                  </h3>
                  <p className="text-[11px] text-[#6C6054]">
                    Veja vínculos, interaja ou convide alguém para Sair / Encontro no Parque!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={guardContacts(() => setContactsOpen(false))}
                aria-label="Fechar contatos"
                className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-4 py-2 bg-[#FAF7F2] border-b border-[#EFE8DC] flex items-center gap-1.5 flex-wrap">
              {(() => {
                const nowDate = new Date();
                const visibleContacts = residents.filter(
                  (r) => !r.isTouristVisitor || r.hasMet
                );
                const metCount = visibleContacts.filter((r) => r.hasMet).length;
                const parkCount = visibleContacts.filter((r) => {
                  const st = getResidentParkStatus(r, nowDate);
                  return st === 'strolling_park' || st === 'at_cart';
                }).length;
                return (
                  <>
                    <button
                      type="button"
                      onClick={guardContacts(() => setContactsFilter('all'))}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                        contactsFilter === 'all'
                          ? 'bg-[#2B2520] text-[#FAF7F2]'
                          : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
                      }`}
                    >
                      Todos ({visibleContacts.length})
                    </button>
                    <button
                      type="button"
                      onClick={guardContacts(() => setContactsFilter('met'))}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                        contactsFilter === 'met'
                          ? 'bg-emerald-700 text-white'
                          : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
                      }`}
                    >
                      Conhecidos ({metCount})
                    </button>
                    <button
                      type="button"
                      onClick={guardContacts(() => setContactsFilter('in_park'))}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer ${
                        contactsFilter === 'in_park'
                          ? 'bg-pink-600 text-white'
                          : 'bg-[#EFE8DC] text-[#5C5044] hover:bg-[#E5DDD0]'
                      }`}
                    >
                      No Parque ({parkCount})
                    </button>
                  </>
                );
              })()}
            </div>

            <div className="p-4 overflow-y-auto space-y-2.5">
              {residents
                .filter((res) => {
                  if (res.isTouristVisitor && !res.hasMet) return false;
                  if (contactsFilter === 'met') return res.hasMet;
                  if (contactsFilter === 'in_park') {
                    const st = getResidentParkStatus(res, new Date());
                    return st === 'strolling_park' || st === 'at_cart';
                  }
                  return true;
                })
                .map((res) => {
                  const nowDate = new Date();
                  const st = getResidentParkStatus(res, nowDate);
                  const onCart = st === 'at_cart' && isVendorOnCartSchedule(res, nowDate);
                  const bonds = res.hasMet ? getComplementaryBonds(res) : [];
                  const houseMeta = CITY_HOUSES.find((h) => h.id === res.futureHomeHouseId);
                  return (
                    <div
                      key={res.id}
                      className="p-3 rounded-2xl bg-white border border-[#E5DDD0] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-[#FAF7F2] border border-[#DFD5C5] flex items-center justify-center shrink-0">
                          <ResidentPortrait
                            resident={res}
                            isVendorOnDuty={onCart}
                            size={46}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-[#2B2520]">
                              {res.hasMet ? res.name : '?????'}
                            </span>
                            <span
                              className={`text-[10.5px] font-semibold ${
                                res.hasMet ? 'text-emerald-800' : 'text-[#7A6E61]'
                              }`}
                            >
                              {res.hasMet ? getRelationshipTierLabel(res) : 'Desconhecido'}
                            </span>
                            {res.hasMet && houseMeta && (
                              <span className="px-1.5 py-0.5 rounded bg-[#EFE8DC] text-[#5C5044] text-[9.5px] font-semibold">
                                🏠 {houseMeta.number}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6C6054] truncate">
                            {res.hasMet
                              ? getResidentStatusLabel(res, st)
                              : 'Você ainda não conheceu este pet.'}
                          </p>
                          {res.hasMet ? (
                            <div className="text-[10px] text-[#7A6E61] mt-0.5 flex flex-wrap gap-2">
                              <span>💛 Amiz: {res.relationship.friendship}</span>
                              <span>💘 Rom: {res.relationship.romance}</span>
                              <span>💢 Atrito: {res.relationship.hostility}</span>
                              {bonds.map((b) => (
                                <span key={b.id} className="font-bold text-[#2B2520]">
                                  {b.emoji} {b.label}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <div className="text-[10px] text-[#8C7E6E] mt-0.5 flex flex-wrap gap-2">
                              <span>💛 Amiz: ???</span>
                              <span>💘 Rom: ???</span>
                              <span>💢 Atrito: ???</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={guardContacts(() => {
                          setSelectedResidentId(res.id);
                        })}
                        className="px-3 py-2 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold hover:bg-[#3D352E] cursor-pointer shrink-0"
                      >
                        Abrir Ficha
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* Resident Relationship Sheet opened from Contacts or Neighbor House */}
      {(() => {
        const activeRes = selectedResidentId
          ? residents.find((r) => r.id === selectedResidentId) ?? null
          : null;
        const activeStatus = activeRes
          ? getResidentParkStatus(activeRes, new Date())
          : null;
        return (
          <ParkResidentModal
            isOpen={Boolean(activeRes)}
            mode="resident"
            presentation="compact"
            resident={activeRes}
            status={activeStatus}
            initialShowMenu={false}
            petName={petName}
            coins={coins}
            hasMarketDiscountBoost={hasMarketDiscountBoost}
            energy={energy}
            careerXp={careerXp}
            isWorking={isWorking}
            workStartTime={workStartTime}
            workDurationMs={workDurationMs}
            workEndTime={workEndTime}
            activeWorkReward={activeWorkReward}
            activeWorkXp={activeWorkXp}
            activeWorkLabel={activeWorkLabel}
            houseTier={houseTier}
            adultMode={adultMode}
            interactionContext="city_map"
            allResidents={residents}
            households={households}
            isOnOutingWithThisResident={
              Boolean(activeOutingResidentId && activeRes?.id === activeOutingResidentId)
            }
            onClose={() => setSelectedResidentId(null)}
            onOpenFullInSocial={(residentId) => {
              setSelectedResidentId(null);
              setContactsOpen(false);
              onOpenResidentInSocial?.(residentId);
            }}
            onGreet={onGreetResident}
            onSocialAction={onSocialAction}
            onInviteOuting={(residentId, mode) => {
              const res = onInviteOuting(residentId, mode);
              if (res.ok) {
                setSelectedResidentId(null);
                setContactsOpen(false);
              }
              return res;
            }}
            onInviteCohabitation={onInviteCohabitation}
            onBuyIceCream={onBuyIceCream}
            onStartIceCreamQuickGig={onStartIceCreamQuickGig}
            onSelectIceCreamWorkGig={onSelectIceCreamWorkGig}
            onAbandonWorkEarly={onAbandonWorkEarly}
          />
        );
      })()}

      {/* Street Encounter Mini-Scene Modal */}
      {(() => {
        const walkerResident = streetWalker
          ? residents.find((r) => r.id === streetWalker.residentId) ?? null
          : null;
        return (
          <StreetEncounterModal
            isOpen={streetEncounterOpen && Boolean(walkerResident)}
            resident={walkerResident}
            petName={petName}
            petAppearance={avatarAppearance}
            timeOfDay={timeOfDay}
            onGreet={onGreetResident}
            onSocialAction={onSocialAction}
            onClose={(reason) => {
              setStreetEncounterOpen(false);
              setStreetWalker((prev) => {
                if (!prev) return null;
                const resumePhase = pausedFromPhaseRef.current;
                const nextPhase =
                  resumePhase === 'at_mercado' && Date.now() >= prev.pauseUntilMs
                    ? 'returning'
                    : resumePhase;
                const nextWaypoints =
                  nextPhase === 'returning' && prev.waypoints.length === 0
                    ? findCitySidewalkPath(
                        { x: prev.x, y: prev.y },
                        { x: prev.homeHouse.doorX, y: prev.homeHouse.doorY }
                      )
                    : prev.waypoints;
                return {
                  ...prev,
                  phase: nextPhase,
                  waypoints: nextWaypoints,
                  busyBubble: reason === 'bored_or_idle' ? 'Até mais, tô indo!' : null,
                };
              });
              if (reason === 'bored_or_idle') {
                if (busyBubbleTimerRef.current !== null) {
                  window.clearTimeout(busyBubbleTimerRef.current);
                }
                busyBubbleTimerRef.current = window.setTimeout(() => {
                  setStreetWalker((prev) => (prev ? { ...prev, busyBubble: null } : null));
                }, 2400);
              }
            }}
          />
        );
      })()}

      <span className="sr-only">
        {hasFishingKit ? 'pesca' : ''}
      </span>
    </div>
  );
};
