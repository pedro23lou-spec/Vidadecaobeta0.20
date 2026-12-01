import type {
  FishRarity,
  FishSpecies,
  FoodItemId,
  FridgeInventory,
  IngredientId,
  PantryInventory,
  PetSkills,
  RecipeId,
  SkillKey,
} from '../types/game';

// ============================================================================
// 1. GLOBAL PET SKILLS (LEVELS 1..10)
// ============================================================================
// Level 1 -> 2: 100 XP
// Level 2 -> 3: 250 XP
// Level 3 -> 4: 500 XP
// Level 4 -> 5: 1000 XP
// Level 5 -> 6+: progressive steps up to level 10
export const SKILL_STEP_REQUIREMENTS = [100, 250, 500, 1000, 1200, 1450, 1750, 2100, 2500] as const;

export interface SkillMetaItem {
  key: SkillKey;
  label: string;
  emoji: string;
  barColor: string;
  description: string;
}

export const SKILL_META: SkillMetaItem[] = [
  {
    key: 'culinaria',
    label: 'Culinária',
    emoji: '🍳',
    barColor: 'bg-orange-500',
    description: 'Desbloqueia receitas avançadas, melhora pratos e amplia a zona "No Ponto!" no fogão.',
  },
  {
    key: 'musica',
    label: 'Música',
    emoji: '🎵',
    barColor: 'bg-rose-500',
    description: 'Evolui sua afinação do iniciante ao mestre (Nv. 1–2 desafinado, 3–5 acordes limpos, 6+ melodias).',
  },
  {
    key: 'pesca',
    label: 'Pesca',
    emoji: '🎣',
    barColor: 'bg-sky-600',
    description: 'Aumenta chance de peixes Raros, Épicos e Lendários e estabiliza a barra.',
  },
  {
    key: 'jardinagem',
    label: 'Jardinagem',
    emoji: '🌱',
    barColor: 'bg-lime-600',
    description: 'Evolui ao plantar, regar, ler guias de horta e colher legumes e flores.',
  },
  {
    key: 'mecanica',
    label: 'Mecânica & Lógica',
    emoji: '🔧',
    barColor: 'bg-slate-600',
    description: 'Melhora a taxa de sucesso em reparos técnicos e desafios lógicos.',
  },
  {
    key: 'criatividade',
    label: 'Criatividade & Carisma',
    emoji: '🎨',
    barColor: 'bg-violet-600',
    description: 'Cresce ao pintar no cavalete, pesquisar no PC, jogar fliperama e ler livros.',
  },
];

export function createDefaultPetSkills(): PetSkills {
  return {
    culinaria: 0,
    musica: 0,
    pesca: 0,
    jardinagem: 0,
    mecanica: 0,
    criatividade: 0,
  };
}

export function sanitizePetSkills(raw: unknown): PetSkills {
  const base = createDefaultPetSkills();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<Record<SkillKey, unknown>>;
  for (const key of Object.keys(base) as SkillKey[]) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      base[key] = Math.min(20000, Math.floor(val));
    }
  }
  return base;
}

export interface SkillProgressInfo {
  level: number;
  title: string;
  totalXp: number;
  currentLevelXp: number;
  requiredForNext: number | null;
  progressPct: number;
  isMax: boolean;
}

const LEVEL_TITLES: Record<number, string> = {
  1: 'Iniciante',
  2: 'Praticante',
  3: 'Habilidoso',
  4: 'Experiente',
  5: 'Mestre',
  6: 'Virtuoso',
  7: 'Especialista',
  8: 'Maestro',
  9: 'Grão-Mestre',
  10: 'Lendário',
};

export function getSkillProgress(totalXpInput: number): SkillProgressInfo {
  const totalXp = Math.max(0, Math.floor(totalXpInput || 0));
  let remaining = totalXp;
  let level = 1;

  for (let i = 0; i < SKILL_STEP_REQUIREMENTS.length; i++) {
    const req = SKILL_STEP_REQUIREMENTS[i];
    if (remaining >= req) {
      remaining -= req;
      level = i + 2;
    } else {
      return {
        level,
        title: LEVEL_TITLES[level] ?? `Nível ${level}`,
        totalXp,
        currentLevelXp: remaining,
        requiredForNext: req,
        progressPct: Math.max(2, Math.min(100, Math.round((remaining / req) * 100))),
        isMax: false,
      };
    }
  }

  return {
    level: 10,
    title: LEVEL_TITLES[10],
    totalXp,
    currentLevelXp: SKILL_STEP_REQUIREMENTS[SKILL_STEP_REQUIREMENTS.length - 1],
    requiredForNext: null,
    progressPct: 100,
    isMax: true,
  };
}

