import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  Award,
  Briefcase,
  Frame,
  Heart,
  Home,
  LayoutGrid,
  Palette,
  Pencil,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import type {
  AccessoryStyle,
  CareerProgressState,
  HappinessRewardId,
  HouseComfortSummary,
  InitialTemperament,
  InstrumentFamily,
  PetAppearance,
  PetCreatorTraitId,
  PetGender,
  PetMemoryEngineState,
  PetPersonalityCounters,
  PetSkills,
  PetTraits,
  ShortTermMemoryItem,
  TraitKey,
} from '../types/game';
import { MEMORY_CATEGORY_META } from '../services/curiosityMemory';
import { MEMORY_FACT_CATEGORY_META } from '../services/petMemoryEngine';
import {
  CAREER_TRACK_DEFINITIONS,
  getInstrumentMasteryProgress,
  getTrackXpProgressSummary,
  INSTRUMENT_FAMILY_LABELS,
} from '../services/careers';
import { CareerAttendanceMiniCalendar } from './CareerAttendanceMiniCalendar';
import {
  getAcquiredPersonalityTraits,
  getCreatorTraitLabels,
  getEvolutionLabel,
  getGenderLabel,
  getPetAgeLabel,
  getTemperamentLabel,
} from '../services/petPersonality';
import {
  getCareerLevelInfo,
  getHappinessHourlyDecay,
  getPetBoostTrack,
} from '../services/lifeSystems';
import { getSkillProgress, SKILL_META } from '../services/skillsAndCrafting';
import { ACCESSORY_LABELS } from '../world/mapData';
import { PetPortrait } from './PetPortrait';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

type ProfileTabId = 'summary' | 'traits' | 'career' | 'activity';

interface PetProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  petName: string;
  onChangePetName: (newName: string) => void;
  appearance: PetAppearance;
  gender: PetGender;
  age?: number;
  onChangePetAge?: (newAge: number) => void;
  initialTemperament: InitialTemperament;
  petTypeLabel?: string;
  creatorTraits?: PetCreatorTraitId[];
  mood: string;
  affinity: number;
  inspiration: number;
  socialNeed?: number;
  houseComfort?: HouseComfortSummary;
  traits: PetTraits;
  personalityCounters?: PetPersonalityCounters;
  skills: PetSkills;
  careerXp: number;
  workCount: number;
  happinessPoints: number;
  unlockedHappinessRewards: HappinessRewardId[];
  boostProgressionOrder?: HappinessRewardId[];
  onRedeemHappinessReward: (id: HappinessRewardId) => void;
  equippedAccessory: AccessoryStyle;
  unlockedAccessories: AccessoryStyle[];
  onSelectAccessory: (acc: AccessoryStyle) => void;
  galleryTotalCount: number;
  hasUnreadGallery: boolean;
  onOpenGallery: () => void;
  completedBooksCount?: number;
  achievementsUnlockedCount?: number;
  achievementsTotalCount?: number;
  onOpenAchievements?: () => void;
  recentEvents?: string[];
  shortTermMemories?: ShortTermMemoryItem[];
  petMemoryEngine?: PetMemoryEngineState;
  careerProgress?: CareerProgressState;
  isWorking?: boolean;
}

const TRAIT_META: Array<{ key: TraitKey; label: string }> = [
  { key: 'curioso', label: 'Curioso' },
  { key: 'nerd', label: 'Nerd' },
  { key: 'filosofo', label: 'Filósofo' },
  { key: 'artistico', label: 'Artístico' },
  { key: 'carinhoso', label: 'Carinhoso' },
  { key: 'trabalhador', label: 'Trabalhador' },
  { key: 'preguicoso', label: 'Preguiçoso' },
  { key: 'competitivo', label: 'Competitivo' },
];

const PROFILE_QUICK_AGE_OPTIONS = [1, 2, 5, 10, 18, 30];

const PROFILE_TABS: Array<{
  id: ProfileTabId;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'summary', label: 'Resumo', Icon: LayoutGrid },
  { id: 'traits', label: 'Traços e Habilidades', Icon: Sparkles },
  { id: 'career', label: 'Carreira', Icon: Briefcase },
  { id: 'activity', label: 'Atividade', Icon: Activity },
];

function getAffinityLabel(affinity: number): string {
  if (affinity >= 80) return 'Melhor Amigo';
  if (affinity >= 60) return 'Confiança Alta';
  if (affinity >= 40) return 'Amigável';
  return 'Emburrado';
}

