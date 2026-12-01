import type {
  AccessoryStyle,
  BackFeature,
  BodyShape,
  EarType,
  FaceFeature,
  InitialTemperament,
  PetAppearance,
  PetGender,
  PetTraits,
} from '../types/game';
import { getGenderMeta } from './petPersonality';

interface ColorPalette {
  primaryColor: string;
  secondaryColor: string;
  eyeColor: string;
  accentColor: string;
}

const COLOR_KEYWORDS: Array<{ keywords: string[]; palette: ColorPalette }> = [
  {
    keywords: ['roxo', 'roxa', 'violeta', 'lilas', 'ametista', 'purpura'],
    palette: {
      primaryColor: '#7C3AED',
      secondaryColor: '#DDD6FE',
      eyeColor: '#FDE047',
      accentColor: '#C084FC',
    },
  },
  {
    keywords: ['azul', 'celeste', 'safira', 'marinho', 'ciano', 'turquesa'],
    palette: {
      primaryColor: '#3B82F6',
      secondaryColor: '#DBEAFE',
      eyeColor: '#0F172A',
      accentColor: '#38BDF8',
    },
  },
  {
    keywords: ['verde', 'esmeralda', 'menta', 'lima', 'musgo', 'jade'],
    palette: {
      primaryColor: '#10B981',
      secondaryColor: '#D1FAE5',
      eyeColor: '#1E293B',
      accentColor: '#F59E0B',
    },
  },
  {
    keywords: ['branco', 'branca', 'neve', 'gelo', 'leite', 'albino', 'fantasminha', 'fantasma'],
    palette: {
      primaryColor: '#F8FAFC',
      secondaryColor: '#E2E8F0',
      eyeColor: '#1E293B',
      accentColor: '#818CF8',
    },
  },
  {
    keywords: ['dourado', 'dourada', 'ouro', 'amarelo', 'amarela', 'sol', 'mel', 'caramelo'],
    palette: {
      primaryColor: '#F59E0B',
      secondaryColor: '#FEF3C7',
      eyeColor: '#2B1B12',
      accentColor: '#D97706',
    },
  },
  {
    keywords: ['preto', 'preta', 'escuro', 'escura', 'sombrio', 'sombria', 'noturno', 'trevas'],
    palette: {
      primaryColor: '#334155',
      secondaryColor: '#94A3B8',
      eyeColor: '#FDE047',
      accentColor: '#A855F7',
    },
  },
  {
    keywords: ['rosa', 'pink', 'cereja', 'morango', 'salmao'],
    palette: {
      primaryColor: '#F472B6',
      secondaryColor: '#FCE7F3',
      eyeColor: '#2B1B12',
      accentColor: '#EC4899',
    },
  },
  {
    keywords: ['vermelho', 'vermelha', 'rubi', 'fogo', 'escarlate', 'carmesim'],
    palette: {
      primaryColor: '#EF4444',
      secondaryColor: '#FEE2E2',
      eyeColor: '#1E1B18',
      accentColor: '#F59E0B',
    },
  },
  {
    keywords: ['laranja', 'tangerina', 'raposa'],
    palette: {
      primaryColor: '#F97316',
      secondaryColor: '#FFEDD5',
      eyeColor: '#1E293B',
      accentColor: '#EA580C',
    },
  },
  {
    keywords: ['marrom', 'chocolate', 'cafe', 'castanho', 'castanha'],
    palette: {
      primaryColor: '#92400E',
      secondaryColor: '#FDE68A',
      eyeColor: '#1E140E',
      accentColor: '#D97706',
    },
  },
  {
    keywords: ['cinza', 'prata', 'prateado', 'prateada', 'metal', 'aco'],
    palette: {
      primaryColor: '#94A3B8',
      secondaryColor: '#E2E8F0',
      eyeColor: '#38BDF8',
      accentColor: '#475569',
    },
  },
];

const VARIATION_ACCENTS = ['#E07A5F', '#F59E0B', '#EC4899', '#8B5CF6', '#14B8A6', '#3B82F6'];

