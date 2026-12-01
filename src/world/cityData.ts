import type { QuickGigId, Vec2 } from '../types/game';

export type CityWorkContext =
  | 'all'
  | 'mercado'
  | 'loja_instrumentos'
  | 'prefeitura'
  | 'laboratorio';

export interface CityHouse {
  id: string;
  number: string;
  label: string;
  isPlayerHouse: boolean;
  ownerType: 'player' | 'npc' | 'friend_slot';
  friendSlotIndex?: number;
  sizeVariant: 'terrea' | 'sobrado' | 'mansao';
  sizeLabel: string;
  maxCapacity: 1 | 2 | 3;
  roofColor: string;
  facadeColor: string;
  trimColor: string;
  x: number;
  y: number;
  doorX: number;
  doorY: number;
  hint: string;
}

export interface CityLandmark {
  id:
    | 'mercado'
    | 'cafeteria'
    | 'loja_moveis'
    | 'parque'
    | 'loja_instrumentos'
    | 'prefeitura'
    | 'laboratorio';
  emoji: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  x: number;
  y: number;
  doorX: number;
  doorY: number;
  accentColor: string;
  roofColor: string;
  facadeColor: string;
  quickGigId?: QuickGigId;
  workContext?: Exclude<CityWorkContext, 'all'>;
}

export const CITY_WORLD_WIDTH = 1440;
export const CITY_WORLD_HEIGHT = 900;

export const WORK_CONTEXT_META: Record<
  Exclude<CityWorkContext, 'all'>,
  {
    emoji: string;
    title: string;
    subtitle: string;
    recommendedShiftId: 'delivery' | 'cafe' | 'freelancer';
    recommendedQuickGigId: QuickGigId;
    traitsLabel: string;
  }
> = {
  mercado: {
    emoji: '🛒',
    title: 'Mercadinho do Bairro',
    subtitle: 'Carreira Comercial · Turnos e experiência · Foco em Culinária & Carisma',
    recommendedShiftId: 'cafe',
    recommendedQuickGigId: 'mercado_gig',
    traitsLabel: 'Culinária & Turnos',
  },
  loja_instrumentos: {
    emoji: '🎸',
    title: 'Loja de Instrumentos & Música',
    subtitle: 'Carreira Musical · Exige domínio em instrumentos a partir do Nível 2',
    recommendedShiftId: 'cafe',
    recommendedQuickGigId: 'musica_gig',
    traitsLabel: 'Domínio Musical',
  },
  prefeitura: {
    emoji: '🏛️',
    title: 'Prefeitura Municipal',
    subtitle: 'Carreira Administrativa · Exige livros concluídos na estante a partir do Nível 2',
    recommendedShiftId: 'delivery',
    recommendedQuickGigId: 'prefeitura_gig',
    traitsLabel: 'Livros & Organização',
  },
  laboratorio: {
    emoji: '🔬',
    title: 'Laboratório & Área Tech',
    subtitle: 'Duas trilhas: Ciência/Pesquisa (Mini Lab) ou Área Tech (PC & Apps)',
    recommendedShiftId: 'freelancer',
    recommendedQuickGigId: 'lab_ciencia_gig',
    traitsLabel: 'Ciência & Tech',
  },
};

