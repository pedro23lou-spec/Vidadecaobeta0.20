import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Eraser, Palette, RefreshCw, Sparkles, X } from 'lucide-react';
import { SOCIAL_BATTERY_MAX, formatBatteryTimer } from '../services/socialBattery';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface CollaborativeCanvasModalProps {
  isOpen: boolean;
  petName: string;
  socialBattery: number;
  socialBatteryNextRechargeMs: number;
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmitSketch: (imageBase64: string) => void;
  onSubmissionTimeout?: (imageBase64: string) => void;
}

const BRUSH_COLORS = [
  { id: 'black', label: 'Preto', hex: '#1E1A16' },
  { id: 'red', label: 'Vermelho', hex: '#DC2626' },
  { id: 'blue', label: 'Azul', hex: '#2563EB' },
  { id: 'yellow', label: 'Amarelo', hex: '#EAB308' },
] as const;

const CANVAS_SIZE = 320;

export const CollaborativeCanvasModal: React.FC<CollaborativeCanvasModalProps> = ({
  isOpen,
  petName,
  socialBattery,
  socialBatteryNextRechargeMs,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmitSketch,
  onSubmissionTimeout,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastSubmittedBase64Ref = useRef<string>('');

  const [brushColor, setBrushColor] = useState<string>(BRUSH_COLORS[0].hex);
  const [hasDrawn, setHasDrawn] = useState(false);
  const { guard } = useMenuOpenGuard(isOpen);

  const fillWhiteBackground = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    setHasDrawn(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    fillWhiteBackground();
  }, [isOpen, fillWhiteBackground]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isSubmitting, onClose]);

  // 12-second safety fallback so "completando a obra..." never locks if API stalls
  useEffect(() => {
    if (!isOpen || !isSubmitting || !onSubmissionTimeout) return;
    const timer = window.setTimeout(() => {
      onSubmissionTimeout(lastSubmittedBase64Ref.current);
    }, 12000);
    return () => window.clearTimeout(timer);
  }, [isOpen, isSubmitting, onSubmissionTimeout]);

  if (!isOpen) return null;

  const hasBattery = socialBattery >= 1;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isSubmitting) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    isDrawingRef.current = true;
    lastPointRef.current = pt;

    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.fillStyle = brushColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
      ctx.fill();
      setHasDrawn(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || isSubmitting) return;
    const pt = getPoint(e);
    const prev = lastPointRef.current ?? pt;
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = brushColor;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      setHasDrawn(true);
    }
    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleSubmit = () => {
    if (!canvasRef.current || !hasDrawn || isSubmitting) return;
    const dataUrl = canvasRef.current.toDataURL('image/png');
    const base64 = dataUrl.split(',')[1] || '';
    if (base64) {
      lastSubmittedBase64Ref.current = base64;
      onSubmitSketch(base64);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Desenhar Juntos com ${petName}`}
      onClick={guard((e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      })}
    >
      <div className="w-full max-w-md safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <div className="shrink-0 px-4 sm:px-5 py-3.5 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] flex items-center gap-1.5">
              <Palette className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="truncate">Desenhar Juntos</span>
            </h2>
            <p className="text-xs text-[#6C6054]">
              Faça o esboço inicial e {petName} termina a obra (+4 Afinidade)
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`px-2 py-1 rounded-xl border text-[11px] font-semibold tabular-nums ${
                hasBattery
                  ? 'bg-white border-[#DFD5C5] text-[#2B2520]'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              ⚡ {socialBattery}/{SOCIAL_BATTERY_MAX}
            </span>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={guard(onClose)}
              aria-label="Fechar quadro de pintura"
              className="p-1.5 rounded-xl text-[#6C6054] hover:text-[#2B2520] disabled:opacity-40 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 flex flex-col items-center gap-3.5">
          <canvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full max-w-[320px] aspect-square bg-white rounded-2xl border-2 border-[#D6C3A5] shadow-inner cursor-crosshair touch-none"
          />

          {/* 4 Brush Colors + Clear */}
          <div className="w-full max-w-[320px] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Cores do pincel">
              {BRUSH_COLORS.map((c) => {
                const selected = brushColor === c.hex;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    aria-checked={selected}
                    role="radio"
                    onClick={guard(() => setBrushColor(c.hex))}
                    style={{ backgroundColor: c.hex }}
                    className={`w-8 h-8 rounded-xl border-2 transition-transform cursor-pointer ${
                      selected
                        ? 'border-[#2B2520] scale-110 ring-2 ring-amber-400/80'
                        : 'border-white shadow-xs hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={guard(fillWhiteBackground)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EFE8DC] hover:bg-[#E2D8C8] text-[#2B2520] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              <Eraser className="w-3.5 h-3.5" />
              Limpar
            </button>
          </div>

          {!hasBattery && (
            <p className="w-full max-w-[320px] text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-center">
              Sem energia social (0 ⚡). Próximo ponto em{' '}
              <strong className="tabular-nums">
                {formatBatteryTimer(socialBatteryNextRechargeMs)}
              </strong>
              .
            </p>
          )}

          {errorMessage && (
            <p className="w-full max-w-[320px] text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-center">
              {errorMessage}
            </p>
          )}

          <button
            type="button"
            disabled={!hasDrawn || isSubmitting}
            onClick={guard(handleSubmit)}
            className="w-full max-w-[320px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-semibold hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-xs"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{petName} está completando a obra...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Pedir para o pet terminar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
