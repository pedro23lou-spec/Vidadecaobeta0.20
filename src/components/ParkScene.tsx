import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  CalendarHeart,
  Minus,
  Plus,
  Trees,
  X,
} from 'lucide-react';
import type {
  ActiveParkOuting,
  CityHouseholdInfo,
  CityResident,
  CityResidentSocialActionId,
  CityResidentSocialTone,
  HouseTier,
  IceCreamMenuItem,
  ParkOutingActivityId,
  ParkOutingMode,
  PetAppearance,
  ResidentLocationStatus,
  TimeOfDay,
  WeatherType,
  WorkGig,
} from '../types/game';
import { getTimeOfDayFromClock } from '../world/mapData';
import {
  getResidentParkStatus,
  isVendorOnCartSchedule,
} from '../services/cityResidents';
import {
  drawParkAtmosphereOverlay,
  drawPetCharacter,
  drawPetResident,
  getParkBackdropColor,
  type PetMoodEmotion,
} from '../world/canvasRenderer';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';
import { ParkResidentModal } from './ParkResidentModal';
import { formatShiftRemaining } from './WorkGateModal';

export type ParkHotspotId =
  | 'bench_west'
  | 'bench_east'
  | 'bridge_lake'
  | 'green_trail'
  | 'ice_cream_cart';

interface ParkHotspot {
  id: ParkHotspotId;
  emoji: string;
  label: string;
  x: number;
  y: number;
  walkX: number;
  walkY: number;
  radius: number;
}

const PARK_W = 1120;
const PARK_H = 720;

const LAKE_CENTER = { x: 560, y: 360, rx: 185, ry: 112 };

const PARK_HOTSPOTS: ParkHotspot[] = [
  {
    id: 'bench_west',
    emoji: '🪑',
    label: 'Banco Oeste da Praça',
    x: 270,
    y: 350,
    walkX: 270,
    walkY: 386,
    radius: 56,
  },
  {
    id: 'bench_east',
    emoji: '🪑',
    label: 'Banco Leste da Praça',
    x: 845,
    y: 348,
    walkX: 845,
    walkY: 384,
    radius: 56,
  },
  {
    id: 'bridge_lake',
    emoji: '🌉',
    label: 'Ponte & Lago Central',
    x: 560,
    y: 352,
    walkX: 560,
    walkY: 355,
    radius: 82,
  },
  {
    id: 'green_trail',
    emoji: '🌳',
    label: 'Área Verde & Trilha',
    x: 560,
    y: 145,
    walkX: 560,
    walkY: 162,
    radius: 74,
  },
  {
    id: 'ice_cream_cart',
    emoji: '🍦',
    label: 'Carrinho de Sorvetes',
    x: 392,
    y: 492,
    walkX: 392,
    walkY: 536,
    radius: 62,
  },
];

const STROLL_WAYPOINTS: Array<{ x: number; y: number }> = [
  { x: 318, y: 425 },
  { x: 472, y: 522 },
  { x: 645, y: 532 },
  { x: 792, y: 432 },
  { x: 770, y: 270 },
  { x: 638, y: 192 },
  { x: 478, y: 192 },
  { x: 332, y: 265 },
];

const PARK_TREES: Array<{ x: number; y: number; scale: number; variant: number }> = [
  { x: 110, y: 120, scale: 1.15, variant: 0 },
  { x: 245, y: 105, scale: 1.0, variant: 1 },
  { x: 395, y: 125, scale: 0.95, variant: 2 },
  { x: 725, y: 120, scale: 1.05, variant: 0 },
  { x: 880, y: 112, scale: 1.15, variant: 1 },
  { x: 1010, y: 145, scale: 1.0, variant: 2 },
  { x: 105, y: 310, scale: 1.1, variant: 2 },
  { x: 125, y: 555, scale: 1.2, variant: 0 },
  { x: 280, y: 600, scale: 1.0, variant: 1 },
  { x: 825, y: 595, scale: 1.05, variant: 2 },
  { x: 995, y: 545, scale: 1.15, variant: 0 },
  { x: 1015, y: 335, scale: 1.0, variant: 1 },
];

const PARK_WILDFLOWERS: Array<{ x: number; y: number; color: string; variant: number }> = [
  { x: 185, y: 205, color: '#F472B6', variant: 0 },
  { x: 206, y: 220, color: '#FBBF24', variant: 1 },
  { x: 342, y: 198, color: '#FB7185', variant: 0 },
  { x: 468, y: 184, color: '#FDE047', variant: 1 },
  { x: 656, y: 184, color: '#C084FC', variant: 0 },
  { x: 785, y: 215, color: '#F472B6', variant: 1 },
  { x: 922, y: 226, color: '#FBBF24', variant: 0 },
  { x: 212, y: 515, color: '#FB7185', variant: 1 },
  { x: 325, y: 542, color: '#C084FC', variant: 0 },
  { x: 745, y: 542, color: '#FDE047', variant: 1 },
  { x: 908, y: 506, color: '#F472B6', variant: 0 },
  { x: 368, y: 318, color: '#FBBF24', variant: 1 },
  { x: 748, y: 315, color: '#FB7185', variant: 0 },
  { x: 488, y: 615, color: '#F472B6', variant: 1 },
  { x: 635, y: 618, color: '#C084FC', variant: 0 },
];

const PARK_GRASS_TUFTS: Array<{ x: number; y: number; scale: number }> = [
  { x: 162, y: 168, scale: 1.0 },
  { x: 295, y: 148, scale: 0.9 },
  { x: 425, y: 245, scale: 1.05 },
  { x: 690, y: 240, scale: 0.95 },
  { x: 842, y: 182, scale: 1.0 },
  { x: 960, y: 278, scale: 1.1 },
  { x: 164, y: 392, scale: 1.05 },
  { x: 192, y: 472, scale: 0.9 },
  { x: 315, y: 492, scale: 0.95 },
  { x: 454, y: 586, scale: 1.0 },
  { x: 668, y: 584, scale: 1.05 },
  { x: 794, y: 510, scale: 0.9 },
  { x: 942, y: 448, scale: 1.0 },
  { x: 954, y: 595, scale: 1.1 },
  { x: 228, y: 625, scale: 0.95 },
  { x: 882, y: 626, scale: 0.95 },
];

const PARK_PEBBLES: Array<{ x: number; y: number; seed: number }> = [
  { x: 345, y: 396, seed: 1 },
  { x: 412, y: 448, seed: 2 },
  { x: 705, y: 444, seed: 3 },
  { x: 778, y: 395, seed: 4 },
  { x: 525, y: 562, seed: 5 },
  { x: 595, y: 612, seed: 6 },
  { x: 518, y: 198, seed: 7 },
  { x: 602, y: 212, seed: 8 },
  { x: 386, y: 278, seed: 9 },
  { x: 734, y: 282, seed: 10 },
];

const PARK_BUSHES: Array<{ x: number; y: number; scale: number; bloom?: string }> = [
  { x: 205, y: 340, scale: 1.05, bloom: '#F472B6' },
  { x: 912, y: 338, scale: 1.05, bloom: '#FBBF24' },
  { x: 488, y: 112, scale: 0.95, bloom: '#FB7185' },
  { x: 632, y: 112, scale: 0.95, bloom: '#FDE047' },
  { x: 478, y: 658, scale: 1.1, bloom: '#F472B6' },
  { x: 642, y: 658, scale: 1.1, bloom: '#C084FC' },
  { x: 315, y: 472, scale: 0.85 },
  { x: 805, y: 545, scale: 0.9, bloom: '#FBBF24' },
];

const PARK_LANTERNS: Array<{ x: number; y: number }> = [
  { x: 505, y: 575 },
  { x: 615, y: 575 },
  { x: 230, y: 356 },
  { x: 885, y: 354 },
  { x: 506, y: 212 },
  { x: 336, y: 492 },
];

const LAKE_REEDS: Array<{ x: number; y: number; lean: number }> = [
  { x: 386, y: 330, lean: -1 },
  { x: 396, y: 392, lean: -1 },
  { x: 432, y: 446, lean: -0.6 },
  { x: 732, y: 325, lean: 1 },
  { x: 724, y: 404, lean: 1 },
  { x: 682, y: 446, lean: 0.7 },
  { x: 442, y: 274, lean: -0.7 },
  { x: 676, y: 272, lean: 0.7 },
];

function isOnBridge(x: number, y: number): boolean {
  return x >= 522 && x <= 598 && y >= 225 && y <= 495;
}

