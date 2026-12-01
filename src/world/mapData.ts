import type {
  AccessoryStyle,
  FloorStyleId,
  FloorStyleInfo,
  FurnitureCatalogItem,
  FurnitureType,
  GardenPlot,
  HouseComfortSummary,
  HouseFloorMap,
  HouseRoomId,
  HouseTier,
  HouseTierInfo,
  InstrumentFamily,
  PetAppearance,
  PlacedFurniture,
  SeedType,
  TimeOfDay,
  Vec2,
  WallRect,
  WorkGig,
  ZoneArea,
} from '../types/game';
import { hasHappinessBoost } from '../services/lifeSystems';

export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 1000;
export const NAV_CELL_SIZE = 40;
export const NAV_COLS = WORLD_WIDTH / NAV_CELL_SIZE; // 40
export const NAV_ROWS = WORLD_HEIGHT / NAV_CELL_SIZE; // 25

export const FENCE_RIGHT_X = 1344;
export const SIDEWALK_START_X = 1348;
export const SIDEWALK_END_X = 1448;
export const STREET_START_X = 1448;

export const WORK_GATE = {
  x: FENCE_RIGHT_X,
  y: 520,
  approachX: 1300,
  approachY: 520,
  radius: 42,
};

export const HOUSE_MAILBOX = {
  x: 1378,
  y: 446,
  approachX: 1412,
  approachY: 462,
  radius: 30,
};

export const INDOOR_TRASH = {
  x: 780,
  y: 500,
  approachX: 780,
  approachY: 534,
  radius: 22,
};

export const OUTDOOR_TRASH = {
  x: 1378,
  y: 596,
  approachX: 1412,
  approachY: 584,
  radius: 30,
};

export const TRASH_CYCLE_ACTIVE_SECONDS = 30 * 60; // 30 minutos ativos acumulados

export const DEFAULT_APPEARANCE: PetAppearance = {
  primaryColor: '#FFE3BF',
  secondaryColor: '#F6C08E',
  eyeColor: '#2B1B12',
  accentColor: '#E07A5F',
  bodyShape: 'round',
  earType: 'bear_round',
  backFeature: 'tail',
  faceFeature: 'cute_eyes',
  accessory: 'none',
  descriptionPrompt: 'Bichinho clássico aconchegante cor de caramelo',
};

export const FURNITURE_CATALOG: Record<FurnitureType, FurnitureCatalogItem> = {
  fridge: {
    type: 'fridge',
    name: 'Geladeira Simples',
    shortName: 'Geladeira Simples',
    description: 'Modelo inicial compacto para armazenar alimentos. Desgasta mais rápido com o uso.',
    radius: 26,
    price: 80,
  },
  fridge_duplex: {
    type: 'fridge_duplex',
    name: 'Geladeira Duplex',
    shortName: 'Geladeira Duplex',
    description: 'Duas portas espaçosas com boa durabilidade e refrigeração estável.',
    radius: 26,
    price: 420,
    sellPrice: 210,
  },
  fridge_frostfree: {
    type: 'fridge_frostfree',
    name: 'Geladeira Frost-Free',
    shortName: 'Frost-Free',
    description: 'Inox escovado de alta durabilidade, quase não dá defeito e conserva com eficiência.',
    radius: 26,
    price: 1450,
    sellPrice: 725,
  },
  fridge_smart_luxury: {
    type: 'fridge_smart_luxury',
    name: 'Geladeira Smart Luxo',
    shortName: 'Smart Luxo',
    description: 'Modelo premium com tela digital, bônus de conforto e resistência quase inquebrável.',
    radius: 28,
    price: 4800,
    sellPrice: 2400,
  },
  mat: {
    type: 'mat',
    name: 'Tapetinho Simples',
    shortName: 'Tapetinho',
    description: 'Um tapetinho acolchoado simples para começar a descansar no cantinho.',
    radius: 28,
    price: 40,
  },
  bed: {
    type: 'bed',
    name: 'Cama de Madeira Clássica',
    shortName: 'Cama Clássica',
    description: 'Cama de madeira aconchegante com edredom macio adaptada para o pet.',
    radius: 32,
    price: 140,
  },
  bed_box: {
    type: 'bed_box',
    name: 'Cama Box Moderna',
    shortName: 'Cama Box',
    description: 'Visual limpo e moderno com colchão firme e travesseiros fofinhos.',
    radius: 32,
    price: 360,
    sellPrice: 180,
  },
  bed_comfy: {
    type: 'bed_comfy',
    name: 'Cama Estofada Confortável',
    shortName: 'Cama Estofada',
    description: 'Cabeceira estofada elegante com manta macia e ótimo aconchego para o quarto.',
    radius: 32,
    price: 780,
    sellPrice: 390,
  },
  bed_luxury: {
    type: 'bed_luxury',
    name: 'Cama Grande Luxo',
    shortName: 'Cama Grande Luxo',
    description: 'Cama ampla de luxo com dossel acolchoado, almofadas extras e máximo aconchego.',
    radius: 34,
    price: 1850,
    sellPrice: 925,
  },
  easel: {
    type: 'easel',
    name: 'Cavalete de Pintura',
    shortName: 'Cavalete',
    description: 'Desbloqueia desenhos autônomos e sessões em parceria.',
    radius: 28,
    price: 65,
  },
  computer: {
    type: 'computer',
    name: 'PC Básico',
    shortName: 'PC Básico',
    description: 'Libera bicos digitais, pesquisas e jogos. Modelo simples com desgaste rápido.',
    radius: 28,
    price: 130,
    sellPrice: 65,
  },
  pc_mid: {
    type: 'pc_mid',
    name: 'PC Intermediário',
    shortName: 'PC Interm.',
    description: 'Setup organizado com monitor widescreen, boa resistência e bônus de conforto.',
    radius: 28,
    price: 470,
    sellPrice: 235,
  },
  pc_gamer: {
    type: 'pc_gamer',
    name: 'PC Gamer Pro',
    shortName: 'PC Gamer Pro',
    description: 'Gabinete RGB, dois monitores e alta durabilidade para maratonas e estudos.',
    radius: 30,
    price: 1750,
    sellPrice: 875,
  },
  pc_ultra_luxury: {
    type: 'pc_ultra_luxury',
    name: 'Estação Ultra Luxo',
    shortName: 'Estação Luxo',
    description: 'Estação panorâmica de última geração: quase inquebrável e altíssimo conforto.',
    radius: 30,
    price: 5800,
    sellPrice: 2900,
  },
  diary: {
    type: 'diary',
    name: 'Diário Secreto',
    shortName: 'Diário',
    description: 'O pet escreve segredos sinceros sobre você. Cuidado ao ler escondido!',
    radius: 24,
    price: 50,
  },
  ball: {
    type: 'ball',
    name: 'Bola de Futebol',
    shortName: 'Bola',
    description: 'Melhora a Saúde do pet e libera o minigame de pênaltis!',
    radius: 22,
    price: 50,
  },
  sofa: {
    type: 'sofa',
    name: 'Sofá Confortável',
    shortName: 'Sofá',
    description: 'Sofá macio de sala para deixar o ambiente super acolhedor.',
    radius: 30,
    price: 120,
    sellPrice: 60,
  },
  armchair: {
    type: 'armchair',
    name: 'Poltrona Aconchegante',
    shortName: 'Poltrona',
    description: 'Poltrona estofada individual perfeita para cantinhos de leitura e descanso.',
    radius: 24,
    price: 95,
    sellPrice: 48,
  },
  table: {
    type: 'table',
    name: 'Mesinha de Centro',
    shortName: 'Mesinha Centro',
    description: 'Mesinha de madeira com xícara de café e livro decorativo.',
    radius: 22,
    price: 50,
  },
  side_table: {
    type: 'side_table',
    name: 'Mesinha Lateral',
    shortName: 'Mesinha Lateral',
    description: 'Mesinha de apoio perfeita para colocar ao lado do sofá ou apoiar o telefone.',
    radius: 18,
    price: 75,
    sellPrice: 38,
  },
  dining_table: {
    type: 'dining_table',
    name: 'Mesa de Jantar com Cadeiras',
    shortName: 'Mesa de Jantar',
    description: 'Conjunto completo com cadeiras estofadas e arranjo central para valorizar a casa.',
    radius: 34,
    price: 420,
    sellPrice: 210,
  },
  bookshelf: {
    type: 'bookshelf',
    name: 'Estante de Livros Simples',
    shortName: 'Estante',
    description: 'Estante interativa para guardar e ler seus livros comprados na loja.',
    radius: 26,
    price: 70,
    sellPrice: 35,
  },
  bookshelf_classic: {
    type: 'bookshelf_classic',
    name: 'Estante Clássica de Carvalho',
    shortName: 'Estante Clássica',
    description: 'Estante dupla com detalhes em carvalho, iluminação quente e +3 de Conforto.',
    radius: 26,
    price: 260,
    sellPrice: 130,
  },
  bookshelf_luxury: {
    type: 'bookshelf_luxury',
    name: 'Biblioteca Privativa Luxo',
    shortName: 'Biblioteca Luxo',
    description: 'Estante majestosa com escadinha, abajur embutido e máximo conforto para leitura.',
    radius: 28,
    price: 740,
    sellPrice: 370,
  },
  kitchen_sink: {
    type: 'kitchen_sink',
    name: 'Módulo Pia de Cozinha',
    shortName: 'Pia',
    description: 'Módulo 1x1 com cuba de inox e torneira para lavar as mãos e a louça.',
    radius: 18,
    price: 50,
    sellPrice: 25,
  },
  kitchen_counter: {
    type: 'kitchen_counter',
    name: 'Balcão de Preparo',
    shortName: 'Balcão',
    description: 'Bancada lisa 1x1 de madeira e mármore para montar sua cozinha modular.',
    radius: 18,
    price: 35,
    sellPrice: 18,
  },
  kitchen_stove: {
    type: 'kitchen_stove',
    name: 'Fogão 4 Bocas Simples',
    shortName: 'Fogão Simples',
    description: 'Fogão inicial de 4 bocas para preparar receitas caseiras. Exige cuidado no uso.',
    radius: 18,
    price: 60,
    sellPrice: 30,
  },
  kitchen_stove_inox: {
    type: 'kitchen_stove_inox',
    name: 'Fogão Inox',
    shortName: 'Fogão Inox',
    description: 'Acabamento em aço inox com zona "No Ponto!" mais ampla e maior resistência.',
    radius: 18,
    price: 380,
    sellPrice: 190,
  },
  stove_cooktop: {
    type: 'stove_cooktop',
    name: 'Cooktop Gourmet',
    shortName: 'Cooktop Gourmet',
    description: 'Vidro temperado de indução com controle preciso e ótima durabilidade.',
    radius: 18,
    price: 1350,
    sellPrice: 675,
  },
  stove_chef_luxury: {
    type: 'stove_chef_luxury',
    name: 'Cozinha Chef de Luxo',
    shortName: 'Chef de Luxo',
    description: 'Ilha profissional dourada com zona "No Ponto!" máxima e resistência quase eterna.',
    radius: 20,
    price: 4400,
    sellPrice: 2200,
  },
  rug_living: {
    type: 'rug_living',
    name: 'Tapete da Sala',
    shortName: 'Tapete Sala',
    description: 'Tapete macio e aconchegante para decorar a sala ou outros cômodos.',
    radius: 26,
    price: 45,
    sellPrice: 22,
  },
  rug_bedroom: {
    type: 'rug_bedroom',
    name: 'Tapete de Quarto',
    shortName: 'Tapete Quarto',
    description: 'Tapete felpudo em tons quentes para deixar o quarto ainda mais aconchegante.',
    radius: 22,
    price: 55,
    sellPrice: 28,
  },
  rug_bathroom: {
    type: 'rug_bathroom',
    name: 'Tapete de Banheiro',
    shortName: 'Tapete Banheiro',
    description: 'Tapetinho azul macio e absorvente para o piso do banheiro.',
    radius: 20,
    price: 25,
    sellPrice: 12,
  },
  shower_basic: {
    type: 'shower_basic',
    name: 'Chuveiro Simples',
    shortName: 'Chuveiro Simples',
    description: 'Banho prático inicial no Banheiro (+40% Higiene). Quebra com mais frequência.',
    radius: 24,
    price: 60,
  },
  shower_electric: {
    type: 'shower_electric',
    name: 'Chuveiro Elétrico',
    shortName: 'Chuveiro Elét.',
    description: 'Água quentinha! +70% Higiene e +10% Diversão.',
    radius: 24,
    price: 260,
  },
  bathtub: {
    type: 'bathtub',
    name: 'Banheira Clássica',
    shortName: 'Banheira Clássica',
    description: 'Banho relaxante com espuma (+100% Higiene, +20% Diversão) e boa durabilidade.',
    radius: 30,
    price: 490,
    sellPrice: 245,
  },
  bathtub_hydro: {
    type: 'bathtub_hydro',
    name: 'Banheira Hidromassagem',
    shortName: 'Hidromassagem',
    description: 'Jatos relaxantes (+100% Higiene, +28% Diversão, +8% Energia) e alta durabilidade.',
    radius: 30,
    price: 1650,
    sellPrice: 825,
  },
  ofuro: {
    type: 'ofuro',
    name: 'Spa de Luxo',
    shortName: 'Spa de Luxo',
    description: 'Ofurô terapêutico premium (+100% Higiene, +35% Diversão, +15% Energia), quase inquebrável.',
    radius: 28,
    price: 5500,
    sellPrice: 2750,
  },
  toilet_basic: {
    type: 'toilet_basic',
    name: 'Vaso Sanitário Simples',
    shortName: 'Vaso Simples',
    description: 'Item essencial do Banheiro para o pet se aliviar quando sentir vontade.',
    radius: 20,
    price: 55,
    sellPrice: 28,
  },
  toilet_modern: {
    type: 'toilet_modern',
    name: 'Vaso Sanitário Moderno',
    shortName: 'Vaso Moderno',
    description: 'Modelo cerâmico elegante com descarga silenciosa e baixíssimo desgaste.',
    radius: 20,
    price: 390,
    sellPrice: 195,
  },
  grass_tuft: {
    type: 'grass_tuft',
    name: 'Tufo de Mato',
    shortName: 'Matinho',
    description: 'Tufo verdinho de grama natural para deixar o quintal mais vivo.',
    radius: 14,
    price: 5,
  },
  pebble_stone: {
    type: 'pebble_stone',
    name: 'Pedrinha de Caminho',
    shortName: 'Pedrinha',
    description: 'Pedra lisa de jardim para montar trilhas pelo gramado.',
    radius: 14,
    price: 8,
  },
  wildflower: {
    type: 'wildflower',
    name: 'Florzinha Silvestre',
    shortName: 'Florzinha',
    description: 'Florzinha colorida que balança ao vento no quintal.',
    radius: 14,
    price: 10,
  },
  bush: {
    type: 'bush',
    name: 'Arbusto Decorativo',
    shortName: 'Arbusto',
    description: 'Arbusto fofinho com folhas e micro flores para o jardim.',
    radius: 18,
    price: 15,
  },
  fishing_rod: {
    type: 'fishing_rod',
    name: 'Vara de Pesca Profissional',
    shortName: 'Vara Pro',
    description: 'Item de quintal! Estabiliza e amplia a zona verde na pesca do lago.',
    radius: 20,
    price: 180,
    sellPrice: 90,
  },
  basketball_hoop: {
    type: 'basketball_hoop',
    name: 'Tabela de Basquete',
    shortName: 'Basquete',
    description: 'Item de quintal! Libera 5 arremessos de Basquete (+3 Afinidade e +5% Saúde).',
    radius: 26,
    price: 300,
    sellPrice: 150,
  },
  arcade_cabinet: {
    type: 'arcade_cabinet',
    name: 'Mini Fliperama Retrô',
    shortName: 'Fliperama',
    description: 'Item de interior! Libera o minigame Flappy Pet (+3 Afinidade, +10% Diversão e até +20 moedas).',
    radius: 24,
    price: 450,
    sellPrice: 225,
  },
  acoustic_guitar: {
    type: 'acoustic_guitar',
    name: 'Violão Acústico Iniciante',
    shortName: 'Violão',
    description: 'Violão de entrada! Toque sozinho ou no minigame rítmico para evoluir Música.',
    radius: 22,
    price: 280,
    sellPrice: 140,
  },
  guitar_electric: {
    type: 'guitar_electric',
    name: 'Guitarra Elétrica Clássica',
    shortName: 'Guitarra Elét.',
    description: 'Modelo intermediário com amplificador compacto, ótimo timbre e +Diversão.',
    radius: 22,
    price: 620,
    sellPrice: 310,
  },
  guitar_pro: {
    type: 'guitar_pro',
    name: 'Guitarra Custom Profissional',
    shortName: 'Guitarra Pro',
    description: 'Acabamento sunburst profissional com bônus máximo de Música e Conforto.',
    radius: 24,
    price: 1650,
    sellPrice: 825,
  },
  keyboard_basic: {
    type: 'keyboard_basic',
    name: 'Teclado Musical Portátil',
    shortName: 'Teclado',
    description: 'Teclado iniciante com suporte X para treinar acordes e melodias.',
    radius: 24,
    price: 320,
    sellPrice: 160,
  },
  piano_upright: {
    type: 'piano_upright',
    name: 'Piano Vertical Clássico',
    shortName: 'Piano Vertical',
    description: 'Piano acústico elegante de madeira envernizada com ressonância rica.',
    radius: 26,
    price: 780,
    sellPrice: 390,
  },
  piano_grand: {
    type: 'piano_grand',
    name: 'Piano de Cauda Profissional',
    shortName: 'Piano Cauda',
    description: 'Obra-prima de concerto que eleva Diversão, Música e Conforto da sala.',
    radius: 28,
    price: 2200,
    sellPrice: 1100,
  },
  drums_basic: {
    type: 'drums_basic',
    name: 'Bateria Acústica Iniciante',
    shortName: 'Bateria',
    description: 'Kit compacto com bumbo, caixa e prato para soltar o ritmo!',
    radius: 26,
    price: 360,
    sellPrice: 180,
  },
  drums_rock: {
    type: 'drums_rock',
    name: 'Bateria Studio Rock',
    shortName: 'Bateria Rock',
    description: 'Kit intermediário com dois pratos e tons afinados para groove firme.',
    radius: 26,
    price: 840,
    sellPrice: 420,
  },
  drums_pro: {
    type: 'drums_pro',
    name: 'Bateria Profissional Palco',
    shortName: 'Bateria Pro',
    description: 'Kit completo de palco com pratos dourados, bumbo duplo e bônus máximo.',
    radius: 28,
    price: 2100,
    sellPrice: 1050,
  },
  nightstand_lamp: {
    type: 'nightstand_lamp',
    name: 'Abajur de Mesa',
    shortName: 'Abajur',
    description: 'Ilumina o ambiente à noite com luz quente e dá bônus de Inspiração.',
    radius: 20,
    price: 160,
    sellPrice: 80,
  },
  floor_lamp: {
    type: 'floor_lamp',
    name: 'Luminária de Chão',
    shortName: 'Luminária Chão',
    description: 'Luminária alta moderna que aquece a sala à noite e reduz o tédio.',
    radius: 18,
    price: 240,
    sellPrice: 120,
  },
  tv: {
    type: 'tv',
    name: 'TV de Tubo Antiga',
    shortName: 'TV de Tubo',
    description: 'TV retrô com 3 canais (Futebol, Jornal e Filmes). Desgasta mais depressa.',
    radius: 22,
    price: 190,
    sellPrice: 95,
  },
  tv_led: {
    type: 'tv_led',
    name: 'TV LED HD',
    shortName: 'TV LED HD',
    description: 'Tela fina de alta definição com imagem nítida e boa resistência.',
    radius: 22,
    price: 440,
    sellPrice: 220,
  },
  tv_4k: {
    type: 'tv_4k',
    name: 'Smart TV 4K',
    shortName: 'Smart TV 4K',
    description: 'Painel grande 4K com som imersivo, alto conforto e alta durabilidade.',
    radius: 24,
    price: 1550,
    sellPrice: 775,
  },
  tv_oled_luxury: {
    type: 'tv_oled_luxury',
    name: 'Home Cinema OLED Luxo',
    shortName: 'OLED Luxo',
    description: 'Cinema em casa com tela OLED curva, quase inquebrável e máximo bônus de Diversão.',
    radius: 26,
    price: 5200,
    sellPrice: 2600,
  },
  indoor_pot: {
    type: 'indoor_pot',
    name: 'Vaso de Planta',
    shortName: 'Vaso de Planta',
    description: 'Planta de interior que pode ser regada, movida livremente e deixa a casa viva.',
    radius: 18,
    price: 45,
    sellPrice: 22,
  },
  phone_classic: {
    type: 'phone_classic',
    name: 'Telefone Clássico de Mesa',
    shortName: 'Telefone',
    description: 'Telefone fixo retrô para apoiar na mesinha e receber ligações raras e especiais.',
    radius: 16,
    price: 140,
    sellPrice: 70,
  },
  mini_lab: {
    type: 'mini_lab',
    name: 'Mini Laboratório de Pesquisa',
    shortName: 'Mini Lab',
    description: 'Bancada científica com microscópio e vidrarias para pesquisas de Ciência em casa.',
    radius: 24,
    price: 320,
    sellPrice: 160,
  },
  indoor_trash: {
    type: 'indoor_trash',
    name: 'Lixeira Interna',
    shortName: 'Lixeira Interna',
    description: 'Lixeira da casa com pedal e tampa móvel. Pode ser movida e girada na reforma.',
    radius: 18,
    price: 45,
    sellPrice: 22,
  },
};

