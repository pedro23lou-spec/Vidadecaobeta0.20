import React, { useEffect, useRef } from 'react';
import type { PetAppearance } from '../types/game';
import { drawPetCharacter, type PetMoodEmotion } from '../world/canvasRenderer';

interface PetPortraitProps {
  appearance: PetAppearance;
  size?: number;
  scale?: number;
  isSleeping?: boolean;
  isGrumpy?: boolean;
  isHappyEyes?: boolean;
  moodEmotion?: PetMoodEmotion;
  className?: string;
}

export const PetPortrait: React.FC<PetPortraitProps> = ({
  appearance,
  size = 56,
  scale = 0.92,
  isSleeping = false,
  isGrumpy = false,
  isHappyEyes = false,
  moodEmotion,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let animId = 0;

    const renderFrame = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const targetPx = Math.round(size * dpr);
          if (canvas.width !== targetPx || canvas.height !== targetPx) {
            canvas.width = targetPx;
            canvas.height = targetPx;
          }

          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, size, size);

          const t = reducedMotion ? 0.4 : now / 1000;
          const blink = !reducedMotion && !isSleeping && t % 4.1 > 3.96;

          drawPetCharacter({
            ctx,
            x: size / 2,
            y: size * 0.56,
            appearance,
            timeSec: t,
            scale,
            isSleeping,
            isGrumpy,
            isHappyEyes,
            moodEmotion,
            isBlinking: blink,
            isLookingAtScreen: true,
          });
          ctx.restore();
        }
      }
      if (!reducedMotion) {
        animId = window.requestAnimationFrame(renderFrame);
      }
    };

    animId = window.requestAnimationFrame(renderFrame);
    return () => {
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [appearance, size, scale, isSleeping, isGrumpy, isHappyEyes, moodEmotion]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`block pointer-events-none ${className}`}
      aria-hidden="true"
    />
  );
};
