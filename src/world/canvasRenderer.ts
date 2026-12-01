import type {
  ArtworkEntry,
  CityResidentAppearance,
  FloorStyleId,
  FurnitureType,
  GardenPlot,
  HouseFloorMap,
  HouseTier,
  MessSpot,
  PetAppearance,
  PetState,
  PlacedFurniture,
  SeedType,
  TimeOfDay,
  TvChannelId,
  Vec2,
  WeatherType,
} from '../types/game';
import {
  canPlaceFurniture,
  DEFAULT_APPEARANCE,
  DEFAULT_ROOM_FLOORS,
  FENCE_RIGHT_X,
  FURNITURE_CATALOG,
  getHouseBounds,
  getWallsForTier,
  getWindowsForTier,
  getZonesForTier,
  HOUSE_MAILBOX,
  isBathFurniture,
  isComputerFurniture,
  isIndoorOnlyFurniture,
  isLampFurniture,
  isNaturalYardDecor,
  isRugFurniture,
  isTvFurniture,
  isYardOnlyFurniture,
  NAV_CELL_SIZE,
  NAV_COLS,
  NAV_ROWS,
  OUTDOOR_TRASH,
  SIDEWALK_END_X,
  SIDEWALK_START_X,
  snapToGridCenter,
  sortFurnitureLayers,
  STATIC_OBSTACLES,
  STREET_START_X,
  WORK_GATE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './mapData';
import {
  isBlockedByUtilityCut,
  isElectricBrokenStyle,
  isWaterBrokenStyle,
} from '../services/lifeSystems';

export interface FloatingNotice {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  timer: number;
  maxTimer: number;
}

export type ParticleKind = 'heart' | 'star' | 'water' | 'dust';

export interface HeartParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  timer: number;
  maxTimer: number;
  kind?: ParticleKind;
}

export interface ScreenApproachRenderState {
  mode: 'tok_tok_idle' | 'approach_no_knock';
  reason?: string;
  startedAtMs: number;
  nowMs: number;
  knockTimestampsMs: number[];
  petAppearance: PetAppearance;
  moodEmotion: PetMoodEmotion;
  isGrumpy: boolean;
  isHappyEyes: boolean;
}

export interface RenderOptions {
  ctx: CanvasRenderingContext2D;
  viewportWidth: number;
  viewportHeight: number;
  cameraX: number;
  cameraY: number;
  zoom: number;
  cameraRotation?: number;
  timeSec: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  pet: PetState;
  furniture: PlacedFurniture[];
  gardenPlots: GardenPlot[];
  activeSeedToPlant: SeedType | null;
  hasGardeningKit?: boolean;
  hoveredPlotId: string | null;
  hoveredGate: boolean;
  petOutInCityLabel?: string | null;
  gateSwingOpen?: boolean;
  hoveredPond?: boolean;
  lakeCooldownMs?: number;
  pondSplashUntil?: number;
  placingType: FurnitureType | null;
  movingFurnitureId?: string | null;
  editDraftPos?: Vec2 | null;
  editingRotation?: 0 | 90 | 180 | 270;
  hoverWorldPos: Vec2 | null;
  canPlaceAtHover: boolean;
  hoveredFurnitureId: string | null;
  selectedFurnitureId: string | null;
  dirtyDishes?: number;
  utilitiesCut?: boolean;
  houseTier?: HouseTier;
  roomFloors?: HouseFloorMap;
  artworks?: ArtworkEntry[];
  messes?: MessSpot[];
  hoveredMessId?: string | null;
  phoneRinging?: boolean;
  indoorPotCooldowns?: Record<string, number>;
  tvActiveChannel?: TvChannelId | null;
  screenApproach?: ScreenApproachRenderState | null;
  hasUnreadDiary?: boolean;
  activeWalkTarget?: { x: number; y: number; emoji?: string } | null;
  queuedWalkTargets?: Array<{ x: number; y: number; emoji: string }>;
  cohabitingPartner?: {
    appearance: CityResidentAppearance;
    name: string;
    x: number;
    y: number;
    walkCycle: number;
    isMoving: boolean;
    lookX: number;
    lookY: number;
    isHighlighted?: boolean;
  } | null;
  visitingGuest?: {
    appearance: CityResidentAppearance;
    name: string;
    x: number;
    y: number;
    walkCycle: number;
    isMoving: boolean;
    lookX: number;
    lookY: number;
    isHighlighted?: boolean;
    isTourist?: boolean;
  } | null;
  unreadMailCount?: number;
  hasUnpaidBill?: boolean;
  hoveredMailbox?: boolean;
  trashIndoorFull?: boolean;
  hoveredOutdoorTrash?: boolean;
  notices: FloatingNotice[];
  hearts: HeartParticle[];
}

function getHungArtSlotsForTier(houseTier: HouseTier): ReadonlyArray<{ x: number; y: number }> {
  if (houseTier === 0) {
    return [
      { x: 420, y: 412 },
      { x: 560, y: 412 },
      { x: 640, y: 412 },
      { x: 780, y: 412 },
    ];
  }
  if (houseTier === 1) {
    return [
      { x: 220, y: 372 },
      { x: 520, y: 372 },
      { x: 680, y: 372 },
      { x: 240, y: 720 },
    ];
  }
  if (houseTier === 2) {
    return [
      { x: 165, y: 488 },
      { x: 495, y: 488 },
      { x: 268, y: 132 },
      { x: 625, y: 132 },
    ];
  }
  return [
    { x: 148, y: 488 },
    { x: 396, y: 488 },
    { x: 268, y: 92 },
    { x: 510, y: 488 },
  ];
}

const svgArtImageCache = new Map<string, { img: HTMLImageElement; ready: boolean; failed: boolean }>();

function getArtworkImage(art: ArtworkEntry): HTMLImageElement | null {
  if (typeof window === 'undefined' || !art.svg) return null;
  const cached = svgArtImageCache.get(art.id);
  if (cached) {
    return cached.ready && !cached.failed ? cached.img : null;
  }
  const img = new Image();
  const entry = { img, ready: false, failed: false };
  svgArtImageCache.set(art.id, entry);
  img.onload = () => {
    entry.ready = true;
  };
  img.onerror = () => {
    entry.failed = true;
  };
  try {
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(art.svg)}`;
    img.src = encoded;
  } catch {
    entry.failed = true;
  }
  return null;
}

function drawHungArtworks(
  ctx: CanvasRenderingContext2D,
  artworks: ArtworkEntry[],
  houseTier: HouseTier = 0
): void {
  const slots = getHungArtSlotsForTier(houseTier);
  const hung = artworks.filter((a) => a.hungOnWall).slice(0, slots.length);
  if (hung.length === 0) return;

  for (let i = 0; i < hung.length; i++) {
    const art = hung[i];
    const slot = slots[i];
    const frameW = 40;
    const frameH = 38;
    const fx = slot.x - frameW / 2;
    const fy = slot.y;

    ctx.save();
    // Hanging string & nail
    ctx.strokeStyle = '#6B5744';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(slot.x - 10, fy);
    ctx.lineTo(slot.x, fy - 5);
    ctx.lineTo(slot.x + 10, fy);
    ctx.stroke();
    ctx.fillStyle = '#4A3A2B';
    ctx.beginPath();
    ctx.arc(slot.x, fy - 5, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Shadow
    ctx.fillStyle = 'rgba(20, 14, 8, 0.22)';
    drawRoundedRect(ctx, fx + 2, fy + 3, frameW, frameH, 4);
    ctx.fill();

    // Wooden frame
    ctx.fillStyle = art.isCollaborative ? '#B45309' : '#7C4D2B';
    drawRoundedRect(ctx, fx, fy, frameW, frameH, 4);
    ctx.fill();
    ctx.strokeStyle = '#4A2E1B';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Matting & inner canvas
    const innerX = fx + 4;
    const innerY = fy + 4;
    const innerW = frameW - 8;
    const innerH = frameH - 8;
    ctx.fillStyle = '#FFFDF9';
    ctx.fillRect(innerX, innerY, innerW, innerH);

    const img = getArtworkImage(art);
    if (img) {
      ctx.drawImage(img, innerX + 1, innerY + 1, innerW - 2, innerH - 2);
    } else {
      ctx.fillStyle = '#FDE68A';
      ctx.fillRect(innerX + 2, innerY + 2, innerW - 4, innerH - 4);
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.arc(slot.x, innerY + innerH / 2, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function shiftHexColor(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = Number.parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + delta));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + delta));
  const b = Math.max(0, Math.min(255, (num & 255) + delta));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return 180;
  const num = Number.parseInt(clean, 16);
  if (Number.isNaN(num)) return 180;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function drawStyledFloorRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: FloorStyleId,
  color: string
): void {
  const lum = getHexLuminance(color);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);

  if (style === 'taco') {
    const plankH = 26;
    const alt = shiftHexColor(color, -7);
    const seam = shiftHexColor(color, -34);
    for (let row = 0, py = y; py < y + h; row++, py += plankH) {
      if (row % 2 === 1) {
        ctx.fillStyle = alt;
        ctx.fillRect(x, py, w, plankH);
      }
      ctx.strokeStyle = seam;
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();
      const offset = (row % 2) * 52;
      for (let px = x + offset; px < x + w; px += 104) {
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + plankH);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  } else if (style === 'porcelanato') {
    const tile = 40;
    const alt = shiftHexColor(color, -8);
    const grout = shiftHexColor(color, -28);
    for (let row = 0, ty = y; ty < y + h; row++, ty += tile) {
      for (let col = 0, tx = x; tx < x + w; col++, tx += tile) {
        if ((row + col) % 2 === 1) {
          ctx.fillStyle = alt;
          ctx.fillRect(tx, ty, tile, tile);
        }
        // Soft glossy corner reflection
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(tx + 3, ty + 3, tile - 14, 4);
      }
    }
    ctx.strokeStyle = grout;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 1;
    for (let ty = y; ty <= y + h; ty += tile) {
      ctx.beginPath();
      ctx.moveTo(x, ty);
      ctx.lineTo(x + w, ty);
      ctx.stroke();
    }
    for (let tx = x; tx <= x + w; tx += tile) {
      ctx.beginPath();
      ctx.moveTo(tx, y);
      ctx.lineTo(tx, y + h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (style === 'marmore') {
    const slab = 64;
    const veinColor = lum < 110 ? shiftHexColor(color, 36) : shiftHexColor(color, -28);
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.28;
    for (let row = 0, sy = y; sy < y + h; row++, sy += slab) {
      for (let col = 0, sx = x; sx < x + w; col++, sx += slab) {
        ctx.beginPath();
        ctx.moveTo(sx + ((row * 17) % 18), sy + 6);
        ctx.bezierCurveTo(
          sx + slab * 0.35,
          sy + slab * 0.45,
          sx + slab * 0.65,
          sy + slab * 0.55,
          sx + slab - 6,
          sy + slab - ((col * 13) % 16)
        );
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.22;
    ctx.strokeStyle = shiftHexColor(color, lum < 110 ? 22 : -22);
    ctx.lineWidth = 1;
    for (let sy = y; sy <= y + h; sy += slab) {
      ctx.beginPath();
      ctx.moveTo(x, sy);
      ctx.lineTo(x + w, sy);
      ctx.stroke();
    }
    for (let sx = x; sx <= x + w; sx += slab) {
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(sx, y + h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (style === 'xadrez') {
    const tile = 36;
    const altColor = lum > 210 ? shiftHexColor(color, -45) : '#F7F3EA';
    for (let row = 0, ty = y; ty < y + h; row++, ty += tile) {
      for (let col = 0, tx = x; tx < x + w; col++, tx += tile) {
        ctx.fillStyle = (row + col) % 2 === 0 ? color : altColor;
        ctx.fillRect(tx, ty, tile, tile);
      }
    }
    ctx.strokeStyle = 'rgba(40, 32, 24, 0.14)';
    ctx.lineWidth = 1;
    for (let ty = y; ty <= y + h; ty += tile) {
      ctx.beginPath();
      ctx.moveTo(x, ty);
      ctx.lineTo(x + w, ty);
      ctx.stroke();
    }
    for (let tx = x; tx <= x + w; tx += tile) {
      ctx.beginPath();
      ctx.moveTo(tx, y);
      ctx.lineTo(tx, y + h);
      ctx.stroke();
    }
  } else if (style === 'cimento') {
    const patchA = shiftHexColor(color, -10);
    const patchB = shiftHexColor(color, 10);
    for (let i = 0; i < 24; i++) {
      const px = x + ((i * 97) % Math.max(40, w - 20));
      const py = y + ((i * 131) % Math.max(40, h - 20));
      ctx.fillStyle = i % 2 === 0 ? patchA : patchB;
      ctx.globalAlpha = 0.28;
      ctx.beginPath();
      ctx.ellipse(px, py, 24 + (i % 16), 14 + (i % 10), i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = shiftHexColor(color, -32);
    for (let i = 0; i < 40; i++) {
      const sx = x + ((i * 67 + 13) % Math.max(20, w));
      const sy = y + ((i * 89 + 7) % Math.max(20, h));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else if (style === 'carpete') {
    const weave = lum < 110 ? 'rgba(255,255,255,0.08)' : 'rgba(60,40,20,0.07)';
    ctx.fillStyle = weave;
    for (let py = y + 4; py < y + h; py += 8) {
      for (let px = x + ((py / 8) % 2) * 4; px < x + w; px += 8) {
        ctx.fillRect(px, py, 2, 2);
      }
    }
    ctx.strokeStyle = shiftHexColor(color, -20);
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 8, y + 8, Math.max(8, w - 16), Math.max(8, h - 16));
    ctx.globalAlpha = 1;
  }
}

function drawFloors(
  ctx: CanvasRenderingContext2D,
  houseTier: HouseTier = 0,
  roomFloors?: HouseFloorMap
): void {
  const hb = getHouseBounds(houseTier);
  // Backyard lawn inside fence
  ctx.fillStyle = '#96C177';
  ctx.fillRect(0, 0, FENCE_RIGHT_X + 6, WORLD_HEIGHT);

  for (let i = 0; i < 42; i++) {
    const gx = ((i * 197 + 53) % (FENCE_RIGHT_X - 90)) + 40;
    const gy = ((i * 313 + 79) % (WORLD_HEIGHT - 80)) + 40;
    if (gx > hb.x - 10 && gx < hb.x + hb.w + 15 && gy > hb.y - 10 && gy < hb.y + hb.h + 15) {
      continue;
    }
    if (gx > 1045 && gx < 1240 && gy > 185 && gy < 340) continue;
    if (gx > 910 && gx < 1280 && gy > 700 && gy < 820) continue;

    ctx.fillStyle = i % 3 === 0 ? '#8BC06B' : '#A1CB84';
    ctx.beginPath();
    ctx.ellipse(gx, gy, 20 + (i % 12), 11 + (i % 7), (i % 5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Exterior concrete sidewalk (calçada) outside the fence
  const sidewalkW = SIDEWALK_END_X - SIDEWALK_START_X;
  ctx.fillStyle = '#E5DEC9';
  ctx.fillRect(SIDEWALK_START_X, 0, sidewalkW, WORLD_HEIGHT);

  // Subtle green verge strip just outside fence posts (broken at gate opening)
  ctx.fillStyle = '#84B465';
  ctx.fillRect(SIDEWALK_START_X, 0, 14, WORK_GATE.y - 44);
  ctx.fillRect(SIDEWALK_START_X, WORK_GATE.y + 44, 14, WORLD_HEIGHT - (WORK_GATE.y + 44));

  // Paving stone joints on sidewalk
  ctx.strokeStyle = 'rgba(138, 126, 108, 0.28)';
  ctx.lineWidth = 1.4;
  for (let sy = 40; sy < WORLD_HEIGHT; sy += 48) {
    ctx.beginPath();
    ctx.moveTo(SIDEWALK_START_X + 14, sy);
    ctx.lineTo(SIDEWALK_END_X - 6, sy);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(SIDEWALK_START_X + 56, 0);
  ctx.lineTo(SIDEWALK_START_X + 56, WORLD_HEIGHT);
  ctx.stroke();

  // Warm stone entry pad connecting Work Gate onto exterior sidewalk
  drawRoundedRect(ctx, SIDEWALK_START_X - 4, WORK_GATE.y - 42, sidewalkW, 84, 6);
  ctx.fillStyle = '#D9CEB8';
  ctx.fill();
  ctx.strokeStyle = 'rgba(138, 126, 108, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Sidewalk outer curb
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(SIDEWALK_END_X - 7, 0, 7, WORLD_HEIGHT);
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(SIDEWALK_END_X - 2, 0, 2, WORLD_HEIGHT);

  // Exterior asphalt street section (trecho de rua)
  const streetW = WORLD_WIDTH - STREET_START_X;
  ctx.fillStyle = '#475569';
  ctx.fillRect(STREET_START_X, 0, streetW, WORLD_HEIGHT);

  // Subtle asphalt grain + gutter shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.fillRect(STREET_START_X, 0, 8, WORLD_HEIGHT);

  // Dashed yellow lane centerline
  ctx.save();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 4;
  ctx.setLineDash([28, 22]);
  ctx.beginPath();
  ctx.moveTo(STREET_START_X + streetW * 0.52, 16);
  ctx.lineTo(STREET_START_X + streetW * 0.52, WORLD_HEIGHT - 16);
  ctx.stroke();
  ctx.restore();

  // Zebra crosswalk in front of the house gate
  for (let row = 0; row < 5; row++) {
    drawRoundedRect(
      ctx,
      STREET_START_X + 16,
      WORK_GATE.y - 34 + row * 15,
      streetW - 30,
      8,
      2
    );
    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.fill();
  }

  // Sidewalk streetlamp poles along outer curb
  const streetLampYs = [240, 520, 780];
  for (const ly of streetLampYs) {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(SIDEWALK_END_X - 16, ly + 8, 9, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(SIDEWALK_END_X - 16, ly + 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(SIDEWALK_END_X - 16, ly + 4);
    ctx.lineTo(SIDEWALK_END_X - 16, ly - 18);
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(SIDEWALK_END_X - 16, ly - 20, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Backyard wooden fence clearly enclosing the quintal (with opening at Work Gate y=476..564)
  ctx.strokeStyle = '#8B6240';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(36, 36);
  ctx.lineTo(FENCE_RIGHT_X, 36);
  ctx.lineTo(FENCE_RIGHT_X, WORK_GATE.y - 44);
  ctx.moveTo(FENCE_RIGHT_X, WORK_GATE.y + 44);
  ctx.lineTo(FENCE_RIGHT_X, WORLD_HEIGHT - 36);
  ctx.lineTo(36, WORLD_HEIGHT - 36);
  ctx.lineTo(36, 36);
  ctx.stroke();

  ctx.fillStyle = '#A4754D';
  for (let x = 36; x <= FENCE_RIGHT_X; x += 64) {
    drawRoundedRect(ctx, x - 6, 28, 12, 16, 3);
    ctx.fill();
    drawRoundedRect(ctx, x - 6, WORLD_HEIGHT - 44, 12, 16, 3);
    ctx.fill();
  }
  for (let y = 36; y <= WORLD_HEIGHT - 36; y += 64) {
    drawRoundedRect(ctx, 28, y - 6, 16, 12, 3);
    ctx.fill();
    if (Math.abs(y - WORK_GATE.y) > 48) {
      drawRoundedRect(ctx, FENCE_RIGHT_X - 8, y - 6, 16, 12, 3);
      ctx.fill();
    }
  }

  // House foundation shadow matching active floor plan footprint
  ctx.fillStyle = 'rgba(30, 25, 20, 0.16)';
  drawRoundedRect(ctx, hb.x, hb.y + 2, hb.w + 16, hb.h + 18, 10);
  ctx.fill();

  const zones = getZonesForTier(houseTier);
  const floors = roomFloors ?? DEFAULT_ROOM_FLOORS;
  for (const zone of zones) {
    if (zone.floor === 'grass') continue;

    ctx.save();
    ctx.beginPath();
    ctx.rect(zone.x, zone.y, zone.w, zone.h);
    ctx.clip();

    const cfg = zone.roomId ? floors[zone.roomId] ?? DEFAULT_ROOM_FLOORS[zone.roomId] : null;
    if (cfg) {
      drawStyledFloorRect(ctx, zone.x, zone.y, zone.w, zone.h, cfg.style, cfg.color);
    } else {
      drawStyledFloorRect(ctx, zone.x, zone.y, zone.w, zone.h, 'taco', '#D9B689');
    }

    // Subtle Atelier/Office corner badge in Tier 3 Quarto 2
    if (houseTier === 3 && zone.roomId === 'bedroom2') {
      ctx.fillStyle = 'rgba(245, 158, 11, 0.08)';
      ctx.fillRect(zone.x, zone.y, zone.w, zone.h);
    }

    ctx.restore();
  }

  // Exterior yard doormat
  drawRoundedRect(ctx, 815, 560, 36, 70, 6);
  ctx.fillStyle = '#A87D56';
  ctx.fill();
}

function drawGardenPlots(
  ctx: CanvasRenderingContext2D,
  plots: GardenPlot[],
  activeSeedToPlant: SeedType | null,
  hoveredPlotId: string | null,
  timeSec: number,
  hasGardeningKit = true
): void {
  for (const plot of plots) {
    const w = 84;
    const h = 60;
    const x = plot.x - w / 2;
    const y = plot.y - h / 2;
    const isHovered = hoveredPlotId === plot.id;

    // Planter box border
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    drawRoundedRect(ctx, x + 2, y + 4, w, h, 10);
    ctx.fill();

    drawRoundedRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = '#8B5E3C';
    ctx.fill();

    if (isHovered || (activeSeedToPlant && !plot.seed)) {
      ctx.strokeStyle = activeSeedToPlant && !plot.seed ? '#10B981' : '#F59E0B';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Soil interior
    drawRoundedRect(ctx, x + 6, y + 6, w - 12, h - 12, 6);
    ctx.fillStyle = plot.watered ? '#5C3D28' : '#7C5438';
    ctx.fill();

    // Soil furrows
    ctx.strokeStyle = plot.watered ? '#492E1C' : '#68442C';
    ctx.lineWidth = 2;
    for (let r = -12; r <= 12; r += 12) {
      ctx.beginPath();
      ctx.moveTo(plot.x - 26, plot.y + r);
      ctx.lineTo(plot.x + 26, plot.y + r);
      ctx.stroke();
    }

    // Plant stages with gentle wind sway
    if (plot.seed && plot.stage > 0) {
      const positions = [-20, 0, 20];

      for (const px of positions) {
        const cx = plot.x + px;
        const cy = plot.y + 4;
        const sway = Math.sin(timeSec * 2.3 + plot.x * 0.02 + px * 0.08) * 2.1;

        if (plot.stage === 1) {
          ctx.strokeStyle = '#65A30D';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + sway * 0.55, cy - 10);
          ctx.stroke();
          ctx.fillStyle = '#84CC16';
          ctx.beginPath();
          ctx.ellipse(cx + 3 + sway * 0.55, cy - 10, 4, 2.5, -0.4 + sway * 0.04, 0, Math.PI * 2);
          ctx.fill();
        } else if (plot.stage === 2) {
          ctx.strokeStyle = '#4D7C0F';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + sway * 0.8, cy - 17);
          ctx.stroke();
          ctx.fillStyle = '#65A30D';
          ctx.beginPath();
          ctx.ellipse(cx - 5 + sway * 0.5, cy - 12, 6, 3.5, -0.5 + sway * 0.04, 0, Math.PI * 2);
          ctx.ellipse(cx + 5 + sway * 0.65, cy - 14, 6, 3.5, 0.5 + sway * 0.04, 0, Math.PI * 2);
          ctx.fill();
        } else if (plot.stage === 3) {
          if (plot.seed === 'carrot') {
            // Plump carrot top peeking out + swaying feathery greens
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.moveTo(cx, cy - 5);
            ctx.lineTo(cx - 6 + sway, cy - 20);
            ctx.moveTo(cx, cy - 5);
            ctx.lineTo(cx + 5 + sway, cy - 22);
            ctx.stroke();

            ctx.fillStyle = '#F97316';
            ctx.beginPath();
            ctx.ellipse(cx, cy - 1, 6.5, 8, 0, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.seed === 'tomato') {
            ctx.fillStyle = '#166534';
            ctx.beginPath();
            ctx.arc(cx + sway * 0.75, cy - 12, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#EF4444';
            ctx.beginPath();
            ctx.arc(cx - 4 + sway * 0.75, cy - 10, 4.5, 0, Math.PI * 2);
            ctx.arc(cx + 5 + sway * 0.75, cy - 14, 4, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.seed === 'sunflower') {
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 2);
            ctx.lineTo(cx + sway, cy - 18);
            ctx.stroke();

            ctx.fillStyle = '#FACC15';
            for (let p = 0; p < 8; p++) {
              const ang = (p * Math.PI * 2) / 8 + sway * 0.03;
              ctx.beginPath();
              ctx.ellipse(
                cx + sway + Math.cos(ang) * 7,
                cy - 20 + Math.sin(ang) * 7,
                4,
                2.5,
                ang,
                0,
                Math.PI * 2
              );
              ctx.fill();
            }
            ctx.fillStyle = '#78350F';
            ctx.beginPath();
            ctx.arc(cx + sway, cy - 20, 4.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (plot.seed === 'golden') {
            ctx.strokeStyle = '#65A30D';
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            ctx.moveTo(cx, cy + 2);
            ctx.lineTo(cx + sway * 0.7, cy - 16);
            ctx.stroke();

            // Golden leaves
            ctx.fillStyle = '#EAB308';
            ctx.beginPath();
            ctx.ellipse(cx - 5 + sway * 0.5, cy - 10, 5, 2.8, -0.5, 0, Math.PI * 2);
            ctx.ellipse(cx + 5 + sway * 0.5, cy - 12, 5, 2.8, 0.5, 0, Math.PI * 2);
            ctx.fill();

            // Gleaming golden fruit
            const gx = cx + sway * 0.75;
            const gy = cy - 19;
            ctx.fillStyle = '#FACC15';
            ctx.beginPath();
            ctx.arc(gx, gy, 6.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#B45309';
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // Sparkle highlight
            const shimmer = 0.55 + 0.45 * Math.sin(timeSec * 4.5 + px);
            ctx.fillStyle = `rgba(254, 249, 195, ${shimmer.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(gx - 2, gy - 2, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    if (isHovered || (plot.seed && !plot.watered && plot.stage < 3)) {
      const label = !plot.seed
        ? activeSeedToPlant
          ? 'Plantar aqui'
          : hasGardeningKit
            ? 'Canteiro vazio'
            : 'Bloqueado (Kit na Loja)'
        : plot.stage === 3
          ? 'Pronto! (clique)'
          : !plot.watered
            ? 'Regar (clique)'
            : 'Crescendo...';

      ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
      const lw = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, plot.x - lw / 2, y - 24, lw, 18, 5);
      ctx.fillStyle = plot.stage === 3 ? '#047857' : !plot.watered && plot.seed ? '#0284C7' : '#2B2520';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, plot.x, y - 15);
    }
  }
}

function drawWorkGate(
  ctx: CanvasRenderingContext2D,
  pet: PetState,
  hoveredGate: boolean,
  petOutInCityLabel?: string | null,
  gateSwingOpen = false
): void {
  const gx = WORK_GATE.x;
  const gy = WORK_GATE.y;

  // Gate posts
  ctx.fillStyle = '#7C4D2B';
  drawRoundedRect(ctx, gx - 10, gy - 48, 16, 16, 4);
  ctx.fill();
  drawRoundedRect(ctx, gx - 10, gy + 32, 16, 16, 4);
  ctx.fill();

  // Swinging gate bar (swings open when pet passes through)
  ctx.strokeStyle = hoveredGate ? '#F59E0B' : '#B47E52';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (gateSwingOpen) {
    ctx.moveTo(gx - 2, gy - 36);
    ctx.lineTo(gx - 38, gy - 12);
  } else {
    ctx.moveTo(gx - 2, gy - 36);
    ctx.lineTo(gx - 2, gy + 36);
  }
  ctx.stroke();

  // Wooden signpost
  drawRoundedRect(ctx, gx - 58, gy - 70, 68, 22, 6);
  ctx.fillStyle = hoveredGate ? '#D97706' : '#2B2520';
  ctx.fill();
  ctx.fillStyle = '#FAF7F2';
  ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Cidade', gx - 24, gy - 59);

  if (pet.state === 'WORKING') {
    const secs = Math.max(1, Math.ceil(pet.stateTimer));
    const timeText =
      secs >= 3600
        ? `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)
            .toString()
            .padStart(2, '0')}m`
        : secs >= 60
          ? `${Math.floor(secs / 60)}m ${(secs % 60).toString().padStart(2, '0')}s`
          : `${secs}s`;
    const badge = `Na cidade · ${timeText}`;
    const bw = ctx.measureText(badge).width + 16;
    drawRoundedRect(ctx, gx - bw - 14, gy - 12, bw, 24, 8);
    ctx.fillStyle = '#047857';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(badge, gx - bw / 2 - 14, gy);
  } else if (petOutInCityLabel) {
    const bw = ctx.measureText(petOutInCityLabel).width + 18;
    drawRoundedRect(ctx, gx - bw - 14, gy - 12, bw, 24, 8);
    ctx.fillStyle = '#0369A1';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(petOutInCityLabel, gx - bw / 2 - 14, gy);
  }
}