export const CITY_HOUSES: CityHouse[] = [
  {
    id: 'house-1',
    number: 'Nº 101',
    label: 'Sua Casa',
    isPlayerHouse: true,
    ownerType: 'player',
    sizeVariant: 'sobrado',
    sizeLabel: 'Sua Residência',
    maxCapacity: 2,
    roofColor: '#C2410C',
    facadeColor: '#FEF3C7',
    trimColor: '#92400E',
    x: 165,
    y: 124,
    doorX: 165,
    doorY: 214,
    hint: 'Voltar para o quintal e cômodos da sua casa.',
  },
  {
    id: 'house-2',
    number: 'Nº 103',
    label: 'Casa da Colina',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'terrea',
    sizeLabel: 'Casa Térrea (1 pet)',
    maxCapacity: 1,
    roofColor: '#0284C7',
    facadeColor: '#F8FAFC',
    trimColor: '#0369A1',
    x: 300,
    y: 124,
    doorX: 300,
    doorY: 214,
    hint: 'Residência térrea aconchegante com jardim florido na frente.',
  },
  {
    id: 'house-3',
    number: 'Nº 105',
    label: 'Sobrado do Jardim',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'sobrado',
    sizeLabel: 'Sobrado Médio (até 2 pets)',
    maxCapacity: 2,
    roofColor: '#059669',
    facadeColor: '#ECFDF5',
    trimColor: '#065F46',
    x: 432,
    y: 124,
    doorX: 432,
    doorY: 214,
    hint: 'Sobrado espaçoso com cheirinho de café e bolo saindo pela janela.',
  },
  {
    id: 'house-4',
    number: 'Nº 107',
    label: 'Chalé das Flores',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'terrea',
    sizeLabel: 'Casa Térrea (1 pet)',
    maxCapacity: 1,
    roofColor: '#DB2777',
    facadeColor: '#FDF2F8',
    trimColor: '#9D174D',
    x: 696,
    y: 124,
    doorX: 696,
    doorY: 214,
    hint: 'Varanda acolhedora cheia de vasinhos coloridos.',
  },
  {
    id: 'house-5',
    number: 'Nº 109',
    label: 'Mansão Bela Vista',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'mansao',
    sizeLabel: 'Casa Grande (até 3 pets)',
    maxCapacity: 3,
    roofColor: '#6D28D9',
    facadeColor: '#F5F3FF',
    trimColor: '#4C1D95',
    x: 834,
    y: 124,
    doorX: 834,
    doorY: 214,
    hint: 'Casarão espaçoso na esquina da alameda norte.',
  },
  {
    id: 'house-6',
    number: 'Nº 102',
    label: 'Casinha da Alameda',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'terrea',
    sizeLabel: 'Casa Térrea (1 pet)',
    maxCapacity: 1,
    roofColor: '#D97706',
    facadeColor: '#FFFBEB',
    trimColor: '#92400E',
    x: 165,
    y: 766,
    doorX: 165,
    doorY: 670,
    hint: 'Casa térrea acolhedora de frente para a rua sul.',
  },
  {
    id: 'house-7',
    number: 'Nº 104',
    label: 'Sobrado da Praça',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'sobrado',
    sizeLabel: 'Sobrado Médio (até 2 pets)',
    maxCapacity: 2,
    roofColor: '#0D9488',
    facadeColor: '#F0FDFA',
    trimColor: '#115E59',
    x: 300,
    y: 766,
    doorX: 300,
    doorY: 670,
    hint: 'Sobrado de dois andares com quintal ensolarado.',
  },
  {
    id: 'house-8',
    number: 'Nº 106',
    label: 'Casarão do Sol',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'mansao',
    sizeLabel: 'Casa Grande (até 3 pets)',
    maxCapacity: 3,
    roofColor: '#E11D48',
    facadeColor: '#FFF1F2',
    trimColor: '#9F1239',
    x: 432,
    y: 766,
    doorX: 432,
    doorY: 670,
    hint: 'Residência ampla preparada para receber até 3 moradores.',
  },
  {
    id: 'house-9',
    number: 'Nº 108',
    label: 'Sobrado da Estação',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'sobrado',
    sizeLabel: 'Sobrado Médio (até 2 pets)',
    maxCapacity: 2,
    roofColor: '#4F46E5',
    facadeColor: '#EEF2FF',
    trimColor: '#312E81',
    x: 696,
    y: 766,
    doorX: 696,
    doorY: 670,
    hint: 'Sobrado moderno com sacada iluminada na alameda sul.',
  },
  {
    id: 'house-10',
    number: 'Nº 110',
    label: 'Casa da Esquina Sul',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'sobrado',
    sizeLabel: 'Sobrado Médio (até 2 pets)',
    maxCapacity: 2,
    roofColor: '#EA580C',
    facadeColor: '#FFF7ED',
    trimColor: '#9A3412',
    x: 834,
    y: 766,
    doorX: 834,
    doorY: 670,
    hint: 'Casa charmosa de esquina com portão de madeira e flores.',
  },
  {
    id: 'house-11',
    number: 'Nº 111',
    label: 'Residencial Alameda Leste',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'sobrado',
    sizeLabel: 'Sobrado Médio (até 2 pets)',
    maxCapacity: 2,
    roofColor: '#0891B2',
    facadeColor: '#ECFEFF',
    trimColor: '#155E75',
    x: 970,
    y: 124,
    doorX: 970,
    doorY: 214,
    hint: 'Sobrado arejado na ponta leste da alameda norte.',
  },
  {
    id: 'house-12',
    number: 'Nº 112',
    label: 'Mansão do Horizonte',
    isPlayerHouse: false,
    ownerType: 'npc',
    sizeVariant: 'mansao',
    sizeLabel: 'Casa Grande (até 3 pets)',
    maxCapacity: 3,
    roofColor: '#7E22CE',
    facadeColor: '#FAF5FF',
    trimColor: '#581C87',
    x: 970,
    y: 766,
    doorX: 970,
    doorY: 670,
    hint: 'Casarão acolhedor com espaço para até 3 moradores vizinhos.',
  },
];

