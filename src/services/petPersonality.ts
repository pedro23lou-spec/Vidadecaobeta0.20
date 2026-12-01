import type {
  AcquiredTraitInfo,
  EvolutionStage,
  InitialTemperament,
  PetArchetypeId,
  PetCreatorTraitId,
  PetGender,
  PetPersonalityCounters,
  PetSkills,
  PetState,
  PetTraits,
  PlayerGender,
} from '../types/game';

export const GENDER_OPTIONS: Array<{
  value: PetGender;
  label: string;
}> = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'feminino', label: 'Feminino' },
];

export const PLAYER_GENDER_OPTIONS: Array<{
  value: PlayerGender;
  label: string;
}> = [
  { value: 'homem', label: 'Homem' },
  { value: 'mulher', label: 'Mulher' },
];

export function getGenderLabel(gender: PetGender): string {
  return gender === 'feminino' ? 'Feminino' : 'Masculino';
}

export const TEMPERAMENT_OPTIONS: Array<{
  value: InitialTemperament;
  label: string;
  shortDesc: string;
}> = [
  {
    value: 'fofinho',
    label: 'Fofinho & Carinhoso',
    shortDesc: 'Afetuoso, sensível e carente quando ignorado.',
  },
  {
    value: 'rabugento',
    label: 'Rabugento & Grotescão',
    shortDesc: 'Resmungão no começo, mas vira um parceiro leal.',
  },
  {
    value: 'descolado',
    label: 'Descolado & Zueiro',
    shortDesc: 'Brincalhão, sarcástico na medida certa e espontâneo.',
  },
  {
    value: 'intelectual',
    label: 'Sério & Intelectual',
    shortDesc: 'Curioso, analítico e reflexivo com as palavras.',
  },
];

export interface PetCreatorTraitOption {
  id: PetCreatorTraitId;
  label: string;
  shortDesc: string;
  archetypeWeights: Partial<Record<PetArchetypeId, number>>;
  traitBoosts: Partial<PetTraits>;
}

export const PET_CREATOR_TRAIT_CATALOG: PetCreatorTraitOption[] = [
  {
    id: 'alegre',
    label: 'Alegre',
    shortDesc: 'Espalha alto-astral pela casa e adora novidades.',
    archetypeWeights: { fofinho: 2, zoeiro: 1, sortudo: 1 },
    traitBoosts: { carinhoso: 10, curioso: 6 },
  },
  {
    id: 'sonolento',
    label: 'Sonolento',
    shortDesc: 'Busca a caminha mais cedo e ama cochilos longos.',
    archetypeWeights: { sonolento: 3 },
    traitBoosts: { preguicoso: 14 },
  },
  {
    id: 'triste',
    label: 'Sensível / Melancólico',
    shortDesc: 'Sente tudo com intensidade e valoriza muito carinho.',
    archetypeWeights: { melancolico: 3, fofinho: 1 },
    traitBoosts: { filosofo: 10, carinhoso: 8 },
  },
  {
    id: 'feliz',
    label: 'Feliz',
    shortDesc: 'Mantém o bom humor com facilidade e celebra conquistas.',
    archetypeWeights: { fofinho: 2, sortudo: 2 },
    traitBoosts: { carinhoso: 9, artistico: 5 },
  },
  {
    id: 'sortudo',
    label: 'Sortudo',
    shortDesc: 'Atrai pequenos golpes de sorte, inspiração e bons achados.',
    archetypeWeights: { sortudo: 3, descolado: 1 },
    traitBoosts: { curioso: 8, competitivo: 6 },
  },
  {
    id: 'zoeiro',
    label: 'Zoeiro',
    shortDesc: 'Faz graça, prefere jogos no PC e comentários espirituosos.',
    archetypeWeights: { zoeiro: 3, descolado: 1 },
    traitBoosts: { competitivo: 10, curioso: 8 },
  },
  {
    id: 'rabugento',
    label: 'Rabugento',
    shortDesc: 'Resmunga antes de ceder, mas vira um aliado fiel.',
    archetypeWeights: { rabugento: 3 },
    traitBoosts: { trabalhador: 8, competitivo: 6 },
  },
  {
    id: 'carinhoso',
    label: 'Carinhoso',
    shortDesc: 'Procura cafuné e responde com afeto rapidamente.',
    archetypeWeights: { fofinho: 3 },
    traitBoosts: { carinhoso: 14 },
  },
  {
    id: 'descolado',
    label: 'Descolado',
    shortDesc: 'Curte estilo próprio, música, passeios e clima leve.',
    archetypeWeights: { descolado: 3, zoeiro: 1 },
    traitBoosts: { artistico: 8, curioso: 6 },
  },
  {
    id: 'ativo',
    label: 'Ativo',
    shortDesc: 'Ama correr no quintal, jogar bola e ir ao parque.',
    archetypeWeights: { ativo: 3 },
    traitBoosts: { competitivo: 12, trabalhador: 6 },
  },
  {
    id: 'curioso',
    label: 'Curioso',
    shortDesc: 'Investiga cada canto da casa e pesquisa na internet.',
    archetypeWeights: { intelectual: 2, sortudo: 1, zoeiro: 1 },
    traitBoosts: { curioso: 14, nerd: 6 },
  },
  {
    id: 'criativo',
    label: 'Criativo',
    shortDesc: 'Prefere o cavalete, violão e anotações no diário.',
    archetypeWeights: { fofinho: 1, intelectual: 2, descolado: 1 },
    traitBoosts: { artistico: 14, filosofo: 6 },
  },
  {
    id: 'preguicoso',
    label: 'Preguiçoso',
    shortDesc: 'Prefere sofá, TV e conforto sem pressa.',
    archetypeWeights: { sonolento: 2, melancolico: 1 },
    traitBoosts: { preguicoso: 14 },
  },
  {
    id: 'intelectual',
    label: 'Intelectual',
    shortDesc: 'Analítico, adora livros, laboratório e reflexões.',
    archetypeWeights: { intelectual: 3 },
    traitBoosts: { nerd: 14, filosofo: 10 },
  },
  {
    id: 'corajoso',
    label: 'Corajoso',
    shortDesc: 'Encara turnos de trabalho, bicos e desafios com garra.',
    archetypeWeights: { ativo: 2, rabugento: 1, sortudo: 1 },
    traitBoosts: { trabalhador: 14, competitivo: 6 },
  },
];

export const EXACT_CREATOR_TRAITS = 5;
export const MIN_CREATOR_TRAITS = EXACT_CREATOR_TRAITS;

export const PET_ARCHETYPE_CATALOG: Record<
  PetArchetypeId,
  {
    label: string;
    initialTemperament: InitialTemperament;
    effectSummary: string;
  }