export interface AccessoryCatalogItem {
  id: Exclude<AccessoryStyle, 'none'>;
  name: string;
  price?: number;
  description: string;
}

export const ACCESSORY_SHOP_ITEMS: AccessoryCatalogItem[] = [
  {
    id: 'cap',
    name: 'Boné Estiloso',
    price: 120,
    description: 'Boné aba curva estiloso para o seu pet usar pelo cenário.',
  },
  {
    id: 'sunglasses',
    name: 'Óculos de Sol',
    price: 150,
    description: 'Óculos escuros cheios de atitude para os dias ensolarados.',
  },
  {
    id: 'headphones',
    name: 'Fone de Ouvido',
    price: 200,
    description: 'Headphone aconchegante para curtir música o dia inteiro.',
  },
];

export const ACCESSORY_LABELS: Record<AccessoryStyle, string> = {
  none: 'Sem Acessório',
  scarf: 'Cachecol',
  crown: 'Coroa',
  bow: 'Lacinho',
  glasses: 'Óculos',
  cap: 'Boné',
  sunglasses: 'Óculos de Sol',
  headphones: 'Fone de Ouvido',
};

export function isNaturalYardDecor(type: FurnitureType): boolean {
  return (
    type === 'grass_tuft' ||
    type === 'pebble_stone' ||
    type === 'wildflower' ||
    type === 'bush'
  );
}

export function isYardOnlyMinigame(type: FurnitureType): boolean {
  return type === 'fishing_rod' || type === 'basketball_hoop';
}

export function isYardOnlyFurniture(type: FurnitureType): boolean {
  return isNaturalYardDecor(type) || isYardOnlyMinigame(type);
}

export function isFridgeFurniture(type: FurnitureType): boolean {
  return (
    type === 'fridge' ||
    type === 'fridge_duplex' ||
    type === 'fridge_frostfree' ||
    type === 'fridge_smart_luxury'
  );
}

export function isStoveFurniture(type: FurnitureType): boolean {
  return (
    type === 'kitchen_stove' ||
    type === 'kitchen_stove_inox' ||
    type === 'stove_cooktop' ||
    type === 'stove_chef_luxury'
  );
}

export function isBathFixtureFurniture(type: FurnitureType): boolean {
  return (
    type === 'shower_basic' ||
    type === 'shower_electric' ||
    type === 'bathtub' ||
    type === 'bathtub_hydro' ||
    type === 'ofuro'
  );
}

export function isToiletFurniture(type: FurnitureType): boolean {
  return type === 'toilet_basic' || type === 'toilet_modern';
}

export function isBathFurniture(type: FurnitureType): boolean {
  return isBathFixtureFurniture(type) || isToiletFurniture(type);
}

export function isTvFurniture(type: FurnitureType): boolean {
  return (
    type === 'tv' ||
    type === 'tv_led' ||
    type === 'tv_4k' ||
    type === 'tv_oled_luxury'
  );
}

export function isComputerFurniture(type: FurnitureType): boolean {
  return (
    type === 'computer' ||
    type === 'pc_mid' ||
    type === 'pc_gamer' ||
    type === 'pc_ultra_luxury'
  );
}

export function isBedFurniture(type: FurnitureType): boolean {
  return (
    type === 'mat' ||
    type === 'bed' ||
    type === 'bed_box' ||
    type === 'bed_comfy' ||
    type === 'bed_luxury'
  );
}

export function isLampFurniture(type: FurnitureType): boolean {
  return type === 'nightstand_lamp' || type === 'floor_lamp';
}

