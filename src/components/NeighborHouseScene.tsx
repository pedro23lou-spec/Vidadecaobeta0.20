import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  DoorOpen,
  Home,
  MapPin,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CityHouse } from '../world/cityData';
import type {
  CityHouseholdInfo,
  CityResident,
  CityResidentSocialActionId,
  CityResidentSocialTone,
  HouseTier,
  IceCreamMenuItem,
  ParkOutingMode,
  PetAppearance,
  ResidentLocationStatus,
  WorkGig,
} from '../types/game';
import {
  getHouseholdBondLabel,
  getResidentParkStatus,
  HOUSEHOLD_BOND_META,
} from '../services/cityResidents';
import {
  drawPetCharacter,
  drawPetResident,
  type PetMoodEmotion,
} from '../world/canvasRenderer';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';
import { ParkResidentModal } from './ParkResidentModal';
import { formatShiftRemaining } from './WorkGateModal';

interface NeighborHouseSceneProps {
  house: CityHouse;
  petName: string;
  appearance: PetAppearance;
  moodEmotion: PetMoodEmotion;
  energy: number;
  coins: number;
  hasMarketDiscountBoost?: boolean;
  careerXp?: number;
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
  activeOutingResidentId?: string | null;
  onSyncResidentWindows?: () => void;
  onGreetResident: (residentId: string) => {
    ok: boolean;
    speechLine: string;
    firstContact: boolean;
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
  onInviteCohabitation?: (residentId: string) => {
    ok: boolean;
    message: string;
    speechLine?: string;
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
  onBackToCityMap: () => void;
  onBackHome: () => void;
  onOpenResidentInSocial?: (residentId: string) => void;
}

interface RoomBox {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorA: string;
  floorB: string;
  plank: boolean;
}

interface InteriorLayout {
  width: number;
  height: number;
  houseRect: { x: number; y: number; w: number; h: number };
  entryPoint: { x: number; y: number };
  doorMatRect: { x: number; y: number; w: number; h: number };
  rooms: RoomBox[];
  partitionWalls: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  beds: Array<{ x: number; y: number; color: string; label?: string }>;
  sofas: Array<{ x: number; y: number; w: number; h: number; color: string }>;
  tables: Array<{ x: number; y: number; rx: number; ry: number }>;
  rugs: Array<{ x: number; y: number; w: number; h: number; color: string; border: string }>;
  kitchenAt: { x: number; y: number };
  bathAt: { x: number; y: number };
  tvAt: { x: number; y: number };
  bookshelfAt?: { x: number; y: number };
  waypoints: Array<{ x: number; y: number }>;
}

function buildInteriorLayout(house: CityHouse): InteriorLayout {
  if (house.sizeVariant === 'terrea') {
    const houseRect = { x: 110, y: 80, w: 600, h: 400 };
    return {
      width: 820,
      height: 560,
      houseRect,
      entryPoint: { x: 410, y: 430 },
      doorMatRect: { x: 374, y: 454, w: 72, h: 24 },
      rooms: [
        {
          id: 'living',
          label: 'Sala & Quarto',
          x: 110,
          y: 80,
          w: 390,
          h: 400,
          floorA: '#E9D3B0',
          floorB: '#DFC59D',
          plank: true,
        },
        {
          id: 'kitchen',
          label: 'Cozinha',
          x: 500,
          y: 80,
          w: 210,
          h: 215,
          floorA: '#F5EFE6',
          floorB: '#E7DDD0',
          plank: false,
        },
        {
          id: 'bath',
          label: 'Banheiro',
          x: 500,
          y: 295,
          w: 210,
          h: 185,
          floorA: '#E0F2FE',
          floorB: '#BAE6FD',
          plank: false,
        },
      ],
      partitionWalls: [
        { x1: 500, y1: 80, x2: 500, y2: 195 },
        { x1: 500, y1: 265, x2: 500, y2: 345 },
        { x1: 500, y1: 410, x2: 500, y2: 480 },
        { x1: 500, y1: 295, x2: 710, y2: 295 },
      ],
      rugs: [
        { x: 240, y: 245, w: 170, h: 115, color: '#FDE68A', border: '#D97706' },
        { x: 185, y: 145, w: 105, h: 66, color: '#FECDD3', border: '#E11D48' },
      ],
      beds: [{ x: 185, y: 138, color: house.roofColor }],
      sofas: [{ x: 335, y: 225, w: 86, h: 42, color: '#8B5CF6' }],
      tables: [{ x: 335, y: 295, rx: 34, ry: 20 }],
      tvAt: { x: 175, y: 345 },
      kitchenAt: { x: 605, y: 122 },
      bathAt: { x: 605, y: 365 },
      waypoints: [
        { x: 265, y: 270 },
        { x: 405, y: 330 },
        { x: 425, y: 215 },
        { x: 585, y: 220 },
      ],
    };
  }

  if (house.sizeVariant === 'sobrado') {
    const houseRect = { x: 90, y: 70, w: 780, h: 480 };
    return {
      width: 960,
      height: 620,
      houseRect,
      entryPoint: { x: 450, y: 495 },
      doorMatRect: { x: 410, y: 522, w: 80, h: 26 },
      rooms: [
        {
          id: 'bedroom1',
          label: 'Quarto 1',
          x: 90,
          y: 70,
          w: 250,
          h: 225,
          floorA: '#E9D3B0',
          floorB: '#DFC59D',
          plank: true,
        },
        {
          id: 'bedroom2',
          label: 'Quarto 2',
          x: 340,
          y: 70,
          w: 265,
          h: 225,
          floorA: '#E5CFA9',
          floorB: '#DAC096',
          plank: true,
        },
        {
          id: 'kitchen',
          label: 'Cozinha',
          x: 605,
          y: 70,
          w: 265,
          h: 245,
          floorA: '#F5EFE6',
          floorB: '#E7DDD0',
          plank: false,
        },
        {
          id: 'living',
          label: 'Sala de Estar',
          x: 90,
          y: 295,
          w: 515,
          h: 255,
          floorA: '#EAD6B5',
          floorB: '#E0C79E',
          plank: true,
        },
        {
          id: 'bath',
          label: 'Banheiro',
          x: 605,
          y: 315,
          w: 265,
          h: 235,
          floorA: '#E0F2FE',
          floorB: '#BAE6FD',
          plank: false,
        },
      ],
      partitionWalls: [
        { x1: 340, y1: 70, x2: 340, y2: 295 },
        { x1: 605, y1: 70, x2: 605, y2: 190 },
        { x1: 605, y1: 260, x2: 605, y2: 365 },
        { x1: 605, y1: 435, x2: 605, y2: 550 },
        { x1: 90, y1: 295, x2: 170, y2: 295 },
        { x1: 245, y1: 295, x2: 430, y2: 295 },
        { x1: 505, y1: 295, x2: 605, y2: 295 },
        { x1: 605, y1: 315, x2: 870, y2: 315 },
      ],
      rugs: [
        { x: 260, y: 375, w: 200, h: 120, color: '#BFDBFE', border: '#2563EB' },
        { x: 155, y: 155, w: 112, h: 72, color: '#FDE68A', border: '#D97706' },
        { x: 410, y: 155, w: 112, h: 72, color: '#A7F3D0', border: '#059669' },
      ],
      beds: [
        { x: 172, y: 132, color: house.roofColor },
        { x: 435, y: 132, color: '#0F766E' },
      ],
      sofas: [{ x: 260, y: 390, w: 118, h: 44, color: '#B45309' }],
      tables: [{ x: 475, y: 420, rx: 42, ry: 24 }],
      tvAt: { x: 160, y: 455 },
      bookshelfAt: { x: 540, y: 342 },
      kitchenAt: { x: 740, y: 115 },
      bathAt: { x: 740, y: 410 },
      waypoints: [
        { x: 240, y: 350 },
        { x: 440, y: 410 },
        { x: 215, y: 230 },
        { x: 470, y: 230 },
        { x: 710, y: 230 },
      ],
    };
  }

  // 'mansao' (3 pets)
  const houseRect = { x: 80, y: 65, w: 940, h: 550 };
  return {
    width: 1100,
    height: 680,
    houseRect,
    entryPoint: { x: 550, y: 558 },
    doorMatRect: { x: 506, y: 586, w: 88, h: 28 },
    rooms: [
      {
        id: 'bedroom1',
        label: 'Quarto 1',
        x: 80,
        y: 65,
        w: 255,
        h: 240,
        floorA: '#E9D3B0',
        floorB: '#DFC59D',
        plank: true,
      },
      {
        id: 'bedroom2',
        label: 'Quarto 2',
        x: 335,
        y: 65,
        w: 260,
        h: 240,
        floorA: '#E6CFA8',
        floorB: '#DBC196',
        plank: true,
      },
      {
        id: 'bedroom3',
        label: 'Quarto 3',
        x: 595,
        y: 65,
        w: 245,
        h: 240,
        floorA: '#E9D3B0',
        floorB: '#DFC59D',
        plank: true,
      },
      {
        id: 'kitchen',
        label: 'Cozinha',
        x: 840,
        y: 65,
        w: 180,
        h: 280,
        floorA: '#F5EFE6',
        floorB: '#E7DDD0',
        plank: false,
      },
      {
        id: 'living',
        label: 'Salão Principal',
        x: 80,
        y: 305,
        w: 760,
        h: 310,
        floorA: '#ECD9B8',
        floorB: '#E2CA9F',
        plank: true,
      },
      {
        id: 'bath',
        label: 'Banheiro',
        x: 840,
        y: 345,
        w: 180,
        h: 270,
        floorA: '#E0F2FE',
        floorB: '#BAE6FD',
        plank: false,
      },
    ],
    partitionWalls: [
      { x1: 335, y1: 65, x2: 335, y2: 305 },
      { x1: 595, y1: 65, x2: 595, y2: 305 },
      { x1: 840, y1: 65, x2: 840, y2: 205 },
      { x1: 840, y1: 275, x2: 840, y2: 410 },
      { x1: 840, y1: 480, x2: 840, y2: 615 },
      { x1: 80, y1: 305, x2: 165, y2: 305 },
      { x1: 245, y1: 305, x2: 425, y2: 305 },
      { x1: 505, y1: 305, x2: 675, y2: 305 },
      { x1: 755, y1: 305, x2: 840, y2: 305 },
      { x1: 840, y1: 345, x2: 1020, y2: 345 },
    ],
    rugs: [
      { x: 300, y: 400, w: 230, h: 145, color: '#FDE68A', border: '#D97706' },
      { x: 145, y: 155, w: 120, h: 75, color: '#FECDD3', border: '#E11D48' },
      { x: 400, y: 155, w: 120, h: 75, color: '#BFDBFE', border: '#2563EB' },
      { x: 655, y: 155, w: 120, h: 75, color: '#DDD6FE', border: '#7C3AED' },
    ],
    beds: [
      { x: 170, y: 130, color: house.roofColor },
      { x: 430, y: 130, color: '#0369A1' },
      { x: 685, y: 130, color: '#7C3AED' },
    ],
    sofas: [
      { x: 305, y: 415, w: 132, h: 46, color: '#9333EA' },
      { x: 615, y: 420, w: 108, h: 44, color: '#0F766E' },
    ],
    tables: [{ x: 470, y: 468, rx: 46, ry: 26 }],
    tvAt: { x: 165, y: 495 },
    bookshelfAt: { x: 750, y: 350 },
    kitchenAt: { x: 930, y: 112 },
    bathAt: { x: 930, y: 455 },
    waypoints: [
      { x: 255, y: 425 },
      { x: 540, y: 465 },
      { x: 710, y: 490 },
      { x: 210, y: 235 },
      { x: 465, y: 235 },
      { x: 720, y: 235 },
      { x: 910, y: 240 },
    ],
  };
}

export const NeighborHouseScene: React.FC<NeighborHouseSceneProps> = ({
  house,
  petName,
  appearance,
  moodEmotion,
  energy,
  coins,
  hasMarketDiscountBoost = false,
  careerXp = 0,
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
  activeOutingResidentId,
  onSyncResidentWindows,
  onGreetResident,
  onSocialAction,
  onInviteOuting,
  onInviteCohabitation,
  onBuyIceCream,
  onStartIceCreamQuickGig,
  onSelectIceCreamWorkGig,
  onAbandonWorkEarly,
  onBackToCityMap,
  onBackHome,
  onOpenResidentInSocial,
}) => {
  const MIN_ZOOM = 0.65;
  const MAX_ZOOM = 1.85;
  const ZOOM_STEP = 0.16;

  const layout = useMemo(() => buildInteriorLayout(house), [house]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [zoomState, setZoomState] = useState(1);
  const [selectedResidentId, setSelectedResidentId] = useState<string | null>(null);
  const [clockTick, setClockTick] = useState(() => Date.now());
  const [shiftTick, setShiftTick] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const { guard } = useMenuOpenGuard(true, 650);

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

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000);
  }, []);