function isBlockedWater(x: number, y: number): boolean {
  if (isOnBridge(x, y)) return false;
  const dx = (x - LAKE_CENTER.x) / (LAKE_CENTER.rx - 14);
  const dy = (y - LAKE_CENTER.y) / (LAKE_CENTER.ry - 10);
  return dx * dx + dy * dy <= 1;
}

function clampWalkTarget(x: number, y: number): { x: number; y: number } {
  const cx = Math.max(70, Math.min(PARK_W - 70, x));
  const cy = Math.max(85, Math.min(PARK_H - 46, y));
  if (!isBlockedWater(cx, cy)) {
    return { x: cx, y: cy };
  }
  // Push target onto the wooden bridge or nearest shoreline
  if (Math.abs(cx - LAKE_CENTER.x) < 55) {
    return { x: LAKE_CENTER.x, y: cy };
  }
  const angle = Math.atan2(
    (cy - LAKE_CENTER.y) / LAKE_CENTER.ry,
    (cx - LAKE_CENTER.x) / LAKE_CENTER.rx
  );
  return {
    x: LAKE_CENTER.x + Math.cos(angle) * (LAKE_CENTER.rx + 18),
    y: LAKE_CENTER.y + Math.sin(angle) * (LAKE_CENTER.ry + 18),
  };
}

