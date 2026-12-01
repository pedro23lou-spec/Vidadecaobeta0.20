import type {
  ArtworkEntry,
  MemoryTopicCategory,
  PetAppearance,
  PetGender,
  TimeOfDay,
} from '../types/game';
import type { SketchAnalysis } from './sketchAnalyzer';

interface ProceduralArtInput {
  petName: string;
  gender: PetGender;
  mood: string;
  timeOfDay: TimeOfDay;
  appearance: PetAppearance;
  previousTitles?: string[];
  isCollaborative?: boolean;
  sketchAnalysis?: SketchAnalysis | null;
  memoryInspiration?: {
    inspiredBy: string;
    category: MemoryTopicCategory;
    hintTopic: string;
  };
}

interface ProceduralArtOutput {
  title: string;
  explanation: string;
  svg: string;
  inspiredBy?: string;
  memoryCategory?: MemoryTopicCategory;
}

const PALETTES: Record<TimeOfDay, Array<{ skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string }>> = {
  day: [
    { skyTop: '#60A5FA', skyBot: '#DBEAFE', ground: '#4ADE80', accent: '#F59E0B', secondary: '#10B981', sun: '#FDE047' },
    { skyTop: '#38BDF8', skyBot: '#FEF3C7', ground: '#84CC16', accent: '#F97316', secondary: '#0EA5E9', sun: '#FEF08A' },
    { skyTop: '#7DD3FC', skyBot: '#FCE7F3', ground: '#34D399', accent: '#EC4899', secondary: '#6366F1', sun: '#FBBF24' },
  ],
  dusk: [
    { skyTop: '#7C3AED', skyBot: '#FDBA74', ground: '#365314', accent: '#F43F5E', secondary: '#FB923C', sun: '#FDE047' },
    { skyTop: '#BE185D', skyBot: '#FDE68A', ground: '#1E293B', accent: '#F97316', secondary: '#A855F7', sun: '#FED7AA' },
    { skyTop: '#312E81', skyBot: '#FB7185', ground: '#14532D', accent: '#FBBF24', secondary: '#C084FC', sun: '#FEF08A' },
  ],
  night: [
    { skyTop: '#0F172A', skyBot: '#312E81', ground: '#064E3B', accent: '#38BDF8', secondary: '#A78BFA', sun: '#FEF9C3' },
    { skyTop: '#1E1B4B', skyBot: '#4C1D95', ground: '#1E293B', accent: '#F472B6', secondary: '#60A5FA', sun: '#F8FAFC' },
    { skyTop: '#090D16', skyBot: '#1E3A8A', ground: '#14532D', accent: '#FBBF24', secondary: '#2DD4BF', sun: '#E2E8F0' },
  ],
};