function drawMailboxFixture(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  unreadMailCount = 0,
  hasUnpaidBill = false,
  hovered = false
): void {
  const mx = HOUSE_MAILBOX.x;
  const my = HOUSE_MAILBOX.y;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.beginPath();
  ctx.ellipse(mx, my + 16, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden post
  drawRoundedRect(ctx, mx - 4, my - 4, 8, 20, 3);
  ctx.fillStyle = '#7C4D2B';
  ctx.fill();

  // Mailbox rounded cabinet
  drawRoundedRect(ctx, mx - 15, my - 22, 30, 20, 7);
  ctx.fillStyle = hovered ? '#F59E0B' : '#334155';
  ctx.fill();
  ctx.strokeStyle = hovered ? '#FEF3C7' : '#1E293B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mail slot & subtle envelope detail
  drawRoundedRect(ctx, mx - 9, my - 15, 18, 4, 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();

  // Red signal flag (raised if unread letters or unpaid bill)
  const hasAlert = unreadMailCount > 0 || hasUnpaidBill;
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (hasAlert) {
    ctx.moveTo(mx + 14, my - 12);
    ctx.lineTo(mx + 14, my - 28);
  } else {
    ctx.moveTo(mx + 14, my - 12);
    ctx.lineTo(mx + 22, my - 12);
  }
  ctx.stroke();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(hasAlert ? mx + 14 : mx + 22, hasAlert ? my - 28 : my - 12, 3.2, 0, Math.PI * 2);
  ctx.fill();

  // Prominent "!" badge when there are unread letters (or pending bill warning)
  if (unreadMailCount > 0 || hasUnpaidBill) {
    const bob = Math.sin(timeSec * 5.2) * 3;
    const badgeY = my - 38 + bob;
    ctx.fillStyle = unreadMailCount > 0 ? '#DC2626' : '#D97706';
    ctx.beginPath();
    ctx.arc(mx, badgeY, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', mx, badgeY + 0.5);
  }

  if (hovered) {
    const label = unreadMailCount > 0 ? `Correio (${unreadMailCount} nova)` : 'Caixa de Correio';
    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    const lw = ctx.measureText(label).width + 14;
    drawRoundedRect(ctx, mx - lw / 2, my - 58, lw, 18, 6);
    ctx.fillStyle = '#2B2520';
    ctx.fill();
    ctx.fillStyle = '#FAF7F2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, mx, my - 49);
  }
  ctx.restore();
}

function drawOutdoorTrashBin(
  ctx: CanvasRenderingContext2D,
  hovered = false,
  carryingBag = false
): void {
  const tx = OUTDOOR_TRASH.x;
  const ty = OUTDOOR_TRASH.y;

  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  ctx.beginPath();
  ctx.ellipse(tx, ty + 15, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bin body
  drawRoundedRect(ctx, tx - 13, ty - 14, 26, 28, 5);
  ctx.fillStyle = hovered || carryingBag ? '#059669' : '#475569';
  ctx.fill();
  ctx.strokeStyle = hovered || carryingBag ? '#A7F3D0' : '#1E293B';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vertical ribs
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(tx - 5, ty - 8);
  ctx.lineTo(tx - 5, ty + 9);
  ctx.moveTo(tx + 5, ty - 8);
  ctx.lineTo(tx + 5, ty + 9);
  ctx.stroke();

  // Lid & handle
  drawRoundedRect(ctx, tx - 15, ty - 19, 30, 7, 3);
  ctx.fillStyle = '#334155';
  ctx.fill();
  drawRoundedRect(ctx, tx - 5, ty - 23, 10, 4, 2);
  ctx.fillStyle = '#1E293B';
  ctx.fill();

  if (hovered || carryingBag) {
    const label = carryingBag ? 'Jogar lixo fora' : 'Lixeira Externa';
    ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
    const lw = ctx.measureText(label).width + 14;
    drawRoundedRect(ctx, tx - lw / 2, ty - 44, lw, 18, 6);
    ctx.fillStyle = carryingBag ? '#047857' : '#2B2520';
    ctx.fill();
    ctx.fillStyle = '#FAF7F2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, tx, ty - 35);
  }
  ctx.restore();
}

function drawStaticProps(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  hoveredPond = false,
  lakeCooldownMs = 0,
  pondSplashActive = false,
  houseTier: HouseTier = 0
): void {
  for (const obs of STATIC_OBSTACLES) {
    if (obs.kind === 'pond') {
      const cx = obs.x + obs.w / 2;
      const cy = obs.y + obs.h / 2;
      ctx.fillStyle = '#B8B0A2';
      ctx.beginPath();
      ctx.ellipse(cx, cy, obs.w / 2 + 8, obs.h / 2 + 8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (hoveredPond) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.fillStyle = '#6FAED9';
      ctx.beginPath();
      ctx.ellipse(cx, cy, obs.w / 2, obs.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();

      const rippleR = 16 + ((timeSec * 14) % 34);
      const rippleAlpha = Math.max(0, 1 - rippleR / 50) * 0.45;
      ctx.strokeStyle = `rgba(255, 255, 255, ${rippleAlpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx - 12, cy + 4, rippleR, rippleR * 0.68, 0, 0, Math.PI * 2);
      ctx.stroke();

      if (pondSplashActive) {
        for (let r = 0; r < 3; r++) {
          const phase = (timeSec * 2.4 + r * 0.33) % 1;
          const rx = 14 + phase * (obs.w * 0.4);
          const ry = 10 + phase * (obs.h * 0.4);
          ctx.strokeStyle = `rgba(224, 242, 254, ${((1 - phase) * 0.85).toFixed(2)})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let d = 0; d < 6; d++) {
          const ang = (d * Math.PI * 2) / 6 + timeSec * 4;
          const dist = 16 + Math.abs(Math.sin(timeSec * 8 + d)) * 22;
          const dx = cx + Math.cos(ang) * dist;
          const dy = cy + Math.sin(ang) * dist * 0.65 - Math.abs(Math.cos(timeSec * 9 + d)) * 10;
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = '#5FA35D';
      ctx.beginPath();
      ctx.arc(cx + 28, cy - 12, 13, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(cx + 28, cy - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FAD2E1';
      ctx.beginPath();
      ctx.arc(cx + 28, cy - 14, 4.5, 0, Math.PI * 2);
      ctx.fill();

      if (hoveredPond) {
        const secsLeft = Math.max(0, Math.ceil(lakeCooldownMs / 1000));
        const mm = Math.floor(secsLeft / 60).toString().padStart(2, '0');
        const ss = (secsLeft % 60).toString().padStart(2, '0');
        const label =
          lakeCooldownMs > 0
            ? `🎣 Pescar ou 🏊 Nadar (${mm}:${ss})`
            : '🏊 Nadar ou 🎣 Pescar no Lago';
        ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
        const lw = ctx.measureText(label).width + 16;
        drawRoundedRect(ctx, cx - lw / 2, obs.y - 30, lw, 22, 7);
        ctx.fillStyle = '#0284C7';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, obs.y - 19);
      }
    }
  }
}

function drawMessSpots(
  ctx: CanvasRenderingContext2D,
  messes: MessSpot[],
  hoveredMessId: string | null | undefined,
  timeSec: number
): void {
  for (const mess of messes) {
    const isHovered = hoveredMessId === mess.id;
    ctx.save();
    ctx.translate(mess.x, mess.y);

    // Subtle soft shadow under mess so it stands out on light floors/rugs
    ctx.fillStyle = 'rgba(28, 25, 23, 0.22)';
    ctx.beginPath();
    ctx.ellipse(1, 4, 18.5, 11, 0.16, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast organic spill/mud/crumbs puddle
    ctx.fillStyle =
      mess.kind === 'crumbs'
        ? 'rgba(180, 83, 9, 0.78)'
        : mess.kind === 'mud'
          ? 'rgba(92, 61, 34, 0.84)'
          : 'rgba(120, 74, 38, 0.80)';
    ctx.strokeStyle =
      mess.kind === 'crumbs' ? 'rgba(120, 53, 15, 0.92)' : 'rgba(62, 39, 22, 0.92)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 2, 17, 10, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-10, -3.5, 8.5, 5.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(10.5, 4.5, 7.5, 4.8, 0.4, 0, Math.PI * 2);
    ctx.fill();

    // Inner specular sheen / texture
    ctx.fillStyle =
      mess.kind === 'crumbs' ? 'rgba(251, 191, 36, 0.45)' : 'rgba(214, 180, 140, 0.32)';
    ctx.beginPath();
    ctx.ellipse(-3, 0, 7.5, 3.6, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // Specks / crumbs
    ctx.fillStyle = mess.kind === 'crumbs' ? '#F59E0B' : '#44403C';
    for (let i = 0; i < 6; i++) {
      const ang = i * 1.15 + mess.x;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 10, Math.sin(ang) * 5.5, 2.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Two circling flies
    for (let f = 0; f < 2; f++) {
      const flyAng = timeSec * (4.2 + f * 1.1) + mess.x + f * Math.PI;
      const fx = Math.cos(flyAng) * (11 + f * 3);
      const fy = -9 + Math.sin(flyAng * 1.6) * 4.5;
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isHovered) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.ellipse(0, 1, 22, 13.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      const label = '🧽 Limpar Sujeira';
      ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
      const lw = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, -lw / 2, -32, lw, 18, 5);
      ctx.fillStyle = '#B45309';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -23);
    }

    ctx.restore();
  }
}

function drawToiletCensorBlur(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  cameraRotation = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  if (cameraRotation !== 0) {
    ctx.rotate(-cameraRotation);
  }
  ctx.translate(0, -6);

  // Soft frosted halo behind pixel mosaic
  const grad = ctx.createRadialGradient(0, 0, 6, 0, 0, 38);
  grad.addColorStop(0, 'rgba(241, 245, 249, 0.85)');
  grad.addColorStop(0.75, 'rgba(203, 213, 225, 0.58)');
  grad.addColorStop(1, 'rgba(203, 213, 225, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, 38, 0, Math.PI * 2);
  ctx.fill();

  // Animated pixelated censorship mosaic blocks
  const cols = 6;
  const rows = 5;
  const tile = 9;
  const startX = -(cols * tile) / 2;
  const startY = -(rows * tile) / 2;
  const palette = ['#F8FAFC', '#E2E8F0', '#CBD5E1', '#94A3B8', '#F1F5F9'];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      // Rounded corners on mosaic mask
      if (
        (r === 0 || r === rows - 1) &&
        (c === 0 || c === cols - 1)
      ) {
        continue;
      }
      const shimmer = Math.floor((timeSec * 5 + r * 3 + c * 5) % palette.length);
      ctx.fillStyle = palette[shimmer];
      ctx.globalAlpha = 0.86;
      ctx.fillRect(startX + c * tile, startY + r * tile, tile - 0.6, tile - 0.6);
    }
  }

  ctx.restore();
}

function drawBathSteamBlur(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  cameraRotation = 0,
  bathType?: FurnitureType,
  bathMode?: 'quick' | 'relax' | 'tub'
): void {
  const isTub =
    bathType === 'bathtub' || bathType === 'bathtub_hydro' || bathType === 'ofuro';
  const isQuick = bathMode === 'quick';

  ctx.save();
  ctx.translate(x, y);
  if (cameraRotation !== 0) {
    ctx.rotate(-cameraRotation);
  }
  ctx.translate(0, -6);

  // Soft frosted steam/water halo behind mosaic cover
  const haloRadius = isTub ? 52 : 44;
  const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, haloRadius);
  grad.addColorStop(0, 'rgba(240, 249, 255, 0.90)');
  grad.addColorStop(0.7, 'rgba(186, 230, 253, 0.62)');
  grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  // Animated frosted steam/water mosaic blocks (matching toilet cover aesthetic)
  const cols = isTub ? 8 : 6;
  const rows = 5;
  const tile = 9;
  const startX = -(cols * tile) / 2;
  const startY = -(rows * tile) / 2;
  const palette = ['#F8FAFC', '#E0F2FE', '#BAE6FD', '#F0F9FF', '#E2E8F0'];
  const shimmerRate = isQuick ? 7.5 : 4.2;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r === 0 || r === rows - 1) && (c === 0 || c === cols - 1)) {
        continue;
      }
      const shimmer = Math.floor((timeSec * shimmerRate + r * 3 + c * 5) % palette.length);
      ctx.fillStyle = palette[shimmer];
      ctx.globalAlpha = isQuick ? 0.8 : 0.87;
      ctx.fillRect(startX + c * tile, startY + r * tile, tile - 0.6, tile - 0.6);
    }
  }

  // Soft drifting steam puffs over the frosted region
  const puffCount = isQuick ? 3 : isTub ? 6 : 5;
  for (let p = 0; p < puffCount; p++) {
    const phase = (timeSec * (isQuick ? 1.3 : 0.75) + p * (1 / puffCount)) % 1;
    const px =
      Math.sin(timeSec * 2.1 + p * 1.9) * (isTub ? 22 : 16) + (p - puffCount / 2) * 5;
    const py = 10 - phase * 32;
    const pr = (isQuick ? 7 : 9.5) + Math.sin(phase * Math.PI) * 3.5;
    ctx.globalAlpha = (1 - phase) * (isQuick ? 0.45 : 0.62);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Water splashes & soap bubbles rising above the cover
  if (!isTub) {
    const dropCount = isQuick ? 7 : 5;
    for (let d = 0; d < dropCount; d++) {
      const phase = (timeSec * (isQuick ? 3.2 : 2.1) + d * 0.19) % 1;
      const dx = -20 + d * (40 / Math.max(1, dropCount - 1)) + Math.sin(timeSec * 5 + d) * 2;
      const dy = -18 + phase * 34;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * 0.9;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(dx, dy);
      ctx.lineTo(dx, dy + 6);
      ctx.stroke();
    }
  }

  const bubbleCount = isTub ? 7 : isQuick ? 3 : 5;
  for (let b = 0; b < bubbleCount; b++) {
    const phase = (timeSec * (isQuick ? 1.4 : 0.95) + b * (1 / bubbleCount)) % 1;
    const bx = -22 + (b / Math.max(1, bubbleCount - 1)) * 44 + Math.sin(timeSec * 3.4 + b) * 4;
    const by = 8 - phase * 36;
    const br = 2.8 + (b % 3) * 1.1;
    ctx.globalAlpha = (1 - phase * 0.85) * 0.92;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.78)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bx - br * 0.35, by - br * 0.35, Math.max(0.8, br * 0.25), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawWalls(ctx: CanvasRenderingContext2D, houseTier: HouseTier = 0): void {
  const walls = getWallsForTier(houseTier);
  ctx.fillStyle = 'rgba(35, 25, 15, 0.16)';
  for (const w of walls) {
    ctx.fillRect(w.x + 4, w.y + 6, w.w, w.h);
  }
  for (const w of walls) {
    ctx.fillStyle = '#EFE8DC';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = '#B9AD99';
    ctx.lineWidth = 2;
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  }
  const windows = getWindowsForTier(houseTier);
  for (const win of windows) {
    ctx.fillStyle = '#B8E1F4';
    ctx.fillRect(win.x, win.y, win.w, win.h);
    ctx.strokeStyle = '#7AA6BC';
    ctx.lineWidth = 2;
    ctx.strokeRect(win.x, win.y, win.w, win.h);
  }
}

function drawDirtyDishesOverlay(
  ctx: CanvasRenderingContext2D,
  count: number,
  timeSec: number,
  alpha: number,
  isHovered: boolean
): void {
  if (count <= 0) return;

  const stackCount = Math.min(5, count);
  for (let i = 0; i < stackCount; i++) {
    const px = -2 + (i % 2 === 0 ? -1 : 1) * (i * 0.8);
    const py = 2 - i * 3.2;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.beginPath();
    ctx.ellipse(px + 1, py + 1.5, 9, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(px, py, 9, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Food smudge on plate
    ctx.fillStyle = i % 2 === 0 ? '#D97706' : '#EF4444';
    ctx.beginPath();
    ctx.arc(px - 2.5 + (i % 3), py - 0.5, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dirty kitchen flies & odor wisps when >= 3 dirty dishes accumulate
  if (count >= 3) {
    ctx.save();
    ctx.strokeStyle = 'rgba(101, 163, 13, 0.72)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    for (let w = 0; w < 3; w++) {
      const phase = (timeSec * 0.95 + w * 0.33) % 1;
      const sx = -9 + w * 9 + Math.sin(timeSec * 4 + w) * 2.5;
      const sy = -6 - phase * 22;
      ctx.globalAlpha = alpha * (1 - phase) * 0.9;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + 3.5, sy - 4, sx - 1, sy - 8);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
    for (let f = 0; f < 3; f++) {
      const ang = timeSec * (4.4 + f * 0.9) + f * 2.1;
      const fx = Math.cos(ang) * (10 + f * 2.5);
      const fy = -16 + Math.sin(ang * 1.7) * 6.5;
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.beginPath();
      ctx.ellipse(fx - 1.5, fy - 1.2, 1.6, 0.9, -0.5, 0, Math.PI * 2);
      ctx.ellipse(fx + 1.5, fy - 1.2, 1.6, 0.9, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (isHovered || count >= 3) {
    const label = count >= 3 ? `🍽️ ${count} louças sujas!` : `🍽️ ${count} louça${count > 1 ? 's' : ''}`;
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    const w = ctx.measureText(label).width + 10;
    drawRoundedRect(ctx, -w / 2, -40, w, 17, 5);
    ctx.fillStyle = count >= 3 ? '#DC2626' : '#B45309';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -31.5);
  }
}

function drawFurnitureItem(
  ctx: CanvasRenderingContext2D,
  item: PlacedFurniture,
  timeSec: number,
  isHovered: boolean,
  isSelected: boolean,
  petUsingThis: boolean,
  alpha = 1,
  dirtyDishesOnItem = 0,
  utilitiesCut = false,
  phoneRinging = false,
  potCooldownSec = 0,
  tvActiveChannel: TvChannelId | null = null,
  hasUnreadDiary = false,
  isPetWorking = false,
  indoorTrashFull = false,
  carryingTrashBag = false
): void {
  const powerBlocked = Boolean(utilitiesCut && isBlockedByUtilityCut(item.type));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(item.x, item.y);
  if (item.rotation) {
    ctx.rotate((item.rotation * Math.PI) / 180);
  }

  if (isHovered || isSelected) {
    ctx.strokeStyle = isSelected ? '#D97706' : 'rgba(217, 119, 6, 0.65)';
    ctx.lineWidth = isSelected ? 3 : 2;
    ctx.setLineDash(isSelected ? [] : [5, 4]);
    if (item.type === 'rug_living') {
      drawRoundedRect(ctx, -114, -79, 228, 158, 18);
      ctx.stroke();
    } else if (item.type === 'rug_bedroom') {
      drawRoundedRect(ctx, -64, -40, 128, 80, 14);
      ctx.stroke();
    } else if (item.type === 'rug_bathroom') {
      drawRoundedRect(ctx, -35, -18, 70, 36, 10);
      ctx.stroke();
    } else {
      const r = FURNITURE_CATALOG[item.type].radius + 8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  if (
    item.type === 'fridge' ||
    item.type === 'fridge_duplex' ||
    item.type === 'fridge_frostfree' ||
    item.type === 'fridge_smart_luxury'
  ) {
    const isDuplex = item.type === 'fridge_duplex';
    const isFrost = item.type === 'fridge_frostfree';
    const isSmart = item.type === 'fridge_smart_luxury';

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, isSmart ? -23 : -20, -22, isSmart ? 48 : 42, 48, 9);
    ctx.fill();

    drawRoundedRect(ctx, isSmart ? -25 : -22, -26, isSmart ? 48 : 42, 48, 9);
    ctx.fillStyle = isSmart
      ? '#1E293B'
      : isFrost
        ? '#CBD5E1'
        : isDuplex
          ? '#F1F5F9'
          : '#D9EDE2';
    ctx.fill();
    ctx.strokeStyle = isSmart
      ? '#F59E0B'
      : isFrost
        ? '#64748B'
        : isDuplex
          ? '#94A3B8'
          : '#7CA690';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (isSmart || isFrost) {
      // French double-door vertical seam + lower freezer drawer
      ctx.beginPath();
      ctx.moveTo(isSmart ? -1 : -1, -24);
      ctx.lineTo(isSmart ? -1 : -1, 7);
      ctx.moveTo(isSmart ? -23 : -20, 7);
      ctx.lineTo(isSmart ? 21 : 18, 7);
      ctx.stroke();

      // Handles
      ctx.fillStyle = isSmart ? '#FBBF24' : '#475569';
      drawRoundedRect(ctx, -6, -15, 3, 14, 1.5);
      ctx.fill();
      drawRoundedRect(ctx, 2, -15, 3, 14, 1.5);
      ctx.fill();
      drawRoundedRect(ctx, -10, 12, 18, 3, 1.5);
      ctx.fill();

      if (isSmart && !item.isBroken && !powerBlocked) {
        // Smart touchscreen display
        drawRoundedRect(ctx, 7, -18, 12, 16, 2.5);
        ctx.fillStyle = '#0EA5E9';
        ctx.fill();
        ctx.fillStyle = '#E0F2FE';
        ctx.fillRect(9, -15, 8, 2.5);
        ctx.fillRect(9, -10, 6, 2);
      } else if (isFrost && !item.isBroken && !powerBlocked) {
        // Water & ice dispenser alcove + blue LED
        drawRoundedRect(ctx, -16, -17, 7, 13, 2);
        ctx.fillStyle = '#0F172A';
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(-15, -15, 5, 2);
      }
    } else if (isDuplex) {
      // Horizontal duplex seam + modern chrome handles
      ctx.beginPath();
      ctx.moveTo(-20, -4);
      ctx.lineTo(18, -4);
      ctx.stroke();
      ctx.fillStyle = '#64748B';
      drawRoundedRect(ctx, 11, -18, 4, 10, 2);
      ctx.fill();
      drawRoundedRect(ctx, 11, 1, 4, 15, 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-20, -6);
      ctx.lineTo(18, -6);
      ctx.stroke();
      ctx.fillStyle = '#5F8471';
      drawRoundedRect(ctx, 11, -18, 4, 9, 2);
      ctx.fill();
      drawRoundedRect(ctx, 11, -1, 4, 14, 2);
      ctx.fill();
    }

    // Pet food bowl next to fridge
    ctx.fillStyle = isSmart ? '#F59E0B' : '#E07A5F';
    ctx.beginPath();
    ctx.arc(-20, 22, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF8F0';
    ctx.beginPath();
    ctx.arc(-20, 22, 8.5, 0, Math.PI * 2);
    ctx.fill();

    if (item.foodStock > 0) {
      ctx.fillStyle = '#B8743B';
      const pieces = Math.min(item.foodStock + 2, 6);
      for (let i = 0; i < pieces; i++) {
        const ang = (i * Math.PI * 2) / pieces;
        const dist = i === 0 ? 0 : 4;
        ctx.beginPath();
        ctx.arc(-20 + Math.cos(ang) * dist, 22 + Math.sin(ang) * dist, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (isHovered || item.foodStock === 0) {
      const label = item.foodStock === 0 ? 'Vazia' : `${item.foodStock}/${item.maxFoodStock}`;
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const w = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, -w / 2, -46, w, 18, 5);
      ctx.fillStyle = item.foodStock === 0 ? '#DC2626' : '#2B2520';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -37);
    }
  } else if (item.type === 'mat') {
    // Simple starter sleeping mat
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    drawRoundedRect(ctx, -28, -19, 58, 40, 10);
    ctx.fill();
    drawRoundedRect(ctx, -30, -21, 58, 40, 10);
    ctx.fillStyle = '#CBD5E1';
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRect(ctx, -23, -14, 44, 26, 6);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
  } else if (item.type === 'bed') {
    // Cama de Madeira Clássica
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    drawRoundedRect(ctx, -30, -21, 64, 46, 10);
    ctx.fill();
    drawRoundedRect(ctx, -32, -23, 64, 46, 9);
    ctx.fillStyle = '#9A633A';
    ctx.fill();
    ctx.strokeStyle = '#6B3F1D';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Mattress
    drawRoundedRect(ctx, -27, -18, 54, 36, 6);
    ctx.fillStyle = '#FFF7ED';
    ctx.fill();
    // Pillow
    drawRoundedRect(ctx, -23, -15, 22, 11, 4);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    // Warm terracotta quilt
    drawRoundedRect(ctx, -27, -2, 54, 20, 5);
    ctx.fillStyle = '#D97757';
    ctx.fill();
  } else if (item.type === 'bed_box') {
    // Cama Box Moderna
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    drawRoundedRect(ctx, -31, -20, 64, 44, 8);
    ctx.fill();
    drawRoundedRect(ctx, -32, -22, 64, 44, 8);
    ctx.fillStyle = '#475569';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    drawRoundedRect(ctx, -29, -19, 58, 38, 6);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    // Two modern charcoal pillows
    drawRoundedRect(ctx, -24, -15, 20, 10, 4);
    ctx.fillStyle = '#CBD5E1';
    ctx.fill();
    drawRoundedRect(ctx, 4, -15, 20, 10, 4);
    ctx.fill();
    // Slate/sage tailored duvet
    drawRoundedRect(ctx, -29, -2, 58, 21, 5);
    ctx.fillStyle = '#3B82F6';
    ctx.fill();
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(-29, -2, 58, 4);
  } else if (item.type === 'easel') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(2, 10, 24, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8B5E3C';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(-16, 18);
    ctx.moveTo(0, -26);
    ctx.lineTo(16, 18);
    ctx.moveTo(0, -26);
    ctx.lineTo(0, 22);
    ctx.stroke();

    drawRoundedRect(ctx, -18, -24, 36, 30, 3);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.strokeStyle = '#C7B8A1';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(-6, -13, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(-12, -5, 24, 6);
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.moveTo(-10, 2);
    ctx.lineTo(0, -8);
    ctx.lineTo(10, 2);
    ctx.closePath();
    ctx.fill();

    if (petUsingThis) {
      for (let s = 0; s < 3; s++) {
        const ang = timeSec * 3 + (s * Math.PI * 2) / 3;
        const sx = Math.cos(ang) * 26;
        const sy = -10 + Math.sin(ang * 1.3) * 14;
        ctx.fillStyle = ['#F59E0B', '#EC4899', '#38BDF8'][s];
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = '#E5C69B';
    ctx.beginPath();
    ctx.ellipse(20, 12, 9, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    item.type === 'computer' ||
    item.type === 'pc_mid' ||
    item.type === 'pc_gamer' ||
    item.type === 'pc_ultra_luxury'
  ) {
    const isMid = item.type === 'pc_mid';
    const isGamer = item.type === 'pc_gamer';
    const isUltra = item.type === 'pc_ultra_luxury';
    const screenOff = item.isBroken || powerBlocked;

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, isUltra ? -30 : -26, -18, isUltra ? 62 : 54, 40, 6);
    ctx.fill();

    // Desk top
    drawRoundedRect(ctx, isUltra ? -32 : -28, -22, isUltra ? 64 : 56, 38, 6);
    ctx.fillStyle = isGamer ? '#1E293B' : isUltra ? '#3F2E21' : isMid ? '#E2E8F0' : '#B88456';
    ctx.fill();
    ctx.strokeStyle = isGamer ? '#0F172A' : isUltra ? '#F59E0B' : isMid ? '#94A3B8' : '#8C5E37';
    ctx.lineWidth = 2;
    ctx.stroke();

    if (isGamer || isUltra) {
      // RGB / Gold desk strip + side PC tower
      if (!screenOff) {
        ctx.fillStyle = isUltra ? '#F59E0B' : '#A855F7';
        ctx.fillRect(-26, 12, 42, 2);
      }
      // Side PC Tower
      drawRoundedRect(ctx, 18, -18, 10, 22, 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      if (!screenOff) {
        ctx.fillStyle = isUltra ? '#FACC15' : '#22D3EE';
        ctx.fillRect(20, -14, 2, 14);
      }
      // Curved / Dual Monitor
      drawRoundedRect(ctx, isUltra ? -24 : -22, -21, isUltra ? 40 : 38, 22, 4);
      ctx.fillStyle = '#0F172A';
      ctx.fill();
      drawRoundedRect(ctx, isUltra ? -22 : -20, -19, isUltra ? 36 : 34, 18, 2);
      ctx.fillStyle = screenOff ? '#1E293B' : isUltra ? '#38BDF8' : '#C084FC';
      ctx.fill();
      if (!screenOff) {
        const pulse = 0.65 + 0.35 * Math.sin(timeSec * 5);
        ctx.fillStyle = `rgba(255, 255, 255, ${(0.45 * pulse).toFixed(2)})`;
        ctx.fillRect(-17, -15, 14, 4);
        ctx.fillStyle = isUltra ? '#FACC15' : '#22D3EE';
        ctx.fillRect(-17, -8, 26, 3);
      }
    } else {
      // Monitor (Básico vs Intermediário)
      drawRoundedRect(ctx, -18, -20, 36, 22, 4);
      ctx.fillStyle = isMid ? '#0F172A' : '#334155';
      ctx.fill();
      drawRoundedRect(ctx, -15, -17, 30, 16, 2);
      ctx.fillStyle = screenOff ? '#1E293B' : petUsingThis ? '#60A5FA' : isMid ? '#38BDF8' : '#93C5FD';
      ctx.fill();
      if (petUsingThis && !screenOff) {
        const barW = 10 + Math.sin(timeSec * 6) * 6;
        ctx.fillStyle = '#EFF6FF';
        ctx.fillRect(-12, -14, barW, 3);
        ctx.fillRect(-12, -8, 18, 3);
      }
      if (isMid) {
        // Dual desk speakers
        ctx.fillStyle = '#334155';
        drawRoundedRect(ctx, -25, -14, 5, 10, 1.5);
        ctx.fill();
        drawRoundedRect(ctx, 20, -14, 5, 10, 1.5);
        ctx.fill();
      }
    }
    // Keyboard & Mouse
    drawRoundedRect(ctx, -12, 5, 22, 6, 2);
    ctx.fillStyle = isGamer || isUltra ? '#334155' : '#E2E8F0';
    ctx.fill();
    ctx.fillStyle = isGamer && !screenOff ? '#22D3EE' : '#F8FAFC';
    ctx.beginPath();
    ctx.ellipse(14, 8, 3, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'diary') {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    drawRoundedRect(ctx, -20, -16, 42, 34, 7);
    ctx.fill();
    drawRoundedRect(ctx, -22, -20, 42, 34, 7);
    ctx.fillStyle = '#A97142';
    ctx.fill();
    ctx.strokeStyle = '#7D4E28';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRect(ctx, -14, -14, 24, 22, 3);
    ctx.fillStyle = '#7C2D49';
    ctx.fill();
    ctx.strokeStyle = '#581C32';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawRoundedRect(ctx, 7, -6, 5, 6, 1.5);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();
    ctx.strokeStyle = '#FFFDF9';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 8);
    ctx.lineTo(19, -10);
    ctx.stroke();

    if (hasUnreadDiary && !isPetWorking) {
      const pulse = 0.75 + 0.25 * Math.sin(timeSec * 5);
      ctx.fillStyle = `rgba(236, 72, 153, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(16, -18, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
    if (isPetWorking) {
      // Padlock badge directly on the diary while the pet is away working
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.arc(-2, -3, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Padlock shackle
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(-2, -6.5, 4.2, Math.PI, 0);
      ctx.stroke();

      // Padlock body
      drawRoundedRect(ctx, -7.5, -5.5, 11, 9, 2.2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Keyhole
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.arc(-2, -1.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (petUsingThis) {
      const bob = Math.sin(timeSec * 8) * 3;
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(0, -24 + bob, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isHovered) {
      const label = isPetWorking
        ? '🔒 Diário trancado (trabalhando)'
        : hasUnreadDiary
          ? 'Diário (novo!)'
          : 'Diário (clique)';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const w = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, -w / 2, -40, w, 18, 5);
      ctx.fillStyle = isPetWorking ? '#475569' : hasUnreadDiary ? '#BE185D' : '#2B2520';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -31);
    }
  } else if (item.type === 'ball') {
    const hop = petUsingThis ? -Math.abs(Math.sin(timeSec * 8)) * 7 : 0;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(2, 6, 15, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, hop);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Classic pentagon patches
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.arc(-8, -6, 3, 0, Math.PI * 2);
    ctx.arc(8, -5, 3, 0, Math.PI * 2);
    ctx.arc(-6, 8, 3, 0, Math.PI * 2);
    ctx.arc(7, 7, 3, 0, Math.PI * 2);
    ctx.fill();

    if (isHovered) {
      const label = 'Pênaltis (clique)';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const w = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, -w / 2, -34, w, 18, 5);
      ctx.fillStyle = '#047857';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -25);
    }
  } else if (item.type === 'shower_basic' || item.type === 'shower_electric') {
    const isElectric = item.type === 'shower_electric';
    // Shadow & shower tray
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    drawRoundedRect(ctx, -20, -18, 44, 44, 10);
    ctx.fill();
    drawRoundedRect(ctx, -22, -22, 44, 44, 10);
    ctx.fillStyle = isElectric ? '#ECFEFF' : '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = isElectric ? '#0891B2' : '#94A3B8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner wet basin & drain
    drawRoundedRect(ctx, -16, -16, 32, 32, 7);
    ctx.fillStyle = isElectric ? '#CFFAFE' : '#E0F2FE';
    ctx.fill();
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.arc(0, 4, 4, 0, Math.PI * 2);
    ctx.fill();

    // Showerhead / electric heater box at top edge
    if (isElectric) {
      drawRoundedRect(ctx, -12, -24, 24, 12, 4);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(6, -18, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(0, -13);
      ctx.stroke();
    }
    ctx.fillStyle = isElectric ? '#0284C7' : '#94A3B8';
    ctx.beginPath();
    ctx.arc(0, -10, isElectric ? 7 : 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (petUsingThis) {
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.8;
      for (let d = -2; d <= 2; d++) {
        const dropPhase = ((timeSec * 3.5 + Math.abs(d) * 0.25) % 1);
        const dy = -4 + dropPhase * 16;
        ctx.beginPath();
        ctx.moveTo(d * 4, dy);
        ctx.lineTo(d * 4, dy + 4);
        ctx.stroke();
      }
      // Rising steam wisps when showering
      const steamCount = isElectric ? 4 : 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (let s = 0; s < steamCount; s++) {
        const phase = (timeSec * 1.1 + s * 0.28) % 1;
        const sx = -10 + s * 7 + Math.sin(timeSec * 3.5 + s) * 2.5;
        const sy = 4 - phase * 22;
        ctx.globalAlpha = alpha * (1 - phase) * 0.85;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 2, sy - 6);
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
    }
  } else if (item.type === 'bathtub' || item.type === 'bathtub_hydro') {
    const isHydro = item.type === 'bathtub_hydro';
    // Foam or Hydro bathtub
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    drawRoundedRect(ctx, -30, -19, 64, 42, 18);
    ctx.fill();
    drawRoundedRect(ctx, -32, -22, 64, 42, 18);
    ctx.fillStyle = isHydro ? '#F8FAFC' : '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = isHydro ? '#0EA5E9' : '#94A3B8';
    ctx.lineWidth = isHydro ? 2.5 : 2.2;
    ctx.stroke();

    drawRoundedRect(ctx, -26, -16, 52, 30, 14);
    ctx.fillStyle = isHydro ? '#38BDF8' : '#7DD3FC';
    ctx.fill();

    if (isHydro) {
      // Whirlpool jet nozzles + glowing cyan rim
      ctx.fillStyle = '#0369A1';
      for (const jx of [-21, 0, 21]) {
        ctx.beginPath();
        ctx.arc(jx, -13, 2.2, 0, Math.PI * 2);
        ctx.arc(jx, 11, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Swirling whirlpool rings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 1.5;
      const swirlR = 8 + Math.sin(timeSec * 5) * 2;
      ctx.beginPath();
      ctx.ellipse(0, -1, swirlR * 1.4, swirlR * 0.7, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Fluffy foam clusters & rubber duck
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    const foamSpots = [
      { x: -16, y: -4, r: 7 },
      { x: -7, y: 2, r: 8 },
      { x: 4, y: -5, r: 7.5 },
      { x: 14, y: 1, r: 7 },
      { x: -1, y: 5, r: 6.5 },
    ];
    for (const f of foamSpots) {
      const puff = petUsingThis || isHydro ? f.r + Math.sin(timeSec * 5 + f.x) * 1.1 : f.r;
      ctx.beginPath();
      ctx.arc(f.x, f.y, puff, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#94A3B8';
    drawRoundedRect(ctx, -31, -4, 7, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(15, -7, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(19, -7, 1.8, 0, Math.PI * 2);
    ctx.fill();

    if (petUsingThis) {
      for (let b = 0; b < (isHydro ? 6 : 4); b++) {
        const phase = (timeSec * 0.95 + b * 0.2) % 1;
        const bx = -16 + b * 7 + Math.sin(timeSec * 4 + b) * 3;
        const by = -4 - phase * 24;
        ctx.globalAlpha = alpha * (1 - phase) * 0.85;
        ctx.fillStyle = '#E0F2FE';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(bx, by, 3 + (b % 2), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
    }
  } else if (item.type === 'ofuro') {
    // Spa de Luxo (cedar stone deck + glowing candles + warm water)
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.arc(2, 5, 30, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#B87A4B';
    ctx.beginPath();
    ctx.arc(0, 0, 29, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = '#67E8F9';
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#784622';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = '#C98A5B';
    drawRoundedRect(ctx, -12, -22, 24, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(9, 7, 3.6, 0, Math.PI * 2);
    ctx.fill();
    // Spa candles
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-18, -16, 2.5, 0, Math.PI * 2);
    ctx.arc(18, -16, 2.5, 0, Math.PI * 2);
    ctx.fill();

    const wispCount = petUsingThis ? 5 : 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let s = 0; s < wispCount; s++) {
      const phase = (timeSec * 0.9 + s * 0.35) % 1;
      const sx = -8 + s * 5 + Math.sin(timeSec * 3 + s) * 2;
      const sy = 2 - phase * 18;
      ctx.globalAlpha = alpha * (1 - phase) * 0.85;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 2, sy - 6);
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
  } else if (item.type === 'toilet_basic' || item.type === 'toilet_modern') {
    const isModern = item.type === 'toilet_modern';
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    drawRoundedRect(ctx, -15, -16, 32, 36, 10);
    ctx.fill();

    // Rear water tank / monoblock back
    drawRoundedRect(ctx, -14, -20, 28, 12, 4);
    ctx.fillStyle = isModern ? '#F8FAFC' : '#F1F5F9';
    ctx.fill();
    ctx.strokeStyle = isModern ? '#0EA5E9' : '#94A3B8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Flush button / lever
    if (isModern) {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(0, -14, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#94A3B8';
      drawRoundedRect(ctx, -12, -16, 5, 2.5, 1);
      ctx.fill();
    }

    // Porcelain bowl & seat
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(0, 3, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isModern ? '#0EA5E9' : '#94A3B8';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.fillStyle = isModern ? '#E0F2FE' : '#BAE6FD';
    ctx.beginPath();
    ctx.ellipse(0, 3, 7.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'sofa') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    drawRoundedRect(ctx, -26, -30, 56, 66, 12);
    ctx.fill();
    drawRoundedRect(ctx, -28, -33, 56, 66, 12);
    ctx.fillStyle = '#6D8B74';
    ctx.fill();
    ctx.strokeStyle = '#536D59';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRect(ctx, -23, -27, 15, 54, 6);
    ctx.fillStyle = '#5B7662';
    ctx.fill();
    drawRoundedRect(ctx, -5, -26, 28, 24, 6);
    ctx.fillStyle = '#7E9E85';
    ctx.fill();
    drawRoundedRect(ctx, -5, 2, 28, 24, 6);
    ctx.fill();
  } else if (item.type === 'table') {
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    drawRoundedRect(ctx, -20, -22, 44, 48, 9);
    ctx.fill();
    drawRoundedRect(ctx, -22, -24, 44, 48, 9);
    ctx.fillStyle = '#9C6B43';
    ctx.fill();
    ctx.strokeStyle = '#7A502E';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRect(ctx, -13, -15, 20, 14, 2);
    ctx.fillStyle = '#F2E9E4';
    ctx.fill();
    ctx.fillStyle = '#E09F3E';
    ctx.beginPath();
    ctx.arc(8, 10, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    item.type === 'bookshelf' ||
    item.type === 'bookshelf_classic' ||
    item.type === 'bookshelf_luxury'
  ) {
    const isClassic = item.type === 'bookshelf_classic';
    const isLuxury = item.type === 'bookshelf_luxury';
    const w = isLuxury ? 78 : isClassic ? 74 : 70;
    const h = isLuxury ? 42 : 38;
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, -w / 2 + 1, -h / 2 + 2, w, h, 6);
    ctx.fill();
    drawRoundedRect(ctx, -w / 2, -h / 2, w, h, 6);
    ctx.fillStyle = isLuxury ? '#451A03' : isClassic ? '#6B2F1B' : '#7D5434';
    ctx.fill();
    ctx.strokeStyle = isLuxury ? '#F59E0B' : isClassic ? '#431407' : '#5E3D23';
    ctx.lineWidth = isLuxury ? 2.4 : 2;
    ctx.stroke();

    const bookColors = isLuxury
      ? ['#991B1B', '#1E3A8A', '#065F46', '#F59E0B', '#581C87', '#B45309', '#0F766E']
      : ['#E07A5F', '#F2CC8F', '#81B29A', '#3D405B', '#E5989B', '#98C1D9'];
    const slots = isLuxury ? 7 : 6;
    for (let i = 0; i < slots; i++) {
      ctx.fillStyle = bookColors[i % bookColors.length];
      drawRoundedRect(ctx, -w / 2 + 6 + i * 9.5, -h / 2 + 6, 7.8, h - 13, 2);
      ctx.fill();
      if (isLuxury || isClassic) {
        ctx.fillStyle = '#FDE68A';
        ctx.fillRect(-w / 2 + 7 + i * 9.5, -h / 2 + 10, 5.8, 2);
      }
    }
    if (isLuxury) {
      // Decorative reading lamp glow orb on corner
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(w / 2 - 7, -h / 2 + 5, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (isHovered) {
      const label = 'Estante (clique)';
      ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
      const lw = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, -lw / 2, -h / 2 - 21, lw, 17, 5);
      ctx.fillStyle = '#3E2723';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -h / 2 - 12.5);
    }
  } else if (item.type === 'grass_tuft') {
    const sway = Math.sin(timeSec * 2.1 + item.x * 0.04) * 1.8;
    ctx.fillStyle = 'rgba(72, 126, 48, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 6, 14, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#4E873B';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    const blades = [
      { bx: -7, tx: -11 + sway, ty: -8 },
      { bx: -2, tx: -3 + sway * 1.1, ty: -12 },
      { bx: 3, tx: 5 + sway * 0.9, ty: -11 },
      { bx: 7, tx: 12 + sway, ty: -7 },
    ];
    for (const b of blades) {
      ctx.beginPath();
      ctx.moveTo(b.bx, 4);
      ctx.quadraticCurveTo(b.bx, b.ty * 0.4, b.tx, b.ty);
      ctx.stroke();
    }
  } else if (item.type === 'pebble_stone') {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.ellipse(2, 4, 16, 11, 0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#D7CFC2';
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 11, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B4AA99';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.fillStyle = '#EAE4DA';
    ctx.beginPath();
    ctx.ellipse(-4, -3, 6, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C6BEB0';
    ctx.beginPath();
    ctx.arc(10, 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'wildflower') {
    const sway = Math.sin(timeSec * 2.2 + item.y * 0.05) * 1.5;
    ctx.fillStyle = '#558B3E';
    ctx.beginPath();
    ctx.ellipse(-4, 6, 6, 3, -0.4, 0, Math.PI * 2);
    ctx.ellipse(4, 6, 6, 3, 0.4, 0, Math.PI * 2);
    ctx.fill();

    const isPink = Math.floor((item.x + item.y) / 40) % 2 === 0;
    ctx.fillStyle = isPink ? '#F9A8D4' : '#FEF08A';
    for (let p = 0; p < 5; p++) {
      const ang = (p * Math.PI * 2) / 5 + sway * 0.05;
      ctx.beginPath();
      ctx.arc(sway + Math.cos(ang) * 5.5, -2 + Math.sin(ang) * 5.5, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(sway, -2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'bush') {
    const sway = Math.sin(timeSec * 1.6 + item.x * 0.02) * 0.8;
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(2, 6, 20, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3F7D3E';
    ctx.beginPath();
    ctx.arc(-7 + sway, 1, 11, 0, Math.PI * 2);
    ctx.arc(7 + sway, 1, 11, 0, Math.PI * 2);
    ctx.arc(sway, -6, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5FA35D';
    ctx.beginPath();
    ctx.arc(-4 + sway, -3, 8, 0, Math.PI * 2);
    ctx.arc(5 + sway, -2, 7.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FBCFE8';
    ctx.beginPath();
    ctx.arc(-5 + sway, -5, 2.2, 0, Math.PI * 2);
    ctx.arc(6 + sway, -1, 2.2, 0, Math.PI * 2);
    ctx.arc(1 + sway, 4, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'kitchen_sink') {
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    drawRoundedRect(ctx, -18, -16, 38, 38, 6);
    ctx.fill();
    drawRoundedRect(ctx, -19, -19, 38, 38, 6);
    ctx.fillStyle = item.color ?? '#F5F0E6';
    ctx.fill();
    ctx.strokeStyle = '#C8BEAA';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Warm wood front cabinet trim
    drawRoundedRect(ctx, -18, 13, 36, 5, 2);
    ctx.fillStyle = '#BA8759';
    ctx.fill();

    // Stainless steel basin
    drawRoundedRect(ctx, -13, -11, 26, 20, 4);
    ctx.fillStyle = '#CFD9DF';
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Drain
    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Chrome faucet
    ctx.fillStyle = '#94A3B8';
    drawRoundedRect(ctx, -4, -16, 8, 4, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, -6);
    ctx.stroke();

    if (dirtyDishesOnItem > 0) {
      drawDirtyDishesOverlay(ctx, dirtyDishesOnItem, timeSec, alpha, isHovered);
    }
  } else if (item.type === 'kitchen_counter') {
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    drawRoundedRect(ctx, -18, -16, 38, 38, 6);
    ctx.fill();
    drawRoundedRect(ctx, -19, -19, 38, 38, 6);
    ctx.fillStyle = item.color ?? '#F5F0E6';
    ctx.fill();
    ctx.strokeStyle = '#C8BEAA';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    drawRoundedRect(ctx, -18, 13, 36, 5, 2);
    ctx.fillStyle = '#BA8759';
    ctx.fill();

    // Wooden cutting board
    drawRoundedRect(ctx, -11, -9, 22, 16, 3);
    ctx.fillStyle = '#C8925C';
    ctx.fill();
    ctx.strokeStyle = '#A4713E';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (dirtyDishesOnItem > 0) {
      drawDirtyDishesOverlay(ctx, dirtyDishesOnItem, timeSec, alpha, isHovered);
    }
  } else if (item.type === 'kitchen_stove') {
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    drawRoundedRect(ctx, -18, -16, 38, 38, 6);
    ctx.fill();
    drawRoundedRect(ctx, -19, -19, 38, 38, 6);
    ctx.fillStyle = item.color ?? '#F5F0E6';
    ctx.fill();
    ctx.strokeStyle = '#C8BEAA';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    drawRoundedRect(ctx, -18, 13, 36, 5, 2);
    ctx.fillStyle = '#475569';
    ctx.fill();

    // Glass cooktop inset
    drawRoundedRect(ctx, -14, -14, 28, 24, 4);
    ctx.fillStyle = '#334155';
    ctx.fill();

    // 4 burners
    const burners = [
      { bx: -6, by: -7, r: 4.2 },
      { bx: 6, by: -7, r: 3.6 },
      { bx: -6, by: 3, r: 3.6 },
      { bx: 6, by: 3, r: 4.4 },
    ];
    for (const b of burners) {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(b.bx, b.by, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Small stove control knobs
    ctx.fillStyle = '#E2E8F0';
    for (let k = -9; k <= 9; k += 6) {
      ctx.beginPath();
      ctx.arc(k, 15.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.type === 'kitchen_stove_inox') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, -18, -16, 38, 38, 6);
    ctx.fill();
    // Brushed stainless steel body
    drawRoundedRect(ctx, -19, -19, 38, 38, 6);
    const inoxGrad = ctx.createLinearGradient(-19, -19, 19, 19);
    inoxGrad.addColorStop(0, '#E2E8F0');
    inoxGrad.addColorStop(0.5, '#CBD5E1');
    inoxGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = item.color ?? inoxGrad;
    ctx.fill();
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Oven panel front trim
    drawRoundedRect(ctx, -18, 12, 36, 6, 2);
    ctx.fillStyle = '#1E293B';
    ctx.fill();

    // Black ceramic induction/chef cooktop
    drawRoundedRect(ctx, -15, -15, 30, 24, 4);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 4 glowing chef burners
    const chefBurners = [
      { bx: -7, by: -8, r: 4.5, glow: '#38BDF8' },
      { bx: 7, by: -8, r: 4.0, glow: '#F97316' },
      { bx: -7, by: 2.5, r: 3.8, glow: '#94A3B8' },
      { bx: 7, by: 2.5, r: 4.6, glow: '#38BDF8' },
    ];
    for (const b of chefBurners) {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(b.bx, b.by, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = b.glow;
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }

    // Chrome knobs + digital LED indicator
    ctx.fillStyle = '#F8FAFC';
    for (let k = -11; k <= 5; k += 5) {
      ctx.beginPath();
      ctx.arc(k, 15, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#38BDF8';
    drawRoundedRect(ctx, 9, 13.7, 5, 2.6, 1);
    ctx.fill();
  } else if (item.type === 'stove_cooktop' || item.type === 'stove_chef_luxury') {
    const isChef = item.type === 'stove_chef_luxury';
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, isChef ? -20 : -18, -16, isChef ? 42 : 38, 38, 6);
    ctx.fill();

    // Granite / marble surround
    drawRoundedRect(ctx, isChef ? -21 : -19, -19, isChef ? 42 : 38, 38, 6);
    ctx.fillStyle = isChef ? '#1C1917' : '#F5F0E6';
    ctx.fill();
    ctx.strokeStyle = isChef ? '#F59E0B' : '#A8A29E';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Tempered glass cooktop surface
    drawRoundedRect(ctx, isChef ? -17 : -15, -15, isChef ? 34 : 30, 26, 4);
    ctx.fillStyle = '#090D16';
    ctx.fill();

    const ringColor = isChef ? '#F97316' : '#EF4444';
    const spots = [
      { bx: -7, by: -7, r: 4.5 },
      { bx: 7, by: -7, r: 4.0 },
      { bx: -7, by: 4, r: 3.8 },
      { bx: 7, by: 4, r: 4.6 },
    ];
    for (const b of spots) {
      ctx.strokeStyle = ringColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.bx, b.by, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (isChef) {
      // Copper gourmet pan on front right burner
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.arc(7, 4, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    // Gold/touch controls
    ctx.fillStyle = isChef ? '#FBBF24' : '#38BDF8';
    drawRoundedRect(ctx, -10, 14, 20, 2.5, 1);
    ctx.fill();
  } else if (item.type === 'rug_living') {
    drawRoundedRect(ctx, -110, -75, 220, 150, 16);
    ctx.fillStyle = item.color ?? '#EAE0D0';
    ctx.fill();
    ctx.strokeStyle = '#C99E76';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    drawRoundedRect(ctx, -95, -60, 190, 120, 10);
    ctx.strokeStyle = '#D9B99B';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (item.type === 'rug_bedroom') {
    drawRoundedRect(ctx, -62, -38, 124, 76, 12);
    ctx.fillStyle = item.color ?? '#F3E8FF';
    ctx.fill();
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawRoundedRect(ctx, -50, -28, 100, 56, 8);
    ctx.strokeStyle = '#DDD6FE';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  } else if (item.type === 'rug_bathroom') {
    drawRoundedRect(ctx, -31, -14, 62, 28, 8);
    ctx.fillStyle = item.color ?? '#BAE6FD';
    ctx.fill();
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.4;
    for (let rx = -20; rx <= 20; rx += 10) {
      ctx.beginPath();
      ctx.moveTo(rx, -9);
      ctx.lineTo(rx, 9);
      ctx.stroke();
    }
  } else if (item.type === 'fishing_rod') {
    // Wooden stand & bait bucket
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bait bucket
    drawRoundedRect(ctx, -14, -2, 15, 16, 4);
    ctx.fillStyle = '#64748B';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(-6.5, 0, 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Angled bamboo fishing rod
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(4, 14);
    ctx.lineTo(15, -22);
    ctx.stroke();

    // Fishing line + red/white bobber
    const bobSwing = Math.sin(timeSec * 2.4 + item.x) * 1.8;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(15, -22);
    ctx.lineTo(17 + bobSwing, -5);
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(17 + bobSwing, -4, 3.2, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(17 + bobSwing, -4, 3.2, 0, Math.PI);
    ctx.fill();
  } else if (item.type === 'basketball_hoop') {
    // Ground base shadow
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Weighted base
    drawRoundedRect(ctx, -14, 8, 28, 12, 4);
    ctx.fillStyle = '#334155';
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Pole
    drawRoundedRect(ctx, -3, -22, 6, 32, 2);
    ctx.fillStyle = '#475569';
    ctx.fill();

    // Backboard
    drawRoundedRect(ctx, -20, -40, 40, 24, 4);
    ctx.fillStyle = '#F8FAFC';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Inner shooter square
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-7, -33, 14, 11);

    // Net
    ctx.strokeStyle = 'rgba(255,255,255,0.88)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-7, -21);
    ctx.lineTo(-4, -10);
    ctx.lineTo(4, -10);
    ctx.lineTo(7, -21);
    ctx.moveTo(-4, -21);
    ctx.lineTo(0, -10);
    ctx.moveTo(4, -21);
    ctx.lineTo(0, -10);
    ctx.stroke();

    // Orange rim
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -21, 9, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (item.type === 'arcade_cabinet') {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    drawRoundedRect(ctx, -18, -18, 38, 42, 6);
    ctx.fill();

    // Cabinet body
    drawRoundedRect(ctx, -19, -24, 38, 46, 6);
    ctx.fillStyle = '#312E81';
    ctx.fill();
    ctx.strokeStyle = '#1E1B4B';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Marquee banner
    drawRoundedRect(ctx, -15, -21, 30, 7, 2);
    ctx.fillStyle = '#F59E0B';
    ctx.fill();

    // Glowing CRT screen
    drawRoundedRect(ctx, -14, -11, 28, 18, 3);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    if (!item.isBroken && !powerBlocked) {
      const glow = 0.65 + 0.35 * Math.sin(timeSec * 3.5 + item.x);
      ctx.fillStyle = `rgba(56, 189, 248, ${(0.35 * glow).toFixed(2)})`;
      ctx.fillRect(-12, -9, 24, 14);
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(2, -9, 4, 6);
      ctx.fillRect(2, 0, 4, 5);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-5, -2, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Control deck with joystick + buttons
    drawRoundedRect(ctx, -16, 9, 32, 9, 2);
    ctx.fillStyle = '#4338CA';
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-8, 13, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(4, 13, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(9, 12, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (
    item.type === 'acoustic_guitar' ||
    item.type === 'guitar_electric' ||
    item.type === 'guitar_pro'
  ) {
    const isElectric = item.type === 'guitar_electric';
    const isPro = item.type === 'guitar_pro';
    // Stand shadow
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // A-frame guitar stand legs
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-10, 14);
    ctx.lineTo(0, -4);
    ctx.lineTo(10, 14);
    ctx.stroke();

    if (isElectric || isPro) {
      // Mini amp next to electric guitar
      drawRoundedRect(ctx, 9, 2, 11, 12, 2);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = isPro ? '#F59E0B' : '#475569';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#334155';
      ctx.fillRect(11, 5, 7, 7);
    }

    ctx.save();
    ctx.rotate(0.22);
    if (isElectric || isPro) {
      // Electric guitar cutaway body
      ctx.fillStyle = isPro ? '#7C2D12' : '#DC2626';
      ctx.strokeStyle = isPro ? '#FBBF24' : '#450A0A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-8, -4);
      ctx.quadraticCurveTo(-11, 10, 0, 14);
      ctx.quadraticCurveTo(11, 10, 8, -4);
      ctx.lineTo(4, -7);
      ctx.lineTo(1, -2);
      ctx.lineTo(-4, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White pickguard & pickups
      ctx.fillStyle = isPro ? '#FEF3C7' : '#F8FAFC';
      ctx.fillRect(-5, -1, 5, 8);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-3.5, 1, 7, 2.5);
      ctx.fillRect(-3.5, 5, 7, 2.5);
    } else {
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 6, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -4, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.arc(0, -1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-3.5, 6.5, 7, 2);
    }

    // Neck & headstock
    drawRoundedRect(ctx, -2, -23, 4, 16, 1);
    ctx.fillStyle = isPro ? '#1E293B' : '#78350F';
    ctx.fill();
    drawRoundedRect(ctx, -3, -27, 6, 5, 1.5);
    ctx.fillStyle = isPro ? '#F59E0B' : '#451A03';
    ctx.fill();
    ctx.restore();
  } else if (
    item.type === 'keyboard_basic' ||
    item.type === 'piano_upright' ||
    item.type === 'piano_grand'
  ) {
    const isGrand = item.type === 'piano_grand';
    const isUpright = item.type === 'piano_upright';
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, isGrand ? -28 : -24, -14, isGrand ? 58 : 48, isGrand ? 36 : 30, 8);
    ctx.fill();

    if (isGrand) {
      // Grand piano curved glossy wing body
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-26, -12);
      ctx.quadraticCurveTo(-24, -26, 4, -22);
      ctx.quadraticCurveTo(28, -16, 26, 4);
      ctx.lineTo(26, 14);
      ctx.lineTo(-26, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gold harp inside
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-14, -14);
      ctx.lineTo(14, -4);
      ctx.moveTo(-10, -8);
      ctx.lineTo(12, 0);
      ctx.stroke();
    } else if (isUpright) {
      drawRoundedRect(ctx, -25, -20, 50, 32, 5);
      ctx.fillStyle = '#5C2D16';
      ctx.fill();
      ctx.strokeStyle = '#2B1308';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Sheet music stand
      drawRoundedRect(ctx, -10, -17, 20, 9, 2);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();
    } else {
      // X-stand legs
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.lineTo(-10, 15);
      ctx.moveTo(16, 2);
      ctx.lineTo(10, 15);
      ctx.stroke();
      drawRoundedRect(ctx, -23, -12, 46, 16, 4);
      ctx.fillStyle = '#1E293B';
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // White & black piano keybed
    const keyY = isGrand ? 5 : isUpright ? 2 : -4;
    drawRoundedRect(ctx, -21, keyY, 42, 7, 1.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    for (let kx = -18; kx <= 14; kx += 6) {
      if (kx === -6 || kx === 12) continue;
      ctx.fillRect(kx, keyY, 3, 4.2);
    }
  } else if (
    item.type === 'drums_basic' ||
    item.type === 'drums_rock' ||
    item.type === 'drums_pro'
  ) {
    const isRock = item.type === 'drums_rock';
    const isPro = item.type === 'drums_pro';
    const shellColor = isPro ? '#F59E0B' : isRock ? '#DC2626' : '#2563EB';
    const shellStroke = isPro ? '#78350F' : isRock ? '#7F1D1D' : '#1E3A8A';

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(0, 10, isPro ? 28 : 23, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bass drum center
    ctx.fillStyle = shellColor;
    ctx.strokeStyle = shellStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 3, isPro ? 14 : 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFBEB';
    ctx.beginPath();
    ctx.arc(0, 3, isPro ? 10 : 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Side snare & floor tom
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = shellStroke;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-16, 4, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16, 5, isPro ? 8.5 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Metallic crash / ride cymbals
    const cymbalWobble = petUsingThis ? Math.sin(timeSec * 18) * 1.4 : 0;
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(-18, -12 + cymbalWobble, 9, 4, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(18, -11 - cymbalWobble, isPro ? 10.5 : 8.5, 4, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (isPro || isRock) {
      ctx.beginPath();
      ctx.ellipse(0, -15 + cymbalWobble * 0.5, 7.5, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (item.type === 'bed_comfy') {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    drawRoundedRect(ctx, -31, -21, 66, 48, 12);
    ctx.fill();

    // Rich mahogany headboard & frame
    drawRoundedRect(ctx, -33, -24, 66, 48, 11);
    ctx.fillStyle = '#7C2D12';
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Plush white mattress
    drawRoundedRect(ctx, -29, -18, 58, 38, 8);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();

    // Dual fluffy pillows
    drawRoundedRect(ctx, -25, -15, 22, 12, 4);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    drawRoundedRect(ctx, 3, -15, 22, 12, 4);
    ctx.fill();

    // Luxury velvet quilt + gold trim
    drawRoundedRect(ctx, -29, -1, 58, 22, 7);
    ctx.fillStyle = '#0F766E';
    ctx.fill();
    drawRoundedRect(ctx, -29, -1, 58, 5, 2);
    ctx.fillStyle = '#F59E0B';
    ctx.fill();
  } else if (item.type === 'bed_luxury') {
    // Cama Grande Luxo (tufted cream & gold frame + plush velvet spread)
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    drawRoundedRect(ctx, -34, -24, 72, 54, 14);
    ctx.fill();
    drawRoundedRect(ctx, -36, -27, 72, 54, 12);
    ctx.fillStyle = '#4C1D95';
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Four gold corner finials
    ctx.fillStyle = '#FBBF24';
    for (const [fx, fy] of [[-34, -25], [34, -25], [-34, 25], [34, 25]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    drawRoundedRect(ctx, -31, -21, 62, 42, 9);
    ctx.fillStyle = '#FFFBEB';
    ctx.fill();
    drawRoundedRect(ctx, -27, -18, 24, 12, 4);
    ctx.fillStyle = '#FDE68A';
    ctx.fill();
    drawRoundedRect(ctx, 3, -18, 24, 12, 4);
    ctx.fill();
    drawRoundedRect(ctx, -31, -1, 62, 23, 8);
    ctx.fillStyle = '#6D28D9';
    ctx.fill();
    drawRoundedRect(ctx, -31, -1, 62, 5, 2);
    ctx.fillStyle = '#FBBF24';
    ctx.fill();
  } else if (item.type === 'side_table') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    drawRoundedRect(ctx, -14, -12, 30, 28, 7);
    ctx.fill();
    drawRoundedRect(ctx, -16, -15, 30, 28, 7);
    ctx.fillStyle = '#9C6B43';
    ctx.fill();
    ctx.strokeStyle = '#6B4223';
    ctx.lineWidth = 2;
    ctx.stroke();
    drawRoundedRect(ctx, -12, -11, 22, 20, 4);
    ctx.fillStyle = '#B88456';
    ctx.fill();
  } else if (item.type === 'armchair') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    drawRoundedRect(ctx, -19, -16, 40, 38, 10);
    ctx.fill();
    drawRoundedRect(ctx, -20, -19, 40, 38, 10);
    ctx.fillStyle = '#C26D53';
    ctx.fill();
    ctx.strokeStyle = '#8F4632';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Backrest & cozy seat cushion
    drawRoundedRect(ctx, -16, -15, 32, 10, 4);
    ctx.fillStyle = '#A8563E';
    ctx.fill();
    drawRoundedRect(ctx, -13, -3, 26, 18, 5);
    ctx.fillStyle = '#E08E75';
    ctx.fill();
  } else if (item.type === 'dining_table') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, -34, -22, 72, 48, 10);
    ctx.fill();
    // 4 tucked wooden chairs
    ctx.fillStyle = '#784824';
    for (const [cx, cy] of [[-18, -26], [8, -26], [-18, 18], [8, 18]]) {
      drawRoundedRect(ctx, cx, cy, 14, 10, 3);
      ctx.fill();
    }
    // Table top
    drawRoundedRect(ctx, -34, -21, 68, 42, 8);
    ctx.fillStyle = '#A47148';
    ctx.fill();
    ctx.strokeStyle = '#6F4523';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Runner & small flower bowl
    drawRoundedRect(ctx, -28, -6, 56, 12, 3);
    ctx.fillStyle = '#F5EBE0';
    ctx.fill();
    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.arc(-2, -1, 2.2, 0, Math.PI * 2);
    ctx.arc(2.5, 1, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (item.type === 'floor_lamp') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath();
    ctx.ellipse(2, 14, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Metal base & slender pole
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.arc(0, 12, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -14);
    ctx.stroke();
    // Warm lampshade
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(12, -10);
    ctx.lineTo(8, -26);
    ctx.lineTo(-8, -26);
    ctx.closePath();
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (!utilitiesCut) {
      const pulse = 0.25 + 0.1 * Math.sin(timeSec * 2.3 + item.x);
      const halo = ctx.createRadialGradient(0, -18, 2, 0, -18, 26);
      halo.addColorStop(0, `rgba(253, 224, 71, ${pulse.toFixed(2)})`);
      halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -18, 26, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (item.type === 'indoor_pot') {
    const swayRot = Math.sin(timeSec * 1.2 + item.x * 0.03) * 0.03;
    ctx.fillStyle = 'rgba(0,0,0,0.13)';
    ctx.beginPath();
    ctx.arc(2, 4, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#C97B57';
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9A5639';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    ctx.save();
    ctx.rotate(swayRot);
    ctx.fillStyle = '#4F8A54';
    for (let a = 0; a < 5; a++) {
      const ang = (a * Math.PI * 2) / 5 + 0.3;
      ctx.beginPath();
      ctx.ellipse(Math.cos(ang) * 9, Math.sin(ang) * 9, 9, 5, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6DB36F';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (potCooldownSec > 0) {
      if (isHovered || isSelected) {
        const label = `⏳ ${potCooldownSec}s`;
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        const lw = ctx.measureText(label).width + 10;
        drawRoundedRect(ctx, -lw / 2, -34, lw, 16, 5);
        ctx.fillStyle = '#475569';
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, -26);
      }
    } else {
      const bob = Math.sin(timeSec * 3.5 + item.x) * 2;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(10, -14 + bob, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  } else if (item.type === 'phone_classic') {
    const shakeX = phoneRinging ? Math.sin(timeSec * 38) * 2.2 : 0;
    const shakeY = phoneRinging ? -Math.abs(Math.sin(timeSec * 26)) * 2.5 : 0;
    ctx.save();
    ctx.translate(shakeX, -8 + shakeY);

    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    drawRoundedRect(ctx, -10, -6, 22, 16, 4);
    ctx.fill();

    // Retro phone base
    drawRoundedRect(ctx, -11, -8, 22, 16, 4);
    ctx.fillStyle = '#B91C1C';
    ctx.fill();
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rotary dial circle
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(0, 2, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(0, 2, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Handset receiver across top
    drawRoundedRect(ctx, -13, -12, 26, 6, 3);
    ctx.fillStyle = '#991B1B';
    ctx.fill();
    ctx.strokeStyle = '#450A0A';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    if (phoneRinging) {
      // Animated ring arcs + badge
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      const ringPhase = (timeSec * 3) % 1;
      ctx.globalAlpha = alpha * (1 - ringPhase);
      ctx.beginPath();
      ctx.arc(0, -8, 15 + ringPhase * 12, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.globalAlpha = alpha;

      const label = '📞 Tocando!';
      ctx.font = '800 10.5px "Plus Jakarta Sans", sans-serif';
      const lw = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, -lw / 2, -34, lw, 17, 5);
      ctx.fillStyle = '#DC2626';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -25.5);
    } else if (isHovered) {
      const label = 'Telefone Clássico';
      ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
      const lw = ctx.measureText(label).width + 10;
      drawRoundedRect(ctx, -lw / 2, -31, lw, 16, 5);
      ctx.fillStyle = '#2B2520';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -23);
    }
    ctx.restore();
  } else if (item.type === 'nightstand_lamp') {
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    drawRoundedRect(ctx, -14, -10, 30, 28, 6);
    ctx.fill();

    // Wooden nightstand table
    drawRoundedRect(ctx, -15, -13, 30, 28, 5);
    ctx.fillStyle = '#92400E';
    ctx.fill();
    ctx.strokeStyle = '#451A03';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Drawer line & gold knob
    drawRoundedRect(ctx, -11, 2, 22, 10, 2);
    ctx.fillStyle = '#B45309';
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 7, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Lamp base & warm shade
    ctx.fillStyle = '#D97706';
    drawRoundedRect(ctx, -3, -10, 6, 7, 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-10, -9);
    ctx.lineTo(10, -9);
    ctx.lineTo(6, -21);
    ctx.lineTo(-6, -21);
    ctx.closePath();
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Soft ambient halo around lamp shade (only when power is on)
    if (!utilitiesCut) {
      const pulse = 0.25 + 0.1 * Math.sin(timeSec * 2.5 + item.x);
      const halo = ctx.createRadialGradient(0, -15, 2, 0, -15, 22);
      halo.addColorStop(0, `rgba(253, 224, 71, ${pulse.toFixed(2)})`);
      halo.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, -15, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (
    item.type === 'tv' ||
    item.type === 'tv_led' ||
    item.type === 'tv_4k' ||
    item.type === 'tv_oled_luxury'
  ) {
    const isLed = item.type === 'tv_led';
    const is4k = item.type === 'tv_4k';
    const isOled = item.type === 'tv_oled_luxury';
    const screenOff = item.isBroken || powerBlocked;
    const width = isOled ? 54 : is4k ? 48 : isLed ? 44 : 40;
    const halfW = width / 2;

    // TV stand shadow & console
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, -halfW - 3, -10, width + 8, 30, 6);
    ctx.fill();

    drawRoundedRect(ctx, -halfW - 4, -4, width + 8, 22, 5);
    ctx.fillStyle = isOled ? '#1E293B' : is4k ? '#334155' : isLed ? '#475569' : '#8C5E37';
    ctx.fill();
    ctx.strokeStyle = isOled ? '#F59E0B' : '#1E293B';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Side cinema speakers for OLED Luxury
    if (isOled) {
      ctx.fillStyle = '#0F172A';
      drawRoundedRect(ctx, -halfW - 10, -24, 7, 36, 2);
      ctx.fill();
      drawRoundedRect(ctx, halfW + 3, -24, 7, 36, 2);
      ctx.fill();
    }

    // TV frame
    drawRoundedRect(ctx, -halfW, isOled || is4k ? -26 : -24, width, isOled ? 27 : 24, 4);
    ctx.fillStyle = isOled ? '#020617' : '#1E293B';
    ctx.fill();
    ctx.strokeStyle = isOled ? '#FBBF24' : '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // TV screen
    const pad = isOled || is4k ? 2.5 : 4;
    drawRoundedRect(ctx, -halfW + pad, (isOled || is4k ? -26 : -24) + pad, width - pad * 2, (isOled ? 27 : 24) - pad * 2, 2);
    if (screenOff) {
      ctx.fillStyle = '#0F172A';
      ctx.fill();
    } else if (petUsingThis && tvActiveChannel === 'football') {
      ctx.fillStyle = '#15803D';
      ctx.fill();
      ctx.strokeStyle = '#BBF7D0';
      ctx.lineWidth = 1;
      ctx.strokeRect(-halfW + pad + 4, -20, width - pad * 2 - 8, 12);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(Math.sin(timeSec * 5) * 6, -14, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (petUsingThis && tvActiveChannel === 'news') {
      ctx.fillStyle = '#1E3A8A';
      ctx.fill();
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-halfW + pad + 2, -10, width - pad * 2 - 4, 4);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-halfW + pad + 3, -19, 10, 7);
    } else if (petUsingThis && tvActiveChannel === 'movies') {
      ctx.fillStyle = '#581C87';
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(0, -14, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = petUsingThis ? '#38BDF8' : isOled ? '#0EA5E9' : '#1D4ED8';
      ctx.fill();
      const pulse = 0.65 + 0.35 * Math.sin(timeSec * 4 + item.x);
      ctx.fillStyle = `rgba(250, 204, 21, ${(0.55 * pulse).toFixed(2)})`;
      ctx.fillRect(-halfW + 7, -17, 12, 8);
      ctx.fillStyle = `rgba(52, 211, 153, ${(0.65 * pulse).toFixed(2)})`;
      ctx.fillRect(2, -17, 11, 10);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-halfW + 7, -7, width - 14, 2);
    }

    // Bunny-ear antenna ONLY on retro CRT TV
    if (item.type === 'tv') {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-2, -24);
      ctx.lineTo(-9, -31);
      ctx.moveTo(2, -24);
      ctx.lineTo(9, -31);
      ctx.stroke();
    }
  } else if (item.type === 'mini_lab') {
    const labOffline = item.isBroken || powerBlocked;
    // Shadow & lab bench
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    drawRoundedRect(ctx, -26, -8, 52, 30, 6);
    ctx.fill();

    drawRoundedRect(ctx, -25, -4, 50, 22, 5);
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Front cabinet panel
    drawRoundedRect(ctx, -21, 5, 42, 11, 3);
    ctx.fillStyle = '#94A3B8';
    ctx.fill();

    // Microscope on left side
    ctx.fillStyle = '#1E293B';
    drawRoundedRect(ctx, -18, -11, 10, 7, 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13, -11);
    ctx.lineTo(-15, -20);
    ctx.lineTo(-10, -23);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-9.5, -23, 2, 0, Math.PI * 2);
    ctx.fill();

    // Test tube rack in middle
    ctx.fillStyle = '#78350F';
    drawRoundedRect(ctx, -4, -10, 14, 4, 1.5);
    ctx.fill();
    const tubeColors = ['#34D399', '#38BDF8', '#A78BFA'];
    for (let t = 0; t < 3; t++) {
      drawRoundedRect(ctx, -2 + t * 4, -17, 2.5, 9, 1);
      ctx.fillStyle = labOffline ? '#94A3B8' : tubeColors[t];
      ctx.fill();
    }

    // Erlenmeyer flask on right
    ctx.beginPath();
    ctx.moveTo(15, -18);
    ctx.lineTo(18, -18);
    ctx.lineTo(22, -7);
    ctx.lineTo(11, -7);
    ctx.closePath();
    ctx.fillStyle = labOffline ? '#CBD5E1' : '#2DD4BF';
    ctx.fill();
    ctx.strokeStyle = '#0F766E';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Glowing bubbles when active
    if (!labOffline && petUsingThis) {
      const halo = ctx.createRadialGradient(16, -12, 2, 16, -12, 18);
      halo.addColorStop(0, 'rgba(45, 212, 191, 0.35)');
      halo.addColorStop(1, 'rgba(45, 212, 191, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(16, -12, 18, 0, Math.PI * 2);
      ctx.fill();

      for (let b = 0; b < 3; b++) {
        const phase = (timeSec * 1.9 + b * 0.33) % 1;
        ctx.fillStyle = `rgba(167, 243, 208, ${(1 - phase).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(15 + (b - 1) * 2.2, -19 - phase * 12, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (item.type === 'indoor_trash') {
    const showOverflow = indoorTrashFull && !carryingTrashBag;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.beginPath();
    ctx.ellipse(0, 11, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Indoor metallic/cream kitchen bin
    drawRoundedRect(ctx, -10, -10, 20, 21, 4);
    ctx.fillStyle = isHovered ? '#E2E8F0' : '#CBD5E1';
    ctx.fill();
    ctx.strokeStyle = showOverflow ? '#D97706' : isHovered ? '#F59E0B' : '#64748B';
    ctx.lineWidth = showOverflow || isHovered ? 2 : 1.5;
    ctx.stroke();

    // Pedal accent
    drawRoundedRect(ctx, -4, 8, 8, 3, 1.5);
    ctx.fillStyle = '#475569';
    ctx.fill();

    if (showOverflow) {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(0, -14, 9, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(0, -25);
      ctx.lineTo(4, -20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-4, -20);
      ctx.lineTo(4, -20);
      ctx.stroke();

      ctx.save();
      ctx.translate(9, -10);
      ctx.rotate(0.55);
      drawRoundedRect(ctx, -11, -4, 22, 5, 2.5);
      ctx.fillStyle = '#94A3B8';
      ctx.fill();
      ctx.restore();

      for (let i = 0; i < 2; i++) {
        const phase = (timeSec * 1.4 + i * 0.5) % 1;
        ctx.strokeStyle = `rgba(101, 163, 13, ${(1 - phase) * 0.65})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const wx = -5 + i * 10 + Math.sin(timeSec * 4 + i) * 2;
        const wy = -24 - phase * 12;
        ctx.moveTo(wx, wy + 5);
        ctx.quadraticCurveTo(wx + 3, wy + 2, wx, wy);
        ctx.stroke();
      }

      ctx.save();
      if (item.rotation) {
        ctx.rotate((-item.rotation * Math.PI) / 180);
      }
      const pulse = 0.92 + Math.sin(timeSec * 4.5) * 0.08;
      ctx.translate(0, -35);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#D97706';
      drawRoundedRect(ctx, -28, -9, 56, 17, 7);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('Lixo cheio!', 0, -0.5);
      ctx.restore();
    } else {
      drawRoundedRect(ctx, -11, -14, 22, 5, 2.5);
      ctx.fillStyle = '#94A3B8';
      ctx.fill();
      if (isHovered && !isSelected) {
        ctx.save();
        if (item.rotation) {
          ctx.rotate((-item.rotation * Math.PI) / 180);
        }
        ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
        const label = 'Lixeira Interna';
        const lw = ctx.measureText(label).width + 14;
        drawRoundedRect(ctx, -lw / 2, -36, lw, 18, 6);
        ctx.fillStyle = '#2B2520';
        ctx.fill();
        ctx.fillStyle = '#FAF7F2';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 0, -27);
        ctx.restore();
      }
    }
  }

  // Dirty fixture visual overlay (never showing numeric 0..100 dirtiness counter)
  if (item.isDirty) {
    ctx.save();
    ctx.fillStyle = 'rgba(120, 74, 38, 0.56)';
    ctx.beginPath();
    ctx.ellipse(-6, -2, 7.5, 4.5, 0.25, 0, Math.PI * 2);
    ctx.ellipse(7, 4, 6.2, 3.8, -0.3, 0, Math.PI * 2);
    ctx.ellipse(0, 6, 5.2, 3.2, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Two tiny flies hovering over dirty fixture
    for (let f = 0; f < 2; f++) {
      const flyAng = timeSec * (4.1 + f * 1.1) + item.x + f * Math.PI;
      const fx = Math.cos(flyAng) * (10 + f * 3);
      const fy = -11 + Math.sin(flyAng * 1.5) * 4;
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!item.isBroken) {
      const pulse = 0.88 + 0.12 * Math.sin(timeSec * 4.2);
      ctx.globalAlpha = alpha * pulse;
      const label = '🧽 Sujo!';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      const lw = ctx.measureText(label).width + 12;
      drawRoundedRect(ctx, -lw / 2, -44, lw, 17, 5);
      ctx.fillStyle = '#B45309';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -35.5);
    }
    ctx.restore();
  }

  // Broken furniture overlay: sparks / water leak + warning badge
  if (item.isBroken) {
    if (isWaterBrokenStyle(item.type)) {
      // Animated water puddle beneath fixture
      const puddleR = 19 + Math.sin(timeSec * 3.2) * 2.5;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.beginPath();
      ctx.ellipse(2, 16, puddleR, puddleR * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(14, 165, 233, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Spraying water droplets
      for (let d = 0; d < 4; d++) {
        const phase = (timeSec * 2.4 + d * 0.25) % 1;
        const ang = -Math.PI * 0.8 + d * 0.45;
        const dx = Math.cos(ang) * phase * 18;
        const dy = -8 + Math.sin(ang) * phase * 14 + phase * phase * 22;
        ctx.fillStyle = `rgba(125, 211, 252, ${(1 - phase).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (isElectricBrokenStyle(item.type)) {
      // Gray smoke puff
      const smokePhase = (timeSec * 1.1) % 1;
      ctx.fillStyle = `rgba(100, 116, 139, ${((1 - smokePhase) * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(Math.sin(timeSec * 3) * 5, -14 - smokePhase * 20, 5 + smokePhase * 5, 0, Math.PI * 2);
      ctx.fill();

      // Flickering electrical sparks
      for (let sp = 0; sp < 3; sp++) {
        const burst = Math.sin(timeSec * 16 + sp * 2.1);
        if (burst > 0.1) {
          const sx = (sp - 1) * 10 + Math.cos(timeSec * 12 + sp) * 4;
          const sy = -10 + Math.sin(timeSec * 14 + sp) * 5;
          ctx.strokeStyle = sp % 2 === 0 ? '#FACC15' : '#F97316';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx - 3, sy - 3);
          ctx.lineTo(sx + 1, sy);
          ctx.lineTo(sx - 1, sy + 2);
          ctx.lineTo(sx + 4, sy + 5);
          ctx.stroke();
        }
      }
    }

    if (!isWaterBrokenStyle(item.type) && !isElectricBrokenStyle(item.type)) {
      // Subtle structural crack lines & light dust puff for wood/furniture items
      ctx.save();
      ctx.strokeStyle = 'rgba(43, 37, 32, 0.78)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(-4, -2);
      ctx.lineTo(-7, 4);
      ctx.moveTo(5, -6);
      ctx.lineTo(10, 1);
      ctx.lineTo(6, 7);
      ctx.stroke();

      const dustPhase = (timeSec * 0.85) % 1;
      ctx.fillStyle = `rgba(214, 203, 184, ${((1 - dustPhase) * 0.45).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(Math.cos(timeSec * 2.5) * 4, -10 - dustPhase * 12, 3.5 + dustPhase * 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const pulse = 0.85 + 0.15 * Math.sin(timeSec * 5);
    ctx.save();
    ctx.globalAlpha = alpha * pulse;
    const label = isWaterBrokenStyle(item.type) && !isElectricBrokenStyle(item.type)
      ? '💧 Vazando!'
      : isElectricBrokenStyle(item.type)
        ? '⚡ Quebrado!'
        : '🔨 Quebrado!';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    const lw = ctx.measureText(label).width + 12;
    drawRoundedRect(ctx, -lw / 2, -44, lw, 17, 5);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -35.5);
    ctx.restore();
  } else if (powerBlocked && isHovered && !item.isDirty) {
    const label = '🔌 Sem Luz/Água';
    ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
    const lw = ctx.measureText(label).width + 12;
    drawRoundedRect(ctx, -lw / 2, -44, lw, 17, 5);
    ctx.fillStyle = '#B45309';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, -35.5);
  }

  ctx.restore();
}

function drawPlacementGrid(
  ctx: CanvasRenderingContext2D,
  activeType: FurnitureType,
  furniture: PlacedFurniture[],
  movingId: string | null | undefined,
  draftPos: Vec2 | null | undefined,
  hoverWorldPos: Vec2 | null,
  houseTier: HouseTier = 0
): void {
  const radius = FURNITURE_CATALOG[activeType].radius;
  const bathOnly = isBathFurniture(activeType);
  const yardOnly = isYardOnlyFurniture(activeType);
  const indoorOnly = isIndoorOnlyFurniture(activeType);
  const hb = getHouseBounds(houseTier);
  const cellsToDraw = new Set<string>();

  if (yardOnly) {
    // Full yard grid for outdoor grass, pebbles, flowers, bushes & yard minigames
    for (let row = 2; row <= 22; row++) {
      for (let col = 2; col <= 32; col++) {
        const cx = col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
        const cy = row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
        const inHouse = cx >= hb.x && cx <= hb.x + hb.w && cy >= hb.y && cy <= hb.y + hb.h;
        if (!inHouse) {
          cellsToDraw.add(`${col},${row}`);
        }
      }
    }
  } else {
    // Active indoor room tiles matching current house expansion tier
    const minCol = Math.max(2, Math.floor(hb.x / NAV_CELL_SIZE));
    const maxCol = Math.min(20, Math.floor((hb.x + hb.w) / NAV_CELL_SIZE));
    const minRow = Math.max(2, Math.floor(hb.y / NAV_CELL_SIZE));
    const maxRow = 22;
    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        cellsToDraw.add(`${col},${row}`);
      }
    }
  }

  // If moving/placing flexible furniture outdoors, also illuminate yard grid tiles around draft/hover
  if (!bathOnly && !yardOnly && !indoorOnly && !isRugFurniture(activeType)) {
    const yardAnchors = [draftPos, hoverWorldPos].filter((p): p is Vec2 => Boolean(p));
    for (const anchor of yardAnchors) {
      if (anchor.x >= 840 || anchor.x < hb.x || anchor.y < hb.y) {
        const snapped = snapToGridCenter(anchor.x, anchor.y);
        const ac = Math.floor(snapped.x / NAV_CELL_SIZE);
        const ar = Math.floor(snapped.y / NAV_CELL_SIZE);
        for (let dr = -3; dr <= 3; dr++) {
          for (let dc = -3; dc <= 3; dc++) {
            const c = ac + dc;
            const r = ar + dr;
            if (c >= 2 && c <= NAV_COLS - 2 && r >= 2 && r <= NAV_ROWS - 2) {
              cellsToDraw.add(`${c},${r}`);
            }
          }
        }
      }
    }
  }

  ctx.save();
  for (const key of cellsToDraw) {
    const [colStr, rowStr] = key.split(',');
    const col = Number(colStr);
    const row = Number(rowStr);
    const tx = col * NAV_CELL_SIZE;
    const ty = row * NAV_CELL_SIZE;
    const cx = tx + NAV_CELL_SIZE / 2;
    const cy = ty + NAV_CELL_SIZE / 2;

    const valid = canPlaceFurniture(
      cx,
      cy,
      radius,
      furniture,
      movingId ?? undefined,
      activeType,
      houseTier
    );

    ctx.fillStyle = valid ? 'rgba(16, 185, 129, 0.18)' : 'rgba(239, 68, 68, 0.18)';
    ctx.fillRect(tx + 1, ty + 1, NAV_CELL_SIZE - 2, NAV_CELL_SIZE - 2);
    ctx.strokeStyle = valid ? 'rgba(5, 150, 105, 0.36)' : 'rgba(220, 38, 38, 0.34)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tx + 1, ty + 1, NAV_CELL_SIZE - 2, NAV_CELL_SIZE - 2);
  }

  // Subtle hover cursor tile outline (never auto-commits)
  if (hoverWorldPos) {
    const hoverSnap = snapToGridCenter(hoverWorldPos.x, hoverWorldPos.y);
    const hx = hoverSnap.x - NAV_CELL_SIZE / 2;
    const hy = hoverSnap.y - NAV_CELL_SIZE / 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(hx + 2, hy + 2, NAV_CELL_SIZE - 4, NAV_CELL_SIZE - 4);
    ctx.setLineDash([]);
  }

  // Active locked draft cell highlight
  if (draftPos) {
    const draftSnap = snapToGridCenter(draftPos.x, draftPos.y);
    const validDraft = canPlaceFurniture(
      draftSnap.x,
      draftSnap.y,
      radius,
      furniture,
      movingId ?? undefined,
      activeType,
      houseTier
    );
    const dx = draftSnap.x - NAV_CELL_SIZE / 2;
    const dy = draftSnap.y - NAV_CELL_SIZE / 2;
    ctx.fillStyle = validDraft ? 'rgba(16, 185, 129, 0.34)' : 'rgba(239, 68, 68, 0.36)';
    ctx.fillRect(dx + 1, dy + 1, NAV_CELL_SIZE - 2, NAV_CELL_SIZE - 2);
    ctx.strokeStyle = validDraft ? '#059669' : '#DC2626';
    ctx.lineWidth = 3;
    ctx.strokeRect(dx + 1.5, dy + 1.5, NAV_CELL_SIZE - 3, NAV_CELL_SIZE - 3);
  }
  ctx.restore();
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export type PetMoodEmotion = 'feliz' | 'neutro' | 'emburrado' | 'bravo' | 'envergonhado' | 'ressentido';

export interface DrawPetCharacterOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  appearance: PetAppearance;
  timeSec: number;
  scale?: number;
  walkCycle?: number;
  isMoving?: boolean;
  isSleeping?: boolean;
  isEating?: boolean;
  isPainting?: boolean;
  isCalling?: boolean;
  isHappyEyes?: boolean;
  isComplaining?: boolean;
  isGrumpy?: boolean;
  moodEmotion?: PetMoodEmotion;
  isBlinking?: boolean;
  isLookingAtScreen?: boolean;
  lookX?: number;
  lookY?: number;
}

export function drawPetCharacter(opts: DrawPetCharacterOptions): void {
  const {
    ctx,
    x,
    y,
    appearance,
    timeSec,
    scale = 1,
    walkCycle = 0,
    isMoving = false,
    isSleeping = false,
    isEating = false,
    isPainting = false,
    isCalling = false,
    isHappyEyes = false,
    isComplaining = false,
    isGrumpy = false,
    moodEmotion,
    isBlinking = false,
    isLookingAtScreen = false,
    lookX = 0,
    lookY = 0,
  } = opts;
  const effectiveEmbarrassed = moodEmotion === 'envergonhado';
  const effectiveAngry = moodEmotion === 'bravo' || moodEmotion === 'ressentido';
  const effectiveGrumpy =
    !effectiveEmbarrassed && (isGrumpy || moodEmotion === 'emburrado' || effectiveAngry);
  const effectiveHappy = !effectiveEmbarrassed && (isHappyEyes || moodEmotion === 'feliz');

  const app = appearance ?? DEFAULT_APPEARANCE;
  const accent = app.accentColor || app.secondaryColor || '#E07A5F';
  const eyeColor = app.eyeColor || '#1E140E';
  const isGhost = app.bodyShape === 'ghost_tail';
  const isRobot = app.bodyShape === 'boxy_robot';

  const bounceY = isGhost
    ? -4 + Math.sin(timeSec * 3.2) * 3.5
    : isMoving
      ? -Math.abs(Math.sin(walkCycle * 2)) * 5.5
      : isSleeping
        ? Math.sin(timeSec * 2) * 1.2
        : isCalling
          ? -Math.abs(Math.sin(timeSec * 6)) * 6
          : Math.sin(timeSec * 2.8) * 1.5;

  const squashX = isMoving
    ? 1 + Math.cos(walkCycle * 2) * 0.05
    : isSleeping
      ? 1.08 + Math.sin(timeSec * 2) * 0.025
      : 1;
  const squashY = isMoving
    ? 1 - Math.cos(walkCycle * 2) * 0.05
    : isSleeping
      ? 0.88 - Math.sin(timeSec * 2) * 0.02
      : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Dynamic oval ground shadow responding to pet bounce/jump height & movement
  const airLift = Math.max(0, -bounceY);
  const shadowScale = Math.max(0.62, 1 - airLift * 0.032);
  const shadowAlpha = Math.max(0.1, (isGhost ? 0.16 : 0.22) - airLift * 0.011);
  const shadowOffsetX = isMoving ? -lookX * 1.6 : 0;
  ctx.fillStyle = `rgba(25, 18, 12, ${shadowAlpha.toFixed(2)})`;
  ctx.beginPath();
  ctx.ellipse(shadowOffsetX, 18, 20 * squashX * shadowScale, 8.6 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bounceY);
  ctx.scale(squashX, squashY);

  // Layer 1, 2, 3 & 4: Either 50-catalog species silhouette OR classic modular Pitoco anatomy
  if (app.species) {
    const species = app.species;
    const earTrait = app.earTrait ?? 'default';
    const primaryColor = app.primaryColor;
    const secondaryColor = app.secondaryColor;
    const wag = Math.sin(timeSec * (isMoving || isCalling ? 10 : 4.2)) * 0.32;
    const earBounce = isMoving ? Math.sin(walkCycle * 2 + 0.4) * 2.0 : 0;

    // 1. Species Back features
    if (species === 'mini_dragon') {
      const flap = Math.sin(timeSec * (isMoving || isCalling ? 14 : 4.5)) * 0.25;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 15, -2);
        ctx.rotate(side * (-0.18 + flap));
        ctx.fillStyle = accent;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * 15, -14, side * 20, -3);
        ctx.quadraticCurveTo(side * 13, 3, side * 14, 8);
        ctx.quadraticCurveTo(side * 6, 5, 0, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.translate(15, 7);
      ctx.rotate(wag);
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.quadraticCurveTo(10, -4, 14, -9);
      ctx.quadraticCurveTo(12, 2, 0, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (species === 'owl' || species === 'duck_bird') {
      const flap = Math.sin(timeSec * (isMoving || isCalling ? 15 : 3.5)) * 0.24;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 17, 1);
        ctx.rotate(side * (0.2 + flap));
        ctx.fillStyle = species === 'owl' ? secondaryColor : primaryColor;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(side * 3, 2, 6, 10, side * -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (species === 'turtle') {
      ctx.save();
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 1, 24.5, 19.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 1, 17, 13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (species === 'fox' || species === 'raccoon') {
      ctx.save();
      ctx.translate(14, 7);
      ctx.rotate(wag);
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(6, -1, 11, 6.5, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = species === 'fox' ? secondaryColor : accent;
      ctx.beginPath();
      ctx.ellipse(12, -3, 4.5, 4, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (species === 'cat' || species === 'dog_perky' || species === 'dog_floppy') {
      ctx.save();
      ctx.translate(15, 7);
      ctx.rotate(wag);
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(8, -8, 10, -13);
      ctx.stroke();
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    } else if (species === 'rabbit') {
      ctx.fillStyle = secondaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(16, 8, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (species === 'axolotl') {
      ctx.save();
      ctx.translate(14, 7);
      ctx.rotate(wag * 0.7);
      ctx.fillStyle = accent;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(7, 0, 10, 5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 2. Species Ears / Horns / Gills / Antennas
    if (species === 'rabbit') {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 8.5, -18 + earBounce);
        ctx.rotate(side * 0.14);
        ctx.fillStyle = primaryColor;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.ellipse(0, -8, 5.2, 13.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(0, -7, 2.5, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (species === 'dog_perky' || species === 'cat' || species === 'fox' || species === 'raccoon') {
      const earH = species === 'fox' ? -14 : -12;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 12, -15 + earBounce);
        ctx.beginPath();
        ctx.moveTo(-6, 5);
        ctx.lineTo(side * 2.5, earH);
        ctx.lineTo(7, 4);
        ctx.closePath();
        ctx.fillStyle = species === 'fox' && earTrait === 'tufted' ? accent : primaryColor;
        ctx.fill();
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 2.1;
        ctx.stroke();
        ctx.fillStyle = species === 'cat' ? accent : secondaryColor;
        ctx.beginPath();
        ctx.moveTo(-3, 3);
        ctx.lineTo(side * 1.5, earH + 5);
        ctx.lineTo(4, 2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    } else if (species === 'bear' || species === 'panda' || species === 'hamster' || species === 'capybara') {
      const earRadius = species === 'hamster' ? 5.2 : species === 'capybara' ? 4.6 : 7;
      const earColor = species === 'panda' ? secondaryColor : primaryColor;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 13.5, -14 + earBounce);
        ctx.fillStyle = earColor;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(0, 0, earRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = species === 'panda' ? primaryColor : secondaryColor;
        ctx.beginPath();
        ctx.arc(0, 0.4, earRadius * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (species === 'owl') {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 11, -16 + earBounce);
        ctx.fillStyle = accent;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-4, 3);
        ctx.lineTo(side * 5, -9);
        ctx.lineTo(5, 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (species === 'duck_bird') {
      ctx.save();
      ctx.translate(0, -19 + earBounce);
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(-2, -3, 3.2, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(2.5, -2, 2.8, 5, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (species === 'axolotl') {
      for (const side of [-1, 1]) {
        for (const ang of [-0.45, 0, 0.45]) {
          ctx.save();
          ctx.translate(side * 18, -5 + earBounce * 0.5);
          ctx.rotate(side * ang);
          ctx.fillStyle = accent;
          ctx.strokeStyle = '#3E2A1E';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(side * 5.5, 0, 6, 2.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    } else if (species === 'mini_dragon') {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 10, -16 + earBounce);
        ctx.fillStyle = accent;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-4, 4);
        ctx.quadraticCurveTo(side * 3, -10, side * 7, -12);
        ctx.quadraticCurveTo(side * 5, -1, 4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (species === 'magic_creature') {
      const sway = Math.sin(timeSec * 4.2) * 1.8;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 8, -17 + earBounce);
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(side * 4 + sway, -11);
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(side * 4 + sway, -12, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Main Cozy Species Body
    const bodyW =
      species === 'hamster' || species === 'bear' || species === 'capybara'
        ? 23.5
        : species === 'turtle'
          ? 19.5
          : 21;
    const bodyH = species === 'capybara' ? 18 : 19;

    ctx.fillStyle = primaryColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyW, bodyH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.ellipse(0, 7, bodyW * 0.56, 8.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (earTrait === 'spotted' && species !== 'panda') {
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(-11, -7, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (species === 'dog_floppy') {
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 19, -5 + earBounce * 0.6);
        ctx.rotate(side * -0.18);
        ctx.fillStyle = earTrait === 'spotted' ? secondaryColor : accent;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 4, 5.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Species Paws / Feet
    const pawOffset = isMoving ? Math.sin(walkCycle * 2) * 3.6 : 0;
    ctx.fillStyle = secondaryColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(-8.5, 15.5 + pawOffset, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.5, 15.5 - pawOffset, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scarf accessory (under face)
    if (app.accessory === 'scarf') {
      drawRoundedRect(ctx, -16, 6, 32, 7, 3.5);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      drawRoundedRect(ctx, 4, 10, 7, 10, 2.5);
      ctx.fill();
      ctx.stroke();
    }

    const faceX = isLookingAtScreen ? 0 : lookX * 4.5;
    const faceY = isLookingAtScreen ? 1.5 : lookY * 3;

    // Species facial masks (Panda / Raccoon / Owl)
    if (species === 'panda') {
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(faceX - 6.8, faceY - 3, 4.6, 5.4, -0.25, 0, Math.PI * 2);
      ctx.ellipse(faceX + 6.8, faceY - 3, 4.6, 5.4, 0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'raccoon') {
      ctx.fillStyle = accent;
      drawRoundedRect(ctx, faceX - 13, faceY - 7, 26, 7.5, 3.8);
      ctx.fill();
    } else if (species === 'owl') {
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(faceX - 6.5, faceY - 3, 5.5, 0, Math.PI * 2);
      ctx.arc(faceX + 6.5, faceY - 3, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
  // Layer 1: Back Features (bat_wings, angel_wings, tail, jetpack)
  const wingFlap = Math.sin(timeSec * (isMoving || isCalling ? 15 : 4.2)) * 0.28;
  if (app.backFeature === 'bat_wings') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 16, -2);
      ctx.rotate(side * (-0.18 + wingFlap));
      ctx.fillStyle = app.secondaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 16, -15, side * 22, -4);
      ctx.quadraticCurveTo(side * 15, 2, side * 16, 8);
      ctx.quadraticCurveTo(side * 8, 5, side * 6, 10);
      ctx.quadraticCurveTo(side * 2, 5, 0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (app.backFeature === 'angel_wings') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 16, -3);
      ctx.rotate(side * (-0.15 + wingFlap * 0.85));
      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 18, -16, side * 21, -2);
      ctx.quadraticCurveTo(side * 20, 7, side * 12, 9);
      ctx.quadraticCurveTo(side * 6, 12, 0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (app.backFeature === 'jetpack') {
    ctx.save();
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      drawRoundedRect(ctx, side * 17 - 4, -8, 8, 18, 3);
      ctx.fill();
      ctx.stroke();
      if (isMoving || isCalling) {
        const flameH = 6 + Math.sin(timeSec * 32 + side) * 3;
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.moveTo(side * 17 - 3, 10);
        ctx.lineTo(side * 17, 10 + flameH);
        ctx.lineTo(side * 17 + 3, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(side * 17, 11.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#64748B';
      }
    }
    ctx.restore();
  } else if (app.backFeature === 'tail') {
    const tailWag = Math.sin(timeSec * (isCalling || isEating ? 12 : 4.5)) * 0.38;
    ctx.save();
    ctx.translate(-lookX * 14, 6);
    ctx.rotate(tailWag);
    ctx.fillStyle = app.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(-6, 0, 9.5, 6, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Layer 2: Ears / Antennas / Horns
  const earBounce = isMoving ? Math.sin(walkCycle * 2 + 0.5) * 2.3 : 0;
  if (app.earType === 'bear_round') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 14, -14 + earBounce);
      ctx.fillStyle = app.primaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = app.secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 0.5, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (app.earType === 'cat') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 12, -16 + earBounce);
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.lineTo(side * 2, -11);
      ctx.lineTo(7, 4);
      ctx.closePath();
      ctx.fillStyle = app.primaryColor;
      ctx.fill();
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-3, 3);
      ctx.lineTo(side * 1.5, -6);
      ctx.lineTo(4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (app.earType === 'bat_pointed') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 12, -15 + earBounce);
      ctx.beginPath();
      ctx.moveTo(-5.5, 5);
      ctx.lineTo(side * 4.5, -15);
      ctx.lineTo(6.5, 4);
      ctx.closePath();
      ctx.fillStyle = app.primaryColor;
      ctx.fill();
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.fillStyle = app.secondaryColor;
      ctx.beginPath();
      ctx.moveTo(-2.5, 3);
      ctx.lineTo(side * 3, -9);
      ctx.lineTo(3.5, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (app.earType === 'antennas') {
    const sway = Math.sin(timeSec * 4.5) * 1.8;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 7, -18 + earBounce);
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(side * 4 + sway, -11);
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(side * 4 + sway, -12, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (app.earType === 'horns') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 11, -16);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(-4.5, 4);
      ctx.quadraticCurveTo(side * 4, -11, side * 8, -13);
      ctx.quadraticCurveTo(side * 5.5, -2, 4.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Layer 3: Body Shape ('round' | 'boxy_robot' | 'ghost_tail' | 'chubby')
  ctx.fillStyle = app.primaryColor;
  ctx.strokeStyle = '#3E2A1E';
  ctx.lineWidth = 2.4;

  if (isRobot) {
    drawRoundedRect(ctx, -21, -19, 42, 36, 8);
    ctx.fill();
    ctx.stroke();
    // Robot metallic seam & chest plate
    ctx.fillStyle = app.secondaryColor;
    drawRoundedRect(ctx, -13, 3, 26, 11, 3);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = isGrumpy ? '#EF4444' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 8.5, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (isGhost) {
    const wave = Math.sin(timeSec * 6) * 2.2;
    ctx.beginPath();
    ctx.arc(0, -3, 21, Math.PI, 0, false);
    ctx.lineTo(21, 13);
    ctx.quadraticCurveTo(15, 19 + wave, 9, 14);
    ctx.quadraticCurveTo(3, 9 - wave, 0, 15);
    ctx.quadraticCurveTo(-3, 20 + wave, -9, 14);
    ctx.quadraticCurveTo(-15, 9 - wave, -21, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Subtle spectral inner glow
    ctx.fillStyle = app.secondaryColor;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.ellipse(0, 4, 12, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else {
    const bodyW = app.bodyShape === 'chubby' ? 25.5 : 22;
    const bodyH = app.bodyShape === 'chubby' ? 20.5 : 19;
    ctx.beginPath();
    ctx.ellipse(0, 0, bodyW, bodyH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Belly patch
    ctx.fillStyle = app.secondaryColor;
    ctx.beginPath();
    ctx.ellipse(0, 7, app.bodyShape === 'chubby' ? 15 : 13, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layer 4: Paws / Feet (ghosts float without feet)
  if (!isGhost) {
    const pawOffset = isMoving ? Math.sin(walkCycle * 2) * 4 : 0;
    ctx.fillStyle = app.secondaryColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 2;
    if (isRobot) {
      drawRoundedRect(ctx, -13, 14 + pawOffset, 8, 6, 2);
      ctx.fill();
      ctx.stroke();
      drawRoundedRect(ctx, 5, 14 - pawOffset, 8, 6, 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(-9, 16 + pawOffset, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(9, 16 - pawOffset, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // Accessory: Scarf (under face)
  if (app.accessory === 'scarf') {
    drawRoundedRect(ctx, -16, 6, 32, 7, 3.5);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    drawRoundedRect(ctx, 4, 10, 7, 10, 2.5);
    ctx.fill();
    ctx.stroke();
  }
  }

  // Layer 5: Face & Expressions
  const faceX = isLookingAtScreen ? 0 : lookX * 4.5;
  const faceY = isLookingAtScreen ? 1.5 : lookY * 3;

  // Cheeks
  if (!isRobot || Boolean(app.species)) {
    if (effectiveEmbarrassed) {
      ctx.fillStyle = 'rgba(244, 63, 94, 0.56)';
      ctx.beginPath();
      ctx.ellipse(faceX - 11.5, faceY + 2.4, 5.2, 3.2, 0, 0, Math.PI * 2);
      ctx.ellipse(faceX + 11.5, faceY + 2.4, 5.2, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
      ctx.lineWidth = 1.1;
      for (const side of [-1, 1]) {
        const bx = faceX + side * 11.5;
        const by = faceY + 2.4;
        ctx.beginPath();
        ctx.moveTo(bx - 2.6, by + 1.4);
        ctx.lineTo(bx - 0.8, by - 1.4);
        ctx.moveTo(bx + 0.4, by + 1.4);
        ctx.lineTo(bx + 2.2, by - 1.4);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle =
        effectiveAngry || isComplaining
          ? 'rgba(239, 68, 68, 0.42)'
          : effectiveHappy
            ? 'rgba(244, 114, 182, 0.42)'
            : 'rgba(244, 114, 182, 0.28)';
      ctx.beginPath();
      ctx.arc(faceX - 11, faceY + 2, 3.8, 0, Math.PI * 2);
      ctx.arc(faceX + 11, faceY + 2, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const leftEyeX = faceX - 7;
  const rightEyeX = faceX + 7;
  const eyeY = faceY - 3;

  if (app.faceFeature === 'robot_visor' && !isSleeping) {
    drawRoundedRect(ctx, faceX - 14, eyeY - 5, 28, 10, 4);
    ctx.fillStyle = '#0F172A';
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = effectiveEmbarrassed
      ? '#FB7185'
      : effectiveGrumpy
        ? '#EF4444'
        : eyeColor === '#2B1B12'
          ? '#38BDF8'
          : eyeColor;
    const vx = effectiveEmbarrassed ? 1.8 : isLookingAtScreen ? 0 : lookX * 2.2;
    ctx.beginPath();
    ctx.arc(leftEyeX + vx, eyeY + (effectiveEmbarrassed ? 0.9 : 0), 2.7, 0, Math.PI * 2);
    ctx.arc(rightEyeX + vx, eyeY + (effectiveEmbarrassed ? 0.9 : 0), 2.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (isSleeping) {
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(leftEyeX, eyeY + 1, 3.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightEyeX, eyeY + 1, 3.5, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (isEating || isCalling || (effectiveHappy && !effectiveGrumpy)) {
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(leftEyeX, eyeY + 2, 3.8, Math.PI + 0.3, -0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightEyeX, eyeY + 2, 3.8, Math.PI + 0.3, -0.3);
    ctx.stroke();
  } else if (isBlinking) {
    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 3.5, eyeY);
    ctx.lineTo(leftEyeX + 3.5, eyeY);
    ctx.moveTo(rightEyeX - 3.5, eyeY);
    ctx.lineTo(rightEyeX + 3.5, eyeY);
    ctx.stroke();
  } else {
    const pupilShiftX = effectiveEmbarrassed
      ? 1.5
      : isLookingAtScreen
        ? 0
        : lookX * 1.4;
    const pupilShiftY = effectiveEmbarrassed
      ? 1.5
      : isLookingAtScreen
        ? 0.5
        : lookY * 1.2;

    for (const ex of [leftEyeX, rightEyeX]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 4.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX, eyeY + pupilShiftY, 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + pupilShiftX - 1, eyeY + pupilShiftY - 1, 1.2, 0, Math.PI * 2);
      ctx.fill();

      if (isPainting) {
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(ex + pupilShiftX + 1.2, eyeY + pupilShiftY + 1.1, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (effectiveEmbarrassed) {
      // Shy/worried tilted brows + anime sweat drop on temple
      ctx.strokeStyle = '#2B1B12';
      ctx.lineWidth = 1.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 3.8, eyeY - 4.2);
      ctx.lineTo(leftEyeX + 2.8, eyeY - 6.2);
      ctx.moveTo(rightEyeX + 3.8, eyeY - 4.2);
      ctx.lineTo(rightEyeX - 2.8, eyeY - 6.2);
      ctx.stroke();

      const dropBob = Math.sin(timeSec * 5) * 0.8;
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(faceX + 14.5, eyeY - 10 + dropBob);
      ctx.quadraticCurveTo(faceX + 17.5, eyeY - 5 + dropBob, faceX + 14.5, eyeY - 3.2 + dropBob);
      ctx.quadraticCurveTo(faceX + 11.5, eyeY - 5 + dropBob, faceX + 14.5, eyeY - 10 + dropBob);
      ctx.fill();
      ctx.stroke();
    } else if (effectiveGrumpy) {
      ctx.strokeStyle = effectiveAngry ? '#7F1D1D' : '#2B1B12';
      ctx.lineWidth = effectiveAngry ? 2.6 : 2.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 4.2, eyeY - (effectiveAngry ? 7.2 : 6.2));
      ctx.lineTo(leftEyeX + 3.2, eyeY - (effectiveAngry ? 3.2 : 4.2));
      ctx.moveTo(rightEyeX + 4.2, eyeY - (effectiveAngry ? 7.2 : 6.2));
      ctx.lineTo(rightEyeX - 3.2, eyeY - (effectiveAngry ? 3.2 : 4.2));
      ctx.stroke();
    }
  }

  // Glasses & Sunglasses accessory
  if (app.accessory === 'glasses') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(leftEyeX, eyeY, 5.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightEyeX, eyeY, 5.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(leftEyeX + 5.2, eyeY);
    ctx.lineTo(rightEyeX - 5.2, eyeY);
    ctx.stroke();
  } else if (app.accessory === 'sunglasses') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, leftEyeX - 6.2, eyeY - 4.2, 11.5, 8, 2.5);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, rightEyeX - 5.3, eyeY - 4.2, 11.5, 8, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(leftEyeX + 5.2, eyeY - 1.5);
    ctx.lineTo(rightEyeX - 5.2, eyeY - 1.5);
    ctx.stroke();

    // Cool diagonal lens shine
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 3.5, eyeY + 1.5);
    ctx.lineTo(leftEyeX + 1.5, eyeY - 2.5);
    ctx.moveTo(rightEyeX - 2.5, eyeY + 1.5);
    ctx.lineTo(rightEyeX + 2.5, eyeY - 2.5);
    ctx.stroke();
  }

  // Mouth / Beak / Fangs / Species Snout
  const mouthY = faceY + 4;
  if (app.species === 'owl' || app.species === 'duck_bird') {
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (app.species === 'duck_bird') {
      ctx.ellipse(faceX, faceY + 2.6, 5.4, 2.7, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(faceX - 3.4, faceY - 0.5);
      ctx.lineTo(faceX + 3.4, faceY - 0.5);
      ctx.lineTo(faceX, faceY + 4.2);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  } else if (app.faceFeature === 'beak' && !app.species) {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(faceX - 4, mouthY - 1);
    ctx.lineTo(faceX + 4, mouthY - 1);
    ctx.lineTo(faceX, mouthY + 4.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    if (
      app.species === 'dog_floppy' ||
      app.species === 'dog_perky' ||
      app.species === 'bear' ||
      app.species === 'capybara'
    ) {
      ctx.fillStyle = app.secondaryColor;
      ctx.beginPath();
      ctx.ellipse(faceX, faceY + 2.5, app.species === 'capybara' ? 7 : 5.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (app.species) {
      ctx.fillStyle = app.species === 'rabbit' || app.species === 'axolotl' ? accent : '#3E2A1E';
      ctx.beginPath();
      ctx.ellipse(faceX, faceY + 0.6, 2.3, 1.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#2B1B12';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    if (effectiveEmbarrassed) {
      ctx.beginPath();
      ctx.moveTo(faceX - 4.5, mouthY + 2);
      ctx.quadraticCurveTo(faceX - 2.2, mouthY, faceX, mouthY + 2);
      ctx.quadraticCurveTo(faceX + 2.2, mouthY + 4, faceX + 4.5, mouthY + 1.5);
      ctx.stroke();
    } else if (effectiveAngry) {
      ctx.beginPath();
      ctx.moveTo(faceX - 4.5, mouthY + 3.5);
      ctx.quadraticCurveTo(faceX, mouthY - 0.5, faceX + 4.5, mouthY + 3.5);
      ctx.stroke();
    } else if (effectiveGrumpy) {
      ctx.beginPath();
      ctx.arc(faceX, mouthY + 3.5, 3.8, Math.PI + 0.35, -0.35);
      ctx.stroke();
    } else if (isComplaining) {
      ctx.beginPath();
      ctx.moveTo(faceX - 4.5, mouthY + 2);
      ctx.quadraticCurveTo(faceX - 2, mouthY - 1.5, faceX, mouthY + 1);
      ctx.quadraticCurveTo(faceX + 2, mouthY + 3.5, faceX + 4.5, mouthY + 0.5);
      ctx.stroke();
    } else if (isSleeping) {
      ctx.fillStyle = '#E07A5F';
      ctx.beginPath();
      ctx.arc(faceX, mouthY + 1, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (isEating) {
      const chewOpen = Math.abs(Math.sin(timeSec * 14)) * 2.5 + 1.5;
      ctx.fillStyle = '#E07A5F';
      ctx.beginPath();
      ctx.ellipse(faceX, mouthY + 1, 3.2, chewOpen, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (isPainting) {
      ctx.beginPath();
      ctx.arc(faceX, mouthY + 1, 2.2, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(faceX - 2.3, mouthY, 2.3, 0.1, Math.PI - 0.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(faceX + 2.3, mouthY, 2.3, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }

    if (app.faceFeature === 'fangs' && !isSleeping && !app.species) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.1;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(faceX + side * 3.2 - 1.3, mouthY + 0.5);
        ctx.lineTo(faceX + side * 3.2, mouthY + 4);
        ctx.lineTo(faceX + side * 3.2 + 1.3, mouthY + 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  if (app.species === 'cat' || app.species === 'hamster') {
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.1;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(faceX + side * 8, faceY + 1);
      ctx.lineTo(faceX + side * 14, faceY - 0.5);
      ctx.moveTo(faceX + side * 8, faceY + 3);
      ctx.lineTo(faceX + side * 14, faceY + 3.5);
      ctx.stroke();
    }
  }

  if (app.species === 'magic_creature') {
    ctx.fillStyle = accent;
    const pulse = 0.65 + Math.sin(timeSec * 5) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(-18, -12, 2.1, 0, Math.PI * 2);
    ctx.arc(19, -10, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Head accessories: Crown, Bow, Cap, Headphones
  if (app.accessory === 'crown') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#854D0E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-8, -17);
    ctx.lineTo(-9, -26);
    ctx.lineTo(-3, -21);
    ctx.lineTo(0, -28);
    ctx.lineTo(3, -21);
    ctx.lineTo(9, -26);
    ctx.lineTo(8, -17);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (app.accessory === 'bow') {
    ctx.fillStyle = accent;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(8, -17, 5, 3.2, -0.3, 0, Math.PI * 2);
    ctx.ellipse(15, -15, 5, 3.2, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (app.accessory === 'cap') {
    // Cap dome
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#7F1D1D';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -16, 12.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Front visor brim
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.ellipse(faceX + 5, -15.5, 11, 3.4, 0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White emblem dot
    ctx.fillStyle = '#FEF2F2';
    ctx.beginPath();
    ctx.arc(faceX * 0.4, -21.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (app.accessory === 'headphones') {
    // Headband arch
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, -6, 19, Math.PI + 0.25, -0.25);
    ctx.stroke();

    // Left & right earcups
    for (const side of [-1, 1]) {
      drawRoundedRect(ctx, side * 18 - 3.5, -10, 7, 13, 3);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(side * 18, -3.5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (isPainting) {
    const brushAngle = Math.sin(timeSec * 8) * 0.35;
    ctx.save();
    ctx.translate(18, 4);
    ctx.rotate(brushAngle);
    ctx.strokeStyle = '#8B5E3C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -10);
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(0, -12, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawPet(
  ctx: CanvasRenderingContext2D,
  pet: PetState,
  timeSec: number,
  hidePetInCity = false,
  cameraRotation = 0
): void {
  if (pet.state === 'WORKING' || hidePetInCity) {
    return;
  }

  const isMoving = Math.hypot(pet.vx, pet.vy) > 4;
  const isSleeping = pet.state === 'SLEEPING';
  const isEating = pet.state === 'EATING';
  const isPainting = pet.state === 'PAINTING' || pet.state === 'INSPIRING';
  const isCalling = pet.state === 'CALLING_PLAYER';
  const isBathing = pet.state === 'BATHING';
  const isPlayingMusic = pet.state === 'PLAYING_MUSIC';
  const isHappyEyes = (pet.happyEyesTimer ?? 0) > 0 || isBathing;
  const isComplaining = pet.state === 'HUNGRY_COMPLAINT' || pet.hunger < 35;
  const isDirty = (pet.hygiene ?? 100) < 30;
  const isEmbarrassed = (pet.embarrassedTimer ?? 0) > 0;
  const moodEmotion: PetMoodEmotion = isEmbarrassed
    ? 'envergonhado'
    : pet.affinity <= 0
      ? 'ressentido'
      : pet.grumpyTimer > 0 || pet.affinity < 20 || pet.hunger < 20
        ? 'bravo'
        : pet.affinity < 40 || isDirty || pet.mentalEnergy < 30 || pet.energy < 20
          ? 'emburrado'
          : pet.affinity >= 75 &&
              pet.hunger >= 50 &&
              pet.energy >= 40 &&
              (pet.hygiene ?? 100) >= 40 &&
              pet.mentalEnergy >= 45
            ? 'feliz'
            : 'neutro';

  const isSwimming = pet.state === 'SWIMMING_LAKE';
  const isFishingCast = pet.state === 'FISHING_CAST';
  const isWashingSink = pet.state === 'WASHING_SINK';
  const isGardening = pet.state === 'GARDENING';
  const isWatchingTv = pet.state === 'WATCHING_TV';
  const sinkScrubOffsetX = isWashingSink ? Math.sin(timeSec * 15) * 4.5 : 0;
  const swimBobY = isSwimming ? Math.sin(timeSec * 7.5) * 2.5 + 4 : isWatchingTv ? Math.sin(timeSec * 4.2) * 1.4 : 0;

  const cosR = Math.cos(cameraRotation);
  const sinR = Math.sin(cameraRotation);
  const screenLookX = pet.lookX * cosR - pet.lookY * sinR;
  const screenLookY = pet.lookX * sinR + pet.lookY * cosR;

  ctx.save();
  if (cameraRotation !== 0) {
    ctx.translate(pet.x, pet.y);
    ctx.rotate(-cameraRotation);
    ctx.translate(-pet.x, -pet.y);
  }

  if (isSwimming) {
    // Concentric swim ripples in lake around pet
    ctx.save();
    for (let r = 0; r < 2; r++) {
      const phase = (timeSec * 1.6 + r * 0.5) % 1;
      const rx = 14 + phase * 18;
      const ry = 8 + phase * 10;
      ctx.strokeStyle = `rgba(224, 242, 254, ${(1 - phase) * 0.8})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(pet.x, pet.y + 8, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPetCharacter({
    ctx,
    x: pet.x + sinkScrubOffsetX,
    y: pet.y + swimBobY,
    appearance: pet.appearance,
    timeSec,
    walkCycle: pet.walkCycle,
    isMoving: isMoving || isSwimming,
    isSleeping,
    isEating,
    isPainting,
    isCalling,
    isHappyEyes: isHappyEyes || isSwimming || isWatchingTv,
    isComplaining,
    isGrumpy: pet.grumpyTimer > 0 || pet.affinity < 26 || (pet.hygiene ?? 100) < 25,
    moodEmotion,
    isBlinking: pet.isBlinking,
    isLookingAtScreen: pet.isLookingAtScreen,
    lookX: screenLookX,
    lookY: screenLookY,
  });

  if (pet.carryingTrashBag) {
    const dirX = screenLookX >= 0 ? 1 : -1;
    const bagX = pet.x + dirX * 15;
    const bagY = pet.y + 4 + Math.sin(pet.walkCycle * 2) * 1.8;
    ctx.save();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(bagX, bagY + 4, 8.5, 9.5, dirX * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bagX - 3.5, bagY - 4);
    ctx.lineTo(bagX, bagY - 10);
    ctx.lineTo(bagX + 3.5, bagY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(bagX - 3.5, bagY - 4);
    ctx.lineTo(bagX + 3.5, bagY - 4);
    ctx.stroke();
    ctx.restore();
  }

  if (isSwimming) {
    // Water surface line across lower body + paddling splashes
    ctx.save();
    ctx.fillStyle = 'rgba(111, 174, 217, 0.72)';
    ctx.beginPath();
    ctx.ellipse(pet.x, pet.y + 11, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pet.x - 19, pet.y + 7);
    ctx.quadraticCurveTo(pet.x - 8, pet.y + 4 + Math.sin(timeSec * 10) * 2, pet.x, pet.y + 7);
    ctx.quadraticCurveTo(pet.x + 8, pet.y + 10 - Math.sin(timeSec * 10) * 2, pet.x + 19, pet.y + 7);
    ctx.stroke();
    ctx.restore();
  }

  if (isFishingCast) {
    // 1.65s cast animation: 0..0.45 pull back, 0.45..0.60 forward snap, 0.60..1.0 line + bobber in pond
    const progress = Math.max(0, Math.min(1, 1 - pet.stateTimer / 1.65));
    const dirX = screenLookX >= 0 ? 1 : -1;
    const rodAngle =
      progress < 0.45
        ? (-0.4 - (progress / 0.45) * 0.95) * dirX
        : progress < 0.62
          ? (-1.35 + ((progress - 0.45) / 0.17) * 1.9) * dirX
          : (0.55 + Math.sin(timeSec * 6) * 0.04) * dirX;

    const handX = pet.x + dirX * 14;
    const handY = pet.y - 2;
    const tipX = handX + Math.sin(rodAngle) * 30;
    const tipY = handY - Math.cos(rodAngle) * 30;

    ctx.save();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    if (progress >= 0.56) {
      const flyT = Math.min(1, (progress - 0.56) / 0.24);
      const pondDx = 1142.5 - pet.x;
      const pondDy = 262.5 - pet.y;
      const bobberTargetX = pet.x + pondDx * cosR - pondDy * sinR;
      const bobberTargetY = pet.y + pondDx * sinR + pondDy * cosR;
      const bx = tipX + (bobberTargetX - tipX) * flyT;
      const by =
        tipY +
        (bobberTargetY - tipY) * flyT -
        Math.sin(flyT * Math.PI) * 26;
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo((tipX + bx) / 2, Math.min(tipY, by) - 10, bx, by);
      ctx.stroke();

      // Red/white bobber
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(bx, by, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(bx, by + 1.5, 2.2, 0, Math.PI);
      ctx.fill();

      if (flyT >= 0.95) {
        const ripR = 6 + ((timeSec * 22) % 18);
        ctx.strokeStyle = `rgba(224, 242, 254, ${Math.max(0.15, 1 - ripR / 24)})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(bobberTargetX, bobberTargetY, ripR, ripR * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (isWatchingTv) {
    ctx.save();
    for (let i = 0; i < 2; i++) {
      const phase = (timeSec * 0.9 + i * 0.5) % 1;
      const sx = pet.x + (i === 0 ? -12 : 12) + Math.sin(timeSec * 4 + i) * 3;
      const sy = pet.y - 18 - phase * 18;
      ctx.globalAlpha = Math.max(0.15, 1 - phase);
      ctx.fillStyle = i === 0 ? '#38BDF8' : '#FACC15';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (isPlayingMusic) {
    ctx.save();
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    for (let n = 0; n < 3; n++) {
      const phase = (timeSec * 0.85 + n * 0.33) % 1;
      const nx = pet.x - 14 + n * 14 + Math.sin(timeSec * 4 + n) * 4;
      const ny = pet.y - 16 - phase * 28;
      ctx.globalAlpha = Math.max(0.1, 1 - phase);
      ctx.fillStyle = n % 2 === 0 ? '#7C3AED' : '#D97706';
      ctx.fillText(n % 2 === 0 ? '♪' : '♫', nx, ny);
    }
    ctx.restore();
  }

  if (isGardening) {
    // Watering can pouring stream + green leaf sparkles
    const tilt = -0.35 + Math.sin(timeSec * 7) * 0.14;
    const canX = pet.x + 17;
    const canY = pet.y - 8;
    ctx.save();
    ctx.translate(canX, canY);
    ctx.rotate(tilt);
    drawRoundedRect(ctx, -7, -6, 13, 10, 3);
    ctx.fillStyle = '#16A34A';
    ctx.fill();
    ctx.strokeStyle = '#14532D';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Spout
    ctx.strokeStyle = '#15803D';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(6, -1);
    ctx.lineTo(13, -6);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    for (let i = 0; i < 5; i++) {
      const phase = (timeSec * 1.4 + i * 0.2) % 1;
      const px = pet.x + 25 + i * 2.5 + Math.sin(timeSec * 6 + i) * 2;
      const py = pet.y - 11 + phase * 22;
      ctx.globalAlpha = (1 - phase) * 0.92;
      ctx.fillStyle = i % 2 === 0 ? '#38BDF8' : '#22C55E';
      ctx.beginPath();
      ctx.arc(px, py, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (isWashingSink) {
    // Soapy yellow sponge + rising foam bubbles while scrubbing
    ctx.save();
    const spongeX = pet.x + sinkScrubOffsetX * 1.3 + 10;
    const spongeY = pet.y + Math.cos(timeSec * 14) * 2.5;
    drawRoundedRect(ctx, spongeX - 5, spongeY - 3.5, 10, 7, 2);
    ctx.fillStyle = '#FACC15';
    ctx.fill();
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    for (let i = 0; i < 5; i++) {
      const phase = (timeSec * 1.25 + i * 0.2) % 1;
      const px = pet.x - 14 + i * 7 + Math.sin(timeSec * 5 + i) * 3;
      const py = pet.y - 2 - phase * 26;
      ctx.globalAlpha = (1 - phase) * 0.92;
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(px, py, 2.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  if (isBathing) {
    ctx.save();
    for (let b = 0; b < 5; b++) {
      const phase = (timeSec * 0.9 + b * 0.2) % 1;
      const bx = pet.x - 16 + b * 8 + Math.sin(timeSec * 4 + b) * 4;
      const by = pet.y + 4 - phase * 34;
      ctx.globalAlpha = (1 - phase) * 0.85;
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(bx, by, 3.2 + (b % 2) * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Animated stink clouds & tiny flies when hygiene is low (< 30%)
  if (isDirty) {
    ctx.save();
    ctx.strokeStyle = 'rgba(101, 163, 13, 0.7)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (const offset of [-14, 0, 14]) {
      const floatY = ((timeSec * 14 + Math.abs(offset)) % 18);
      ctx.globalAlpha = Math.max(0.15, 0.85 - floatY / 20);
      ctx.beginPath();
      const baseX = pet.x + offset;
      const baseY = pet.y - 16 - floatY;
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(baseX - 4, baseY - 4, baseX, baseY - 8);
      ctx.quadraticCurveTo(baseX + 4, baseY - 12, baseX, baseY - 16);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#3F3F46';
    for (let i = 0; i < 2; i++) {
      const fx = pet.x + Math.cos(timeSec * 4.5 + i * 3.1) * 24;
      const fy = pet.y - 14 + Math.sin(timeSec * 6.5 + i * 2.2) * 9;
      ctx.beginPath();
      ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (isSleeping) {
    ctx.save();
    ctx.font = '700 13px "Bricolage Grotesque", sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const progress = (timeSec * 0.55 + i * 0.33) % 1;
      const zx = pet.x + 16 + progress * 14;
      const zy = pet.y - 24 - progress * 28;
      ctx.fillStyle = `rgba(99, 102, 241, ${(1 - progress).toFixed(2)})`;
      ctx.fillText('Z', zx, zy);
    }
    ctx.restore();
  }

  // Speech / Thought / Icon Bubble above head
  const trimmedBubble = typeof pet.bubbleText === 'string' ? pet.bubbleText.trim() : '';
  const hasValidBubble =
    Boolean(trimmedBubble) &&
    (pet.bubbleKind === 'icon' || !/^[.…·\s\-_!?,;:]+$/.test(trimmedBubble));
  if (hasValidBubble && pet.bubbleText) {
    ctx.save();
    if (pet.bubbleKind === 'icon') {
      const boxW = 48;
      const boxH = 38;
      const boxX = pet.x - boxW / 2;
      const boxY = cameraRotation === 0 ? Math.max(12, pet.y - 44 - boxH) : pet.y - 44 - boxH;

      ctx.fillStyle = 'rgba(25, 20, 15, 0.16)';
      drawRoundedRect(ctx, boxX + 2, boxY + 4, boxW, boxH, 12);
      ctx.fill();

      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 12);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();
      ctx.strokeStyle = pet.activeComputerActivity === 'sus' ? '#D97706' : '#3B82F6';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.font = '20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(trimmedBubble, pet.x, boxY + boxH / 2 + 1);
      ctx.restore();
    } else {
      ctx.font = '700 13.5px "Plus Jakarta Sans", sans-serif';
      const lines = wrapTextLines(ctx, trimmedBubble, 228);
      let maxLineW = 0;
      for (const line of lines) {
        maxLineW = Math.max(maxLineW, ctx.measureText(line).width);
      }
      const padX = 14;
      const padY = 10;
      const lineHeight = 18;
      const boxW = Math.max(64, maxLineW + padX * 2);
      const boxH = lines.length * lineHeight + padY * 2 - 2;
      const boxX =
        cameraRotation === 0
          ? Math.max(12, Math.min(WORLD_WIDTH - boxW - 12, pet.x - boxW / 2))
          : pet.x - boxW / 2;
      const boxY = cameraRotation === 0 ? Math.max(12, pet.y - 46 - boxH) : pet.y - 46 - boxH;

      ctx.fillStyle = 'rgba(25, 20, 15, 0.16)';
      drawRoundedRect(ctx, boxX + 2, boxY + 4, boxW, boxH, 13);
      ctx.fill();

      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 13);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();
      ctx.strokeStyle = pet.state === 'HUNGRY_COMPLAINT' ? '#EF4444' : '#C9B99F';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (pet.bubbleKind === 'thought') {
        ctx.fillStyle = '#FFFDF9';
        ctx.strokeStyle = '#D6CBB8';
        ctx.beginPath();
        ctx.arc(pet.x, boxY + boxH + 6, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(pet.x - 3, boxY + boxH + 13, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFDF9';
        ctx.beginPath();
        ctx.moveTo(pet.x - 6, boxY + boxH - 1);
        ctx.lineTo(pet.x, boxY + boxH + 8);
        ctx.lineTo(pet.x + 6, boxY + boxH - 1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = pet.state === 'HUNGRY_COMPLAINT' ? '#EF4444' : '#D6CBB8';
        ctx.beginPath();
        ctx.moveTo(pet.x - 6, boxY + boxH);
        ctx.lineTo(pet.x, boxY + boxH + 8);
        ctx.lineTo(pet.x + 6, boxY + boxH);
        ctx.stroke();
      }

      ctx.fillStyle = '#2B2520';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const centerX = boxX + boxW / 2;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], centerX, boxY + padY + lineHeight * (i + 0.45));
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

export type SceneLightingPhase =
  | 'night'
  | 'morning'
  | 'midday_sun'
  | 'afternoon'
  | 'dusk';

export interface SceneLightingProfile {
  phase: SceneLightingPhase;
  duskProgress: number;
  backdropColor: string;
  ambientOverlayColor: string | null;
  sunWashColor: string | null;
  sunShaftAlpha: number;
  lampIntensity: number;
  showDaytimeSunbeams: boolean;
  showNightFireflies: boolean;
}

export function getSceneLightingProfile(
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  nowDate: Date = new Date()
): SceneLightingProfile {
  const minutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  if (timeOfDay === 'night') {
    return {
      phase: 'night',
      duskProgress: 1,
      backdropColor: '#090D24',
      ambientOverlayColor:
        weather === 'rainy'
          ? 'rgba(10, 15, 42, 0.68)'
          : weather === 'cloudy'
            ? 'rgba(11, 16, 44, 0.64)'
            : 'rgba(10, 14, 38, 0.62)',
      sunWashColor: null,
      sunShaftAlpha: 0,
      lampIntensity: 1,
      showDaytimeSunbeams: false,
      showNightFireflies: weather !== 'rainy',
    };
  }

  if (timeOfDay === 'dusk') {
    const rawProgress =
      minutes >= 17 * 60 && minutes < 20 * 60
        ? (minutes - 17 * 60) / (3 * 60)
        : 0.5;
    const duskProgress = Math.max(0.08, Math.min(0.95, rawProgress));
    // Smooth intermediate transition from warm sunset amber (17:00) into twilight indigo (19:59)
    const r = Math.round(215 - duskProgress * 165);
    const g = Math.round(118 - duskProgress * 76);
    const b = Math.round(62 + duskProgress * 48);
    const baseAlpha =
      weather === 'rainy'
        ? 0.24 + duskProgress * 0.20
        : weather === 'cloudy'
          ? 0.20 + duskProgress * 0.22
          : 0.18 + duskProgress * 0.24;

    return {
      phase: 'dusk',
      duskProgress,
      backdropColor: duskProgress > 0.55 ? '#1B1E36' : '#2D2638',
      ambientOverlayColor: `rgba(${r}, ${g}, ${b}, ${baseAlpha.toFixed(2)})`,
      sunWashColor: null,
      sunShaftAlpha: weather === 'sunny' && duskProgress < 0.45 ? 0.06 : 0,
      lampIntensity: Math.max(0.25, Math.min(0.9, 0.2 + duskProgress * 0.72)),
      showDaytimeSunbeams: false,
      showNightFireflies: weather !== 'rainy' && duskProgress >= 0.6,
    };
  }

  // Daytime sub-phases: Morning (05:30-10:59), Midday Peak Sun (11:00-15:00), Afternoon (15:01-16:59)
  const isMiddayWindow = minutes >= 11 * 60 && minutes <= 15 * 60;
  const isMorningWindow = minutes < 11 * 60;

  if (isMiddayWindow) {
    if (weather === 'rainy') {
      return {
        phase: 'midday_sun',
        duskProgress: 0,
        backdropColor: '#23322D',
        ambientOverlayColor: 'rgba(38, 58, 86, 0.14)',
        sunWashColor: null,
        sunShaftAlpha: 0,
        lampIntensity: 0,
        showDaytimeSunbeams: false,
        showNightFireflies: false,
      };
    }
    return {
      phase: 'midday_sun',
      duskProgress: 0,
      backdropColor: weather === 'sunny' ? '#364A2C' : '#2E3B2B',
      ambientOverlayColor: null,
      sunWashColor:
        weather === 'sunny'
          ? 'rgba(255, 249, 214, 0.22)'
          : 'rgba(255, 251, 232, 0.11)',
      sunShaftAlpha: weather === 'sunny' ? 0.26 : 0.10,
      lampIntensity: 0,
      showDaytimeSunbeams: true,
      showNightFireflies: false,
    };
  }

  if (isMorningWindow) {
    if (weather === 'rainy') {
      return {
        phase: 'morning',
        duskProgress: 0,
        backdropColor: '#23322D',
        ambientOverlayColor: 'rgba(44, 62, 92, 0.12)',
        sunWashColor: null,
        sunShaftAlpha: 0,
        lampIntensity: 0,
        showDaytimeSunbeams: false,
        showNightFireflies: false,
      };
    }
    return {
      phase: 'morning',
      duskProgress: 0,
      backdropColor: '#2C3A2B',
      ambientOverlayColor:
        weather === 'sunny'
          ? 'rgba(254, 249, 224, 0.05)'
          : 'rgba(219, 234, 254, 0.07)',
      sunWashColor:
        weather === 'sunny' ? 'rgba(255, 251, 235, 0.09)' : null,
      sunShaftAlpha: weather === 'sunny' ? 0.10 : 0.03,
      lampIntensity: 0,
      showDaytimeSunbeams: weather === 'sunny',
      showNightFireflies: false,
    };
  }

  // Afternoon (15:01-16:59)
  return {
    phase: 'afternoon',
    duskProgress: 0,
    backdropColor: weather === 'rainy' ? '#23322D' : '#2E3B2B',
    ambientOverlayColor:
      weather === 'rainy' ? 'rgba(40, 58, 84, 0.12)' : null,
    sunWashColor:
      weather === 'sunny'
        ? 'rgba(255, 243, 205, 0.12)'
        : weather === 'cloudy'
          ? 'rgba(255, 248, 228, 0.05)'
          : null,
    sunShaftAlpha: weather === 'sunny' ? 0.15 : 0.04,
    lampIntensity: 0,
    showDaytimeSunbeams: weather === 'sunny',
    showNightFireflies: false,
  };
}

export function getParkBackdropColor(
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  nowDate: Date = new Date()
): string {
  const profile = getSceneLightingProfile(timeOfDay, weather, nowDate);
  if (profile.phase === 'night') return '#0B1226';
  if (profile.phase === 'dusk') return profile.duskProgress > 0.55 ? '#20263A' : '#353A3B';
  if (weather === 'rainy') return '#2C4A3B';
  if (profile.phase === 'midday_sun' && weather === 'sunny') return '#66AE53';
  if (profile.phase === 'morning') return '#54934A';
  return '#5B9A4D';
}

function clipOutdoorOnly(
  ctx: CanvasRenderingContext2D,
  hb: { x: number; y: number; w: number; h: number }
): void {
  ctx.beginPath();
  ctx.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.rect(hb.x, hb.y, hb.w, hb.h);
  ctx.clip('evenodd');
}

function drawLightingOverlay(
  ctx: CanvasRenderingContext2D,
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  timeSec: number,
  furniture: PlacedFurniture[],
  utilitiesCut = false,
  houseTier: HouseTier = 0
): void {
  const hb = getHouseBounds(houseTier);
  const profile = getSceneLightingProfile(timeOfDay, weather);

  // 1. Strong daytime sunlight wash & yard sunbeams ONLY outdoors (quintal)
  // so indoor floors, furniture, and walls stay crisp and never washed out.
  if (profile.sunWashColor && weather !== 'rainy') {
    ctx.save();
    clipOutdoorOnly(ctx, hb);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = profile.sunWashColor;
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.restore();
  }

  // Gentle indoor window light shafts (subtle & well-balanced even during 11h-15h)
  if (profile.sunShaftAlpha > 0 && weather !== 'rainy') {
    const indoorShaftAlpha = Math.min(0.11, profile.sunShaftAlpha * 0.42);
    const topWindows = getWindowsForTier(houseTier).filter((w) => w.w > w.h);
    ctx.save();
    ctx.fillStyle = `rgba(255, 248, 214, ${indoorShaftAlpha.toFixed(2)})`;
    for (const win of topWindows) {
      ctx.beginPath();
      ctx.moveTo(win.x, win.y + win.h);
      ctx.lineTo(win.x + win.w, win.y + win.h);
      ctx.lineTo(win.x + win.w + 46, win.y + win.h + 115);
      ctx.lineTo(win.x + 36, win.y + win.h + 115);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Outdoor midday/morning sunbeams over the yard when not raining
  if (profile.showDaytimeSunbeams && weather !== 'rainy') {
    ctx.save();
    clipOutdoorOnly(ctx, hb);
    ctx.globalCompositeOperation = 'lighter';
    const beamAlpha = profile.phase === 'midday_sun' ? 0.14 : 0.06;
    const rays = [
      { x: 1030, y: 240, r: 175 },
      { x: 1120, y: 580, r: 195 },
      { x: 1120, y: 775, r: 155 },
    ];
    for (const ray of rays) {
      const grad = ctx.createRadialGradient(ray.x, ray.y, 12, ray.x, ray.y, ray.r);
      grad.addColorStop(0, `rgba(255, 250, 210, ${beamAlpha.toFixed(2)})`);
      grad.addColorStop(1, 'rgba(255, 250, 210, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(ray.x, ray.y, ray.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Ambient tint: full outdoor intensity in the yard, soft balanced tone inside rooms
  if (profile.ambientOverlayColor) {
    // Outdoor yard tint (keeps dark night & vivid dusk outside)
    ctx.save();
    clipOutdoorOnly(ctx, hb);
    if (profile.phase === 'night' && utilitiesCut) {
      ctx.fillStyle = 'rgba(8, 11, 32, 0.78)';
    } else {
      ctx.fillStyle = profile.ambientOverlayColor;
    }
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    ctx.restore();

    // Soft, cozy indoor tint (no extreme night darkness indoors)
    if (profile.phase === 'night' || profile.phase === 'dusk') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(hb.x, hb.y, hb.w, hb.h);
      ctx.clip();
      if (profile.phase === 'night') {
        ctx.fillStyle = utilitiesCut
          ? 'rgba(10, 14, 34, 0.42)'
          : 'rgba(14, 18, 44, 0.22)';
      } else {
        const indoorDuskAlpha = 0.06 + profile.duskProgress * 0.11;
        ctx.fillStyle = `rgba(42, 30, 52, ${indoorDuskAlpha.toFixed(2)})`;
      }
      ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
      ctx.restore();
    }
  }

  const lampIntensity = utilitiesCut ? 0 : profile.lampIntensity;
  if (lampIntensity <= 0 && !profile.showNightFireflies) {
    return;
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  if (lampIntensity > 0) {
    const warmLights: Array<{ x: number; y: number; r: number; color: string }> = [];

    // Soft, cozy internal lighting in every unlocked indoor room (well-defined, never blown out)
    const roomZones = getZonesForTier(houseTier).filter((z) => z.floor !== 'grass');
    for (const zone of roomZones) {
      const cx = zone.x + zone.w * 0.5;
      const cy = zone.y + zone.h * 0.48;
      const radius = Math.max(140, Math.min(230, Math.max(zone.w, zone.h) * 0.58));
      const baseAlpha = zone.roomId === 'bathroom' ? 0.09 : 0.11;
      warmLights.push({
        x: cx,
        y: cy,
        r: radius,
        color: `rgba(255, 214, 145, ${(baseAlpha * lampIntensity).toFixed(2)})`,
      });
    }

    // Porch, gate, exterior sidewalk streetlamps, garden & pond ambient outdoor lights
    warmLights.push(
      {
        x: hb.x + hb.w + 18,
        y: 590,
        r: 145,
        color: `rgba(255, 206, 120, ${(0.28 * lampIntensity).toFixed(2)})`,
      },
      {
        x: WORK_GATE.x - 16,
        y: WORK_GATE.y - 38,
        r: 135,
        color: `rgba(255, 204, 118, ${(0.25 * lampIntensity).toFixed(2)})`,
      },
      {
        x: SIDEWALK_END_X - 16,
        y: 240,
        r: 185,
        color: `rgba(255, 214, 138, ${(0.26 * lampIntensity).toFixed(2)})`,
      },
      {
        x: SIDEWALK_END_X - 16,
        y: 520,
        r: 195,
        color: `rgba(255, 214, 138, ${(0.30 * lampIntensity).toFixed(2)})`,
      },
      {
        x: SIDEWALK_END_X - 16,
        y: 780,
        r: 185,
        color: `rgba(255, 214, 138, ${(0.26 * lampIntensity).toFixed(2)})`,
      },
      {
        x: 1085,
        y: 745,
        r: 170,
        color: `rgba(255, 214, 138, ${(0.20 * lampIntensity).toFixed(2)})`,
      },
      {
        x: 1142,
        y: 262,
        r: 155,
        color: `rgba(186, 230, 253, ${(0.14 * lampIntensity).toFixed(2)})`,
      }
    );

    for (const item of furniture) {
      if (item.isBroken) continue;
      if (isComputerFurniture(item.type)) {
        warmLights.push({
          x: item.x,
          y: item.y,
          r: 82,
          color:
            item.type === 'pc_gamer'
              ? `rgba(168, 85, 247, ${(0.14 * lampIntensity).toFixed(2)})`
              : `rgba(96, 165, 250, ${(0.12 * lampIntensity).toFixed(2)})`,
        });
      } else if (isTvFurniture(item.type)) {
        warmLights.push({
          x: item.x,
          y: item.y,
          r: item.type === 'tv_oled_luxury' ? 105 : 75,
          color: `rgba(56, 189, 248, ${(0.11 * lampIntensity).toFixed(2)})`,
        });
      } else if (isLampFurniture(item.type)) {
        warmLights.push({
          x: item.x,
          y: item.y - 10,
          r: item.type === 'floor_lamp' ? 155 : 130,
          color: `rgba(255, 214, 138, ${(0.17 * lampIntensity).toFixed(2)})`,
        });
      } else if (item.type === 'arcade_cabinet') {
        warmLights.push({
          x: item.x,
          y: item.y,
          r: 82,
          color: `rgba(129, 140, 248, ${(0.14 * lampIntensity).toFixed(2)})`,
        });
      }
    }

    for (const light of warmLights) {
      const grad = ctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, light.r);
      grad.addColorStop(0, light.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(light.x, light.y, light.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Small glowing bulb accents on porch, city gate & exterior sidewalk streetlamps
    const yardBulbs = [
      { x: hb.x + hb.w + 6, y: 526, r: 4.2 },
      { x: WORK_GATE.x - 2, y: WORK_GATE.y - 44, r: 4.2 },
      { x: SIDEWALK_END_X - 16, y: 220, r: 6 },
      { x: SIDEWALK_END_X - 16, y: 500, r: 6 },
      { x: SIDEWALK_END_X - 16, y: 760, r: 6 },
    ];
    for (const bulb of yardBulbs) {
      ctx.fillStyle = `rgba(254, 240, 138, ${(0.85 * lampIntensity).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(bulb.x, bulb.y, bulb.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (profile.showNightFireflies) {
    for (let i = 0; i < 20; i++) {
      const baseFx = i < 6 ? 915 + ((i * 67) % 340) : 890 + ((i * 173) % 415);
      const baseFy = i < 6 ? 675 + ((i * 43) % 145) : 95 + ((i * 227) % 800);
      const fx = baseFx + Math.sin(timeSec * (0.85 + (i % 3) * 0.18) + i * 1.3) * 20;
      const fy = baseFy + Math.cos(timeSec * (1.05 + (i % 4) * 0.14) + i * 2.1) * 16;
      const pulse =
        0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * (2.6 + (i % 5) * 0.5) + i * 1.9), 1.6);

      const halo = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 11);
      halo.addColorStop(0, `rgba(217, 249, 157, ${(pulse * 0.72).toFixed(2)})`);
      halo.addColorStop(0.45, `rgba(190, 242, 100, ${(pulse * 0.34).toFixed(2)})`);
      halo.addColorStop(1, 'rgba(190, 242, 100, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(fx, fy, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(254, 249, 195, ${(0.35 + pulse * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDaytimeBreezeParticles(
  ctx: CanvasRenderingContext2D,
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  timeSec: number,
  houseTier: HouseTier = 0
): void {
  if (timeOfDay === 'night' || weather === 'rainy') return;

  const hb = getHouseBounds(houseTier);
  ctx.save();
  const colors = ['#74B752', '#95D06B', '#FBCFE8', '#FEF3C7', '#86EFAC'];
  const count = 18;
  for (let i = 0; i < count; i++) {
    const speedX = 18 + (i % 4) * 7;
    const speedY = 10 + (i % 3) * 5;
    const px = ((i * 157 + timeSec * speedX) % (WORLD_WIDTH - 40)) + 20;
    const py =
      ((i * 211 + timeSec * speedY + Math.sin(timeSec * 1.4 + i) * 18) % (WORLD_HEIGHT - 60)) + 30;

    // Keep breeze leaves/petals outdoors around the yard & garden
    const insideHouse =
      px > hb.x && px < hb.x + hb.w + 8 && py > hb.y && py < hb.y + hb.h + 8;
    if (insideHouse) continue;

    const isPetal = i % 3 === 1;
    const rot = timeSec * (1.2 + (i % 3) * 0.4) + i;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.globalAlpha = timeOfDay === 'dusk' ? 0.58 : 0.72;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    if (isPetal) {
      ctx.ellipse(0, 0, 4.4, 2.7, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(0, -3.8, 5, 0);
      ctx.quadraticCurveTo(0, 3.8, -5, 0);
    }
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawGardenButterflies(
  ctx: CanvasRenderingContext2D,
  timeOfDay: TimeOfDay,
  weather: WeatherType,
  timeSec: number
): void {
  if (timeOfDay !== 'day' || weather === 'rainy') return;

  const butterflies = [
    { cx: 985, cy: 720, rx: 46, ry: 28, speed: 0.95, wingColor: '#FB923C', trimColor: '#FEF3C7', phase: 0.4 },
    { cx: 1110, cy: 705, rx: 52, ry: 30, speed: 0.82, wingColor: '#38BDF8', trimColor: '#E0F2FE', phase: 2.3 },
    { cx: 1215, cy: 730, rx: 42, ry: 26, speed: 1.08, wingColor: '#F472B6', trimColor: '#FCE7F3', phase: 4.1 },
  ];

  ctx.save();
  for (let i = 0; i < butterflies.length; i++) {
    const b = butterflies[i];
    const t = timeSec * b.speed + b.phase;
    const bx = b.cx + Math.sin(t) * b.rx;
    const by = b.cy + Math.sin(t * 2) * b.ry * 0.65 - Math.abs(Math.cos(t * 1.3)) * 10;
    const vx = Math.cos(t) * b.rx * b.speed;
    const vy = Math.cos(t * 2) * b.ry * 1.3 * b.speed;
    const heading = Math.atan2(vy, vx);
    const flap = 0.28 + 0.72 * Math.abs(Math.sin(timeSec * 13 + i * 2.1));

    // Tiny ground shadow beneath butterfly
    ctx.fillStyle = 'rgba(20, 15, 10, 0.12)';
    ctx.beginPath();
    ctx.ellipse(bx, by + 18, 4.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(heading + Math.PI / 2);

    // Left & right wings
    ctx.fillStyle = b.wingColor;
    ctx.beginPath();
    ctx.ellipse(-4.2 * flap, -1, 5.2 * flap, 3.6, -0.35, 0, Math.PI * 2);
    ctx.ellipse(4.2 * flap, -1, 5.2 * flap, 3.6, 0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = b.trimColor;
    ctx.beginPath();
    ctx.ellipse(-3.6 * flap, 2.4, 3.5 * flap, 2.4, 0.3, 0, Math.PI * 2);
    ctx.ellipse(3.6 * flap, 2.4, 3.5 * flap, 2.4, -0.3, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -3.5);
    ctx.lineTo(0, 4);
    ctx.stroke();

    ctx.restore();
  }
  ctx.restore();
}

function drawWeatherLayer(
  ctx: CanvasRenderingContext2D,
  weather: WeatherType,
  timeOfDay: TimeOfDay,
  timeSec: number,
  houseTier: HouseTier = 0
): void {
  if (weather === 'sunny') return;

  const hb = getHouseBounds(houseTier);

  if (weather === 'cloudy') {
    ctx.save();
    clipOutdoorOnly(ctx, hb);
    ctx.fillStyle = timeOfDay === 'night' ? 'rgba(65, 82, 110, 0.08)' : 'rgba(130, 148, 170, 0.14)';
    ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

    // Gentle drifting cloud shadows over the yard
    ctx.fillStyle = timeOfDay === 'night' ? 'rgba(20, 28, 48, 0.10)' : 'rgba(65, 82, 105, 0.09)';
    for (let c = 0; c < 4; c++) {
      const cx = ((timeSec * (14 + c * 3) + c * 380) % (WORLD_WIDTH + 320)) - 160;
      const cy = 140 + c * 220;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 130, 56, 0.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Rainy weather: slight ambient darkening outdoors + animated raindrops & yard splashes
  ctx.save();
  ctx.save();
  clipOutdoorOnly(ctx, hb);
  ctx.fillStyle =
    timeOfDay === 'night'
      ? 'rgba(12, 22, 48, 0.12)'
      : timeOfDay === 'dusk'
        ? 'rgba(20, 34, 62, 0.18)'
        : 'rgba(26, 45, 74, 0.24)';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
  ctx.restore();

  // Gentle cozy dimming inside the house during rain without washing out floors
  ctx.fillStyle = 'rgba(30, 42, 66, 0.06)';
  ctx.fillRect(hb.x + 12, hb.y + 12, hb.w - 20, hb.h - 20);

  // Animated diagonal raindrops (stronger outdoors, sparse soft streaks over house roof edges)
  ctx.lineCap = 'round';
  const dropCount = 150;
  for (let i = 0; i < dropCount; i++) {
    const speed = 380 + (i % 5) * 45;
    const rawX = (i * 193 + timeSec * 75) % (WORLD_WIDTH + 120);
    const rawY = (i * 149 + timeSec * speed) % (WORLD_HEIGHT + 80);
    const rx = rawX - 40;
    const ry = rawY - 40;

    const insideHouse =
      rx > hb.x + 8 && rx < hb.x + hb.w - 4 && ry > hb.y + 8 && ry < hb.y + hb.h - 4;
    if (insideHouse) continue;

    ctx.strokeStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.62)' : 'rgba(147, 197, 253, 0.45)';
    ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.3;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 5, ry + 16);
    ctx.stroke();

    // Occasional water splash ripple on yard grass, sidewalk & street
    if (i % 7 === 0) {
      const splashPhase = (timeSec * 2.2 + i * 0.37) % 1;
      const sx = 900 + ((i * 137) % 660);
      const sy = 80 + ((i * 211) % 840);
      ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - splashPhase) * 0.42).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3 + splashPhase * 7, 1.5 + splashPhase * 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export interface ParkAtmosphereOptions {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeSec: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  lanterns: Array<{ x: number; y: number }>;
  cartLight?: { x: number; y: number; active: boolean };
  lakeCenter?: { x: number; y: number; rx: number; ry: number };
  nowDate?: Date;
}

export function drawParkAtmosphereOverlay(opts: ParkAtmosphereOptions): void {
  const {
    ctx,
    width,
    height,
    timeSec,
    timeOfDay,
    weather,
    lanterns,
    cartLight,
    lakeCenter,
    nowDate,
  } = opts;
  const profile = getSceneLightingProfile(timeOfDay, weather, nowDate);
  const pad = 120;

  // 1. Bright clear sunlight / soft morning wash (never when raining)
  if (profile.sunWashColor && weather !== 'rainy') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = profile.sunWashColor;
    ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);
    ctx.restore();
  }

  if (profile.showDaytimeSunbeams && weather !== 'rainy') {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const beamAlpha = profile.phase === 'midday_sun' ? 0.16 : 0.07;
    const spots = [
      { x: 560, y: 155, r: 190 },
      { x: 560, y: 360, r: 220 },
      { x: 392, y: 500, r: 145 },
      { x: 770, y: 425, r: 155 },
    ];
    for (const sp of spots) {
      const grad = ctx.createRadialGradient(sp.x, sp.y, 12, sp.x, sp.y, sp.r);
      grad.addColorStop(0, `rgba(255, 250, 212, ${beamAlpha.toFixed(2)})`);
      grad.addColorStop(1, 'rgba(255, 250, 212, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 2. Cloud layer (cloudy weather)
  if (weather === 'cloudy') {
    ctx.save();
    ctx.fillStyle = timeOfDay === 'night' ? 'rgba(65, 82, 110, 0.08)' : 'rgba(130, 148, 170, 0.14)';
    ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);

    ctx.fillStyle = timeOfDay === 'night' ? 'rgba(20, 28, 48, 0.10)' : 'rgba(65, 82, 105, 0.09)';
    for (let c = 0; c < 4; c++) {
      const cx = ((timeSec * (14 + c * 3) + c * 320) % (width + 280)) - 140;
      const cy = 110 + c * 165;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 125, 50, 0.14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Ambient dusk / night / overcast lighting tint
  if (profile.ambientOverlayColor) {
    ctx.save();
    ctx.fillStyle = profile.ambientOverlayColor;
    ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);
    ctx.restore();
  }

  // 4. Rainy weather overlay + diagonal raindrops & splashes
  if (weather === 'rainy') {
    ctx.save();
    ctx.fillStyle =
      timeOfDay === 'night'
        ? 'rgba(12, 22, 48, 0.12)'
        : timeOfDay === 'dusk'
          ? 'rgba(20, 34, 62, 0.18)'
          : 'rgba(26, 45, 74, 0.24)';
    ctx.fillRect(-pad, -pad, width + pad * 2, height + pad * 2);

    ctx.lineCap = 'round';
    const dropCount = 140;
    for (let i = 0; i < dropCount; i++) {
      const speed = 380 + (i % 5) * 42;
      const rx = ((i * 179 + timeSec * 72) % (width + 120)) - 60;
      const ry = ((i * 137 + timeSec * speed) % (height + 80)) - 40;
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.62)' : 'rgba(147, 197, 253, 0.45)';
      ctx.lineWidth = i % 4 === 0 ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 16);
      ctx.stroke();

      if (i % 6 === 0) {
        const splashPhase = (timeSec * 2.3 + i * 0.41) % 1;
        const sx = 60 + ((i * 151) % (width - 120));
        const sy = 70 + ((i * 197) % (height - 130));
        ctx.strokeStyle = `rgba(186, 230, 253, ${((1 - splashPhase) * 0.45).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 3 + splashPhase * 7, 1.5 + splashPhase * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // 5. Park lampposts, ice-cream cart glow, lake moonlight/dusk shimmer & fireflies
  if (profile.lampIntensity > 0 || profile.showNightFireflies) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (profile.lampIntensity > 0) {
      for (const lamp of lanterns) {
        const outerR = 138;
        const grad = ctx.createRadialGradient(lamp.x, lamp.y - 26, 4, lamp.x, lamp.y - 26, outerR);
        grad.addColorStop(0, `rgba(255, 224, 140, ${(0.42 * profile.lampIntensity).toFixed(2)})`);
        grad.addColorStop(0.45, `rgba(255, 198, 105, ${(0.20 * profile.lampIntensity).toFixed(2)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(lamp.x, lamp.y - 26, outerR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (cartLight && cartLight.active) {
        const cGrad = ctx.createRadialGradient(cartLight.x, cartLight.y - 16, 6, cartLight.x, cartLight.y - 16, 120);
        cGrad.addColorStop(0, `rgba(255, 215, 165, ${(0.34 * profile.lampIntensity).toFixed(2)})`);
        cGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.arc(cartLight.x, cartLight.y - 16, 120, 0, Math.PI * 2);
        ctx.fill();
      }

      if (lakeCenter && weather !== 'rainy') {
        const lGrad = ctx.createRadialGradient(
          lakeCenter.x,
          lakeCenter.y,
          12,
          lakeCenter.x,
          lakeCenter.y,
          lakeCenter.rx * 0.9
        );
        lGrad.addColorStop(0, `rgba(186, 230, 253, ${(0.12 * profile.lampIntensity).toFixed(2)})`);
        lGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = lGrad;
        ctx.beginPath();
        ctx.ellipse(lakeCenter.x, lakeCenter.y, lakeCenter.rx * 0.9, lakeCenter.ry * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (profile.showNightFireflies) {
      for (let i = 0; i < 18; i++) {
        const baseFx = 110 + ((i * 197) % (width - 220));
        const baseFy = 95 + ((i * 149) % (height - 190));
        const fx = baseFx + Math.sin(timeSec * (0.9 + (i % 3) * 0.2) + i * 1.4) * 20;
        const fy = baseFy + Math.cos(timeSec * (1.05 + (i % 4) * 0.15) + i * 2.0) * 16;
        const pulse =
          0.22 + 0.78 * Math.pow(0.5 + 0.5 * Math.sin(timeSec * (2.5 + (i % 5) * 0.45) + i * 1.8), 1.6);

        const halo = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 11);
        halo.addColorStop(0, `rgba(217, 249, 157, ${(pulse * 0.72).toFixed(2)})`);
        halo.addColorStop(0.45, `rgba(190, 242, 100, ${(pulse * 0.34).toFixed(2)})`);
        halo.addColorStop(1, 'rgba(190, 242, 100, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(fx, fy, 11, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(254, 249, 195, ${(0.35 + pulse * 0.65).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

function drawHeartParticles(ctx: CanvasRenderingContext2D, hearts: HeartParticle[]): void {
  for (const h of hearts) {
    const progress = 1 - h.timer / h.maxTimer;
    const alpha = Math.max(0, 1 - progress * progress);
    const kind = h.kind ?? 'heart';

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(h.x, h.y);

    if (kind === 'star') {
      const s = h.size * (0.85 + Math.sin(progress * Math.PI) * 0.35);
      ctx.rotate(progress * 2.2);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let p = 0; p < 10; p++) {
        const ang = (p * Math.PI) / 5 - Math.PI / 2;
        const r = p % 2 === 0 ? s : s * 0.45;
        const sx = Math.cos(ang) * r;
        const sy = Math.sin(ang) * r;
        if (p === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'water') {
      const s = h.size * (1 - progress * 0.25);
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.bezierCurveTo(s * 0.78, -s * 0.05, s * 0.72, s * 0.85, 0, s * 0.85);
      ctx.bezierCurveTo(-s * 0.72, s * 0.85, -s * 0.78, -s * 0.05, 0, -s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.arc(-s * 0.18, s * 0.15, Math.max(1, s * 0.18), 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'dust') {
      const s = h.size * (0.75 + progress * 0.75);
      ctx.fillStyle = `rgba(226, 214, 194, ${(alpha * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(0, 0, s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const s = h.size * (0.85 + progress * 0.3);
      ctx.fillStyle = '#FB7185';
      ctx.strokeStyle = '#BE123C';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.35);
      ctx.bezierCurveTo(-s * 0.6, -s * 0.3, -s, s * 0.2, 0, s);
      ctx.bezierCurveTo(s, s * 0.2, s * 0.6, -s * 0.3, 0, s * 0.35);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }
}

export function renderWorldCanvas(opts: RenderOptions): void {
  const {
    ctx,
    viewportWidth,
    viewportHeight,
    cameraX,
    cameraY,
    zoom,
    cameraRotation = 0,
    timeSec,
    timeOfDay,
    weather,
    pet,
    furniture,
    gardenPlots,
    activeSeedToPlant,
    hasGardeningKit = true,
    hoveredPlotId,
    hoveredGate,
    petOutInCityLabel = null,
    gateSwingOpen = false,
    hoveredPond = false,
    lakeCooldownMs = 0,
    pondSplashUntil = 0,
    placingType,
    movingFurnitureId = null,
    editDraftPos = null,
    editingRotation = 0,
    hoverWorldPos,
    hoveredFurnitureId,
    selectedFurnitureId,
    dirtyDishes = 0,
    utilitiesCut = false,
    houseTier = 0,
    roomFloors,
    artworks = [],
    messes = [],
    hoveredMessId = null,
    phoneRinging = false,
    indoorPotCooldowns = {},
    tvActiveChannel = null,
    hasUnreadDiary = false,
    activeWalkTarget = null,
    queuedWalkTargets = [],
    cohabitingPartner = null,
    visitingGuest = null,
    unreadMailCount = 0,
    hasUnpaidBill = false,
    hoveredMailbox = false,
    trashIndoorFull = false,
    hoveredOutdoorTrash = false,
    screenApproach = null,
    notices,
    hearts,
  } = opts;

  // Light screen shake EXCLUSIVELY during Tok-Tok idle glass knocks
  let shakeX = 0;
  let shakeY = 0;
  if (screenApproach && screenApproach.mode === 'tok_tok_idle') {
    for (const knockMs of screenApproach.knockTimestampsMs) {
      const elapsedKnock = screenApproach.nowMs - knockMs;
      if (elapsedKnock >= 0 && elapsedKnock <= 380) {
        const decay = 1 - elapsedKnock / 380;
        const amp = 5.2 * decay * decay;
        shakeX += Math.sin(elapsedKnock * 0.11) * amp;
        shakeY += Math.cos(elapsedKnock * 0.088) * amp * 0.65;
      }
    }
  }

  ctx.save();
  ctx.fillStyle = getSceneLightingProfile(timeOfDay, weather).backdropColor;
  ctx.fillRect(0, 0, viewportWidth, viewportHeight);

  ctx.translate(viewportWidth / 2 + shakeX, viewportHeight / 2 + shakeY);
  ctx.scale(zoom, zoom);
  if (cameraRotation !== 0) {
    ctx.rotate(cameraRotation);
  }
  ctx.translate(-cameraX, -cameraY);

  drawFloors(ctx, houseTier, roomFloors);
  drawGardenPlots(ctx, gardenPlots, activeSeedToPlant, hoveredPlotId, timeSec, hasGardeningKit);
  drawWorkGate(ctx, pet, hoveredGate, petOutInCityLabel, gateSwingOpen);
  drawMailboxFixture(ctx, timeSec, unreadMailCount, hasUnpaidBill, hoveredMailbox);
  drawOutdoorTrashBin(ctx, hoveredOutdoorTrash, Boolean(pet.carryingTrashBag));
  drawStaticProps(ctx, timeSec, hoveredPond, lakeCooldownMs, pondSplashUntil > Date.now(), houseTier);
  drawWalls(ctx, houseTier);
  drawHungArtworks(ctx, artworks, houseTier);

  if (!petOutInCityLabel && queuedWalkTargets.length > 0) {
    for (let qi = 0; qi < queuedWalkTargets.length; qi++) {
      const qt = queuedWalkTargets[qi];
      ctx.save();
      ctx.translate(qt.x, qt.y);
      if (cameraRotation !== 0) {
        ctx.rotate(-cameraRotation);
      }
      ctx.fillStyle = 'rgba(250, 247, 242, 0.88)';
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, -22, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.font = '11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(qt.emoji, 0, -21);
      ctx.restore();
    }
  }

  const sortedFurniture = sortFurnitureLayers(furniture);
  const rugItems = sortedFurniture.filter((f) => isRugFurniture(f.type));
  const standingItems = sortedFurniture.filter((f) => !isRugFurniture(f.type));

  const dirtySinkTarget =
    furniture.find((f) => f.type === 'kitchen_sink') ??
    furniture.find((f) => f.type === 'kitchen_counter') ??
    null;

  for (const rug of rugItems) {
    const isBeingMoved = Boolean(movingFurnitureId && rug.id === movingFurnitureId);
    drawFurnitureItem(
      ctx,
      rug,
      timeSec,
      !isBeingMoved && hoveredFurnitureId === rug.id,
      !isBeingMoved && selectedFurnitureId === rug.id,
      false,
      isBeingMoved ? 0.28 : 1,
      0,
      utilitiesCut
    );
  }

  drawMessSpots(ctx, messes, hoveredMessId, timeSec);

  if (placingType) {
    drawPlacementGrid(
      ctx,
      placingType,
      furniture,
      movingFurnitureId,
      editDraftPos,
      hoverWorldPos,
      houseTier
    );
  }

  for (const item of standingItems) {
    const isBeingMoved = Boolean(movingFurnitureId && item.id === movingFurnitureId);
      const petUsingThis =
      !isBeingMoved &&
      pet.targetFurnitureId === item.id &&
      (pet.state === 'PAINTING' ||
        pet.state === 'INSPIRING' ||
        pet.state === 'BROWSING' ||
        pet.state === 'WATCHING_TV' ||
        pet.state === 'WRITING_DIARY' ||
        pet.state === 'PLAYING_BALL' ||
        pet.state === 'PLAYING_MUSIC' ||
        pet.state === 'WASHING_SINK' ||
        pet.state === 'GARDENING' ||
        pet.state === 'BATHING' ||
        pet.state === 'USING_TOILET' ||
        pet.state === 'EATING' ||
        pet.state === 'SLEEPING');

    const dishesOnItem =
      !isBeingMoved && dirtySinkTarget?.id === item.id ? dirtyDishes : 0;

    drawFurnitureItem(
      ctx,
      item,
      timeSec,
      !isBeingMoved && hoveredFurnitureId === item.id,
      !isBeingMoved && selectedFurnitureId === item.id,
      petUsingThis,
      isBeingMoved ? 0.28 : 1,
      dishesOnItem,
      utilitiesCut,
      phoneRinging,
      indoorPotCooldowns[item.id] ?? 0,
      tvActiveChannel,
      hasUnreadDiary,
      pet.state === 'WORKING',
      trashIndoorFull,
      Boolean(pet.carryingTrashBag)
    );
  }

  const activeGhostPos = editDraftPos ?? hoverWorldPos;
  if (placingType && activeGhostPos) {
    const snappedPos = snapToGridCenter(activeGhostPos.x, activeGhostPos.y);
    const validPos = canPlaceFurniture(
      snappedPos.x,
      snappedPos.y,
      FURNITURE_CATALOG[placingType].radius,
      furniture,
      movingFurnitureId ?? undefined,
      placingType,
      houseTier
    );
    const previewItem: PlacedFurniture = {
      id: 'preview',
      type: placingType,
      x: snappedPos.x,
      y: snappedPos.y,
      rotation: editingRotation,
      foodStock: 4,
      maxFoodStock: 4,
    };
    ctx.save();
    ctx.fillStyle = validPos ? 'rgba(16, 185, 129, 0.22)' : 'rgba(239, 68, 68, 0.25)';
    ctx.strokeStyle = validPos ? '#10B981' : '#EF4444';
    ctx.lineWidth = 2.5;
    ctx.translate(snappedPos.x, snappedPos.y);
    if (editingRotation) {
      ctx.rotate((editingRotation * Math.PI) / 180);
    }
    if (placingType === 'rug_living') {
      drawRoundedRect(ctx, -114, -79, 228, 158, 18);
      ctx.fill();
      ctx.stroke();
    } else if (placingType === 'rug_bedroom') {
      drawRoundedRect(ctx, -64, -40, 128, 80, 14);
      ctx.fill();
      ctx.stroke();
    } else if (placingType === 'rug_bathroom') {
      drawRoundedRect(ctx, -35, -18, 70, 36, 10);
      ctx.fill();
      ctx.stroke();
    } else {
      const r = FURNITURE_CATALOG[placingType].radius + 6;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    drawFurnitureItem(ctx, previewItem, timeSec, false, false, false, 0.78);
  }

  drawPet(ctx, pet, timeSec, Boolean(petOutInCityLabel), cameraRotation);
  if (pet.state === 'USING_TOILET' && !petOutInCityLabel) {
    drawToiletCensorBlur(ctx, pet.x, pet.y, timeSec, cameraRotation);
  } else if (pet.state === 'BATHING' && !petOutInCityLabel) {
    const activeBathItem = pet.targetFurnitureId
      ? furniture.find((f) => f.id === pet.targetFurnitureId)
      : undefined;
    drawBathSteamBlur(
      ctx,
      pet.x,
      pet.y,
      timeSec,
      cameraRotation,
      activeBathItem?.type,
      pet.bathMode
    );
  }

  if (cohabitingPartner) {
    drawPetResident({
      ctx,
      x: cohabitingPartner.x,
      y: cohabitingPartner.y,
      appearance: cohabitingPartner.appearance,
      isVendorOnDuty: false,
      timeSec,
      walkCycle: cohabitingPartner.walkCycle,
      isMoving: cohabitingPartner.isMoving,
      scale: 1.0,
      isHighlighted: cohabitingPartner.isHighlighted,
      highlightColor: '#EC4899',
      lookX: cohabitingPartner.lookX,
      lookY: cohabitingPartner.lookY,
    });
    ctx.save();
    ctx.translate(cohabitingPartner.x, cohabitingPartner.y - 41);
    if (cameraRotation !== 0) {
      ctx.rotate(-cameraRotation);
    }
    ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    const labelText = `🏡 ${cohabitingPartner.name}`;
    const pillW = Math.max(54, ctx.measureText(labelText).width + 16);
    ctx.fillStyle = 'rgba(255, 241, 242, 0.94)';
    ctx.strokeStyle = 'rgba(236, 72, 153, 0.55)';
    ctx.lineWidth = 1.25;
    drawRoundedRect(ctx, -pillW / 2, -10, pillW, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9D174D';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, 0, -0.5);
    ctx.restore();
  }

  if (visitingGuest) {
    drawPetResident({
      ctx,
      x: visitingGuest.x,
      y: visitingGuest.y,
      appearance: visitingGuest.appearance,
      isVendorOnDuty: false,
      timeSec,
      walkCycle: visitingGuest.walkCycle,
      isMoving: visitingGuest.isMoving,
      scale: 1.0,
      isHighlighted: visitingGuest.isHighlighted,
      highlightColor: '#0284C7',
      lookX: visitingGuest.lookX,
      lookY: visitingGuest.lookY,
    });
    ctx.save();
    ctx.translate(visitingGuest.x, visitingGuest.y - 41);
    if (cameraRotation !== 0) {
      ctx.rotate(-cameraRotation);
    }
    ctx.font = '700 10.5px "Plus Jakarta Sans", system-ui, sans-serif';
    const labelText = `${visitingGuest.isTourist ? '🧳' : '🏡'} Visita · ${visitingGuest.name}`;
    const pillW = Math.max(64, ctx.measureText(labelText).width + 16);
    ctx.fillStyle = 'rgba(240, 249, 255, 0.95)';
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.55)';
    ctx.lineWidth = 1.25;
    drawRoundedRect(ctx, -pillW / 2, -10, pillW, 18, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#075985';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, 0, -0.5);
    ctx.restore();
  }

  drawGardenButterflies(ctx, timeOfDay, weather, timeSec);
  drawDaytimeBreezeParticles(ctx, timeOfDay, weather, timeSec, houseTier);
  drawHeartParticles(ctx, hearts);
  drawLightingOverlay(ctx, timeOfDay, weather, timeSec, furniture, utilitiesCut, houseTier);
  drawWeatherLayer(ctx, weather, timeOfDay, timeSec, houseTier);

  for (const n of notices) {
    const progress = 1 - n.timer / n.maxTimer;
    const alpha = Math.max(0, 1 - progress);
    ctx.save();
    ctx.translate(n.x, n.y);
    if (cameraRotation !== 0) {
      ctx.rotate(-cameraRotation);
    }
    ctx.globalAlpha = alpha;
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(20, 15, 10, 0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(n.text, 0, -progress * 28);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, 0, -progress * 28);
    ctx.restore();
  }

  ctx.restore();

  if (screenApproach) {
    drawScreenApproachOverlay(ctx, viewportWidth, viewportHeight, timeSec, screenApproach);
  }
}

function drawScreenApproachOverlay(
  ctx: CanvasRenderingContext2D,
  viewportWidth: number,
  viewportHeight: number,
  timeSec: number,
  approach: ScreenApproachRenderState
): void {
  const elapsedSec = Math.max(0, (approach.nowMs - approach.startedAtMs) / 1000);
  const enterProgress = Math.min(1, elapsedSec / 0.42);
  const easeOut = 1 - Math.pow(1 - enterProgress, 3);
  const springBounce = Math.sin(enterProgress * Math.PI) * 0.16 * (1 - enterProgress * 0.35);

  const isCompactViewport = viewportWidth < 640;
  const baseScale = isCompactViewport ? 2.15 : 2.52;
  const targetCenterY = viewportHeight - (isCompactViewport ? 184 : 154);
  const startCenterY = viewportHeight + 28;
  const centerX = viewportWidth / 2;
  const centerY = startCenterY + (targetCenterY - startCenterY) * easeOut;

  let knockForwardPulse = 0;
  if (approach.mode === 'tok_tok_idle') {
    for (const knockMs of approach.knockTimestampsMs) {
      const kSec = (approach.nowMs - knockMs) / 1000;
      if (kSec >= 0 && kSec <= 0.32) {
        knockForwardPulse = Math.max(
          knockForwardPulse,
          Math.sin((kSec / 0.32) * Math.PI) * 0.24
        );
      }
    }
  }

  const talkPulse =
    approach.mode === 'approach_no_knock' && elapsedSec > 0.35
      ? Math.sin(elapsedSec * 4.2) * 0.032
      : 0;
  const petScale =
    baseScale * (0.48 + 0.52 * easeOut + springBounce + talkPulse) + knockForwardPulse;
  const blink = !approach.isHappyEyes && timeSec % 4.0 > 3.86;

  ctx.save();

  // Soft foreground backdrop glow behind the approaching pet (subtle, never obscures world)
  const haloGrad = ctx.createRadialGradient(
    centerX,
    centerY - 10,
    18,
    centerX,
    centerY - 10,
    isCompactViewport ? 115 : 145
  );
  if (approach.reason === 'overspending_fourth_wall') {
    haloGrad.addColorStop(0, 'rgba(254, 243, 199, 0.34)');
    haloGrad.addColorStop(1, 'rgba(254, 243, 199, 0)');
  } else if (approach.reason === 'dirty_bath_fourth_wall') {
    haloGrad.addColorStop(0, 'rgba(220, 252, 231, 0.28)');
    haloGrad.addColorStop(1, 'rgba(220, 252, 231, 0)');
  } else if (approach.reason === 'diary_caught') {
    haloGrad.addColorStop(0, 'rgba(254, 205, 211, 0.38)');
    haloGrad.addColorStop(1, 'rgba(254, 205, 211, 0)');
  } else {
    haloGrad.addColorStop(0, 'rgba(255, 250, 240, 0.28)');
    haloGrad.addColorStop(1, 'rgba(255, 250, 240, 0)');
  }
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(centerX, centerY - 10, isCompactViewport ? 115 : 145, 0, Math.PI * 2);
  ctx.fill();

  drawPetCharacter({
    ctx,
    x: centerX,
    y: centerY,
    appearance: approach.petAppearance,
    timeSec,
    scale: petScale,
    isCalling: approach.mode === 'tok_tok_idle' && elapsedSec < 1.1,
    isGrumpy: approach.isGrumpy,
    isHappyEyes: approach.isHappyEyes,
    moodEmotion: approach.moodEmotion,
    isBlinking: blink,
    isLookingAtScreen: true,
  });

  // Comic wavy stink wisps when approaching dirty & demanding a bath (no glass effect)
  if (approach.mode === 'approach_no_knock' && approach.reason === 'dirty_bath_fourth_wall') {
    ctx.save();
    ctx.strokeStyle = 'rgba(101, 163, 13, 0.58)';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const offsets = [-48, 0, 48];
    for (let i = 0; i < offsets.length; i++) {
      const ox = centerX + offsets[i];
      const baseY = centerY - 68 - ((elapsedSec * 14 + i * 11) % 18);
      ctx.beginPath();
      for (let step = 0; step <= 6; step++) {
        const sy = baseY - step * 4.5;
        const sx = ox + Math.sin(timeSec * 3.8 + i * 1.4 + step * 0.9) * 5;
        if (step === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Subtle coin/alert sparks around cheek on fourth-wall overspending callout (no glass effect)
  if (approach.mode === 'approach_no_knock' && approach.reason === 'overspending_fourth_wall') {
    ctx.save();
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const bob = Math.sin(timeSec * 4.5) * 4;
    ctx.fillStyle = 'rgba(217, 119, 6, 0.92)';
    ctx.fillText('💸', centerX - 66, centerY - 56 + bob);
    ctx.fillText('?!', centerX + 64, centerY - 58 - bob);
    ctx.restore();
  }

  // Subtle grumpy/caught cues around cheek when caught sneaking in the diary
  if (approach.mode === 'approach_no_knock' && approach.reason === 'diary_caught') {
    ctx.save();
    ctx.font = '700 19px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const pulse = Math.sin(timeSec * 6.2) * 3.5;
    ctx.fillStyle = 'rgba(225, 29, 72, 0.94)';
    ctx.fillText('💢', centerX - 66, centerY - 58 + pulse);
    ctx.fillText('📖!', centerX + 66, centerY - 54 - pulse);
    ctx.restore();
  }

  // Inside-to-outside glass knock visual effect EXCLUSIVELY for tok_tok_idle
  if (approach.mode === 'tok_tok_idle') {
    const firstKnockMs = approach.knockTimestampsMs[0] ?? approach.startedAtMs + 140;
    const sinceFirstSec = (approach.nowMs - firstKnockMs) / 1000;
    const tapX = centerX;
    const tapY = centerY - 22 * (baseScale / 2.4);

    if (sinceFirstSec >= 0) {
      // Cool frosted glass viewport sheen flash on knock
      if (sinceFirstSec < 0.75) {
        const sheenAlpha = Math.max(0, (1 - sinceFirstSec / 0.75) * 0.16);
        ctx.strokeStyle = `rgba(224, 242, 254, ${(sheenAlpha * 2.4).toFixed(3)})`;
        ctx.lineWidth = 10;
        ctx.strokeRect(5, 5, Math.max(0, viewportWidth - 10), Math.max(0, viewportHeight - 10));
      }

      // Soft frosted breath/condensation mist behind the glass tap spot
      if (sinceFirstSec < 2.4) {
        const mistFade =
          sinceFirstSec < 0.25
            ? sinceFirstSec / 0.25
            : Math.max(0, 1 - (sinceFirstSec - 0.25) / 2.15);
        const mistRadius = 72;
        const mistGrad = ctx.createRadialGradient(tapX, tapY, 6, tapX, tapY, mistRadius);
        mistGrad.addColorStop(0, `rgba(240, 249, 255, ${(0.32 * mistFade).toFixed(3)})`);
        mistGrad.addColorStop(0.55, `rgba(186, 230, 253, ${(0.16 * mistFade).toFixed(3)})`);
        mistGrad.addColorStop(1, 'rgba(186, 230, 253, 0)');
        ctx.fillStyle = mistGrad;
        ctx.beginPath();
        ctx.arc(tapX, tapY, mistRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expanding glass tap shockwave rings & delicate radial glass glint streaks per knock
      for (let idx = 0; idx < approach.knockTimestampsMs.length; idx++) {
        const kSec = (approach.nowMs - approach.knockTimestampsMs[idx]) / 1000;
        if (kSec < 0 || kSec > 1.05) continue;

        const ringProgress = Math.min(1, kSec / 0.85);
        const ringAlpha = Math.max(0, 1 - ringProgress);
        const ringRadius = 14 + ringProgress * (isCompactViewport ? 120 : 155);

        ctx.strokeStyle = `rgba(255, 255, 255, ${(ringAlpha * 0.82).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, 3.4 * (1 - ringProgress));
        ctx.beginPath();
        ctx.arc(tapX, tapY, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(125, 211, 252, ${(ringAlpha * 0.58).toFixed(3)})`;
        ctx.lineWidth = Math.max(1, 2.0 * (1 - ringProgress));
        ctx.beginPath();
        ctx.arc(tapX, tapY, ringRadius * 0.72, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp hairline glass stress glints radiating from tap center
        if (kSec <= 0.7) {
          const glintAlpha = Math.max(0, 1 - kSec / 0.7);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(glintAlpha * 0.75).toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.lineCap = 'round';
          const spokes = 6;
          for (let s = 0; s < spokes; s++) {
            const ang = (s / spokes) * Math.PI * 2 + idx * 0.35;
            const r1 = 10 + kSec * 16;
            const r2 = 24 + kSec * 36;
            ctx.beginPath();
            ctx.moveTo(tapX + Math.cos(ang) * r1, tapY + Math.sin(ang) * r1);
            ctx.lineTo(tapX + Math.cos(ang) * r2, tapY + Math.sin(ang) * r2);
            ctx.stroke();
          }
        }
      }
    }
  }

  ctx.restore();
}

export interface DrawPetResidentOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  appearance: CityResidentAppearance;
  isVendorOnDuty?: boolean;
  timeSec?: number;
  walkCycle?: number;
  isMoving?: boolean;
  scale?: number;
  isHighlighted?: boolean;
  highlightColor?: string;
  lookX?: number;
  lookY?: number;
}

/**
 * Cute 2D expressive renderer for the 50-variation animal & fantasy pet residents
 * matching Pitoco's rounded cozy aesthetic (zero humans).
 */
export function drawPetResident({
  ctx,
  x,
  y,
  appearance,
  isVendorOnDuty = false,
  timeSec = 0,
  walkCycle = 0,
  isMoving = false,
  scale = 1,
  isHighlighted = false,
  highlightColor = '#059669',
  lookX = 0,
  lookY = 0.35,
}: DrawPetResidentOptions): void {
  const {
    species,
    primaryColor,
    secondaryColor,
    accentColor,
    eyeColor,
    earTrait,
    accessory,
    apronColor,
  } = appearance;

  const isMagicFloat = species === 'magic_creature';
  const bounceY = isMagicFloat
    ? -2.5 + Math.sin(timeSec * 3.1) * 2.6
    : isMoving
      ? -Math.abs(Math.sin(walkCycle * 2)) * 4.5
      : Math.sin(timeSec * 2.6) * 1.3;

  const squashX = isMoving ? 1 + Math.cos(walkCycle * 2) * 0.045 : 1;
  const squashY = isMoving ? 1 - Math.cos(walkCycle * 2) * 0.045 : 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Selection ring
  if (isHighlighted) {
    ctx.strokeStyle = highlightColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 17, 23, 9.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Dynamic ground shadow
  const airLift = Math.max(0, -bounceY);
  const shadowScale = Math.max(0.68, 1 - airLift * 0.03);
  ctx.fillStyle = 'rgba(25, 18, 12, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 17, 19 * squashX * shadowScale, 8 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bounceY);
  ctx.scale(squashX, squashY);

  const wag = Math.sin(timeSec * (isMoving ? 10 : 4.2)) * 0.32;
  const earBounce = isMoving ? Math.sin(walkCycle * 2 + 0.4) * 2.0 : 0;

  // 1. Back features (tail / shell / wings)
  if (species === 'mini_dragon') {
    const flap = Math.sin(timeSec * (isMoving ? 14 : 4.5)) * 0.25;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 15, -2);
      ctx.rotate(side * (-0.18 + flap));
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(side * 15, -14, side * 20, -3);
      ctx.quadraticCurveTo(side * 13, 3, side * 14, 8);
      ctx.quadraticCurveTo(side * 6, 5, 0, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    // Dragon tail
    ctx.save();
    ctx.translate(15, 7);
    ctx.rotate(wag);
    ctx.fillStyle = primaryColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.quadraticCurveTo(10, -4, 14, -9);
    ctx.quadraticCurveTo(12, 2, 0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (species === 'owl' || species === 'duck_bird') {
    const flap = Math.sin(timeSec * (isMoving ? 15 : 3.5)) * 0.24;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 17, 1);
      ctx.rotate(side * (0.2 + flap));
      ctx.fillStyle = species === 'owl' ? secondaryColor : primaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(side * 3, 2, 6, 10, side * -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (species === 'turtle') {
    // Patterned domed shell behind body
    ctx.save();
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 24.5, 19.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 13, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (species === 'fox' || species === 'raccoon') {
    ctx.save();
    ctx.translate(14, 7);
    ctx.rotate(wag);
    ctx.fillStyle = primaryColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(6, -1, 11, 6.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = species === 'fox' ? secondaryColor : accentColor;
    ctx.beginPath();
    ctx.ellipse(12, -3, 4.5, 4, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (species === 'cat' || species === 'dog_perky' || species === 'dog_floppy') {
    ctx.save();
    ctx.translate(15, 7);
    ctx.rotate(wag);
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -8, 10, -13);
    ctx.stroke();
    ctx.strokeStyle = primaryColor;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  } else if (species === 'rabbit') {
    ctx.fillStyle = secondaryColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(16, 8, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (species === 'axolotl') {
    ctx.save();
    ctx.translate(14, 7);
    ctx.rotate(wag * 0.7);
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(7, 0, 10, 5, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 2. Ears / Horns / Gills / Antennas
  if (species === 'rabbit') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 8.5, -18 + earBounce);
      ctx.rotate(side * 0.14);
      ctx.fillStyle = primaryColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.ellipse(0, -8, 5.2, 13.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.ellipse(0, -7, 2.5, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (species === 'dog_floppy') {
    // Drawn slightly later or peeking out from head sides
  } else if (species === 'dog_perky' || species === 'cat' || species === 'fox' || species === 'raccoon') {
    const earH = species === 'fox' ? -14 : -12;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 12, -15 + earBounce);
      ctx.beginPath();
      ctx.moveTo(-6, 5);
      ctx.lineTo(side * 2.5, earH);
      ctx.lineTo(7, 4);
      ctx.closePath();
      ctx.fillStyle = species === 'fox' && earTrait === 'tufted' ? accentColor : primaryColor;
      ctx.fill();
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.1;
      ctx.stroke();
      ctx.fillStyle = species === 'cat' ? accentColor : secondaryColor;
      ctx.beginPath();
      ctx.moveTo(-3, 3);
      ctx.lineTo(side * 1.5, earH + 5);
      ctx.lineTo(4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (species === 'bear' || species === 'panda' || species === 'hamster' || species === 'capybara') {
    const earRadius = species === 'hamster' ? 5.2 : species === 'capybara' ? 4.6 : 7;
    const earColor = species === 'panda' ? secondaryColor : primaryColor;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 13.5, -14 + earBounce);
      ctx.fillStyle = earColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(0, 0, earRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = species === 'panda' ? primaryColor : secondaryColor;
      ctx.beginPath();
      ctx.arc(0, 0.4, earRadius * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (species === 'owl') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 11, -16 + earBounce);
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-4, 3);
      ctx.lineTo(side * 5, -9);
      ctx.lineTo(5, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (species === 'duck_bird') {
    ctx.save();
    ctx.translate(0, -19 + earBounce);
    ctx.fillStyle = primaryColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.ellipse(-2, -3, 3.2, 6, -0.4, 0, Math.PI * 2);
    ctx.ellipse(2.5, -2, 2.8, 5, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (species === 'axolotl') {
    // 3 cute external gill fronds on each side
    for (const side of [-1, 1]) {
      for (const ang of [-0.45, 0, 0.45]) {
        ctx.save();
        ctx.translate(side * 18, -5 + earBounce * 0.5);
        ctx.rotate(side * ang);
        ctx.fillStyle = accentColor;
        ctx.strokeStyle = '#3E2A1E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(side * 5.5, 0, 6, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (species === 'mini_dragon') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 10, -16 + earBounce);
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-4, 4);
      ctx.quadraticCurveTo(side * 3, -10, side * 7, -12);
      ctx.quadraticCurveTo(side * 5, -1, 4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (species === 'magic_creature') {
    const sway = Math.sin(timeSec * 4.2) * 1.8;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 8, -17 + earBounce);
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(side * 4 + sway, -11);
      ctx.stroke();
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(side * 4 + sway, -12, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Main Cozy Pet Body
  const bodyW =
    species === 'hamster' || species === 'bear' || species === 'capybara'
      ? 23.5
      : species === 'turtle'
        ? 19.5
        : 21;
  const bodyH = species === 'capybara' ? 18 : 19;

  ctx.fillStyle = primaryColor;
  ctx.strokeStyle = '#3E2A1E';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.ellipse(0, 0, bodyW, bodyH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Species markings / Belly patch
  ctx.fillStyle = secondaryColor;
  ctx.beginPath();
  ctx.ellipse(0, 7, bodyW * 0.56, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();

  if (earTrait === 'spotted' && species !== 'panda') {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(-11, -7, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Floppy dog ears drawn overlapping side cheeks
  if (species === 'dog_floppy') {
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * 19, -5 + earBounce * 0.6);
      ctx.rotate(side * -0.18);
      ctx.fillStyle = earTrait === 'spotted' ? secondaryColor : accentColor;
      ctx.strokeStyle = '#3E2A1E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 5.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // 4. Cute Paws / Feet
  const pawOffset = isMoving ? Math.sin(walkCycle * 2) * 3.6 : 0;
  ctx.fillStyle = species === 'panda' ? secondaryColor : secondaryColor;
  ctx.strokeStyle = '#3E2A1E';
  ctx.lineWidth = 1.9;
  ctx.beginPath();
  ctx.arc(-8.5, 15.5 + pawOffset, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(8.5, 15.5 - pawOffset, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 5. Apron / Scarf / Ribbon (torso layer)
  if (isVendorOnDuty || accessory === 'apron') {
    ctx.fillStyle = apronColor ?? '#FEF3C7';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, -11, 3, 22, 12, 3.5);
    ctx.fill();
    ctx.stroke();
    // Little ice cream cone emblem for vendor on duty
    if (isVendorOnDuty) {
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(0, 8.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (accessory === 'scarf') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, -14, 5, 28, 6.2, 3);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 4, 9, 6, 9, 2.2);
    ctx.fill();
    ctx.stroke();
  } else if (accessory === 'ribbon') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(-6, 3.5);
    ctx.lineTo(-6, 10.5);
    ctx.closePath();
    ctx.moveTo(0, 7);
    ctx.lineTo(6, 3.5);
    ctx.lineTo(6, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 7, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 6. Face, Masks & Expressions
  const faceX = lookX * 3.5;
  const faceY = lookY * 2.5;
  const isBlinking = timeSec % 4.3 > 4.14;

  // Panda eye patches or Raccoon mask
  if (species === 'panda') {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.ellipse(faceX - 6.8, faceY - 3, 4.6, 5.4, -0.25, 0, Math.PI * 2);
    ctx.ellipse(faceX + 6.8, faceY - 3, 4.6, 5.4, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (species === 'raccoon') {
    ctx.fillStyle = accentColor;
    drawRoundedRect(ctx, faceX - 13, faceY - 7, 26, 7.5, 3.8);
    ctx.fill();
  } else if (species === 'owl') {
    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(faceX - 6.5, faceY - 3, 5.5, 0, Math.PI * 2);
    ctx.arc(faceX + 6.5, faceY - 3, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cheeks
  ctx.fillStyle =
    species === 'hamster' ? 'rgba(244, 114, 182, 0.45)' : 'rgba(244, 114, 182, 0.3)';
  ctx.beginPath();
  ctx.arc(faceX - 10.8, faceY + 2.2, species === 'hamster' ? 4.4 : 3.5, 0, Math.PI * 2);
  ctx.arc(faceX + 10.8, faceY + 2.2, species === 'hamster' ? 4.4 : 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Eyes
  const leftEyeX = faceX - 6.5;
  const rightEyeX = faceX + 6.5;
  const eyeY = faceY - 3.2;

  if (isBlinking) {
    ctx.strokeStyle = '#1E140E';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 2.6, eyeY);
    ctx.lineTo(leftEyeX + 2.6, eyeY);
    ctx.moveTo(rightEyeX - 2.6, eyeY);
    ctx.lineTo(rightEyeX + 2.6, eyeY);
    ctx.stroke();
  } else if (species === 'capybara') {
    // Serene chill capybara eyes
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(leftEyeX, eyeY, 2.4, 1.5, 0, 0, Math.PI * 2);
    ctx.ellipse(rightEyeX, eyeY, 2.4, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = species === 'panda' || species === 'raccoon' ? '#FFFFFF' : eyeColor;
    ctx.beginPath();
    ctx.arc(leftEyeX, eyeY, 2.9, 0, Math.PI * 2);
    ctx.arc(rightEyeX, eyeY, 2.9, 0, Math.PI * 2);
    ctx.fill();
    if (species === 'panda' || species === 'raccoon') {
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(leftEyeX, eyeY, 1.8, 0, Math.PI * 2);
      ctx.arc(rightEyeX, eyeY, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cute eye glint
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(leftEyeX - 0.9, eyeY - 1, 1.0, 0, Math.PI * 2);
    ctx.arc(rightEyeX - 0.9, eyeY - 1, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Snout / Beak / Mouth
  if (species === 'owl' || species === 'duck_bird') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    if (species === 'duck_bird') {
      ctx.ellipse(faceX, faceY + 2, 5.2, 2.6, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(faceX - 3, faceY - 0.5);
      ctx.lineTo(faceX + 3, faceY - 0.5);
      ctx.lineTo(faceX, faceY + 3.6);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();
  } else {
    // Soft muzzle for dogs/bears/capybara
    if (
      species === 'dog_floppy' ||
      species === 'dog_perky' ||
      species === 'bear' ||
      species === 'capybara'
    ) {
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.ellipse(faceX, faceY + 2.5, species === 'capybara' ? 7 : 5.5, 3.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cute little nose
    ctx.fillStyle = species === 'rabbit' || species === 'axolotl' ? accentColor : '#3E2A1E';
    ctx.beginPath();
    ctx.ellipse(faceX, faceY + 0.6, 2.3, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cute ":3" smile
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(faceX - 2.1, faceY + 2.6, 2.1, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(faceX + 2.1, faceY + 2.6, 2.1, 0.1, Math.PI - 0.1);
    ctx.stroke();
  }

  // Cat / Hamster whiskers
  if (species === 'cat' || species === 'hamster') {
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.1;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(faceX + side * 8, faceY + 1);
      ctx.lineTo(faceX + side * 14, faceY - 0.5);
      ctx.moveTo(faceX + side * 8, faceY + 3);
      ctx.lineTo(faceX + side * 14, faceY + 3.5);
      ctx.stroke();
    }
  }

  // Magic sparkle dots for fantasy creatures
  if (species === 'magic_creature') {
    ctx.fillStyle = accentColor;
    const pulse = 0.65 + Math.sin(timeSec * 5) * 0.35;
    ctx.globalAlpha = pulse;
    ctx.beginPath();
    ctx.arc(-18, -12, 2.1, 0, Math.PI * 2);
    ctx.arc(19, -10, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 7. Head Accessories (Glasses, Bow, Cap, Vendor Ice Cream Cap)
  if (accessory === 'glasses') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(leftEyeX, eyeY, 4.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rightEyeX, eyeY, 4.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(leftEyeX + 4.4, eyeY);
    ctx.lineTo(rightEyeX - 4.4, eyeY);
    ctx.stroke();
  }

  if (isVendorOnDuty) {
    // Ice cream vendor striped cap on top of head
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#DB2777';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-10, -24, 20, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(-11, -18.5, 22, 3);
  } else if (accessory === 'cap') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, -15, 11, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(0, -16, 13, 3.2);
  } else if (accessory === 'bow') {
    ctx.fillStyle = accentColor;
    ctx.strokeStyle = '#3E2A1E';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(-10, -16, 3.6, 0, Math.PI * 2);
    ctx.arc(-4.5, -16, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}