export function isPhoneFurniture(type: FurnitureType): boolean {
  return type === 'phone_classic';
}

export function isIndoorPotFurniture(type: FurnitureType): boolean {
  return type === 'indoor_pot';
}

export function isInstrumentFurniture(type: FurnitureType): boolean {
  return (
    type === 'acoustic_guitar' ||
    type === 'guitar_electric' ||
    type === 'guitar_pro' ||
    type === 'keyboard_basic' ||
    type === 'piano_upright' ||
    type === 'piano_grand' ||
    type === 'drums_basic' ||
    type === 'drums_rock' ||
    type === 'drums_pro'
  );
}

export function getInstrumentFamily(type: FurnitureType): InstrumentFamily {
  if (type === 'keyboard_basic' || type === 'piano_upright' || type === 'piano_grand') {
    return 'keyboard';
  }
  if (type === 'drums_basic' || type === 'drums_rock' || type === 'drums_pro') {
    return 'drums';
  }
  return 'guitar';
}

export function getInstrumentTier(type: FurnitureType): 1 | 2 | 3 {
  if (type === 'guitar_pro' || type === 'piano_grand' || type === 'drums_pro') return 3;
  if (type === 'guitar_electric' || type === 'piano_upright' || type === 'drums_rock') return 2;
  return 1;
}

export interface InstrumentLineEntry {
  family: InstrumentFamily;
  label: string;
  emoji: string;
  items: FurnitureType[];
  futureExpansionHint: string;
}

export const INSTRUMENT_LINE_REGISTRY: InstrumentLineEntry[] = [
  {
    family: 'guitar',
    label: 'Cordas & Violões',
    emoji: '🎸',
    items: ['acoustic_guitar', 'guitar_electric', 'guitar_pro'],
    futureExpansionHint: 'Violino, baixo acústico e ukulelê previstos para futuras coleções',
  },
  {
    family: 'keyboard',
    label: 'Teclas & Pianos',
    emoji: '🎹',
    items: ['keyboard_basic', 'piano_upright', 'piano_grand'],
    futureExpansionHint: 'Sintetizador analógico e órgão previstos para futuras coleções',
  },
  {
    family: 'drums',
    label: 'Percussão & Baterias',
    emoji: '🥁',
    items: ['drums_basic', 'drums_rock', 'drums_pro'],
    futureExpansionHint: 'Cajón, pandeiro e percussão de palco previstos para futuras coleções',
  },
];

export function isMiniLabFurniture(type: FurnitureType): boolean {
  return type === 'mini_lab';
}

export function isBookshelfFurniture(type: FurnitureType): boolean {
  return (
    type === 'bookshelf' ||
    type === 'bookshelf_classic' ||
    type === 'bookshelf_luxury'
  );
}

export function isIndoorTrashFurniture(type: FurnitureType): boolean {
  return type === 'indoor_trash';
}

export function isIndoorOnlyFurniture(type: FurnitureType): boolean {
  return (
    type === 'arcade_cabinet' ||
    type === 'mini_lab' ||
    isIndoorTrashFurniture(type) ||
    isInstrumentFurniture(type) ||
    isBookshelfFurniture(type) ||
    isLampFurniture(type) ||
    isTvFurniture(type) ||
    isPhoneFurniture(type) ||
    isIndoorPotFurniture(type) ||
    type === 'side_table' ||
    type === 'armchair' ||
    type === 'dining_table'
  );
}

export function isModularKitchenFurniture(type: FurnitureType): boolean {
  return (
    type === 'kitchen_sink' ||
    type === 'kitchen_counter' ||
    isStoveFurniture(type)
  );
}

export function isRugFurniture(type: FurnitureType): boolean {
  return type === 'rug_living' || type === 'rug_bedroom' || type === 'rug_bathroom';
}

export function getApplianceTierBonus(type: FurnitureType): {
  funBonus: number;
  comfortBonus: number;
  cookingZoneBonus: number;
} {
  switch (type) {
    case 'fridge_duplex':
    case 'kitchen_stove_inox':
    case 'bathtub':
    case 'tv_led':
    case 'pc_mid':
    case 'toilet_modern':
      return { funBonus: 4, comfortBonus: 2, cookingZoneBonus: 5.5 };
    case 'fridge_frostfree':
    case 'stove_cooktop':
    case 'bathtub_hydro':
    case 'tv_4k':
    case 'pc_gamer':
      return { funBonus: 8, comfortBonus: 4, cookingZoneBonus: 8.5 };
    case 'fridge_smart_luxury':
    case 'stove_chef_luxury':
    case 'ofuro':
    case 'tv_oled_luxury':
    case 'pc_ultra_luxury':
      return { funBonus: 14, comfortBonus: 7, cookingZoneBonus: 12 };
    case 'guitar_electric':
    case 'piano_upright':
    case 'drums_rock':
    case 'bookshelf_classic':
      return { funBonus: 4, comfortBonus: 2, cookingZoneBonus: 0 };
    case 'guitar_pro':
    case 'piano_grand':
    case 'drums_pro':
    case 'bookshelf_luxury':
      return { funBonus: 9, comfortBonus: 5, cookingZoneBonus: 0 };
    default:
      return { funBonus: 0, comfortBonus: 0, cookingZoneBonus: 0 };
  }
}

export function getNextApplianceUpgrade(type: FurnitureType): FurnitureType | null {
  const upgrades: Partial<Record<FurnitureType, FurnitureType>> = {
    fridge: 'fridge_duplex',
    fridge_duplex: 'fridge_frostfree',
    fridge_frostfree: 'fridge_smart_luxury',
    kitchen_stove: 'kitchen_stove_inox',
    kitchen_stove_inox: 'stove_cooktop',
    stove_cooktop: 'stove_chef_luxury',
    shower_basic: 'bathtub',
    shower_electric: 'bathtub',
    bathtub: 'bathtub_hydro',
    bathtub_hydro: 'ofuro',
    tv: 'tv_led',
    tv_led: 'tv_4k',
    tv_4k: 'tv_oled_luxury',
    computer: 'pc_mid',
    pc_mid: 'pc_gamer',
    pc_gamer: 'pc_ultra_luxury',
    toilet_basic: 'toilet_modern',
    bookshelf: 'bookshelf_classic',
    bookshelf_classic: 'bookshelf_luxury',
    acoustic_guitar: 'guitar_electric',
    guitar_electric: 'guitar_pro',
    keyboard_basic: 'piano_upright',
    piano_upright: 'piano_grand',
    drums_basic: 'drums_rock',
    drums_rock: 'drums_pro',
  };
  return upgrades[type] ?? null;
}

export function getFurnitureComfortBonus(items: PlacedFurniture[]): number {
  let bonus = 0;
  for (const item of items) {
    if (!item.isBroken) {
      bonus += getApplianceTierBonus(item.type).comfortBonus;
    }
    if (item.type === 'bed_luxury') bonus += 4;
    else if (item.type === 'bed_comfy' || item.type === 'dining_table' || item.type === 'bookshelf_luxury') bonus += 3;
    else if (item.type === 'bed_box' || item.type === 'sofa' || item.type === 'bookshelf_classic') bonus += 2;
    else if (
      item.type === 'bed' ||
      item.type === 'armchair' ||
      item.type === 'side_table' ||
      item.type === 'floor_lamp' ||
      item.type === 'nightstand_lamp' ||
      item.type === 'bookshelf' ||
      item.type === 'mini_lab' ||
      isInstrumentFurniture(item.type) ||
      isRugFurniture(item.type)
    ) {
      bonus += 1;
    }
  }
  return Math.min(20, bonus);
}

export function computeHouseComfortIndex(params: {
  furniture: PlacedFurniture[];
  houseTier: HouseTier;
  roomFloors?: Partial<HouseFloorMap> | null;
  messCount?: number;
  dirtyDishes?: number;
  wateredIndoorPotsCount?: number;
  wateredGardenPlotsCount?: number;
  unlockedHappinessRewards?: string[];
}): HouseComfortSummary {
  const {
    furniture,
    houseTier,
    roomFloors,
    messCount = 0,
    dirtyDishes = 0,
    wateredIndoorPotsCount = 0,
    wateredGardenPlotsCount = 0,
    unlockedHappinessRewards,
  } = params;

  let bedBest = 0;
  let bedExtra = 0;
  let appliancePoints = 0;
  let furnitureDecorPoints = 0;
  let rugPoints = 0;
  let lampPoints = 0;
  let indoorPotDecorPoints = 0;
  let hasLamp = false;

  for (const item of furniture) {
    const t = item.type;
    if (isNaturalYardDecor(t)) continue;

    // Beds
    if (isBedFurniture(t)) {
      const bedScore =
        t === 'bed_luxury'
          ? 18
          : t === 'bed_comfy'
            ? 14
            : t === 'bed_box'
              ? 11
              : t === 'bed'
                ? 8
                : 3;
      if (bedScore > bedBest) {
        if (bedBest > 0) bedExtra += Math.min(3, Math.round(bedBest * 0.25));
        bedBest = bedScore;
      } else {
        bedExtra += Math.min(3, Math.round(bedScore * 0.25));
      }
      continue;
    }

    // Lighting
    if (isLampFurniture(t)) {
      hasLamp = true;
      lampPoints = Math.min(12, lampPoints + (t === 'floor_lamp' ? 6 : 5));
      continue;
    }

    // Rugs & decor
    if (isRugFurniture(t)) {
      rugPoints = Math.min(12, rugPoints + 4);
      continue;
    }

    if (isIndoorPotFurniture(t)) {
      indoorPotDecorPoints = Math.min(8, indoorPotDecorPoints + 2);
      continue;
    }

    // Appliances (broken ones don't add comfort)
    const tierBonus = item.isBroken ? 0 : getApplianceTierBonus(t).comfortBonus;
    if (tierBonus > 0) {
      appliancePoints = Math.min(26, appliancePoints + Math.round(tierBonus * 1.45) + 2);
    } else if (
      !item.isBroken &&
      (isFridgeFurniture(t) ||
        isStoveFurniture(t) ||
        isBathFixtureFurniture(t) ||
        isToiletFurniture(t) ||
        isTvFurniture(t) ||
        isComputerFurniture(t))
    ) {
      appliancePoints = Math.min(26, appliancePoints + 2);
    }

    // Support furniture & leisure decor
    if (t === 'sofa') furnitureDecorPoints += 7;
    else if (
      t === 'dining_table' ||
      t === 'bookshelf_luxury' ||
      t === 'piano_grand' ||
      t === 'drums_pro' ||
      t === 'guitar_pro'
    ) {
      furnitureDecorPoints += 7;
    } else if (t === 'armchair' || t === 'mini_lab' || isBookshelfFurniture(t)) {
      furnitureDecorPoints += 5;
    } else if (t === 'table' || isInstrumentFurniture(t)) {
      furnitureDecorPoints += 4;
    } else if (
      t === 'side_table' ||
      t === 'kitchen_counter' ||
      t === 'easel' ||
      t === 'arcade_cabinet' ||
      t === 'phone_classic'
    ) {
      furnitureDecorPoints += 3;
    }
  }

  furnitureDecorPoints = Math.min(24, furnitureDecorPoints);
  const roomFloorPoints = Math.min(14, getRoomComfortBonus(houseTier, roomFloors) * 1.5);
  const wateredPlantsCount = Math.max(0, wateredIndoorPotsCount + wateredGardenPlotsCount);
  const wateredPlantsPoints = Math.min(
    14,
    wateredIndoorPotsCount * 5 + wateredGardenPlotsCount * 3 + indoorPotDecorPoints
  );

  const cleanFloor = messCount === 0;
  const cleanlinessPoints =
    (cleanFloor ? 10 : -Math.min(28, messCount * 14)) +
    (dirtyDishes >= 3 ? -6 : dirtyDishes === 0 ? 3 : 0);

  const cozyBoostBonus = hasHappinessBoost(unlockedHappinessRewards, 'clima_casa_acolhedora')
    ? 15
    : 0;
  const rawScore =
    bedBest +
    Math.min(6, bedExtra) +
    appliancePoints +
    furnitureDecorPoints +
    rugPoints +
    lampPoints +
    roomFloorPoints +
    wateredPlantsPoints +
    cleanlinessPoints +
    cozyBoostBonus;

  const score = Math.max(0, Math.min(100, Math.round(rawScore)));
  const label =
    score >= 80
      ? 'Super Aconchegante'
      : score >= 55
        ? 'Aconchegante'
        : score >= 30
          ? 'Agradável'
          : 'Simples';

  const energyDrainMult = Number(Math.max(0.65, 1 - (score / 100) * 0.35).toFixed(3));
  const funDrainMult = Number(Math.max(0.62, 1 - (score / 100) * 0.38).toFixed(3));
  const recoveryMult = Number(
    Math.max(0.84, Math.min(1.4, 0.92 + (score / 100) * 0.45 - Math.min(0.16, messCount * 0.08))).toFixed(3)
  );
  const drainReductionPct = Math.max(0, Math.round((1 - (energyDrainMult + funDrainMult) / 2) * 100));

  return {
    score,
    label,
    energyDrainMult,
    funDrainMult,
    recoveryMult,
    drainReductionPct,
    hasLamp,
    wateredPlantsCount,
    cleanFloor,
  };
}