export const CITY_LANDMARKS: CityLandmark[] = [
  {
    id: 'mercado',
    emoji: '🛒',
    title: 'Mercadinho do Bairro',
    shortTitle: 'Mercadinho',
    subtitle: 'Comidas, Ingredientes, Sementes & Carreira Comercial',
    x: 244,
    y: 384,
    doorX: 244,
    doorY: 310,
    accentColor: '#16A34A',
    roofColor: '#15803D',
    facadeColor: '#F0FDF4',
    quickGigId: 'mercado_gig',
    workContext: 'mercado',
  },
  {
    id: 'cafeteria',
    emoji: '☕',
    title: 'Cafeteria da Esquina',
    shortTitle: 'Cafeteria',
    subtitle: 'Bebidas, Lanches & Janela Especial às 18h',
    x: 406,
    y: 384,
    doorX: 406,
    doorY: 310,
    accentColor: '#92400E',
    roofColor: '#78350F',
    facadeColor: '#FFFBEB',
  },
  {
    id: 'loja_moveis',
    emoji: '🛋️',
    title: 'Loja de Móveis & Ferramentas',
    shortTitle: 'Móveis & Kits',
    subtitle: 'Móveis, Mini Lab, Reformas e Kits de Horta/Pesca',
    x: 326,
    y: 496,
    doorX: 326,
    doorY: 574,
    accentColor: '#D97706',
    roofColor: '#B45309',
    facadeColor: '#FFFBEB',
  },
  {
    id: 'parque',
    emoji: '🌳',
    title: 'Parque Municipal',
    shortTitle: 'Parque',
    subtitle: 'Passear, descansar nos bancos, lago e ponte',
    x: 1254,
    y: 444,
    doorX: 1090,
    doorY: 444,
    accentColor: '#10B981',
    roofColor: '#047857',
    facadeColor: '#D1FAE5',
  },
  {
    id: 'loja_instrumentos',
    emoji: '🎸',
    title: 'Loja de Instrumentos & Música',
    shortTitle: 'Instrumentos',
    subtitle: 'Catálogo Musical & Carreira Musical',
    x: 716,
    y: 384,
    doorX: 716,
    doorY: 310,
    accentColor: '#EA580C',
    roofColor: '#9A3412',
    facadeColor: '#FFF7ED',
    quickGigId: 'musica_gig',
    workContext: 'loja_instrumentos',
  },
  {
    id: 'prefeitura',
    emoji: '🏛️',
    title: 'Prefeitura Municipal',
    shortTitle: 'Prefeitura',
    subtitle: 'Atendimento Público & Carreira Administrativa',
    x: 884,
    y: 384,
    doorX: 884,
    doorY: 310,
    accentColor: '#0284C7',
    roofColor: '#0369A1',
    facadeColor: '#F0F9FF',
    quickGigId: 'prefeitura_gig',
    workContext: 'prefeitura',
  },
  {
    id: 'laboratorio',
    emoji: '🔬',
    title: 'Laboratório & Área Tech',
    shortTitle: 'Lab & Tech',
    subtitle: 'Carreira Ciência/Pesquisa ou Área Tech',
    x: 800,
    y: 496,
    doorX: 800,
    doorY: 574,
    accentColor: '#7C3AED',
    roofColor: '#5B21B6',
    facadeColor: '#F5F3FF',
    quickGigId: 'lab_ciencia_gig',
    workContext: 'laboratorio',
  },
];