> = {
  fofinho: {
    label: 'Pet Fofinho',
    initialTemperament: 'fofinho',
    effectSummary: 'Valoriza afeto, diário acolhedor e desejos ligados a carinho e casa.',
  },
  zoeiro: {
    label: 'Pet Zoeiro',
    initialTemperament: 'descolado',
    effectSummary: 'Busca jogos, fliperama e conversas bem-humoradas com tiradas rápidas.',
  },
  descolado: {
    label: 'Pet Descolado',
    initialTemperament: 'descolado',
    effectSummary: 'Combina estilo próprio, música e curiosidade espontânea pelo bairro.',
  },
  rabugento: {
    label: 'Pet Rabugento',
    initialTemperament: 'rabugento',
    effectSummary: 'Resmungão e direto no início, mas firme no trabalho e muito leal.',
  },
  sonolento: {
    label: 'Pet Sonolento',
    initialTemperament: 'fofinho',
    effectSummary: 'Procura descanso mais cedo, ama TV, sofá e sonecas confortáveis.',
  },
  ativo: {
    label: 'Pet Ativo',
    initialTemperament: 'descolado',
    effectSummary: 'Cheio de energia para bola, quintal, parque e turnos na cidade.',
  },
  intelectual: {
    label: 'Pet Intelectual',
    initialTemperament: 'intelectual',
    effectSummary: 'Prefere computador, livros, cavalete e reflexões profundas no diário.',
  },
  sortudo: {
    label: 'Pet Sortudo',
    initialTemperament: 'descolado',
    effectSummary: 'Pequenos bônus de inspiração e disposição nas atividades da rotina.',
  },
  melancolico: {
    label: 'Pet Sensível',
    initialTemperament: 'fofinho',
    effectSummary: 'Expressa emoções profundas e recupera bem o astral com conforto e afeto.',
  },
};

export function getPetAgeLabel(age?: number): string {
  const safeAge =
    typeof age === 'number' && Number.isFinite(age) ? Math.max(1, Math.round(age)) : 2;
  return safeAge === 1 ? '1 ano' : `${safeAge} anos`;
}

export function getCreatorTraitLabels(traits?: PetCreatorTraitId[]): string[] {
  if (!Array.isArray(traits) || traits.length === 0) return [];
  const map = new Map(PET_CREATOR_TRAIT_CATALOG.map((item) => [item.id, item.label]));
  return traits.map((id) => map.get(id)).filter((label): label is string => Boolean(label));
}

const ARCHETYPE_SYNERGY_RULES: Array<{
  traits: PetCreatorTraitId[];
  archetype: PetArchetypeId;
  bonus: number;
}> = [
  { traits: ['alegre', 'carinhoso'], archetype: 'fofinho', bonus: 2.6 },
  { traits: ['feliz', 'carinhoso'], archetype: 'fofinho', bonus: 2.6 },
  { traits: ['alegre', 'feliz'], archetype: 'fofinho', bonus: 2.2 },
  { traits: ['criativo', 'carinhoso'], archetype: 'fofinho', bonus: 1.8 },
  { traits: ['zoeiro', 'descolado'], archetype: 'zoeiro', bonus: 2.8 },
  { traits: ['zoeiro', 'alegre'], archetype: 'zoeiro', bonus: 2.2 },
  { traits: ['zoeiro', 'curioso'], archetype: 'zoeiro', bonus: 2.0 },
  { traits: ['descolado', 'criativo'], archetype: 'descolado', bonus: 2.5 },
  { traits: ['descolado', 'ativo'], archetype: 'descolado', bonus: 2.2 },
  { traits: ['descolado', 'sortudo'], archetype: 'descolado', bonus: 2.0 },
  { traits: ['intelectual', 'curioso'], archetype: 'intelectual', bonus: 2.8 },
  { traits: ['intelectual', 'criativo'], archetype: 'intelectual', bonus: 2.4 },
  { traits: ['curioso', 'criativo'], archetype: 'intelectual', bonus: 1.9 },
  { traits: ['sonolento', 'preguicoso'], archetype: 'sonolento', bonus: 3.2 },
  { traits: ['sonolento', 'carinhoso'], archetype: 'sonolento', bonus: 2.0 },
  { traits: ['preguicoso', 'feliz'], archetype: 'sonolento', bonus: 1.6 },
  { traits: ['ativo', 'corajoso'], archetype: 'ativo', bonus: 3.0 },
  { traits: ['ativo', 'alegre'], archetype: 'ativo', bonus: 2.0 },
  { traits: ['corajoso', 'descolado'], archetype: 'ativo', bonus: 1.8 },
  { traits: ['rabugento', 'corajoso'], archetype: 'rabugento', bonus: 2.8 },
  { traits: ['rabugento', 'intelectual'], archetype: 'rabugento', bonus: 2.2 },
  { traits: ['rabugento', 'preguicoso'], archetype: 'rabugento', bonus: 2.0 },
  { traits: ['sortudo', 'alegre'], archetype: 'sortudo', bonus: 2.4 },
  { traits: ['sortudo', 'feliz'], archetype: 'sortudo', bonus: 2.4 },
  { traits: ['sortudo', 'curioso'], archetype: 'sortudo', bonus: 2.1 },
  { traits: ['sortudo', 'corajoso'], archetype: 'sortudo', bonus: 1.9 },
  { traits: ['triste', 'criativo'], archetype: 'melancolico', bonus: 2.8 },
  { traits: ['triste', 'intelectual'], archetype: 'melancolico', bonus: 2.3 },
  { traits: ['triste', 'carinhoso'], archetype: 'melancolico', bonus: 2.0 },
  { traits: ['triste', 'sonolento'], archetype: 'melancolico', bonus: 1.8 },
];

