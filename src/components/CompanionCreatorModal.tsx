import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dices,
  Download,
  KeyRound,
  Palette,
  RefreshCw,
  Shield,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  AccessoryStyle,
  InitialTemperament,
  PetAppearance,
  PetArchetypeId,
  PetCreatorTraitId,
  PetGender,
  PetTraits,
  PlayerGender,
} from '../types/game';
import {
  createPetAppearance,
  getGeminiKeyAvailability,
  getStoredGeminiApiKey,
  isAiOfflineMode,
  setAiOfflineMode,
} from '../services/geminiService';
import { GeminiApiKeyPanel } from './GeminiApiKeyPanel';
import { PET_RESIDENT_CATALOG } from '../services/cityResidents';
import {
  computePetArchetypeAndProfile,
  EXACT_CREATOR_TRAITS,
  GENDER_OPTIONS,
  PLAYER_GENDER_OPTIONS,
  getCreatorTraitLabels,
  getPetAgeLabel,
  PET_CREATOR_TRAIT_CATALOG,
} from '../services/petPersonality';
import { drawPetCharacter } from '../world/canvasRenderer';
import { ACCESSORY_LABELS, DEFAULT_APPEARANCE } from '../world/mapData';
import { SOCIAL_BATTERY_MAX, formatBatteryTimer } from '../services/socialBattery';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';
import { PetColorPickerModal, type PetColorFieldKey } from './PetColorPickerModal';

export interface CompanionConfirmPayload {
  name: string;
  gender: PetGender;
  playerName: string;
  playerGender: PlayerGender;
  age: number;
  initialTemperament: InitialTemperament;
  creatorTraits: PetCreatorTraitId[];
  petArchetype: PetArchetypeId;
  petTypeLabel: string;
  appearance: PetAppearance;
  traits: PetTraits;
  tagline: string;
  adultMode: boolean;
  aiOfflineMode: boolean;
}

interface CompanionCreatorModalProps {
  isOpen: boolean;
  canCancel: boolean;
  onCancel: () => void;
  initialPlayerName?: string;
  initialPlayerGender?: PlayerGender;
  socialBattery: number;
  socialBatteryNextRechargeMs: number;
  onConsumeSocialBattery: (cost: number) => boolean;
  onConfirmCompanion: (payload: CompanionConfirmPayload) => void;
}

type CreatorStep = 1 | 2 | 3 | 4 | 5;

const STEP_META: Array<{ step: CreatorStep; shortLabel: string; title: string }> = [
  { step: 1, shortLabel: '1. IA', title: 'Conexão com IA Gemini' },
  { step: 2, shortLabel: '2. Dados', title: 'Você e Seu Pet' },
  { step: 3, shortLabel: '3. Visual', title: 'Visual, Cores e Acessórios' },
  { step: 4, shortLabel: '4. Traços', title: 'Personalidade e Modo' },
  { step: 5, shortLabel: '5. Início', title: 'Prévia da Aventura' },
];

const QUICK_AGE_OPTIONS = [1, 2, 5, 10, 18, 30];

const ACCESSORY_OPTIONS: AccessoryStyle[] = [
  'none',
  'scarf',
  'bow',
  'glasses',
  'sunglasses',
  'cap',
  'headphones',
  'crown',
];

const PRIMARY_COLOR_SWATCHES = [
  '#D97706',
  '#FFE3BF',
  '#F59E0B',
  '#94A3B8',
  '#7C3AED',
  '#EC4899',
  '#10B981',
  '#3B82F6',
  '#334155',
  '#F8FAFC',
];

const SECONDARY_COLOR_SWATCHES = [
  '#FFF5E6',
  '#FEF3C7',
  '#FDE68A',
  '#E2E8F0',
  '#DDD6FE',
  '#FCE7F3',
  '#D1FAE5',
  '#1E293B',
];

const EYE_COLOR_SWATCHES = ['#2B1B12', '#1E293B', '#0369A1', '#15803D', '#7C3AED', '#B45309'];

const ACCENT_COLOR_SWATCHES = [
  '#E07A5F',
  '#EF4444',
  '#F59E0B',
  '#EC4899',
  '#8B5CF6',
  '#06B6D4',
  '#10B981',
  '#3B82F6',
];

function mapResidentAccessoryToStyle(acc: string): AccessoryStyle {
  if (
    acc === 'scarf' ||
    acc === 'crown' ||
    acc === 'bow' ||
    acc === 'glasses' ||
    acc === 'cap' ||
    acc === 'sunglasses' ||
    acc === 'headphones'
  ) {
    return acc;
  }
  if (acc === 'ribbon') return 'bow';
  return 'none';
}

function catalogEntryToPlayerAppearance(
  entry: (typeof PET_RESIDENT_CATALOG)[number]
): PetAppearance {
  return {
    primaryColor: entry.primaryColor,
    secondaryColor: entry.secondaryColor,
    eyeColor: entry.eyeColor,
    accentColor: entry.accentColor,
    bodyShape: 'round',
    earType: 'cat',
    backFeature: 'tail',
    faceFeature: entry.species === 'owl' || entry.species === 'duck_bird' ? 'beak' : 'cute_eyes',
    accessory: mapResidentAccessoryToStyle(entry.accessory),
    catalogId: entry.id,
    species: entry.species,
    earTrait: entry.earTrait,
  };
}

const DEFAULT_CREATOR_AGE = QUICK_AGE_OPTIONS[0];

function createDefaultCreatorAppearance(): PetAppearance {
  const firstEntry = PET_RESIDENT_CATALOG[0];
  return {
    primaryColor: PRIMARY_COLOR_SWATCHES[0],
    secondaryColor: SECONDARY_COLOR_SWATCHES[0],
    eyeColor: EYE_COLOR_SWATCHES[0],
    accentColor: ACCENT_COLOR_SWATCHES[0],
    bodyShape: 'round',
    earType: 'cat',
    backFeature: 'tail',
    faceFeature:
      firstEntry?.species === 'owl' || firstEntry?.species === 'duck_bird'
        ? 'beak'
        : 'cute_eyes',
    accessory: ACCESSORY_OPTIONS[0],
    catalogId: firstEntry?.id,
    species: firstEntry?.species,
    earTrait: firstEntry?.earTrait,
  };
}

