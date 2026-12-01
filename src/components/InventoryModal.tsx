import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Backpack,
  BookOpen,
  ChefHat,
  Hammer,
  MapPin,
  Music,
  Package,
  PaintBucket,
  Sofa,
  Sparkles,
  Sprout,
  Utensils,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AccessoryStyle,
  BookProgressEntry,
  FloorVoucherItem,
  FridgeInventory,
  FurnitureType,
  HouseFloorMap,
  HouseRoomId,
  HouseTier,
  InventoryCategoryKey,
  PantryInventory,
  SeedType,
} from '../types/game';
import {
  ACCESSORY_LABELS,
  FLOOR_STYLE_CATALOG,
  FURNITURE_CATALOG,
  HOUSE_TIERS,
  ROOM_LABELS_BY_TIER,
  SEED_CATALOG,
} from '../world/mapData';
import { FOOD_ITEMS, getTotalFridgeItems } from '../services/lifeSystems';
import { INGREDIENT_ITEMS } from '../services/skillsAndCrafting';
import {
  BOOK_CATALOG,
  getInventoryCategoryCounts,
  isConstructionType,
  isInstrumentType,
  type OwnedFurnitureInventory,
} from '../services/booksAndAchievements';
import { useMenuOpenGuard } from '../hooks/useMenuOpenGuard';

interface InventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  petName: string;
  houseTier: HouseTier;
  roomFloors: HouseFloorMap;
  ownedFurniture: OwnedFurnitureInventory;
  floorVouchers: FloorVoucherItem[];
  fridgeInventory: FridgeInventory;
  hasFridgeInHouse: boolean;
  hasStoveInHouse: boolean;
  hasBookshelfInHouse: boolean;
  pantry: PantryInventory;
  seeds: Record<SeedType, number>;
  bookProgress: Record<string, BookProgressEntry>;
  hasToolkit: boolean;
  hasGardeningKit: boolean;
  hasFishingKit: boolean;
  unlockedAccessories: AccessoryStyle[];
  equippedAccessory: AccessoryStyle;
  onPlaceFurniture: (type: FurnitureType) => void;
  onApplyFloorVoucher: (voucherId: string, roomId: HouseRoomId) => void;
  onOpenFridgeFromInventory: () => void;
  onOpenStoveFromInventory: () => void;
  onSelectSeed: (seed: SeedType) => void;
  onOpenBookshelfFromInventory: () => void;
  onEquipAccessory: (acc: AccessoryStyle) => void;
  onGoToCityGate?: () => void;
  initialCategory?: InventoryCategoryKey | null;
  reformasMode?: boolean;
}

const CATEGORY_META: Array<{
  key: InventoryCategoryKey;
  title: string;
  subtitle: string;
  accentBg: string;
  accentText: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  {
    key: 'moveis',
    title: 'Móveis',
    subtitle: 'Camas, sofás, geladeiras, TVs, PCs, mesas e decoração',
    accentBg: 'bg-amber-100',
    accentText: 'text-amber-800',
    Icon: Sofa,
  },
  {
    key: 'construcao',
    title: 'Construção / Reformas',
    subtitle: 'Pisos comprados, fogões, pia, banheiro e itens de quintal',
    accentBg: 'bg-orange-100',
    accentText: 'text-orange-800',
    Icon: Hammer,
  },
  {
    key: 'alimentos',
    title: 'Alimentos',
    subtitle: 'Refeições prontas, peixes crus e ingredientes da despensa',
    accentBg: 'bg-emerald-100',
    accentText: 'text-emerald-800',
    Icon: Utensils,
  },
  {
    key: 'livros_instrumentos',
    title: 'Livros & Instrumentos / Outros',
    subtitle: 'Violões, pianos, baterias, livros, sementes, kits e acessórios',
    accentBg: 'bg-violet-100',
    accentText: 'text-violet-800',
    Icon: Music,
  },
];