export function addSkillXp(
  currentSkills: PetSkills | undefined,
  key: SkillKey,
  xpGain: number
): {
  nextSkills: PetSkills;
  prevLevel: number;
  newLevel: number;
  leveledUp: boolean;
} {
  const base = sanitizePetSkills(currentSkills);
  const prevInfo = getSkillProgress(base[key]);
  const updatedXp = Math.max(0, base[key] + Math.max(0, Math.floor(xpGain)));
  const nextSkills: PetSkills = {
    ...base,
    [key]: updatedXp,
  };
  const nextInfo = getSkillProgress(updatedXp);
  return {
    nextSkills,
    prevLevel: prevInfo.level,
    newLevel: nextInfo.level,
    leveledUp: nextInfo.level > prevInfo.level,
  };
}

// ============================================================================
// 2. PANTRY INGREDIENTS & RECIPE BOOKS
// ============================================================================

export interface IngredientCatalogItem {
  id: IngredientId;
  name: string;
  emoji: string;
  price: number; // 0 = harvested from garden
  shopBuyable: boolean;
  description: string;
}

export const INGREDIENT_ITEMS: IngredientCatalogItem[] = [
  {
    id: 'eggs_bread',
    name: 'Ovos & Pão',
    emoji: '🥖',
    price: 10,
    shopBuyable: true,
    description: 'Base fresca de café da manhã para preparar Pão na Chapa / Ovo Mexido.',
  },
  {
    id: 'seasoning_noodles',
    name: 'Tempero & Macarrão',
    emoji: '🍜',
    price: 18,
    shopBuyable: true,
    description: 'Massa oriental e temperos aromáticos para o Yakisoba Especial.',
  },
  {
    id: 'gourmet_kit',
    name: 'Kit Gourmet',
    emoji: '🧂',
    price: 35,
    shopBuyable: true,
    description: 'Ervas finas, azeite trufado e especiarias para o Banquete Gourmet.',
  },
  {
    id: 'garden_veggie',
    name: 'Legume da Horta',
    emoji: '🥕',
    price: 0,
    shopBuyable: false,
    description: 'Colhido na horta do quintal (Cenoura ou Tomate). Usado em sopas e pratos.',
  },
];

export const INGREDIENT_CATALOG: Record<IngredientId, IngredientCatalogItem> =
  INGREDIENT_ITEMS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<IngredientId, IngredientCatalogItem>
  );

export const DEFAULT_PANTRY_INVENTORY: PantryInventory = {
  eggs_bread: 1,
  seasoning_noodles: 0,
  gourmet_kit: 0,
  garden_veggie: 0,
};

export function sanitizePantryInventory(raw: unknown): PantryInventory {
  const base: PantryInventory = { ...DEFAULT_PANTRY_INVENTORY };
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<Record<IngredientId, unknown>>;
  for (const key of Object.keys(base) as IngredientId[]) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      base[key] = Math.floor(val);
    }
  }
  return base;
}

export interface RecipeDefinition {
  id: RecipeId;
  name: string;
  bookTitle: string;
  emoji: string;
  bookPrice: number; // 0 = known from start
  knownByDefault: boolean;
  requiredCookingLevel: 1 | 2 | 3 | 4 | 5;
  energyCost: number;
  ingredients: Array<{ kind: 'pantry'; id: IngredientId; qty: number } | { kind: 'fish'; qty: number }>;
  rewards: {
    hunger: number;
    health: number;
    mental: number;
    inspiration: number;
    affinity: number;
  };
  rewardSummary: string;
  ingredientsSummary: string;
}

