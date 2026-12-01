export type SketchTheme =
  | 'sun_sea'
  | 'sea'
  | 'sun_sky'
  | 'house'
  | 'heart_warm'
  | 'floral'
  | 'night_sky'
  | 'landscape'
  | 'abstract';

export interface SketchPoint {
  x: number;
  y: number;
}

export interface SketchAnalysis {
  theme: SketchTheme;
  summary: string;
  detectedElements: string[];
  dominantColors: string[];
  sunSpot: SketchPoint | null;
  waterTopY: number | null;
  horizonY: number | null;
  focusCenter: SketchPoint;
  topCoverage: number;
  midCoverage: number;
  botCoverage: number;
}

type ColorBucket = 'yellow' | 'blue' | 'red' | 'green' | 'black' | 'other';

interface BucketStats {
  count: number;
  sumX: number;
  sumY: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

function emptyStats(): BucketStats {
  return {
    count: 0,
    sumX: 0,
    sumY: 0,
    minX: Infinity,
    maxX: -Infinity,
    minY: Infinity,
    maxY: -Infinity,
  };
}

function addSample(stats: BucketStats, svgX: number, svgY: number): void {
  stats.count += 1;
  stats.sumX += svgX;
  stats.sumY += svgY;
  if (svgX < stats.minX) stats.minX = svgX;
  if (svgX > stats.maxX) stats.maxX = svgX;
  if (svgY < stats.minY) stats.minY = svgY;
  if (svgY > stats.maxY) stats.maxY = svgY;
}

function classifyRgb(r: number, g: number, b: number, a: number): ColorBucket | null {
  if (a < 32) return null;
  if (r > 238 && g > 238 && b > 238) return null; // White background

  if (r >= 170 && g >= 110 && b <= 140 && r - b >= 50) return 'yellow';
  if (b >= 125 && b >= r + 32 && b >= g + 10) return 'blue';
  if (r >= 140 && r >= g + 42 && r >= b + 42) return 'red';
  if (g >= 115 && g >= r + 22 && g >= b + 22) return 'green';
  if (r < 95 && g < 95 && b < 95) return 'black';
  return 'other';
}

export function analyzeSketchPixels(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): SketchAnalysis {
  const GRID = 80;
  const stepX = Math.max(1, width / GRID);
  const stepY = Math.max(1, height / GRID);

  const all = emptyStats();
  const byColor: Record<ColorBucket, BucketStats> = {
    yellow: emptyStats(),
    blue: emptyStats(),
    red: emptyStats(),
    green: emptyStats(),
    black: emptyStats(),
    other: emptyStats(),
  };

  const topYellow = emptyStats();
  const topBlue = emptyStats();
  const lowBlue = emptyStats();
  const midRed = emptyStats();
  const topRed = emptyStats();
  const lowAny = emptyStats();

  let topCount = 0;
  let midCount = 0;
  let botCount = 0;

  // Per-column average Y of lower blue/black strokes to detect wave undulations
  const colBlueSumY = new Float32Array(GRID);
  const colBlueCount = new Uint16Array(GRID);

  for (let gy = 0; gy < GRID; gy++) {
    const py = Math.min(height - 1, Math.floor((gy + 0.5) * stepY));
    const svgY = ((gy + 0.5) / GRID) * 200;
    const band = svgY < 76 ? 'top' : svgY < 130 ? 'mid' : 'bot';

    for (let gx = 0; gx < GRID; gx++) {
      const px = Math.min(width - 1, Math.floor((gx + 0.5) * stepX));
      const idx = (py * width + px) * 4;
      const bucket = classifyRgb(rgba[idx], rgba[idx + 1], rgba[idx + 2], rgba[idx + 3]);
      if (!bucket) continue;

      const svgX = ((gx + 0.5) / GRID) * 200;
      addSample(all, svgX, svgY);
      addSample(byColor[bucket], svgX, svgY);

      if (band === 'top') topCount += 1;
      else if (band === 'mid') midCount += 1;
      else botCount += 1;

      if (svgY >= 104) {
        addSample(lowAny, svgX, svgY);
      }

      if (bucket === 'yellow' && svgY < 105) {
        addSample(topYellow, svgX, svgY);
      }
      if (bucket === 'blue') {
        if (svgY < 86) addSample(topBlue, svgX, svgY);
        if (svgY >= 82) {
          addSample(lowBlue, svgX, svgY);
          colBlueSumY[gx] += svgY;
          colBlueCount[gx] += 1;
        }
      }
      if (bucket === 'red') {
        if (svgY < 85) addSample(topRed, svgX, svgY);
        else addSample(midRed, svgX, svgY);
      }
    }
  }

  const totalCells = GRID * GRID;
  const totalStrokes = Math.max(1, all.count);
  const topCoverage = topCount / totalCells;
  const midCoverage = midCount / totalCells;
  const botCoverage = botCount / totalCells;

  const focusCenter: SketchPoint =
    all.count > 0
      ? {
          x: Math.round(all.sumX / all.count),
          y: Math.round(all.sumY / all.count),
        }
      : { x: 100, y: 100 };

  const dominantColorList: Array<{ label: string; count: number }> = [
    { label: 'amarelo', count: byColor.yellow.count },
    { label: 'azul', count: byColor.blue.count },
    { label: 'vermelho', count: byColor.red.count },
    { label: 'verde', count: byColor.green.count },
    { label: 'preto', count: byColor.black.count },
  ]
    .filter((c) => c.count >= Math.max(4, totalStrokes * 0.04))
    .sort((a, b) => b.count - a.count);

  const dominantColors = dominantColorList.map((c) => c.label);

  const sunSpot: SketchPoint | null =
    topYellow.count >= 6
      ? {
          x: Math.round(topYellow.sumX / topYellow.count),
          y: Math.round(topYellow.sumY / topYellow.count),
        }
      : null;

  const lowBlueSpan = lowBlue.count > 0 ? (lowBlue.maxX - lowBlue.minX) / 200 : 0;
  const lowAnySpan = lowAny.count > 0 ? (lowAny.maxX - lowAny.minX) / 200 : 0;

  // Measure wave-like vertical variation across columns for blue lower band
  let waveOscillations = 0;
  let prevColY: number | null = null;
  let prevDir = 0;
  for (let gx = 0; gx < GRID; gx++) {
    if (colBlueCount[gx] === 0) continue;
    const cy = colBlueSumY[gx] / colBlueCount[gx];
    if (prevColY !== null) {
      const diff = cy - prevColY;
      if (Math.abs(diff) >= 2.2) {
        const dir = diff > 0 ? 1 : -1;
        if (prevDir !== 0 && dir !== prevDir) {
          waveOscillations += 1;
        }
        prevDir = dir;
        prevColY = cy;
      }
    } else {
      prevColY = cy;
    }
  }

  const hasSeaBlue =
    (lowBlue.count >= 12 && lowBlueSpan >= 0.28) ||
    (byColor.blue.count >= 16 && lowBlue.count >= 8 && waveOscillations >= 1);
  const waterTopY: number | null = hasSeaBlue
    ? Math.max(84, Math.min(168, Math.round(lowBlue.minY)))
    : null;
  const horizonY: number | null =
    waterTopY ?? (lowAny.count >= 14 && lowAnySpan >= 0.42 ? Math.round(lowAny.minY) : null);

  const hasWarmSunsetHorizon =
    topRed.count >= 6 && topYellow.count >= 5 && lowBlue.count >= 8;

  // Determine theme & detected elements faithfully
  let theme: SketchTheme = 'abstract';
  const detectedElements: string[] = [];

  if ((sunSpot && hasSeaBlue) || hasWarmSunsetHorizon) {
    theme = 'sun_sea';
    if (sunSpot) {
      const side = sunSpot.x < 72 ? 'à esquerda' : sunSpot.x > 128 ? 'à direita' : 'no alto';
      detectedElements.push(`sol amarelo ${side}`);
    }
    if (hasWarmSunsetHorizon && !sunSpot) {
      detectedElements.push('luz dourada/avermelhada no horizonte');
    }
    detectedElements.push(waveOscillations >= 1 ? 'mar azul com ondas na base' : 'mar/água azul na parte inferior');
    if (topBlue.count >= 8) detectedElements.push('traços de céu/nuvens no topo');
  } else if (hasSeaBlue) {
    theme = 'sea';
    detectedElements.push(waveOscillations >= 1 ? 'ondas azuis do mar' : 'faixa de água/mar azul');
    if (topBlue.count >= 8) detectedElements.push('céu azul no alto');
    if (byColor.black.count >= 8) detectedElements.push('contornos de horizonte ou barco');
  } else if (sunSpot) {
    theme = 'sun_sky';
    const side = sunSpot.x < 72 ? 'à esquerda' : sunSpot.x > 128 ? 'à direita' : 'no centro';
    detectedElements.push(`sol amarelo ${side}`);
    if (topBlue.count >= 6) detectedElements.push('nuvens ou céu azul');
    if (lowAny.count >= 10 && lowAnySpan >= 0.35) {
      detectedElements.push('linha de solo ou paisagem na base');
    }
  } else if (
    byColor.red.count >= totalStrokes * 0.42 &&
    midRed.count + topRed.count >= 10 &&
    lowBlue.count < 8 &&
    lowAnySpan < 0.65
  ) {
    theme = 'heart_warm';
    detectedElements.push('forma central em vermelho vibrante');
  } else if (
    byColor.green.count >= 8 ||
    (byColor.yellow.count >= 6 && byColor.red.count >= 6 && midCount >= topCount && lowBlue.count < 8)
  ) {
    theme = 'floral';
    detectedElements.push('flores ou elementos botânicos no centro');
  } else if (
    topRed.count + midRed.count >= 10 &&
    byColor.black.count >= 10 &&
    byColor.red.minY < byColor.black.maxY &&
    midCount >= 8 &&
    lowBlue.count < 8
  ) {
    theme = 'house';
    detectedElements.push('estrutura central com telhado/paredes');
  } else if (
    byColor.black.count >= totalStrokes * 0.55 &&
    topCount > botCount * 1.15 &&
    byColor.yellow.count > 0 &&
    byColor.yellow.count <= 14
  ) {
    theme = 'night_sky';
    detectedElements.push('céu noturno com pontos brilhantes');
  } else if (lowAny.count >= 14 && lowAnySpan >= 0.42) {
    theme = 'landscape';
    detectedElements.push('linha de horizonte e paisagem aberta');
    if (topCount >= 8) detectedElements.push('elementos no céu/topo');
  } else {
    theme = 'abstract';
    if (dominantColors.length > 0) {
      detectedElements.push(`traços livres em ${dominantColors.slice(0, 3).join(', ')}`);
    } else {
      detectedElements.push('traços expressivos livres');
    }
  }

  const summaryByTheme: Record<SketchTheme, string> = {
    sun_sea: `Esboço de sol${sunSpot ? ` (posição aproximada x=${sunSpot.x}, y=${sunSpot.y} em 200x200)` : ''} acima de um mar azul${waterTopY ? ` a partir de y=${waterTopY}` : ''} com ondas.`,
    sea: `Esboço focado em mar/água azul com ondas na parte inferior${waterTopY ? ` (a partir de y=${waterTopY})` : ''}.`,
    sun_sky: `Esboço com sol amarelo no alto${sunSpot ? ` (x=${sunSpot.x}, y=${sunSpot.y})` : ''} e elementos de céu/horizonte.`,
    house: `Esboço com estrutura de casinha/edificação no centro do quadro (${dominantColors.join(', ') || 'traços escuros'}).`,
    heart_warm: `Esboço afetivo centralizado com formas em vermelho vibrante.`,
    floral: `Esboço botânico/floral com pétalas ou folhagens na região central.`,
    night_sky: `Esboço de cena noturna com traços escuros e brilhos no alto.`,
    landscape: `Esboço de paisagem com linha de horizonte/solo na parte inferior e composição superior.`,
    abstract: `Esboço livre usando ${dominantColors.length > 0 ? dominantColors.join(', ') : 'traços escuros'}, concentrado próximo a (${focusCenter.x}, ${focusCenter.y}).`,
  };

  return {
    theme,
    summary: summaryByTheme[theme],
    detectedElements,
    dominantColors,
    sunSpot,
    waterTopY,
    horizonY,
    focusCenter,
    topCoverage,
    midCoverage,
    botCoverage,
  };
}

export function analyzeSketchCanvas(canvas: HTMLCanvasElement): SketchAnalysis {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return analyzeSketchPixels(new Uint8ClampedArray(0), 1, 1);
  }
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return analyzeSketchPixels(img.data, canvas.width, canvas.height);
}

export async function analyzeSketchBase64(imageBase64: string): Promise<SketchAnalysis | null> {
  const clean = imageBase64.replace(/^data:image\/[^;]+;base64,/i, '').trim();
  if (!clean || typeof Image === 'undefined' || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const data = ctx.getImageData(0, 0, size, size);
        resolve(analyzeSketchPixels(data.data, size, size));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/png;base64,${clean}`;
  });
}