export function getFurnitureSellPrice(
  type: FurnitureType,
  unlockedHappinessRewards?: string[]
): number {
  if (isNaturalYardDecor(type)) return 0;
  const info = FURNITURE_CATALOG[type];
  const base = typeof info.sellPrice === 'number' ? info.sellPrice : Math.floor(info.price * 0.5);
  return hasHappinessBoost(unlockedHappinessRewards, 'farejador_ofertas')
    ? Math.round(base * 1.15)
    : base;
}

export const BATHROOM_BOUNDS = {
  x: 620,
  y: 700,
  w: 232,
  h: 212,
};

export interface SeedInfo {
  type: SeedType;
  name: string;
  price: number;
  growthSeconds: number;
  harvestCoins?: number;
  description: string;
}

export const SEED_CATALOG: Record<SeedType, SeedInfo> = {
  carrot: {
    type: 'carrot',
    name: 'Semente de Cenoura',
    price: 12,
    growthSeconds: 22,
    description: 'Alimento natural: +30 Fome e +15 Saúde quando o pet colher.',
  },
  tomato: {
    type: 'tomato',
    name: 'Semente de Tomate',
    price: 15,
    growthSeconds: 26,
    description: 'Alimento suculento: +35 Fome e +18 Saúde.',
  },
  sunflower: {
    type: 'sunflower',
    name: 'Semente de Girassol',
    price: 18,
    growthSeconds: 24,
    description: 'Flor radiante: +20 Inspiração e +14 Diversão ao admirar.',
  },
  golden: {
    type: 'golden',
    name: 'Semente Dourada',
    price: 60,
    growthSeconds: 32,
    harvestCoins: 140,
    description: 'Fruto dourado raro: ao colher, vende direto por +140 moedas!',
  },
};

export const WORK_GIGS: WorkGig[] = [
  {
    id: 'delivery',
    title: 'Entregador Express (2h)',
    shiftHours: 2,
    durationSec: 2 * 3600,
    rewardCoins: 65,
    xpReward: 40,
    energyCost: 16,
    mentalCost: 8,
    healthDelta: 5,
    traitBoost: 'trabalhador',
  },
  {
    id: 'cafe',
    title: 'Atendente de Café (4h)',
    shiftHours: 4,
    durationSec: 4 * 3600,
    rewardCoins: 140,
    xpReward: 85,
    energyCost: 24,
    mentalCost: 12,
    healthDelta: 0,
    traitBoost: 'carinhoso',
  },
  {
    id: 'freelancer',
    title: 'Expediente Digital (8h)',
    shiftHours: 8,
    durationSec: 8 * 3600,
    rewardCoins: 300,
    xpReward: 180,
    energyCost: 34,
    mentalCost: 20,
    healthDelta: -3,
    traitBoost: 'nerd',
  },
];

export const GARDEN_PLOT_TEMPLATES: GardenPlot[] = [
  { id: 'plot-1', x: 970, y: 760, seed: null, stage: 0, watered: false, growthProgress: 0 },
  { id: 'plot-2', x: 1090, y: 760, seed: null, stage: 0, watered: false, growthProgress: 0 },
  { id: 'plot-3', x: 1210, y: 760, seed: null, stage: 0, watered: false, growthProgress: 0 },
];

// Nível 1 começa sem os 3 canteiros de plantação no quintal
export const DEFAULT_GARDEN_PLOTS: GardenPlot[] = [];

export function getUnlockedGardenPlotCountForHouseTier(houseTier: HouseTier): number {
  if (houseTier <= 0) return 0; // Kitnet (Casa Nível 1): 0 canteiros
  if (houseTier === 1) return 1; // Casa 1 Quarto (Casa Nível 2): 1 canteiro
  if (houseTier === 2) return 2; // Cozinha Separada (Casa Nível 3): 2 canteiros
  return GARDEN_PLOT_TEMPLATES.length; // Casa Grande 2 Quartos (Casa Nível 4): 3 canteiros
}

export function syncGardenPlotsForHouseTier(
  houseTier: HouseTier,
  existingPlots: GardenPlot[] = []
): GardenPlot[] {
  const count = getUnlockedGardenPlotCountForHouseTier(houseTier);
  if (count <= 0) return [];
  const existingById = new Map(existingPlots.map((p) => [p.id, p]));
  return GARDEN_PLOT_TEMPLATES.slice(0, count).map((tpl) => {
    const existing = existingById.get(tpl.id);
    return existing ? { ...tpl, ...existing, x: tpl.x, y: tpl.y } : { ...tpl };
  });
}

export const DEFAULT_FURNITURE: PlacedFurniture[] = [
  {
    id: 'starter-rug-living',
    type: 'rug_living',
    x: 490,
    y: 740,
    foodStock: 0,
    maxFoodStock: 0,
    rotation: 0,
    isStarter: true,
  },
  {
    id: 'starter-rug-bathroom',
    type: 'rug_bathroom',
    x: 726,
    y: 770,
    foodStock: 0,
    maxFoodStock: 0,
    rotation: 0,
    isStarter: true,
  },
  {
    id: 'starter-fridge',
    type: 'fridge',
    x: 820,
    y: 455,
    foodStock: 2,
    maxFoodStock: 4,
    isStarter: true,
  },
  {
    id: 'starter-indoor-trash',
    type: 'indoor_trash',
    x: 780,
    y: 500,
    foodStock: 0,
    maxFoodStock: 0,
    rotation: 0,
    isStarter: true,
  },
  {
    id: 'starter-mat',
    type: 'mat',
    x: 420,
    y: 455,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-diary',
    type: 'diary',
    x: 500,
    y: 455,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-shower',
    type: 'shower_basic',
    x: 815,
    y: 855,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-toilet',
    type: 'toilet_basic',
    x: 665,
    y: 855,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-sofa',
    type: 'sofa',
    x: 425,
    y: 625,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-table',
    type: 'table',
    x: 525,
    y: 625,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-side-table',
    type: 'side_table',
    x: 420,
    y: 725,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-phone',
    type: 'phone_classic',
    x: 420,
    y: 725,
    foodStock: 0,
    maxFoodStock: 0,
    phoneTier: 'classic',
    isStarter: true,
  },
  {
    id: 'starter-bookshelf',
    type: 'bookshelf',
    x: 490,
    y: 868,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-indoor-pot-1',
    type: 'indoor_pot',
    x: 400,
    y: 868,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-indoor-pot-2',
    type: 'indoor_pot',
    x: 574,
    y: 868,
    foodStock: 0,
    maxFoodStock: 0,
    isStarter: true,
  },
  {
    id: 'starter-kitchen-sink',
    type: 'kitchen_sink',
    x: 660,
    y: 455,
    foodStock: 0,
    maxFoodStock: 0,
    rotation: 0,
    isStarter: true,
  },
  {
    id: 'starter-kitchen-counter',
    type: 'kitchen_counter',
    x: 700,
    y: 455,
    foodStock: 0,
    maxFoodStock: 0,
    rotation: 0,
    isStarter: true,
  },
  {
    id: 'starter-kitchen-stove',
    type: 'kitchen_stove',
    x: 740,
    y: 455,
    foodStock: 0,
    maxFoodStock: 0,
    rotation: 0,
    isStarter: true,
  },
  { id: 'yard-pebble-1', type: 'pebble_stone', x: 940, y: 620, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-pebble-2', type: 'pebble_stone', x: 1020, y: 620, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-pebble-3', type: 'pebble_stone', x: 1060, y: 580, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-pebble-4', type: 'pebble_stone', x: 1140, y: 500, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-pebble-5', type: 'pebble_stone', x: 1220, y: 500, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-pebble-6', type: 'pebble_stone', x: 1140, y: 420, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-grass-1', type: 'grass_tuft', x: 940, y: 260, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-grass-2', type: 'grass_tuft', x: 1260, y: 140, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-grass-3', type: 'grass_tuft', x: 980, y: 460, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-grass-4', type: 'grass_tuft', x: 1300, y: 660, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-grass-5', type: 'grass_tuft', x: 940, y: 860, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-flower-1', type: 'wildflower', x: 980, y: 140, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-flower-2', type: 'wildflower', x: 1260, y: 340, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-flower-3', type: 'wildflower', x: 1060, y: 860, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-flower-4', type: 'wildflower', x: 1220, y: 860, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-bush-1', type: 'bush', x: 940, y: 140, foodStock: 0, maxFoodStock: 0 },
  { id: 'yard-bush-2', type: 'bush', x: 1300, y: 860, foodStock: 0, maxFoodStock: 0 },
];

export function isStarterFurniture(item: PlacedFurniture): boolean {
  return Boolean(item.isStarter || item.id.startsWith('starter-'));
}

export const HOUSE_TIERS: Record<HouseTier, HouseTierInfo> = {
  0: {
    tier: 0,
    name: 'Kitnet Compacta',
    shortName: 'Kitnet',
    price: 0,
    areaLabel: '2 cômodos · 260m²',
    description:
      'Ambiente único aconchegante integrando sala, cozinha e cantinho de descanso, com Banheiro privativo.',
    unlockedRooms: ['main', 'bathroom'],
  },
  1: {
    tier: 1,
    name: 'Casa 1 Quarto',
    shortName: '1 Quarto',
    price: 1400,
    areaLabel: '3 cômodos · 390m²',
    description:
      'Amplia a planta para a esquerda e constrói um Quarto Privativo separado para descanso.',
    unlockedRooms: ['main', 'bedroom1', 'bathroom'],
  },
  2: {
    tier: 2,
    name: 'Casa com Cozinha Separada',
    shortName: 'Cozinha Sep.',
    price: 3200,
    areaLabel: '4 cômodos · 590m²',
    description:
      'Expande a ala norte da casa e separa a Cozinha da Sala de Estar, além do Quarto Privativo.',
    unlockedRooms: ['main', 'kitchen', 'bedroom1', 'bathroom'],
  },
  3: {
    tier: 3,
    name: 'Casa Grande 2 Quartos',
    shortName: '2 Quartos',
    price: 6800,
    areaLabel: '5 cômodos · 655m²',
    description:
      'Planta máxima com 2 Quartos! Use o 2º Quarto como Escritório/Ateliê para bônus de foco e inspiração no PC e Cavalete.',
    unlockedRooms: ['main', 'kitchen', 'bedroom1', 'bedroom2', 'bathroom'],
  },
};

export const ROOM_LABELS_BY_TIER: Record<HouseTier, Partial<Record<HouseRoomId, string>>> = {
  0: {
    main: 'Área Principal',
    bathroom: 'Banheiro',
  },
  1: {
    main: 'Sala & Cozinha',
    bedroom1: 'Quarto Privativo',
    bathroom: 'Banheiro',
  },
  2: {
    main: 'Sala de Estar',
    kitchen: 'Cozinha',
    bedroom1: 'Quarto Privativo',
    bathroom: 'Banheiro',
  },
  3: {
    main: 'Sala de Estar',
    kitchen: 'Cozinha',
    bedroom1: 'Quarto 1',
    bedroom2: 'Quarto 2 · Ateliê',
    bathroom: 'Banheiro',
  },
};

export const HOUSE_TIER_REQUIRED_LEVEL: Record<HouseTier, 1 | 2 | 3 | 4> = {
  0: 1,
  1: 2,
  2: 3,
  3: 4,
};

export const HOUSE_TIER_BLUEPRINT_PIECES: Record<HouseTier, string[]> = {
  0: [],
  1: ['+1 Ampliação: Quarto Privativo'],
  2: ['+1 Ampliação: Cozinha Separada'],
  3: ['Quarto 2 · Ateliê/Escritório', 'Ala Oeste Ampliada', 'Ala Norte Ampliada'],
};

export function getMaxHouseTierForLevel(careerLevel: number): HouseTier {
  if (careerLevel <= 1) return 0;
  if (careerLevel === 2) return 1;
  if (careerLevel === 3) return 2;
  return 3;
}

export const FLOOR_STYLE_CATALOG: Record<FloorStyleId, FloorStyleInfo> = {
  taco: {
    id: 'taco',
    name: 'Madeira / Taco',
    price: 70,
    comfortBonus: 1,
    description: 'Tábuas quentes clássicas com veios naturais de madeira.',
    defaultColor: '#D9B689',
    swatches: ['#E5CCA8', '#D9B689', '#B98552', '#8D5B34', '#C49A6C'],
  },
  porcelanato: {
    id: 'porcelanato',
    name: 'Porcelanato / Cerâmica',
    price: 80,
    comfortBonus: 1,
    description: 'Lajotas brilhantes fáceis de limpar com rejunte suave.',
    defaultColor: '#EAE4DA',
    swatches: ['#F4EFE6', '#EAE4DA', '#D7E6EE', '#DCE5D7', '#D8D1C7'],
  },
  marmore: {
    id: 'marmore',
    name: 'Mármore',
    price: 110,
    comfortBonus: 2,
    description: 'Pedra polida elegante com veios sutis e alto conforto.',
    defaultColor: '#F3F1ED',
    swatches: ['#F8F7F4', '#E5E2DC', '#D8E3E8', '#E9DDD4', '#4B5056'],
  },
  xadrez: {
    id: 'xadrez',
    name: 'Xadrez Retrô',
    price: 75,
    comfortBonus: 1,
    description: 'Quadriculado clássico estiloso para cozinhas e salas retrô.',
    defaultColor: '#4E5D52',
    swatches: ['#3B3530', '#4E5D52', '#4F6D8A', '#9E4B3E', '#7C5E99'],
  },
  cimento: {
    id: 'cimento',
    name: 'Cimento Queimado',
    price: 60,
    comfortBonus: 1,
    description: 'Visual urbano moderno, resistente e econômico.',
    defaultColor: '#B5B2AA',
    swatches: ['#C8C5BE', '#B5B2AA', '#96938C', '#A6B0B5', '#C2B7A8'],
  },
  carpete: {
    id: 'carpete',
    name: 'Carpete',
    price: 90,
    comfortBonus: 2,
    description: 'Tecido fofinho e acolhedor para máximo conforto nos pés.',
    defaultColor: '#D8C8B4',
    swatches: ['#D8C8B4', '#C4D4C0', '#C6D4E5', '#E4C7CE', '#CFC3DF'],
  },
};

export const DEFAULT_ROOM_FLOORS: HouseFloorMap = {
  main: { style: 'taco', color: '#D9B689' },
  kitchen: { style: 'xadrez', color: '#5A7060' },
  bedroom1: { style: 'taco', color: '#E5CCA8' },
  bedroom2: { style: 'carpete', color: '#C6D4E5' },
  bathroom: { style: 'porcelanato', color: '#D7E6EE' },
};

export function getRoomComfortBonus(
  houseTier: HouseTier,
  roomFloors?: Partial<HouseFloorMap> | null
): number {
  const unlocked = HOUSE_TIERS[houseTier].unlockedRooms;
  let total = 0;
  for (const roomId of unlocked) {
    const cfg = roomFloors?.[roomId] ?? DEFAULT_ROOM_FLOORS[roomId];
    total += FLOOR_STYLE_CATALOG[cfg.style]?.comfortBonus ?? 1;
  }
  return total;
}

export function getHouseBounds(houseTier: HouseTier = 0): {
  x: number;
  y: number;
  w: number;
  h: number;
} {
  if (houseTier === 0) return { x: 360, y: 400, w: 500, h: 520 };
  if (houseTier === 1) return { x: 160, y: 360, w: 700, h: 560 };
  if (houseTier === 2) return { x: 120, y: 120, w: 740, h: 800 };
  return { x: 80, y: 80, w: 780, h: 840 };
}

export function getBedroom2Bounds(houseTier: HouseTier): {
  x: number;
  y: number;
  w: number;
  h: number;
} | null {
  if (houseTier < 3) return null;
  return { x: 350, y: 80, w: 250, h: 400 };
}

export function getHouseIndoorPots(
  _houseTier: HouseTier = 0
): Array<{ id: string; x: number; y: number }> {
  return [];
}

export function sortFurnitureLayers(items: PlacedFurniture[]): PlacedFurniture[] {
  const rugs = items.filter((item) => isRugFurniture(item.type)).sort((a, b) => a.y - b.y);
  const phones = items.filter((item) => isPhoneFurniture(item.type)).sort((a, b) => a.y - b.y);
  const standing = items
    .filter((item) => !isRugFurniture(item.type) && !isPhoneFurniture(item.type))
    .sort((a, b) => a.y - b.y);
  return [...rugs, ...standing, ...phones];
}

export function isPointInRoom(
  x: number,
  y: number,
  roomId: HouseRoomId,
  houseTier: HouseTier = 0
): boolean {
  const zones = getZonesForTier(houseTier);
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (z.floor === 'grass') continue;
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
      return z.roomId === roomId;
    }
  }
  return false;
}