export const RECIPE_ITEMS: RecipeDefinition[] = [
  {
    id: 'toast_eggs',
    name: 'Pão na Chapa / Ovo Mexido',
    bookTitle: 'Receita Básica de Fogão',
    emoji: '🍳',
    bookPrice: 0,
    knownByDefault: true,
    requiredCookingLevel: 1,
    energyCost: 12,
    ingredients: [{ kind: 'pantry', id: 'eggs_bread', qty: 1 }],
    rewards: { hunger: 60, health: 4, mental: 6, inspiration: 2, affinity: 1 },
    rewardSummary: '+60% Fome base · +6% Diversão (+4%/nv Culinária)',
    ingredientsSummary: '1x Ovos & Pão',
  },
  {
    id: 'veggie_soup',
    name: 'Sopa de Legumes',
    bookTitle: 'Livro: Sopa de Legumes',
    emoji: '🍲',
    bookPrice: 45,
    knownByDefault: false,
    requiredCookingLevel: 2,
    energyCost: 14,
    ingredients: [{ kind: 'pantry', id: 'garden_veggie', qty: 1 }],
    rewards: { hunger: 66, health: 15, mental: 8, inspiration: 4, affinity: 1 },
    rewardSummary: '+66% Fome base · +15% Saúde · +8% Diversão (+4%/nv)',
    ingredientsSummary: '1x Legume da Horta',
  },
  {
    id: 'grilled_fish',
    name: 'Peixe Grelhado',
    bookTitle: 'Livro: Peixe Grelhado',
    emoji: '🐟',
    bookPrice: 55,
    knownByDefault: false,
    requiredCookingLevel: 1,
    energyCost: 14,
    ingredients: [{ kind: 'fish', qty: 1 }],
    rewards: { hunger: 28, health: 12, mental: 14, inspiration: 6, affinity: 2 },
    rewardSummary: '20–30% Fome base (+1–2%/nv Culinária) · +12% Saúde · +14% Diversão',
    ingredientsSummary: '1x Peixe Cru pescado',
  },
  {
    id: 'yakisoba',
    name: 'Yakisoba Especial',
    bookTitle: 'Livro: Yakisoba Especial',
    emoji: '🍝',
    bookPrice: 160,
    knownByDefault: false,
    requiredCookingLevel: 4,
    energyCost: 18,
    ingredients: [
      { kind: 'pantry', id: 'seasoning_noodles', qty: 1 },
      { kind: 'pantry', id: 'garden_veggie', qty: 1 },
    ],
    rewards: { hunger: 76, health: 8, mental: 20, inspiration: 15, affinity: 2 },
    rewardSummary: '+76% Fome base · +20% Diversão · +15 Felicidade (+4%/nv)',
    ingredientsSummary: '1x Tempero & Macarrão + 1x Legume da Horta',
  },
  {
    id: 'gourmet_banquet',
    name: 'Banquete Gourmet',
    bookTitle: 'Livro: Banquete Gourmet',
    emoji: '🍽️',
    bookPrice: 280,
    knownByDefault: false,
    requiredCookingLevel: 5,
    energyCost: 20,
    ingredients: [
      { kind: 'pantry', id: 'gourmet_kit', qty: 1 },
      { kind: 'fish', qty: 1 },
      { kind: 'pantry', id: 'garden_veggie', qty: 1 },
    ],
    rewards: { hunger: 80, health: 15, mental: 35, inspiration: 30, affinity: 4 },
    rewardSummary: '+80% Fome base (até 100%) · +35% Diversão · +30 Felicidade · +4 Afinidade',
    ingredientsSummary: '1x Kit Gourmet + 1x Porção de Peixe + 1x Legume da Horta',
  },
];

export function computeCookedDishOutcome(params: {
  recipe: RecipeDefinition;
  cookingLevel: number;
  excellent: boolean;
  date?: Date;
  hasEstomagoRegrado?: boolean;
}): {
  hungerGain: number;
  healthGain: number;
  mentalGain: number;
  joyGain: number;
  baseAffinity: number;
  timeReaction: string;
} {
  const { recipe, cookingLevel, excellent, date = new Date(), hasEstomagoRegrado = false } = params;
  const scale = excellent ? 1 : 0.72;
  let hungerGain: number;
  if (recipe.id === 'grilled_fish') {
    const baseFishHunger = excellent ? 29 : 22;
    const perLevelBonus = Math.max(0, cookingLevel - 1) * (excellent ? 2 : 1);
    hungerGain = Math.min(100, baseFishHunger + perLevelBonus);
  } else {
    const levelBonus = Math.max(0, cookingLevel - 1) * 4 + (excellent ? 3 : 0);
    const rawHunger = Math.round(recipe.rewards.hunger * scale) + levelBonus;
    hungerGain = Math.min(100, rawHunger);
  }
  let healthGain = Math.round((recipe.rewards.health ?? 0) * scale);
  if (hasEstomagoRegrado) {
    hungerGain = Math.min(100, Math.round(hungerGain * 1.15));
    healthGain = Math.round(healthGain * 1.15);
  }
  const mentalGain = Math.round((recipe.rewards.mental ?? 0) * scale) + (excellent ? 4 : 0);
  const joyGain = Math.round((recipe.rewards.inspiration ?? 0) * scale);
  const baseAffinity = excellent ? (recipe.rewards.affinity ?? 0) : 0;

  const hour = date.getHours();
  let timeReaction = '';
  if (recipe.id === 'toast_eggs' && hour >= 6 && hour < 11) {
    timeReaction = 'Perfeito para o café da manhã!';
  } else if (
    (recipe.id === 'veggie_soup' || recipe.id === 'grilled_fish' || recipe.id === 'yakisoba') &&
    ((hour >= 11 && hour < 14) || (hour >= 18 && hour < 22))
  ) {
    timeReaction = 'Na hora certinha da refeição!';
  } else if (hour >= 22 || hour < 5) {
    timeReaction = 'Um rango caprichado da madrugada!';
  }

  return {
    hungerGain,
    healthGain,
    mentalGain,
    joyGain,
    baseAffinity,
    timeReaction,
  };
}