function normalizeText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function hasAnyWord(normalized: string, terms: string[]): boolean {
  return terms.some((term) => normalized.includes(term));
}

export function generateLocalPetAppearance(params: {
  petName: string;
  description: string;
  gender: PetGender;
  initialTemperament: InitialTemperament;
  variationSeed?: number;
}): {
  appearance: PetAppearance;
  traits: PetTraits;
  tagline: string;
} {
  const petName = params.petName.trim().slice(0, 24) || 'Pipoca';
  const rawDesc = params.description.trim() || 'bichinho fofo e curioso';
  const norm = normalizeText(rawDesc);
  const seed = params.variationSeed ?? 0;

  let bodyShape: BodyShape = 'round';
  let earType: EarType = 'bear_round';
  let backFeature: BackFeature = 'tail';
  let faceFeature: FaceFeature = 'cute_eyes';
  let accessory: AccessoryStyle = 'none';

  let palette: ColorPalette = {
    primaryColor: '#FFE3BF',
    secondaryColor: '#F6C08E',
    eyeColor: '#2B1B12',
    accentColor: '#E07A5F',
  };

  // 1. Species / Archetype detection
  if (hasAnyWord(norm, ['morcego', 'vampiro', 'vampira'])) {
    bodyShape = 'round';
    earType = 'bat_pointed';
    backFeature = 'bat_wings';
    faceFeature = 'fangs';
    palette = {
      primaryColor: '#6D28D9',
      secondaryColor: '#C4B5FD',
      eyeColor: '#FDE047',
      accentColor: '#A855F7',
    };
  } else if (hasAnyWord(norm, ['robo', 'ciborgue', 'androide', 'mecha', 'maquina', 'bot'])) {
    bodyShape = 'boxy_robot';
    earType = 'antennas';
    backFeature = hasAnyWord(norm, ['jetpack', 'foguete', 'propulsor', 'asa', 'asas'])
      ? 'jetpack'
      : 'none';
    faceFeature = 'robot_visor';
    palette = {
      primaryColor: '#3B82F6',
      secondaryColor: '#CBD5E1',
      eyeColor: '#38BDF8',
      accentColor: '#F59E0B',
    };
  } else if (hasAnyWord(norm, ['fantasma', 'fantasminha', 'espectro', 'assombracao', 'boo'])) {
    bodyShape = 'ghost_tail';
    earType = 'none';
    backFeature = 'none';
    faceFeature = 'cute_eyes';
    palette = {
      primaryColor: '#F8FAFC',
      secondaryColor: '#E2E8F0',
      eyeColor: '#1E293B',
      accentColor: '#818CF8',
    };
  } else if (hasAnyWord(norm, ['dragao', 'dragaozinho', 'dino', 'dinossauro', 'diabinho', 'demonio'])) {
    bodyShape = 'chubby';
    earType = 'horns';
    backFeature = 'bat_wings';
    faceFeature = 'fangs';
    palette = {
      primaryColor: '#10B981',
      secondaryColor: '#A7F3D0',
      eyeColor: '#F59E0B',
      accentColor: '#FBBF24',
    };
  } else if (hasAnyWord(norm, ['coruja', 'passaro', 'passarinho', 'pato', 'pinguim', 'aguia', 'ave'])) {
    bodyShape = 'chubby';
    earType = 'none';
    backFeature = 'angel_wings';
    faceFeature = 'beak';
    palette = {
      primaryColor: '#8B5CF6',
      secondaryColor: '#EDE9FE',
      eyeColor: '#1E293B',
      accentColor: '#F59E0B',
    };
  } else if (hasAnyWord(norm, ['fada', 'anjo', 'anjinho', 'querubim'])) {
    bodyShape = 'round';
    earType = 'bear_round';
    backFeature = 'angel_wings';
    faceFeature = 'cute_eyes';
    palette = {
      primaryColor: '#FDE68A',
      secondaryColor: '#FFFBEB',
      eyeColor: '#2563EB',
      accentColor: '#F472B6',
    };
  } else if (hasAnyWord(norm, ['gato', 'gatinho', 'gatinha', 'felino', 'tigre', 'miau'])) {
    bodyShape = 'round';
    earType = 'cat';
    backFeature = 'tail';
    faceFeature = 'cute_eyes';
    palette = {
      primaryColor: '#FDBA74',
      secondaryColor: '#FFF3E0',
      eyeColor: '#1E293B',
      accentColor: '#F472B6',
    };
  } else if (hasAnyWord(norm, ['raposa', 'raposinha'])) {
    bodyShape = 'round';
    earType = 'cat';
    backFeature = 'tail';
    faceFeature = 'cute_eyes';
    palette = {
      primaryColor: '#F97316',
      secondaryColor: '#FFEDD5',
      eyeColor: '#1E293B',
      accentColor: '#EA580C',
    };
  } else if (hasAnyWord(norm, ['lobo', 'lobinho'])) {
    bodyShape = 'round';
    earType = 'bat_pointed';
    backFeature = 'tail';
    faceFeature = 'fangs';
    palette = {
      primaryColor: '#64748B',
      secondaryColor: '#E2E8F0',
      eyeColor: '#38BDF8',
      accentColor: '#475569',
    };
  } else if (hasAnyWord(norm, ['cachorro', 'cachorrinho', 'cao', 'dog', 'auau'])) {
    bodyShape = 'chubby';
    earType = 'bear_round';
    backFeature = 'tail';
    faceFeature = 'cute_eyes';
    palette = {
      primaryColor: '#D97706',
      secondaryColor: '#FEF3C7',
      eyeColor: '#2B1B12',
      accentColor: '#EF4444',
    };
  } else if (hasAnyWord(norm, ['alien', 'et', 'extraterrestre', 'marciano'])) {
    bodyShape = 'round';
    earType = 'antennas';
    backFeature = 'none';
    faceFeature = 'cute_eyes';
    palette = {
      primaryColor: '#22C55E',
      secondaryColor: '#BBF7D0',
      eyeColor: '#0F172A',
      accentColor: '#A855F7',
    };
  } else if (hasAnyWord(norm, ['urso', 'ursinho', 'panda', 'capivara', 'hamster'])) {
    bodyShape = 'chubby';
    earType = 'bear_round';
    backFeature = 'tail';
    faceFeature = 'cute_eyes';
    palette = {
      primaryColor: '#B45309',
      secondaryColor: '#FDE68A',
      eyeColor: '#1E140E',
      accentColor: '#E07A5F',
    };
  }

  // 2. Color overrides from explicit color keywords
  for (const entry of COLOR_KEYWORDS) {
    if (hasAnyWord(norm, entry.keywords)) {
      palette = { ...entry.palette };
      break;
    }
  }

  // Subtle accent variation when user clicks "Gerar outro visual" multiple times
  if (seed > 0) {
    palette.accentColor = VARIATION_ACCENTS[seed % VARIATION_ACCENTS.length];
  }

  // 3. Explicit anatomical keyword overrides
  if (hasAnyWord(norm, ['quadrado', 'quadrada', 'metalico', 'metalica'])) {
    bodyShape = 'boxy_robot';
  } else if (hasAnyWord(norm, ['gordinho', 'gordinha', 'rechonchudo', 'fofucho'])) {
    bodyShape = 'chubby';
  } else if (hasAnyWord(norm, ['flutuante', 'espectral'])) {
    bodyShape = 'ghost_tail';
  }

  if (hasAnyWord(norm, ['chifre', 'chifres'])) {
    earType = 'horns';
  } else if (hasAnyWord(norm, ['antena', 'antenas'])) {
    earType = 'antennas';
  } else if (hasAnyWord(norm, ['pontuda', 'pontudas'])) {
    earType = 'bat_pointed';
  }

  if (hasAnyWord(norm, ['jetpack', 'propulsor', 'foguete'])) {
    backFeature = 'jetpack';
  } else if (hasAnyWord(norm, ['asas de anjo', 'asa de anjo', 'penas'])) {
    backFeature = 'angel_wings';
  } else if (hasAnyWord(norm, ['asa', 'asas'])) {
    backFeature = hasAnyWord(norm, ['anjo', 'fada', 'branco', 'branca', 'celeste'])
      ? 'angel_wings'
      : 'bat_wings';
  } else if (hasAnyWord(norm, ['cauda', 'rabo', 'rabinho'])) {
    backFeature = 'tail';
  }

  if (hasAnyWord(norm, ['visor'])) {
    faceFeature = 'robot_visor';
  } else if (hasAnyWord(norm, ['presa', 'presas', 'presinha', 'presinhas', 'dentinho'])) {
    faceFeature = 'fangs';
  } else if (hasAnyWord(norm, ['bico'])) {
    faceFeature = 'beak';
  }

  // 4. Accessory detection
  if (hasAnyWord(norm, ['coroa', 'rei', 'rainha', 'principe', 'princesa'])) {
    accessory = 'crown';
  } else if (hasAnyWord(norm, ['gravata', 'laco', 'lacinho'])) {
    accessory = 'bow';
  } else if (hasAnyWord(norm, ['oculos escuros', 'escuros', 'rayban'])) {
    accessory = 'sunglasses';
  } else if (hasAnyWord(norm, ['oculos'])) {
    accessory = 'glasses';
  } else if (hasAnyWord(norm, ['cachecol', 'lenco'])) {
    accessory = 'scarf';
  } else if (hasAnyWord(norm, ['bone', 'chapeu'])) {
    accessory = 'cap';
  } else if (hasAnyWord(norm, ['fone', 'headphone', 'headphones'])) {
    accessory = 'headphones';
  }

  // 5. Traits tuning
  const traits: PetTraits = {
    curioso: 22,
    nerd: 16,
    filosofo: 16,
    artistico: 22,
    carinhoso: 24,
    trabalhador: 16,
    preguicoso: 14,
    competitivo: 12,
  };

  if (params.initialTemperament === 'fofinho') {
    traits.carinhoso += 12;
    traits.artistico += 4;
  } else if (params.initialTemperament === 'rabugento') {
    traits.preguicoso += 10;
    traits.filosofo += 6;
    traits.carinhoso = Math.max(8, traits.carinhoso - 6);
  } else if (params.initialTemperament === 'descolado') {
    traits.curioso += 10;
    traits.artistico += 6;
  } else if (params.initialTemperament === 'intelectual') {
    traits.nerd += 12;
    traits.filosofo += 10;
  }

  if (bodyShape === 'boxy_robot' || accessory === 'glasses') traits.nerd += 8;
  if (backFeature === 'angel_wings' || accessory === 'bow') traits.artistico += 6;
  if (bodyShape === 'ghost_tail') traits.filosofo += 6;
  if (earType === 'horns') traits.trabalhador += 6;

  // 6. Gender- and temperament-aware tagline
  const gm = getGenderMeta(params.gender);
  let tagline = `Oi! Eu sou ${petName}, ${gm.readyAdj} para explorar nossa casa!`;
  if (params.initialTemperament === 'rabugento') {
    tagline = `Hmpf... sou ${petName}. Só não espere que eu fique ${gm.happyAdj} o tempo todo.`;
  } else if (params.initialTemperament === 'descolado') {
    tagline = `E aí! ${petName} na área — bora transformar essa casa num point épico!`;
  } else if (params.initialTemperament === 'intelectual') {
    tagline = `Saudações. Eu sou ${petName} e estou ${gm.readyAdj} para estudar este novo lar.`;
  } else {
    tagline = `Oi! Eu sou ${petName} e já estou super ${gm.happyAdj} de morar com você!`;
  }

  return {
    appearance: {
      primaryColor: palette.primaryColor,
      secondaryColor: palette.secondaryColor,
      eyeColor: palette.eyeColor,
      accentColor: palette.accentColor,
      bodyShape,
      earType,
      backFeature,
      faceFeature,
      accessory,
      descriptionPrompt: rawDesc,
    },
    traits,
    tagline,
  };
}