export interface CityRoadBand {
  x: number;
  y: number;
  w: number;
  h: number;
  orientation: 'h' | 'v';
}

export const CITY_ROAD_BANDS: CityRoadBand[] = [
  // Rua das Flores (Norte Leste-Oeste)
  { x: 60, y: 230, w: 1016, h: 64, orientation: 'h' },
  // Rua do Comércio (Sul Leste-Oeste)
  { x: 60, y: 590, w: 1016, h: 64, orientation: 'h' },
  // Rua Oeste (Conector Leste-Oeste)
  { x: 60, y: 230, w: 64, h: 424, orientation: 'v' },
  // Avenida Central (Cruzamento Principal Norte-Sul)
  { x: 528, y: 40, w: 68, h: 820, orientation: 'v' },
  // Alameda do Parque (Conector Leste faceando o Parque Municipal)
  { x: 1012, y: 230, w: 64, h: 424, orientation: 'v' },
];

export interface CitySidewalkNode {
  id: string;
  x: number;
  y: number;
}

export interface CitySidewalkEdge {
  a: string;
  b: string;
  isCrosswalk?: boolean;
}

export interface CityCrosswalk {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  orientation: 'h' | 'v';
}

export const CITY_SIDEWALK_NODES: CitySidewalkNode[] = [
  // Outer North Sidewalk (y = 214)
  { id: 'nw_out', x: 46, y: 214 },
  { id: 'n_west_in', x: 138, y: 214 },
  { id: 'n_mid_w', x: 326, y: 214 },
  { id: 'n_ave_w', x: 514, y: 214 },
  { id: 'n_ave_e', x: 610, y: 214 },
  { id: 'n_east_in', x: 998, y: 214 },
  { id: 'ne_out', x: 1090, y: 214 },

  // Av. Central North Extensions
  { id: 'ave_top_w', x: 514, y: 56 },
  { id: 'ave_top_e', x: 610, y: 56 },

  // Upper Central Block Sidewalk (y = 310)
  { id: 'cw_nw', x: 138, y: 310 },
  { id: 'cw_mid_n', x: 326, y: 310 },
  { id: 'cw_ne', x: 514, y: 310 },
  { id: 'ce_nw', x: 610, y: 310 },
  { id: 'ce_ne', x: 998, y: 310 },

  // Outer West & East mid-block nodes
  { id: 'w_out_n', x: 46, y: 310 },
  { id: 'w_out_s', x: 46, y: 574 },
  { id: 'e_out_n', x: 1090, y: 310 },
  { id: 'park_gate', x: 1090, y: 444 },
  { id: 'e_out_s', x: 1090, y: 574 },

  // Mid Av. Central & Alameda do Parque crossings (y = 444)
  { id: 'cw_mid_e', x: 514, y: 444 },
  { id: 'ce_mid_w', x: 610, y: 444 },
  { id: 'ce_mid_e', x: 998, y: 444 },

  // Lower Central Block Sidewalk (y = 574)
  { id: 'cw_sw', x: 138, y: 574 },
  { id: 'cw_se', x: 514, y: 574 },
  { id: 'ce_sw', x: 610, y: 574 },
  { id: 'ce_mid_s', x: 800, y: 574 },
  { id: 'ce_se', x: 998, y: 574 },

  // Outer South Sidewalk (y = 670)
  { id: 'sw_out', x: 46, y: 670 },
  { id: 's_west_in', x: 138, y: 670 },
  { id: 's_ave_w', x: 514, y: 670 },
  { id: 's_ave_e', x: 610, y: 670 },
  { id: 's_mid_e', x: 800, y: 670 },
  { id: 's_east_in', x: 998, y: 670 },
  { id: 'se_out', x: 1090, y: 670 },

  // Av. Central South Extensions
  { id: 'ave_bot_w', x: 514, y: 842 },
  { id: 'ave_bot_e', x: 610, y: 842 },
];