export const RECIPE_CATALOG: Record<RecipeId, RecipeDefinition> = RECIPE_ITEMS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RecipeId, RecipeDefinition>
);

export const DEFAULT_KNOWN_RECIPES: RecipeId[] = ['toast_eggs'];

export function sanitizeKnownRecipes(raw: unknown): RecipeId[] {
  const validIds = new Set<RecipeId>(RECIPE_ITEMS.map((r) => r.id));
  const result = new Set<RecipeId>(DEFAULT_KNOWN_RECIPES);
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && validIds.has(item as RecipeId)) {
        result.add(item as RecipeId);
      }
    }
  }
  return Array.from(result);
}

// ============================================================================
// 3. LAKE FISHING SPECIES, RARITY CURVE & FRIDGE PORTIONS
// ============================================================================

export const FISH_FOOD_IDS: FoodItemId[] = [
  'fish_lambari',
  'fish_carpa',
  'fish_salmao',
  'fish_robalo',
  'fish_dragao',
];

export function isFishFoodId(id: FoodItemId): boolean {
  return FISH_FOOD_IDS.includes(id);
}

export const FISH_SPECIES: FishSpecies[] = [
  {
    id: 'fish_lambari',
    name: 'Lambari / Tilápia',
    rarity: 'common',
    rarityLabel: 'Comum',
    sellPrice: 25,
    description: 'Peixe tranquilo de água doce. Rende 2 porções frescas (+40% Fome cada).',
    color: '#94A3B8',
    accentColor: '#CBD5E1',
    hungerGain: 40,
    healthGain: 5,
    mentalGain: 0,
    inspirationGain: 0,
  },
  {
    id: 'fish_carpa',
    name: 'Carpa / Tucunaré',
    rarity: 'uncommon',
    rarityLabel: 'Incomum',
    sellPrice: 60,
    description: 'Colorido e nutritivo. Rende 2 porções (+48% Fome e +10% Saúde cada).',
    color: '#F97316',
    accentColor: '#FED7AA',
    hungerGain: 48,
    healthGain: 10,
    mentalGain: 2,
    inspirationGain: 0,
  },
  {
    id: 'fish_salmao',
    name: 'Salmão Prateado',
    rarity: 'rare',
    rarityLabel: 'Raro',
    sellPrice: 120,
    description: 'Peixe nobre brilhante! Rende 2 porções (+55% Fome e +15% Diversão cada).',
    color: '#38BDF8',
    accentColor: '#E0F2FE',
    hungerGain: 55,
    healthGain: 10,
    mentalGain: 15,
    inspirationGain: 4,
  },
  {
    id: 'fish_robalo',
    name: 'Robalo Real',
    rarity: 'epic',
    rarityLabel: 'Épico',
    sellPrice: 190,
    description: 'Grande e combativo! Rende 2 porções (+60% Fome e +15 Felicidade cada).',
    color: '#A855F7',
    accentColor: '#F3E8FF',
    hungerGain: 60,
    healthGain: 12,
    mentalGain: 12,
    inspirationGain: 15,
  },
  {
    id: 'fish_dragao',
    name: 'Peixe-Dragão Dourado',
    rarity: 'legendary',
    rarityLabel: 'Lendário',
    sellPrice: 350,
    description: 'Relíquia lendária do lago! Rende 2 porções (+60% Fome e +30 Felicidade cada).',
    color: '#F59E0B',
    accentColor: '#FEF08A',
    hungerGain: 60,
    healthGain: 18,
    mentalGain: 20,
    inspirationGain: 30,
  },
];

export const FISH_SPECIES_MAP: Record<FoodItemId, FishSpecies | undefined> = FISH_SPECIES.reduce(
  (acc, fish) => {
    acc[fish.id] = fish;
    return acc;
  },
  {} as Record<FoodItemId, FishSpecies | undefined>
);

// Probabilities (%) per Pesca level (1..5): [Comum, Incomum, Raro, Épico, Lendário]
export const FISH_PROBABILITIES_BY_LEVEL: Record<
  1 | 2 | 3 | 4 | 5,
  [number, number, number, number, number]