function getSocialNeedMeta(socialNeed: number): {
  label: string;
  barColor: string;
  badgeClass: string;
  hint: string;
} {
  if (socialNeed >= 70) {
    return {
      label: 'Satisfeito',
      barColor: 'bg-violet-500',
      badgeClass: 'bg-violet-50 text-violet-900 border-violet-200',
      hint: 'Bem acompanhado! Conversar, ligar, passear ou falar com moradores mantém o convívio em alta.',
    };
  }
  if (socialNeed >= 40) {
    return {
      label: 'Equilibrado',
      barColor: 'bg-indigo-500',
      badgeClass: 'bg-indigo-50 text-indigo-900 border-indigo-200',
      hint: 'Um bate-papo no chat, ligação ou ida ao parque ajuda a evitar que a carência bata.',
    };
  }
  if (socialNeed >= 20) {
    return {
      label: 'Carente de papo',
      barColor: 'bg-amber-500',
      badgeClass: 'bg-amber-50 text-amber-900 border-amber-300',
      hint: 'Sentindo falta de convívio! A Diversão cai aos poucos até conversar, sair ou visitar o parque.',
    };
  }
  return {
    label: 'Solitário',
    barColor: 'bg-rose-500',
    badgeClass: 'bg-rose-50 text-rose-900 border-rose-300',
    hint: 'Muito tempo sem interação social! Converse com seu pet ou leve-o ao parque para conhecer pessoas.',
  };
}

