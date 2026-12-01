import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check, Palette, RotateCcw, X } from 'lucide-react';
import type { PetAppearance } from '../types/game';
import { drawPetCharacter } from '../world/canvasRenderer';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

export type PetColorFieldKey = 'primaryColor' | 'secondaryColor' | 'eyeColor' | 'accentColor';

interface PetColorPickerModalProps {
  isOpen: boolean;
  title: string;
  colorKey: PetColorFieldKey;
  initialColor: string;
  previewAppearance: PetAppearance;
  onPreviewColor: (hex: string) => void;
  onCancel: () => void;
  onApply: (hex: string) => void;
}

interface ColorCategory {
  id: string;
  label: string;
  swatches: Array<{ hex: string; name: string }>;
}

const COLOR_CATEGORIES: ColorCategory[] = [
  {
    id: 'fur',
    label: 'Pelagem & Pele',
    swatches: [
      { hex: '#D97706', name: 'Caramelo' },
      { hex: '#B45309', name: 'Canela' },
      { hex: '#8B5E3C', name: 'Cacau' },
      { hex: '#5C3A21', name: 'Café' },
      { hex: '#D9B99B', name: 'Areia' },
      { hex: '#FFE3BF', name: 'Creme' },
      { hex: '#F59E0B', name: 'Mel' },
      { hex: '#FDE68A', name: 'Baunilha' },
      { hex: '#9A6B4C', name: 'Avelã' },
      { hex: '#E07A5F', name: 'Terracota' },
      { hex: '#C2410C', name: 'Raposa' },
      { hex: '#FFF5E6', name: 'Marfim' },
    ],
  },
  {
    id: 'pastel',
    label: 'Pastéis',
    swatches: [
      { hex: '#FBCFE8', name: 'Algodão Doce' },
      { hex: '#F9A8D4', name: 'Rosa Suave' },
      { hex: '#DDD6FE', name: 'Lavanda' },
      { hex: '#C7D2FE', name: 'Pervinca' },
      { hex: '#BAE6FD', name: 'Céu Claro' },
      { hex: '#A7F3D0', name: 'Menta' },
      { hex: '#DCFCE7', name: 'Pistache' },
      { hex: '#FEF3C7', name: 'Manteiga' },
      { hex: '#FED7AA', name: 'Pêssego' },
      { hex: '#FECACA', name: 'Coral Suave' },
      { hex: '#CCFBF1', name: 'Água-Marinha' },
      { hex: '#F5D0FE', name: 'Orquídea' },
    ],
  },
  {
    id: 'vibrant',
    label: 'Vibrantes',
    swatches: [
      { hex: '#EF4444', name: 'Rubro' },
      { hex: '#F97316', name: 'Tangerina' },
      { hex: '#FACC15', name: 'Girassol' },
      { hex: '#84CC16', name: 'Lima' },
      { hex: '#10B981', name: 'Esmeralda' },
      { hex: '#06B6D4', name: 'Turquesa' },
      { hex: '#3B82F6', name: 'Cobalto' },
      { hex: '#6366F1', name: 'Índigo' },
      { hex: '#8B5CF6', name: 'Violeta' },
      { hex: '#EC4899', name: 'Magenta' },
      { hex: '#14B8A6', name: 'Jade' },
      { hex: '#E11D48', name: 'Framboesa' },
    ],
  },
  {
    id: 'neutral',
    label: 'Neutros',
    swatches: [
      { hex: '#FFFFFF', name: 'Neve' },
      { hex: '#F8FAFC', name: 'Branco Pérola' },
      { hex: '#E2E8F0', name: 'Prata Claro' },
      { hex: '#94A3B8', name: 'Cinza Névoa' },
      { hex: '#64748B', name: 'Ardósia' },
      { hex: '#475569', name: 'Grafite' },
      { hex: '#334155', name: 'Carvão' },
      { hex: '#1E293B', name: 'Noturno' },
      { hex: '#2B1B12', name: 'Jabuticaba' },
      { hex: '#1E140E', name: 'Expresso' },
      { hex: '#0F172A', name: 'Obsidiana' },
      { hex: '#D6CFC4', name: 'Linho' },
    ],
  },
  {
    id: 'special',
    label: 'Especiais',
    swatches: [
      { hex: '#7C3AED', name: 'Ametista' },
      { hex: '#2DD4BF', name: 'Sereia' },
      { hex: '#A78BFA', name: 'Nebulosa' },
      { hex: '#F472B6', name: 'Sakura' },
      { hex: '#0369A1', name: 'Safira' },
      { hex: '#15803D', name: 'Musgo Real' },
      { hex: '#B91C1C', name: 'Carmesim' },
      { hex: '#CA8A04', name: 'Ouro Antigo' },
      { hex: '#701A75', name: 'Ameixa' },
      { hex: '#0F766E', name: 'Abissal' },
      { hex: '#4338CA', name: 'Cósmico' },
      { hex: '#FDE047', name: 'Estelar' },
    ],
  },
];