export function getZonesForTier(houseTier: HouseTier = 0): ZoneArea[] {
  const yardZone: ZoneArea = {
    id: 'yard',
    label: 'Quintal',
    floor: 'grass',
    x: 0,
    y: 0,
    w: FENCE_RIGHT_X,
    h: WORLD_HEIGHT,
  };
  const sidewalkZone: ZoneArea = {
    id: 'sidewalk',
    label: 'Calçada Externa',
    floor: 'grass',
    x: SIDEWALK_START_X,
    y: 0,
    w: SIDEWALK_END_X - SIDEWALK_START_X,
    h: WORLD_HEIGHT,
  };
  const bathroomZone: ZoneArea = {
    id: 'bathroom',
    roomId: 'bathroom',
    label: 'Banheiro',
    floor: 'tile-bathroom',
    x: 612,
    y: 692,
    w: 248,
    h: 228,
  };

  if (houseTier === 0) {
    return [
      yardZone,
      sidewalkZone,
      {
        id: 'main',
        roomId: 'main',
        label: 'Área Principal',
        floor: 'wood-warm',
        x: 360,
        y: 400,
        w: 500,
        h: 520,
      },
      bathroomZone,
    ];
  }

  if (houseTier === 1) {
    return [
      yardZone,
      sidewalkZone,
      {
        id: 'main',
        roomId: 'main',
        label: 'Sala & Cozinha',
        floor: 'wood-warm',
        x: 160,
        y: 360,
        w: 700,
        h: 560,
      },
      {
        id: 'bedroom1',
        roomId: 'bedroom1',
        label: 'Quarto Privativo',
        floor: 'wood-cozy',
        x: 160,
        y: 360,
        w: 256,
        h: 348,
      },
      bathroomZone,
    ];
  }

  if (houseTier === 2) {
    return [
      yardZone,
      sidewalkZone,
      {
        id: 'main',
        roomId: 'main',
        label: 'Sala de Estar',
        floor: 'wood-warm',
        x: 120,
        y: 480,
        w: 740,
        h: 440,
      },
      {
        id: 'bedroom1',
        roomId: 'bedroom1',
        label: 'Quarto Privativo',
        floor: 'wood-cozy',
        x: 120,
        y: 120,
        w: 340,
        h: 360,
      },
      {
        id: 'kitchen',
        roomId: 'kitchen',
        label: 'Cozinha',
        floor: 'tile-kitchen',
        x: 460,
        y: 120,
        w: 400,
        h: 360,
      },
      bathroomZone,
    ];
  }

  return [
    yardZone,
    sidewalkZone,
    {
      id: 'main',
      roomId: 'main',
      label: 'Sala de Estar',
      floor: 'wood-warm',
      x: 80,
      y: 480,
      w: 780,
      h: 440,
    },
    {
      id: 'bedroom1',
      roomId: 'bedroom1',
      label: 'Quarto 1',
      floor: 'wood-cozy',
      x: 80,
      y: 80,
      w: 270,
      h: 400,
    },
    {
      id: 'bedroom2',
      roomId: 'bedroom2',
      label: 'Quarto 2 · Ateliê',
      floor: 'wood-cozy',
      x: 350,
      y: 80,
      w: 250,
      h: 400,
    },
    {
      id: 'kitchen',
      roomId: 'kitchen',
      label: 'Cozinha',
      floor: 'tile-kitchen',
      x: 600,
      y: 80,
      w: 260,
      h: 400,
    },
    bathroomZone,
  ];
}

const BATHROOM_WALLS: WallRect[] = [
  // Bathroom partition walls (88px doorway gap at x=682..770)
  { x: 604, y: 684, w: 16, h: 236 },
  { x: 604, y: 684, w: 78, h: 16 },
  { x: 770, y: 684, w: 90, h: 16 },
];

export function getWallsForTier(houseTier: HouseTier = 0): WallRect[] {
  if (houseTier === 0) {
    return [
      { x: 352, y: 392, w: 520, h: 20 },
      { x: 352, y: 392, w: 20, h: 540 },
      { x: 352, y: 912, w: 520, h: 20 },
      { x: 852, y: 392, w: 20, h: 128 },
      { x: 852, y: 668, w: 20, h: 264 },
      ...BATHROOM_WALLS,
    ];
  }

  if (houseTier === 1) {
    return [
      { x: 152, y: 352, w: 720, h: 20 },
      { x: 152, y: 352, w: 20, h: 580 },
      { x: 152, y: 912, w: 720, h: 20 },
      { x: 852, y: 352, w: 20, h: 168 },
      { x: 852, y: 668, w: 20, h: 264 },
      // Quarto 1 walls (doorway gap y=510..620)
      { x: 412, y: 372, w: 16, h: 138 },
      { x: 412, y: 620, w: 16, h: 100 },
      { x: 172, y: 704, w: 256, h: 16 },
      ...BATHROOM_WALLS,
    ];
  }

  if (houseTier === 2) {
    return [
      { x: 112, y: 112, w: 760, h: 20 },
      { x: 112, y: 112, w: 20, h: 820 },
      { x: 112, y: 912, w: 760, h: 20 },
      { x: 852, y: 112, w: 20, h: 408 },
      { x: 852, y: 668, w: 20, h: 264 },
      // Divider between Quarto 1 and Cozinha
      { x: 452, y: 132, w: 16, h: 348 },
      // Quarto 1 -> Sala doorway (x=220..340)
      { x: 132, y: 472, w: 88, h: 16 },
      { x: 340, y: 472, w: 128, h: 16 },
      // Cozinha -> Sala doorway (x=580..710)
      { x: 468, y: 472, w: 112, h: 16 },
      { x: 710, y: 472, w: 142, h: 16 },
      ...BATHROOM_WALLS,
    ];
  }

  return [
    { x: 72, y: 72, w: 800, h: 20 },
    { x: 72, y: 72, w: 20, h: 860 },
    { x: 72, y: 912, w: 800, h: 20 },
    { x: 852, y: 72, w: 20, h: 448 },
    { x: 852, y: 668, w: 20, h: 264 },
    // Quarto 1 / Quarto 2 divider
    { x: 342, y: 92, w: 16, h: 388 },
    // Quarto 2 / Cozinha divider
    { x: 592, y: 92, w: 16, h: 388 },
    // Quarto 1 -> Sala doorway (x=160..270)
    { x: 92, y: 472, w: 68, h: 16 },
    { x: 270, y: 472, w: 88, h: 16 },
    // Quarto 2 -> Sala doorway (x=430..530)
    { x: 358, y: 472, w: 72, h: 16 },
    { x: 530, y: 472, w: 78, h: 16 },
    // Cozinha -> Sala doorway (x=680..790)
    { x: 608, y: 472, w: 72, h: 16 },
    { x: 790, y: 472, w: 62, h: 16 },
    ...BATHROOM_WALLS,
  ];
}

export function getWindowsForTier(houseTier: HouseTier = 0): WallRect[] {
  if (houseTier === 0) {
    return [
      { x: 460, y: 394, w: 96, h: 16 },
      { x: 670, y: 394, w: 96, h: 16 },
      { x: 354, y: 600, w: 16, h: 96 },
    ];
  }
  if (houseTier === 1) {
    return [
      { x: 240, y: 354, w: 96, h: 16 },
      { x: 580, y: 354, w: 110, h: 16 },
      { x: 154, y: 600, w: 16, h: 96 },
    ];
  }
  if (houseTier === 2) {
    return [
      { x: 240, y: 114, w: 96, h: 16 },
      { x: 610, y: 114, w: 110, h: 16 },
      { x: 114, y: 670, w: 16, h: 96 },
    ];
  }
  return [
    { x: 170, y: 74, w: 96, h: 16 },
    { x: 430, y: 74, w: 96, h: 16 },
    { x: 680, y: 74, w: 96, h: 16 },
    { x: 74, y: 690, w: 16, h: 96 },
  ];
}