export const PetProfileModal: React.FC<PetProfileModalProps> = ({
  isOpen,
  onClose,
  petName,
  onChangePetName,
  appearance,
  gender,
  age,
  onChangePetAge,
  initialTemperament,
  petTypeLabel,
  creatorTraits = [],
  mood,
  affinity,
  inspiration,
  socialNeed = 78,
  houseComfort,
  traits,
  personalityCounters,
  skills,
  careerXp,
  workCount,
  happinessPoints,
  unlockedHappinessRewards,
  boostProgressionOrder,
  onRedeemHappinessReward,
  equippedAccessory,
  unlockedAccessories,
  onSelectAccessory,
  galleryTotalCount,
  hasUnreadGallery,
  onOpenGallery,
  completedBooksCount = 0,
  achievementsUnlockedCount = 0,
  achievementsTotalCount = 0,
  onOpenAchievements,
  recentEvents = [],
  shortTermMemories = [],
  petMemoryEngine,
  careerProgress,
  isWorking = false,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(petName);
  const [editingAge, setEditingAge] = useState(false);
  const [draftAgeInput, setDraftAgeInput] = useState(() =>
    String(typeof age === 'number' && Number.isFinite(age) ? Math.max(1, Math.round(age)) : 2)
  );
  const [activeTab, setActiveTab] = useState<ProfileTabId>('summary');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const contentRef = useRef<HTMLDivElement | null>(null);
  const activityFeedRef = useRef<HTMLDivElement | null>(null);
  const { guard } = useMenuOpenGuard(isOpen);

  useEffect(() => {
    setDraftName(petName);
    setEditingName(false);
  }, [petName, isOpen]);

  useEffect(() => {
    const safeAge = typeof age === 'number' && Number.isFinite(age) ? Math.max(1, Math.round(age)) : 2;
    setDraftAgeInput(String(safeAge));
    setEditingAge(false);
  }, [age, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('summary');
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 10000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  const resetScrollToTop = useCallback(() => {
    if (contentRef.current) {
      contentRef.current.scrollTop = 0;
      contentRef.current.scrollTo?.({ top: 0, behavior: 'auto' });
    }
    if (activityFeedRef.current) {
      activityFeedRef.current.scrollTop = 0;
      activityFeedRef.current.scrollTo?.({ top: 0, behavior: 'auto' });
    }
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    resetScrollToTop();
    const rafId = window.requestAnimationFrame(() => {
      resetScrollToTop();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, activeTab, resetScrollToTop]);

  if (!isOpen) return null;

  const affinityRounded = Math.round(affinity);
  const inspirationRounded = Math.round(Math.max(0, Math.min(100, inspiration)));
  const socialNeedRounded = Math.round(Math.max(0, Math.min(100, socialNeed)));
  const socialMeta = getSocialNeedMeta(socialNeedRounded);
  const career = getCareerLevelInfo(careerXp);
  const acquiredTraits = getAcquiredPersonalityTraits({
    traits,
    skills,
    personalityCounters,
    workCount,
    gender,
  });
  const unlockedAcquiredTraits = acquiredTraits.filter((t) => t.acquired);
  const developingTraits = acquiredTraits.filter((t) => !t.acquired);

  const commitName = () => {
    const cleaned = draftName.trim().slice(0, 24);
    if (cleaned.length > 0) {
      onChangePetName(cleaned);
    } else {
      setDraftName(petName);
    }
    setEditingName(false);
  };

  const parsedDraftAge = Number(draftAgeInput.trim());
  const isDraftAgeValid =
    draftAgeInput.trim().length > 0 && Number.isFinite(parsedDraftAge) && Math.floor(parsedDraftAge) >= 1;

  const commitAge = (overrideAge?: number) => {
    if (!onChangePetAge) {
      setEditingAge(false);
      return;
    }
    if (typeof overrideAge === 'number' && Number.isFinite(overrideAge) && overrideAge >= 1) {
      const clean = Math.round(overrideAge);
      onChangePetAge(clean);
      setDraftAgeInput(String(clean));
      setEditingAge(false);
      return;
    }
    if (isDraftAgeValid) {
      const clean = Math.floor(parsedDraftAge);
      onChangePetAge(clean);
      setDraftAgeInput(String(clean));
    } else {
      const fallbackAge =
        typeof age === 'number' && Number.isFinite(age) ? Math.max(1, Math.round(age)) : 2;
      setDraftAgeInput(String(fallbackAge));
    }
    setEditingAge(false);
  };

  const totalActivityCount =
    recentEvents.length + shortTermMemories.length + (petMemoryEngine?.facts.length ?? 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Perfil de ${petName}`}
      onClick={guard(onClose)}
    >
      <div
        className="w-full max-w-2xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header: Avatar, Name, Gender, Age, Current Mood, Quick Access to Achievements & Gallery */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] space-y-3 shrink-0">
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#EBF3E4] border border-[#DFD5C5] flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                <PetPortrait
                  appearance={appearance}
                  size={58}
                  scale={0.94}
                  isGrumpy={affinityRounded < 26}
                  isHappyEyes={affinityRounded >= 75}
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                {editingName ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitName();
                    }}
                  >
                    <input
                      type="text"
                      value={draftName}
                      maxLength={24}
                      autoFocus
                      onChange={(e) => setDraftName(e.target.value)}
                      onBlur={commitName}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          setDraftName(petName);
                          setEditingName(false);
                        }
                      }}
                      className="font-display font-bold text-base sm:text-lg text-[#2B2520] bg-white border border-amber-500 rounded-lg px-2 py-0.5 w-full max-w-[200px] focus:outline-none"
                    />
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h2 className="font-display font-bold text-base sm:text-lg text-[#2B2520] truncate">
                      {petName}
                    </h2>
                    <button
                      type="button"
                      onClick={guard(() => setEditingName(true))}
                      title="Renomear pet"
                      aria-label="Renomear pet"
                      className="p-1.5 rounded-lg text-[#7A6E61] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <div className="text-xs text-[#6C6054] flex items-center gap-x-1.5 gap-y-1 flex-wrap">
                  <span>{getGenderLabel(gender)}</span>
                  <span aria-hidden="true">·</span>
                  {onChangePetAge ? (
                    <button
                      type="button"
                      onClick={guard(() => setEditingAge((prev) => !prev))}
                      title="Editar idade do pet"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-white/85 hover:bg-white border border-[#DFD5C5] text-[#2B2520] font-semibold cursor-pointer transition-colors"
                    >
                      <span>{getPetAgeLabel(age)}</span>
                      <Pencil className="w-3 h-3 text-[#7A6E61]" />
                    </button>
                  ) : (
                    <span>{getPetAgeLabel(age)}</span>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#4A4036]">
                    {petTypeLabel || getTemperamentLabel(initialTemperament)}
                  </span>
                </div>

                <div className="text-[11.5px] text-[#5C5044] font-medium">
                  Humor atual: <strong className="text-[#2B2520]">{mood}</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={guard(onClose)}
              aria-label="Fechar perfil"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 transition-colors cursor-pointer shrink-0 -mr-1 -mt-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenAchievements && (
              <button
                type="button"
                onClick={guard(() => {
                  onClose();
                  onOpenAchievements();
                })}
                className="inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100"
              >
                <Award className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span className="tabular-nums">
                  Conquistas ({achievementsUnlockedCount}/{achievementsTotalCount})
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={guard(() => {
                onClose();
                onOpenGallery();
              })}
              className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[38px] rounded-xl text-xs font-semibold transition-colors cursor-pointer border whitespace-nowrap ${
                hasUnreadGallery
                  ? 'bg-amber-600 text-white border-amber-700 hover:bg-amber-700'
                  : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
              }`}
            >
              <Frame className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">Galeria ({galleryTotalCount})</span>
            </button>
          </div>
        </div>

        {/* Inline Free Age Editor */}
        {editingAge && onChangePetAge && (
          <div className="px-4 sm:px-5 py-3.5 border-b border-[#E5DDD0] bg-[#FAF7F2] space-y-2.5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="profile-pet-age-input" className="text-xs font-bold text-[#2B2520]">
                Editar Idade de {petName} (livre, sem limite máximo)
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="profile-pet-age-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={draftAgeInput}
                  onChange={(e) =>
                    setDraftAgeInput(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitAge();
                    } else if (e.key === 'Escape') {
                      setEditingAge(false);
                    }
                  }}
                  className="w-28 min-h-[40px] bg-white border border-[#DFD5C5] rounded-xl px-3 py-1.5 text-sm font-bold text-[#2B2520] tabular-nums focus:outline-none focus:border-amber-600"
                />
                <button
                  type="button"
                  disabled={!isDraftAgeValid}
                  onClick={guard(() => commitAge())}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#2B2520] hover:bg-[#3E352D] disabled:opacity-45 text-[#FAF7F2] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Salvar
                </button>
                <button
                  type="button"
                  onClick={guard(() => setEditingAge(false))}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-white hover:bg-[#EFE8DC] border border-[#DFD5C5] text-[#5C5044] text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Cancelar
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {PROFILE_QUICK_AGE_OPTIONS.map((presetAge) => {
                const active = isDraftAgeValid && Math.floor(parsedDraftAge) === presetAge;
                return (
                  <button
                    key={presetAge}
                    type="button"
                    onClick={guard(() => commitAge(presetAge))}
                    className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-bold tabular-nums transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-600 text-white border-amber-700'
                        : 'bg-white text-[#4A4036] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                    }`}
                  >
                    {getPetAgeLabel(presetAge)}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4 Profile Section Tabs */}
        <div
          role="tablist"
          aria-label="Seções do perfil do pet"
          className="px-4 sm:px-5 py-2.5 border-b border-[#E5DDD0] bg-[#FAF7F2] grid grid-cols-2 sm:grid-cols-4 gap-1.5 shrink-0"
        >
          {PROFILE_TABS.map((tab) => {
            const selected = activeTab === tab.id;
            const TabIcon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={guard(() => setActiveTab(tab.id))}
                className={`px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 border truncate ${
                  selected
                    ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520] shadow-xs'
                    : 'bg-[#EFE8DC] text-[#5C5044] border-[#E5DDD0] hover:bg-[#E5DDD0]'
                }`}
              >
                <TabIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Profile Content */}
        <div
          ref={contentRef}
          className="flex-1 min-h-0 overflow-y-auto [overflow-anchor:none] p-4 sm:p-5"
        >
          <div key={activeTab} className="space-y-5 [overflow-anchor:none]">
            {/* TAB 1: RESUMO */}
            {activeTab === 'summary' && (
              <>
                {/* Social Need (Convívio) */}
                <div className="rounded-2xl bg-white border border-[#E5DDD0] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2B2520]">
                      <Users className="w-4 h-4 text-violet-600 shrink-0" />
                      <span>Necessidade Social (Convívio)</span>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-bold ${socialMeta.badgeClass}`}
                      >
                        {socialMeta.label}
                      </span>
                      <span className="tabular-nums text-xs font-bold text-[#2B2520]">
                        {socialNeedRounded}/100
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${socialMeta.barColor}`}
                      style={{ width: `${Math.max(4, Math.min(100, socialNeedRounded))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#6C6054] leading-snug">{socialMeta.hint}</p>
                </div>

                {/* State & Environment Bars */}
                <div className="rounded-2xl bg-white border border-[#E5DDD0] p-3.5 space-y-3.5">
                  <h3 className="text-xs font-bold text-[#2B2520]">Estado &amp; Ambiente</h3>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold gap-3">
                      <span className="inline-flex items-center gap-1.5 text-[#2B2520] min-w-0">
                        <Heart className="w-4 h-4 text-rose-600 shrink-0" />
                        <span className="truncate">
                          {getEvolutionLabel(affinityRounded, initialTemperament, gender)} ·{' '}
                          {getAffinityLabel(affinityRounded)}
                        </span>
                      </span>
                      <span className="tabular-nums font-bold text-[#2B2520] shrink-0">
                        {affinityRounded}/100
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-rose-500 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(4, Math.min(100, affinityRounded))}%` }}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold gap-3">
                      <span className="inline-flex items-center gap-1.5 text-[#2B2520] min-w-0">
                        <Palette className="w-4 h-4 text-amber-600 shrink-0" />
                        <span className="truncate">Inspiração Criativa</span>
                      </span>
                      <span className="tabular-nums font-bold text-[#2B2520] shrink-0">
                        {inspirationRounded}/100
                      </span>
                    </div>
                    <div className="h-2 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(4, Math.min(100, inspirationRounded))}%` }}
                      />
                    </div>
                  </div>

                  {houseComfort && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold gap-3">
                        <span className="inline-flex items-center gap-1.5 text-[#2B2520] min-w-0">
                          <Home className="w-4 h-4 text-emerald-700 shrink-0" />
                          <span className="truncate">
                            Aconchego da Casa · {houseComfort.label}
                          </span>
                        </span>
                        <span className="tabular-nums font-bold text-[#2B2520] shrink-0">
                          {houseComfort.score}/100
                          {houseComfort.drainReductionPct > 0
                            ? ` (-${houseComfort.drainReductionPct}% queda)`
                            : ''}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(4, Math.min(100, houseComfort.score))}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Accessories Wardrobe */}
                <div className="rounded-2xl bg-white border border-[#E5DDD0] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#2B2520]">Guarda-roupa de Acessórios</h3>
                    <span className="text-[11px] text-[#6C6054] font-semibold">
                      Em uso:{' '}
                      <strong className="text-[#2B2520]">
                        {equippedAccessory === 'none'
                          ? 'Nenhum'
                          : ACCESSORY_LABELS[equippedAccessory]}
                      </strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      ['none', ...unlockedAccessories.filter((a) => a !== 'none')] as AccessoryStyle[]
                    ).map((acc) => {
                      const active = equippedAccessory === acc;
                      return (
                        <button
                          key={acc}
                          type="button"
                          onClick={guard(() => onSelectAccessory(acc))}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer border ${
                            active
                              ? 'bg-[#2B2520] text-[#FAF7F2] border-[#2B2520]'
                              : 'bg-[#FAF7F2] text-[#5C5044] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                          }`}
                        >
                          {acc === 'none' ? 'Nenhum' : ACCESSORY_LABELS[acc]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Boosts de Felicidade Duradoura */}
                <div className="pt-2 border-t border-[#E5DDD0] space-y-3">
                  {(() => {
                    const boostTrack = getPetBoostTrack(
                      {
                        boostProgressionOrder,
                        initialTemperament,
                        creatorTraits,
                        traits,
                        appearance,
                      },
                      happinessPoints,
                      unlockedHappinessRewards
                    );
                    const activeCount = boostTrack.filter((s) => s.isActive).length;
                    const hourlyDecay = getHappinessHourlyDecay(happinessPoints);
                    const revealedSlots = boostTrack.filter((s) => s.isRevealed);
                    const hiddenRandomCount = Math.max(
                      0,
                      boostTrack.length - revealedSlots.length
                    );

                    return (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-bold text-[#2B2520]">
                            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400 shrink-0" />
                            <span>
                              Boosts de Felicidade Duradoura (-
                              {hourlyDecay.toFixed(1).replace('.', ',')} pts/h)
                            </span>
                          </span>
                          <span className="tabular-nums font-bold text-amber-800 shrink-0">
                            {activeCount}/{boostTrack.length} ativos ·{' '}
                            {Math.floor(happinessPoints)} pts
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {revealedSlots.map((slot) => {
                            const r = slot.reward;
                            return (
                              <button
                                key={r.id}
                                type="button"
                                onClick={guard(() => onRedeemHappinessReward(r.id))}
                                title={r.description}
                                className={`px-3 py-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                                  slot.isActive
                                    ? 'bg-emerald-50 text-emerald-950 border-emerald-300 hover:bg-emerald-100/80'
                                    : slot.isNext
                                      ? 'bg-amber-50/75 text-[#2B2520] border-amber-300 hover:bg-amber-50'
                                      : 'bg-white text-[#6C6054] border-[#DFD5C5] opacity-85 hover:opacity-100'
                                }`}
                              >
                                <div className="text-xs font-bold flex items-start justify-between gap-2">
                                  <span className="min-w-0 leading-snug">
                                    <span className="text-[#8A7C6E] mr-1 tabular-nums">
                                      #{slot.milestoneIndex}
                                    </span>
                                    {r.emoji} {r.name}
                                  </span>
                                  <span
                                    className={`tabular-nums text-[10.5px] shrink-0 font-bold ${
                                      slot.isActive
                                        ? 'text-emerald-800'
                                        : slot.isNext
                                          ? 'text-amber-800'
                                          : 'text-[#6C6054]'
                                    }`}
                                  >
                                    {slot.isActive
                                      ? 'Ativo ✓'
                                      : `≥ ${slot.cost.toLocaleString('pt-BR')} pts`}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                  {slot.isPetAffinityMatch && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-bold">
                                      Afinidade do Pet
                                    </span>
                                  )}
                                  {slot.isNext && !slot.isActive && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-white border border-amber-300 text-amber-800 text-[10px] font-bold">
                                      Próximo marco
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10.5px] mt-1 leading-snug text-[#5C5044]">
                                  {r.description}
                                </p>
                              </button>
                            );
                          })}
                        </div>

                        {hiddenRandomCount > 0 && (
                          <p className="text-[11px] text-[#6C6054] bg-[#F5EFE6]/80 border border-dashed border-[#DFD5C5] rounded-xl px-3 py-2">
                            +{hiddenRandomCount} boosts aleatórios com metas crescentes serão
                            revelados conforme você acumula Felicidade Duradoura!
                          </p>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </>
            )}

            {/* TAB 2: TRAÇOS E HABILIDADES */}
            {activeTab === 'traits' && (
              <>
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold text-[#2B2520]">Personalidade &amp; Traços</h3>
                    {unlockedAcquiredTraits.length > 0 && (
                      <span className="text-[11px] font-semibold text-amber-800">
                        {unlockedAcquiredTraits.length} traço(s) adquirido(s)
                      </span>
                    )}
                  </div>

                  {creatorTraits.length > 0 && (
                    <div className="rounded-xl bg-[#F5EFE6]/90 border border-[#DFD5C5] px-3 py-2 text-xs text-[#3D352E] space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[#2B2520]">
                          {petTypeLabel || getTemperamentLabel(initialTemperament)}
                        </span>
                        <span className="text-[11px] font-semibold text-amber-800 tabular-nums">
                          {creatorTraits.length} traços de origem
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5C5044] leading-relaxed">
                        {getCreatorTraitLabels(creatorTraits).join(' · ')}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold text-[#6C6054]">
                      Traços adquiridos pelas suas ações (influenciam o tom das falas)
                    </div>

                    {unlockedAcquiredTraits.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {unlockedAcquiredTraits.map((trait) => (
                          <div
                            key={trait.id}
                            className={`rounded-xl px-3 py-2 border text-xs ${
                              trait.dominant
                                ? 'bg-amber-50 border-amber-300 text-[#2B2520]'
                                : 'bg-white border-[#E5DDD0] text-[#2B2520]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-bold">
                                {trait.emoji} {trait.label}
                              </span>
                              {trait.dominant && (
                                <span className="px-1.5 py-0.5 rounded-md bg-amber-600 text-white text-[10px] font-bold">
                                  Dominante
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#5C5044] mt-0.5 leading-snug">
                              {trait.description}
                            </p>
                            <p className="text-[10px] text-[#7A6E61] mt-1">
                              Como desenvolver: {trait.hint}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-white border border-dashed border-[#DFD5C5] rounded-xl px-3 py-2 text-[11px] text-[#6C6054]">
                        Nenhum traço marcante consolidado ainda. Jogue minigames, veja TV, arrume a
                        casa ou contemple o jardim para moldar a personalidade de {petName}.
                      </div>
                    )}

                    {developingTraits.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {developingTraits.slice(0, 4).map((trait) => (
                          <span
                            key={trait.id}
                            title={trait.description}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F5EFE6] border border-[#E5DDD0] text-[10.5px] text-[#6C6054]"
                          >
                            <span>{trait.emoji}</span>
                            <span>{trait.label}</span>
                            <span className="text-[#9A8E80]">(em formação)</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <h4 className="text-[11px] font-bold text-[#5C5044]">
                      Atributos Numéricos de Personalidade
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      {TRAIT_META.map((t) => (
                        <div
                          key={t.key}
                          className="bg-white border border-[#E5DDD0] rounded-xl px-2.5 py-1.5 flex items-center justify-between"
                        >
                          <span className="text-[#5C5044]">{t.label}</span>
                          <strong className="tabular-nums text-[#2B2520]">
                            {Math.round(traits[t.key])}
                          </strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pet Skills Lv 1..10 */}
                <div className="pt-3 border-t border-[#E5DDD0] space-y-2.5">
                  <h3 className="text-xs font-bold text-[#2B2520]">
                    Habilidades do Pet (Nível 1–10)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {SKILL_META.map((meta) => {
                      const info = getSkillProgress(skills[meta.key]);
                      return (
                        <div
                          key={meta.key}
                          className="bg-white border border-[#E5DDD0] rounded-xl px-3 py-2 space-y-1"
                          title={meta.description}
                        >
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#2B2520] truncate">
                              {meta.emoji} {meta.label} ·{' '}
                              <span className="text-[#6C6054] font-normal">
                                Nv.{info.level} ({info.title})
                              </span>
                            </span>
                            <span className="tabular-nums text-[#5C5044] font-semibold shrink-0 ml-1">
                              {info.isMax
                                ? 'Mestre'
                                : `${info.currentLevelXp}/${info.requiredForNext}`}
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-[#E5DDD0] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${meta.barColor}`}
                              style={{ width: `${info.progressPct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* TAB 3: CARREIRA */}
            {activeTab === 'career' && (
              <div className="space-y-3.5">
                <div className="rounded-2xl bg-white border border-[#E5DDD0] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#2B2520]">
                    <Briefcase className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      Carreira Geral: Nível {career.level} · {career.title}
                    </span>
                  </span>
                  <span className="tabular-nums text-[#6C6054]">
                    {careerXp}
                    {career.nextXp ? `/${career.nextXp} XP` : ' XP (Máx)'} · 📚{' '}
                    {completedBooksCount}/10 livros
                  </span>
                </div>

                {careerProgress ? (
                  <>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h3 className="text-xs font-bold text-[#2B2520]">
                        Emprego Atual &amp; Calendário (7 Dias / Ofensiva)
                      </h3>
                      <span className="text-[11px] text-[#6C6054] tabular-nums">
                        {workCount} turno(s) · 🔬 {careerProgress.scienceResearchCount} pesq. · 💻{' '}
                        {careerProgress.techProjectCount} tech
                      </span>
                    </div>

                    {careerProgress.activeEmployment ? (
                      <CareerAttendanceMiniCalendar
                        contract={careerProgress.activeEmployment}
                        trackState={careerProgress.tracks[careerProgress.activeEmployment.trackId]}
                        isCurrentlyWorkingOnTrack={isWorking}
                        nowMs={nowMs}
                        showCareerHeader
                      />
                    ) : (
                      <div className="rounded-xl bg-white border border-[#E5DDD0] px-3 py-2.5 text-[11px] text-[#6C6054]">
                        📋 Sem emprego fixo ativo no momento. Visite um estabelecimento com vaga
                        aberta na cidade para assinar contrato e acompanhar o calendário de 7 dias e
                        a ofensiva!
                      </div>
                    )}

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-[#2B2520]">
                        Progresso das Carreiras
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {Object.values(CAREER_TRACK_DEFINITIONS).map((def) => {
                          const st = careerProgress.tracks[def.id];
                          const prog = getTrackXpProgressSummary(def.id, st);
                          const isActive = careerProgress.activeEmployment?.trackId === def.id;
                          return (
                            <div
                              key={def.id}
                              className={`rounded-xl px-3 py-2 space-y-1 text-[11px] border ${
                                isActive
                                  ? 'bg-sky-50/75 border-sky-300'
                                  : 'bg-white border-[#E5DDD0]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#2B2520] truncate">
                                  {def.emoji} {def.trackLabel}
                                </span>
                                <span className="font-bold text-amber-800 tabular-nums shrink-0">
                                  Nv.{prog.level} · {Math.round(prog.payMultiplier * 100)}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-[#EFE8DC] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-amber-600 rounded-full"
                                  style={{ width: `${Math.max(4, prog.pct)}%` }}
                                />
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-[#6C6054] tabular-nums">
                                <span className="truncate">
                                  {def.levelTitles[prog.level - 1]}
                                </span>
                                <span className="shrink-0 ml-1">
                                  {prog.nextXp !== null
                                    ? `${prog.xp}/${prog.nextXp} XP`
                                    : `${prog.xp} XP`}{' '}
                                  · {st.shiftsCompleted}t
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-[#2B2520]">Domínio Musical</h4>
                      <div className="grid grid-cols-3 gap-2">
                        {(['guitar', 'keyboard', 'drums'] as InstrumentFamily[]).map((fam) => {
                          const prog = getInstrumentMasteryProgress(
                            careerProgress.instrumentMasteryXp[fam] ?? 0
                          );
                          const famMeta = INSTRUMENT_FAMILY_LABELS[fam];
                          return (
                            <div
                              key={fam}
                              className="bg-white border border-[#E5DDD0] rounded-xl px-2.5 py-2 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between font-bold text-[#2B2520]">
                                <span>
                                  {famMeta.emoji} {famMeta.name.split(' ')[0]}
                                </span>
                                <span className="tabular-nums text-orange-700">Nv.{prog.level}</span>
                              </div>
                              <div className="h-1.5 bg-[#EFE8DC] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-orange-500 rounded-full"
                                  style={{ width: `${prog.pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="rounded-xl bg-white border border-dashed border-[#DFD5C5] px-3 py-3 text-xs text-[#6C6054]">
                    {workCount} turno(s) concluído(s) até agora. Visite a cidade para acompanhar
                    contratos, calendário de presença e trilhas de carreira.
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: ATIVIDADE */}
            {activeTab === 'activity' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-xs font-bold text-[#2B2520] flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>Histórico de Eventos &amp; Pensamentos Recentes</span>
                  </h3>
                  <span className="text-[11px] text-[#6C6054] tabular-nums">
                    {totalActivityCount} registro(s)
                  </span>
                </div>

                {/* Own scrollable container for activity history & thoughts */}
                <div
                  ref={activityFeedRef}
                  className="max-h-[48dvh] overflow-y-auto [overflow-anchor:none] pr-1 space-y-4"
                >
                  {/* Recent Events */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        Eventos Recentes
                      </h4>
                      <span className="text-[10.5px] text-[#7A6E61] tabular-nums">
                        {recentEvents.length} evento(s)
                      </span>
                    </div>
                    {recentEvents.length === 0 ? (
                      <div className="bg-white border border-dashed border-[#DFD5C5] rounded-xl px-3 py-2.5 text-[11px] text-[#6C6054]">
                        Os eventos recentes de {petName} (conversas, passeios, trabalhos e rotina)
                        aparecerão aqui.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {recentEvents.map((ev, idx) => (
                          <div
                            key={`${idx}-${ev.slice(0, 20)}`}
                            className="bg-white border border-[#E5DDD0] rounded-xl px-3 py-2 text-xs text-[#3D352E] flex items-start gap-2"
                          >
                            <span className="text-amber-700 font-bold tabular-nums shrink-0">
                              #{idx + 1}
                            </span>
                            <span className="leading-snug">{ev}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Short-term Chained Thoughts & Memories */}
                  <div className="pt-3 border-t border-[#E5DDD0] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        Pensamentos &amp; Curiosidades (Um Puxa o Outro)
                      </h4>
                      <span className="text-[10.5px] text-[#7A6E61] tabular-nums">
                        {shortTermMemories.length} recente(s)
                      </span>
                    </div>
                    {shortTermMemories.length === 0 ? (
                      <div className="bg-white border border-dashed border-[#DFD5C5] rounded-xl px-3 py-2.5 text-[11px] text-[#6C6054]">
                        Conforme {petName} observa plantas, comida, contas e a rotina da casa, seus
                        pensamentos vão se conectando aqui.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {shortTermMemories.map((mem) => {
                          const meta = MEMORY_CATEGORY_META[mem.category];
                          return (
                            <div
                              key={mem.id}
                              className="bg-white border border-[#E5DDD0] rounded-xl px-3 py-2 text-xs space-y-0.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[#2B2520]">
                                  {meta.emoji} {meta.label}
                                </span>
                                <span className="text-[10.5px] text-[#7A6E61] tabular-nums">
                                  {new Intl.DateTimeFormat('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  }).format(new Date(mem.createdAt))}
                                </span>
                              </div>
                              <p className="text-[11.5px] text-[#4A4036] leading-snug">
                                {mem.observation}
                              </p>
                              <p className="text-[11px] text-amber-800 leading-snug">
                                ↳ Puxou interesse por: {mem.nextPullTopic}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Structured Persistent Memory */}
                  {petMemoryEngine && (
                    <div className="pt-3 border-t border-[#E5DDD0] space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <h4 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                          Memória Estruturada (petMemory)
                        </h4>
                        <span className="text-[10.5px] text-[#6C6054] tabular-nums">
                          {petMemoryEngine.facts.length} fatos ·{' '}
                          {petMemoryEngine.styleCache.length} estilos ·{' '}
                          {Object.values(petMemoryEngine.speechBank).reduce(
                            (sum, list) => sum + list.length,
                            0
                          )}{' '}
                          falas
                        </span>
                      </div>
                      {petMemoryEngine.facts.length === 0 ? (
                        <div className="bg-white border border-dashed border-[#DFD5C5] rounded-xl px-3 py-2.5 text-[11px] text-[#6C6054]">
                          Preferências, conquistas, broncas e passeios de {petName} serão
                          memorizados aqui automaticamente.
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {petMemoryEngine.facts.slice(0, 12).map((fact) => {
                            const meta = MEMORY_FACT_CATEGORY_META[fact.category];
                            return (
                              <div
                                key={fact.id}
                                className="bg-white border border-[#E5DDD0] rounded-xl px-3 py-2 text-xs flex items-start justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <span className="font-bold text-[#2B2520]">
                                    {meta.emoji} {meta.label}:{' '}
                                  </span>
                                  <span className="text-[#4A4036]">{fact.text}</span>
                                </div>
                                <span className="text-[10px] text-[#7A6E61] tabular-nums shrink-0">
                                  {new Date(fact.createdAt).toLocaleTimeString('pt-BR', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