  const houseResidents = useMemo(
    () => residents.filter((r) => r.futureHomeHouseId === house.id),
    [residents, house.id]
  );

  const residentStatuses = useMemo(() => {
    const nowDate = new Date(clockTick);
    const map = new Map<string, ResidentLocationStatus>();
    for (const r of houseResidents) {
      map.set(r.id, getResidentParkStatus(r, nowDate));
    }
    return map;
  }, [houseResidents, clockTick]);

  const presentResidents = useMemo(
    () => houseResidents.filter((r) => residentStatuses.get(r.id) === 'at_home'),
    [houseResidents, residentStatuses]
  );

  const householdInfo = households?.[house.id];
  const allMetInHouse =
    houseResidents.length >= 2 && houseResidents.every((r) => r.hasMet);
  const bondType =
    householdInfo?.bondType ?? houseResidents[0]?.householdBond?.bondType ?? null;
  const bondMeta = bondType ? HOUSEHOLD_BOND_META[bondType] : null;
  const bondLabel =
    bondType && houseResidents.length >= 2
      ? getHouseholdBondLabel(bondType, houseResidents)
      : null;

  const petPosRef = useRef({
    x: layout.entryPoint.x,
    y: layout.entryPoint.y - 24,
    targetX: layout.entryPoint.x,
    targetY: layout.entryPoint.y - 24,
    lookX: 0,
    lookY: -0.4,
    walkCycle: 0,
  });