export const CITY_SIDEWALK_EDGES: CitySidewalkEdge[] = [
  // Outer North Sidewalk (y = 214)
  { a: 'nw_out', b: 'n_west_in' },
  { a: 'n_west_in', b: 'n_mid_w' },
  { a: 'n_mid_w', b: 'n_ave_w' },
  { a: 'n_ave_w', b: 'n_ave_e', isCrosswalk: true },
  { a: 'n_ave_e', b: 'n_east_in' },
  { a: 'n_east_in', b: 'ne_out' },

  // Outer West Sidewalk (x = 46)
  { a: 'nw_out', b: 'w_out_n' },
  { a: 'w_out_n', b: 'w_out_s' },
  { a: 'w_out_s', b: 'sw_out' },

  // Outer East / Parque Sidewalk (x = 1090)
  { a: 'ne_out', b: 'e_out_n' },
  { a: 'e_out_n', b: 'park_gate' },
  { a: 'park_gate', b: 'e_out_s' },
  { a: 'e_out_s', b: 'se_out' },

  // Outer South Sidewalk (y = 670)
  { a: 'sw_out', b: 's_west_in' },
  { a: 's_west_in', b: 's_ave_w' },
  { a: 's_ave_w', b: 's_ave_e', isCrosswalk: true },
  { a: 's_ave_e', b: 's_mid_e' },
  { a: 's_mid_e', b: 's_east_in' },
  { a: 's_east_in', b: 'se_out' },

  // Central West Block Perimeter (y = 310, 574; x = 138, 514)
  { a: 'cw_nw', b: 'cw_mid_n' },
  { a: 'cw_mid_n', b: 'cw_ne' },
  { a: 'cw_ne', b: 'cw_mid_e' },
  { a: 'cw_mid_e', b: 'cw_se' },
  { a: 'cw_se', b: 'cw_sw' },
  { a: 'cw_sw', b: 'cw_nw' },

  // Central East Block Perimeter (y = 310, 574; x = 610, 998)
  { a: 'ce_nw', b: 'ce_ne' },
  { a: 'ce_ne', b: 'ce_mid_e' },
  { a: 'ce_mid_e', b: 'ce_se' },
  { a: 'ce_se', b: 'ce_mid_s' },
  { a: 'ce_mid_s', b: 'ce_sw' },
  { a: 'ce_sw', b: 'ce_mid_w' },
  { a: 'ce_mid_w', b: 'ce_nw' },

  // Av. Central North & South Sidewalks
  { a: 'ave_top_w', b: 'n_ave_w' },
  { a: 'ave_top_e', b: 'n_ave_e' },
  { a: 's_ave_w', b: 'ave_bot_w' },
  { a: 's_ave_e', b: 'ave_bot_e' },

  // Marked Zebra Crosswalks across Rua das Flores (y = 214 <-> 310)
  { a: 'n_west_in', b: 'cw_nw', isCrosswalk: true },
  { a: 'n_mid_w', b: 'cw_mid_n', isCrosswalk: true },
  { a: 'n_ave_w', b: 'cw_ne', isCrosswalk: true },
  { a: 'n_ave_e', b: 'ce_nw', isCrosswalk: true },
  { a: 'n_east_in', b: 'ce_ne', isCrosswalk: true },

  // Marked Zebra Crosswalks across Rua do Comércio (y = 574 <-> 670)
  { a: 'cw_sw', b: 's_west_in', isCrosswalk: true },
  { a: 'cw_se', b: 's_ave_w', isCrosswalk: true },
  { a: 'ce_sw', b: 's_ave_e', isCrosswalk: true },
  { a: 'ce_mid_s', b: 's_mid_e', isCrosswalk: true },
  { a: 'ce_se', b: 's_east_in', isCrosswalk: true },

  // Marked Zebra Crosswalks across Rua Oeste (x = 46 <-> 138)
  { a: 'w_out_n', b: 'cw_nw', isCrosswalk: true },
  { a: 'w_out_s', b: 'cw_sw', isCrosswalk: true },

  // Marked Zebra Crosswalks across Av. Central (x = 514 <-> 610)
  { a: 'cw_ne', b: 'ce_nw', isCrosswalk: true },
  { a: 'cw_mid_e', b: 'ce_mid_w', isCrosswalk: true },
  { a: 'cw_se', b: 'ce_sw', isCrosswalk: true },

  // Marked Zebra Crosswalks across Alameda do Parque (x = 998 <-> 1090)
  { a: 'ce_ne', b: 'e_out_n', isCrosswalk: true },
  { a: 'ce_mid_e', b: 'park_gate', isCrosswalk: true },
  { a: 'ce_se', b: 'e_out_s', isCrosswalk: true },
];