function pick<T>(arr: readonly T[], seed: number): T {
  return arr[Math.abs(seed) % arr.length];
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildSceneLandscape(
  p: { skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string },
  seed: number,
  isNight: boolean
): string {
  const sunX = 48 + (seed % 104);
  const sunY = 44 + ((seed >> 3) % 34);
  const hillOffset = (seed % 26) - 13;
  const stars = isNight
    ? Array.from({ length: 12 }, (_, i) => {
        const sx = 16 + ((seed * (i + 3) * 37) % 168);
        const sy = 14 + ((seed * (i + 5) * 29) % 72);
        const r = i % 3 === 0 ? 1.8 : 1.1;
        return `<circle cx="${sx}" cy="${sy}" r="${r}" fill="#FEF9C3" opacity="${0.65 + (i % 3) * 0.12}"/>`;
      }).join('')
    : `<ellipse cx="${48 + (seed % 40)}" cy="42" rx="22" ry="9" fill="#FFFFFF" opacity="0.72"/><ellipse cx="${122 + (seed % 32)}" cy="54" rx="18" ry="8" fill="#FFFFFF" opacity="0.64"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.skyTop}"/>
        <stop offset="100%" stop-color="${p.skyBot}"/>
      </linearGradient>
    </defs>
    <rect width="200" height="200" fill="url(#sky)"/>
    ${stars}
    <circle cx="${sunX}" cy="${sunY}" r="18" fill="${p.sun}" opacity="0.95"/>
    <path d="M0 132 Q55 ${92 + hillOffset} 112 128 T200 120 L200 200 L0 200 Z" fill="${p.secondary}" opacity="0.78"/>
    <path d="M0 144 Q68 ${118 - hillOffset} 138 144 T200 138 L200 200 L0 200 Z" fill="${p.ground}"/>
    <ellipse cx="102" cy="176" rx="68" ry="18" fill="#38BDF8" opacity="0.65"/>
    <circle cx="42" cy="152" r="14" fill="${p.accent}" opacity="0.92"/>
    <rect x="40" y="156" width="4" height="16" fill="#78350F"/>
    <circle cx="158" cy="148" r="11" fill="#FDE047" opacity="0.9"/>
    <rect x="156" y="152" width="4" height="14" fill="#78350F"/>
  </svg>`;
}

function buildSceneCottage(
  p: { skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string },
  petColor: string,
  seed: number
): string {
  const houseX = 56 + (seed % 18);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs>
      <linearGradient id="csky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.skyTop}"/>
        <stop offset="100%" stop-color="${p.skyBot}"/>
      </linearGradient>
    </defs>
    <rect width="200" height="200" fill="url(#csky)"/>
    <circle cx="154" cy="44" r="16" fill="${p.sun}"/>
    <rect x="0" y="138" width="200" height="62" fill="${p.ground}"/>
    <rect x="${houseX}" y="94" width="76" height="54" rx="4" fill="#FFF7ED" stroke="#9A3412" stroke-width="2"/>
    <polygon points="${houseX - 8},96 ${houseX + 38},58 ${houseX + 84},96" fill="${p.accent}" stroke="#7C2D12" stroke-width="2"/>
    <rect x="${houseX + 28}" y="116" width="18" height="32" rx="2" fill="#92400E"/>
    <rect x="${houseX + 10}" y="108" width="14" height="14" rx="2" fill="#BAE6FD" stroke="#78350F" stroke-width="1.5"/>
    <rect x="${houseX + 52}" y="108" width="14" height="14" rx="2" fill="#FEF08A" stroke="#78350F" stroke-width="1.5"/>
    <circle cx="34" cy="144" r="12" fill="${petColor}" stroke="#2B2520" stroke-width="2"/>
    <circle cx="30" cy="142" r="2" fill="#1E293B"/>
    <circle cx="38" cy="142" r="2" fill="#1E293B"/>
    <circle cx="164" cy="156" r="5" fill="#F472B6"/>
    <circle cx="176" cy="162" r="4" fill="#FBBF24"/>
  </svg>`;
}

function buildSceneAbstract(
  p: { skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string },
  petColor: string,
  seed: number
): string {
  const rot = (seed % 35) - 17;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs>
      <linearGradient id="abg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${p.skyBot}"/>
        <stop offset="100%" stop-color="#FFFBEB"/>
      </linearGradient>
    </defs>
    <rect width="200" height="200" fill="url(#abg)"/>
    <circle cx="64" cy="72" r="42" fill="${p.accent}" opacity="0.72"/>
    <rect x="86" y="64" width="76" height="76" rx="16" fill="${p.secondary}" opacity="0.76" transform="rotate(${rot} 124 102)"/>
    <circle cx="132" cy="136" r="32" fill="${petColor}" opacity="0.86"/>
    <path d="M24 156 Q88 92 178 144" fill="none" stroke="${p.skyTop}" stroke-width="7" stroke-linecap="round"/>
    <circle cx="52" cy="144" r="10" fill="${p.sun}"/>
    <polygon points="100,26 112,50 88,50" fill="${p.ground}" opacity="0.85"/>
  </svg>`;
}

function buildSceneBotanical(
  p: { skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string },
  petColor: string,
  seed: number
): string {
  const petalColor = seed % 2 === 0 ? p.accent : petColor;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#FFFDF7"/>
    <rect x="12" y="12" width="176" height="176" rx="14" fill="${p.skyBot}" opacity="0.45"/>
    <rect x="74" y="124" width="52" height="50" rx="10" fill="#D97706"/>
    <rect x="68" y="118" width="64" height="10" rx="4" fill="#B45309"/>
    <path d="M100 118 Q96 86 100 58" fill="none" stroke="#15803D" stroke-width="5" stroke-linecap="round"/>
    <path d="M100 98 Q74 82 68 96 Q82 108 100 98 Z" fill="#22C55E"/>
    <path d="M100 92 Q126 76 132 90 Q118 104 100 92 Z" fill="#16A34A"/>
    <circle cx="100" cy="46" r="13" fill="${petalColor}"/>
    <circle cx="84" cy="58" r="13" fill="${petalColor}"/>
    <circle cx="116" cy="58" r="13" fill="${petalColor}"/>
    <circle cx="90" cy="74" r="13" fill="${petalColor}"/>
    <circle cx="110" cy="74" r="13" fill="${petalColor}"/>
    <circle cx="100" cy="60" r="10" fill="${p.sun}"/>
  </svg>`;
}

function buildSceneCosmic(
  p: { skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string },
  petColor: string,
  seed: number
): string {
  const cx = 85 + (seed % 30);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <defs>
      <radialGradient id="neb" cx="50%" cy="45%" r="60%">
        <stop offset="0%" stop-color="${p.secondary}"/>
        <stop offset="100%" stop-color="#0F172A"/>
      </radialGradient>
    </defs>
    <rect width="200" height="200" fill="url(#neb)"/>
    <circle cx="32" cy="34" r="1.6" fill="#FEF9C3"/>
    <circle cx="164" cy="46" r="2" fill="#BAE6FD"/>
    <circle cx="48" cy="154" r="1.8" fill="#FDE047"/>
    <circle cx="152" cy="148" r="1.5" fill="#FBCFE8"/>
    <circle cx="112" cy="28" r="1.4" fill="#FFFFFF"/>
    <circle cx="${cx}" cy="98" r="34" fill="${petColor}"/>
    <ellipse cx="${cx}" cy="100" rx="62" ry="15" fill="none" stroke="${p.accent}" stroke-width="5" transform="rotate(-16 ${cx} 100)"/>
    <circle cx="150" cy="58" r="12" fill="${p.sun}" opacity="0.9"/>
  </svg>`;
}

function buildSceneKitchenStudy(
  p: { skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string },
  petColor: string,
  seed: number
): string {
  const fruitColor = seed % 2 === 0 ? '#EF4444' : '#F59E0B';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect width="200" height="200" fill="#FFFBF2"/>
    <rect x="0" y="132" width="200" height="68" fill="#D6B58E"/>
    <rect x="26" y="24" width="66" height="58" rx="6" fill="${p.skyBot}" stroke="#92400E" stroke-width="2"/>
    <line x1="59" y1="24" x2="59" y2="82" stroke="#92400E" stroke-width="1.5"/>
    <line x1="26" y1="53" x2="92" y2="53" stroke="#92400E" stroke-width="1.5"/>
    <ellipse cx="104" cy="146" rx="46" ry="12" fill="#FEF3C7" stroke="#B45309" stroke-width="1.5"/>
    <circle cx="94" cy="134" r="12" fill="${fruitColor}"/>
    <circle cx="114" cy="136" r="10" fill="#84CC16"/>
    <rect x="136" y="108" width="28" height="32" rx="6" fill="${p.accent}"/>
    <path d="M164 114 Q175 114 175 124 Q175 134 164 134" fill="none" stroke="${p.accent}" stroke-width="3.5"/>
    <path d="M144 98 Q140 88 148 80" fill="none" stroke="${p.secondary}" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="44" cy="136" r="11" fill="${petColor}" opacity="0.88"/>
  </svg>`;
}

function buildCollaborativeOverlay(
  p: { skyTop: string; skyBot: string; ground: string; accent: string; secondary: string; sun: string },
  petColor: string,
  seed: number,
  analysis?: SketchAnalysis | null,
  timeOfDay: TimeOfDay = 'day'
): string {
  const theme = analysis?.theme ?? 'abstract';
  const sunX = Math.max(24, Math.min(176, analysis?.sunSpot?.x ?? 150));
  const sunY = Math.max(22, Math.min(92, analysis?.sunSpot?.y ?? 40));
  const waterY = Math.max(94, Math.min(166, analysis?.waterTopY ?? 128));
  const cx = Math.max(36, Math.min(164, analysis?.focusCenter?.x ?? 100));
  const cy = Math.max(36, Math.min(164, analysis?.focusCenter?.y ?? 100));
  const cloudX = sunX > 100 ? 44 : 146;
  const gullX = sunX > 100 ? 78 : 118;

  const sunRays = [0, 45, 90, 135, 180, 225, 270, 315]
    .map((deg) => {
      const rad = (deg * Math.PI) / 180;
      const x1 = (sunX + Math.cos(rad) * 20).toFixed(1);
      const y1 = (sunY + Math.sin(rad) * 20).toFixed(1);
      const x2 = (sunX + Math.cos(rad) * 29).toFixed(1);
      const y2 = (sunY + Math.sin(rad) * 29).toFixed(1);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round" opacity="0.72"/>`;
    })
    .join('');

  if (theme === 'sun_sea') {
    const reflY1 = Math.min(186, waterY + 14);
    const reflY2 = Math.min(190, waterY + 28);
    const foamY = Math.min(184, waterY + 8);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <circle cx="${sunX}" cy="${sunY}" r="23" fill="#FDE047" opacity="0.22"/>
      ${sunRays}
      <g opacity="0.78">
        <ellipse cx="${cloudX}" cy="34" rx="18" ry="7" fill="#BAE6FD"/>
        <ellipse cx="${cloudX + 10}" cy="30" rx="11" ry="6" fill="#E0F2FE"/>
      </g>
      <path d="M${gullX - 10} ${sunY + 16} Q${gullX - 5} ${sunY + 11} ${gullX} ${sunY + 16} Q${gullX + 5} ${sunY + 11} ${gullX + 10} ${sunY + 16}" fill="none" stroke="#334155" stroke-width="1.8" stroke-linecap="round" opacity="0.75"/>
      <path d="M${gullX + 18} ${sunY + 25} Q${gullX + 22} ${sunY + 21} ${gullX + 26} ${sunY + 25} Q${gullX + 30} ${sunY + 21} ${gullX + 34} ${sunY + 25}" fill="none" stroke="#475569" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
      <line x1="${sunX - 16}" y1="${reflY1}" x2="${sunX + 16}" y2="${reflY1}" stroke="#FACC15" stroke-width="2.6" stroke-linecap="round" opacity="0.72"/>
      <line x1="${sunX - 10}" y1="${reflY2}" x2="${sunX + 10}" y2="${reflY2}" stroke="#FDE047" stroke-width="2.2" stroke-linecap="round" opacity="0.68"/>
      <path d="M18 ${foamY} Q44 ${foamY - 5} 70 ${foamY} T122 ${foamY} T178 ${foamY}" fill="none" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round" opacity="0.68"/>
    </svg>`;
  }

  if (theme === 'sea') {
    const foamY = Math.min(182, waterY + 12);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <g opacity="0.75">
        <ellipse cx="48" cy="36" rx="18" ry="7" fill="#BAE6FD"/>
        <ellipse cx="144" cy="44" rx="16" ry="6.5" fill="#E0F2FE"/>
      </g>
      <path d="M84 48 Q89 43 94 48 Q99 43 104 48" fill="none" stroke="#334155" stroke-width="1.8" stroke-linecap="round" opacity="0.72"/>
      <path d="M108 58 Q112 54 116 58 Q120 54 124 58" fill="none" stroke="#475569" stroke-width="1.5" stroke-linecap="round" opacity="0.65"/>
      <path d="M16 ${foamY} Q46 ${foamY - 6} 76 ${foamY} T136 ${foamY} T184 ${foamY}" fill="none" stroke="#38BDF8" stroke-width="2.5" stroke-linecap="round" opacity="0.72"/>
      <path d="M28 ${Math.min(190, foamY + 18)} Q60 ${foamY + 13} 94 ${Math.min(190, foamY + 18)} T168 ${Math.min(190, foamY + 18)}" fill="none" stroke="#0284C7" stroke-width="2.2" stroke-linecap="round" opacity="0.58"/>
    </svg>`;
  }

  if (theme === 'sun_sky') {
    const baseY = Math.min(180, Math.max(146, analysis?.horizonY ?? 164));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <circle cx="${sunX}" cy="${sunY}" r="24" fill="#FDE047" opacity="0.22"/>
      ${sunRays}
      <ellipse cx="${cloudX}" cy="42" rx="20" ry="7.5" fill="#BAE6FD" opacity="0.76"/>
      <ellipse cx="${cloudX + 12}" cy="37" rx="12" ry="6" fill="#E0F2FE" opacity="0.8"/>
      <path d="M${gullX - 9} ${sunY + 18} Q${gullX - 4} ${sunY + 13} ${gullX + 1} ${sunY + 18} Q${gullX + 6} ${sunY + 13} ${gullX + 11} ${sunY + 18}" fill="none" stroke="#475569" stroke-width="1.7" stroke-linecap="round" opacity="0.72"/>
      <path d="M16 ${baseY + 8} Q68 ${baseY - 2} 124 ${baseY + 6} T184 ${baseY + 4}" fill="none" stroke="#22C55E" stroke-width="2.6" stroke-linecap="round" opacity="0.58"/>
    </svg>`;
  }

  if (theme === 'house') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <circle cx="158" cy="34" r="11" fill="${timeOfDay === 'night' ? '#FEF9C3' : '#FACC15'}" opacity="0.78"/>
      <circle cx="${Math.min(160, cx + 22)}" cy="42" r="5" fill="#CBD5E1" opacity="0.65"/>
      <circle cx="${Math.min(168, cx + 28)}" cy="31" r="6.5" fill="#E2E8F0" opacity="0.62"/>
      <path d="M18 172 Q58 164 100 172 T184 168" fill="none" stroke="#16A34A" stroke-width="3" stroke-linecap="round" opacity="0.65"/>
      <circle cx="34" cy="166" r="4" fill="#F472B6" opacity="0.85"/>
      <circle cx="166" cy="164" r="4" fill="#FBBF24" opacity="0.85"/>
    </svg>`;
  }

  if (theme === 'heart_warm') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <circle cx="${cx}" cy="${cy}" r="54" fill="none" stroke="#FB7185" stroke-width="2" stroke-dasharray="6 6" opacity="0.48"/>
      <circle cx="34" cy="38" r="5" fill="#F472B6" opacity="0.78"/>
      <circle cx="166" cy="40" r="4.5" fill="#FBBF24" opacity="0.78"/>
      <circle cx="38" cy="162" r="4.5" fill="#FBBF24" opacity="0.75"/>
      <circle cx="162" cy="158" r="5" fill="#FB7185" opacity="0.75"/>
      <path d="M28 96 L32 88 L36 96 L44 100 L36 104 L32 112 L28 104 L20 100 Z" fill="#F59E0B" opacity="0.68"/>
      <path d="M168 92 L171 86 L174 92 L180 95 L174 98 L171 104 L168 98 L162 95 Z" fill="#EC4899" opacity="0.68"/>
    </svg>`;
  }

  if (theme === 'floral') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <circle cx="162" cy="34" r="10" fill="#FACC15" opacity="0.72"/>
      <path d="M24 166 Q44 152 60 166" fill="none" stroke="#22C55E" stroke-width="2.5" stroke-linecap="round" opacity="0.72"/>
      <path d="M140 164 Q158 150 176 164" fill="none" stroke="#16A34A" stroke-width="2.5" stroke-linecap="round" opacity="0.72"/>
      <circle cx="36" cy="54" r="3.5" fill="#FBBF24" opacity="0.82"/>
      <circle cx="43" cy="52" r="3" fill="#BAE6FD" opacity="0.8"/>
      <circle cx="152" cy="142" r="4" fill="#F472B6" opacity="0.75"/>
    </svg>`;
  }

  if (theme === 'night_sky') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <circle cx="32" cy="30" r="2.6" fill="#FACC15" opacity="0.88"/>
      <circle cx="76" cy="24" r="2" fill="#38BDF8" opacity="0.82"/>
      <circle cx="146" cy="32" r="2.8" fill="#FDE047" opacity="0.88"/>
      <circle cx="168" cy="64" r="2.2" fill="#A78BFA" opacity="0.8"/>
      <circle cx="38" cy="148" r="2.6" fill="#FDE047" opacity="0.76"/>
      <circle cx="158" cy="154" r="2.4" fill="#38BDF8" opacity="0.76"/>
    </svg>`;
  }

  if (theme === 'landscape') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
      <ellipse cx="48" cy="36" rx="18" ry="6.5" fill="#BAE6FD" opacity="0.76"/>
      <ellipse cx="146" cy="44" rx="16" ry="6" fill="#E0F2FE" opacity="0.72"/>
      <path d="M84 44 Q89 39 94 44 Q99 39 104 44" fill="none" stroke="#334155" stroke-width="1.6" stroke-linecap="round" opacity="0.68"/>
      <path d="M18 176 Q64 166 112 174 T184 170" fill="none" stroke="${p.secondary}" stroke-width="2.6" stroke-linecap="round" opacity="0.65"/>
    </svg>`;
  }

  const star1X = 24 + (seed % 32);
  const star2X = 152 + ((seed >> 2) % 28);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
    <rect x="8" y="8" width="184" height="184" rx="12" fill="none" stroke="${p.accent}" stroke-width="2.5" stroke-dasharray="10 6" opacity="0.58"/>
    <circle cx="${star1X}" cy="28" r="5.5" fill="${p.sun}" opacity="0.78"/>
    <circle cx="${star2X}" cy="34" r="4.5" fill="${p.secondary}" opacity="0.75"/>
    <path d="M20 170 Q62 154 106 168 T180 162" fill="none" stroke="${p.accent}" stroke-width="2.8" stroke-linecap="round" opacity="0.68"/>
    <circle cx="34" cy="164" r="5" fill="${petColor}" opacity="0.78"/>
  </svg>`;
}

function buildCollabCopyFromAnalysis(
  analysis: SketchAnalysis,
  mood: string
): { title: string; explanation: string } {
  const details = analysis.detectedElements.join(' e ');
  switch (analysis.theme) {
    case 'sun_sea':
      return {
        title: 'Parceria: Sol e Ondas no Mar',
        explanation: `Vi ${details || 'o sol e as ondas do mar'} no seu esboço e completei com raios dourados, nuvens, gaivotas e reflexo na água (${mood})!`,
      };
    case 'sea':
      return {
        title: 'Parceria: Brisa e Ondas do Mar',
        explanation: `Segui as ondas azuis que você desenhou e acrescentei espuma do mar, nuvens suaves e gaivotas no céu (${mood})!`,
      };
    case 'sun_sky':
      return {
        title: 'Parceria: Dia de Sol no Céu',
        explanation: `Mantive o sol que você desenhou em destaque, somando raios luminosos, nuvens leves e linha de horizonte (${mood})!`,
      };
    case 'house':
      return {
        title: 'Parceria: Casinha Aconchegante',
        explanation: `Continuei a casinha do seu esboço com fumacinha na chaminé, céu iluminado e florzinhas no jardim (${mood})!`,
      };
    case 'heart_warm':
      return {
        title: 'Parceria: Traço Cheio de Carinho',
        explanation: `Completei o destaque vermelho do seu desenho com brilhos delicados e moldura afetuosa ao redor (${mood})!`,
      };
    case 'floral':
      return {
        title: 'Parceria: Jardim Florido',
        explanation: `Combinei com os traços botânicos do seu esboço adicionando folhinhas, luz solar e pontinhos de jardim (${mood})!`,
      };
    case 'night_sky':
      return {
        title: 'Parceria: Céu Estrelado',
        explanation: `Realcei a cena noturna do seu desenho com pequenas estrelas e brilhos pelo céu (${mood})!`,
      };
    case 'landscape':
      return {
        title: 'Parceria: Paisagem ao Ar Livre',
        explanation: `Acompanhei a composição de paisagem do seu esboço acrescentando nuvens, passarinhos e detalhes no horizonte (${mood})!`,
      };
    default: {
      const colorDesc =
        analysis.dominantColors.length > 0
          ? ` nas cores ${analysis.dominantColors.slice(0, 3).join(', ')}`
          : '';
      return {
        title: 'Parceria: Composição Criativa',
        explanation: `Preservei seus traços originais${colorDesc} e adicionei detalhes harmônicos e assinatura embaixo (${mood})!`,
      };
    }
  }
}

export function composeCollaborativeSvg(
  sketchBase64: string,
  petOverlaySvg: string,
  petName: string
): string {
  const cleanB64 = sketchBase64.replace(/^data:image\/[^;]+;base64,/i, '').replace(/[^A-Za-z0-9+/=]/g, '');
  const inner = petOverlaySvg
    .replace(/^[\s\S]*?<svg[^>]*>/i, '')
    .replace(/<\/svg>[\s\S]*$/i, '')
    // Strip opaque full-canvas background rects so the player's sketch underneath always remains visible
    .replace(/<rect\b[^>]*(?:width\s*=\s*["'](?:200|100%)["'][^>]*height\s*=\s*["'](?:200|100%)["']|height\s*=\s*["'](?:200|100%)["'][^>]*width\s*=\s*["'](?:200|100%)["'])[^>]*\/?>/gi, '')
    .trim();
  const safePetName = petName.replace(/[<>&"]/g, '').slice(0, 18) || 'Pet';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect width="200" height="200" fill="#FFFDF9"/>
  <image href="data:image/png;base64,${cleanB64}" x="0" y="0" width="200" height="200" preserveAspectRatio="none"/>
  <g opacity="0.92">${inner}</g>
  <text x="191" y="191" text-anchor="end" font-size="10" font-weight="700" font-family="sans-serif" fill="#334155" opacity="0.85">~ ${safePetName}</text>
</svg>`;
}