export function getIndoorWindowSpotsForTier(houseTier: HouseTier = 0): Vec2[] {
  if (houseTier === 0) {
    return [
      { x: 508, y: 448 },
      { x: 718, y: 448 },
      { x: 408, y: 648 },
    ];
  }
  if (houseTier === 1) {
    return [
      { x: 288, y: 408 },
      { x: 635, y: 408 },
      { x: 208, y: 752 },
    ];
  }
  if (houseTier === 2) {
    return [
      { x: 288, y: 168 },
      { x: 665, y: 168 },
      { x: 168, y: 718 },
    ];
  }
  return [
    { x: 218, y: 128 },
    { x: 478, y: 128 },
    { x: 728, y: 128 },
    { x: 128, y: 738 },
  ];
}

export function getDoorwayZonesForTier(houseTier: HouseTier = 0): WallRect[] {
  const baseZones: WallRect[] = [
    { x: 830, y: 515, w: 60, h: 160 }, // Front door
    { x: 676, y: 662, w: 100, h: 58 }, // Bathroom door
    { x: 915, y: 710, w: 350, h: 100 }, // Garden plots
    { x: 1270, y: 465, w: 105, h: 110 }, // Work gate
  ];
  if (houseTier === 1) {
    baseZones.push({ x: 392, y: 505, w: 56, h: 120 });
  } else if (houseTier === 2) {
    baseZones.push(
      { x: 215, y: 450, w: 130, h: 60 },
      { x: 575, y: 450, w: 140, h: 60 }
    );
  } else if (houseTier === 3) {
    baseZones.push(
      { x: 155, y: 450, w: 120, h: 60 },
      { x: 425, y: 450, w: 110, h: 60 },
      { x: 675, y: 450, w: 120, h: 60 }
    );
  }
  return baseZones;
}

export const ZONES: ZoneArea[] = getZonesForTier(3);
export const WALLS: WallRect[] = getWallsForTier(3);

export interface StaticObstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'pond';
}

export const STATIC_OBSTACLES: StaticObstacle[] = [
  { x: 1060, y: 200, w: 165, h: 125, kind: 'pond' },
];

export function getTimeOfDayFromClock(date: Date = new Date()): TimeOfDay {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes >= 5 * 60 + 30 && minutes < 17 * 60) return 'day';
  if (minutes >= 17 * 60 && minutes < 20 * 60) return 'dusk';
  return 'night';
}

function rectsOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function isPointBlocked(
  x: number,
  y: number,
  padding = 18,
  houseTier: HouseTier = 0
): boolean {
  if (x < 42 + padding || x > SIDEWALK_END_X - padding) return true;
  if (y < 42 + padding || y > WORLD_HEIGHT - 42 - padding) return true;

  // Backyard right fence segments enclosing the yard (leaving Work Gate open y=478..562)
  const fenceHalfThick = 7;
  const fenceX = FENCE_RIGHT_X - fenceHalfThick;
  const fenceW = fenceHalfThick * 2;
  if (
    rectsOverlap(
      x - padding,
      y - padding,
      padding * 2,
      padding * 2,
      fenceX,
      36,
      fenceW,
      WORK_GATE.y - 42 - 36
    ) ||
    rectsOverlap(
      x - padding,
      y - padding,
      padding * 2,
      padding * 2,
      fenceX,
      WORK_GATE.y + 42,
      fenceW,
      WORLD_HEIGHT - 36 - (WORK_GATE.y + 42)
    )
  ) {
    return true;
  }

  const walls = getWallsForTier(houseTier);
  for (const wall of walls) {
    if (
      rectsOverlap(
        x - padding,
        y - padding,
        padding * 2,
        padding * 2,
        wall.x,
        wall.y,
        wall.w,
        wall.h
      )
    ) {
      return true;
    }
  }

  for (const obs of STATIC_OBSTACLES) {
    if (
      rectsOverlap(
        x - padding,
        y - padding,
        padding * 2,
        padding * 2,
        obs.x,
        obs.y,
        obs.w,
        obs.h
      )
    ) {
      return true;
    }
  }

  return false;
}

export function isInsideBathroom(x: number, y: number, radius = 16): boolean {
  return (
    x - radius >= BATHROOM_BOUNDS.x &&
    x + radius <= BATHROOM_BOUNDS.x + BATHROOM_BOUNDS.w &&
    y - radius >= BATHROOM_BOUNDS.y &&
    y + radius <= BATHROOM_BOUNDS.y + BATHROOM_BOUNDS.h
  );
}

export function isInsideHouseBounds(
  x: number,
  y: number,
  margin = 12,
  houseTier: HouseTier = 0
): boolean {
  const hb = getHouseBounds(houseTier);
  return (
    x >= hb.x + margin &&
    x <= hb.x + hb.w - margin &&
    y >= hb.y + margin &&
    y <= hb.y + hb.h - margin
  );
}

export function canPlaceFurniture(
  x: number,
  y: number,
  radius: number,
  existing: PlacedFurniture[],
  ignoreId?: string,
  furnitureType?: FurnitureType,
  houseTier: HouseTier = 0,
  rotation = 0
): boolean {
  const isRug = Boolean(furnitureType && isRugFurniture(furnitureType));
  if (isPointBlocked(x, y, isRug ? 16 : radius * 0.75, houseTier)) {
    return false;
  }
  if (x + (isRug ? 16 : radius) > FENCE_RIGHT_X - 10) {
    return false;
  }

  const hb = getHouseBounds(houseTier);
  const insideInterior = isInsideHouseBounds(x, y, 8, houseTier);

  if (isRug && furnitureType) {
    const rotated = rotation === 90 || rotation === 270;
    const baseHw =
      furnitureType === 'rug_living' ? 110 : furnitureType === 'rug_bedroom' ? 62 : 32;
    const baseHh =
      furnitureType === 'rug_living' ? 75 : furnitureType === 'rug_bedroom' ? 38 : 16;
    const hw = rotated ? baseHh : baseHw;
    const hh = rotated ? baseHw : baseHh;
    if (
      !insideInterior ||
      x - hw < hb.x + 12 ||
      x + hw > hb.x + hb.w - 12 ||
      y - hh < hb.y + 12 ||
      y + hh > hb.y + hb.h - 12
    ) {
      return false;
    }
    const walls = getWallsForTier(houseTier);
    for (const wall of walls) {
      if (rectsOverlap(x - hw + 4, y - hh + 4, (hw - 4) * 2, (hh - 4) * 2, wall.x, wall.y, wall.w, wall.h)) {
        return false;
      }
    }
    for (const item of existing) {
      if (ignoreId && item.id === ignoreId) continue;
      if (!isRugFurniture(item.type)) continue;
      const itemRadius = FURNITURE_CATALOG[item.type].radius;
      const dist = Math.hypot(x - item.x, y - item.y);
      if (dist < radius + itemRadius + 6) {
        return false;
      }
    }
    return true;
  }

  if (furnitureType && isBathFurniture(furnitureType) && !isInsideBathroom(x, y, radius * 0.75)) {
    return false;
  }

  if (furnitureType && isYardOnlyFurniture(furnitureType)) {
    const insideHouseFootprint =
      x > hb.x - 14 && x < hb.x + hb.w + 14 && y > hb.y - 14 && y < hb.y + hb.h + 14;
    if (insideHouseFootprint) {
      return false;
    }
  }

  if (furnitureType && isIndoorOnlyFurniture(furnitureType)) {
    if (!insideInterior) {
      return false;
    }
  }

  const doorwayZones = getDoorwayZonesForTier(houseTier);
  for (const d of doorwayZones) {
    if (rectsOverlap(x - radius, y - radius, radius * 2, radius * 2, d.x, d.y, d.w, d.h)) {
      return false;
    }
  }

  for (const pot of getHouseIndoorPots(houseTier)) {
    if (Math.hypot(x - pot.x, y - pot.y) < radius + 32) {
      return false;
    }
  }

  const isYardNatural = Boolean(furnitureType && isNaturalYardDecor(furnitureType));
  const isModularKitchen = Boolean(furnitureType && isModularKitchenFurniture(furnitureType));
  const isPhone = Boolean(furnitureType && isPhoneFurniture(furnitureType));
  for (const item of existing) {
    if (ignoreId && item.id === ignoreId) continue;
    // Flat floor rugs never block standing furniture above them
    if (isRugFurniture(item.type)) continue;
    // Classic phone may rest directly on top of a side table or coffee table
    if (isPhone && (item.type === 'side_table' || item.type === 'table')) continue;
    if ((furnitureType === 'side_table' || furnitureType === 'table') && isPhoneFurniture(item.type)) {
      continue;
    }
    const itemRadius = FURNITURE_CATALOG[item.type].radius;
    const dist = Math.hypot(x - item.x, y - item.y);
    const bothModularKitchen = isModularKitchen && isModularKitchenFurniture(item.type);
    const minSpacing =
      isYardNatural || isNaturalYardDecor(item.type) || bothModularKitchen ? 2 : 14;
    if (dist < radius + itemRadius + minSpacing) {
      return false;
    }
  }

  return true;
}

export function snapToGridCenter(x: number, y: number): Vec2 {
  const col = Math.max(1, Math.min(NAV_COLS - 2, Math.floor(x / NAV_CELL_SIZE)));
  const row = Math.max(1, Math.min(NAV_ROWS - 2, Math.floor(y / NAV_CELL_SIZE)));
  return {
    x: col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2,
    y: row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2,
  };
}

export interface ReorganizeFurnitureResult {
  placed: PlacedFurniture[];
  movedToInventory: FurnitureType[];
  relocatedCount: number;
}

function getRugHalfExtents(
  type: FurnitureType,
  rotation = 0
): { hw: number; hh: number } {
  const rotated = rotation === 90 || rotation === 270;
  const baseHw = type === 'rug_living' ? 110 : type === 'rug_bedroom' ? 62 : 32;
  const baseHh = type === 'rug_living' ? 75 : type === 'rug_bedroom' ? 38 : 16;
  return {
    hw: rotated ? baseHh : baseHw,
    hh: rotated ? baseHw : baseHh,
  };
}

function isRugPlacementCleanForTier(
  x: number,
  y: number,
  type: FurnitureType,
  rotation: number,
  placedRugs: PlacedFurniture[],
  houseTier: HouseTier,
  ignoreId?: string
): boolean {
  const radius = FURNITURE_CATALOG[type].radius;
  if (!canPlaceFurniture(x, y, radius, placedRugs, ignoreId, type, houseTier, rotation)) {
    return false;
  }

  const { hw, hh } = getRugHalfExtents(type, rotation);
  const doorways = getDoorwayZonesForTier(houseTier);
  for (const d of doorways) {
    if (
      rectsOverlap(
        x - hw + 4,
        y - hh + 4,
        (hw - 4) * 2,
        (hh - 4) * 2,
        d.x,
        d.y,
        d.w,
        d.h
      )
    ) {
      return false;
    }
  }

  for (const existing of placedRugs) {
    if (ignoreId && existing.id === ignoreId) continue;
    if (!isRugFurniture(existing.type)) continue;
    const { hw: eHw, hh: eHh } = getRugHalfExtents(existing.type, existing.rotation ?? 0);
    if (
      rectsOverlap(
        x - hw - 3,
        y - hh - 3,
        (hw + 3) * 2,
        (hh + 3) * 2,
        existing.x - eHw,
        existing.y - eHh,
        eHw * 2,
        eHh * 2
      )
    ) {
      return false;
    }
  }

  if (type === 'rug_bathroom') {
    return isInsideBathroom(x, y, 10);
  }
  if (type === 'rug_bedroom' && houseTier >= 1) {
    return (
      isPointInRoom(x, y, 'bedroom1', houseTier) ||
      isPointInRoom(x, y, 'bedroom2', houseTier)
    );
  }
  if (type === 'rug_living') {
    if (!isPointInRoom(x, y, 'main', houseTier)) return false;
    // Prevent living room rug corners from bleeding into bathroom or bedrooms
    const corners: Vec2[] = [
      { x: x - hw + 6, y: y - hh + 6 },
      { x: x + hw - 6, y: y - hh + 6 },
      { x: x - hw + 6, y: y + hh - 6 },
      { x: x + hw - 6, y: y + hh - 6 },
    ];
    return corners.every((c) => isPointInRoom(c.x, c.y, 'main', houseTier));
  }
  return true;
}