const NODE_MAP = new Map(CITY_SIDEWALK_NODES.map((n) => [n.id, n]));

export const CITY_CROSSWALKS: CityCrosswalk[] = CITY_SIDEWALK_EDGES.filter(
  (e) => e.isCrosswalk
).map((e, i) => {
  const a = NODE_MAP.get(e.a)!;
  const b = NODE_MAP.get(e.b)!;
  return {
    id: `cw-${i}`,
    x1: a.x,
    y1: a.y,
    x2: b.x,
    y2: b.y,
    orientation: Math.abs(a.x - b.x) > Math.abs(a.y - b.y) ? 'h' : 'v',
  };
});

function projectPointToSegment(
  p: Vec2,
  a: Vec2,
  b: Vec2
): { pt: Vec2; distSq: number } {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 1e-6) {
    return { pt: { x: a.x, y: a.y }, distSq: (p.x - a.x) ** 2 + (p.y - a.y) ** 2 };
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
  const px = a.x + t * vx;
  const py = a.y + t * vy;
  return {
    pt: { x: px, y: py },
    distSq: (p.x - px) ** 2 + (p.y - py) ** 2,
  };
}

function findClosestWalkableEdge(
  p: Vec2,
  allowCrosswalks: boolean
): { edgeIndex: number; edge: CitySidewalkEdge; pt: Vec2; distSq: number } {
  let bestIdx = 0;
  let bestEdge = CITY_SIDEWALK_EDGES[0];
  let bestPt = { x: p.x, y: p.y };
  let bestDistSq = Infinity;

  CITY_SIDEWALK_EDGES.forEach((edge, idx) => {
    if (!allowCrosswalks && edge.isCrosswalk) return;
    const na = NODE_MAP.get(edge.a);
    const nb = NODE_MAP.get(edge.b);
    if (!na || !nb) return;
    const proj = projectPointToSegment(p, na, nb);
    if (proj.distSq < bestDistSq) {
      bestDistSq = proj.distSq;
      bestIdx = idx;
      bestEdge = edge;
      bestPt = proj.pt;
    }
  });

  return { edgeIndex: bestIdx, edge: bestEdge, pt: bestPt, distSq: bestDistSq };
}