export function generateProceduralPainting(input: ProceduralArtInput): ProceduralArtOutput {
  const salt = `${input.petName}-${input.mood}-${input.timeOfDay}-${Date.now()}-${Math.random()}`;
  const seed = hashSeed(salt);
  const palettes = PALETTES[input.timeOfDay] ?? PALETTES.day;
  const palette = pick(palettes, seed);
  const petColor = input.appearance.primaryColor || '#F59E0B';
  const prevSet = new Set((input.previousTitles ?? []).map((t) => t.toLowerCase()));

  const mem = input.memoryInspiration;
  const memLabel = mem?.inspiredBy;
  const memSuffix = mem
    ? ` (lembrança: ${mem.hintTopic.slice(0, 56)})`
    : '';

  const themes: Array<{
    cats: MemoryTopicCategory[];
    title: string;
    explanation: string;
    build: () => string;
  }> = [
    {
      cats: ['lago', 'rotina'],
      title: input.timeOfDay === 'night' ? 'Lago Sob as Estrelas' : input.timeOfDay === 'dusk' ? 'Horizonte Dourado' : 'Manhã no Jardim e Lago',
      explanation: `Misturei minhas cores favoritas lembrando do nosso quintal${memSuffix} (${input.mood}).`,
      build: () => buildSceneLandscape(palette, seed, input.timeOfDay === 'night'),
    },
    {
      cats: ['rotina', 'contas', 'limpeza'],
      title: 'Nosso Cantinho Aconchegante',
      explanation: `Desenhei nossa casinha e eu ${input.gender === 'feminino' ? 'sentadinha' : 'sentadinho'} pensando no que observei hoje${memSuffix}!`,
      build: () => buildSceneCottage(palette, petColor, seed),
    },
    {
      cats: ['humor', 'arte'],
      title: 'Ritmo das Cores',
      explanation: `Deixei a pata guiar o pincel misturando sentimentos e lembranças${memSuffix}!`,
      build: () => buildSceneAbstract(palette, petColor, seed),
    },
    {
      cats: ['plantas'],
      title: 'Girassol no Vaso de Barro',
      explanation: `Observei as plantinhas com calma e pintei cada pétala treinando traço e luz${memSuffix}.`,
      build: () => buildSceneBotanical(palette, petColor, seed),
    },
    {
      cats: ['pesquisa'],
      title: 'Planeta Caramelo em Órbita',
      explanation: `Uma curiosidade puxou a outra até eu imaginar um pedacinho do universo no papel${memSuffix}.`,
      build: () => buildSceneCosmic(palette, petColor, seed),
    },
    {
      cats: ['comida', 'limpeza', 'contas'],
      title: 'Natureza-Morta da Cozinha',
      explanation: `Pintei a mesa da casa com frutinhas e caneca quentinha a partir do que notei hoje${memSuffix}.`,
      build: () => buildSceneKitchenStudy(palette, petColor, seed),
    },
  ];

  const categoryMatches = mem
    ? themes.filter((t) => t.cats.includes(mem.category) && !prevSet.has(t.title.toLowerCase()))
    : [];
  const available = themes.filter((t) => !prevSet.has(t.title.toLowerCase()));
  const pool =
    categoryMatches.length > 0
      ? categoryMatches
      : available.length > 0
        ? available
        : themes;
  const chosen = pick(pool, seed >> 2);

  if (input.isCollaborative) {
    if (input.sketchAnalysis) {
      const copy = buildCollabCopyFromAnalysis(input.sketchAnalysis, input.mood);
      return {
        title: copy.title,
        explanation: copy.explanation,
        svg: buildCollaborativeOverlay(palette, petColor, seed, input.sketchAnalysis, input.timeOfDay),
      };
    }
    return {
      title: `Parceria: ${chosen.title}`,
      explanation: `Mantive seu esboço original no cavalete, adicionei detalhes e assinei embaixo (${input.mood})!`,
      svg: buildCollaborativeOverlay(palette, petColor, seed, null, input.timeOfDay),
    };
  }

  return {
    title: chosen.title,
    explanation: chosen.explanation,
    svg: chosen.build(),
    inspiredBy: memLabel,
    memoryCategory: mem?.category,
  };
}

export function getArtworkSellPrice(art: ArtworkEntry, criatividadeLevel: number): number {
  const base = art.isCollaborative ? 42 : 28;
  const levelBonus = Math.max(0, criatividadeLevel - 1) * 8;
  return base + levelBonus;
}