export function computePetArchetypeAndProfile(selectedTraits: PetCreatorTraitId[]): {
  archetypeId: PetArchetypeId;
  petTypeLabel: string;
  initialTemperament: InitialTemperament;
  effectSummary: string;
  initialTraits: PetTraits;
} {
  const uniqueTraits = Array.from(new Set(selectedTraits)).slice(0, EXACT_CREATOR_TRAITS);
  const selectedSet = new Set<PetCreatorTraitId>(uniqueTraits);

  const scores: Record<PetArchetypeId, number> = {
    fofinho: 0,
    zoeiro: 0,
    descolado: 0,
    rabugento: 0,
    sonolento: 0,
    ativo: 0,
    intelectual: 0,
    sortudo: 0,
    melancolico: 0,
  };

  const baseTraits: PetTraits = {
    curioso: 20,
    nerd: 16,
    filosofo: 16,
    artistico: 20,
    carinhoso: 24,
    trabalhador: 18,
    preguicoso: 14,
    competitivo: 14,
  };

  // 1) Balanced base weights + trait boosts from all selected traits together
  for (const traitId of uniqueTraits) {
    const def = PET_CREATOR_TRAIT_CATALOG.find((item) => item.id === traitId);
    if (!def) continue;
    for (const [archKey, weight] of Object.entries(def.archetypeWeights) as Array<
      [PetArchetypeId, number]
    >) {
      // Compress extreme single-trait spikes so no isolated trait hijacks the whole set
      const balancedWeight = weight >= 3 ? 2.2 : weight;
      scores[archKey] += balancedWeight;
    }
    for (const [traitKey, boost] of Object.entries(def.traitBoosts) as Array<
      [keyof PetTraits, number]
    >) {
      baseTraits[traitKey] = Math.min(85, Math.round(baseTraits[traitKey] + boost));
    }
  }

  // 2) Combinatorial pair synergies across the selected set
  for (const rule of ARCHETYPE_SYNERGY_RULES) {
    if (rule.traits.every((t) => selectedSet.has(t))) {
      scores[rule.archetype] += rule.bonus;
    }
  }

  // 3) Global trait-vector alignment across the combined 5-trait profile
  scores.fofinho += (baseTraits.carinhoso - 24) * 0.14 + (baseTraits.artistico - 20) * 0.05;
  scores.zoeiro += (baseTraits.competitivo - 14) * 0.1 + (baseTraits.curioso - 20) * 0.09;
  scores.descolado += (baseTraits.artistico - 20) * 0.11 + (baseTraits.curioso - 20) * 0.08;
  scores.rabugento += (baseTraits.trabalhador - 18) * 0.1 + (baseTraits.competitivo - 14) * 0.08;
  scores.sonolento += (baseTraits.preguicoso - 14) * 0.17;
  scores.ativo +=
    (baseTraits.competitivo - 14) * 0.12 +
    (baseTraits.trabalhador - 18) * 0.12 -
    (baseTraits.preguicoso - 14) * 0.06;
  scores.intelectual +=
    (baseTraits.nerd - 16) * 0.13 +
    (baseTraits.filosofo - 16) * 0.12 +
    (baseTraits.curioso - 20) * 0.08;
  scores.sortudo += (baseTraits.curioso - 20) * 0.09 + (baseTraits.carinhoso - 24) * 0.07;
  scores.melancolico += (baseTraits.filosofo - 16) * 0.13 + (baseTraits.artistico - 20) * 0.09;

  // Deterministic tie-breaker weighted by overall dominant behavioral profile
  const tiePriority: Record<PetArchetypeId, number> = {
    intelectual: baseTraits.nerd + baseTraits.filosofo,
    ativo: baseTraits.competitivo + baseTraits.trabalhador,
    fofinho: baseTraits.carinhoso * 1.4,
    sonolento: baseTraits.preguicoso * 1.5,
    melancolico: baseTraits.filosofo + baseTraits.carinhoso * 0.5,
    descolado: baseTraits.artistico + baseTraits.curioso * 0.5,
    zoeiro: baseTraits.competitivo + baseTraits.curioso * 0.6,
    sortudo: baseTraits.curioso + baseTraits.artistico * 0.5,
    rabugento: baseTraits.trabalhador + baseTraits.competitivo * 0.7,
  };

  let bestArchetype: PetArchetypeId = 'fofinho';
  let bestScore = -Infinity;
  let bestTie = -Infinity;
  for (const archKey of Object.keys(scores) as PetArchetypeId[]) {
    const sc = scores[archKey];
    const tie = tiePriority[archKey];
    if (sc > bestScore + 1e-6 || (Math.abs(sc - bestScore) <= 1e-6 && tie > bestTie)) {
      bestScore = sc;
      bestTie = tie;
      bestArchetype = archKey;
    }
  }

  const meta = PET_ARCHETYPE_CATALOG[bestArchetype];
  return {
    archetypeId: bestArchetype,
    petTypeLabel: meta.label,
    initialTemperament: meta.initialTemperament,
    effectSummary: meta.effectSummary,
    initialTraits: baseTraits,
  };
}

export function getGenderMeta(gender: PetGender) {
  if (gender === 'feminino') {
    return {
      pronounSubject: 'ela',
      pronounObject: 'dela',
      article: 'a',
      partnerTitle: 'Parceirona Leal',
      suffixAO: 'a',
      tiredAdj: 'cansada',
      hungryAdj: 'faminta',
      grumpyAdj: 'emburrada',
      dirtyAdj: 'fedida',
      readyAdj: 'pronta',
      happyAdj: 'feliz',
      shyAdj: 'tímida',
    };
  }
  return {
    pronounSubject: 'ele',
    pronounObject: 'dele',
    article: 'o',
    partnerTitle: 'Parceirão Leal',
    suffixAO: 'o',
    tiredAdj: 'cansado',
    hungryAdj: 'faminto',
    grumpyAdj: 'emburrado',
    dirtyAdj: 'fedido',
    readyAdj: 'pronto',
    happyAdj: 'feliz',
    shyAdj: 'tímido',
  };
}

export function getEvolutionStage(affinity: number): EvolutionStage {
  if (affinity >= 66) return 'parceirao';
  if (affinity >= 26) return 'media';
  return 'baixa';
}

export function getEvolutionLabel(
  affinity: number,
  initialTemperament: InitialTemperament,
  gender: PetGender
): string {
  const stage = getEvolutionStage(affinity);
  const gm = getGenderMeta(gender);

  if (stage === 'parceirao') {
    return gm.partnerTitle;
  }
  if (stage === 'media') {
    return initialTemperament === 'rabugento'
      ? `Menos ${gm.grumpyAdj}`
      : 'Ganhando Confiança';
  }
  switch (initialTemperament) {
    case 'rabugento':
      return `Rabugent${gm.suffixAO} & Fechad${gm.suffixAO}`;
    case 'fofinho':
      return `Tímid${gm.suffixAO} & Carente`;
    case 'descolado':
      return 'Na Defensiva & Zueiro';
    case 'intelectual':
      return 'Distante & Analítico';
  }
}

export function getTemperamentLabel(temp: InitialTemperament): string {
  return TEMPERAMENT_OPTIONS.find((t) => t.value === temp)?.label ?? 'Fofinho & Carinhoso';
}

export interface PlayerAddressMeta {
  name: string;
  hasCustomName: boolean;
  isWoman: boolean;
  genderLabel: 'Mulher' | 'Homem';
  article: 'a' | 'o';
  de: 'da' | 'do';
  pra: 'pra' | 'pro';
  ao: 'a' | 'o';
  nameWithArticle: string;
  fromPlayer: string;
  toPlayer: string;
  withPlayer: string;
  partner: 'parceira' | 'parceiro';
  amigao: 'amigona' | 'amigão';
  dono: 'dona' | 'dono';
  chefe: 'chefa' | 'chefe';
  folgado: 'folgada' | 'folgado';
  ocupado: 'ocupada' | 'ocupado';
  bemVindo: 'Bem-vinda' | 'Bem-vindo';
  bemVindoLower: 'bem-vinda' | 'bem-vindo';
  eleEla: 'ela' | 'ele';
}