function getPreferredRoomAnchor(
  type: FurnitureType,
  houseTier: HouseTier,
  fallbackPos?: Vec2
): { anchor: Vec2; preferredRoom?: HouseRoomId } {
  const hb = getHouseBounds(houseTier);
  if (isBathFurniture(type) || type === 'rug_bathroom') {
    return { anchor: { x: 726, y: 770 }, preferredRoom: 'bathroom' };
  }
  if (type === 'fishing_rod') {
    return { anchor: { x: 1020, y: 260 } };
  }
  if (type === 'basketball_hoop') {
    return { anchor: { x: 1100, y: 460 } };
  }
  if (isYardOnlyFurniture(type)) {
    return { anchor: { x: 1060, y: 460 } };
  }
  if (isModularKitchenFurniture(type)) {
    return {
      anchor: houseTier >= 2 ? { x: 660, y: 180 } : { x: 700, y: 455 },
      preferredRoom: houseTier >= 2 ? 'kitchen' : 'main',
    };
  }
  if (isBedFurniture(type) || type === 'nightstand_lamp' || type === 'rug_bedroom') {
    if (houseTier >= 1) {
      return {
        anchor: { x: hb.x + 120, y: hb.y + 120 },
        preferredRoom: 'bedroom1',
      };
    }
    return { anchor: { x: 420, y: 460 }, preferredRoom: 'main' };
  }
  if (type === 'rug_living') {
    return {
      anchor:
        houseTier === 1
          ? { x: 560, y: 580 }
          : houseTier >= 2
            ? { x: 480, y: 680 }
            : { x: 490, y: 740 },
      preferredRoom: 'main',
    };
  }
  const defaultIndoorCenter: Vec2 = {
    x: Math.round((hb.x + hb.w * 0.45) / NAV_CELL_SIZE) * NAV_CELL_SIZE + 20,
    y: Math.round((hb.y + hb.h * 0.55) / NAV_CELL_SIZE) * NAV_CELL_SIZE + 20,
  };
  return {
    anchor: fallbackPos ?? defaultIndoorCenter,
    preferredRoom: isIndoorOnlyFurniture(type) ? 'main' : undefined,
  };
}

export function findFirstValidGridSpot(
  type: FurnitureType,
  existing: PlacedFurniture[],
  preferPos?: Vec2,
  houseTier: HouseTier = 0
): Vec2 {
  const radius = FURNITURE_CATALOG[type].radius;
  const bathOnly = isBathFurniture(type);
  const yardOnly = isYardOnlyFurniture(type);
  const indoorOnly = isIndoorOnlyFurniture(type);
  const hb = getHouseBounds(houseTier);

  if (isPhoneFurniture(type)) {
    const sideTable =
      existing.find((f) => f.type === 'side_table') ?? existing.find((f) => f.type === 'table');
    if (
      sideTable &&
      canPlaceFurniture(sideTable.x, sideTable.y, radius, existing, undefined, type, houseTier)
    ) {
      return { x: sideTable.x, y: sideTable.y };
    }
  }

  const { anchor, preferredRoom } = getPreferredRoomAnchor(type, houseTier, preferPos);

  const candidates: Vec2[] = [];
  const startCol = bathOnly
    ? 15
    : yardOnly
      ? 22
      : Math.max(2, Math.floor((hb.x + 12) / NAV_CELL_SIZE));
  const endCol = bathOnly ? 20 : yardOnly ? 32 : 21;
  const startRow = bathOnly
    ? 17
    : yardOnly
      ? 2
      : Math.max(2, Math.floor((hb.y + 12) / NAV_CELL_SIZE));
  const endRow = 22;

  for (let row = startRow; row <= endRow; row++) {
    for (let col = startCol; col <= endCol; col++) {
      const cx = col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
      const cy = row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
      if (canPlaceFurniture(cx, cy, radius, existing, undefined, type, houseTier)) {
        candidates.push({ x: cx, y: cy });
      }
    }
  }

  if (candidates.length === 0 && !bathOnly && !yardOnly && !indoorOnly && !isRugFurniture(type)) {
    for (let row = 2; row <= 22; row++) {
      for (let col = 22; col <= 32; col++) {
        const cx = col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
        const cy = row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
        if (canPlaceFurniture(cx, cy, radius, existing, undefined, type, houseTier)) {
          candidates.push({ x: cx, y: cy });
        }
      }
    }
  }

  if (candidates.length === 0) {
    return snapToGridCenter(anchor.x, anchor.y);
  }

  candidates.sort((a, b) => {
    const aRoomMatch = preferredRoom && isPointInRoom(a.x, a.y, preferredRoom, houseTier) ? 0 : 1;
    const bRoomMatch = preferredRoom && isPointInRoom(b.x, b.y, preferredRoom, houseTier) ? 0 : 1;
    if (aRoomMatch !== bRoomMatch) return aRoomMatch - bRoomMatch;
    return (
      Math.hypot(a.x - anchor.x, a.y - anchor.y) -
      Math.hypot(b.x - anchor.x, b.y - anchor.y)
    );
  });
  return candidates[0];
}

function findStrictValidSpotForTier(
  item: PlacedFurniture,
  placed: PlacedFurniture[],
  houseTier: HouseTier
): { x: number; y: number; rotation: 0 | 90 | 180 | 270 } | null {
  const type = item.type;
  const radius = FURNITURE_CATALOG[type].radius;
  const baseRot = (item.rotation ?? 0) as 0 | 90 | 180 | 270;
  const isRug = isRugFurniture(type);
  const bathOnly = isBathFurniture(type) || type === 'rug_bathroom';
  const yardOnly = isYardOnlyFurniture(type);
  const indoorOnly = isIndoorOnlyFurniture(type);
  const hb = getHouseBounds(houseTier);
  const { anchor, preferredRoom } = getPreferredRoomAnchor(type, houseTier, {
    x: item.x,
    y: item.y,
  });

  const startCol = bathOnly
    ? 15
    : yardOnly
      ? 22
      : Math.max(1, Math.floor((hb.x + 8) / NAV_CELL_SIZE));
  const endCol = bathOnly ? 20 : yardOnly ? 32 : 21;
  const startRow = bathOnly
    ? 17
    : yardOnly
      ? 2
      : Math.max(1, Math.floor((hb.y + 8) / NAV_CELL_SIZE));
  const endRow = 22;

  const rotationsToTry: Array<0 | 90 | 180 | 270> = isRug
    ? [
        baseRot,
        baseRot === 90 || baseRot === 270 ? 0 : 90,
      ]
    : [baseRot];

  const stepOffsets = isRug ? [0, 20] : [0];
  const candidates: Array<{
    x: number;
    y: number;
    rotation: 0 | 90 | 180 | 270;
    score: number;
  }> = [];

  for (const rot of rotationsToTry) {
    for (let row = startRow; row <= endRow; row++) {
      for (let col = startCol; col <= endCol; col++) {
        for (const ox of stepOffsets) {
          for (const oy of stepOffsets) {
            const cx = col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2 + ox;
            const cy = row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2 + oy;
            const ok = isRug
              ? isRugPlacementCleanForTier(cx, cy, type, rot, placed, houseTier)
              : canPlaceFurniture(cx, cy, radius, placed, undefined, type, houseTier, rot);
            if (!ok) continue;

            const roomPenalty =
              preferredRoom && !isPointInRoom(cx, cy, preferredRoom, houseTier) ? 10000 : 0;
            const rotPenalty = rot !== baseRot ? 80 : 0;
            const distToOld = Math.hypot(cx - item.x, cy - item.y);
            const distToAnchor = Math.hypot(cx - anchor.x, cy - anchor.y);
            const score = roomPenalty + rotPenalty + distToAnchor * 0.65 + distToOld * 0.35;
            candidates.push({ x: cx, y: cy, rotation: rot, score });
          }
        }
      }
    }
  }

  if (candidates.length === 0 && !bathOnly && !yardOnly && !indoorOnly && !isRug) {
    for (let row = 2; row <= 22; row++) {
      for (let col = 22; col <= 32; col++) {
        const cx = col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
        const cy = row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
        if (canPlaceFurniture(cx, cy, radius, placed, undefined, type, houseTier, baseRot)) {
          const score = 20000 + Math.hypot(cx - item.x, cy - item.y);
          candidates.push({ x: cx, y: cy, rotation: baseRot, score });
        }
      }
    }
  }

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => a.score - b.score);
  return {
    x: candidates[0].x,
    y: candidates[0].y,
    rotation: candidates[0].rotation,
  };
}

export function reorganizeFurnitureForHouseTier(
  items: PlacedFurniture[],
  houseTier: HouseTier
): ReorganizeFurnitureResult {
  const placed: PlacedFurniture[] = [];
  const movedToInventory: FurnitureType[] = [];
  let relocatedCount = 0;

  // Track phones paired on top of a side_table or table so they travel together if the table moves
  const phonePairedTableId = new Map<string, string>();
  const tables = items.filter((f) => f.type === 'side_table' || f.type === 'table');
  for (const item of items) {
    if (!isPhoneFurniture(item.type)) continue;
    const matchTable = tables.find((t) => Math.hypot(t.x - item.x, t.y - item.y) <= 14);
    if (matchTable) {
      phonePairedTableId.set(item.id, matchTable.id);
    }
  }

  const rugs = items.filter((f) => isRugFurniture(f.type));
  const standing = items.filter(
    (f) => !isRugFurniture(f.type) && !isPhoneFurniture(f.type)
  );
  const phones = items.filter((f) => isPhoneFurniture(f.type));

  // Phase 1: Revalidate/relocate rugs first (checking walls, doorways, room bounds, other rugs)
  for (const rug of rugs) {
    const rot = (rug.rotation ?? 0) as 0 | 90 | 180 | 270;
    if (isRugPlacementCleanForTier(rug.x, rug.y, rug.type, rot, placed, houseTier, rug.id)) {
      placed.push(rug);
      continue;
    }
    const found = findStrictValidSpotForTier(rug, placed, houseTier);
    if (found) {
      placed.push({ ...rug, x: found.x, y: found.y, rotation: found.rotation });
      relocatedCount += 1;
    } else {
      movedToInventory.push(rug.type);
    }
  }

  // Phase 2: Revalidate/relocate standing furniture (checking walls, bounds, doorways, collisions)
  for (const item of standing) {
    const radius = FURNITURE_CATALOG[item.type].radius;
    const rot = (item.rotation ?? 0) as 0 | 90 | 180 | 270;
    const yardOnly = isYardOnlyFurniture(item.type);
    const insideHouse = isInsideHouseBounds(item.x, item.y, 12, houseTier);
    const strayedOutside = !yardOnly && item.x < 855 && !insideHouse;

    const currentValid =
      !strayedOutside &&
      canPlaceFurniture(item.x, item.y, radius, placed, item.id, item.type, houseTier, rot);

    if (currentValid) {
      placed.push(item);
      continue;
    }

    const found = findStrictValidSpotForTier(item, placed, houseTier);
    if (found) {
      placed.push({ ...item, x: found.x, y: found.y, rotation: found.rotation });
      relocatedCount += 1;
    } else {
      movedToInventory.push(item.type);
    }
  }

  // Phase 3: Revalidate/relocate phones (keeping them paired with their table if applicable)
  for (const phone of phones) {
    const radius = FURNITURE_CATALOG[phone.type].radius;
    const pairedId = phonePairedTableId.get(phone.id);
    if (pairedId) {
      const relocatedTable = placed.find((f) => f.id === pairedId);
      if (
        relocatedTable &&
        canPlaceFurniture(
          relocatedTable.x,
          relocatedTable.y,
          radius,
          placed,
          phone.id,
          phone.type,
          houseTier,
          phone.rotation ?? 0
        )
      ) {
        if (
          Math.hypot(relocatedTable.x - phone.x, relocatedTable.y - phone.y) > 2
        ) {
          relocatedCount += 1;
        }
        placed.push({ ...phone, x: relocatedTable.x, y: relocatedTable.y });
        continue;
      }
    }

    const currentValid = canPlaceFurniture(
      phone.x,
      phone.y,
      radius,
      placed,
      phone.id,
      phone.type,
      houseTier,
      phone.rotation ?? 0
    );
    if (currentValid) {
      placed.push(phone);
      continue;
    }

    const anyFreeTable = placed.find(
      (t) =>
        (t.type === 'side_table' || t.type === 'table') &&
        !placed.some(
          (other) => isPhoneFurniture(other.type) && Math.hypot(other.x - t.x, other.y - t.y) < 12
        ) &&
        canPlaceFurniture(t.x, t.y, radius, placed, phone.id, phone.type, houseTier)
    );
    if (anyFreeTable) {
      placed.push({ ...phone, x: anyFreeTable.x, y: anyFreeTable.y });
      relocatedCount += 1;
      continue;
    }

    const found = findStrictValidSpotForTier(phone, placed, houseTier);
    if (found) {
      placed.push({ ...phone, x: found.x, y: found.y, rotation: found.rotation });
      relocatedCount += 1;
    } else {
      movedToInventory.push(phone.type);
    }
  }

  return {
    placed: sortFurnitureLayers(placed),
    movedToInventory,
    relocatedCount,
  };
}