  const camRef = useRef({
    x: layout.width / 2,
    y: layout.height / 2,
    zoom: 1,
    userZoom: 1,
    targetUserZoom: 1,
    followPet: false,
    dragging: false,
    dragMoved: false,
    startClientX: 0,
    startClientY: 0,
    startCamX: layout.width / 2,
    startCamY: layout.height / 2,
  });

  useEffect(() => {
    petPosRef.current = {
      x: layout.entryPoint.x,
      y: layout.entryPoint.y - 24,
      targetX: layout.entryPoint.x,
      targetY: layout.entryPoint.y - 24,
      lookX: 0,
      lookY: -0.4,
      walkCycle: 0,
    };
    camRef.current.x = layout.width / 2;
    camRef.current.y = layout.height / 2;
  }, [layout]);

  const npcMotionRef = useRef<
    Record<
      string,
      {
        x: number;
        y: number;
        wpIdx: number;
        pauseSec: number;
        walkCycle: number;
        isMoving: boolean;
        lookX: number;
        lookY: number;
      }
    >
  >({});

  const propsRef = useRef({
    layout,
    house,
    appearance,
    moodEmotion,
    presentResidents,
    selectedResidentId,
  });
  propsRef.current = {
    layout,
    house,
    appearance,
    moodEmotion,
    presentResidents,
    selectedResidentId,
  };