export function getPlayerAddressMeta(
  playerName?: string,
  playerGender?: PlayerGender
): PlayerAddressMeta {
  const isWoman = playerGender === 'mulher';
  const cleaned = typeof playerName === 'string' ? playerName.trim().slice(0, 24) : '';
  const hasCustomName = cleaned.length > 0;
  const name = hasCustomName ? cleaned : isWoman ? 'Amiga' : 'Amigo';
  const article: 'a' | 'o' = isWoman ? 'a' : 'o';
  const de: 'da' | 'do' = isWoman ? 'da' : 'do';
  return {
    name,
    hasCustomName,
    isWoman,
    genderLabel: isWoman ? 'Mulher' : 'Homem',
    article,
    de,
    pra: isWoman ? 'pra' : 'pro',
    ao: isWoman ? 'a' : 'o',
    nameWithArticle: hasCustomName ? `${article} ${name}` : isWoman ? 'minha dona' : 'meu dono',
    fromPlayer: hasCustomName ? `${de} ${name}` : isWoman ? 'da minha dona' : 'do meu dono',
    toPlayer: hasCustomName ? `para ${article} ${name}` : 'para você',
    withPlayer: hasCustomName ? `com ${article} ${name}` : 'com você',
    partner: isWoman ? 'parceira' : 'parceiro',
    amigao: isWoman ? 'amigona' : 'amigão',
    dono: isWoman ? 'dona' : 'dono',
    chefe: isWoman ? 'chefa' : 'chefe',
    folgado: isWoman ? 'folgada' : 'folgado',
    ocupado: isWoman ? 'ocupada' : 'ocupado',
    bemVindo: isWoman ? 'Bem-vinda' : 'Bem-vindo',
    bemVindoLower: isWoman ? 'bem-vinda' : 'bem-vindo',
    eleEla: isWoman ? 'ela' : 'ele',
  };
}

export function describePersonalityContext(pet: {
  gender: PetGender;
  playerName?: string;
  playerGender?: PlayerGender;
  initialTemperament: InitialTemperament;
  affinity: number;
  hunger: number;
  hygiene: number;
  grumpyTimer: number;
  neglectCount?: number;
}): {
  stage: EvolutionStage;
  stageLabel: string;
  isNeglected: boolean;
  behaviorDirective: string;
} {
  const stage = getEvolutionStage(pet.affinity);
  const stageLabel = getEvolutionLabel(pet.affinity, pet.initialTemperament, pet.gender);
  const gm = getGenderMeta(pet.gender);
  const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
  const isDirty = pet.hygiene < 25;
  const isStarving = pet.hunger <= 5;
  const isNeglected = pet.grumpyTimer > 0 || isDirty || isStarving;

  let baseDesc = '';
  if (stage === 'baixa') {
    if (pet.initialTemperament === 'rabugento') {
      baseDesc = `Afinidade BAIXA (0-25): aja de forma intensa no temperamento rabugento — respostas curtas, secas, reclamonas e desconfiadas.`;
    } else if (pet.initialTemperament === 'fofinho') {
      baseDesc = `Afinidade BAIXA (0-25): aja de forma tímida, insegura e carente, com receio de ser esquecid${gm.suffixAO}.`;
    } else if (pet.initialTemperament === 'descolado') {
      baseDesc = `Afinidade BAIXA (0-25): aja de forma zueira, irônica e meio fechada, mantendo distância com piadinhas secas.`;
    } else {
      baseDesc = `Afinidade BAIXA (0-25): aja de forma fria, formal, analítica e reservada.`;
    }
  } else if (stage === 'media') {
    if (pet.initialTemperament === 'rabugento') {
      baseDesc = `Afinidade MÉDIA (26-65): está baixando a guarda aos poucos; mistura o jeito ranzinza com respeito genuíno por ${pa.nameWithArticle}.`;
    } else if (pet.initialTemperament === 'fofinho') {
      baseDesc = `Afinidade MÉDIA (26-65): carinhos${gm.suffixAO}, gentil e começando a se abrir com confiança.`;
    } else if (pet.initialTemperament === 'descolado') {
      baseDesc = `Afinidade MÉDIA (26-65): descontraíd${gm.suffixAO}, zueiro na medida certa e parceir${gm.suffixAO} de conversa.`;
    } else {
      baseDesc = `Afinidade MÉDIA (26-65): intelectual, observador${gm.suffixAO === 'a' ? 'a' : ''} e respeitos${gm.suffixAO}.`;
    }
  } else {
    if (pet.initialTemperament === 'rabugento') {
      baseDesc = `Afinidade ALTA (66-100 · ${gm.partnerTitle}): mesmo tendo começado rabugento, você amoleceu pela convivência e virou um(a) ${gm.partnerTitle.toLowerCase()}! Mantenha seu humor direto e rabugentinho de fachada, mas SEM grosseria gratuita e mostrando lealdade e carinho.`;
    } else if (pet.initialTemperament === 'fofinho') {
      baseDesc = `Afinidade ALTA (66-100 · ${gm.partnerTitle}): super devotad${gm.suffixAO}, caloros${gm.suffixAO} e inseparável ${pa.fromPlayer}.`;
    } else if (pet.initialTemperament === 'descolado') {
      baseDesc = `Afinidade ALTA (66-100 · ${gm.partnerTitle}): melhor parceir${gm.suffixAO} de resenha, leal, engraçad${gm.suffixAO} e super à vontade.`;
    } else {
      baseDesc = `Afinidade ALTA (66-100 · ${gm.partnerTitle}): cúmplice intelectual, sábio e profundamente leal a ${pa.nameWithArticle}.`;
    }
  }

  const neglectNote = isNeglected
    ? ` ATENÇÃO: está ressentid${gm.suffixAO}/emburrad${gm.suffixAO} por negligência recente (${isStarving ? 'fome zerada' : isDirty ? 'fedido/sujo precisando de banho' : 'chateado'}). Até pets fofinhos ficam temporariamente emburrados quando mal cuidados.`
    : '';

  const neglectHistoryNote =
    (pet.neglectCount ?? 0) >= 2 && stage !== 'parceirao'
      ? ` Carrega memória de negligências anteriores.`
      : '';

  return {
    stage,
    stageLabel,
    isNeglected,
    behaviorDirective: `${baseDesc}${neglectNote}${neglectHistoryNote}`,
  };
}

const recentLocalLineHistory = new Map<string, number[]>();