interface ParkSceneProps {
  petName: string;
  appearance: PetAppearance;
  moodEmotion: PetMoodEmotion;
  bubbleText: string | null;
  energy: number;
  coins: number;
  hasMarketDiscountBoost?: boolean;
  careerXp?: number;
  hasFishingKit: boolean;
  isWorking: boolean;
  workStartTime?: number;
  workDurationMs?: number;
  workEndTime?: number;
  activeWorkReward?: number;
  activeWorkXp?: number;
  activeWorkLabel?: string | null;
  houseTier: HouseTier;
  adultMode: boolean;
  residents: CityResident[];
  households?: Record<string, CityHouseholdInfo>;
  activeOuting: ActiveParkOuting | null;
  onSyncResidentWindows?: () => void;
  onGreetResident: (residentId: string) => {
    ok: boolean;
    speechLine: string;
    firstContact: boolean;
    inCooldown?: boolean;
  };
  onSocialAction: (
    residentId: string,
    actionId: CityResidentSocialActionId
  ) => {
    ok: boolean;
    message: string;
    speechLine: string;
    tone: CityResidentSocialTone;
  };
  onInviteOuting: (
    residentId: string,
    mode: ParkOutingMode
  ) => {
    ok: boolean;
    message: string;
  };
  onOutingActivity: (activity: ParkOutingActivityId) => {
    ok: boolean;
    message: string;
  };
  onFinishOuting: () => {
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
  onInviteCohabitation?: (residentId: string) => {
    ok: boolean;
    message: string;
  };
  onBackHome: () => void;
  onOpenCityMap: () => void;
  onBenchRest: () => { ok: boolean; notice: string; color: string };
  onContemplateLake: () => { ok: boolean; notice: string; color: string };
  onPlayGreenTrail: () => { ok: boolean; notice: string; color: string };
  onOpenFishingFromPark: () => void;
  onOpenSocial?: () => void;
  onOpenResidentInSocial?: (residentId: string) => void;
  timeOfDay?: TimeOfDay;
  weather?: WeatherType;
}

export const ParkScene: React.FC<ParkSceneProps> = ({
  petName,
  appearance,
  moodEmotion,
  bubbleText,
  energy,
  coins,
  hasMarketDiscountBoost = false,
  careerXp = 0,
  hasFishingKit,
  isWorking,
  workStartTime,
  workDurationMs,
  workEndTime,
  activeWorkReward = 0,
  activeWorkXp = 0,
  activeWorkLabel = null,
  houseTier,
  adultMode,
  residents,
  households,
  activeOuting,
  onSyncResidentWindows,
  onGreetResident,
  onSocialAction,
  onInviteOuting,
  onOutingActivity,
  onFinishOuting,
  onBuyIceCream,
  onStartIceCreamQuickGig,
  onSelectIceCreamWorkGig,
  onAbandonWorkEarly,
  onInviteCohabitation,
  onBackHome: _onBackHome,
  onOpenCityMap,
  onBenchRest,
  onContemplateLake,
  onPlayGreenTrail,
  onOpenFishingFromPark,
  onOpenResidentInSocial,
  timeOfDay: timeOfDayProp,
  weather = 'sunny',
}) => {
  const MIN_PARK_ZOOM = 0.65;
  const MAX_PARK_ZOOM = 1.85;
  const PARK_ZOOM_STEP = 0.16;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeHotspotMenu, setActiveHotspotMenu] = useState<ParkHotspotId | null>(null);
  const [parkZoom, setParkZoom] = useState(1);
  const [parkNotice, setParkNotice] = useState<{ text: string; color: string } | null>(null);
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: 'resident' | 'cart_closed';
    residentId: string | null;
    initialShowMenu: boolean;
  }>({ open: false, mode: 'resident', residentId: null, initialShowMenu: false });
  const [clockTick, setClockTick] = useState(() => Date.now());
  const [shiftTick, setShiftTick] = useState(() => Date.now());
  const noticeTimerRef = useRef<number | null>(null);
  const { guard: guardNav } = useMenuOpenGuard(true, 750);
  const { guard: guardHotspot } = useMenuOpenGuard(
    Boolean(activeHotspotMenu),
    650,
    activeHotspotMenu ?? 'none'
  );
  const resolvedTimeOfDay = timeOfDayProp ?? getTimeOfDayFromClock(new Date(clockTick));

  useEffect(() => {
    onSyncResidentWindows?.();
    const timer = window.setInterval(() => {
      setClockTick(Date.now());
      onSyncResidentWindows?.();
    }, 10000);
    return () => window.clearInterval(timer);
  }, [onSyncResidentWindows]);

  useEffect(() => {
    if (!isWorking) return;
    setShiftTick(Date.now());
    const timer = window.setInterval(() => {
      setShiftTick(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isWorking]);

  const residentStatuses = useMemo(() => {
    const nowDate = new Date(clockTick);
    const map = new Map<string, ResidentLocationStatus>();
    for (const r of residents) {
      map.set(r.id, getResidentParkStatus(r, nowDate));
    }
    return map;
  }, [residents, clockTick]);

  const vendorResident = useMemo(
    () => residents.find((r) => r.role === 'sorveteiro') ?? null,
    [residents]
  );
  const vendorOnCart = Boolean(
    vendorResident &&
      activeOuting?.residentId !== vendorResident.id &&
      isVendorOnCartSchedule(vendorResident, new Date(clockTick))
  );
  const activeOutingResident = useMemo(
    () =>
      activeOuting
        ? residents.find((r) => r.id === activeOuting.residentId) ?? null
        : null,
    [residents, activeOuting]
  );
  const strollingResidents = useMemo(
    () =>
      residents.filter(
        (r) =>
          residentStatuses.get(r.id) === 'strolling_park' &&
          r.id !== activeOuting?.residentId
      ),
    [residents, residentStatuses, activeOuting?.residentId]
  );

  const strollStateRef = useRef<
    Record<
      string,
      {
        x: number;
        y: number;
        targetIdx: number;
        pauseSec: number;
        walkCycle: number;
        isMoving: boolean;
        lookX: number;
        lookY: number;
      }
    >
  >({});

  const petPosRef = useRef({
    x: 560,
    y: 525,
    targetX: 560,
    targetY: 525,
    lookX: 0,
    lookY: 1,
    walkCycle: 0,
    sittingBench: false,
  });

  const camRef = useRef({
    x: 560,
    y: 380,
    zoom: 1,
    userZoom: 1,
    targetUserZoom: 1,
    followPet: true,
    dragging: false,
    dragMoved: false,
    startClientX: 0,
    startClientY: 0,
    startCamX: 560,
    startCamY: 380,
  });

  const companionPosRef = useRef({
    x: 518,
    y: 528,
    walkCycle: 0,
    isMoving: false,
    lookX: 0.3,
    lookY: 0.35,
  });

  const propsRef = useRef({
    petName,
    appearance,
    moodEmotion,
    bubbleText,
    activeHotspotMenu,
    vendorResident,
    vendorOnCart,
    strollingResidents,
    activeOuting,
    activeOutingResident,
    selectedResidentId: modalState.open ? modalState.residentId : null,
    timeOfDay: resolvedTimeOfDay,
    weather,
  });
  propsRef.current = {
    petName,
    appearance,
    moodEmotion,
    bubbleText,
    activeHotspotMenu,
    vendorResident,
    vendorOnCart,
    strollingResidents,
    activeOuting,
    activeOutingResident,
    selectedResidentId: modalState.open ? modalState.residentId : null,
    timeOfDay: resolvedTimeOfDay,
    weather,
  };

  const showNotice = useCallback((text: string, color = '#047857') => {
    setParkNotice({ text, color });
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setParkNotice(null), 4200);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const walkPetTo = useCallback((x: number, y: number, sitting = false) => {
    const safe = clampWalkTarget(x, y);
    petPosRef.current.targetX = safe.x;
    petPosRef.current.targetY = safe.y;
    petPosRef.current.sittingBench = sitting;
    camRef.current.followPet = true;
  }, []);

  // Main 60fps Park render & movement loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const pet = petPosRef.current;
      const dx = pet.targetX - pet.x;
      const dy = pet.targetY - pet.y;
      const dist = Math.hypot(dx, dy);
      const isMoving = dist > 3;

      if (isMoving) {
        const speed = 135;
        const step = Math.min(dist, speed * dt);
        const nx = pet.x + (dx / dist) * step;
        const ny = pet.y + (dy / dist) * step;
        if (!isBlockedWater(nx, ny)) {
          pet.x = nx;
          pet.y = ny;
        } else {
          // Guide along bridge or stop safely
          const bridgeSafe = clampWalkTarget(nx, ny);
          pet.x = bridgeSafe.x;
          pet.y = bridgeSafe.y;
          pet.targetX = pet.x;
          pet.targetY = pet.y;
        }
        pet.lookX = dx / dist;
        pet.lookY = dy / dist;
        pet.walkCycle += dt * 7.5;
      }

      // Smooth strolling animation for residents wandering in the park
      const activeStrollers = propsRef.current.strollingResidents;
      activeStrollers.forEach((res, idx) => {
        let st = strollStateRef.current[res.id];
        if (!st) {
          const startWp = STROLL_WAYPOINTS[(idx * 3) % STROLL_WAYPOINTS.length];
          const nextIdx = (idx * 3 + 1) % STROLL_WAYPOINTS.length;
          st = {
            x: startWp.x,
            y: startWp.y,
            targetIdx: nextIdx,
            pauseSec: 1.5,
            walkCycle: 0,
            isMoving: false,
            lookX: 0,
            lookY: 0.35,
          };
          strollStateRef.current[res.id] = st;
        }
        if (st.pauseSec > 0) {
          st.pauseSec = Math.max(0, st.pauseSec - dt);
          st.isMoving = false;
          st.lookX *= 0.9;
          st.lookY = 0.35;
        } else {
          const wp = STROLL_WAYPOINTS[st.targetIdx % STROLL_WAYPOINTS.length];
          const sdx = wp.x - st.x;
          const sdy = wp.y - st.y;
          const sdist = Math.hypot(sdx, sdy);
          if (sdist <= 4) {
            st.pauseSec = 3.5 + ((idx + st.targetIdx) % 3) * 1.3;
            st.targetIdx = (st.targetIdx + 1) % STROLL_WAYPOINTS.length;
            st.isMoving = false;
          } else {
            const step = Math.min(sdist, 42 * dt);
            st.x += (sdx / sdist) * step;
            st.y += (sdy / sdist) * step;
            st.walkCycle += dt * 5.2;
            st.isMoving = true;
            st.lookX = (sdx / sdist) * 0.7;
            st.lookY = Math.max(0.15, (sdy / sdist) * 0.45);
          }
        }
      });

      // Companion resident walking alongside Pitoco during an active outing/date
      if (propsRef.current.activeOutingResident) {
        const comp = companionPosRef.current;
        const targetPt = clampWalkTarget(pet.x - 42, pet.y + 4);
        const cdx = targetPt.x - comp.x;
        const cdy = targetPt.y - comp.y;
        const cdist = Math.hypot(cdx, cdy);
        if (cdist > 6) {
          const step = Math.min(cdist, 128 * dt);
          comp.x += (cdx / cdist) * step;
          comp.y += (cdy / cdist) * step;
          comp.walkCycle += dt * 7.0;
          comp.isMoving = true;
          comp.lookX = (cdx / cdist) * 0.7;
          comp.lookY = Math.max(0.15, (cdy / cdist) * 0.45);
        } else {
          comp.isMoving = false;
          comp.lookX = 0.25;
          comp.lookY = 0.35;
        }
      }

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
          const baseZoom = Math.max(0.72, Math.min(1.15, Math.min(vw / 720, vh / 520)));
          cam.userZoom += (cam.targetUserZoom - cam.userZoom) * Math.min(1, dt * 10);
          cam.zoom = baseZoom * cam.userZoom;

          if (cam.followPet && !cam.dragging) {
            cam.x += (pet.x - cam.x) * Math.min(1, dt * 4.5);
            cam.y += (pet.y - cam.y) * Math.min(1, dt * 4.5);
          }

          const curTimeOfDay = propsRef.current.timeOfDay;
          const curWeather = propsRef.current.weather;
          const nowDate = new Date();

          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.fillStyle = getParkBackdropColor(curTimeOfDay, curWeather, nowDate);
          ctx.fillRect(0, 0, vw, vh);

          ctx.translate(vw / 2, vh / 2);
          ctx.scale(cam.zoom, cam.zoom);
          ctx.translate(-cam.x, -cam.y);

          // Park Ground Lawn with layered meadow tones
          ctx.fillStyle = '#84CA67';
          ctx.fillRect(0, 0, PARK_W, PARK_H);

          // Soft glade clearings
          ctx.fillStyle = '#95D976';
          ctx.beginPath();
          ctx.ellipse(560, 155, 235, 82, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(560, 565, 270, 86, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(275, 365, 115, 76, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(845, 365, 115, 76, 0, 0, Math.PI * 2);
          ctx.fill();

          // Integrated Terrain Paths: curb border -> main sand -> soft warm center + plaza pads
          const strokeParkPaths = () => {
            ctx.beginPath();
            // Main south-north axis through bridge
            ctx.moveTo(560, 695);
            ctx.lineTo(560, 474);
            ctx.moveTo(560, 238);
            ctx.lineTo(560, 156);
            // West bench loop
            ctx.moveTo(270, 376);
            ctx.quadraticCurveTo(368, 456, 560, 512);
            // East bench loop
            ctx.moveTo(845, 374);
            ctx.quadraticCurveTo(752, 456, 560, 512);
            // Ice cream cart plaza spur
            ctx.moveTo(392, 516);
            ctx.quadraticCurveTo(458, 522, 545, 514);
            // Upper scenic trail arc
            ctx.moveTo(560, 208);
            ctx.quadraticCurveTo(385, 224, 305, 315);
            ctx.quadraticCurveTo(282, 344, 270, 376);
            ctx.moveTo(560, 208);
            ctx.quadraticCurveTo(735, 224, 815, 315);
            ctx.quadraticCurveTo(836, 344, 845, 374);
          };

          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          // Outer earth edge blending path into grass
          ctx.strokeStyle = '#C9B590';
          ctx.lineWidth = 52;
          strokeParkPaths();
          ctx.stroke();

          // Main compacted sandy path
          ctx.strokeStyle = '#E8D8BA';
          ctx.lineWidth = 42;
          strokeParkPaths();
          ctx.stroke();

          // Warm inner path highlight
          ctx.strokeStyle = '#F2E7D0';
          ctx.lineWidth = 28;
          strokeParkPaths();
          ctx.stroke();

          // Integrated gravel/sand resting pads at benches, trail signpost, and ice cream cart
          const drawTrailPad = (px: number, py: number, rx: number, ry: number) => {
            ctx.fillStyle = '#C9B590';
            ctx.beginPath();
            ctx.ellipse(px, py, rx + 5, ry + 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#E8D8BA';
            ctx.beginPath();
            ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#F2E7D0';
            ctx.beginPath();
            ctx.ellipse(px, py, rx - 8, ry - 6, 0, 0, Math.PI * 2);
            ctx.fill();
          };
          drawTrailPad(270, 374, 58, 32); // West bench pad
          drawTrailPad(845, 372, 58, 32); // East bench pad
          drawTrailPad(560, 158, 66, 34); // Green trail signpost pad
          drawTrailPad(392, 512, 68, 36); // Ice cream cart plaza
          drawTrailPad(560, 668, 76, 34); // South City exit pad

          // South Exit Path Marker -> Cidade
          ctx.save();
          ctx.translate(560, 668);
          // Stepping-stone threshold arc
          ctx.fillStyle = '#B8A27C';
          for (const sx of [-44, -22, 0, 22, 44]) {
            ctx.beginPath();
            ctx.ellipse(sx, 20, 11, 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          // Subtle warm invitation ring
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.ellipse(0, 0, 68, 28, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          // Wooden & cream sign badge directly on path
          ctx.fillStyle = 'rgba(20, 30, 18, 0.2)';
          ctx.beginPath();
          ctx.roundRect(-62, -16, 126, 30, 14);
          ctx.fill();
          ctx.fillStyle = '#FAF7F2';
          ctx.strokeStyle = '#047857';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(-63, -18, 126, 28, 14);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#2B2520';
          ctx.font = 'bold 11.5px "Quicksand", "Nunito", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🏙️ SAÍDA · CIDADE ↓', 0, -4);
          ctx.restore();

          // Subtle flagstones embedded along paths
          ctx.fillStyle = 'rgba(204, 184, 148, 0.55)';
          for (const st of [
            { x: 552, y: 635, rx: 10, ry: 6 },
            { x: 568, y: 580, rx: 9, ry: 5 },
            { x: 554, y: 525, rx: 11, ry: 6 },
            { x: 462, y: 516, rx: 9, ry: 5 },
            { x: 392, y: 534, rx: 10, ry: 5.5 },
            { x: 645, y: 486, rx: 9, ry: 5 },
            { x: 758, y: 432, rx: 9, ry: 5 },
            { x: 356, y: 436, rx: 9, ry: 5 },
            { x: 556, y: 202, rx: 10, ry: 5.5 },
          ]) {
            ctx.beginPath();
            ctx.ellipse(st.x, st.y, st.rx, st.ry, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          // Central Shimmering Park Lake with layered banks & stones
          ctx.save();
          // Outer grassy embankment
          ctx.fillStyle = '#73B959';
          ctx.beginPath();
          ctx.ellipse(LAKE_CENTER.x, LAKE_CENTER.y, LAKE_CENTER.rx + 18, LAKE_CENTER.ry + 16, 0, 0, Math.PI * 2);
          ctx.fill();

          // Warm pebble-sand shoreline
          ctx.fillStyle = '#DFCCA8';
          ctx.beginPath();
          ctx.ellipse(LAKE_CENTER.x, LAKE_CENTER.y, LAKE_CENTER.rx + 11, LAKE_CENTER.ry + 10, 0, 0, Math.PI * 2);
          ctx.fill();

          // Wet sand inner rim
          ctx.fillStyle = '#C4AE84';
          ctx.beginPath();
          ctx.ellipse(LAKE_CENTER.x, LAKE_CENTER.y, LAKE_CENTER.rx + 4, LAKE_CENTER.ry + 4, 0, 0, Math.PI * 2);
          ctx.fill();

          const waterGrad = ctx.createRadialGradient(
            LAKE_CENTER.x - 32,
            LAKE_CENTER.y - 24,
            20,
            LAKE_CENTER.x,
            LAKE_CENTER.y,
            LAKE_CENTER.rx
          );
          waterGrad.addColorStop(0, '#38BDF8');
          waterGrad.addColorStop(0.62, '#0284C7');
          waterGrad.addColorStop(1, '#0369A1');
          ctx.fillStyle = waterGrad;
          ctx.beginPath();
          ctx.ellipse(LAKE_CENTER.x, LAKE_CENTER.y, LAKE_CENTER.rx, LAKE_CENTER.ry, 0, 0, Math.PI * 2);
          ctx.fill();

          // Delicate shoreline water highlight ring
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.32)';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.ellipse(LAKE_CENTER.x, LAKE_CENTER.y, LAKE_CENTER.rx - 5, LAKE_CENTER.ry - 4, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Animated water ripples
          ctx.strokeStyle = 'rgba(224, 242, 254, 0.48)';
          ctx.lineWidth = 2;
          for (let r = 0; r < 6; r++) {
            const rxOff = Math.sin(timeSec * 1.4 + r * 1.7) * 8;
            const ry = LAKE_CENTER.y - 54 + r * 22;
            const rxPos = LAKE_CENTER.x + (r % 2 === 0 ? -94 : 94) + rxOff;
            ctx.beginPath();
            ctx.moveTo(rxPos - 18, ry);
            ctx.quadraticCurveTo(rxPos, ry - 4, rxPos + 18, ry);
            ctx.stroke();
          }

          // Smooth river stones along the lake edge
          for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + 0.22;
            const sx = LAKE_CENTER.x + Math.cos(ang) * (LAKE_CENTER.rx + 7);
            const sy = LAKE_CENTER.y + Math.sin(ang) * (LAKE_CENTER.ry + 6);
            if (Math.abs(sx - LAKE_CENTER.x) < 48) continue;
            ctx.fillStyle = i % 2 === 0 ? '#94A3B8' : '#B5ADA1';
            ctx.beginPath();
            ctx.ellipse(sx, sy, 5.5 + (i % 3), 4 + (i % 2), ang * 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
            ctx.beginPath();
            ctx.ellipse(sx - 1.2, sy - 1, 2.2, 1.3, ang * 0.5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Lily pads with water-lily blossoms
          for (const [idx, pad] of [
            { x: 430, y: 332, blossom: '#F9A8D4' },
            { x: 454, y: 394, blossom: '#FFFBEB' },
            { x: 678, y: 338, blossom: '#F9A8D4' },
            { x: 696, y: 386, blossom: null },
          ].entries()) {
            const bob = Math.sin(timeSec * 1.5 + idx) * 1.5;
            ctx.fillStyle = '#15803D';
            ctx.beginPath();
            ctx.arc(pad.x, pad.y + bob + 1.5, 10.5, 0.28, Math.PI * 1.88);
            ctx.lineTo(pad.x, pad.y + bob + 1.5);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#22C55E';
            ctx.beginPath();
            ctx.arc(pad.x, pad.y + bob, 9.8, 0.28, Math.PI * 1.88);
            ctx.lineTo(pad.x, pad.y + bob);
            ctx.closePath();
            ctx.fill();

            if (pad.blossom) {
              ctx.fillStyle = pad.blossom;
              ctx.beginPath();
              ctx.arc(pad.x + 2, pad.y + bob - 2, 3.6, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#FACC15';
              ctx.beginPath();
              ctx.arc(pad.x + 2, pad.y + bob - 2, 1.4, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          // Cattails / reeds around lake corners
          for (const reed of LAKE_REEDS) {
            const sway = Math.sin(timeSec * 1.9 + reed.x * 0.04) * 2.2;
            ctx.strokeStyle = '#15803D';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(reed.x, reed.y + 4);
            ctx.quadraticCurveTo(reed.x + reed.lean * 4, reed.y - 8, reed.x + reed.lean * 6 + sway, reed.y - 18);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(reed.x + 4, reed.y + 4);
            ctx.quadraticCurveTo(reed.x + 6 + reed.lean * 3, reed.y - 5, reed.x + 5 + sway * 0.8, reed.y - 14);
            ctx.stroke();

            ctx.fillStyle = '#78350F';
            ctx.beginPath();
            ctx.ellipse(reed.x + reed.lean * 5.5 + sway, reed.y - 15, 2.2, 4.5, reed.lean * 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // Walkable Wooden Bridge across the Lake with Ramp Pads, Planks & Handrails (Corrimão)
          ctx.save();
          // Bridge stone/timber abutment pads seamlessly connecting north & south paths
          ctx.fillStyle = '#B89B72';
          ctx.beginPath();
          ctx.roundRect(516, 226, 88, 18, 6);
          ctx.roundRect(516, 472, 88, 18, 6);
          ctx.fill();
          ctx.strokeStyle = '#785A3A';
          ctx.lineWidth = 1.6;
          ctx.stroke();

          // Soft shadow on water beneath bridge
          ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
          ctx.beginPath();
          ctx.roundRect(524, 240, 80, 238, 6);
          ctx.fill();

          // Bridge structural base
          ctx.fillStyle = '#925410';
          ctx.strokeStyle = '#5C3108';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(524, 234, 72, 248, 4);
          ctx.fill();
          ctx.stroke();

          // Individual beveled planks with subtle alternating tones & nail heads
          for (let idx = 0, py = 238; py < 478; idx++, py += 12) {
            ctx.fillStyle = idx % 2 === 0 ? '#B46E1E' : '#A15E14';
            ctx.fillRect(527, py, 66, 10);
            ctx.strokeStyle = '#6B3B0C';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(527, py + 10);
            ctx.lineTo(593, py + 10);
            ctx.stroke();
            // Nail dots
            ctx.fillStyle = '#4A280A';
            ctx.fillRect(531, py + 4, 2, 2);
            ctx.fillRect(587, py + 4, 2, 2);
          }

          // Side curbs + balusters + raised wooden handrails (corrimão)
          ctx.fillStyle = '#6E3A0E';
          ctx.fillRect(519, 234, 8, 248);
          ctx.fillRect(593, 234, 8, 248);

          // Baluster shadow & handrail top highlight
          ctx.fillStyle = '#9A5B1F';
          ctx.fillRect(520, 234, 4, 248);
          ctx.fillRect(594, 234, 4, 248);

          // Decorative railing posts & top caps along both sides
          for (let py = 232; py <= 478; py += 41) {
            for (const postX of [517, 592]) {
              ctx.fillStyle = '#5C3108';
              ctx.beginPath();
              ctx.roundRect(postX, py, 11, 10, 3);
              ctx.fill();
              ctx.fillStyle = '#FDE68A';
              ctx.beginPath();
              ctx.roundRect(postX + 2, py + 2, 7, 5, 2);
              ctx.fill();
            }
          }
          ctx.restore();

          // Park Benches (West & East)
          for (const bench of [
            { x: 270, y: 348, id: 'bench_west' as ParkHotspotId },
            { x: 845, y: 346, id: 'bench_east' as ParkHotspotId },
          ]) {
            const isSel = propsRef.current.activeHotspotMenu === bench.id;
            ctx.save();
            ctx.translate(bench.x, bench.y);
            if (isSel) {
              ctx.strokeStyle = '#F59E0B';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(0, 8, 42, 22, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.fillStyle = 'rgba(20, 32, 16, 0.2)';
            ctx.beginPath();
            ctx.ellipse(0, 14, 34, 11, 0, 0, Math.PI * 2);
            ctx.fill();
            // Legs
            ctx.fillStyle = '#334155';
            ctx.fillRect(-26, 2, 5, 13);
            ctx.fillRect(21, 2, 5, 13);
            // Seat & Backrest
            ctx.fillStyle = '#B45309';
            ctx.strokeStyle = '#78350F';
            ctx.lineWidth = 2;
            ctx.fillRect(-30, -14, 60, 11);
            ctx.strokeRect(-30, -14, 60, 11);
            ctx.fillStyle = '#D97706';
            ctx.fillRect(-32, -2, 64, 10);
            ctx.strokeRect(-32, -2, 64, 10);
            ctx.restore();
          }

          // Green Trail Signpost
          ctx.save();
          ctx.translate(560, 136);
          if (propsRef.current.activeHotspotMenu === 'green_trail') {
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(0, 14, 44, 20, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.fillStyle = '#78350F';
          ctx.fillRect(-3, -12, 6, 28);
          ctx.fillStyle = '#FEF3C7';
          ctx.strokeStyle = '#92400E';
          ctx.lineWidth = 2;
          ctx.fillRect(-34, -28, 68, 20);
          ctx.strokeRect(-34, -28, 68, 20);
          ctx.fillStyle = '#2B2520';
          ctx.font = '700 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🌳 TRILHA', 0, -15);
          ctx.restore();

          // Grass Tufts (replacing plain dots)
          for (const tuft of PARK_GRASS_TUFTS) {
            const sway = Math.sin(timeSec * 2.1 + tuft.x * 0.03) * 1.4;
            ctx.save();
            ctx.translate(tuft.x, tuft.y);
            ctx.scale(tuft.scale, tuft.scale);
            ctx.strokeStyle = '#539B3E';
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-4, 0);
            ctx.quadraticCurveTo(-6, -6, -8 + sway, -9);
            ctx.moveTo(0, 1);
            ctx.quadraticCurveTo(0, -7, 1 + sway, -11);
            ctx.moveTo(4, 0);
            ctx.quadraticCurveTo(6, -5, 8 + sway, -8);
            ctx.stroke();
            ctx.restore();
          }

          // River Pebbles (natural stone clusters)
          for (const peb of PARK_PEBBLES) {
            ctx.save();
            ctx.translate(peb.x, peb.y);
            ctx.fillStyle = '#94A3B8';
            ctx.beginPath();
            ctx.ellipse(-4, 1, 4.2, 2.8, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#CBD5E1';
            ctx.beginPath();
            ctx.ellipse(2.5, -1, 3.2, 2.2, 0.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#A8A29E';
            ctx.beginPath();
            ctx.ellipse(1, 3, 2.5, 1.8, 0.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Multi-petal Wildflowers with leaves
          for (const fl of PARK_WILDFLOWERS) {
            const sway = Math.sin(timeSec * 2.2 + fl.x * 0.05) * 1.1;
            ctx.save();
            ctx.translate(fl.x, fl.y);
            // Tiny leaves
            ctx.fillStyle = '#15803D';
            ctx.beginPath();
            ctx.ellipse(-4.5, 4, 4.5, 2.3, -0.45, 0, Math.PI * 2);
            ctx.ellipse(4.5, 4, 4.5, 2.3, 0.45, 0, Math.PI * 2);
            ctx.fill();
            // Petals
            ctx.fillStyle = fl.color;
            const petalCount = fl.variant === 0 ? 5 : 4;
            for (let p = 0; p < petalCount; p++) {
              const ang = (p * Math.PI * 2) / petalCount + fl.variant * 0.4;
              ctx.beginPath();
              ctx.arc(sway + Math.cos(ang) * 3.3, Math.sin(ang) * 3.3, 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath();
            ctx.arc(sway, 0, 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Decorative Park Bushes
          for (const bush of PARK_BUSHES) {
            ctx.save();
            ctx.translate(bush.x, bush.y);
            ctx.scale(bush.scale, bush.scale);
            ctx.fillStyle = 'rgba(20, 35, 16, 0.18)';
            ctx.beginPath();
            ctx.ellipse(0, 7, 19, 7, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#15803D';
            ctx.beginPath();
            ctx.arc(-8, 1, 10, 0, Math.PI * 2);
            ctx.arc(8, 1, 10, 0, Math.PI * 2);
            ctx.arc(0, -4, 12, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#22C55E';
            ctx.beginPath();
            ctx.arc(-4, -5, 6.5, 0, Math.PI * 2);
            ctx.arc(5, -2, 5.5, 0, Math.PI * 2);
            ctx.fill();
            if (bush.bloom) {
              ctx.fillStyle = bush.bloom;
              for (const [bx, by] of [
                [-6, -2],
                [3, -6],
                [7, 1],
              ]) {
                ctx.beginPath();
                ctx.arc(bx, by, 2.1, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();
          }

          // Charming Iron Park Lampposts
          const isLitTime = curTimeOfDay === 'night' || curTimeOfDay === 'dusk';
          for (const lamp of PARK_LANTERNS) {
            ctx.save();
            ctx.translate(lamp.x, lamp.y);
            ctx.fillStyle = 'rgba(20, 35, 16, 0.22)';
            ctx.beginPath();
            ctx.ellipse(0, 4, 8, 3.5, 0, 0, Math.PI * 2);
            ctx.fill();
            // Post
            ctx.fillStyle = '#334155';
            ctx.fillRect(-2.5, -26, 5, 30);
            ctx.fillStyle = '#1E293B';
            ctx.beginPath();
            ctx.roundRect(-5, 0, 10, 5, 2);
            ctx.fill();
            // Lantern head
            ctx.fillStyle = isLitTime ? '#FEF08A' : '#E0F2FE';
            ctx.strokeStyle = '#1E293B';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(-5.5, -35, 11, 10, 3);
            ctx.fill();
            ctx.stroke();
            // Roof cap
            ctx.fillStyle = '#1E293B';
            ctx.beginPath();
            ctx.moveTo(-7.5, -35);
            ctx.lineTo(0, -41);
            ctx.lineTo(7.5, -35);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Park Trees
          for (const tree of PARK_TREES) {
            ctx.save();
            ctx.translate(tree.x, tree.y);
            ctx.scale(tree.scale, tree.scale);
            ctx.fillStyle = 'rgba(20, 35, 16, 0.22)';
            ctx.beginPath();
            ctx.ellipse(0, 22, 24, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#78350F';
            ctx.fillRect(-6, 0, 12, 22);
            const sway = Math.sin(timeSec * 1.8 + tree.x * 0.02) * 1.4;
            ctx.fillStyle = tree.variant === 0 ? '#15803D' : tree.variant === 1 ? '#16A34A' : '#166534';
            ctx.beginPath();
            ctx.arc(-14 + sway, -6, 20, 0, Math.PI * 2);
            ctx.arc(14 + sway, -6, 20, 0, Math.PI * 2);
            ctx.arc(sway, -20, 24, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#4ADE80';
            ctx.globalAlpha = 0.28;
            ctx.beginPath();
            ctx.arc(-5 + sway, -24, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Ice Cream Cart (Carrinho de Sorvetes) + Vendor when on schedule (09:00-18:00, non-day-off)
          {
            const cartX = 392;
            const cartY = 492;
            const isCartSelected = propsRef.current.activeHotspotMenu === 'ice_cream_cart';
            const vendor = propsRef.current.vendorResident;
            const onDuty = propsRef.current.vendorOnCart;

            // Vendor stands behind/beside cart when on duty
            if (vendor && onDuty) {
              drawPetResident({
                ctx,
                x: cartX + 2,
                y: cartY - 18,
                appearance: vendor.appearance,
                isVendorOnDuty: true,
                timeSec,
                scale: 0.98,
                isHighlighted: propsRef.current.selectedResidentId === vendor.id,
                highlightColor: '#EC4899',
                lookX: 0,
                lookY: 0.35,
              });
            }

            ctx.save();
            ctx.translate(cartX, cartY);

            if (isCartSelected) {
              ctx.strokeStyle = '#EC4899';
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.ellipse(0, 12, 48, 22, 0, 0, Math.PI * 2);
              ctx.stroke();
            }

            // Ground shadow
            ctx.fillStyle = 'rgba(20, 35, 16, 0.22)';
            ctx.beginPath();
            ctx.ellipse(0, 18, 36, 12, 0, 0, Math.PI * 2);
            ctx.fill();

            // Cart wheels
            ctx.fillStyle = '#1E293B';
            ctx.beginPath();
            ctx.arc(-20, 14, 7, 0, Math.PI * 2);
            ctx.arc(20, 14, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#E2E8F0';
            ctx.beginPath();
            ctx.arc(-20, 14, 2.5, 0, Math.PI * 2);
            ctx.arc(20, 14, 2.5, 0, Math.PI * 2);
            ctx.fill();

            // Cart freezer body
            ctx.fillStyle = '#FFFDF9';
            ctx.strokeStyle = '#BE185D';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-30, -10, 60, 24, 5);
            ctx.fill();
            ctx.stroke();

            // Pastel pink stripe band
            ctx.fillStyle = '#FBCFE8';
            ctx.fillRect(-29, 0, 58, 7);

            // Push handle
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(30, -4);
            ctx.lineTo(38, -8);
            ctx.stroke();

            // Umbrella / Striped Awning Poles
            ctx.strokeStyle = '#9D174D';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-25, -10);
            ctx.lineTo(-25, -38);
            ctx.moveTo(25, -10);
            ctx.lineTo(25, -38);
            ctx.stroke();

            // Striped Awning Roof
            const stripeCount = 6;
            const awningW = 68;
            const stripeW = awningW / stripeCount;
            for (let s = 0; s < stripeCount; s++) {
              ctx.fillStyle = s % 2 === 0 ? '#EC4899' : '#FFFDF9';
              ctx.fillRect(-awningW / 2 + s * stripeW, -46, stripeW, 12);
            }
            ctx.strokeStyle = '#9D174D';
            ctx.lineWidth = 1.8;
            ctx.strokeRect(-awningW / 2, -46, awningW, 12);

            // Open/Closed status plaque
            ctx.fillStyle = onDuty ? '#059669' : '#475569';
            ctx.beginPath();
            ctx.roundRect(-24, -27, 48, 13, 4);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '800 8px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(onDuty ? '🍦 ABERTO' : 'FECHADO', 0, -20.5);

            ctx.restore();
          }

          // Strolling Park Residents (names revealed only on click/interaction)
          for (const stroller of propsRef.current.strollingResidents) {
            const st = strollStateRef.current[stroller.id];
            if (!st) continue;
            drawPetResident({
              ctx,
              x: st.x,
              y: st.y,
              appearance: stroller.appearance,
              isVendorOnDuty: false,
              timeSec,
              walkCycle: st.walkCycle,
              isMoving: st.isMoving,
              scale: 1,
              isHighlighted: propsRef.current.selectedResidentId === stroller.id,
              highlightColor: stroller.isTouristVisitor ? '#7C3AED' : '#059669',
              lookX: st.lookX,
              lookY: st.lookY,
            });
            if (stroller.isTouristVisitor) {
              ctx.save();
              ctx.fillStyle = 'rgba(109, 40, 217, 0.9)';
              ctx.beginPath();
              ctx.roundRect(st.x - 32, st.y - 54, 64, 16, 7);
              ctx.fill();
              ctx.fillStyle = '#FFFFFF';
              ctx.font = '800 9px "Quicksand", "Nunito", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(stroller.hasMet ? `🧳 ${stroller.name.split(' ')[0]}` : '🧳 Turista', st.x, st.y - 46);
              ctx.restore();
            }
          }

          // Active Outing / Date Companion beside Pet
          const outingComp = propsRef.current.activeOutingResident;
          const outingState = propsRef.current.activeOuting;
          if (outingComp && outingState) {
            const comp = companionPosRef.current;
            const isDate = outingState.mode === 'date';
            drawPetResident({
              ctx,
              x: comp.x,
              y: comp.y,
              appearance: outingComp.appearance,
              isVendorOnDuty: false,
              timeSec,
              walkCycle: comp.walkCycle,
              isMoving: comp.isMoving,
              scale: 1,
              isHighlighted: true,
              highlightColor: isDate ? '#EC4899' : '#059669',
              lookX: comp.lookX,
              lookY: comp.lookY,
            });
          }

          // Pet Character (if not working away)
          if (!isWorking) {
            const blink = timeSec % 4.2 > 4.05;
            drawPetCharacter({
              ctx,
              x: pet.x,
              y: pet.y,
              appearance: propsRef.current.appearance,
              timeSec,
              scale: 1.04,
              walkCycle: pet.walkCycle,
              isMoving,
              isHappyEyes: propsRef.current.moodEmotion === 'feliz',
              moodEmotion: propsRef.current.moodEmotion,
              isBlinking: blink,
              lookX: pet.lookX,
              lookY: pet.lookY,
            });

            // Optional floating speech bubble
            const bubble = propsRef.current.bubbleText;
            if (bubble) {
              ctx.save();
              ctx.font = '700 13px sans-serif';
              const maxW = 210;
              const words = bubble.split(/\s+/);
              const lines: string[] = [];
              let cur = '';
              for (const w of words) {
                const candidate = cur ? `${cur} ${w}` : w;
                if (ctx.measureText(candidate).width <= maxW - 22) {
                  cur = candidate;
                } else {
                  if (cur) lines.push(cur);
                  cur = w;
                }
              }
              if (cur) lines.push(cur);
              const boxW = Math.min(
                maxW,
                Math.max(100, ...lines.map((l) => ctx.measureText(l).width + 26))
              );
              const boxH = lines.length * 17 + 16;
              const bx = pet.x - boxW / 2;
              const by = pet.y - 54 - boxH;
              ctx.fillStyle = '#FFFDF9';
              ctx.strokeStyle = '#D6C3A5';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(bx, by, boxW, boxH, 12);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#2B2520';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'top';
              lines.forEach((line, idx) => {
                ctx.fillText(line, pet.x, by + 8 + idx * 17);
              });
              ctx.restore();
            }
          }

          // Ambient Butterflies near flowers (daytime & not raining)
          if (curTimeOfDay === 'day' && curWeather !== 'rainy') {
            for (let b = 0; b < 3; b++) {
              const bx = 340 + b * 220 + Math.cos(timeSec * (1.2 + b * 0.3)) * 55;
              const by = 220 + (b % 2) * 260 + Math.sin(timeSec * (2.1 + b * 0.4)) * 22;
              const wing = 2.5 + Math.abs(Math.sin(timeSec * 12 + b)) * 3;
              ctx.fillStyle = b === 0 ? '#FBBF24' : b === 1 ? '#F472B6' : '#A78BFA';
              ctx.beginPath();
              ctx.ellipse(bx - 2, by, wing, 2.5, -0.3, 0, Math.PI * 2);
              ctx.ellipse(bx + 2, by, wing, 2.5, 0.3, 0, Math.PI * 2);
              ctx.fill();
            }
          }

          drawParkAtmosphereOverlay({
            ctx,
            width: PARK_W,
            height: PARK_H,
            timeSec,
            timeOfDay: curTimeOfDay,
            weather: curWeather,
            lanterns: PARK_LANTERNS,
            cartLight: {
              x: 392,
              y: 492,
              active: Boolean(propsRef.current.vendorOnCart),
            },
            lakeCenter: LAKE_CENTER,
            nowDate,
          });

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isWorking]);

  const clientToWorld = (clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 560, y: 360 };
    const rect = canvas.getBoundingClientRect();
    const cam = camRef.current;
    return {
      x: (clientX - rect.left - rect.width / 2) / cam.zoom + cam.x,
      y: (clientY - rect.top - rect.height / 2) / cam.zoom + cam.y,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    camRef.current.dragging = true;
    camRef.current.dragMoved = false;
    camRef.current.startClientX = e.clientX;
    camRef.current.startClientY = e.clientY;
    camRef.current.startCamX = camRef.current.x;
    camRef.current.startCamY = camRef.current.y;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!camRef.current.dragging) return;
    const dx = e.clientX - camRef.current.startClientX;
    const dy = e.clientY - camRef.current.startClientY;
    if (Math.hypot(dx, dy) > 6) {
      camRef.current.dragMoved = true;
      camRef.current.followPet = false;
      camRef.current.x = Math.max(180, Math.min(PARK_W - 180, camRef.current.startCamX - dx / camRef.current.zoom));
      camRef.current.y = Math.max(150, Math.min(PARK_H - 150, camRef.current.startCamY - dy / camRef.current.zoom));
    }
  };

  const openResidentModal = useCallback(
    (residentId: string, initialShowMenu = false) => {
      setModalState({
        open: true,
        mode: 'resident',
        residentId,
        initialShowMenu,
      });
    },
    []
  );

  const openCartOrVendor = useCallback(
    (preferMenu = false) => {
      if (!vendorResident) return;
      if (vendorOnCart) {
        setModalState({
          open: true,
          mode: 'resident',
          residentId: vendorResident.id,
          initialShowMenu: preferMenu,
        });
      } else {
        setModalState({
          open: true,
          mode: 'cart_closed',
          residentId: vendorResident.id,
          initialShowMenu: false,
        });
      }
    },
    [vendorResident, vendorOnCart]
  );

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDrag = camRef.current.dragMoved;
    camRef.current.dragging = false;
    if (wasDrag) return;

    const world = clientToWorld(e.clientX, e.clientY);

    // 0. Check click on active outing companion first
    if (activeOutingResident) {
      const comp = companionPosRef.current;
      if (Math.hypot(world.x - comp.x, world.y - comp.y) <= 34) {
        setActiveHotspotMenu(null);
        openResidentModal(activeOutingResident.id, false);
        return;
      }
    }

    // 1. Check click on strolling residents first
    for (const stroller of strollingResidents) {
      const st = strollStateRef.current[stroller.id];
      if (st && Math.hypot(world.x - st.x, world.y - st.y) <= 32) {
        setActiveHotspotMenu(null);
        walkPetTo(st.x, st.y + 26, false);
        openResidentModal(stroller.id, false);
        return;
      }
    }

    // 2. Check click on vendor or Ice Cream Cart
    if (Math.hypot(world.x - 392, world.y - 486) <= 62) {
      setActiveHotspotMenu(null);
      walkPetTo(392, 536, false);
      openCartOrVendor(false);
      return;
    }

    // 2B. Check click on South City Exit Path Marker
    if (Math.abs(world.x - 560) <= 78 && world.y >= 624 && world.y <= 712) {
      setActiveHotspotMenu(null);
      walkPetTo(560, 668, false);
      guardNav(onOpenCityMap)();
      return;
    }

    // 3. Check other park hotspots (open contextual menu ONLY on direct click)
    const hitHotspot = PARK_HOTSPOTS.find(
      (h) => Math.hypot(world.x - h.x, world.y - h.y) <= h.radius
    );
    if (hitHotspot) {
      setActiveHotspotMenu(hitHotspot.id);
      walkPetTo(hitHotspot.walkX, hitHotspot.walkY, hitHotspot.id.startsWith('bench'));
      return;
    }

    setActiveHotspotMenu(null);
    walkPetTo(world.x, world.y, false);
  };

  const handleZoomIn = useCallback(() => {
    const next = Number(
      Math.min(MAX_PARK_ZOOM, camRef.current.targetUserZoom + PARK_ZOOM_STEP).toFixed(2)
    );
    camRef.current.targetUserZoom = next;
    setParkZoom(next);
  }, []);

  const handleZoomOut = useCallback(() => {
    const next = Number(
      Math.max(MIN_PARK_ZOOM, camRef.current.targetUserZoom - PARK_ZOOM_STEP).toFixed(2)
    );
    camRef.current.targetUserZoom = next;
    setParkZoom(next);
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.09 : 0.09;
    const next = Number(
      Math.max(MIN_PARK_ZOOM, Math.min(MAX_PARK_ZOOM, camRef.current.targetUserZoom + delta)).toFixed(2)
    );
    camRef.current.targetUserZoom = next;
    setParkZoom(next);
  };

  const handleTriggerBenchRest = () => {
    const spot = PARK_HOTSPOTS.find((h) => h.id === activeHotspotMenu) ?? PARK_HOTSPOTS[0];
    walkPetTo(spot.walkX, spot.walkY, true);
    const res = onBenchRest();
    showNotice(res.notice, res.color);
    setActiveHotspotMenu(null);
  };

  const handleTriggerContemplate = () => {
    walkPetTo(560, 355, false);
    const res = onContemplateLake();
    showNotice(res.notice, res.color);
    setActiveHotspotMenu(null);
  };

  const handleTriggerTrail = () => {
    walkPetTo(560, 162, false);
    const res = onPlayGreenTrail();
    showNotice(res.notice, res.color);
    setActiveHotspotMenu(null);
  };

  const activeSpot = activeHotspotMenu
    ? PARK_HOTSPOTS.find((h) => h.id === activeHotspotMenu) ?? null
    : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#7BC462] select-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          camRef.current.dragging = false;
        }}
        onWheel={handleWheel}
        className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
      />

      {/* Top Park Navigation Bar — clean title left, compact zoom controls right */}
      <div className="pointer-events-none fixed top-0 inset-x-0 z-20 pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] pt-[max(0.55rem,env(safe-area-inset-top))] sm:px-3 flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 min-w-0">
          <div className="inline-flex items-center gap-1.5 bg-[#FAF7F2]/95 backdrop-blur-md border border-[#DFD5C5] rounded-2xl px-2.5 sm:px-3 py-1.5 shadow-md whitespace-nowrap">
            <Trees className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="font-display font-bold text-xs sm:text-sm text-[#2B2520]">
              Parque Municipal
            </span>
          </div>
          {(() => {
            const parkWeatherInfo =
              weather === 'rainy'
                ? { emoji: '🌧️', label: 'Chuva' }
                : weather === 'cloudy'
                  ? { emoji: '☁️', label: 'Nublado' }
                  : resolvedTimeOfDay === 'night'
                    ? { emoji: '✨', label: 'Céu Limpo' }
                    : resolvedTimeOfDay === 'dusk'
                      ? { emoji: '🌤️', label: 'Sol' }
                      : { emoji: '☀️', label: 'Sol' };
            return (
              <div
                title={`Clima no parque: ${parkWeatherInfo.label}`}
                className="inline-flex items-center gap-1 bg-[#FAF7F2]/95 backdrop-blur-md border border-[#DFD5C5] rounded-2xl px-2.5 py-1.5 shadow-md text-[11px] sm:text-xs font-semibold text-[#2B2520] whitespace-nowrap"
              >
                <span aria-hidden="true">{parkWeatherInfo.emoji}</span>
                <span>{parkWeatherInfo.label}</span>
              </div>
            );
          })()}
          {isWorking && (
            <div className="inline-flex items-center gap-1.5 bg-amber-50/95 backdrop-blur-md border border-amber-300 rounded-2xl px-2.5 py-1.5 shadow-md text-[11px] font-bold text-amber-950 whitespace-nowrap">
              <Briefcase className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                {activeWorkLabel || 'Turno ativo'}
                {workEndTime
                  ? ` · ${formatShiftRemaining(Math.max(0, workEndTime - shiftTick))}`
                  : ''}
              </span>
            </div>
          )}
        </div>

        <div className="pointer-events-auto shrink-0 flex items-center gap-1.5">
          <button
            type="button"
            onClick={guardNav(onOpenCityMap)}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-2xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold shadow-md hover:bg-[#3D352E] cursor-pointer whitespace-nowrap"
          >
            <span>🏙️ Cidade</span>
          </button>
          <div className="inline-flex items-center gap-1 bg-[#FAF7F2]/95 backdrop-blur-md border border-[#DFD5C5] rounded-2xl p-1 shadow-md">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={parkZoom <= MIN_PARK_ZOOM + 0.01}
              aria-label="Diminuir zoom"
              title="Diminuir zoom (-)"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-colors text-[#5A4E43] hover:bg-[#EDE4D5] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={parkZoom >= MAX_PARK_ZOOM - 0.01}
              aria-label="Aumentar zoom"
              title="Aumentar zoom (+)"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center transition-colors text-[#5A4E43] hover:bg-[#EDE4D5] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      {/* Active Outing / Date Bar */}
      {activeOuting && activeOutingResident && (
        <div className="pointer-events-none fixed top-[max(3.6rem,calc(env(safe-area-inset-top)+3rem))] inset-x-0 z-20 flex justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          <div className="pointer-events-auto max-w-2xl w-full max-h-[38dvh] overflow-y-auto bg-[#FAF7F2]/96 backdrop-blur-md border-2 border-pink-300 rounded-2xl px-3.5 py-2.5 shadow-xl flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CalendarHeart
                className={`w-4 h-4 shrink-0 ${
                  activeOuting.mode === 'date' ? 'text-pink-600' : 'text-emerald-700'
                }`}
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#2B2520] truncate">
                  {activeOuting.mode === 'date'
                    ? `💘 Encontro Romântico com ${activeOutingResident.name}`
                    : `🎉 Rolê no Parque com ${activeOutingResident.name}`}
                </div>
                <div className="text-[10.5px] text-[#6C6054]">
                  Atividades feitas: {activeOuting.activitiesDone.length}/3 · Toque para curtir juntos!
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                disabled={isWorking}
                onClick={guardNav(() => {
                  walkPetTo(392, 536, false);
                  const res = onOutingActivity('ice_cream');
                  showNotice(res.message, res.ok ? '#DB2777' : '#B45309');
                })}
                className="px-2.5 py-1.5 rounded-xl bg-pink-600 text-white text-[11px] font-bold hover:bg-pink-700 disabled:opacity-50 cursor-pointer"
              >
                🍦 Tomar Sorvete Juntos
              </button>
              <button
                type="button"
                disabled={isWorking}
                onClick={guardNav(() => {
                  setActiveHotspotMenu(null);
                  walkPetTo(560, 162, false);
                  const res = onOutingActivity('trail_bridge');
                  showNotice(res.message, res.ok ? '#047857' : '#B45309');
                })}
                className="px-2.5 py-1.5 rounded-xl bg-emerald-700 text-white text-[11px] font-bold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
              >
                🌳 Trilha / Ponte
              </button>
              <button
                type="button"
                disabled={isWorking}
                onClick={guardNav(() => {
                  setActiveHotspotMenu(null);
                  walkPetTo(270, 386, true);
                  const res = onOutingActivity('benches');
                  showNotice(res.message, res.ok ? '#B45309' : '#B45309');
                })}
                className="px-2.5 py-1.5 rounded-xl bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
              >
                🪑 Bancos
              </button>
              <button
                type="button"
                onClick={guardNav(() => {
                  const res = onFinishOuting();
                  showNotice(res.message, '#047857');
                })}
                className="px-2.5 py-1.5 rounded-xl bg-[#2B2520] text-[#FAF7F2] text-[11px] font-bold hover:bg-[#3E352D] cursor-pointer"
              >
                👋 Encerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Park Floating Notice Toast */}
      {parkNotice && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-25 flex justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] ${
            activeOuting ? 'top-[calc(8.5rem+env(safe-area-inset-top))] sm:top-[calc(7.5rem+env(safe-area-inset-top))]' : 'top-[calc(3.75rem+env(safe-area-inset-top))]'
          }`}
        >
          <div
            className="max-w-md px-4 py-2 rounded-2xl bg-[#FAF7F2]/96 border border-[#DFD5C5] shadow-lg text-xs font-bold text-center"
            style={{ color: parkNotice.color }}
          >
            {parkNotice.text}
          </div>
        </div>
      )}

      {/* Contextual Hotspot Menu — shown ONLY when player directly clicks an interactive park element */}
      {activeSpot && (
        <div className="pointer-events-none fixed bottom-[calc(114px+env(safe-area-inset-bottom))] lg:bottom-[calc(76px+env(safe-area-inset-bottom))] inset-x-0 z-10 flex justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          <div className="pointer-events-auto max-w-full max-h-[38dvh] overflow-y-auto bg-[#FAF7F2]/96 backdrop-blur-md border border-[#DFD5C5] rounded-2xl px-3.5 py-2.5 shadow-xl flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-bold text-[#2B2520]">
              {activeSpot.emoji} {activeSpot.label}
            </span>

            {(activeHotspotMenu === 'bench_west' || activeHotspotMenu === 'bench_east') && (
              <button
                type="button"
                disabled={isWorking}
                onClick={guardHotspot(handleTriggerBenchRest)}
                className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
              >
                🪑 Sentar e Descansar (+10⚡ · +15🎉)
              </button>
            )}

            {activeHotspotMenu === 'bridge_lake' && (
              <>
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={guardHotspot(handleTriggerContemplate)}
                  className="px-3 py-1.5 rounded-xl bg-sky-700 text-white text-xs font-bold hover:bg-sky-800 disabled:opacity-50 cursor-pointer"
                >
                  👀 Contemplar Paisagem (+15🎨 · +10🎉)
                </button>
                <button
                  type="button"
                  disabled={isWorking || energy < 20}
                  onClick={guardHotspot(() => {
                    walkPetTo(560, 355, false);
                    setActiveHotspotMenu(null);
                    onOpenFishingFromPark();
                  })}
                  className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                >
                  {hasFishingKit ? '🎣 Pescar no Lago' : '🔒 Pescar (Requer Kit)'}
                </button>
              </>
            )}

            {activeHotspotMenu === 'green_trail' && (
              <button
                type="button"
                disabled={isWorking}
                onClick={guardHotspot(handleTriggerTrail)}
                className="px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
              >
                🌳 Passear e Brincar (+16🎉 · +10❤️)
              </button>
            )}

            <button
              type="button"
              onClick={guardHotspot(() => setActiveHotspotMenu(null))}
              aria-label="Fechar ações do local"
              className="p-1.5 rounded-xl text-[#6C6054] hover:bg-[#E5DDD0] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <ParkResidentModal
        isOpen={modalState.open}
        mode={modalState.mode}
        presentation="compact"
        resident={residents.find((r) => r.id === modalState.residentId) ?? null}
        status={
          modalState.residentId
            ? residentStatuses.get(modalState.residentId) ?? null
            : null
        }
        initialShowMenu={modalState.initialShowMenu}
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
        allResidents={residents}
        households={households}
        isOnOutingWithThisResident={
          Boolean(activeOuting && modalState.residentId === activeOuting.residentId)
        }
        onClose={() =>
          setModalState((prev) => ({ ...prev, open: false }))
        }
        onOpenFullInSocial={(residentId) => {
          setModalState((prev) => ({ ...prev, open: false }));
          onOpenResidentInSocial?.(residentId);
        }}
        onGreet={onGreetResident}
        onSocialAction={onSocialAction}
        onInviteOuting={(residentId, inviteMode) => {
          const res = onInviteOuting(residentId, inviteMode);
          if (res.ok) {
            setModalState((prev) => ({ ...prev, open: false }));
            showNotice(
              res.message,
              inviteMode === 'date' ? '#DB2777' : '#047857'
            );
          }
          return res;
        }}
        onBuyIceCream={onBuyIceCream}
        onStartIceCreamQuickGig={onStartIceCreamQuickGig}
        onSelectIceCreamWorkGig={onSelectIceCreamWorkGig}
        onAbandonWorkEarly={onAbandonWorkEarly}
        onInviteCohabitation={onInviteCohabitation}
      />
    </div>
  );
};