export const InventoryModal: React.FC<InventoryModalProps> = ({
  isOpen,
  onClose,
  petName,
  houseTier,
  roomFloors,
  ownedFurniture,
  floorVouchers,
  fridgeInventory,
  hasFridgeInHouse,
  hasStoveInHouse,
  hasBookshelfInHouse,
  pantry,
  seeds,
  bookProgress,
  hasToolkit,
  hasGardeningKit,
  hasFishingKit,
  unlockedAccessories,
  equippedAccessory,
  onPlaceFurniture,
  onApplyFloorVoucher,
  onOpenFridgeFromInventory,
  onOpenStoveFromInventory,
  onSelectSeed,
  onOpenBookshelfFromInventory,
  onEquipAccessory,
  onGoToCityGate,
  initialCategory = null,
  reformasMode = false,
}) => {
  const [activeCategory, setActiveCategory] = useState<InventoryCategoryKey | null>(initialCategory);
  const [applyingVoucherId, setApplyingVoucherId] = useState<string | null>(null);
  const { guard } = useMenuOpenGuard(isOpen, 750, activeCategory);
  const { guard: guardVoucher } = useMenuOpenGuard(
    isOpen && Boolean(applyingVoucherId),
    750,
    applyingVoucherId
  );

  useEffect(() => {
    if (!isOpen) {
      setActiveCategory(null);
      setApplyingVoucherId(null);
    } else if (initialCategory) {
      setActiveCategory(initialCategory);
    }
  }, [isOpen, initialCategory]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (applyingVoucherId) {
          setApplyingVoucherId(null);
        } else if (activeCategory) {
          setActiveCategory(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, activeCategory, applyingVoucherId, onClose]);

  if (!isOpen) return null;

  const ownedAccForCount = unlockedAccessories.filter((a) => a !== 'none');
  const counts = getInventoryCategoryCounts({
    ownedFurniture,
    floorVouchers,
    fridgeInventory,
    pantryInventory: pantry,
    seeds,
    bookProgress,
    hasToolkit,
    hasGardeningKit,
    hasFishingKit,
    ownedAccessoryCount: ownedAccForCount.length,
  });

  const furnitureEntries = (Object.entries(ownedFurniture) as Array<[FurnitureType, number]>)
    .filter(([type, qty]) => Boolean(FURNITURE_CATALOG[type]) && (qty ?? 0) > 0)
    .sort((a, b) => FURNITURE_CATALOG[a[0]].name.localeCompare(FURNITURE_CATALOG[b[0]].name, 'pt-BR'));

  const moveisItems = furnitureEntries.filter(
    ([type]) => !isInstrumentType(type) && !isConstructionType(type)
  );
  const construcaoFurnitureItems = furnitureEntries.filter(([type]) => isConstructionType(type));
  const instrumentItems = furnitureEntries.filter(([type]) => isInstrumentType(type));

  const ownedBooks = BOOK_CATALOG.filter((b) => Boolean(bookProgress[b.id]?.owned));
  const ownedFoodItems = FOOD_ITEMS.filter((f) => (fridgeInventory[f.id] || 0) > 0);
  const ownedIngredients = INGREDIENT_ITEMS.filter((ing) => (pantry[ing.id] || 0) > 0);
  const ownedSeeds = (Object.keys(SEED_CATALOG) as SeedType[]).filter((s) => (seeds[s] || 0) > 0);

  const unlockedRooms = HOUSE_TIERS[houseTier].unlockedRooms;
  const roomLabels = ROOM_LABELS_BY_TIER[houseTier];

  const visibleCategories = reformasMode
    ? CATEGORY_META.filter((c) => c.key !== 'alimentos')
    : CATEGORY_META;

  const visibleTotalUnits = visibleCategories.reduce(
    (sum, cat) => sum + counts[cat.key],
    0
  );

  const activeCategoryMeta = visibleCategories.find((c) => c.key === activeCategory) ?? null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center safe-modal-backdrop bg-[#1B1612]/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Inventário da Casa"
      onClick={guard((e) => {
        if (e.target === e.currentTarget) onClose();
      })}
    >
      <div className="w-full max-w-2xl safe-modal-panel bg-[#FAF7F2] border border-[#DFD5C5] rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-[#E5DDD0] bg-[#F5EFE6] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {activeCategory ? (
              <button
                type="button"
                onClick={guard(() => {
                  setApplyingVoucherId(null);
                  setActiveCategory(null);
                })}
                aria-label="Voltar às categorias"
                className="w-9 h-9 rounded-xl bg-white border border-[#DFD5C5] text-[#2B2520] hover:bg-[#EFE8DC] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                <Backpack className="w-4 h-4" />
              </div>
            )}

            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg text-[#2B2520] truncate">
                {activeCategoryMeta
                  ? activeCategoryMeta.title
                  : reformasMode
                    ? 'Reformas & Construção'
                    : 'Inventário'}
              </h2>
              <p className="text-xs text-[#6C6054] truncate tabular-nums">
                {activeCategoryMeta
                  ? `${counts[activeCategoryMeta.key]} ${counts[activeCategoryMeta.key] === 1 ? 'unidade nesta categoria' : 'unidades nesta categoria'}`
                  : `${visibleTotalUnits} ${visibleTotalUnits === 1 ? 'item guardado' : 'itens guardados'} em ${visibleCategories.length} categorias`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={guard(onClose)}
            aria-label="Fechar inventário"
            className="p-2 rounded-xl text-[#6C6054] hover:text-[#2B2520] hover:bg-[#E5DDD0]/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {!activeCategory && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {visibleCategories.map((cat) => {
                  const Icon = cat.Icon;
                  const count = counts[cat.key];
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={guard(() => setActiveCategory(cat.key))}
                      className="group text-left bg-white border border-[#E5DDD0] hover:border-amber-500 rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer shadow-2xs hover:shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cat.accentBg} ${cat.accentText}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-xl text-xs font-extrabold tabular-nums ${
                            count > 0
                              ? 'bg-[#2B2520] text-[#FAF7F2]'
                              : 'bg-[#F0E9DE] text-[#7A6E61]'
                          }`}
                        >
                          {count}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display font-bold text-sm sm:text-base text-[#2B2520] group-hover:text-amber-800 transition-colors">
                          {cat.title}
                        </h3>
                        <p className="text-[11px] text-[#6C6054] mt-0.5 leading-snug">
                          {cat.subtitle}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {reformasMode && (
                <div className="bg-sky-50/75 border border-sky-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-sky-950">
                  <p className="leading-snug flex-1 min-w-[200px]">
                    🧊 <strong>Alimentos &amp; Ingredientes ({counts.alimentos}):</strong> ficam concentrados na{' '}
                    <strong>Geladeira</strong> da casa.
                  </p>
                  {hasFridgeInHouse && (
                    <button
                      type="button"
                      onClick={guard(() => {
                        onClose();
                        onOpenFridgeFromInventory();
                      })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold cursor-pointer shrink-0"
                    >
                      <span>🧊 Ir à Geladeira</span>
                    </button>
                  )}
                </div>
              )}

              <div className="bg-[#F3ECE1] border border-[#E5DDD0] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-[#4A4036]">
                <p className="leading-snug flex-1 min-w-[200px]">
                  Suas compras feitas nas lojas da Cidade ficam guardadas aqui até você escolher
                  <strong> posicionar na casa</strong> ou <strong>usar</strong>.
                </p>
                {onGoToCityGate && (
                  <button
                    type="button"
                    onClick={guard(() => {
                      onClose();
                      onGoToCityGate();
                    })}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer shrink-0"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Ir às Lojas na Cidade</span>
                  </button>
                )}
              </div>
            </>
          )}

          {/* SUBMENU: MÓVEIS */}
          {activeCategory === 'moveis' && (
            <div className="space-y-3">
              {moveisItems.length === 0 ? (
                <EmptyCategoryCard
                  message="Nenhum móvel guardado no momento. Móveis comprados na Loja de Móveis aparecem aqui para você posicionar quando quiser."
                  onGoToCityGate={onGoToCityGate ? () => { onClose(); onGoToCityGate(); } : undefined}
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {moveisItems.map(([type, qty]) => {
                    const info = FURNITURE_CATALOG[type];
                    return (
                      <div
                        key={type}
                        className="bg-white border border-[#E5DDD0] rounded-2xl p-3.5 flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display font-bold text-sm text-[#2B2520] leading-tight">
                              {info.name}
                            </h3>
                            <span className="px-2 py-0.5 rounded-lg bg-amber-100 text-amber-950 text-[11px] font-bold tabular-nums shrink-0">
                              x{qty}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6C6054] leading-snug line-clamp-2">
                            {info.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-end pt-2 border-t border-[#F0E9DE]">
                          <button
                            type="button"
                            onClick={guard(() => {
                              onClose();
                              onPlaceFurniture(type);
                            })}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Package className="w-3.5 h-3.5" />
                            <span>Posicionar na Casa</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* SUBMENU: CONSTRUÇÃO / REFORMAS */}
          {activeCategory === 'construcao' && (
            <div className="space-y-4">
              {floorVouchers.length === 0 && construcaoFurnitureItems.length === 0 ? (
                <EmptyCategoryCard
                  message="Nenhum item de construção ou piso guardado. Pisos, fogões, pias, itens de banheiro e jardinagem comprados na loja aparecem aqui."
                  onGoToCityGate={onGoToCityGate ? () => { onClose(); onGoToCityGate(); } : undefined}
                />
              ) : (
                <>
                  {floorVouchers.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        🎨 Pisos Comprados para Aplicar ({floorVouchers.length})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {floorVouchers.map((voucher) => {
                          const styleInfo = FLOOR_STYLE_CATALOG[voucher.style];
                          const pickingRoom = applyingVoucherId === voucher.id;
                          return (
                            <div
                              key={voucher.id}
                              className="bg-white border border-amber-300 rounded-2xl p-3.5 flex flex-col justify-between gap-2.5"
                            >
                              <div className="flex items-center gap-2.5">
                                <div
                                  className="w-10 h-10 rounded-xl border border-black/20 shrink-0"
                                  style={{ backgroundColor: voucher.color }}
                                />
                                <div className="min-w-0 flex-1">
                                  <h4 className="font-display font-bold text-sm text-[#2B2520] truncate">
                                    {styleInfo?.name ?? voucher.style}
                                  </h4>
                                  <p className="text-[11px] text-[#6C6054]">
                                    Cor {voucher.color.toUpperCase()} · +{styleInfo?.comfortBonus ?? 1} Conforto
                                  </p>
                                </div>
                              </div>

                              {pickingRoom ? (
                                <div className="pt-2 border-t border-[#F0E9DE] space-y-1.5">
                                  <p className="text-[11px] font-bold text-[#2B2520]">
                                    Escolha o cômodo para aplicar este piso:
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {unlockedRooms.map((rId) => (
                                      <button
                                        key={rId}
                                        type="button"
                                        onClick={guardVoucher(() => {
                                          onApplyFloorVoucher(voucher.id, rId);
                                          setApplyingVoucherId(null);
                                        })}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                                      >
                                        <span
                                          className="w-2.5 h-2.5 rounded-xs border border-white/50"
                                          style={{ backgroundColor: roomFloors[rId]?.color ?? '#D9B689' }}
                                        />
                                        <span>{roomLabels[rId]}</span>
                                      </button>
                                    ))}
                                    <button
                                      type="button"
                                      onClick={guardVoucher(() => setApplyingVoucherId(null))}
                                      className="px-2 py-1 rounded-lg bg-[#EFE8DC] text-[#5C5044] text-[11px] font-semibold cursor-pointer"
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-end pt-2 border-t border-[#F0E9DE]">
                                  <button
                                    type="button"
                                    onClick={guard(() => setApplyingVoucherId(voucher.id))}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
                                  >
                                    <PaintBucket className="w-3.5 h-3.5" />
                                    <span>Aplicar em Cômodo</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {construcaoFurnitureItems.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        🛠️ Instalações, Cozinha, Banheiro &amp; Quintal
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {construcaoFurnitureItems.map(([type, qty]) => {
                          const info = FURNITURE_CATALOG[type];
                          return (
                            <div
                              key={type}
                              className="bg-white border border-[#E5DDD0] rounded-2xl p-3.5 flex flex-col justify-between gap-2.5"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="font-display font-bold text-sm text-[#2B2520] leading-tight">
                                    {info.name}
                                  </h4>
                                  <span className="px-2 py-0.5 rounded-lg bg-orange-100 text-orange-950 text-[11px] font-bold tabular-nums shrink-0">
                                    x{qty}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#6C6054] leading-snug line-clamp-2">
                                  {info.description}
                                </p>
                              </div>
                              <div className="flex items-center justify-end pt-2 border-t border-[#F0E9DE]">
                                <button
                                  type="button"
                                  onClick={guard(() => {
                                    onClose();
                                    onPlaceFurniture(type);
                                  })}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  <Package className="w-3.5 h-3.5" />
                                  <span>Posicionar</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* SUBMENU: ALIMENTOS */}
          {activeCategory === 'alimentos' && (
            <div className="space-y-4">
              <div className="bg-[#F3ECE1] border border-[#E5DDD0] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs text-[#4A4036]">
                <p className="leading-snug flex-1 min-w-[200px]">
                  Consulte seu estoque abaixo. Para servir refeições ou pedir <strong>Delivery</strong>,{' '}
                  {petName} precisa ir até a <strong>Geladeira da casa</strong>.
                </p>
                <button
                  type="button"
                  disabled={!hasFridgeInHouse}
                  onClick={guard(() => {
                    onClose();
                    onOpenFridgeFromInventory();
                  })}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  <span>🧊 {hasFridgeInHouse ? 'Ir à Geladeira' : 'Requer Geladeira'}</span>
                </button>
              </div>

              {ownedFoodItems.length === 0 && ownedIngredients.length === 0 ? (
                <EmptyCategoryCard
                  message={`Sua geladeira e despensa estão vazias (${getTotalFridgeItems(fridgeInventory)} itens). Visite o Mercadinho na Cidade, pesque no lago ou peça um Delivery na Geladeira!`}
                  onGoToCityGate={onGoToCityGate ? () => { onClose(); onGoToCityGate(); } : undefined}
                />
              ) : (
                <>
                  {ownedFoodItems.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        🧊 Estoque da Geladeira &amp; Peixes Crus
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ownedFoodItems.map((food) => {
                          const qty = fridgeInventory[food.id] || 0;
                          const isRaw = Boolean(food.isRawIngredientOnly);
                          return (
                            <div
                              key={food.id}
                              className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-2.5 ${
                                isRaw ? 'bg-sky-50/70 border-sky-300' : 'bg-white border-[#E5DDD0]'
                              }`}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-start gap-2 min-w-0">
                                  <span className="text-2xl leading-none" aria-hidden="true">
                                    {food.emoji}
                                  </span>
                                  <div className="min-w-0">
                                    <h4 className="font-display font-bold text-sm text-[#2B2520] leading-tight">
                                      {food.name}
                                    </h4>
                                    <p className="text-[11px] text-[#6C6054] mt-0.5 leading-snug">
                                      {isRaw
                                        ? 'Ingrediente cru! Exige preparo no Fogão.'
                                        : `+${food.baseHunger}% Fome · ${food.bonusLabel}`}
                                    </p>
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-900 text-[11px] font-bold tabular-nums shrink-0">
                                  x{qty}
                                </span>
                              </div>

                              <div className="flex items-center justify-end pt-2 border-t border-[#E5DDD0]/70">
                                {isRaw ? (
                                  <button
                                    type="button"
                                    disabled={!hasStoveInHouse}
                                    onClick={guard(() => {
                                      onClose();
                                      onOpenStoveFromInventory();
                                    })}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
                                  >
                                    <ChefHat className="w-3.5 h-3.5" />
                                    <span>{hasStoveInHouse ? 'Preparar no Fogão' : 'Coloque um Fogão'}</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-semibold text-[#6C6054]">
                                    🧊 Guardado na Geladeira
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {ownedIngredients.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        🧺 Ingredientes na Despensa
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ownedIngredients.map((ing) => (
                          <div
                            key={ing.id}
                            className="bg-white border border-[#E5DDD0] rounded-2xl p-3 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xl leading-none" aria-hidden="true">
                                {ing.emoji}
                              </span>
                              <div className="min-w-0">
                                <p className="font-display font-bold text-xs text-[#2B2520] truncate">
                                  {ing.name}
                                </p>
                                <p className="text-[10.5px] text-[#6C6054] truncate">
                                  Usado em receitas no Fogão
                                </p>
                              </div>
                            </div>
                            <span className="px-2 py-0.5 rounded-lg bg-[#EFE8DC] text-[#2B2520] text-xs font-bold tabular-nums shrink-0">
                              x{pantry[ing.id]}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* SUBMENU: LIVROS & INSTRUMENTOS / OUTROS */}
          {activeCategory === 'livros_instrumentos' && (
            <div className="space-y-4">
              {instrumentItems.length === 0 &&
              ownedBooks.length === 0 &&
              ownedSeeds.length === 0 &&
              !hasToolkit &&
              !hasGardeningKit &&
              !hasFishingKit &&
              ownedAccForCount.length === 0 ? (
                <EmptyCategoryCard
                  message="Nenhum instrumento, livro ou item especial guardado ainda. Compre violões, pianos, baterias, livros e sementes nas lojas da Cidade!"
                  onGoToCityGate={onGoToCityGate ? () => { onClose(); onGoToCityGate(); } : undefined}
                />
              ) : (
                <>
                  {instrumentItems.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        🎸 Instrumentos Musicais ({instrumentItems.reduce((s, [, q]) => s + q, 0)})
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {instrumentItems.map(([type, qty]) => {
                          const info = FURNITURE_CATALOG[type];
                          return (
                            <div
                              key={type}
                              className="bg-white border border-violet-200 rounded-2xl p-3.5 flex flex-col justify-between gap-2.5"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="font-display font-bold text-sm text-[#2B2520]">
                                    {info.name}
                                  </h4>
                                  <span className="px-2 py-0.5 rounded-lg bg-violet-100 text-violet-900 text-[11px] font-bold tabular-nums">
                                    x{qty}
                                  </span>
                                </div>
                                <p className="text-[11px] text-[#6C6054] line-clamp-2">
                                  {info.description}
                                </p>
                              </div>
                              <div className="flex justify-end pt-2 border-t border-[#F0E9DE]">
                                <button
                                  type="button"
                                  onClick={guard(() => {
                                    onClose();
                                    onPlaceFurniture(type);
                                  })}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
                                >
                                  <Package className="w-3.5 h-3.5" />
                                  <span>Posicionar na Casa</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {ownedBooks.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        📚 Livros Comprados ({ownedBooks.length}/10)
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ownedBooks.map((book) => {
                          const prog = bookProgress[book.id];
                          const chaptersRead = prog?.chaptersRead ?? 0;
                          const done = chaptersRead >= 5;
                          return (
                            <div
                              key={book.id}
                              className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-2 ${
                                done
                                  ? 'bg-emerald-50/75 border-emerald-300'
                                  : 'bg-white border-[#E5DDD0]'
                              }`}
                            >
                              <div>
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-lg" aria-hidden="true">
                                    {book.emoji}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-lg text-[10px] font-bold tabular-nums ${
                                      done
                                        ? 'bg-emerald-700 text-white'
                                        : 'bg-amber-100 text-amber-900'
                                    }`}
                                  >
                                    {done ? 'Concluído ✓' : `Cap. ${chaptersRead}/5`}
                                  </span>
                                </div>
                                <h4 className="font-display font-bold text-xs sm:text-sm text-[#2B2520] mt-1">
                                  {book.title}
                                </h4>
                                <p className="text-[11px] text-[#6C6054] mt-0.5">
                                  {book.categoryLabel}
                                </p>
                              </div>

                              <div className="flex justify-end pt-2 border-t border-[#F0E9DE]">
                                <button
                                  type="button"
                                  disabled={!hasBookshelfInHouse}
                                  onClick={guard(() => {
                                    onClose();
                                    onOpenBookshelfFromInventory();
                                  })}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
                                >
                                  <BookOpen className="w-3.5 h-3.5" />
                                  <span>{hasBookshelfInHouse ? 'Ler na Estante' : 'Requer Estante'}</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {ownedSeeds.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        🌱 Sementes para Horta
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {ownedSeeds.map((seedKey) => {
                          const info = SEED_CATALOG[seedKey];
                          const qty = seeds[seedKey] || 0;
                          return (
                            <div
                              key={seedKey}
                              className="bg-white border border-lime-200 rounded-2xl p-3 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="font-display font-bold text-xs text-[#2B2520] truncate">
                                  {info.name} <span className="text-lime-800">(x{qty})</span>
                                </p>
                                <p className="text-[10.5px] text-[#6C6054] truncate">
                                  Plante nos canteiros do quintal
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={!hasGardeningKit}
                                onClick={guard(() => {
                                  onClose();
                                  onSelectSeed(seedKey);
                                })}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-lime-700 hover:bg-lime-800 disabled:opacity-45 text-white text-xs font-bold cursor-pointer shrink-0"
                              >
                                <Sprout className="w-3.5 h-3.5" />
                                <span>Plantar</span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {(hasToolkit || hasGardeningKit || hasFishingKit || ownedAccForCount.length > 0) && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6C6054]">
                        🧰 Ferramentas &amp; Acessórios do Pet
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {hasToolkit && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E5DDD0] text-xs font-semibold text-[#2B2520]">
                            <Wrench className="w-3.5 h-3.5 text-amber-800" />
                            Kit de Reparo de Móveis
                          </span>
                        )}
                        {hasGardeningKit && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E5DDD0] text-xs font-semibold text-[#2B2520]">
                            <Sprout className="w-3.5 h-3.5 text-lime-700" />
                            Kit de Jardinagem
                          </span>
                        )}
                        {hasFishingKit && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-[#E5DDD0] text-xs font-semibold text-[#2B2520]">
                            <Sparkles className="w-3.5 h-3.5 text-sky-700" />
                            Kit de Pesca
                          </span>
                        )}
                        {ownedAccForCount.map((acc) => {
                          const equipped = equippedAccessory === acc;
                          return (
                            <button
                              key={acc}
                              type="button"
                              onClick={guard(() => onEquipAccessory(equipped ? 'none' : acc))}
                              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                                equipped
                                  ? 'bg-[#2B2520] text-white border-[#2B2520]'
                                  : 'bg-white text-[#2B2520] border-[#DFD5C5] hover:bg-[#EFE8DC]'
                              }`}
                            >
                              {ACCESSORY_LABELS[acc]} {equipped ? '✓ Equipado' : '· Equipar'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const EmptyCategoryCard: React.FC<{
  message: string;
  onGoToCityGate?: () => void;
}> = ({ message, onGoToCityGate }) => (
  <div className="bg-white border border-dashed border-[#D6CBB8] rounded-2xl p-6 text-center space-y-3">
    <p className="text-xs sm:text-sm text-[#5C5044] leading-relaxed max-w-md mx-auto">
      {message}
    </p>
    {onGoToCityGate && (
      <button
        type="button"
        onClick={onGoToCityGate}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold cursor-pointer"
      >
        <MapPin className="w-3.5 h-3.5" />
        <span>Ir às Lojas da Cidade</span>
      </button>
    )}
  </div>
);