export function relocateOutOfBoundsFurniture(
  items: PlacedFurniture[],
  houseTier: HouseTier
): PlacedFurniture[] {
  return reorganizeFurnitureForHouseTier(items, houseTier).placed;
}

const WALKABLE_GRID_CACHE = new Map<HouseTier, boolean[][]>();

function getWalkableGrid(houseTier: HouseTier = 0): boolean[][] {
  const cached = WALKABLE_GRID_CACHE.get(houseTier);
  if (cached) return cached;
  const grid: boolean[][] = [];
  for (let row = 0; row < NAV_ROWS; row++) {
    const rowArr: boolean[] = [];
    for (let col = 0; col < NAV_COLS; col++) {
      const cx = col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
      const cy = row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2;
      rowArr.push(!isPointBlocked(cx, cy, 16, houseTier));
    }
    grid.push(rowArr);
  }
  WALKABLE_GRID_CACHE.set(houseTier, grid);
  return grid;
}

function toCell(x: number, y: number): { col: number; row: number } {
  return {
    col: Math.max(0, Math.min(NAV_COLS - 1, Math.floor(x / NAV_CELL_SIZE))),
    row: Math.max(0, Math.min(NAV_ROWS - 1, Math.floor(y / NAV_CELL_SIZE))),
  };
}

function cellCenter(col: number, row: number): Vec2 {
  return {
    x: col * NAV_CELL_SIZE + NAV_CELL_SIZE / 2,
    y: row * NAV_CELL_SIZE + NAV_CELL_SIZE / 2,
  };
}

function findNearestWalkableCell(
  col: number,
  row: number,
  grid: boolean[][]
): { col: number; row: number } {
  if (grid[row]?.[col]) return { col, row };

  const visited = new Set<string>();
  const queue: Array<{ col: number; row: number }> = [{ col, row }];
  visited.add(`${col},${row}`);

  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (grid[cur.row]?.[cur.col]) {
      return cur;
    }
    for (const [dc, dr] of dirs) {
      const nc = cur.col + dc;
      const nr = cur.row + dr;
      if (nc < 0 || nc >= NAV_COLS || nr < 0 || nr >= NAV_ROWS) continue;
      const key = `${nc},${nr}`;
      if (!visited.has(key)) {
        visited.add(key);
        queue.push({ col: nc, row: nr });
      }
    }
  }

  return { col: 13, row: 15 };
}

export function findPath(start: Vec2, goal: Vec2, houseTier: HouseTier = 0): Vec2[] {
  const grid = getWalkableGrid(houseTier);
  const rawStart = toCell(start.x, start.y);
  const rawGoal = toCell(goal.x, goal.y);

  const s = findNearestWalkableCell(rawStart.col, rawStart.row, grid);
  const g = findNearestWalkableCell(rawGoal.col, rawGoal.row, grid);

  if (s.col === g.col && s.row === g.row) {
    return [
      !isPointBlocked(goal.x, goal.y, 16, houseTier) ? goal : cellCenter(g.col, g.row),
    ];
  }

  const total = NAV_COLS * NAV_ROWS;
  const cameFrom = new Int32Array(total).fill(-1);
  const gScore = new Float32Array(total).fill(Infinity);
  const closed = new Uint8Array(total);

  const startIdx = s.row * NAV_COLS + s.col;
  const goalIdx = g.row * NAV_COLS + g.col;
  gScore[startIdx] = 0;

  const open: number[] = [startIdx];

  const dirs = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [-1, 1, 1.414],
    [1, -1, 1.414],
    [-1, -1, 1.414],
  ] as const;

  while (open.length > 0) {
    let bestPos = 0;
    let bestF = Infinity;
    for (let i = 0; i < open.length; i++) {
      const idx = open[i];
      const c = idx % NAV_COLS;
      const r = Math.floor(idx / NAV_COLS);
      const h = Math.hypot(g.col - c, g.row - r);
      const f = gScore[idx] + h;
      if (f < bestF) {
        bestF = f;
        bestPos = i;
      }
    }

    const current = open.splice(bestPos, 1)[0];
    if (current === goalIdx) {
      const cells: Vec2[] = [];
      let cur = goalIdx;
      while (cur !== -1 && cur !== startIdx) {
        const c = cur % NAV_COLS;
        const r = Math.floor(cur / NAV_COLS);
        cells.push(cellCenter(c, r));
        cur = cameFrom[cur];
      }
      cells.reverse();
      if (cells.length > 0 && !isPointBlocked(goal.x, goal.y, 16, houseTier)) {
        cells[cells.length - 1] = goal;
      }
      return cells;
    }

    closed[current] = 1;
    const cc = current % NAV_COLS;
    const cr = Math.floor(current / NAV_COLS);

    for (const [dc, dr, cost] of dirs) {
      const nc = cc + dc;
      const nr = cr + dr;
      if (nc < 0 || nc >= NAV_COLS || nr < 0 || nr >= NAV_ROWS) continue;
      if (!grid[nr][nc]) continue;
      if (dc !== 0 && dr !== 0) {
        if (!grid[cr][nc] || !grid[nr][cc]) continue;
      }

      const nIdx = nr * NAV_COLS + nc;
      if (closed[nIdx]) continue;

      const tentativeG = gScore[current] + cost;
      if (tentativeG < gScore[nIdx]) {
        cameFrom[nIdx] = current;
        gScore[nIdx] = tentativeG;
        if (!open.includes(nIdx)) {
          open.push(nIdx);
        }
      }
    }
  }

  return [cellCenter(g.col, g.row)];
}

export const INDOOR_WINDOW_SPOTS: Vec2[] = getIndoorWindowSpotsForTier(0);

export function getRandomWalkablePoint(houseTier: HouseTier = 0): Vec2 {
  for (let i = 0; i < 40; i++) {
    const x = 95 + Math.random() * (FENCE_RIGHT_X - 150);
    const y = 95 + Math.random() * (WORLD_HEIGHT - 190);
    if (!isPointBlocked(x, y, 22, houseTier)) {
      return { x, y };
    }
  }
  return { x: 540, y: 620 };
}

export function getRandomIndoorWalkablePoint(houseTier: HouseTier = 0): Vec2 {
  const hb = getHouseBounds(houseTier);
  for (let i = 0; i < 40; i++) {
    const x = hb.x + 28 + Math.random() * Math.max(80, hb.w - 56);
    const y = hb.y + 28 + Math.random() * Math.max(80, hb.h - 56);
    if (!isPointBlocked(x, y, 22, houseTier)) {
      return { x, y };
    }
  }
  return { x: 540, y: 620 };
}

export function getZoneNameAt(x: number, y: number, houseTier: HouseTier = 0): string {
  const zones = getZonesForTier(houseTier);
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
      return z.label;
    }
  }
  return 'Quintal';
}

export function isPointInsideHouse(
  x: number,
  y: number,
  houseTier: HouseTier = 0
): boolean {
  const zones = getZonesForTier(houseTier);
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (z.floor === 'grass') continue;
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
      return true;
    }
  }
  return false;
}

export function isPetSeeingFurniture(
  petPos: Vec2,
  furnPos: Vec2,
  houseTier: HouseTier = 0
): boolean {
  const petInside = isPointInsideHouse(petPos.x, petPos.y, houseTier);
  const furnInside = isPointInsideHouse(furnPos.x, furnPos.y, houseTier);
  if (petInside !== furnInside) return false;
  const dist = Math.hypot(petPos.x - furnPos.x, petPos.y - furnPos.y);
  const petZone = getZoneNameAt(petPos.x, petPos.y, houseTier);
  const furnZone = getZoneNameAt(furnPos.x, furnPos.y, houseTier);
  if (petZone === furnZone) {
    return dist < 430;
  }
  return dist < 145;
}

export function getSpawnableMessSpot(
  houseTier: HouseTier,
  furniture: PlacedFurniture[],
  existingMesses: Array<{ x: number; y: number }>
): Vec2 | null {
  const hb = getHouseBounds(houseTier);
  const doorways = getDoorwayZonesForTier(houseTier);
  for (let attempt = 0; attempt < 45; attempt++) {
    const x = hb.x + 48 + Math.random() * Math.max(80, hb.w - 96);
    const y = hb.y + 48 + Math.random() * Math.max(80, hb.h - 96);
    if (isPointBlocked(x, y, 22, houseTier)) continue;
    if (
      doorways.some((d) =>
        rectsOverlap(x - 22, y - 22, 44, 44, d.x, d.y, d.w, d.h)
      )
    ) {
      continue;
    }
    const nearFurniture = furniture.some(
      (f) =>
        !isRugFurniture(f.type) &&
        Math.hypot(x - f.x, y - f.y) < FURNITURE_CATALOG[f.type].radius + 26
    );
    if (nearFurniture) continue;
    const nearOtherMess = existingMesses.some((m) => Math.hypot(x - m.x, y - m.y) < 75);
    if (nearOtherMess) continue;
    return { x: Math.round(x), y: Math.round(y) };
  }
  return null;
}

export function getGateExitSpawn(): Vec2 {
  return { x: WORK_GATE.x, y: WORK_GATE.y };
}

export function getHouseReturnDestination(
  houseTier: HouseTier = 0,
  furniture: PlacedFurniture[] = []
): Vec2 {
  const candidates: Vec2[] = [
    { x: 640, y: 594 },
    { x: 560, y: 594 },
    { x: 700, y: 594 },
    { x: 540, y: 630 },
    { x: 680, y: 540 },
    { x: 520, y: 540 },
  ];

  const isSpotSafe = (pt: Vec2): boolean => {
    if (isPointBlocked(pt.x, pt.y, 20, houseTier)) return false;
    return !furniture.some(
      (f) =>
        !isRugFurniture(f.type) &&
        Math.hypot(pt.x - f.x, pt.y - f.y) < FURNITURE_CATALOG[f.type].radius + 20
    );
  };

  for (const pt of candidates) {
    if (isSpotSafe(pt)) return pt;
  }

  for (let i = 0; i < 30; i++) {
    const pt = getRandomIndoorWalkablePoint(houseTier);
    if (isSpotSafe(pt)) return pt;
  }

  return getRandomIndoorWalkablePoint(houseTier);
}

export function buildReturnFromGatePath(
  houseTier: HouseTier = 0,
  furniture: PlacedFurniture[] = []
): Vec2[] {
  const approach: Vec2 = { x: WORK_GATE.approachX, y: WORK_GATE.approachY };
  const indoorGoal = getHouseReturnDestination(houseTier, furniture);
  const indoorPath = findPath(approach, indoorGoal, houseTier);
  return [approach, ...indoorPath];
}

export function isPointOnMailbox(point: Vec2): boolean {
  return Math.hypot(point.x - HOUSE_MAILBOX.x, point.y - HOUSE_MAILBOX.y) <= HOUSE_MAILBOX.radius;
}

export function isPointOnIndoorTrash(point: Vec2): boolean {
  return Math.hypot(point.x - INDOOR_TRASH.x, point.y - INDOOR_TRASH.y) <= INDOOR_TRASH.radius;
}

export function isPointOnOutdoorTrash(point: Vec2): boolean {
  return Math.hypot(point.x - OUTDOOR_TRASH.x, point.y - OUTDOOR_TRASH.y) <= OUTDOOR_TRASH.radius;
}

export function getIndoorTrashFurniture(furniture: PlacedFurniture[]): PlacedFurniture | null {
  return furniture.find((f) => isIndoorTrashFurniture(f.type)) ?? null;
}

export function getIndoorTrashApproachPoint(
  furniture: PlacedFurniture[],
  houseTier: HouseTier = 0,
  targetTrash?: PlacedFurniture | null
): Vec2 {
  const trash = targetTrash ?? getIndoorTrashFurniture(furniture);
  if (!trash) {
    return { x: INDOOR_TRASH.approachX, y: INDOOR_TRASH.approachY };
  }
  const offsets: Array<[number, number]> = [
    [0, 30],
    [-30, 0],
    [30, 0],
    [0, -30],
    [-24, 24],
    [24, 24],
    [-24, -24],
    [24, -24],
  ];
  for (const [dx, dy] of offsets) {
    const cx = trash.x + dx;
    const cy = trash.y + dy;
    if (!isPointBlocked(cx, cy, 18, houseTier)) {
      return { x: cx, y: cy };
    }
  }
  return { x: trash.x, y: trash.y + 28 };
}