function pickNonRepeatingLocalLine(key: string, options: string[]): string {
  if (options.length <= 1) return options[0] ?? '';
  const recent = recentLocalLineHistory.get(key) ?? [];
  const candidates = options
    .map((text, idx) => ({ text, idx }))
    .filter((entry) => !recent.includes(entry.idx));
  const pool = candidates.length > 0 ? candidates : options.map((text, idx) => ({ text, idx })).filter((e) => e.idx !== recent[0]);
  const chosenPool = pool.length > 0 ? pool : options.map((text, idx) => ({ text, idx }));
  const picked = chosenPool[Math.floor(Math.random() * chosenPool.length)];
  recentLocalLineHistory.set(key, [picked.idx, ...recent].slice(0, Math.min(3, options.length - 1)));
  return picked.text;
}

export function getLocalPetLine(
  pet: Pick<
    PetState,
    | 'gender'
    | 'playerName'
    | 'playerGender'
    | 'initialTemperament'
    | 'affinity'
    | 'grumpyTimer'
    | 'hygiene'
    | 'creatorTraits'
  >,
  kind:
    | 'grumpy_pet'
    | 'happy_pet'
    | 'hungry'
    | 'dirty'
    | 'work_refuse'
    | 'grumpy_wander'
    | 'welcome_back',
  adultMode = false
): string {
  const gm = getGenderMeta(pet.gender);
  const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
  const callName = pa.hasCustomName ? pa.name : pa.partner;
  const stage = getEvolutionStage(pet.affinity);
  const temp = pet.initialTemperament;
  const traits = pet.creatorTraits ?? [];
  const key = `${temp}:${stage}:${kind}:${adultMode ? '18' : 'std'}`;

  if (kind === 'happy_pet' && traits.length > 0 && Math.random() < 0.35) {
    if (traits.includes('zoeiro')) {
      return pickNonRepeatingLocalLine(`${key}:zoeiro`, [
        `Aí sim, respeito máximo! Mais um carinho e eu já peço biscoito.`,
        `Hehe, mandou bem nesse cafuné, ${callName} de responsa!`,
      ]);
    }
    if (traits.includes('sonolento')) {
      return pickNonRepeatingLocalLine(`${key}:sonolento`, [
        `Hmm... que carinho bom, deu até vontade de fechar o olhinho.`,
        `Desse jeito vou dormir em pé aqui mesmo...`,
      ]);
    }
    if (traits.includes('sortudo')) {
      return pickNonRepeatingLocalLine(`${key}:sortudo`, [
        `Hoje o dia tá com cara de sorte grande, ainda mais com esse carinho!`,
        `Sinto que hoje só vem coisa boa pela frente, ${callName}!`,
      ]);
    }
  }

  if (adultMode && (pet.grumpyTimer > 0 || pet.affinity < 26)) {
    if (kind === 'dirty') {
      return pickNonRepeatingLocalLine(key, [
        `Porra, tô fedendo a esgoto aqui! Me bota na merda do banho agora!`,
        `Caralho, parece que rolei no lixo! Me manda pro banho logo!`,
      ]);
    }
    if (kind === 'grumpy_pet') {
      return pickNonRepeatingLocalLine(key, [
        `Tira a mão de mim, caralho! Não tô com saco pra falsidade hoje!`,
        `Sem essa de cafuné agora, porra! Tô sem paciência contigo!`,
      ]);
    }
    if (kind === 'hungry') {
      return pickNonRepeatingLocalLine(key, [
        `Que merda, vai me deixar morrer de fome nessa casa?! Faz comida, porra!`,
        `Meu estômago tá virado do avesso aqui! Coloca comida logo, caralho!`,
      ]);
    }
    if (kind === 'work_refuse') {
      return pickNonRepeatingLocalLine(key, [
        `Trabalhar o caralho! Me trata igual lixo e ainda quer que eu sustente a casa?!`,
        `Nem fodendo que vou ralar fora agora! Melhora esse trato primeiro, porra!`,
      ]);
    }
    if (kind === 'grumpy_wander') {
      return pickNonRepeatingLocalLine(key, [
        `Saco cheio dessa porra toda... ninguém liga pra mim mesmo.`,
        `Que clima de merda nessa casa... dá nem vontade de olhar pra ninguém.`,
      ]);
    }
  }

  if (kind === 'dirty') {
    if (temp === 'rabugento') {
      return pickNonRepeatingLocalLine(key, [
        `Tô imund${gm.suffixAO} e fedendo! Preciso ir pro banheiro agora!`,
        `Que nojo, tô precisando de um banho urgente! Anda logo com isso!`,
        `Nem eu tô me aguentando de tão suj${gm.suffixAO}! Me bota no chuveiro!`,
      ]);
    }
    if (temp === 'descolado') {
      return pickNonRepeatingLocalLine(key, [
        `Credo, tô precisando de um banho urgente no chuveiro!`,
        `Tô quase criando vida própria de sujeira aqui! Bora pro banho?`,
        `A situação aqui tá crítica, ${pa.hasCustomName ? pa.name : pa.chefe}... libera um chuveiro aí!`,
      ]);
    }
    if (temp === 'intelectual') {
      return pickNonRepeatingLocalLine(key, [
        `Meus níveis de higiene estão críticos. Um banho no banheiro seria ideal.`,
        `Tecnicamente, ${pa.name}, já passei do ponto de precisar de sabonete e água morna.`,
      ]);
    }
    return pickNonRepeatingLocalLine(key, [
      `Tô sujinh${gm.suffixAO}... posso tomar um banho quentinho no banheiro, ${pa.name}?`,
      `Ai, tô precisando de bastante espuma no banheiro agora...`,
      `Quero ficar cheiros${gm.suffixAO} de novo! Me leva pro banho?`,
    ]);
  }

  if (kind === 'grumpy_pet') {
    if (temp === 'rabugento') {
      return pickNonRepeatingLocalLine(key, [
        `Tira a mão! Não tô com paciência hoje!`,
        `Sem gracinha agora, ${pa.name}, tô de mau humor!`,
        `Hmph! Hoje não tô no clima pra cafuné!`,
      ]);
    }
    if (temp === 'intelectual') {
      return pickNonRepeatingLocalLine(key, [
        `Prefiro manter espaço pessoal no momento.`,
        `Agora não é um momento propício para contato físico, ${pa.name}.`,
      ]);
    }
    if (temp === 'descolado') {
      return pickNonRepeatingLocalLine(key, [
        `Ei, calma lá... tô meio bolado contigo agora.`,
        `Hoje não rola cafuné fácil assim, não... tô emburrado.`,
      ]);
    }
    return pickNonRepeatingLocalLine(key, [
      `Hmph... ainda tô magoad${gm.suffixAO} com você...`,
      `Não tô com vontade de carinho agora... ainda tô chatead${gm.suffixAO}.`,
    ]);
  }

  if (kind === 'happy_pet') {
    if (temp === 'rabugento' && stage === 'parceirao') {
      return pickNonRepeatingLocalLine(key, [
        `Tsc... até que seu cafuné é bom, ${pa.partner}.`,
        `Não espalha, mas eu tava precisando desse carinho, ${pa.hasCustomName ? pa.name : pa.partner}.`,
      ]);
    }
    if (temp === 'rabugento') {
      return pickNonRepeatingLocalLine(key, [
        `Hmph... tá, confesso que isso foi bom.`,
        `Tsc... até que você sabe fazer cafuné direito, ${pa.name}.`,
      ]);
    }
    if (temp === 'descolado') {
      return pickNonRepeatingLocalLine(key, [
        `Aí sim, ${pa.name}! Cafuné de respeito!`,
        `Mandou bem demais nesse carinho aí, ${pa.partner}!`,
      ]);
    }
    if (temp === 'intelectual') {
      return pickNonRepeatingLocalLine(key, [
        `Estimulação tátil aprovada. Obrigado, ${pa.name}!`,
        `Afeto registrado com sucesso. Muito agradável.`,
      ]);
    }
    return pickNonRepeatingLocalLine(key, [
      `Prrr... adoro seu carinho, ${pa.name}!`,
      `Que gostoso! Faz mais um pouquinho depois!`,
      `Meu coração até esquenta com esse cafuné!`,
    ]);
  }

  if (kind === 'hungry') {
    if (temp === 'rabugento') {
      return pickNonRepeatingLocalLine(key, [
        `Vai me deixar morrer de fome mesmo?!`,
        `Meu estômago tá berrando aqui! Cadê a comida?!`,
        `Tô varad${gm.suffixAO} de fome! Mexe essa geladeira aí!`,
      ]);
    }
    if (temp === 'descolado') {
      return pickNonRepeatingLocalLine(key, [
        `Ô ${pa.hasCustomName ? pa.name : pa.chefe}, bateu uma larica braba aqui!`,
        `Tô precisando forrar o estômago urgente! Tem rango aí?`,
        `Minha barriga tá tocando tambor já... solta um lanche!`,
      ]);
    }
    if (temp === 'intelectual') {
      return pickNonRepeatingLocalLine(key, [
        `Alerta: reserva calórica criticamente baixa.`,
        `Meus indicadores de glicemia pedem uma refeição em breve, ${pa.name}.`,
      ]);
    }
    return pickNonRepeatingLocalLine(key, [
      `Meu estômago tá roncando alto... um lanchinho, por favor?`,
      `Tô com tanta fominha, ${pa.name}... o que temos de gostoso pra comer?`,
      `Bateu uma fome enorme agora! Vamos comer alguma coisa?`,
    ]);
  }

  if (kind === 'work_refuse') {
    if (temp === 'rabugento') {
      return pickNonRepeatingLocalLine(key, [
        `Trabalhar?! Nem pensar enquanto você me tratar assim!`,
        `Hoje não bato ponto nem a pau! Melhora comigo primeiro!`,
      ]);
    }
    if (temp === 'intelectual') {
      return pickNonRepeatingLocalLine(key, [
        `Recuso cooperar até restaurarmos nossa confiança mútua.`,
        `Não vou ao trabalho enquanto nossa relação estiver instável.`,
      ]);
    }
    return pickNonRepeatingLocalLine(key, [
      `Não vou trabalhar agora! Primeiro reconquiste minha confiança...`,
      `Tô magoad${gm.suffixAO} demais pra trabalhar agora... conversa comigo antes!`,
    ]);
  }

  if (kind === 'welcome_back') {
    if (adultMode && pet.affinity < 20) {
      return `Olha só quem resolveu aparecer nessa porra... achei que tinha me abandonado de vez.`;
    }
    if (temp === 'rabugento' && stage === 'parceirao') {
      return pickNonRepeatingLocalLine(key, [
        `Finalmente apareceu, hein ${pa.hasCustomName ? pa.name : pa.partner}! Tava de olho aqui.`,
        `Até que enfim voltou, ${pa.partner}! Já tava estranhando o silêncio.`,
      ]);
    }
    if (temp === 'rabugento') {
      return pickNonRepeatingLocalLine(key, [
        `Hmph... até que enfim lembrou que eu existo, ${pa.name}.`,
        `Olha só quem deu as caras depois de tanto tempo...`,
      ]);
    }
    if (temp === 'descolado') {
      return pickNonRepeatingLocalLine(key, [
        `E aí, ${pa.name}! Achou que eu tinha fugido? Tô na área!`,
        `Olha quem voltou! Tava quase fazendo festa sozinho aqui!`,
      ]);
    }
    if (temp === 'intelectual') {
      return pickNonRepeatingLocalLine(key, [
        `Que bom que retornou, ${pa.name}. Estive observando o ambiente.`,
        `${pa.bemVindo} de volta, ${pa.name}. Mantive a casa em observação durante sua ausência.`,
      ]);
    }
    return pickNonRepeatingLocalLine(key, [
      `Que saudade, ${pa.name}!! Que bom que você voltou!`,
      `Você voltou, ${pa.name}!! Tava te esperando todo esse tempo!`,
    ]);
  }

  // grumpy_wander
  if (temp === 'rabugento') {
    return pickNonRepeatingLocalLine(key, [
      `Hmph... ninguém me valoriza nessa casa.`,
      `Que tédio... nem atenção direito tô recebendo aqui.`,
    ]);
  }
  if (temp === 'intelectual') {
    return pickNonRepeatingLocalLine(key, [
      `Refletindo sobre a negligência recente...`,
      `Observando o silêncio e a falta de cuidado no ambiente.`,
    ]);
  }
  if (temp === 'descolado') {
    return pickNonRepeatingLocalLine(key, [
      `Tô de bico mesmo... vê se resolve isso aí.`,
      `Clima meio pesado por aqui, hein... faz alguma coisa boa aí!`,
    ]);
  }
  return pickNonRepeatingLocalLine(key, [
    `Ainda tô chatead${gm.suffixAO} e carente aqui...`,
    `Queria só um pouco mais de carinho e cuidado...`,
  ]);
}