export function snapToSidewalkPoint(pt: Vec2, allowCrosswalks = false): Vec2 {
  const best = findClosestWalkableEdge(pt, allowCrosswalks);
  return { x: Math.round(best.pt.x), y: Math.round(best.pt.y) };
}

/**
 * Computes a shortest walking path strictly confined to sidewalks and zebra crosswalks.
 */
export function findCitySidewalkPath(from: Vec2, to: Vec2): Vec2[] {
  const startMatch = findClosestWalkableEdge(from, true);
  const endMatch = findClosestWalkableEdge(to, true);
  const startPt = startMatch.pt;
  const endPt = endMatch.pt;

  if (Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y) <= 2) {
    return [{ x: endPt.x, y: endPt.y }];
  }

  // Same edge -> direct segment walk
  if (startMatch.edgeIndex === endMatch.edgeIndex) {
    return [{ x: endPt.x, y: endPt.y }];
  }

  const adj = new Map<string, Array<{ to: string; w: number }>>();
  const positions = new Map<string, Vec2>();

  for (const node of CITY_SIDEWALK_NODES) {
    positions.set(node.id, { x: node.x, y: node.y });
    adj.set(node.id, []);
  }

  const link = (u: string, v: string, penalty = 1) => {
    const pu = positions.get(u);
    const pv = positions.get(v);
    if (!pu || !pv) return;
    const d = Math.hypot(pu.x - pv.x, pu.y - pv.y) * penalty;
    adj.get(u)?.push({ to: v, w: d });
    adj.get(v)?.push({ to: u, w: d });
  };

  for (const edge of CITY_SIDEWALK_EDGES) {
    // Prefer staying on sidewalk when distances tie, using crosswalks smoothly
    link(edge.a, edge.b, edge.isCrosswalk ? 1.05 : 1);
  }

  const START_ID = '__start__';
  const END_ID = '__end__';
  positions.set(START_ID, startPt);
  positions.set(END_ID, endPt);
  adj.set(START_ID, []);
  adj.set(END_ID, []);

  link(START_ID, startMatch.edge.a);
  link(START_ID, startMatch.edge.b);
  link(END_ID, endMatch.edge.a);
  link(END_ID, endMatch.edge.b);

  // Dijkstra
  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>(positions.keys());
  for (const id of unvisited) {
    dist.set(id, id === START_ID ? 0 : Infinity);
    prev.set(id, null);
  }

  while (unvisited.size > 0) {
    let cur: string | null = null;
    let curD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < curD) {
        curD = d;
        cur = id;
      }
    }
    if (!cur || curD === Infinity || cur === END_ID) break;
    unvisited.delete(cur);

    for (const nb of adj.get(cur) ?? []) {
      if (!unvisited.has(nb.to)) continue;
      const alt = curD + nb.w;
      if (alt < (dist.get(nb.to) ?? Infinity)) {
        dist.set(nb.to, alt);
        prev.set(nb.to, cur);
      }
    }
  }

  const rawPts: Vec2[] = [];
  let cursor: string | null = END_ID;
  while (cursor) {
    const pos = positions.get(cursor);
    if (pos && cursor !== START_ID) {
      rawPts.unshift({ x: pos.x, y: pos.y });
    }
    cursor = prev.get(cursor) ?? null;
  }

  if (rawPts.length === 0) {
    return [endPt];
  }

  // Deduplicate adjacent identical points
  const cleaned: Vec2[] = [];
  for (const pt of rawPts) {
    const last = cleaned[cleaned.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 1.5) {
      cleaned.push(pt);
    }
  }
  return cleaned;
}