  const clampWalkPoint = useCallback(
    (wx: number, wy: number) => {
      const hr = layout.houseRect;
      return {
        x: Math.max(hr.x + 28, Math.min(hr.x + hr.w - 28, wx)),
        y: Math.max(hr.y + 34, Math.min(hr.y + hr.h - 26, wy)),
      };
    },
    [layout]
  );

  const walkPetTo = useCallback(
    (wx: number, wy: number) => {
      const pt = clampWalkPoint(wx, wy);
      petPosRef.current.targetX = pt.x;
      petPosRef.current.targetY = pt.y;
    },
    [clampWalkPoint]
  );

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const curLayout = propsRef.current.layout;
      const pet = petPosRef.current;
      const dx = pet.targetX - pet.x;
      const dy = pet.targetY - pet.y;
      const dist = Math.hypot(dx, dy);
      const isMoving = dist > 3;

      if (isMoving) {
        const step = Math.min(dist, 132 * dt);
        pet.x += (dx / dist) * step;
        pet.y += (dy / dist) * step;
        pet.lookX = dx / dist;
        pet.lookY = dy / dist;
        pet.walkCycle += dt * 7.5;
      }

      // Gentle indoor movement for present residents
      propsRef.current.presentResidents.forEach((res, idx) => {
        let st = npcMotionRef.current[res.id];
        if (!st) {
          const wp =
            curLayout.waypoints[(idx * 2) % curLayout.waypoints.length] ??
            curLayout.entryPoint;
          st = {
            x: wp.x,
            y: wp.y,
            wpIdx: (idx * 2 + 1) % curLayout.waypoints.length,
            pauseSec: 2.2 + idx * 0.7,
            walkCycle: 0,
            isMoving: false,
            lookX: 0,
            lookY: 0.35,
          };
          npcMotionRef.current[res.id] = st;
        }
        if (st.pauseSec > 0) {
          st.pauseSec = Math.max(0, st.pauseSec - dt);
          st.isMoving = false;
          st.lookX *= 0.9;
          st.lookY = 0.35;
        } else {
          const wp =
            curLayout.waypoints[st.wpIdx % curLayout.waypoints.length] ??
            curLayout.entryPoint;
          const rdx = wp.x - st.x;
          const rdy = wp.y - st.y;
          const rdist = Math.hypot(rdx, rdy);
          if (rdist <= 4) {
            st.pauseSec = 3.6 + ((idx + st.wpIdx) % 3) * 1.4;
            st.wpIdx = (st.wpIdx + 1) % curLayout.waypoints.length;
            st.isMoving = false;
          } else {
            const step = Math.min(rdist, 36 * dt);
            st.x += (rdx / rdist) * step;
            st.y += (rdy / rdist) * step;
            st.walkCycle += dt * 4.8;
            st.isMoving = true;
            st.lookX = (rdx / rdist) * 0.7;
            st.lookY = Math.max(0.15, (rdy / rdist) * 0.45);
          }
        }
      });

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
          const fitZoom = Math.max(
            0.55,
            Math.min(
              1.12,
              Math.min((vw - 32) / curLayout.width, (vh - 64) / curLayout.height)
            )
          );
          cam.userZoom += (cam.targetUserZoom - cam.userZoom) * Math.min(1, dt * 10);
          cam.zoom = fitZoom * cam.userZoom;