export type FreeWillActivity =
  | 'pc'
  | 'easel'
  | 'ball'
  | 'lake'
  | 'food'
  | 'dishes'
  | 'cooking'
  | 'fishing'
  | 'basketball'
  | 'arcade'
  | 'guitar'
  | 'quick_gig'
  | 'clean_fixture';

export function getFreeWillRefusalLine(
  pet: Pick<PetState, 'gender' | 'playerName' | 'playerGender' | 'initialTemperament' | 'affinity'>,
  activity: FreeWillActivity,
  adultMode = false
): string {
  const gm = getGenderMeta(pet.gender);
  const pa = getPlayerAddressMeta(pet.playerName, pet.playerGender);
  const temp = pet.initialTemperament;
  const aff = pet.affinity;
  const partner = pa.hasCustomName ? pa.name : pa.partner;
  const thanks = pet.gender === 'feminino' ? 'obrigada' : 'obrigado';

  if (adultMode && aff < 35) {
    if (activity === 'dishes') {
      return `Lavar louça o caralho! Vai lavar você essa pia imunda, porra!`;
    }
    if (activity === 'cooking') {
      return `Não vou cozinhar porra nenhuma agora, me deixa em paz!`;
    }
    if (activity === 'quick_gig') {
      return `Fazer bico o cacete! Tô cansad${gm.suffixAO} dessa merda agora!`;
    }
    if (activity === 'clean_fixture') {
      return `Limpar banheiro o caralho! Vai esfregar você essa sujeira, porra!`;
    }
    return `Nem fudendo que eu vou fazer isso agora! Me erra, porra!`;
  }

  // Afinidade Alta (>= 60): Educado e parceiro
  if (aff >= 60) {
    if (activity === 'dishes') {
      if (temp === 'rabugento') {
        return `Poxa, lavar louça agora não dá, ${partner}... já já eu ajudo!`;
      }
      return `Tô sem jeito pra lavar a louça agora, ${partner}! Já já eu lavo, ${thanks}!`;
    }
    if (activity === 'cooking') {
      if (temp === 'rabugento') {
        return `Tô sem paciência pro fogão agora, ${partner}... depois eu cozinho!`;
      }
      return `Agora não tô com inspiração pra cozinhar, ${partner}! Mais tarde a gente prepara, ${thanks}!`;
    }
    if (activity === 'food') {
      if (temp === 'intelectual') {
        return `Já estou satisfeit${gm.suffixAO} agora, mas muito ${thanks}, ${partner}!`;
      }
      return `Valeu, mas tô sem fome agora, ${partner}! Muito ${thanks}!`;
    }
    if (activity === 'pc') {
      if (temp === 'rabugento') {
        return `Valeu a sugestão, mas não tô a fim de pesquisar agora, ${partner}!`;
      }
      return `Não tô a fim de pesquisar no PC agora, ${thanks}! Fica pra depois, ${partner}!`;
    }
    if (activity === 'easel') {
      if (temp === 'rabugento') {
        return `Tô sem inspiração pra desenhar agora, mas valeu, ${partner}!`;
      }
      return `Valeu, mas agora não quero desenhar, ${partner}! Muito ${thanks}!`;
    }
    if (activity === 'ball') {
      return `Não tô a fim de jogar bola agora, ${thanks}! Jogamos depois, ${partner}!`;
    }
    if (activity === 'fishing') {
      return `Tô sem paciência pros peixinhos agora, ${partner}! Pescamos depois, ${thanks}!`;
    }
    if (activity === 'basketball') {
      return `Meus bracinhos tão cansados pro basquete agora, ${partner}! Depois a gente arremessa, ${thanks}!`;
    }
    if (activity === 'arcade') {
      return `Agora não tô no clima de fliperama, ${partner}! Jogamos mais tarde, ${thanks}!`;
    }
    if (activity === 'guitar') {
      return `Tô sem jeito pro violão agora, ${partner}! Mais tarde a gente toca, ${thanks}!`;
    }
    if (activity === 'quick_gig') {
      return `Tô precisando de um tempinho antes do próximo bico, ${partner}! Daqui a pouco eu vou, ${thanks}!`;
    }
    if (activity === 'clean_fixture') {
      return `Poxa, limpar o banheiro agora não dá, ${partner}... já já eu limpo direitinho, ${thanks}!`;
    }
    return `Valeu pelo convite, mas não quero pular no lago agora, ${partner}!`;
  }

  // Afinidade Média (26-59): Direto, sem muita cerimônia
  if (aff >= 26) {
    if (activity === 'dishes') {
      return temp === 'intelectual'
        ? `Não estou disposto a lavar a louça neste momento.`
        : `Agora não tô a fim de lavar a louça, deixa pra depois...`;
    }
    if (activity === 'cooking') {
      return temp === 'intelectual'
        ? `Não pretendo cozinhar neste momento.`
        : `Agora não tô a fim de cozinhar no fogão...`;
    }
    if (activity === 'food') {
      return temp === 'intelectual'
        ? `Não estou com apetite no momento.`
        : `Agora não tô com vontade de comer...`;
    }
    if (activity === 'pc') {
      return temp === 'descolado'
        ? `Agora não tô a fim de mexer no PC, deixa pra depois.`
        : `Agora não tô com vontade de pesquisar...`;
    }
    if (activity === 'easel') {
      return `Deixa pra outra hora, não quero desenhar agora.`;
    }
    if (activity === 'ball') {
      return `Agora não tô com vontade de jogar bola...`;
    }
    if (activity === 'fishing') {
      return `Agora não tô com paciência pra pescar...`;
    }
    if (activity === 'basketball') {
      return `Agora não quero jogar basquete, deixa pra depois.`;
    }
    if (activity === 'arcade') {
      return `Agora não tô a fim do fliperama...`;
    }
    if (activity === 'guitar') {
      return `Agora não tô no clima pra tocar violão...`;
    }
    if (activity === 'quick_gig') {
      return `Agora não tô a fim de fazer bico rápido...`;
    }
    if (activity === 'clean_fixture') {
      return temp === 'intelectual'
        ? `Não estou com disposição para limpar o banheiro neste momento.`
        : `Agora não tô a fim de esfregar o banheiro, deixa pra depois...`;
    }
    return `Deixa pra outra hora, não quero entrar no lago agora.`;
  }

  // Afinidade Baixa (<= 25): Seco e sem agradecer
  if (activity === 'dishes') {
    return `Não vou lavar louça nenhuma agora. Me deixa quiet${gm.suffixAO}.`;
  }
  if (activity === 'cooking') {
    return `Não vou cozinhar nada agora. Me deixa quiet${gm.suffixAO}.`;
  }
  if (activity === 'food') {
    return `Não tô com fome, tira isso daqui.`;
  }
  if (activity === 'pc') {
    return temp === 'intelectual'
      ? `Não quero pesquisar agora.`
      : `Não tô a fim agora. Me deixa quiet${gm.suffixAO}.`;
  }
  if (activity === 'easel') {
    return `Não tô a fim de desenhar agora.`;
  }
  if (activity === 'ball') {
    return `Me deixa quiet${gm.suffixAO}, não quero jogar bola.`;
  }
  if (activity === 'fishing') {
    return `Não quero pescar agora. Me deixa quiet${gm.suffixAO}.`;
  }
  if (activity === 'basketball') {
    return `Não tô a fim de basquete agora.`;
  }
  if (activity === 'arcade') {
    return `Sem fliperama agora. Me deixa quiet${gm.suffixAO}.`;
  }
  if (activity === 'guitar') {
    return `Não quero tocar violão agora.`;
  }
  if (activity === 'quick_gig') {
    return `Sem bico rápido agora. Me deixa quiet${gm.suffixAO}.`;
  }
  if (activity === 'clean_fixture') {
    return `Não vou limpar banheiro nenhum agora. Me deixa quiet${gm.suffixAO}.`;
  }
  return `Não quero pular no lago. Me deixa quiet${gm.suffixAO}.`;
}