function normalizeHex(input: string, fallback = '#D97706'): string {
  const cleaned = input.trim().toUpperCase();
  if (/^#[0-9A-F]{6}$/.test(cleaned)) return cleaned;
  if (/^[0-9A-F]{6}$/.test(cleaned)) return `#${cleaned}`;
  if (/^#[0-9A-F]{3}$/.test(cleaned)) {
    const r = cleaned[1];
    const g = cleaned[2];
    const b = cleaned[3];
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  return fallback;
}

function hexToHsl(hex: string): { h: number; s: number; l: number } {
  const safe = normalizeHex(hex);
  const r = parseInt(safe.slice(1, 3), 16) / 255;
  const g = parseInt(safe.slice(3, 5), 16) / 255;
  const b = parseInt(safe.slice(5, 7), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const light = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) {
    r = c;
    g = x;
  } else if (hue < 120) {
    r = x;
    g = c;
  } else if (hue < 180) {
    g = c;
    b = x;
  } else if (hue < 240) {
    g = x;
    b = c;
  } else if (hue < 300) {
    r = x;
    b = c;
  } else {
    r = c;
    b = x;
  }

  const toHex = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

const SLIDER_BASE_CLS =
  'w-full h-3.5 rounded-full appearance-none cursor-pointer border border-[#DFD5C5] focus:outline-none ' +
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 ' +
  '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#FAF7F2] [&::-webkit-slider-thumb]:border-2 ' +
  '[&::-webkit-slider-thumb]:border-[#2B2520] [&::-webkit-slider-thumb]:shadow-md [&::-webkit-slider-thumb]:cursor-pointer ' +
  '[&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:rounded-full ' +
  '[&::-moz-range-thumb]:bg-[#FAF7F2] [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#2B2520] ' +
  '[&::-moz-range-thumb]:shadow-md [&::-moz-range-thumb]:cursor-pointer';

export const PetColorPickerModal: React.FC<PetColorPickerModalProps> = ({
  isOpen,
  title,
  colorKey,
  initialColor,
  previewAppearance,
  onPreviewColor,
  onCancel,
  onApply,
}) => {
  const safeInitial = useMemo(() => normalizeHex(initialColor), [initialColor]);
  const [selectedHex, setSelectedHex] = useState<string>(safeInitial);
  const [hsl, setHsl] = useState<{ h: number; s: number; l: number }>(() => hexToHsl(safeInitial));
  const [hexInput, setHexInput] = useState<string>(safeInitial);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const { guard } = useMenuOpenGuard(isOpen);

  useLayoutEffect(() => {
    if (!isOpen || !bodyRef.current) return;
    bodyRef.current.scrollTop = 0;
    bodyRef.current.scrollTo?.({ top: 0, behavior: 'auto' });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const norm = normalizeHex(initialColor);
    setSelectedHex(norm);
    setHsl(hexToHsl(norm));
    setHexInput(norm);
    setActiveCategory('all');
  }, [isOpen, initialColor]);

  const liveAppearance = useMemo<PetAppearance>(
    () => ({
      ...previewAppearance,
      [colorKey]: selectedHex,
    }),
    [previewAppearance, colorKey, selectedHex]
  );

  useEffect(() => {
    if (!isOpen) return;
    let animId = 0;
    const render = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const size = 104;
          if (canvas.width !== size * dpr) {
            canvas.width = size * dpr;
            canvas.height = size * dpr;
          }
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, size, size);
          ctx.fillStyle = '#EBF3E4';
          ctx.beginPath();
          ctx.arc(size / 2, size / 2 + 4, 42, 0, Math.PI * 2);
          ctx.fill();

          const t = now / 1000;
          drawPetCharacter({
            ctx,
            x: size / 2,
            y: size / 2 + 3,
            appearance: liveAppearance,
            timeSec: t,
            scale: 1.18,
            isBlinking: t % 3.6 > 3.45,
            isLookingAtScreen: true,
          });
          ctx.restore();
        }
      }
      animId = window.requestAnimationFrame(render);
    };
    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [isOpen, liveAppearance]);

  if (!isOpen) return null;

  const commitHex = (nextHex: string, updateHslState = true) => {
    const normalized = normalizeHex(nextHex, selectedHex);
    setSelectedHex(normalized);
    setHexInput(normalized);
    if (updateHslState) {
      setHsl(hexToHsl(normalized));
    }
    onPreviewColor(normalized);
  };

  const handleHslChange = (patch: Partial<{ h: number; s: number; l: number }>) => {
    const next = {
      h: patch.h ?? hsl.h,
      s: patch.s ?? hsl.s,
      l: patch.l ?? hsl.l,
    };
    setHsl(next);
    const nextHex = hslToHex(next.h, next.s, next.l);
    setSelectedHex(nextHex);
    setHexInput(nextHex);
    onPreviewColor(nextHex);
  };

  const handleHexInputChange = (raw: string) => {
    const cleaned = raw.toUpperCase().replace(/[^#0-9A-F]/g, '').slice(0, 7);
    setHexInput(cleaned);
    if (/^#[0-9A-F]{6}$/.test(cleaned)) {
      setSelectedHex(cleaned);
      setHsl(hexToHsl(cleaned));
      onPreviewColor(cleaned);
    } else if (/^[0-9A-F]{6}$/.test(cleaned)) {
      const withHash = `#${cleaned}`;
      setSelectedHex(withHash);
      setHsl(hexToHsl(withHash));
      onPreviewColor(withHash);
    }
  };

  const visibleCategories =
    activeCategory === 'all'
      ? COLOR_CATEGORIES
      : COLOR_CATEGORIES.filter((c) => c.id === activeCategory);

  const hueGradient =
    'linear-gradient(to right, #EF4444 0%, #F59E0B 17%, #84CC16 33%, #06B6D4 50%, #3B82F6 67%, #A855F7 83%, #EF4444 100%)';
  const satGradient = `linear-gradient(to right, ${hslToHex(hsl.h, 0, hsl.l)}, ${hslToHex(
    hsl.h,
    100,
    hsl.l
  )})`;
  const lightGradient = `linear-gradient(to right, #18130F 0%, ${hslToHex(
    hsl.h,
    hsl.s,
    50
  )} 50%, #FFFDF9 100%)`;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/72 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Seletor de ${title}`}
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onCancel();
      })}
    >
      <div className="w-full max-w-xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4 text-amber-800" />
            </div>
            <div className="min-w-0">
              <p className="text-[10.5px] font-bold uppercase tracking-wider text-amber-800">
                Paleta do Pet
              </p>
              <h3 className="font-display font-bold text-base text-[#2B2520] truncate">
                {title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={guard(onCancel)}
            aria-label="Cancelar seleção de cor"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/70 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div
          ref={bodyRef}
          className="flex-1 overflow-y-auto [overflow-anchor:none] p-4 sm:p-5 space-y-4"
        >
          {/* Live Pet Preview + Current Color + Optional HEX */}
          <div className="rounded-2xl bg-[#F3ECE1]/85 border border-[#E5DDD0] p-3.5 flex flex-col sm:flex-row items-center gap-4">
            <div className="shrink-0 flex flex-col items-center">
              <canvas
                ref={previewCanvasRef}
                className="w-[104px] h-[104px] block"
                aria-label="Prévia da cor no pet"
              />
            </div>

            <div className="flex-1 w-full space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-10 h-10 rounded-xl border-2 border-[#2B2520] shadow-xs shrink-0"
                    style={{ backgroundColor: selectedHex }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#6C6054]">Cor selecionada</p>
                    <p className="font-mono text-sm font-bold text-[#2B2520] tabular-nums">
                      {selectedHex}
                    </p>
                  </div>
                </div>

                {selectedHex.toLowerCase() !== safeInitial.toLowerCase() && (
                  <button
                    type="button"
                    onClick={guard(() => commitHex(safeInitial))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-[#EFE8DC] border border-[#DFD5C5] text-[11px] font-bold text-[#5C5044] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Original</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="pet-custom-hex-input"
                  className="text-[11px] font-bold text-[#5C5044] whitespace-nowrap"
                >
                  Código HEX
                </label>
                <input
                  id="pet-custom-hex-input"
                  type="text"
                  value={hexInput}
                  maxLength={7}
                  onChange={(e) => handleHexInputChange(e.target.value)}
                  onBlur={() => setHexInput(selectedHex)}
                  placeholder="#D97706"
                  className="w-28 bg-white border border-[#DFD5C5] rounded-xl px-2.5 py-1.5 font-mono text-xs font-bold text-[#2B2520] uppercase focus:outline-none focus:border-amber-600"
                />
                <span className="text-[10.5px] text-[#7A6E61] hidden sm:inline">
                  Opcional · atualiza na hora
                </span>
              </div>
            </div>
          </div>

          {/* Fine HSL Sliders */}
          <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 space-y-3">
            <p className="text-xs font-bold text-[#2B2520]">Ajuste Fino de Cor</p>

            <div className="space-y-2.5">
              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C5044] mb-1">
                  <span>Matiz</span>
                  <span className="tabular-nums font-bold text-[#2B2520]">{hsl.h}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  value={hsl.h}
                  aria-label="Matiz"
                  onChange={(e) => handleHslChange({ h: Number(e.target.value) })}
                  className={SLIDER_BASE_CLS}
                  style={{ background: hueGradient }}
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C5044] mb-1">
                  <span>Saturação</span>
                  <span className="tabular-nums font-bold text-[#2B2520]">{hsl.s}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={hsl.s}
                  aria-label="Saturação"
                  onChange={(e) => handleHslChange({ s: Number(e.target.value) })}
                  className={SLIDER_BASE_CLS}
                  style={{ background: satGradient }}
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C5044] mb-1">
                  <span>Luminosidade</span>
                  <span className="tabular-nums font-bold text-[#2B2520]">{hsl.l}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={95}
                  value={hsl.l}
                  aria-label="Luminosidade"
                  onChange={(e) => handleHslChange({ l: Number(e.target.value) })}
                  className={SLIDER_BASE_CLS}
                  style={{ background: lightGradient }}
                />
              </div>
            </div>
          </div>

          {/* Swatch Grid */}
          <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#2B2520]">Amostras Prontas</p>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={guard(() => setActiveCategory('all'))}
                  className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                    activeCategory === 'all'
                      ? 'bg-[#2B2520] text-[#FAF7F2]'
                      : 'bg-[#F5EFE6] text-[#5C5044] hover:bg-[#EFE8DC]'
                  }`}
                >
                  Todas
                </button>
                {COLOR_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={guard(() => setActiveCategory(cat.id))}
                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      activeCategory === cat.id
                        ? 'bg-[#2B2520] text-[#FAF7F2]'
                        : 'bg-[#F5EFE6] text-[#5C5044] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {visibleCategories.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  <p className="text-[11px] font-bold text-[#6C6054]">{cat.label}</p>
                  <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                    {cat.swatches.map((sw) => {
                      const active = selectedHex.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={`${cat.id}-${sw.hex}`}
                          type="button"
                          title={`${sw.name} (${sw.hex})`}
                          aria-label={`${cat.label}: ${sw.name}`}
                          onClick={guard(() => commitHex(sw.hex))}
                          className={`w-full aspect-square rounded-xl border transition-transform cursor-pointer flex items-center justify-center ${
                            active
                              ? 'border-[#2B2520] ring-2 ring-amber-500 scale-105'
                              : 'border-[#DFD5C5] hover:scale-105'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        >
                          {active && (
                            <Check
                              className={`w-3.5 h-3.5 ${
                                hexToHsl(sw.hex).l > 68 ? 'text-[#2B2520]' : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[#E5DDD0] bg-[#F5EFE6] grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={guard(onCancel)}
            className="px-4 py-2.5 rounded-xl border border-[#DFD5C5] bg-white hover:bg-[#EFE8DC] text-[#2B2520] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap text-center"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={guard(() => onApply(selectedHex))}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2B2520] hover:bg-[#3E352D] text-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>Aplicar Cor</span>
          </button>
        </div>
      </div>
    </div>
  );
};
