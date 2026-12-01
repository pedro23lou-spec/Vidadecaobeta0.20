import React, { useEffect, useState } from 'react';

interface PetRadialMenuProps {
  isOpen: boolean;
  openedAtTimestamp: number;
  petName: string;
  screenX: number;
  screenY: number;
  isGrumpy: boolean;
  lastPetTime: number;
  lastPraiseTime: number;
  petCooldownMs: number;
  praiseCooldownMs: number;
  onPet: () => void;
  onPraise: () => void;
  onChat: () => void;
  onClose: () => void;
}

function formatCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (totalSeconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

export const PetRadialMenu: React.FC<PetRadialMenuProps> = ({
  isOpen,
  openedAtTimestamp,
  petName,
  screenX,
  screenY,
  isGrumpy,
  lastPetTime,
  lastPraiseTime,
  petCooldownMs,
  praiseCooldownMs,
  onPet,
  onPraise,
  onChat,
  onClose,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 390, h: 844 }
  );

  useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const updateVp = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    updateVp();
    window.addEventListener('resize', updateVp);
    window.addEventListener('orientationchange', updateVp);
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 250);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', updateVp);
      window.removeEventListener('orientationchange', updateVp);
    };
  }, [isOpen, lastPetTime, lastPraiseTime]);

  if (!isOpen || typeof window === 'undefined') return null;

  const vw = viewport.w;
  const vh = viewport.h;
  const compactScale = vw < 360 ? Math.max(0.74, vw / 360) : 1;
  const menuW = Math.min(320, Math.max(236, vw - 16));
  const menuH = Math.round(200 * compactScale);
  const halfW = Math.ceil(menuW / 2) + 6;
  const topBound = Math.max(96, Math.round(122 * compactScale));
  const bottomBound = Math.max(115, Math.round(130 * compactScale));
  const cx =
    vw <= halfW * 2
      ? vw / 2
      : Math.max(halfW, Math.min(vw - halfW, screenX));
  const cy =
    vh <= topBound + bottomBound
      ? vh / 2
      : Math.max(topBound, Math.min(vh - bottomBound, screenY));
  const dx = Math.round(80 * compactScale);
  const dyTop = Math.round(60 * compactScale);
  const dyBottom = Math.round(64 * compactScale);

  const petRemainingMs =
    lastPetTime > 0 ? Math.max(0, lastPetTime - nowMs) : 0;
  const praiseRemainingMs =
    lastPraiseTime > 0 ? Math.max(0, lastPraiseTime - nowMs) : 0;

  const petDisabled = petRemainingMs > 0;
  const praiseDisabled = praiseRemainingMs > 0;

  const isOpenGuarded = () => Date.now() - openedAtTimestamp < 750;

  const handleBackdropEvent = (e: React.SyntheticEvent) => {
    e.stopPropagation();
    if (isOpenGuarded()) {
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none select-none"
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Transparent backdrop click to dismiss after 750ms grace period */}
      <button
        type="button"
        aria-label="Fechar menu do pet"
        onPointerDown={handleBackdropEvent}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={handleBackdropEvent}
        className="pointer-events-auto fixed inset-0 z-0 w-full h-full bg-transparent cursor-default"
      />

      <div
        role="menu"
        aria-label={`Interagir com ${petName}`}
        style={{
          left: cx,
          top: cy,
          width: menuW,
          height: menuH,
          transform: 'translate(-50%, -50%)',
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="pointer-events-none fixed z-10"
      >
        {/* Subtle radial anchor ring around pet */}
        <div
          aria-hidden="true"
          style={{
            left: '50%',
            top: '50%',
            width: Math.round(112 * compactScale),
            height: Math.round(112 * compactScale),
            transform: 'translate(-50%, -50%)',
          }}
          className="absolute rounded-full border-2 border-dashed border-amber-300/75 bg-amber-100/10"
        />

        {/* Top-left radial option: Carinho */}
        <button
          type="button"
          disabled={petDisabled}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (isOpenGuarded()) return;
            if (!petDisabled) onPet();
          }}
          style={{
            left: '50%',
            top: '50%',
            transform: `translate(calc(-50% - ${dx}px), calc(-50% - ${dyTop}px))`,
          }}
          className={`pointer-events-auto absolute flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl border shadow-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors tabular-nums ${
            petDisabled
              ? 'bg-[#EFE8DC]/95 border-[#D5C9B6] text-[#7A6E61] opacity-90 cursor-not-allowed'
              : 'bg-[#FAF7F2]/98 backdrop-blur-md border-[#DFD5C5] text-[#2B2520] hover:bg-rose-50 hover:border-rose-300 cursor-pointer'
          }`}
        >
          <span aria-hidden="true">🤗</span>
          <span>{petDisabled ? `Carinho (${formatCountdown(petRemainingMs)})` : 'Carinho'}</span>
        </button>

        {/* Top-right radial option: Elogiar */}
        <button
          type="button"
          disabled={praiseDisabled}
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (isOpenGuarded()) return;
            if (!praiseDisabled) onPraise();
          }}
          style={{
            left: '50%',
            top: '50%',
            transform: `translate(calc(-50% + ${dx}px), calc(-50% - ${dyTop}px))`,
          }}
          className={`pointer-events-auto absolute flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-2xl border shadow-lg text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors tabular-nums ${
            praiseDisabled
              ? 'bg-[#EFE8DC]/95 border-[#D5C9B6] text-[#7A6E61] opacity-90 cursor-not-allowed'
              : 'bg-[#FAF7F2]/98 backdrop-blur-md border-[#DFD5C5] text-[#2B2520] hover:bg-amber-50 hover:border-amber-300 cursor-pointer'
          }`}
        >
          <span aria-hidden="true">👋</span>
          <span>
            {praiseDisabled ? `Elogiar (${formatCountdown(praiseRemainingMs)})` : 'Elogiar'}
          </span>
        </button>

        {/* Bottom radial option: Conversar */}
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerUp={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (isOpenGuarded()) return;
            onChat();
          }}
          style={{
            left: '50%',
            top: '50%',
            transform: `translate(-50%, calc(-50% + ${dyBottom}px))`,
          }}
          className="pointer-events-auto absolute flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-2xl bg-[#2B2520] text-[#FAF7F2] border border-[#2B2520] shadow-lg text-[11px] sm:text-xs font-semibold hover:bg-[#3D352E] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span aria-hidden="true">💬</span>
          <span>Conversar</span>
        </button>

        {isGrumpy && (
          <div
            style={{
              left: '50%',
              top: '50%',
              transform: `translate(-50%, calc(-50% - ${Math.round(98 * compactScale)}px))`,
            }}
            className="pointer-events-none absolute px-2.5 py-1 rounded-xl bg-rose-50 border border-rose-200 text-[10px] font-semibold text-rose-700 shadow-xs whitespace-nowrap"
          >
            {petName} está emburrado
          </div>
        )}
      </div>
    </div>
  );
};