function pickRandomCatalogEntry(excludeCatalogId?: string) {
  const pool = excludeCatalogId
    ? PET_RESIDENT_CATALOG.filter((e) => e.id !== excludeCatalogId)
    : PET_RESIDENT_CATALOG;
  const list = pool.length > 0 ? pool : PET_RESIDENT_CATALOG;
  return list[Math.floor(Math.random() * list.length)];
}

export const CompanionCreatorModal: React.FC<CompanionCreatorModalProps> = ({
  isOpen,
  canCancel,
  onCancel,
  initialPlayerName = '',
  initialPlayerGender = PLAYER_GENDER_OPTIONS[0].value,
  socialBattery,
  socialBatteryNextRechargeMs,
  onConsumeSocialBattery,
  onConfirmCompanion,
}) => {
  const resolvedInitialPlayerGender: PlayerGender = PLAYER_GENDER_OPTIONS.some(
    (opt) => opt.value === initialPlayerGender
  )
    ? initialPlayerGender
    : PLAYER_GENDER_OPTIONS[0].value;

  const [step, setStep] = useState<CreatorStep>(1);
  const [aiModeChoice, setAiModeChoice] = useState<'ai' | 'offline'>(() =>
    isAiOfflineMode() ? 'offline' : 'ai'
  );
  const [hasLocalKey, setHasLocalKey] = useState(() => getStoredGeminiApiKey().length > 0);
  const [hasServerKey, setHasServerKey] = useState(false);

  const [playerName, setPlayerName] = useState(initialPlayerName);
  const [playerGender, setPlayerGender] = useState<PlayerGender>(resolvedInitialPlayerGender);
  const [name, setName] = useState('Pitoco');
  const [gender, setGender] = useState<PetGender>(GENDER_OPTIONS[0].value);
  const [age, setAge] = useState<number>(DEFAULT_CREATOR_AGE);
  const [ageInput, setAgeInput] = useState<string>(String(DEFAULT_CREATOR_AGE));

  const [appearance, setAppearance] = useState<PetAppearance>(() =>
    createDefaultCreatorAppearance()
  );
  const [aiPrompt, setAiPrompt] = useState('');
  const [tagline, setTagline] = useState(
    'Pronto para explorar a cidade e viver grandes histórias!'
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [visualFeedback, setVisualFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [colorPickerTarget, setColorPickerTarget] = useState<{
    key: PetColorFieldKey;
    title: string;
    initialColor: string;
  } | null>(null);

  const [selectedTraits, setSelectedTraits] = useState<PetCreatorTraitId[]>([]);
  const [adultMode, setAdultMode] = useState<boolean>(true);

  const backdropRef = useRef<HTMLDivElement | null>(null);
  const modalPanelRef = useRef<HTMLDivElement | null>(null);
  const stepBodyRef = useRef<HTMLDivElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);
  const { guard } = useMenuOpenGuard(isOpen);

  const hasActiveApiKey = hasLocalKey || hasServerKey;
  const isAiReadyForVisual = aiModeChoice === 'ai' && hasActiveApiKey;
  const archetypeProfile = useMemo(
    () => computePetArchetypeAndProfile(selectedTraits),
    [selectedTraits]
  );

  const handleKeyStatusChange = useCallback(
    (status: { hasLocalKey: boolean; hasServerKey: boolean }) => {
      setHasLocalKey(status.hasLocalKey);
      setHasServerKey(status.hasServerKey);
      if (status.hasLocalKey) {
        setAiOfflineMode(false);
        setAiModeChoice('ai');
      }
      setVisualFeedback(null);
    },
    []
  );

  const resetModalScrollToTop = useCallback(() => {
    if (stepBodyRef.current) {
      stepBodyRef.current.scrollTop = 0;
      stepBodyRef.current.scrollTo?.({ top: 0, behavior: 'auto' });
    }
    if (modalPanelRef.current) {
      modalPanelRef.current.scrollTop = 0;
    }
    if (backdropRef.current) {
      backdropRef.current.scrollTop = 0;
    }
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    const activeEl = document.activeElement;
    if (
      activeEl instanceof HTMLElement &&
      stepBodyRef.current &&
      stepBodyRef.current.contains(activeEl)
    ) {
      activeEl.blur();
    }
    resetModalScrollToTop();
    const rafId = window.requestAnimationFrame(() => {
      resetModalScrollToTop();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, step, resetModalScrollToTop]);

  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setSelectedTraits([]);
    setAdultMode(true);
    if (!canCancel) {
      setPlayerName(initialPlayerName);
      setPlayerGender(resolvedInitialPlayerGender);
      setName('Pitoco');
      setGender(GENDER_OPTIONS[0].value);
      setAge(DEFAULT_CREATOR_AGE);
      setAgeInput(String(DEFAULT_CREATOR_AGE));
      setAppearance(createDefaultCreatorAppearance());
      setAiPrompt('');
      setTagline('Pronto para explorar a cidade e viver grandes histórias!');
    } else {
      setPlayerName((prev) => (prev.trim().length > 0 ? prev : initialPlayerName));
      setPlayerGender((prev) =>
        PLAYER_GENDER_OPTIONS.some((opt) => opt.value === prev)
          ? prev
          : resolvedInitialPlayerGender
      );
    }
    setHasLocalKey(getStoredGeminiApiKey().length > 0);
    setAiModeChoice(isAiOfflineMode() ? 'offline' : 'ai');
    setVisualFeedback(null);
    setColorPickerTarget(null);
    let cancelled = false;
    void getGeminiKeyAvailability().then((status) => {
      if (!cancelled) {
        setHasServerKey(status.hasServerKey);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, canCancel, initialPlayerName, resolvedInitialPlayerGender]);

  useEffect(() => {
    if (!isOpen) return;
    let animId = 0;
    const renderLoop = (now: number) => {
      const canvas = previewCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = window.devicePixelRatio || 1;
          const size = 164;
          if (canvas.width !== size * dpr) {
            canvas.width = size * dpr;
            canvas.height = size * dpr;
          }
          ctx.save();
          ctx.scale(dpr, dpr);
          ctx.clearRect(0, 0, size, size);

          ctx.fillStyle = '#EBF3E4';
          ctx.beginPath();
          ctx.arc(size / 2, size / 2 + 6, 66, 0, Math.PI * 2);
          ctx.fill();

          const t = now / 1000;
          const blink = t % 3.6 > 3.45;
          drawPetCharacter({
            ctx,
            x: size / 2,
            y: size / 2 + 4,
            appearance,
            timeSec: t,
            scale: 1.85,
            isBlinking: blink,
            isLookingAtScreen: true,
          });
          ctx.restore();
        }
      }
      animId = window.requestAnimationFrame(renderLoop);
    };
    animId = window.requestAnimationFrame(renderLoop);
    return () => window.cancelAnimationFrame(animId);
  }, [isOpen, appearance]);

  if (!isOpen) return null;

  const trimmedPlayerName = playerName.trim().slice(0, 24);
  const trimmedName = name.trim().slice(0, 24);
  const parsedTypedAge = Number(ageInput.trim());
  const hasValidAge =
    ageInput.trim().length > 0 && Number.isFinite(parsedTypedAge) && Math.floor(parsedTypedAge) >= 1;
  const safeAge = hasValidAge
    ? Math.floor(parsedTypedAge)
    : Number.isFinite(age) && age >= 1
      ? Math.round(age)
      : DEFAULT_CREATOR_AGE;
  const hasEnoughBattery = socialBattery >= 2;

  const canProceedFromStep = (targetStep: CreatorStep): boolean => {
    if (targetStep === 1) return true;
    if (targetStep === 2) return trimmedPlayerName.length >= 1 && trimmedName.length >= 1 && hasValidAge;
    if (targetStep === 3) return true;
    if (targetStep === 4) return selectedTraits.length === EXACT_CREATOR_TRAITS;
    return true;
  };

  const handleChooseContinueWithAi = () => {
    if (!hasActiveApiKey) return;
    setAiOfflineMode(false);
    setAiModeChoice('ai');
    setStep(2);
  };

  const handleChooseContinueWithoutAi = () => {
    setAiOfflineMode(true);
    setAiModeChoice('offline');
    setStep(2);
  };

  const handleRollDice = () => {
    const picked = pickRandomCatalogEntry(appearance.catalogId);
    setAppearance((prev) => ({
      ...catalogEntryToPlayerAppearance(picked),
      accessory:
        prev.accessory !== 'none' ? prev.accessory : mapResidentAccessoryToStyle(picked.accessory),
    }));
    setVisualFeedback({
      ok: true,
      text: 'Novo visual sorteado! Ajuste cores ou acessórios se quiser.',
    });
  };

  const handleGenerateWithAi = async () => {
    const promptText = aiPrompt.trim();
    if (!promptText || isGenerating) return;
    if (!isAiReadyForVisual) {
      setVisualFeedback({
        ok: false,
        text: 'Para gerar o visual por IA, conecte e ative sua chave da API Gemini na Etapa 1.',
      });
      return;
    }
    if (!hasEnoughBattery) {
      setVisualFeedback({
        ok: false,
        text: `Bateria social insuficiente para gerar visual por IA (custa 2 ⚡ · próximo ponto em ${formatBatteryTimer(socialBatteryNextRechargeMs)}).`,
      });
      return;
    }

    setIsGenerating(true);
    setVisualFeedback(null);

    const res = await createPetAppearance({
      petName: trimmedName || 'Pitoco',
      description: promptText,
      gender,
      initialTemperament: archetypeProfile.initialTemperament,
    });

    if (res.ok) {
      onConsumeSocialBattery(2);
      setAppearance({
        ...res.data.appearance,
        catalogId: undefined,
        species: undefined,
        speciesLabel: undefined,
        earTrait: undefined,
      });
      if (res.data.tagline) {
        setTagline(res.data.tagline);
      }
      setVisualFeedback({
        ok: true,
        text: 'Visual gerado por IA aplicado! Você ainda pode ajustar cores ou acessórios abaixo.',
      });
    } else if (res.code === 'NO_API_KEY') {
      setHasServerKey(false);
      setVisualFeedback({
        ok: false,
        text: 'Nenhuma chave Gemini ativa foi encontrada. Volte à Etapa 1 para configurar sua chave.',
      });
    } else if (res.code === 'INVALID_API_KEY') {
      setVisualFeedback({
        ok: false,
        text: 'A chave Gemini informada é inválida ou expirou. Volte à Etapa 1 para corrigi-la.',
      });
    } else {
      setVisualFeedback({
        ok: false,
        text: res.error,
      });
    }

    setIsGenerating(false);
  };

  const handleSavePetJson = () => {
    const preset = {
      format: 'cantinho_pet_preset_v1',
      exportedAt: new Date().toISOString(),
      name: trimmedName || 'Pitoco',
      gender,
      playerName: trimmedPlayerName || undefined,
      playerGender,
      age: safeAge,
      appearance,
      creatorTraits: selectedTraits,
      adultMode,
      tagline,
    };
    const blob = new Blob([JSON.stringify(preset, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeSlug = (trimmedName || 'pet').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `pet-${safeSlug || 'modelo'}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setVisualFeedback({ ok: true, text: 'Modelo do pet salvo em arquivo .json!' });
  };

  const handleImportPetJson = (rawText: string) => {
    try {
      const parsed = JSON.parse(rawText) as Record<string, unknown>;
      const sourcePet =
        parsed.pet && typeof parsed.pet === 'object'
          ? (parsed.pet as Record<string, unknown>)
          : parsed;
      const rawApp = sourcePet.appearance as Record<string, unknown> | undefined;
      if (!rawApp || typeof rawApp !== 'object') {
        setVisualFeedback({
          ok: false,
          text: 'Arquivo JSON não contém dados válidos de visual de pet.',
        });
        return;
      }

      const validHex = (val: unknown, fallback: string) =>
        typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;

      const importedAppearance: PetAppearance = {
        ...DEFAULT_APPEARANCE,
        primaryColor: validHex(rawApp.primaryColor, appearance.primaryColor),
        secondaryColor: validHex(rawApp.secondaryColor, appearance.secondaryColor),
        eyeColor: validHex(rawApp.eyeColor, appearance.eyeColor),
        accentColor: validHex(rawApp.accentColor, appearance.accentColor ?? '#E07A5F'),
        bodyShape:
          rawApp.bodyShape === 'boxy_robot' ||
          rawApp.bodyShape === 'ghost_tail' ||
          rawApp.bodyShape === 'chubby'
            ? rawApp.bodyShape
            : 'round',
        earType:
          rawApp.earType === 'bat_pointed' ||
          rawApp.earType === 'bear_round' ||
          rawApp.earType === 'antennas' ||
          rawApp.earType === 'horns' ||
          rawApp.earType === 'none'
            ? rawApp.earType
            : 'cat',
        backFeature:
          rawApp.backFeature === 'bat_wings' ||
          rawApp.backFeature === 'angel_wings' ||
          rawApp.backFeature === 'jetpack' ||
          rawApp.backFeature === 'none'
            ? rawApp.backFeature
            : 'tail',
        faceFeature:
          rawApp.faceFeature === 'robot_visor' ||
          rawApp.faceFeature === 'fangs' ||
          rawApp.faceFeature === 'beak'
            ? rawApp.faceFeature
            : 'cute_eyes',
        accessory: ACCESSORY_OPTIONS.includes(rawApp.accessory as AccessoryStyle)
          ? (rawApp.accessory as AccessoryStyle)
          : 'none',
        descriptionPrompt:
          typeof rawApp.descriptionPrompt === 'string'
            ? rawApp.descriptionPrompt.slice(0, 240)
            : undefined,
        catalogId: typeof rawApp.catalogId === 'string' ? rawApp.catalogId : undefined,
        species: typeof rawApp.species === 'string' ? (rawApp.species as PetAppearance['species']) : undefined,
        speciesLabel: undefined,
        earTrait:
          typeof rawApp.earTrait === 'string'
            ? (rawApp.earTrait as PetAppearance['earTrait'])
            : undefined,
      };

      setAppearance(importedAppearance);
      if (typeof sourcePet.name === 'string' && sourcePet.name.trim()) {
        setName(sourcePet.name.trim().slice(0, 24));
      }
      if (sourcePet.gender === 'feminino' || sourcePet.gender === 'masculino') {
        setGender(sourcePet.gender);
      }
      if (typeof sourcePet.playerName === 'string' && sourcePet.playerName.trim()) {
        setPlayerName(sourcePet.playerName.trim().slice(0, 24));
      }
      if (sourcePet.playerGender === 'homem' || sourcePet.playerGender === 'mulher') {
        setPlayerGender(sourcePet.playerGender);
      }
      if (typeof sourcePet.age === 'number' && Number.isFinite(sourcePet.age)) {
        const cleanAge = Math.max(1, Math.round(sourcePet.age));
        setAge(cleanAge);
        setAgeInput(String(cleanAge));
      }
      if (Array.isArray(sourcePet.creatorTraits)) {
        const validIds = new Set(PET_CREATOR_TRAIT_CATALOG.map((t) => t.id));
        const filtered = Array.from(
          new Set(
            sourcePet.creatorTraits.filter(
              (id): id is PetCreatorTraitId =>
                typeof id === 'string' && validIds.has(id as PetCreatorTraitId)
            )
          )
        ).slice(0, EXACT_CREATOR_TRAITS);
        if (filtered.length > 0) {
          setSelectedTraits(filtered);
        }
      }
      if (typeof sourcePet.adultMode === 'boolean') {
        setAdultMode(sourcePet.adultMode);
      } else if (typeof parsed.adultMode === 'boolean') {
        setAdultMode(parsed.adultMode);
      }
      if (typeof sourcePet.tagline === 'string' && sourcePet.tagline.trim()) {
        setTagline(sourcePet.tagline.trim().slice(0, 140));
      }

      setVisualFeedback({
        ok: true,
        text: 'Pet importado com sucesso! Confira os detalhes antes de avançar.',
      });
    } catch {
      setVisualFeedback({
        ok: false,
        text: 'Não foi possível ler o JSON selecionado. Verifique o arquivo.',
      });
    }
  };

  const toggleTrait = (traitId: PetCreatorTraitId) => {
    setSelectedTraits((prev) => {
      if (prev.includes(traitId)) {
        return prev.filter((id) => id !== traitId);
      }
      if (prev.length >= EXACT_CREATOR_TRAITS) {
        return prev;
      }
      return [...prev, traitId];
    });
  };

  const handleConfirmAdventure = () => {
    const offline = aiModeChoice === 'offline' || !hasActiveApiKey;
    setAiOfflineMode(offline);
    onConfirmCompanion({
      name: trimmedName || 'Pitoco',
      gender,
      playerName: trimmedPlayerName || (playerGender === 'mulher' ? 'Amiga' : 'Amigo'),
      playerGender,
      age: safeAge,
      initialTemperament: archetypeProfile.initialTemperament,
      creatorTraits: selectedTraits,
      petArchetype: archetypeProfile.archetypeId,
      petTypeLabel: archetypeProfile.petTypeLabel,
      appearance,
      traits: archetypeProfile.initialTraits,
      tagline,
      adultMode,
      aiOfflineMode: offline,
    });
  };

  const selectedTraitLabels = getCreatorTraitLabels(selectedTraits);
  const currentStepInfo = STEP_META.find((s) => s.step === step) ?? STEP_META[0];
  const openColorPicker = (key: PetColorFieldKey, title: string, initialColor: string) => {
    setColorPickerTarget({ key, title, initialColor });
  };

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/78 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Assistente de Criação do Pet"
    >
      <div
        ref={modalPanelRef}
        className="w-full max-w-3xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header + 5-Step Progress */}
        <div className="px-4 sm:px-5 pt-3.5 sm:pt-4 pb-3 border-b border-[#E5DDD0] bg-[#F5EFE6] space-y-2.5 sm:space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 tabular-nums">
                Etapa {step} de 5
              </p>
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#2B2520]">
                {currentStepInfo.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-xl border border-[#DFD5C5] bg-white text-xs font-semibold text-[#2B2520] tabular-nums">
                ⚡ {socialBattery}/{SOCIAL_BATTERY_MAX}
              </span>
              {canCancel && (
                <button
                  type="button"
                  onClick={guard(onCancel)}
                  aria-label="Fechar criação"
                  className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          <nav aria-label="Progresso da criação" className="grid grid-cols-5 gap-1.5">
            {STEP_META.map((item) => {
              const isCurrent = item.step === step;
              const isCompleted = item.step < step;
              const canJump = item.step <= step;
              return (
                <button
                  key={item.step}
                  type="button"
                  disabled={!canJump}
                  onClick={guard(() => {
                    if (canJump) setStep(item.step);
                  })}
                  className={`px-2 py-1.5 rounded-xl text-[11px] font-bold text-center border transition-colors truncate ${
                    isCurrent
                      ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                      : isCompleted
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100 cursor-pointer'
                        : 'bg-white/60 text-[#9B8E80] border-[#E5DDD0] cursor-not-allowed'
                  }`}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Step Body */}
        <div
          ref={stepBodyRef}
          className="flex-1 min-h-0 overflow-y-auto [overflow-anchor:none] p-4 sm:p-5"
        >
          <div key={step} className="[overflow-anchor:none]">
          {/* ETAPA 1 — GEMINI AI KEY OR CONTINUE WITHOUT AI */}
          {step === 1 && (
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="rounded-2xl bg-[#F3ECE1]/80 border border-[#E5DDD0] p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-[#2B2520] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>O que a IA Gemini adiciona à sua aventura</span>
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#4A4036]">
                  <li className="rounded-xl bg-white/90 border border-[#E5DDD0] px-3 py-2">
                    <strong>Conversas mais dinâmicas:</strong> diálogos livres com memória da rotina.
                  </li>
                  <li className="rounded-xl bg-white/90 border border-[#E5DDD0] px-3 py-2">
                    <strong>Respostas variadas:</strong> reações únicas conforme humor, casa e traços.
                  </li>
                  <li className="rounded-xl bg-white/90 border border-[#E5DDD0] px-3 py-2">
                    <strong>Diário mais vivo:</strong> páginas com reflexões personalizadas do dia.
                  </li>
                  <li className="rounded-xl bg-white/90 border border-[#E5DDD0] px-3 py-2">
                    <strong>Geração visual por texto:</strong> crie um visual inédito descrevendo sua ideia.
                  </li>
                </ul>
              </div>

              <GeminiApiKeyPanel defaultExpanded onKeyStatusChange={handleKeyStatusChange} />

              <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs text-[#5C5044] leading-relaxed">
                  {hasActiveApiKey ? (
                    <span className="text-emerald-800 font-semibold">
                      Chave Gemini pronta! Você já pode avançar com a IA completa ativada.
                    </span>
                  ) : (
                    <span>
                      Sem chave agora? Sem problemas — você pode jogar no{' '}
                      <strong>modo local limitado</strong> e conectar uma chave Gemini depois nas{' '}
                      <strong>Configurações</strong>.
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={guard(handleChooseContinueWithoutAi)}
                    className="px-4 py-2.5 rounded-xl border border-[#DFD5C5] bg-[#F5EFE6] hover:bg-[#EFE8DC] text-[#2B2520] text-xs font-bold transition-colors cursor-pointer"
                  >
                    Continuar sem IA
                  </button>
                  <button
                    type="button"
                    disabled={!hasActiveApiKey}
                    onClick={guard(handleChooseContinueWithAi)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2B2520] hover:bg-[#3E352D] disabled:opacity-45 disabled:cursor-not-allowed text-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span>Continuar com IA</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 2 — PLAYER IDENTITY + PET NAME, GENDER & AGE */}
          {step === 2 && (
            <div className="space-y-4 max-w-xl mx-auto">
              <div className="rounded-2xl bg-[#F5EFE6] border border-[#DFD5C5] p-3.5 sm:p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Sobre Você (Jogador)
                  </span>
                  <span className="text-[11px] text-[#6C6054]">
                    O pet vai te chamar pelo nome
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="wizard-player-name"
                    className="block text-xs font-bold text-[#2B2520] mb-1.5"
                  >
                    Seu Nome
                  </label>
                  <input
                    id="wizard-player-name"
                    type="text"
                    value={playerName}
                    maxLength={24}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Ex: Pedro, Ana, Lucas, Bia..."
                    className="w-full bg-white border border-[#DFD5C5] rounded-xl px-3.5 py-2.5 text-base text-[#2B2520] focus:outline-none focus:border-amber-600"
                  />
                  {trimmedPlayerName.length === 0 && (
                    <p className="mt-1 text-[11px] text-rose-700 font-semibold">
                      Digite seu nome para que o pet fale diretamente com você.
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#2B2520] mb-1.5">
                    Eu sou:
                  </span>
                  <div
                    className="grid grid-cols-2 gap-2.5"
                    role="radiogroup"
                    aria-label="Eu sou"
                  >
                    {PLAYER_GENDER_OPTIONS.map((opt) => {
                      const active = playerGender === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={guard(() => setPlayerGender(opt.value))}
                          className={`px-4 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                              : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="wizard-pet-name"
                  className="block text-xs font-bold text-[#2B2520] mb-1.5"
                >
                  Nome do Pet
                </label>
                <input
                  id="wizard-pet-name"
                  type="text"
                  value={name}
                  maxLength={24}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Pitoco, Pipoca, Luna, Chico..."
                  className="w-full bg-white border border-[#DFD5C5] rounded-xl px-3.5 py-2.5 text-base text-[#2B2520] focus:outline-none focus:border-amber-600"
                />
                {trimmedName.length === 0 && (
                  <p className="mt-1 text-[11px] text-rose-700 font-semibold">
                    Digite um nome para o seu pet antes de continuar.
                  </p>
                )}
              </div>

              <div>
                <span className="block text-xs font-bold text-[#2B2520] mb-1.5">Sexo do Pet</span>
                <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Sexo do pet">
                  {GENDER_OPTIONS.map((opt) => {
                    const active = gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={guard(() => setGender(opt.value))}
                        className={`px-4 py-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                            : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="wizard-pet-age" className="text-xs font-bold text-[#2B2520]">
                    Idade do Pet (livre)
                  </label>
                  <span className="text-xs font-bold text-amber-800 tabular-nums">
                    {hasValidAge ? getPetAgeLabel(safeAge) : 'Informe a idade'}
                  </span>
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5">
                    <input
                      id="wizard-pet-age"
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={ageInput}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
                        setAgeInput(digitsOnly);
                        const parsed = Number(digitsOnly);
                        if (digitsOnly.length > 0 && Number.isFinite(parsed) && parsed >= 1) {
                          setAge(Math.floor(parsed));
                        }
                      }}
                      onBlur={() => {
                        if (!hasValidAge) {
                          setAge(1);
                          setAgeInput('1');
                        } else {
                          setAge(safeAge);
                          setAgeInput(String(safeAge));
                        }
                      }}
                      placeholder="Ex: 2, 18, 32..."
                      className="w-32 min-h-[44px] bg-white border border-[#DFD5C5] rounded-xl px-3.5 py-2 text-base font-bold text-[#2B2520] tabular-nums focus:outline-none focus:border-amber-600"
                    />
                    <span className="text-xs font-semibold text-[#5C5044]">anos</span>
                  </div>

                  {!hasValidAge && (
                    <p className="text-[11px] text-rose-700 font-semibold">
                      Digite qualquer idade a partir de 1 ano ou escolha um atalho abaixo.
                    </p>
                  )}

                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {QUICK_AGE_OPTIONS.map((presetAge) => {
                      const active = hasValidAge && safeAge === presetAge;
                      return (
                        <button
                          key={presetAge}
                          type="button"
                          onClick={guard(() => {
                            setAge(presetAge);
                            setAgeInput(String(presetAge));
                          })}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-amber-600 text-white border-amber-700 shadow-xs'
                              : 'bg-white text-[#4A4036] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                          }`}
                        >
                          {getPetAgeLabel(presetAge)}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="mt-1.5 text-[11px] text-[#6C6054]">
                  Digite qualquer idade desejada sem limite máximo. Ela fica salva e aparece na ficha do pet.
                </p>
              </div>
            </div>
          )}

          {/* ETAPA 3 — AI FIRST, VISUAL, 100-OPTION DICE, COLORS, ACCESSORIES & JSON */}
          {step === 3 && (
            <div className="space-y-4">
              {/* AI Visual Generator positioned first at the top of Step 3 */}
              <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="wizard-ai-visual"
                    className="text-xs font-bold text-[#2B2520] flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    <span>Gerar Visual por IA (texto livre)</span>
                  </label>
                  {isAiReadyForVisual && (
                    <span className="text-[11px] font-semibold text-amber-800">2 ⚡</span>
                  )}
                </div>

                {isAiReadyForVisual ? (
                  <>
                    <textarea
                      id="wizard-ai-visual"
                      rows={2}
                      value={aiPrompt}
                      maxLength={220}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      placeholder="Ex: um dragãozinho azul celeste com asas de anjo e óculos..."
                      className="w-full bg-[#FAF7F2] border border-[#DFD5C5] rounded-xl px-3 py-2 text-sm text-[#2B2520] focus:outline-none focus:border-amber-600 resize-none"
                    />
                    <button
                      type="button"
                      disabled={isGenerating || !aiPrompt.trim() || !hasEnoughBattery}
                      onClick={guard(() => void handleGenerateWithAi())}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {isGenerating ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Gerando por IA...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Gerar Visual com IA (2 ⚡)</span>
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <p className="text-xs text-amber-950 leading-relaxed">
                      {aiModeChoice === 'offline'
                        ? 'Você escolheu continuar sem IA na Etapa 1. Para gerar visuais personalizados com texto, volte à Etapa 1 e conecte/ative sua chave da API Gemini.'
                        : 'Nenhuma chave da API Gemini está configurada no momento. Configure uma chave na Etapa 1 para gerar visuais por IA.'}
                    </p>
                    <button
                      type="button"
                      onClick={guard(() => setStep(1))}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#2B2520] hover:bg-[#3E352D] text-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Voltar à Etapa 1</span>
                    </button>
                  </div>
                )}
              </div>

              {visualFeedback && (
                <p
                  role="status"
                  className={`rounded-xl px-3 py-2 text-xs font-semibold border ${
                    visualFeedback.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {visualFeedback.text}
                </p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                {/* Preview + Dice + JSON */}
                <div className="md:col-span-5 flex flex-col items-center text-center bg-[#F3ECE1]/75 border border-[#E5DDD0] rounded-2xl p-4 space-y-3">
                  <canvas
                    ref={previewCanvasRef}
                    className="w-[164px] h-[164px] block"
                    aria-label="Prévia do visual do pet"
                  />

                  <div>
                    <p className="font-display font-bold text-base text-[#2B2520]">
                      {trimmedName || 'Pitoco'}
                    </p>
                    <p className="text-[11px] font-semibold text-amber-800">
                      Visual Personalizado · {ACCESSORY_LABELS[appearance.accessory]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={guard(handleRollDice)}
                    className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer shadow-sm"
                  >
                    <Dices className="w-4 h-4 shrink-0" />
                    <span>Sortear Visual</span>
                  </button>

                  <div className="w-full pt-2 border-t border-[#E5DDD0] grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={guard(handleSavePetJson)}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-white hover:bg-[#EFE8DC] border border-[#DFD5C5] text-[#2B2520] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>Salvar pet (.json)</span>
                    </button>
                    <button
                      type="button"
                      onClick={guard(() => importJsonRef.current?.click())}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-white hover:bg-[#EFE8DC] border border-[#DFD5C5] text-[#2B2520] text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 shrink-0" />
                      <span>Importar (.json)</span>
                    </button>
                    <input
                      ref={importJsonRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const txt = typeof reader.result === 'string' ? reader.result : '';
                          handleImportPetJson(txt);
                        };
                        reader.readAsText(file);
                      }}
                    />
                  </div>
                </div>

                {/* Colors & Accessories */}
                <div className="md:col-span-7 space-y-4">
                  {/* Color Selectors */}
                  <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 space-y-3">
                    <p className="text-xs font-bold text-[#2B2520]">Cores do Pet</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5C5044] mb-1.5">
                          <span>Cor Principal</span>
                          <button
                            type="button"
                            onClick={guard(() =>
                              openColorPicker('primaryColor', 'Cor Principal', appearance.primaryColor)
                            )}
                            aria-label="Personalizar cor principal"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#DFD5C5] bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#2B2520] text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-md border border-[#2B2520]/40 shrink-0"
                              style={{ backgroundColor: appearance.primaryColor }}
                            />
                            <Palette className="w-3 h-3 text-amber-700 shrink-0" />
                            <span>Personalizar</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {PRIMARY_COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={guard(() =>
                                setAppearance((prev) => ({ ...prev, primaryColor: hex }))
                              )}
                              aria-label={`Cor principal ${hex}`}
                              className={`w-6 h-6 rounded-lg border cursor-pointer transition-transform ${
                                appearance.primaryColor.toLowerCase() === hex.toLowerCase()
                                  ? 'border-[#2B2520] ring-2 ring-amber-500 scale-110'
                                  : 'border-[#DFD5C5]'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5C5044] mb-1.5">
                          <span>Cor Secundária</span>
                          <button
                            type="button"
                            onClick={guard(() =>
                              openColorPicker(
                                'secondaryColor',
                                'Cor Secundária',
                                appearance.secondaryColor
                              )
                            )}
                            aria-label="Personalizar cor secundária"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#DFD5C5] bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#2B2520] text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-md border border-[#2B2520]/40 shrink-0"
                              style={{ backgroundColor: appearance.secondaryColor }}
                            />
                            <Palette className="w-3 h-3 text-amber-700 shrink-0" />
                            <span>Personalizar</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {SECONDARY_COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={guard(() =>
                                setAppearance((prev) => ({ ...prev, secondaryColor: hex }))
                              )}
                              aria-label={`Cor secundária ${hex}`}
                              className={`w-6 h-6 rounded-lg border cursor-pointer transition-transform ${
                                appearance.secondaryColor.toLowerCase() === hex.toLowerCase()
                                  ? 'border-[#2B2520] ring-2 ring-amber-500 scale-110'
                                  : 'border-[#DFD5C5]'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5C5044] mb-1.5">
                          <span>Cor dos Olhos</span>
                          <button
                            type="button"
                            onClick={guard(() =>
                              openColorPicker('eyeColor', 'Cor dos Olhos', appearance.eyeColor)
                            )}
                            aria-label="Personalizar cor dos olhos"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#DFD5C5] bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#2B2520] text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-md border border-[#2B2520]/40 shrink-0"
                              style={{ backgroundColor: appearance.eyeColor }}
                            />
                            <Palette className="w-3 h-3 text-amber-700 shrink-0" />
                            <span>Personalizar</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {EYE_COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={guard(() =>
                                setAppearance((prev) => ({ ...prev, eyeColor: hex }))
                              )}
                              aria-label={`Cor dos olhos ${hex}`}
                              className={`w-6 h-6 rounded-lg border cursor-pointer transition-transform ${
                                appearance.eyeColor.toLowerCase() === hex.toLowerCase()
                                  ? 'border-[#2B2520] ring-2 ring-amber-500 scale-110'
                                  : 'border-[#DFD5C5]'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#5C5044] mb-1.5">
                          <span>Cor de Destaque</span>
                          <button
                            type="button"
                            onClick={guard(() =>
                              openColorPicker(
                                'accentColor',
                                'Cor de Destaque',
                                appearance.accentColor ?? '#E07A5F'
                              )
                            )}
                            aria-label="Personalizar cor de destaque"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-[#DFD5C5] bg-[#FAF7F2] hover:bg-[#EFE8DC] text-[#2B2520] text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-md border border-[#2B2520]/40 shrink-0"
                              style={{ backgroundColor: appearance.accentColor ?? '#E07A5F' }}
                            />
                            <Palette className="w-3 h-3 text-amber-700 shrink-0" />
                            <span>Personalizar</span>
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {ACCENT_COLOR_SWATCHES.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={guard(() =>
                                setAppearance((prev) => ({ ...prev, accentColor: hex }))
                              )}
                              aria-label={`Cor de destaque ${hex}`}
                              className={`w-6 h-6 rounded-lg border cursor-pointer transition-transform ${
                                (appearance.accentColor ?? '#E07A5F').toLowerCase() ===
                                hex.toLowerCase()
                                  ? 'border-[#2B2520] ring-2 ring-amber-500 scale-110'
                                  : 'border-[#DFD5C5]'
                              }`}
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Accessories */}
                  <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 space-y-2">
                    <p className="text-xs font-bold text-[#2B2520]">Acessório</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {ACCESSORY_OPTIONS.map((acc) => {
                        const active = appearance.accessory === acc;
                        return (
                          <button
                            key={acc}
                            type="button"
                            onClick={guard(() =>
                              setAppearance((prev) => ({ ...prev, accessory: acc }))
                            )}
                            className={`px-2.5 py-2 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer truncate ${
                              active
                                ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                                : 'bg-[#FAF7F2] text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                            }`}
                          >
                            {ACCESSORY_LABELS[acc]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 4 — EXACTLY 5 TRAITS, COMPUTED PET TYPE & +18 VS LIGHT MODE */}
          {step === 4 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#2B2520]">
                    Escolha exatamente {EXACT_CREATOR_TRAITS} traços de personalidade
                  </h3>
                  <p className="text-xs text-[#6C6054]">
                    O conjunto dos {EXACT_CREATOR_TRAITS} traços define o tipo resultante, desejos diários, humor e falas do seu pet.
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-xl border text-xs font-bold tabular-nums whitespace-nowrap ${
                    selectedTraits.length === EXACT_CREATOR_TRAITS
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-300 text-amber-900'
                  }`}
                >
                  {selectedTraits.length}/{EXACT_CREATOR_TRAITS} selecionados
                </span>
              </div>

              {selectedTraits.length !== EXACT_CREATOR_TRAITS ? (
                <p className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-900">
                  Selecione mais {EXACT_CREATOR_TRAITS - selectedTraits.length}{' '}
                  {EXACT_CREATOR_TRAITS - selectedTraits.length === 1 ? 'traço' : 'traços'} para completar{' '}
                  {EXACT_CREATOR_TRAITS}/{EXACT_CREATOR_TRAITS} e liberar o avanço.
                </p>
              ) : (
                <p className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-900">
                  {EXACT_CREATOR_TRAITS}/{EXACT_CREATOR_TRAITS} traços selecionados! Para trocar algum, desmarque um item ativo antes.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {PET_CREATOR_TRAIT_CATALOG.map((trait) => {
                  const selected = selectedTraits.includes(trait.id);
                  const limitReached = !selected && selectedTraits.length >= EXACT_CREATOR_TRAITS;
                  return (
                    <button
                      key={trait.id}
                      type="button"
                      disabled={limitReached}
                      aria-pressed={selected}
                      onClick={guard(() => toggleTrait(trait.id))}
                      className={`px-3 py-2.5 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520] cursor-pointer'
                          : limitReached
                            ? 'bg-[#F5EFE6]/60 text-[#9B8E80] border-[#E5DDD0] opacity-60 cursor-not-allowed'
                            : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{trait.label}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                      </div>
                      <p
                        className={`text-[10.5px] leading-snug mt-0.5 ${
                          selected
                            ? 'text-[#DFD5C5]'
                            : limitReached
                              ? 'text-[#A69A8C]'
                              : 'text-[#6C6054]'
                        }`}
                      >
                        {trait.shortDesc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Resulting Pet Type */}
              <div className="rounded-2xl bg-[#F3ECE1] border border-[#DFD5C5] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Tipo de Pet Resultante
                  </p>
                  <p className="font-display font-bold text-base text-[#2B2520]">
                    {selectedTraits.length === 0
                      ? 'Aguardando seleção (0/5)'
                      : archetypeProfile.petTypeLabel}
                  </p>
                </div>
                <p className="text-xs text-[#4A4036] sm:max-w-md leading-relaxed">
                  {selectedTraits.length === 0
                    ? 'Escolha 5 traços acima para calcular o tipo resultante pela combinação do conjunto.'
                    : archetypeProfile.effectSummary}
                </p>
              </div>

              {/* Content Mode: +18 vs Light */}
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#2B2520]">
                  <Shield className="w-4 h-4 text-amber-700" />
                  <span>Estilo de Diálogos (Modo +18 vs. Menor / Light)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="radiogroup">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={adultMode}
                    onClick={guard(() => setAdultMode(true))}
                    className={`px-3.5 py-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                      adultMode
                        ? 'bg-rose-600 text-white border-rose-700'
                        : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <p className="text-xs font-bold">Modo +18 (Sem Filtro) (Padrão)</p>
                    <p
                      className={`text-[11px] mt-0.5 leading-snug ${
                        adultMode ? 'text-rose-50' : 'text-[#6C6054]'
                      }`}
                    >
                      Respostas sem filtro e xingamentos pesados se você negligenciar o pet.
                    </p>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={!adultMode}
                    onClick={guard(() => setAdultMode(false))}
                    className={`px-3.5 py-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                      !adultMode
                        ? 'bg-emerald-700 text-white border-emerald-800'
                        : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    <p className="text-xs font-bold">Menor / Light</p>
                    <p
                      className={`text-[11px] mt-0.5 leading-snug ${
                        !adultMode ? 'text-emerald-50' : 'text-[#6C6054]'
                      }`}
                    >
                      Falas divertidas, sinceras e leves, sem palavrões pesados.
                    </p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ETAPA 5 — FINAL PREVIEW & START ADVENTURE */}
          {step === 5 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              <div className="md:col-span-5 flex flex-col items-center text-center bg-[#F3ECE1]/80 border border-[#E5DDD0] rounded-2xl p-4">
                <canvas
                  ref={previewCanvasRef}
                  className="w-[164px] h-[164px] block"
                  aria-label="Prévia final do pet"
                />
                <p className="mt-2 font-display font-bold text-lg text-[#2B2520]">
                  {trimmedName || 'Pitoco'}
                </p>
                <p className="text-xs font-semibold text-amber-800">
                  {archetypeProfile.petTypeLabel} · {ACCESSORY_LABELS[appearance.accessory]}
                </p>
              </div>

              <div className="md:col-span-7 space-y-3.5">
                <div className="rounded-2xl bg-[#F5EFE6] border border-[#DFD5C5] p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                    Sua História Começa Agora
                  </p>
                  <p className="text-sm text-[#2B2520] leading-relaxed font-medium">
                    “Você é <strong>{trimmedName || 'Pitoco'}</strong>, mora na cidade e tem uma
                    vida de cão — entre cuidar da sua casa humilde com <strong>100 Moedas</strong>,
                    trabalhar nos turnos do bairro, fazer novos amigos na praça e escrever no seu
                    diário secreto!”
                  </p>
                </div>

                <div className="rounded-2xl bg-white border border-[#DFD5C5] p-3.5 space-y-2 text-xs text-[#3D352E]">
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    <span>
                      <strong>Você:</strong> {trimmedPlayerName || 'Amigo'} (
                      {PLAYER_GENDER_OPTIONS.find((g) => g.value === playerGender)?.label})
                    </span>
                    <span>·</span>
                    <span>
                      <strong>Sexo do Pet:</strong> {GENDER_OPTIONS.find((g) => g.value === gender)?.label}
                    </span>
                    <span>·</span>
                    <span>
                      <strong>Idade:</strong> {getPetAgeLabel(safeAge)}
                    </span>
                    <span>·</span>
                    <span>
                      <strong>Modo:</strong> {adultMode ? 'Adulto (+18)' : 'Menor / Light'}
                    </span>
                  </div>
                  <div>
                    <strong>IA:</strong>{' '}
                    {aiModeChoice === 'ai' && hasActiveApiKey
                      ? 'Gemini Ativada (conversas, diário e visuais completos)'
                      : 'Modo sem IA (recursos locais — configurável depois nas Configurações)'}
                  </div>
                  <div>
                    <strong>Traços ({selectedTraits.length}):</strong>{' '}
                    {selectedTraitLabels.join(', ')}
                  </div>
                </div>
              </div>
            </div>
          )}
          </div>
        </div>

        {/* Wizard Footer Navigation */}
        <div className="px-5 py-3.5 border-t border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={guard(() => setStep((prev) => Math.max(1, prev - 1) as CreatorStep))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#DFD5C5] bg-white hover:bg-[#EFE8DC] text-[#2B2520] text-xs font-bold transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {step > 1 && step < 5 && (
              <button
                type="button"
                disabled={!canProceedFromStep(step)}
                onClick={guard(() => {
                  if (canProceedFromStep(step)) {
                    setStep((prev) => Math.min(5, prev + 1) as CreatorStep);
                  }
                })}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#2B2520] hover:bg-[#3E352D] disabled:opacity-45 disabled:cursor-not-allowed text-[#FAF7F2] text-xs font-bold transition-colors cursor-pointer"
              >
                <span>Avançar</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {step === 5 && (
              <button
                type="button"
                onClick={guard(handleConfirmAdventure)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-sm"
              >
                <Sparkles className="w-4 h-4" />
                <span>Começar Aventura</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {colorPickerTarget && (
        <PetColorPickerModal
          isOpen
          title={colorPickerTarget.title}
          colorKey={colorPickerTarget.key}
          initialColor={colorPickerTarget.initialColor}
          previewAppearance={appearance}
          onPreviewColor={(hex) => {
            const key = colorPickerTarget.key;
            setAppearance((prev) => ({ ...prev, [key]: hex }));
          }}
          onCancel={() => {
            const { key, initialColor } = colorPickerTarget;
            setAppearance((prev) => ({ ...prev, [key]: initialColor }));
            setColorPickerTarget(null);
          }}
          onApply={(hex) => {
            const key = colorPickerTarget.key;
            setAppearance((prev) => ({ ...prev, [key]: hex }));
            setColorPickerTarget(null);
          }}
        />
      )}
    </div>
  );
};