          if (cam.followPet && !cam.dragging) {
            cam.x += (pet.x - cam.x) * Math.min(1, dt * 4);
            cam.y += (pet.y - cam.y) * Math.min(1, dt * 4);
          }

          ctx.save();
          ctx.scale(dpr, dpr);

          // Cozy neighborhood lawn outside house
          ctx.fillStyle = '#33442F';
          ctx.fillRect(0, 0, vw, vh);

          ctx.translate(vw / 2, vh / 2);
          ctx.scale(cam.zoom, cam.zoom);
          ctx.translate(-cam.x, -cam.y);

          // Garden grass border around interior
          ctx.fillStyle = '#73B75B';
          ctx.fillRect(0, 0, curLayout.width, curLayout.height);

          const hr = curLayout.houseRect;
          // Exterior drop shadow
          ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
          ctx.beginPath();
          ctx.roundRect(hr.x + 6, hr.y + 8, hr.w, hr.h, 12);
          ctx.fill();

          // Rooms & floors
          for (const room of curLayout.rooms) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(room.x, room.y, room.w, room.h);
            ctx.clip();

            ctx.fillStyle = room.floorA;
            ctx.fillRect(room.x, room.y, room.w, room.h);

            if (room.plank) {
              ctx.strokeStyle = room.floorB;
              ctx.lineWidth = 1.4;
              for (let py = room.y + 20; py < room.y + room.h; py += 20) {
                ctx.beginPath();
                ctx.moveTo(room.x, py);
                ctx.lineTo(room.x + room.w, py);
                ctx.stroke();
              }
            } else {
              ctx.fillStyle = room.floorB;
              const tile = 26;
              for (let tx = room.x; tx < room.x + room.w; tx += tile) {
                for (let ty = room.y; ty < room.y + room.h; ty += tile) {
                  if (((Math.floor(tx / tile) + Math.floor(ty / tile)) & 1) === 0) {
                    ctx.fillRect(tx, ty, tile, tile);
                  }
                }
              }
            }