// ============================================================================
// ACQUIRED PERSONALITY TRAITS (SHAPED BY PLAYER ACTIONS)
// ============================================================================

export const DEFAULT_PERSONALITY_COUNTERS: PetPersonalityCounters = {
  newsAndResearch: 0,
  cleaningAndRepairs: 0,
  creativeAndDiary: 0,
  sportsAndGames: 0,
  affectionAndCare: 0,
  workAndChores: 0,
};

export function sanitizePersonalityCounters(raw: unknown): PetPersonalityCounters {
  const base: PetPersonalityCounters = { ...DEFAULT_PERSONALITY_COUNTERS };
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as Partial<Record<keyof PetPersonalityCounters, unknown>>;
  for (const key of Object.keys(base) as Array<keyof PetPersonalityCounters>) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
      base[key] = Math.floor(val);
    }
  }
  return base;
}

export function getAcquiredPersonalityTraits(params: {
  traits: PetTraits;
  skills?: PetSkills;
  personalityCounters?: PetPersonalityCounters;
  workCount?: number;
  gender?: PetGender;
}): AcquiredTraitInfo[] {
  const { traits, skills, workCount = 0 } = params;
  const counters = sanitizePersonalityCounters(params.personalityCounters);
  const gm = getGenderMeta(params.gender ?? 'masculino');

  const rawList: Array<Omit<AcquiredTraitInfo, 'dominant'>> = [
    {
      id: 'competitivo',
      label: gm.suffixAO === 'a' ? 'Competitiva' : 'Competitivo',
      emoji: '🏆',
      description: 'Adora desafios, placares e esportes no quintal ou na TV.',
      acquired: traits.competitivo >= 28 || counters.sportsAndGames >= 2,
      score: Math.round(traits.competitivo + counters.sportsAndGames * 9),
      hint: 'Jogue basquete, pênaltis, fliperama ou assista Futebol na TV.',
    },
    {
      id: 'informado',
      label: gm.suffixAO === 'a' ? 'Informada' : 'Informado',
      emoji: '📰',
      description: 'Fica por dentro das novidades pelo Jornal e pesquisas no PC.',
      acquired: traits.curioso + traits.nerd >= 62 || counters.newsAndResearch >= 2,
      score: Math.round((traits.curioso + traits.nerd) * 0.52 + counters.newsAndResearch * 10),
      hint: 'Assista ao Jornal na TV ou faça pesquisas no Computador.',
    },
    {
      id: 'sonhador',
      label: gm.suffixAO === 'a' ? 'Sonhadora' : 'Sonhador',
      emoji: '🌙',
      description: 'Sensível às artes, músicas, filmes e memórias do diário.',
      acquired: traits.artistico + traits.filosofo >= 56 || counters.creativeAndDiary >= 2,
      score: Math.round((traits.artistico + traits.filosofo) * 0.52 + counters.creativeAndDiary * 9),
      hint: 'Pinte no cavalete, toque violão, veja filmes ou escreva no diário.',
    },
    {
      id: 'organizado',
      label: gm.suffixAO === 'a' ? 'Organizada' : 'Organizado',
      emoji: '🧹',
      description: 'Valoriza casa limpa, louça lavada e eletros funcionando.',
      acquired: counters.cleaningAndRepairs >= 2 || (skills?.mecanica ?? 0) >= 24,
      score: Math.round(counters.cleaningAndRepairs * 15 + (skills?.mecanica ?? 0) * 0.6),
      hint: 'Lave a louça, limpe bagunças do chão e conserte aparelhos.',
    },
    {
      id: 'afetuoso',
      label: gm.suffixAO === 'a' ? 'Afetuosa' : 'Afetuoso',
      emoji: '💖',
      description: 'Cheio de carinho, atenção e vínculo próximo com você.',
      acquired: traits.carinhoso >= 44 || counters.affectionAndCare >= 4,
      score: Math.round(traits.carinhoso + counters.affectionAndCare * 5),
      hint: 'Dê carinho, elogie, sirva refeições caseiras e converse bastante.',
    },
    {
      id: 'dedicado',
      label: gm.suffixAO === 'a' ? 'Dedicada' : 'Dedicado',
      emoji: '💼',
      description: 'Focado no trabalho, na horta e nas responsabilidades.',
      acquired: traits.trabalhador >= 36 || workCount >= 3 || counters.workAndChores >= 3,
      score: Math.round(traits.trabalhador + (workCount + counters.workAndChores) * 6),
      hint: 'Cumpra turnos na cidade, faça bicos rápidos ou cuide da horta.',
    },
    {
      id: 'explorador',
      label: gm.suffixAO === 'a' ? 'Exploradora' : 'Explorador',
      emoji: '🧭',
      description: 'Curioso pelo mundo lá fora, parque e descobertas no lago.',
      acquired: traits.curioso >= 42 || (skills?.pesca ?? 0) >= 24,
      score: Math.round(traits.curioso + (skills?.pesca ?? 0) * 0.45),
      hint: 'Visite o Parque, pesque no lago e explore novidades.',
    },
    {
      id: 'relaxado',
      label: gm.suffixAO === 'a' ? 'Relaxada' : 'Relaxado',
      emoji: '🛋️',
      description: 'Sabe curtir o aconchego do lar, sonecas e banhos calmos.',
      acquired: traits.preguicoso >= 36,
      score: Math.round(traits.preguicoso * 1.05),
      hint: 'Tire sonecas confortáveis e aproveite momentos tranquilos em casa.',
    },
  ];

  const acquiredScores = rawList.filter((t) => t.acquired).map((t) => t.score);
  const topScore = acquiredScores.length > 0 ? Math.max(...acquiredScores) : -1;
  let dominantAssigned = false;

  return rawList
    .map((item) => {
      const isDom = item.acquired && item.score === topScore && !dominantAssigned;
      if (isDom) dominantAssigned = true;
      return { ...item, dominant: isDom };
    })
    .sort((a, b) => {
      if (a.acquired !== b.acquired) return a.acquired ? -1 : 1;
      if (a.dominant !== b.dominant) return a.dominant ? -1 : 1;
      return b.score - a.score;
    });
}

export function getAcquiredTraitLabels(params: {
  traits: PetTraits;
  skills?: PetSkills;
  personalityCounters?: PetPersonalityCounters;
  workCount?: number;
  gender?: PetGender;
}): string[] {
  return getAcquiredPersonalityTraits(params)
    .filter((t) => t.acquired)
    .map((t) => t.label);
}