> = {
  1: [55, 28, 12, 4, 1],
  2: [49, 29, 15, 5, 2],
  3: [43, 30, 18, 7, 2],
  4: [36, 31, 21, 9, 3],
  5: [30, 32, 23, 11, 4],
};

export function getFishProbabilitiesForLevel(pescaLevel: number) {
  const clamped = Math.max(1, Math.min(5, Math.floor(pescaLevel))) as 1 | 2 | 3 | 4 | 5;
  const weights = FISH_PROBABILITIES_BY_LEVEL[clamped];
  return FISH_SPECIES.map((fish, idx) => ({
    fish,
    chancePct: weights[idx],
  }));
}

export function rollCaughtFish(pescaLevel: number, hasSorteGrande = false): FishSpecies {
  const clamped = Math.max(1, Math.min(5, Math.floor(pescaLevel))) as 1 | 2 | 3 | 4 | 5;
  const baseWeights = FISH_PROBABILITIES_BY_LEVEL[clamped];
  const weights: [number, number, number, number, number] = hasSorteGrande
    ? [
        Math.max(10, baseWeights[0] - 10),
        baseWeights[1],
        baseWeights[2] + 5,
        baseWeights[3] + 3,
        baseWeights[4] + 2,
      ]
    : [...baseWeights];
  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  const roll = Math.random() * totalWeight;
  let accum = 0;
  for (let i = 0; i < FISH_SPECIES.length; i++) {
    accum += weights[i];
    if (roll <= accum) {
      return FISH_SPECIES[i];
    }
  }
  return FISH_SPECIES[0];
}

export function getRarityBadgeStyle(rarity: FishRarity): string {
  switch (rarity) {
    case 'legendary':
      return 'bg-amber-500 text-white border-amber-600';
    case 'epic':
      return 'bg-purple-600 text-white border-purple-700';
    case 'rare':
      return 'bg-sky-600 text-white border-sky-700';
    case 'uncommon':
      return 'bg-emerald-600 text-white border-emerald-700';
    default:
      return 'bg-stone-600 text-white border-stone-700';
  }
}

export function countFishPortions(inv: FridgeInventory): number {
  return FISH_FOOD_IDS.reduce((sum, id) => sum + Math.max(0, inv[id] || 0), 0);
}

export function consumeOneFishPortion(inv: FridgeInventory): {
  ok: boolean;
  consumedFishId: FoodItemId | null;
  nextInventory: FridgeInventory;
} {
  // Prioritize lowest-rarity fish first so players save rare/legendary portions for direct eating
  for (const id of FISH_FOOD_IDS) {
    if ((inv[id] || 0) > 0) {
      return {
        ok: true,
        consumedFishId: id,
        nextInventory: {
          ...inv,
          [id]: inv[id] - 1,
        },
      };
    }
  }
  return { ok: false, consumedFishId: null, nextInventory: inv };
}

export function hasRecipeIngredients(
  recipe: RecipeDefinition,
  pantry: PantryInventory,
  fridgeInv: FridgeInventory
): boolean {
  const totalFish = countFishPortions(fridgeInv);
  for (const ing of recipe.ingredients) {
    if (ing.kind === 'pantry') {
      if ((pantry[ing.id] || 0) < ing.qty) return false;
    } else if (ing.kind === 'fish') {
      if (totalFish < ing.qty) return false;
    }
  }
  return true;
}

export function consumeRecipeIngredients(
  recipe: RecipeDefinition,
  pantry: PantryInventory,
  fridgeInv: FridgeInventory
): {
  ok: boolean;
  nextPantry: PantryInventory;
  nextFridge: FridgeInventory;
} {
  if (!hasRecipeIngredients(recipe, pantry, fridgeInv)) {
    return { ok: false, nextPantry: pantry, nextFridge: fridgeInv };
  }
  const nextPantry: PantryInventory = { ...pantry };
  let nextFridge: FridgeInventory = { ...fridgeInv };

  for (const ing of recipe.ingredients) {
    if (ing.kind === 'pantry') {
      nextPantry[ing.id] = Math.max(0, (nextPantry[ing.id] || 0) - ing.qty);
    } else if (ing.kind === 'fish') {
      for (let q = 0; q < ing.qty; q++) {
        const res = consumeOneFishPortion(nextFridge);
        if (!res.ok) return { ok: false, nextPantry: pantry, nextFridge: fridgeInv };
        nextFridge = res.nextInventory;
      }
    }
  }

  return { ok: true, nextPantry, nextFridge };
}