            // Room tag
            ctx.font = '700 10.5px sans-serif';
            ctx.fillStyle = 'rgba(43, 37, 32, 0.45)';
            ctx.textAlign = 'left';
            ctx.fillText(room.label.toUpperCase(), room.x + 12, room.y + 18);
            ctx.restore();
          }

          // Rugs
          for (const rug of curLayout.rugs) {
            ctx.save();
            ctx.fillStyle = rug.color;
            ctx.strokeStyle = rug.border;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(rug.x, rug.y, rug.w, rug.h, 14);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(rug.x + 8, rug.y + 8, rug.w - 16, rug.h - 16, 8);
            ctx.stroke();
            ctx.restore();
          }

          // Interior partition walls
          ctx.strokeStyle = '#5C4B3B';
          ctx.lineWidth = 8;
          ctx.lineCap = 'round';
          for (const w of curLayout.partitionWalls) {
            ctx.beginPath();
            ctx.moveTo(w.x1, w.y1);
            ctx.lineTo(w.x2, w.y2);
            ctx.stroke();
          }

          // Outer House Perimeter Wall
          ctx.strokeStyle = '#3E2E21';
          ctx.lineWidth = 11;
          ctx.strokeRect(hr.x, hr.y, hr.w, hr.h);
          ctx.strokeStyle = propsRef.current.house.facadeColor;
          ctx.lineWidth = 4;
          ctx.strokeRect(hr.x, hr.y, hr.w, hr.h);

          // Windows along north & south walls
          for (const wx of [hr.x + 110, hr.x + hr.w - 140]) {
            ctx.fillStyle = '#BAE6FD';
            ctx.strokeStyle = '#FFFDF9';
            ctx.lineWidth = 2.4;
            ctx.fillRect(wx - 28, hr.y - 5, 56, 10);
            ctx.strokeRect(wx - 28, hr.y - 5, 56, 10);
          }

          // Exit Door & Welcome Mat at Bottom
          const dm = curLayout.doorMatRect;
          ctx.fillStyle = '#92400E';
          ctx.strokeStyle = '#FDE68A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(dm.x, dm.y, dm.w, dm.h, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF3C7';
          ctx.font = '800 9.5px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('SAÍDA', dm.x + dm.w / 2, dm.y + dm.h / 2);

          // Beds (1, 2, or 3 proportional to house maxCapacity)
          curLayout.beds.forEach((bed) => {
            ctx.save();
            ctx.translate(bed.x, bed.y);
            ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
            ctx.beginPath();
            ctx.roundRect(-29, -18, 58, 44, 8);
            ctx.fill();
            // Frame
            ctx.fillStyle = '#78350F';
            ctx.strokeStyle = '#451A03';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-28, -22, 56, 44, 7);
            ctx.fill();
            ctx.stroke();
            // Blanket
            ctx.fillStyle = bed.color;
            ctx.beginPath();
            ctx.roundRect(-24, -6, 48, 25, 5);
            ctx.fill();
            // Pillow
            ctx.fillStyle = '#FFFDF9';
            ctx.beginPath();
            ctx.roundRect(-18, -19, 36, 11, 4);
            ctx.fill();
            ctx.restore();
          });

          // Sofas
          for (const sofa of curLayout.sofas) {
            ctx.save();
            ctx.fillStyle = 'rgba(15,23,42,0.14)';
            ctx.beginPath();
            ctx.roundRect(sofa.x - sofa.w / 2 + 2, sofa.y - sofa.h / 2 + 4, sofa.w, sofa.h, 10);
            ctx.fill();
            ctx.fillStyle = sofa.color;
            ctx.strokeStyle = '#3E2A1E';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(sofa.x - sofa.w / 2, sofa.y - sofa.h / 2, sofa.w, sofa.h, 10);
            ctx.fill();
            ctx.stroke();
            // Backrest
            ctx.fillStyle = 'rgba(255,255,255,0.22)';
            ctx.beginPath();
            ctx.roundRect(sofa.x - sofa.w / 2 + 6, sofa.y - sofa.h / 2 + 4, sofa.w - 12, 12, 6);
            ctx.fill();
            ctx.restore();
          }

          // Coffee / Dining Tables
          for (const tb of curLayout.tables) {
            ctx.save();
            ctx.fillStyle = 'rgba(15,23,42,0.14)';
            ctx.beginPath();
            ctx.ellipse(tb.x + 2, tb.y + 5, tb.rx, tb.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#B45309';
            ctx.strokeStyle = '#78350F';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(tb.x, tb.y, tb.rx, tb.ry, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Cute vase/mug
            ctx.fillStyle = '#FEF3C7';
            ctx.beginPath();
            ctx.arc(tb.x - 6, tb.y - 2, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // TV Console
          {
            const tv = curLayout.tvAt;
            ctx.save();
            ctx.translate(tv.x, tv.y);
            ctx.fillStyle = '#573B26';
            ctx.strokeStyle = '#292524';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-34, -12, 68, 22, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#1E293B';
            ctx.fillRect(-26, -16, 52, 8);
            ctx.fillStyle = '#38BDF8';
            ctx.fillRect(-23, -14, 46, 4);
            ctx.restore();
          }

          // Optional Bookshelf for Sobrado/Mansao
          if (curLayout.bookshelfAt) {
            const bs = curLayout.bookshelfAt;
            ctx.save();
            ctx.translate(bs.x, bs.y);
            ctx.fillStyle = '#78350F';
            ctx.strokeStyle = '#451A03';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-28, -14, 56, 26, 4);
            ctx.fill();
            ctx.stroke();
            const cols = ['#EF4444', '#10B981', '#3B82F6', '#F59E0B', '#EC4899'];
            cols.forEach((c, ci) => {
              ctx.fillStyle = c;
              ctx.fillRect(-22 + ci * 9, -10, 6, 14);
            });
            ctx.restore();
          }

          // Kitchenette (Fridge + Stove + Counter)
          {
            const k = curLayout.kitchenAt;
            ctx.save();
            ctx.translate(k.x, k.y);
            // Counter
            ctx.fillStyle = '#D6D3D1';
            ctx.strokeStyle = '#57534E';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.roundRect(-64, -18, 128, 34, 6);
            ctx.fill();
            ctx.stroke();
            // Fridge
            ctx.fillStyle = '#F8FAFC';
            ctx.strokeStyle = '#64748B';
            ctx.beginPath();
            ctx.roundRect(-60, -22, 34, 40, 5);
            ctx.fill();
            ctx.stroke();
            // Stove burners
            ctx.fillStyle = '#334155';
            ctx.fillRect(10, -14, 38, 24);
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(21, -2, 5, 0, Math.PI * 2);
            ctx.arc(37, -2, 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }

          // Bathroom (Tub + Sink + Toilet)
          {
            const b = curLayout.bathAt;
            ctx.save();
            ctx.translate(b.x, b.y);
            ctx.fillStyle = '#FFFFFF';
            ctx.strokeStyle = '#0284C7';
            ctx.lineWidth = 2;
            // Tub
            ctx.beginPath();
            ctx.roundRect(-55, -24, 54, 32, 10);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#BAE6FD';
            ctx.beginPath();
            ctx.roundRect(-49, -19, 42, 22, 7);
            ctx.fill();
            // Sink
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(26, -12, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }

          // Present Residents Inside
          for (const res of propsRef.current.presentResidents) {
            const st = npcMotionRef.current[res.id];
            if (!st) continue;
            drawPetResident({
              ctx,
              x: st.x,
              y: st.y,
              appearance: res.appearance,
              isVendorOnDuty: false,
              timeSec,
              walkCycle: st.walkCycle,
              isMoving: st.isMoving,
              scale: 1.02,
              isHighlighted: propsRef.current.selectedResidentId === res.id,
              highlightColor: '#059669',
              lookX: st.lookX,
              lookY: st.lookY,
            });

            ctx.save();
            ctx.font = '700 11px sans-serif';
            const tag = res.hasMet ? res.name : '????? · Novo';
            const tw = ctx.measureText(tag).width + 14;
            ctx.fillStyle = 'rgba(255, 253, 249, 0.94)';
            ctx.strokeStyle = '#10B981';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(st.x - tw / 2, st.y - 52, tw, 18, 8);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#065F46';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(tag, st.x, st.y - 43);
            ctx.restore();
          }

          // Pitoco inside neighbor house (when not working)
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
          }

          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isWorking]);

  const clientToWorld = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: layout.width / 2, y: layout.height / 2 };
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
      camRef.current.x = Math.max(
        140,
        Math.min(layout.width - 140, camRef.current.startCamX - dx / camRef.current.zoom)
      );
      camRef.current.y = Math.max(
        120,
        Math.min(layout.height - 120, camRef.current.startCamY - dy / camRef.current.zoom)
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDrag = camRef.current.dragMoved;
    camRef.current.dragging = false;
    if (wasDrag) return;

    const world = clientToWorld(e.clientX, e.clientY);

    // 1. Click on any resident inside this house -> walk near & open interaction modal
    for (const res of presentResidents) {
      const st = npcMotionRef.current[res.id];
      if (st && Math.hypot(world.x - st.x, world.y - st.y) <= 34) {
        walkPetTo(st.x, st.y + 28);
        setSelectedResidentId(res.id);
        return;
      }
    }

    // 2. Click exit doormat -> return to City Map
    const dm = layout.doorMatRect;
    if (
      world.x >= dm.x - 10 &&
      world.x <= dm.x + dm.w + 10 &&
      world.y >= dm.y - 12 &&
      world.y <= dm.y + dm.h + 16
    ) {
      onBackToCityMap();
      return;
    }

    // 3. Walk inside house
    walkPetTo(world.x, world.y);
  };

  const handleZoomIn = useCallback(() => {
    const next = Number(
      Math.min(MAX_ZOOM, camRef.current.targetUserZoom + ZOOM_STEP).toFixed(2)
    );
    camRef.current.targetUserZoom = next;
    setZoomState(next);
  }, []);

  const handleZoomOut = useCallback(() => {
    const next = Number(
      Math.max(MIN_ZOOM, camRef.current.targetUserZoom - ZOOM_STEP).toFixed(2)
    );
    camRef.current.targetUserZoom = next;
    setZoomState(next);
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.09 : 0.09;
    const next = Number(
      Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, camRef.current.targetUserZoom + delta)).toFixed(2)
    );
    camRef.current.targetUserZoom = next;
    setZoomState(next);
  };

  const selectedResident = selectedResidentId
    ? residents.find((r) => r.id === selectedResidentId) ?? null
    : null;
  const selectedStatus = selectedResident
    ? getResidentParkStatus(selectedResident, new Date(clockTick))
    : null;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#33442F] select-none">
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

      {/* Top Navigation & House Info Bar */}
      <div className="pointer-events-none fixed top-0 inset-x-0 z-20 pl-[max(0.625rem,env(safe-area-inset-left))] pr-[max(0.625rem,env(safe-area-inset-right))] pt-[calc(0.65rem+env(safe-area-inset-top))] sm:px-3 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
          <div className="inline-flex items-center gap-2 bg-[#FAF7F2]/96 backdrop-blur-md border border-[#DFD5C5] rounded-2xl px-3.5 py-2 shadow-md">
            <DoorOpen className="w-4 h-4 text-emerald-700 shrink-0" />
            <span className="font-display font-bold text-xs sm:text-sm text-[#2B2520]">
              🏡 {house.number} · {house.label}
            </span>
            <span className="hidden sm:inline text-[11px] text-[#6C6054]">
              · {house.sizeLabel} ({house.maxCapacity}{' '}
              {house.maxCapacity === 1 ? 'pet' : 'pets'})
            </span>
          </div>

          {allMetInHouse && bondMeta && bondLabel && (
            <div className="hidden md:inline-flex items-center gap-1.5 bg-emerald-50/96 border border-emerald-300 rounded-2xl px-3 py-2 shadow-md text-[11px] font-bold text-emerald-950">
              <span>{bondMeta.emoji}</span>
              <span>{bondLabel}</span>
            </div>
          )}

          {isWorking && (
            <div className="inline-flex items-center gap-1.5 bg-amber-50/95 backdrop-blur-md border border-amber-300 rounded-2xl px-3 py-2 shadow-md text-[11px] font-bold text-amber-950">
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

        <div className="pointer-events-auto flex items-center gap-2 flex-wrap justify-end">
          {/* Magnifying glass Zoom + / - */}
          <div className="flex items-center gap-0.5 bg-[#FAF7F2]/96 backdrop-blur-md border border-[#DFD5C5] rounded-2xl shadow-md p-1">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoomState <= MIN_ZOOM + 0.01}
              aria-label="Afastar zoom"
              title="Diminuir zoom (-)"
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors text-[#5A4E43] hover:bg-[#EDE4D5] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ZoomOut className="w-4 h-4" strokeWidth={2.2} />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoomState >= MAX_ZOOM - 0.01}
              aria-label="Aproximar zoom"
              title="Aumentar zoom (+)"
              className="w-8 h-8 rounded-xl flex items-center justify-center transition-colors text-[#5A4E43] hover:bg-[#EDE4D5] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ZoomIn className="w-4 h-4" strokeWidth={2.2} />
            </button>
          </div>

          {/* Present occupants quick chips */}
          {presentResidents.length > 0 && (
            <div className="flex items-center gap-1 bg-[#FAF7F2]/96 border border-[#DFD5C5] rounded-2xl px-2 py-1 shadow-md">
              <Users className="w-3.5 h-3.5 text-emerald-700 ml-1 shrink-0" />
              {presentResidents.map((res) => (
                <button
                  key={res.id}
                  type="button"
                  onClick={guard(() => setSelectedResidentId(res.id))}
                  className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-950 text-[11px] font-bold hover:bg-emerald-200 cursor-pointer"
                >
                  👋 {res.hasMet ? res.name : '?????'}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={guard(onBackToCityMap)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#FAF7F2]/95 border border-[#DFD5C5] text-[#2B2520] text-xs font-bold shadow-md hover:bg-[#F5EFE6] cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-700" />
            🏙️ Voltar para a Cidade
          </button>
          <button
            type="button"
            onClick={guard(onBackHome)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#2B2520] text-[#FAF7F2] text-xs font-bold shadow-md hover:bg-[#3E352D] cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            🏠 Voltar para Casa
          </button>
        </div>
      </div>

      {toast && (
        <div className="pointer-events-none fixed top-[max(4rem,calc(env(safe-area-inset-top)+3.25rem))] inset-x-0 z-25 flex justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          <div className="max-w-md px-4 py-2 rounded-2xl bg-[#FAF7F2]/96 border border-[#DFD5C5] shadow-lg text-xs font-bold text-[#2B2520] text-center">
            {toast}
          </div>
        </div>
      )}

      {presentResidents.length === 0 && (
        <div className="pointer-events-none fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] inset-x-0 z-10 flex justify-center pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))]">
          <div className="pointer-events-auto max-w-lg bg-[#FAF7F2]/95 border border-[#DFD5C5] rounded-2xl px-4 py-2.5 shadow-lg text-xs font-semibold text-[#5C5044] text-center">
            Os moradores saíram para trabalhar ou passear no Parque agora. Use a saída ou o mapa acima para voltar!
          </div>
        </div>
      )}

      <ParkResidentModal
        isOpen={Boolean(selectedResident)}
        mode="resident"
        presentation="compact"
        resident={selectedResident}
        status={selectedStatus}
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
        interactionContext="neighbor_house"
        allResidents={residents}
        households={households}
        isOnOutingWithThisResident={
          Boolean(
            activeOutingResidentId &&
              selectedResident?.id === activeOutingResidentId
          )
        }
        onClose={() => setSelectedResidentId(null)}
        onOpenFullInSocial={(residentId) => {
          setSelectedResidentId(null);
          onOpenResidentInSocial?.(residentId);
        }}
        onGreet={onGreetResident}
        onSocialAction={onSocialAction}
        onInviteOuting={(residentId, mode) => {
          const res = onInviteOuting(residentId, mode);
          if (res.ok) {
            setSelectedResidentId(null);
            showToast(res.message);
          }
          return res;
        }}
        onInviteCohabitation={onInviteCohabitation}
        onBuyIceCream={onBuyIceCream}
        onStartIceCreamQuickGig={onStartIceCreamQuickGig}
        onSelectIceCreamWorkGig={onSelectIceCreamWorkGig}
        onAbandonWorkEarly={onAbandonWorkEarly}
      />
    </div>
  );
};
